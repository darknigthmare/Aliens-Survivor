// v1.43 — purge à 30:00 selon la difficulté (bible 179 §6). Valeurs PROVISOIRES.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {runScore, settleRun, newProfile} from "./meta.mjs";
import {survivalReport} from "./survival-report.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {SURVIVAL, starterWeapon} from "./survival.mjs";
import {DIFFICULTIES} from "./difficulty.mjs";
import {PURGE, PURGE_ETATS, survie30, purgeLetale, purgeCreer, purgeStep, purgeRestant, purgeBilan, purgeValide, dessinerPurge} from "./survie-purge-v143.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/gameplay-survie.v143.json", import.meta.url), "utf8"));
const DEBUT = SURVIVAL.duration * TICK, FIN = DEBUT + PURGE.countdownSeconds * TICK;
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
// Partie amenée à une seconde de 30:00, horde coupée pour la vitesse du test.
function aTrenteMinutes(difficulty, mission = "mission_survival", seed = 7) {
  const s = create(seed, starterWeapon(mission), mission, undefined, {difficulty});
  s.tick = DEBUT - TICK; s.nextSpawn = 1e9;
  return s;
}
function avancer(s, jusqua) {
  let garde = 0;
  while (s.tick < jusqua && s.state !== "dead" && s.state !== "won" && garde++ < 20000) { keep(s); s.nextSpawn = 1e9; s.enemies.length = 0; step(s, {}); }
}

test("registre et code : mêmes valeurs, statut PROVISOIRE, difficultés létales connues", () => {
  assert.equal(PURGE.status, "PROVISOIRE"); assert.equal(PURGE.visual, "BLOCKOUT");
  for (const [k, v] of Object.entries(data.purge.values)) assert.deepEqual(JSON.parse(JSON.stringify(PURGE[k])), v, k);
  assert.deepEqual(Object.keys(data.purge.values).sort(), Object.keys(PURGE).filter(k => !["status", "visual"].includes(k)).sort());
  for (const id of PURGE.difficulties) assert.ok(DIFFICULTIES.some(d => d.id === id), id);
  assert.deepEqual([...PURGE.difficulties], ["veteran", "nightmare"]);
  assert.ok(PURGE.countdownSeconds > 30, "une extraction engagée à l'annonce (30 s de tenue) aboutit encore");
  assert.equal(survie30("mission_survival") && FILM_MISSIONS.every(survie30), true);
  assert.equal(survie30("mission_survival_apc") || survie30("mission_survival_endless") || survie30("mission_extract"), false);
});

for (const difficulty of ["veteran", "nightmare"]) for (const mission of ["mission_survival", FILM_MISSIONS[0]]) {
  test("purge létale en " + difficulty + " (" + mission + ") : annonce, compte à rebours, onde, bilan « purge », score conservé", () => {
    const s = aTrenteMinutes(difficulty, mission);
    s.meta.revive = 1; // même un second souffle acheté ne sauve pas
    assert.equal(purgeLetale(s), true);
    avancer(s, DEBUT - 1);
    assert.equal(s.purge.etat, "veille"); assert.equal(purgeRestant(s), null);
    avancer(s, DEBUT);
    assert.deepEqual(s.purge, {etat: "compte", at: FIN});
    assert.equal(purgeRestant(s), PURGE.countdownSeconds);
    assert.ok(s.events.some(e => /PURGE : la colonie est perdue/.test(e.text)), "message antérieur conservé");
    assert.ok(s.events.some(e => e.text.startsWith("Purge du secteur : onde dans " + PURGE.countdownSeconds + " s")), "annonce");
    const milieu = restoreRun(serializeRun(s));
    assert.equal(serializeRun(milieu), serializeRun(s), "compte à rebours sauvegardé");
    avancer(s, DEBUT + (PURGE.countdownSeconds - 10) * TICK);
    assert.ok(s.events.some(e => e.text === "Purge du secteur : onde dans 10 s."), "rappel");
    avancer(s, FIN - 1);
    assert.equal(s.state, "run"); assert.equal(purgeRestant(s), 1);
    const score = runScore(s);
    keep(s); s.p.invuln = 600; step(s, {});
    assert.equal(s.state, "dead"); assert.equal(s.p.hp, 0); assert.equal(s.tick, FIN);
    assert.deepEqual(s.purge, {etat: "faite", at: FIN});
    assert.equal(s.meta.revive, 1, "second souffle non consommé : mort certaine");
    assert.ok(runScore(s) >= score && runScore(s) > 0, "score conservé");
    const bilan = survivalReport(s);
    assert.equal(bilan.cause, "Purge du secteur"); assert.equal(bilan.won, false); assert.match(bilan.tip, /score est conservé/);
    assert.deepEqual(purgeBilan(s)?.[0], "Purge du secteur");
    const profil = newProfile(), regle = settleRun(profil, s);
    assert.equal(regle.score, runScore(s)); assert.equal(profil.bestScore, regle.score);
    const fin = restoreRun(serializeRun(s));
    assert.equal(serializeRun(fin), serializeRun(s), "fin par purge sauvegardée");
    step(s, {}); assert.equal(s.tick, FIN, "partie terminée");
  });
}

