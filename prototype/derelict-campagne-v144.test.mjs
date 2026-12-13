// v1.44 (bible 181 §23, décisions 69 et 70) : le Derelict reçoit un dossier de lieu, un chapitre libre de
// campagne et une place dans le défi quotidien, sans rien verrouiller ni changer d'historique.
import test from "node:test";
import assert from "node:assert/strict";
import {create} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {starterWeapon} from "./survival.mjs";
import {newProfile, migrateProfile, validProfile, settleRun, runCredits} from "./meta.mjs";
import {CHAPTERS, FREE_CHAPTERS, chapterForMission, chapterUnlocked, missionAccess, recordProgress, validProgression, newProgression} from "./progression.mjs";
import {validRules, dailySeed, DAILY_MISSIONS} from "./rules.mjs";
import {dossierSheet, reachableDossiers, DERELICT_PLACE_TEXT} from "./dossier-sheets.mjs";

const D = "mission_survival_derelict", DATE = "2026-12-13";
const quotidien = (date = DATE) => ({directives: [], alert: 0, daily: date});
const gagne = (missionId, difficulty = "colonial") => {
  const s = create(133, starterWeapon(missionId), missionId, undefined, {difficulty});
  s.tick = 1500 * 60; s.state = "won"; // condition de victoire de toute Survie de 30 min (progression.mjs)
  return s;
};

test("chapitre du Derelict : libre dès le départ, hors de la chaîne verrouillée", () => {
  assert.deepEqual(CHAPTERS.map(c => c.id), ["F86", "F79", "F92", "F97", "P12", "C17", "F24"], "chaîne v1.33 inchangée");
  assert.deepEqual(FREE_CHAPTERS.map(c => [c.id, c.missionId]), [["DER", D]]);
  const p = newProfile();
  assert.equal(chapterForMission(D), "DER");
  assert.equal(chapterUnlocked(p, "DER"), true, "décision 69");
  assert.deepEqual(missionAccess(p, D), {allowed: true, reason: "", legacyResume: false});
  assert.equal(missionAccess(p, "mission_survival_f79").allowed, false, "le Derelict n'ouvre pas Nostromo");
});

test("chapitre du Derelict : enregistré comme une Survie par film, sans ouvrir de chapitre", () => {
  const p = newProfile();
  const avant = gagne(D); avant.tick -= 1;
  assert.equal(recordProgress(p, avant).changed, true, "15 min atteintes");
  assert.deepEqual(p.progression, {...newProgression(), survived15: ["DER"]});
  assert.equal(recordProgress(p, gagne(D)).changed, true);
  assert.deepEqual([p.progression.wins, p.progression.colonialWins], [["DER"], ["DER"]]);
  assert.equal(recordProgress(p, gagne(D)).changed, false, "idempotent");
  assert.equal(chapterUnlocked(p, "F79"), false);
  const recrue = newProfile(); recordProgress(recrue, gagne(D, "recruit"));
  assert.deepEqual([recrue.progression.wins, recrue.progression.colonialWins], [["DER"], []]);
  assert.ok(validProfile(p) && validProgression(p.progression));
  assert.equal(missionAccess(p, "mission_queen_operation").allowed, true, "15 min de Survie ouvrent les Opérations, comme ailleurs");
});

test("profils existants sans le chapitre du Derelict : toujours valides", () => {
  const p = newProfile(); recordProgress(p, gagne("mission_survival"));
  const avant = JSON.stringify(p);
  assert.ok(validProfile(p)); assert.ok(validProfile(migrateProfile(JSON.parse(avant))));
  assert.equal(JSON.stringify(p), avant);
  const faux = newProfile(); faux.progression.wins.push("DER", "DER");
  assert.equal(validProfile(faux), false, "doublon refusé");
});

test("dossier de lieu du Derelict : fiche propre, classée Création du jeu", () => {
  const f = dossierSheet("place:" + D);
  assert.ok(reachableDossiers().includes("place:" + D));
  assert.equal(f.canon, "ori"); assert.equal(f.layout, "ori"); assert.equal(f.frame, "creation"); assert.equal(f.subject, "F79");
  assert.equal(f.text, DERELICT_PLACE_TEXT);
  assert.ok(f.text.startsWith("Création du jeu.") && f.text.includes("LV-426") && f.text.includes("sans reproduction de décor"));
  assert.match(f.sourceLabel, /^Création du jeu/);
  assert.doesNotMatch(f.text, /[«»"“”]/, "aucune citation");
});

test("défi quotidien du Derelict : admis, Hadley inchangé, autres Survies toujours refusées", () => {
  assert.deepEqual(DAILY_MISSIONS, ["mission_survival", D], "Hadley en tête, Derelict ajouté en fin");
  assert.equal(dailySeed("2026-12-05"), 3134650133, "seed du jour : la date seule");
  assert.ok(validRules(quotidien(), D) && validRules(quotidien(), "mission_survival"));
  for (const id of ["mission_survival_apc", "mission_survival_f79", "mission_extract"]) assert.equal(validRules(quotidien(), id), false, id);
  assert.equal(validRules({directives: [], alert: 1, daily: DATE}, D), false, "sans alerte");
});

test("défi quotidien du Derelict : plan du Derelict, sauvegarde exacte, sans crédits", () => {
  const s = create(dailySeed(DATE), "weapon_m41a", D, "marine", {rules: quotidien()});
  assert.equal(s.quartiers?.lieu, "derelict");
  assert.equal(serializeRun(restoreRun(serializeRun(s))), serializeRun(s));
  assert.equal(create(dailySeed(DATE), "weapon_m41a", "mission_survival", "marine", {quartiersDerelict: true, rules: quotidien()}).quartiers, null, "habillage : jamais au défi");
  const p = newProfile(); s.state = "dead"; s.tick = 600;
  assert.equal(runCredits(s), 0);
  const r = settleRun(p, s);
  assert.equal(r.credits, 0); assert.deepEqual(p.daily, {date: DATE, best: r.score});
});
