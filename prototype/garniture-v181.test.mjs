import test from "node:test";
import assert from "node:assert/strict";
import {MOBILIER, PIECES, THEMES, TRACES, VOLUMES, dessinerGarniture, dessinerObjet, garnirPlan, themeDe} from "./garniture-v181.mjs";
import {QUARTIER_DEFS, quartiersPlan} from "./quartiers-v144.mjs";
import {CARTES_QUARTIERS, cartePlan} from "./quartiers-cartes-v144.mjs";
import {SURVIES_QUARTIERS, surviePlan} from "./quartiers-survies-v144.mjs";
import {grammaireArt} from "./quartiers-art-v144.mjs";
import {remanier} from "./remaniement-v175.mjs";

const T = 32;
function toile() {
  const appels = [], ctx = new Proxy({}, {get: (t, k) => k in t ? t[k] : k === "createLinearGradient" ? () => ({addColorStop() {}}) : (...a) => { appels.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; return true; }});
  return {ctx, appels};
}
const plans = () => [["mission_survival", quartiersPlan(7), QUARTIER_DEFS], ["mission_survival", quartiersPlan(81), QUARTIER_DEFS], ["mission_survival", remanier(quartiersPlan(7), () => ({raisons: []})), QUARTIER_DEFS],
  ...SURVIES_QUARTIERS.map(m => [m, surviePlan(m, 7)]), ...CARTES_QUARTIERS.map(m => [m, cartePlan(m, 7)])].map(([m, p, d]) => [m, p, d ?? p.defs]);

test("chaque niveau est garni, partout, sans toucher au plan", () => {
  for (const [m, plan, defs] of plans()) {
    const avant = JSON.stringify([...plan.base]), {objets} = garnirPlan(plan, defs, 7, themeDe(m));
    assert.equal(JSON.stringify([...plan.base]), avant);
    assert.equal(garnirPlan(plan, defs, 7, themeDe(m)).objets, objets, "table gardée");
    defs.forEach((d, k) => {
      const [X, Y, W, H] = d.cases, n = objets.filter(o => o.x >= X * T && o.y >= Y * T && o.x <= (X + W) * T && o.y <= (Y + H) * T).length;
      let sol = 0; plan.zone.forEach((z, i) => { if (z === k + 1 && plan.base[i]) sol++; });
      assert.ok(n >= sol / 75, m + " " + d.id + " : " + n + " objets pour " + sol + " cases");
    });
  }
});

test("un volume couvre des cases pleines ; un meuble tient contre son mur ; rien sur un lieu utile", () => {
  for (const [m, plan, defs] of plans()) {
    const C = plan.cols, utiles = new Set(), vus = new Set(), noter = (x, y) => utiles.add(y * C + x), Te = plan.terrain;
    for (const nom of ["bouches", "cuves", "conduites", "generateurs", "portes"]) for (const e of Te[nom] ?? []) noter(e.x, e.y);
    for (const c of plan.casiers) noter(c[1], c[2]);
    for (const a of plan.sas) if (a.commande) noter(...a.commande);
    noter(...plan.depart); noter(...plan.sortie);
    for (const o of garnirPlan(plan, defs, 7, themeDe(m)).objets) {
      if (o.genre === "volume") { for (let y = o.y / T; y < (o.y + o.h) / T; y++) for (let x = o.x / T; x < (o.x + o.w) / T; x++) assert.equal(plan.base[y * C + x], 0, o.nom); continue; }
      for (const i of o.cases) { assert.equal(plan.base[i], 1, o.nom); assert.ok(!plan.sasCases?.[i]); if (o.genre === "meuble") { assert.ok(!utiles.has(i), m + " " + o.nom); assert.ok(!vus.has(i), "deux meubles sur une case"); vus.add(i); } }
      if (o.genre === "trace") assert.ok(!utiles.has(o.cases[1]));
      else assert.ok(o.h <= 22, o.nom + " laisse au moins dix pixels sur sa case");
    }
  }
});