for (const difficulty of ["recruit", "colonial"]) {
  test("en " + difficulty + " : comportement antérieur, aucune onde", () => {
    const s = aTrenteMinutes(difficulty);
    assert.equal(purgeLetale(s), false);
    avancer(s, DEBUT);
    assert.ok(s.events.some(e => /PURGE : la colonie est perdue/.test(e.text)));
    assert.equal(s.events.some(e => e.text.startsWith("Purge du secteur")), false);
    avancer(s, FIN + 5 * TICK);
    assert.equal(s.state === "dead", false); assert.equal(s.tick, FIN + 5 * TICK);
    assert.deepEqual(s.purge, purgeCreer());
    assert.equal(purgeBilan(s), null);
    const back = restoreRun(serializeRun(s));
    assert.equal(serializeRun(back), serializeRun(s));
  });
}

test("un joueur extrait avant l'onde n'est pas touché ; un pas interrompu à 30:00 ne fait pas manquer l'annonce", () => {
  const s = aTrenteMinutes("veteran");
  avancer(s, DEBUT + 5 * TICK);
  s.state = "won";
  assert.equal(purgeStep(s, {event() { throw new Error("aucune annonce attendue"); }}), false);
  step(s, {}); assert.equal(s.state, "won"); assert.equal(purgeBilan(s), null);
  assert.equal(survivalReport(s).won, true);
  const t = aTrenteMinutes("veteran"); t.tick = DEBUT + 3; // annonce manquée au tick exact
  const log = []; purgeStep(t, {event: (_, x) => log.push(x)});
  assert.deepEqual(t.purge, {etat: "compte", at: FIN}); assert.equal(log.length, 1);
});

test("convoi APC, Infini et Extraction : aucune purge létale, même en Cauchemar", () => {
  for (const mission of ["mission_survival_apc", "mission_survival_endless", "mission_extract"]) {
    const s = create(7, "weapon_m41a", mission, undefined, {difficulty: "nightmare"});
    assert.equal(purgeLetale(s), false, mission); assert.equal(s.purge, undefined);
  }
});

test("sauvegarde : ancienne partie sans état de purge lisible et jamais létale ; états incohérents refusés", () => {
  const s = aTrenteMinutes("veteran");
  avancer(s, DEBUT + 2 * TICK);
  const raw = serializeRun(s), doc = JSON.parse(raw);
  delete doc.run.purge; delete doc.run.butin;
  const ancien = restoreRun(JSON.stringify(doc));
  assert.deepEqual(ancien.purge, {etat: "sans", at: 0});
  avancer(ancien, FIN + 2 * TICK);
  assert.equal(ancien.state === "dead", false, "ancienne sauvegarde : comportement antérieur");
  const refuse = change => { const d = JSON.parse(raw); change(d.run.purge, d.run); assert.throws(() => restoreRun(JSON.stringify(d)), /butin ou purge/); };
  refuse(k => { k.etat = "veille"; k.at = 0; });      // Vétéran après 30:00 : le compte doit courir
  refuse(k => { k.at = FIN + 600; });
  refuse(k => { k.etat = "faite"; });
  refuse(k => { k.etat = "pause"; });
  refuse(k => { k.extra = 1; });
  refuse((k, run) => { run.purge = []; });
  const colonial = aTrenteMinutes("colonial");
  assert.equal(purgeValide({...colonial, purge: {etat: "compte", at: FIN}, tick: DEBUT}), false, "pas de compte à rebours en Colonial Marine");
  assert.equal(purgeValide({missionId: "mission_extract", purge: purgeCreer()}), false);
  assert.equal(purgeValide({missionId: "mission_survival"}), false, "état exigé en Survie de 30 minutes");
  assert.deepEqual([...PURGE_ETATS], ["veille", "compte", "faite", "sans"]);
  refuse(k => { k.etat = "sans"; k.at = 5; });
});

test("vue BLOCKOUT : bandeau puis voile, formes simples seulement", () => {
  const appels = [], textes = [], ctx = new Proxy({}, {get: (o, k) => k in o ? o[k] : (...a) => { appels.push(k); if (k === "fillText") textes.push(a[0]); }, set: (o, k, v) => { o[k] = v; return true; }});
  const s = aTrenteMinutes("veteran");
  dessinerPurge(ctx, s, 960, 540); assert.equal(appels.length, 0, "rien en veille");
  avancer(s, DEBUT + TICK); dessinerPurge(ctx, s, 960, 540);
  assert.match(textes.at(-1), /^PURGE DU SECTEUR · \d+ s$/);
  avancer(s, FIN); dessinerPurge(ctx, s, 960, 540);
  assert.ok(appels.includes("arc")); assert.equal(appels.includes("drawImage"), false);
});
