// v1.75 — Remaniement des plans en quartiers (prototype/remaniement-v175.mjs, bible 212).
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, addEnemy, rebuildNav, TILE} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {QUARTIER_DEFS, quartiersPlan, validerPlan, quartiersGrille, activerQuartiersVue, activerQuartiers, quartiersStep} from "./quartiers-v144.mjs";
import {CARTES_QUARTIERS, cartePlan, validerCarte} from "./quartiers-cartes-v144.mjs";
import {SURVIES_QUARTIERS, surviePlan, validerSurvie} from "./quartiers-survies-v144.mjs";
import {derelictPlan, validerDerelict} from "./quartiers-derelict-v144.mjs";
import {REMANIEMENT, remanier, activerRemaniement, remaniementActif, revisionPlan, distancesAuMur, partSansIssue, dessinerGuide} from "./remaniement-v175.mjs";

const FAMILLES = [["hadley", quartiersPlan, validerPlan], ["derelict", derelictPlan, validerDerelict],
  ...CARTES_QUARTIERS.map(m => [m, s => cartePlan(m, s), validerCarte]), ...SURVIES_QUARTIERS.map(m => [m, s => surviePlan(m, s), validerSurvie])];
const defsDe = p => p.defs ?? QUARTIER_DEFS;
const hadley = (seed = 7, options = {}) => create(seed, "weapon_m41a", "mission_survival", undefined, {quartiers: true, remaniement: true, ...options});

test("éteint par défaut ; la vue l'allume, &plan=v144 et &plan=ancien l'éteignent, le défi du jour garde l'ancien plan", () => {
  assert.equal(remaniementActif(), false);
  assert.equal(hadley(7, {remaniement: undefined}).quartiers.revision, 1);
  try {
    for (const [q, voulu] of [["", true], ["?plan=v144", false], ["?plan=ancien", false]]) { activerQuartiersVue({search: q}); assert.equal(remaniementActif(), voulu, q); }
    activerRemaniement(true);
    assert.equal(revisionPlan({}), 2);
    assert.equal(revisionPlan({rules: {daily: true}}), 1);
  } finally { activerRemaniement(false); activerQuartiers(false); }
});

test("tous les plans remaniés restent valides, déterministes, et l'ancien plan n'est pas touché", () => {
  for (const [nom, plan, valider] of FAMILLES) for (let seed = 1; seed <= 12; seed++) {
    const avant = plan(seed), base = avant.base.slice(), p = remanier(avant, valider), v = valider(p);
    assert.ok(v.ok, `${nom} ${seed} : ${v.raisons}`);
    assert.deepEqual(avant.base, base);
    assert.equal(remanier(avant, valider), p, "un seul objet par plan");
    if (seed === 1) assert.deepEqual(remanier({...avant}, valider).base, p.base, nom + " : même graine, même plan");
    assert.equal(p.revision, 2);
    assert.ok(p.casiers.length >= avant.casiers.length && p.casiers.length <= Math.max(12, avant.casiers.length), "aucun casier perdu");
    for (const [, x, y] of p.casiers) assert.ok(p.base[y * p.cols + x], "casier au sol");
    for (const o of p.points) assert.ok(distancesAuMur(p)[Math.floor(o.y / TILE) * p.cols + Math.floor(o.x / TILE)] >= 2, "point d'apparition dégagé");
  }
});

test("défauts mesurés : presque plus de poche, des places dans chaque bloc, des couverts dans chaque extérieur", () => {
  for (const [nom, plan, valider] of FAMILLES) for (let seed = 1; seed <= 6; seed++) {
    const a = plan(seed), p = remanier(a, valider), apres = partSansIssue(p), d = distancesAuMur(p);
    defsDe(p).forEach((q, k) => {
      if (q.id === "pilote") assert.ok(apres[k] > .3, "la salle du pilote garde son passage unique (bible 181 §7)");
      else assert.ok(apres[k] < .1, `${nom} ${seed} ${q.id} : ${apres[k]}`);
      if (q.grammaire === "bloc") assert.ok(p.places.some(s => s.quartier === k), nom + " : une place dans " + q.id);
      if (q.grammaire === "exterieur") {
        assert.ok(nom === "derelict" || p.terrain.appuis.some(v => v.quartier === q.id), nom + " : un point d'appui dans " + q.id);
        let nu = 0, sol = 0;
        for (let i = 0; i < d.length; i++) if (p.zone[i] === k + 1) { sol++; if (d[i] > 8) nu++; }
        assert.ok(nu / sol < .06, `${nom} ${seed} ${q.id} : ${nu}/${sol} cases loin de tout couvert`);
      }
    });
  }
});

test("Hadley : deux sas vers l'habitation, la commande ajoutée ouvre le quartier", () => {
  const s = hadley(7), p = remanier(quartiersPlan(7), validerPlan), sas = p.sas.filter(a => a.quartier === 1);
  assert.equal(sas.length, 2);
  Object.assign(s.p, sas[1].point); rebuildNav(s);
  for (let i = 0; i < 181; i++) quartiersStep(s, {event() {}, clearLine: () => true, restoreGrid(v) { v.grid = quartiersGrille(v); }});
  assert.equal(s.quartiers.ouverts[0], true);
});

test("nid : la ruche qui s'ouvre pose ses œufs, une seule fois, et garde ses deux casiers", () => {
  const s = hadley(7), p = remanier(quartiersPlan(7), validerPlan);
  assert.ok(p.nid && p.nid.oeufs.length >= 5);
  assert.equal(p.casiers.filter(c => c[0] === p.nid.quartier && Math.abs(c[1] - p.nid.x) <= 1 && c[2] === p.nid.y).length, 2);
  const api = {event() {}, clearLine: () => false, restoreGrid(v) { v.grid = quartiersGrille(v); }, addEnemy}, oeufs = () => s.enemies.filter(e => e.type === "egg").length;
  assert.equal(oeufs(), 0);
  s.tick = 22 * 60 * 60; quartiersStep(s, api);
  assert.equal(oeufs(), p.nid.oeufs.length);
  s.tick++; quartiersStep(s, api);
  assert.equal(oeufs(), p.nid.oeufs.length);
});

test("sauvegarde : la révision 2 se reprend sur son plan, la révision 1 sur l'ancien, la partie tourne", () => {
  for (const revision of [1, 2]) {
    const s = hadley(11, {remaniement: revision === 2});
    for (let i = 0; i < 120; i++) step(s, {});
    const r = restoreRun(serializeRun(s));
    assert.equal(r.quartiers.revision, revision);
    assert.deepEqual(r.grid, s.grid);
  }
  assert.notDeepEqual(hadley(11).grid, hadley(11, {remaniement: false}).grid);
});

test("lignes peintes : elles suivent le sol jusqu'à chaque commande, aucune hors des installations humaines", () => {
  const p = remanier(quartiersPlan(7), validerPlan);
  for (const i of p.guides.keys()) assert.ok(p.base[i], "ligne au sol");
  for (const a of p.sas) if (p.zone[a.commande[1] * p.cols + a.commande[0]] <= 4) assert.ok(p.guides.has(a.commande[1] * p.cols + a.commande[0]), "ligne jusqu'au sas");
  assert.equal(remanier(derelictPlan(7), validerDerelict).guides.size, 0, "rien sur la roche ni dans l'épave");
  let n = 0;
  const ctx = {fillRect() { n++; }};
  for (const i of p.guides.keys()) dessinerGuide(ctx, p, i % p.cols, Math.floor(i / p.cols));
  assert.ok(n > p.guides.size / 2);
  assert.ok(REMANIEMENT.status === "PROVISOIRE");
});