test("mobilier cohérent : une pièce n'a que ses meubles, sa signature d'abord", () => {
  for (const [nom, liste] of Object.entries(PIECES)) for (const n of liste) assert.ok(MOBILIER[n], nom + " " + n);
  const plan = quartiersPlan(7), {objets, pieces} = garnirPlan(plan, QUARTIER_DEFS, 7);
  assert.ok(new Set(pieces.map(p => p.genre)).size >= 9);
  for (const [m, pl, defs] of plans()) for (const [lieu, genre] of [["infirmerie", "infirmerie"], ["mess", "cantine"], ["armurerie", "armurerie"]]) for (const a of pl.terrain.appuis.filter(v => v.id === lieu)) {
    const p = garnirPlan(pl, defs, 7, themeDe(m)).pieces.find(v => a.x >= v.x && a.y >= v.y && a.x < v.x + v.w && a.y < v.y + v.h); if (p) assert.equal(p.genre, genre, m + " " + lieu);
  }
  let avecSignature = 0;
  for (const p of pieces) {
    const dedans = objets.filter(o => o.genre === "meuble" && o.cases.every(i => { const x = i % plan.cols, y = i / plan.cols | 0; return x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h; }));
    for (const o of dedans) assert.ok(PIECES[p.genre].includes(o.nom), p.genre + " " + o.nom);
    if (dedans.some(o => o.nom === PIECES[p.genre][0])) avecSignature++;
  }
  assert.ok(avecSignature >= pieces.length * .8, avecSignature + "/" + pieces.length);
  for (const [m, pl, defs] of plans()) for (const o of garnirPlan(pl, defs, 7, themeDe(m)).objets) if (["oeuf", "cocon", "nervures"].includes(o.nom)) {
    const k = pl.zone[o.cases[0]] - 1; assert.equal(grammaireArt(defs[k], !!pl.defs), "ruche");
  }
});

test("tous les modèles se dessinent en coordonnées finies, sous tous les thèmes", () => {
  const vus = [...Object.keys(VOLUMES).flatMap(nom => [[64, 64], [32, 96], [160, 64]].map(([w, h]) => ({genre: "volume", nom, w, h}))), ...Object.entries(MOBILIER).map(([nom, m]) => ({genre: "meuble", nom, w: m.l, h: m.d})), ...Object.keys(TRACES).map(nom => ({genre: "trace", nom, w: 56, h: 56}))];
  for (const theme of Object.keys(THEMES)) for (const o of vus) for (const v of [0, 5]) {
    const {ctx, appels} = toile(); dessinerObjet(ctx, {...o, x: 10, y: 20, a: Math.PI / 2, v}, theme);
    assert.ok(appels.length > 5, o.nom); assert.ok(appels.every(a => a.slice(1).every(n => typeof n !== "number" || Number.isFinite(n))), o.nom);
    assert.equal(appels.filter(a => a[0] === "save").length, appels.filter(a => a[0] === "restore").length, o.nom);
  }
});

test("un quartier fermé ne montre pas son mobilier ; la fenêtre limite le dessin", () => {
  const plan = quartiersPlan(7), ouvert = {seed: 7, missionId: "mission_survival", grid: Uint8Array.from(plan.base)}, ferme = {...ouvert, grid: new Uint8Array(plan.base.length)}, tout = {x0: 0, y0: 0, x1: plan.cols, y1: plan.rows};
  const n = dessinerGarniture(toile().ctx, ouvert, plan, QUARTIER_DEFS, tout), f = dessinerGarniture(toile().ctx, ferme, plan, QUARTIER_DEFS, tout);
  assert.equal(f, garnirPlan(plan, QUARTIER_DEFS, 7).objets.filter(o => o.genre === "volume").length); assert.ok(n > f * 4);
  assert.ok(dessinerGarniture(toile().ctx, ouvert, plan, QUARTIER_DEFS, {x0: 10, y0: 10, x1: 30, y1: 30}) < n / 4);
});
