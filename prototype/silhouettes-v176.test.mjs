import test from "node:test";
import assert from "node:assert/strict";
import {ANATOMIES, PROFILS_ARMES, dessinerAnatomie, dessinerAnatomieDebout, dessinerProfilArme, drawArmeProfil} from "./silhouettes-v176.mjs";
import {ROSTER_BY_ID} from "./franchise-roster.mjs";
import {filmCreatureForType} from "./film-creatures.mjs";
import {WEAPON_DEFS} from "./core.mjs";
import {NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {ARMES_V142_IDS} from "./armes-v142.mjs";
import {individualSpriteForView} from "./individual-sprites-v145.mjs";
import {setContextProjection} from "./mission-projection.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";

function toile() {
  const points = [], appels = [];
  const ctx = new Proxy({}, {get: (t, k) => k in t ? t[k] : (...a) => {
    appels.push([k, ...a]);
    if (k === "moveTo" || k === "lineTo") points.push(Math.hypot(a[0], a[1]));
    if (k === "ellipse") points.push(Math.hypot(a[0], a[1]) + Math.max(a[2], a[3]));
  }, set: (t, k, v) => { t[k] = v; return true; }});
  return {ctx, points, appels};
}

test("toute créature privée de sprite pour une caméra a une anatomie propre", () => {
  for (const id of Object.keys(ROSTER_BY_ID)) {
    const couvert = ["topdown", "three-quarter"].every(v => individualSpriteForView(id, v));
    if (!couvert && id !== "fr_hammerpede") assert.ok(Object.hasOwn(ANATOMIES, id), id); // hammerpede : ver déjà propre à l'espèce
  }
  for (const id of Object.keys(ANATOMIES)) assert.ok(Object.hasOwn(ROSTER_BY_ID, id), id);
});

test("anatomie : dessin fini, sans image, sous la marge d'affichage de 3 rayons", () => {
  for (const id of Object.keys(ANATOMIES)) for (const tick of [0, 7, 31]) {
    const {ctx, points, appels} = toile();
    assert.equal(dessinerAnatomie(ctx, id, 10, tick), true);
    assert.ok(points.length > 10 && points.every(Number.isFinite) && Math.max(...points) <= 30, id + " " + Math.max(...points));
    assert.ok(!appels.some(a => a[0] === "drawImage"), id);
  }
  assert.equal(dessinerAnatomie(toile().ctx, "fr_inconnu", 10, 0), false);
});

test("traits distinctifs : dôme de 1979, coureur à quatre pattes sans tubes, Rôdeur rougeâtre, Deacon et Newborn sans queue", () => {
  const A = ANATOMIES;
  assert.deepEqual([A.fr_big_chap.tete, A.fr_big_chap.tubes], ["dome", 2]);
  assert.deepEqual([A.fr_runner.quatre, A.fr_runner.tubes], [true, 0]);
  assert.equal(A.fr_resurrection_warrior.digit, true);
  assert.equal(A.fr_f79_chestburster.bras, 0);
  assert.equal(A.fr_deacon.queue, "aucune"); assert.equal(A.fr_newborn.queue, "aucune");
  for (const id of ["fr_crusher", "fr_fte_crusher", "fr_dd_crusher"]) assert.ok(A[id].quatre && A[id].tete === "belier", id);
  const [r, v] = [1, 3].map(i => parseInt(A.fr_prowler.peau.slice(i, i + 2), 16));
  assert.ok(r > v * 1.5, "Rôdeur : dominante rouge");
});

test("armes : chaque arme ajoutée depuis la v1.25 a un profil compact ; la dotation de base garde ses sprites", () => {
  const base = Object.keys(WEAPON_DEFS).slice(0, 13);
  for (const id of Object.keys(WEAPON_DEFS)) assert.equal(Object.hasOwn(PROFILS_ARMES, id), !base.includes(id), id);
  for (const id of [...Object.keys(NEW_WEAPON_DEFS), ...ARMES_V142_IDS]) assert.ok(PROFILS_ARMES[id].length >= 3, id);
  assert.equal(new Set(Object.values(PROFILS_ARMES).map(p => JSON.stringify(p))).size, Object.keys(PROFILS_ARMES).length, "aucun profil en double");
  for (const id of Object.keys(PROFILS_ARMES)) { // silhouette finie, dans le cadre de l'image mise en cache
    const {ctx, appels} = toile(); dessinerProfilArme(ctx, id, 0);
    const xy = appels.filter(a => a[0] === "moveTo" || a[0] === "lineTo");
    assert.ok(xy.length > 40 && xy.every(([, x, y]) => x >= -.5 && x <= 26 && Math.abs(y) <= 7), id + " " + xy.find(([, x, y]) => !(x >= -.5 && x <= 26 && Math.abs(y) <= 7)));
  }
  const sens = cap => { const {ctx, appels} = toile(); dessinerProfilArme(ctx, "weapon_m42a", 5, cap); return appels.some(a => a[0] === "scale" && a[2] < 0); };
  assert.deepEqual([0, 1, Math.PI, -2].map(sens), [false, false, true, true], "poignée vers le bas des deux côtés");
  assert.equal(dessinerProfilArme(toile().ctx, "weapon_m41a", 5), false);
  assert.equal(drawArmeProfil(toile().ctx, {weaponId: "weapon_ithaca37", p: {x: 1, y: 2, r: 8, angle: 0}}), true);
  assert.equal(drawArmeProfil(toile().ctx, {weaponId: "weapon_m41a", p: {x: 1, y: 2}}), false);
});

test("le moteur de rendu passe par l'anatomie et ne modifie pas l'ennemi", () => {
  const e = {id: 1, type: "fr_big_chap", x: 0, y: 0, r: 11, rWindup: 0, rTicks: 0, rAngle: 0}, avant = JSON.stringify(e);
  assert.equal(filmCreatureForType("fr_big_chap"), "big_chap");
  const {ctx, appels} = toile();
  assert.equal(drawFranchiseEnemy(ctx, e, {x: 50, y: 0}, 3), true);
  assert.ok(appels.length > 100); assert.equal(JSON.stringify(e), avant);
});

test("trois quarts : corps dressé, pieds au sol ; larves et facehuggers restent au ras du sol", () => {
  for (const [id, A] of Object.entries(ANATOMIES)) {
    const {ctx, points, appels} = toile(), debout = dessinerAnatomieDebout(ctx, id, 10, 5);
    assert.equal(debout, !["larve", "facehugger"].includes(A.corps), id);
    if (!debout) continue;
    assert.ok(points.every(Number.isFinite), id);
    const ys = appels.filter(a => a[0] === "moveTo" || a[0] === "lineTo").map(a => a[2]);
    assert.ok(Math.max(...ys) <= 3 && Math.min(...ys) >= -64, id + " " + Math.min(...ys));
  }
  const e = {id: 1, type: "fr_engineer", x: 0, y: 0, r: 14, rWindup: 0, rTicks: 0, rAngle: 0};
  const {ctx, appels} = toile(); setContextProjection(ctx, "three-quarter");
  const portee = x => { appels.length = 0; assert.equal(drawFranchiseEnemy(ctx, e, {x, y: 0}, 3), true); return appels.filter(a => a[0] === "lineTo").reduce((n, a) => n + a[1], 0); };
  assert.ok(portee(50) * portee(-50) < 0, "tourné du côté de la cible");
  assert.ok(!appels.some(a => a[0] === "scale" && a[1] < 0), "sans miroir du contexte");
});

test("v1.78 : corps en volume (cinq tons ou plus), poses neuves limitées par image", () => {
  for (const id of Object.keys(ANATOMIES)) {
    const tons = new Set(), {ctx} = toile(), noter = new Proxy(ctx, {set: (t, k, v) => { if (k === "fillStyle") tons.add(v); t[k] = v; return true; }});
    dessinerAnatomie(noter, id, 10, 0);
    assert.ok(tons.size >= 5 && [...tons].every(c => /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(c)), id + " " + [...tons].find(c => !/^#[0-9a-f]{6,8}$/i.test(c)));
  }
  let creees = 0, horloge = 1e6; const vrai = performance.now;
  globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; creees++; } getContext() { return new Proxy({}, {get: (t, k) => t[k] ?? (() => ({addColorStop() {}})), set: (t, k, v) => { t[k] = v; return true; }}); } };
  performance.now = () => horloge;
  try {
    const {ctx, appels} = toile(), cycle = Math.PI * 2 / .14;
    for (let i = 0; i < 16; i++) dessinerAnatomie(ctx, "fr_big_chap", 10, (i + .5) * cycle / 16);
    assert.equal(creees, 4, "trois poses et le grain"); assert.equal(appels.filter(a => a[0] === "drawImage").length, 16);
    for (let n = 0; n < 6; n++) { horloge += 16; for (let i = 0; i < 16; i++) dessinerAnatomie(ctx, "fr_big_chap", 10, (i + .5) * cycle / 16); }
    assert.equal(creees, 17, "les seize poses finissent par exister");
  } finally { delete globalThis.OffscreenCanvas; performance.now = vrai; }
});
