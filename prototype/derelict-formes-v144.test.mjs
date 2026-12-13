// v1.44 — Les trois formes de la Survie du Derelict (bible 181 §15, décisions 61, 62, 64).
// Valeurs PROVISOIRES ; visuel BLOCKOUT. Rien ici n'est un essai en navigateur.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, MISSION_DEFS, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {F86_TYPES} from "./survival.mjs";
import {FRAMES, missionFrame, frameOfLink, frameBanner} from "./mission-frame.mjs";
import {CARTES_SANS_FIN, REGLE_SANS_FIN, CLE_SANS_FIN, carteDuLien, ouvrirSansFin, avancerSansFin, abandonnerSansFin, guideSansFin, bilanSansFin, lireScoresSansFin, palierSeance} from "./cartes-sans-fin-v142.mjs";
import {DERELICT_MISSION, DERELICT_CONTRAT_ID, DERELICT_CANAL} from "./quartiers-derelict-v144.mjs";
import {quartiersCanal} from "./quartiers-v144.mjs";
import {DERELICT_FORMES, DERELICT_CONTRAT, DERELICT_SANS_FIN, DERELICT_CLE, derelictForme, derelictSansFinDuLien, derelictContratMoteur, derelictLien, derelictLieu, derelictTitre,
  derelictBriefing, derelictHordeAdmise, ouvrirDerelictSansFin, cloreDerelictSansFin, derelictMeilleurs, derelictEnregistrer, derelictBilan, derelictGuide} from "./derelict-formes-v144.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/level-quartiers-derelict.v144.json", import.meta.url), "utf8"));
const ARME = "weapon_m41a";
const partie = (seed = 7, options = {quartiersDerelict: true}) => create(seed, ARME, DERELICT_MISSION, undefined, options);
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const stockage = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, cles: () => [...m.keys()]}; };
const requete = lien => lien.slice(lien.indexOf("?"));

test("trois formes : liens, forme lue dans l'adresse, registre miroir", () => {
  assert.deepEqual(DERELICT_FORMES, ["habillage", "contrat", "sansfin"]);
  assert.deepEqual(data.formes.ids, DERELICT_FORMES);
  for (const f of DERELICT_FORMES) {
    assert.equal(derelictLien(f), data.formes.liens[f]);
    assert.equal(derelictForme(requete(derelictLien(f))), f);
    assert.equal(derelictForme(requete(derelictLien(f)) + "&plan=ancien"), null, "plan=ancien garde l'ancien plan");
    assert.equal(frameOfLink(requete(derelictLien(f))), FRAMES.creation, "cadre « Création du jeu » au menu");
    assert.equal(derelictContratMoteur(new URLSearchParams(requete(derelictLien(f))).get("contrat")), f === "contrat" ? DERELICT_CONTRAT.id : DERELICT_MISSION);
  }
  assert.equal(derelictForme("?contrat=mission_survival"), null);
  assert.equal(derelictForme("?contrat=mission_survival_f79&lieu=derelict&sansfin=1"), null);
  assert.equal(derelictContratMoteur("mission_extract"), "mission_extract");
  assert.equal(derelictSansFinDuLien(requete(derelictLien("sansfin"))), DERELICT_SANS_FIN);
  assert.equal(derelictSansFinDuLien(requete(derelictLien("habillage"))), null);
  assert.equal(carteDuLien(requete(derelictLien("sansfin"))), null, "la liste à six entrées ne connaît pas le Derelict");
});

test("bandeau de cadre en jeu : « Création du jeu » sur le plan du Derelict, « Le film » ailleurs", () => {
  const s = partie(), hadley = create(7, ARME, DERELICT_MISSION);
  assert.equal(derelictLieu(s), "derelict");
  assert.equal(derelictLieu(hadley), null);
  assert.equal(frameBanner(missionFrame({mission: s.missionId, lieu: derelictLieu(s)}), s.missionId), "Création du jeu");
  assert.equal(frameBanner(missionFrame({mission: hadley.missionId, lieu: derelictLieu(hadley)}), hadley.missionId), "Le film");
  assert.equal(missionFrame({mission: DERELICT_MISSION}), FRAMES.film, "sans lieu, le cadre de Hadley est inchangé");
  assert.equal(quartiersCanal(s), DERELICT_CANAL + " · Création du jeu"); // le cadre se lit en partie, dans le bandeau du canal
});

