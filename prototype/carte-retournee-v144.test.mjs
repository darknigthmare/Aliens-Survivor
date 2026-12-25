// v1.44 — Carte retournée et panneau propre du largage (bible 179, bible 180 §6 et §9).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, choose, snapshot} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {settleRun, newProfile, runCredits} from "./meta.mjs";
import {starterWeapon} from "./survival.mjs";
import {ALERT, MAX_ALERT} from "./dynamic-alert.mjs";
import {inDarkness} from "./sensing.mjs";
import {enemyBirthHpFactor} from "./dynamic-alert.mjs";
import {RETOURNEE, retourneeRegles, retourneeOptions, retourneeAdmise, retourneeValide, retourneeProposee, retourneeLignes, armerRetournee, activerRetourneeVue} from "./carte-retournee-v144.mjs";
import {PANNEAU_LARGAGE, panneauLargage, toucheCaisseRefusee, caisseOuverte, caisseChoisie} from "./largage-panneau-v144.mjs";
import {LARGAGE} from "./survie-largage-v143.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/gameplay-retournee.v144.json", import.meta.url), "utf8"));
const M = "mission_survival", base = {directives: [], alert: 0, daily: ""};
const partie = (options = {}, seed = 7, mission = M) => create(seed, starterWeapon(mission), mission, undefined, options);

test("registre : un seul chiffre nouveau, PROVISOIRE, égal au code ; valeurs reprises", () => {
  assert.equal(data.retournee.new_values.alerteEnPlus.value, RETOURNEE.alerteEnPlus);
  assert.equal(data.retournee.new_values.alerteEnPlus.status, "PROVISOIRE");
  assert.equal(data.retournee.reused.resistance.value, ALERT.enemyHp);
  assert.equal(RETOURNEE.directive, "panne");
});

test("sans option : aucune partie de référence ne change (600 pas)", () => {
  const a = partie(), b = partie({retournee: null});
  assert.equal(a.retournee, null);
  for (let i = 0; i < 600; i++) { step(a, {}); step(b, {}); }
  assert.deepEqual(snapshot(a), snapshot(b));
});

test("règles retournées : panne ajoutée, alerte relevée et plafonnée, trois directives au plus", () => {
  assert.deepEqual(retourneeRegles(base), {directives: ["panne"], alert: 1, daily: ""});
  assert.deepEqual(retourneeRegles({directives: ["panne"], alert: MAX_ALERT, daily: ""}).alert, MAX_ALERT);
  assert.deepEqual(retourneeRegles({directives: ["silence", "munitions", "flamme"], alert: 2, daily: ""}).directives, ["silence", "munitions", "panne"]);
  assert.equal(retourneeAdmise(M, base), true);
  assert.equal(retourneeAdmise(M, {...base, daily: "2026-12-15"}), false, "hors défi quotidien");
  assert.equal(retourneeAdmise("mission_extract", base), false);
  assert.equal(retourneeAdmise("mission_survival_endless", base), false);
});

test("option de vue : armement unique et adresse &retournee=1", () => {
  const o = {rules: base, difficulty: "colonial"};
  assert.equal(retourneeOptions(M, o), o, "sans armement, options inchangées");
  armerRetournee(base);
  const r = retourneeOptions(M, o);
  assert.deepEqual(r.rules, {directives: ["panne"], alert: 1, daily: ""});
  assert.deepEqual(r.retournee, {regles: base});
  assert.equal(retourneeOptions(M, o), o, "armement consommé");
  assert.equal(activerRetourneeVue({search: "?retournee=1"}), true);
  assert.ok(retourneeOptions(M, o).retournee); assert.ok(retourneeOptions(M, o).retournee, "l'adresse vaut pour chaque création");
  assert.equal(retourneeOptions("mission_extract", o).retournee, undefined);
  activerRetourneeVue({search: ""});
  assert.equal(retourneeOptions(M, o), o);
});

test("partie retournée : pénombre, PV des nouveaux contacts relevés, sauvegarde, bilan à part", () => {
  armerRetournee(base);
  const s = partie(retourneeOptions(M, {rules: base}));
  assert.deepEqual(s.retournee, {regles: base});
  assert.equal(inDarkness(s), true);
  assert.equal(enemyBirthHpFactor(s, {}), 1 + ALERT.enemyHp * 1);
  assert.equal(inDarkness(partie()), false);
  assert.match(retourneeLignes(s)[0][1], /retournée/);
  const r = restoreRun(serializeRun(s));
  assert.deepEqual(r.retournee, s.retournee);
  assert.equal(retourneeValide({...JSON.parse(serializeRun(s)).run ?? s, retournee: {regles: {...base, alert: 3}}}), false);
  // Ancienne sauvegarde : pas de champ retournee.
  const ancienne = JSON.parse(serializeRun(partie()));
  const cible = ancienne.run ?? ancienne; delete cible.retournee;
  assert.equal(restoreRun(JSON.stringify(ancienne)).retournee, null);
  // Bilan : crédits versés, ni meilleur score ni déblocage.
  s.state = "won"; s.tick = 60 * 60 * 31; s.kills = 5000;
  assert.equal(retourneeProposee(s), false, "pas de retournée d'une retournée");
  const profil = newProfile(), credits = runCredits(s), avant = {...profil, unlocks: [...profil.unlocks]};
  const res = settleRun(profil, s);
  assert.equal(res.retournee, true); assert.deepEqual(res.unlocked, []);
  assert.equal(profil.credits, avant.credits + credits); assert.equal(profil.bestScore, avant.bestScore);
  assert.deepEqual(profil.unlocks, avant.unlocks); assert.equal(profil.runs, avant.runs + 1);
  const v = partie(); v.state = "won"; assert.equal(retourneeProposee(v), true);
});

test("panneau du largage : titre et texte propres, sans Renouveler/Passer/Écarter, touches refusées", () => {
  const s = partie({genre2: {duree: 30}});
  s.nextSpawn = 1e9;
  Object.assign(s.genre2.largage, {etat: "choix", at: 1, x: s.p.x, y: s.p.y, paye: LARGAGE.cost});
  s.p.xp = 0; step(s, {});
  assert.equal(s.state, "upgrade"); assert.equal(s.offers.length, 3);
  assert.equal(caisseOuverte(s), true);
  const bouton = () => ({hidden: false, textContent: ""});
  const el = {titre: bouton(), texte: {hidden: true, textContent: ""}, renouveler: bouton(), passer: bouton(), ecarter: bouton()};
  assert.equal(panneauLargage(s, el), true);
  assert.equal(el.titre.textContent, PANNEAU_LARGAGE.titre); assert.equal(el.texte.hidden, false);
  assert.ok(el.renouveler.hidden && el.passer.hidden && el.ecarter.hidden);
  for (const k of ["r", "x", "b"]) assert.equal(toucheCaisseRefusee(s, k), true);
  assert.equal(toucheCaisseRefusee(s, "1"), false);
  assert.equal(choose(s, s.offers[0]), true); caisseChoisie(s);
  assert.equal(caisseOuverte(s), false);
  const el2 = {titre: bouton(), texte: {hidden: false, textContent: ""}};
  assert.equal(panneauLargage(s, el2), false); assert.equal(el2.texte.hidden, true);
  // Montée de niveau ordinaire : le panneau du largage n'agit pas.
  const n = partie({genre2: {duree: 30}}); n.state = "upgrade"; assert.equal(caisseOuverte(n), false);
});