test("contrat distinct : identifiant, intitulé, briefing original, enrobage de la Survie de LV-426", () => {
  const c = DERELICT_CONTRAT;
  assert.equal(c.id, DERELICT_CONTRAT_ID);
  assert.equal(c.moteur, c.id, "décision 65 : contrat propre du moteur");
  assert.equal(MISSION_DEFS[c.id]?.label, c.label);
  for (const k of ["id", "moteur", "lieu", "label", "cadre"]) assert.equal(data.contrat[k], c[k], k);
  assert.deepEqual(data.contrat.horde, [...c.horde]);
  assert.equal(data.contrat.records.cle, DERELICT_CLE);
  const s = partie();
  assert.equal(derelictTitre(s, "contrat"), c.label);
  assert.equal(derelictTitre(s, "habillage"), null, "l'habillage garde l'intitulé de la Survie de LV-426");
  assert.equal(derelictTitre(create(7, ARME, DERELICT_MISSION), "contrat"), null);
  assert.equal(derelictBriefing("contrat"), c.briefing);
  assert.equal(derelictBriefing("habillage"), null);
  assert.ok(c.briefing.startsWith("Survie du Derelict · ") && c.briefing.includes("Création du jeu"));
  assert.ok(!/[«»"“”]/.test(c.briefing), "aucune citation dans le briefing");
  assert.equal(snapshot(partie(11)), snapshot(partie(11)), "même partie que l'habillage : la forme n'est pas dans l'état");
});

test("contrat distinct : la horde de la Survie de LV-426 ne fait naître que les types déclarés", () => {
  assert.ok(DERELICT_CONTRAT.horde.every(t => F86_TYPES.has(t) && derelictHordeAdmise(t)));
  assert.equal(derelictHordeAdmise("spitter"), false);
  const s = partie(7), vus = new Set();
  for (let i = 0; i < 200 * TICK; i++) { keep(s); step(s, {}); if (i % 30 === 0) for (const e of s.enemies) vus.add(e.type); }
  assert.ok(vus.has("warrior"), "des guerriers sont apparus");
  for (const t of vus) assert.ok(derelictHordeAdmise(t), "type hors de la horde déclarée : " + t);
});

test("contrat distinct : meilleurs résultats propres, sous une clé à part", () => {
  const sto = stockage(), s = partie();
  assert.equal(derelictEnregistrer(sto, s, "contrat"), null, "partie en cours : rien");
  s.state = "dead"; s.tick = 300 * TICK; s.kills = 40;
  assert.equal(derelictEnregistrer(sto, s, "habillage"), null, "l'habillage n'écrit pas dans les résultats du contrat");
  assert.deepEqual(derelictEnregistrer(sto, s, "contrat"), {issue: "dead", temps: 300, eliminations: 40, difficulte: String(s.difficulty ?? "")});
  const moins = partie(); moins.state = "dead"; moins.tick = 120 * TICK; moins.kills = 90;
  assert.equal(derelictEnregistrer(sto, moins, "contrat").temps, 300, "un résultat moins bon ne remplace pas le meilleur");
  const gagne = partie(); gagne.state = "won"; gagne.tick = 100 * TICK; gagne.kills = 1;
  assert.equal(derelictEnregistrer(sto, gagne, "contrat").issue, "won", "une extraction réussie passe devant");
  assert.equal(derelictEnregistrer(sto, s, "contrat").issue, "won");
  assert.deepEqual(sto.cles(), [DERELICT_CLE]);
  assert.equal(derelictEnregistrer(sto, Object.assign(create(7, ARME, DERELICT_MISSION), {state: "dead"}), "contrat"), null, "Hadley n'est pas le Derelict");
  sto.setItem(DERELICT_CLE, "{");
  assert.deepEqual(derelictMeilleurs(sto), {version: 1, contrat: null, sansFin: null});
});

test("carte sans fin du Derelict : septième carte, hors de la liste à six ; règle de paliers inchangée ; aucune victoire", () => {
  assert.equal(CARTES_SANS_FIN.length, 6);
  assert.ok(!CARTES_SANS_FIN.some(v => v.id === DERELICT_SANS_FIN.id || v.mission === DERELICT_SANS_FIN.mission));
  assert.equal(DERELICT_SANS_FIN.regle, REGLE_SANS_FIN);
  assert.equal(data.sans_fin.id, DERELICT_SANS_FIN.id);
  const s = partie(9);
  assert.throws(() => ouvrirSansFin(s, DERELICT_SANS_FIN), /incompatible/, "le module à six entrées refuse la septième");
  assert.throws(() => ouvrirDerelictSansFin(create(9, ARME, DERELICT_MISSION)), /plan du Derelict/);
  const seance = ouvrirDerelictSansFin(s);
  assert.equal(seance.variante, DERELICT_SANS_FIN);
  assert.ok(s.bossSpawned && !s.bossDefeated);
  for (let i = 0; i < 125 * TICK; i++) { keep(s); avancerSansFin(seance, {}, step); }
  assert.notEqual(s.state, "won");
  assert.equal(palierSeance(seance), 1);
  assert.ok(s.quartiers.lieu === "derelict" && s.enemies.length > 0);
  assert.match(derelictGuide(seance.variante, guideSansFin(seance)).signal, /^\[Création du jeu\] Sans fin : Derelict$/);
  assert.throws(() => cloreDerelictSansFin(seance, stockage()), /pas terminée/);
  assert.equal(abandonnerSansFin(seance), true);
  const sto = stockage(), fin = cloreDerelictSansFin(seance, sto);
  assert.ok(fin.record && fin.enregistre && fin.fin === "abandon" && fin.resultat.secondes === 125);
  assert.match(derelictBilan(seance.variante, bilanSansFin(fin, seance.variante)).entete, /^\[Création du jeu\] Sans fin : Derelict$/);
  assert.deepEqual(derelictMeilleurs(sto).sansFin, fin.resultat);
  assert.deepEqual(lireScoresSansFin(sto).meilleurs, {}, "les scores des six cartes ne sont pas touchés");
  assert.ok(!sto.cles().includes(CLE_SANS_FIN));
  const court = ouvrirDerelictSansFin(partie(10)); abandonnerSansFin(court);
  const second = cloreDerelictSansFin(court, sto);
  assert.ok(!second.record && second.meilleur.score === fin.resultat.score, "un score plus bas ne remplace pas le meilleur");
  const film = CARTES_SANS_FIN[0];
  assert.equal(derelictBilan(film, {entete: "[Simulation] x"}).entete, "[Simulation] x", "les six cartes gardent le cadre « Simulation »");
});

test("sauvegarde : une partie du Derelict avec la soute ouverte et ses œufs se reprend ; la forme n'y est pas", () => {
  const s = partie(7);
  for (let i = 0; i < 5; i++) { keep(s); step(s, {}); }
  const copie = restoreRun(serializeRun(s));
  assert.equal(snapshot(copie), snapshot(s));
  assert.deepEqual(Object.keys(copie.quartiers).sort(), ["lieu", "ouverts", "revision", "tenue"]);
});

// ---- Décision 65 : vrai contrat du moteur -----------------------------------------------------------------
test("contrat propre : identifiant dans l'état, plan du Derelict sans option, horde et chronologie de LV-426, sauvegarde", async () => {
  const {create, step, snapshot} = await import("./core.mjs");
  const {serializeRun, restoreRun} = await import("./save.mjs");
  const {isSurvival, survivalTimeline, RUN_MISSIONS, starterWeapon} = await import("./survival.mjs");
  const {META_MISSIONS, LOCKED_MISSIONS} = await import("./meta.mjs");
  const {difficultySupported} = await import("./difficulty.mjs");
  const id = DERELICT_CONTRAT.id, s = create(9, starterWeapon(id), id);
  assert.equal(s.missionId, id);
  assert.equal(s.quartiers?.lieu, "derelict", "plan en quartiers activé par l'identifiant");
  assert.equal(derelictLieu(s), "derelict");
  assert.ok(isSurvival(id) && RUN_MISSIONS.has(id) && META_MISSIONS.has(id) && LOCKED_MISSIONS.has(id) && difficultySupported(id));
  assert.equal(survivalTimeline(id), survivalTimeline("mission_survival"));
  for (let n = 0; n < 600; n++) step(s, {});
  const r = restoreRun(serializeRun(s));
  assert.equal(r.missionId, id); assert.equal(r.quartiers.lieu, "derelict");
  assert.equal(snapshot(r), snapshot(s));
  const hadley = create(9, starterWeapon("mission_survival"), "mission_survival");
  assert.notEqual(hadley.quartiers?.lieu, "derelict", "Hadley sans option reste Hadley");
});
