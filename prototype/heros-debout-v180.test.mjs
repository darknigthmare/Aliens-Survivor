import test from "node:test";
import assert from "node:assert/strict";
import {ARMES_BASE_DEBOUT, HEROS_DEBOUT, boucheHerosDebout, dessinerHerosDebout, herosDebout, tenueArme} from "./heros-debout-v180.mjs";
import {PROFILS_ARMES} from "./silhouettes-v176.mjs";
import {COLONIAL_CREW} from "./smartgun-crew.mjs";
import {WEAPON_DEFS} from "./core.mjs";
import {setContextProjection} from "./mission-projection.mjs";
import {drawIndividualHero, drawIndividualWeapon} from "./individual-sprites-v145.mjs";

function toile(vue = "three-quarter") {
  const appels = [], ctx = new Proxy({}, {get: (t, k) => k in t ? t[k] : (...a) => { appels.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; return true; }});
  setContextProjection(ctx, vue);
  return {ctx, appels};
}
const partie = (crewId, weaponId, cap = 0, plus = {}) => ({crewId, weaponId, tick: 100, p: {x: 40, y: 60, r: 8, marineHeading: cap, marineTravelHeading: cap, marineStride: 7, marineLastStep: 100, marineLastShot: -1, ...plus}});

test("chaque héros a un corps debout et chaque arme se tient en main", () => {
  assert.deepEqual(Object.keys(HEROS_DEBOUT).sort(), Object.keys(COLONIAL_CREW).sort());
  assert.equal(new Set(Object.values(HEROS_DEBOUT).map(h => JSON.stringify(h))).size, Object.keys(HEROS_DEBOUT).length, "aucune tenue en double");
  for (const id of Object.keys(WEAPON_DEFS)) assert.equal(Object.hasOwn(PROFILS_ARMES, id) + Object.hasOwn(ARMES_BASE_DEBOUT, id), 1, id);
  for (const [id, w] of Object.entries(WEAPON_DEFS)) if (w.pattern === "melee") assert.ok(tenueArme(id) === "melee" || id === "weapon_power_loader", id);
});

test("dessin fini dans les trois vues, contexte rendu, partie inchangée", () => {
  for (const id of Object.keys(HEROS_DEBOUT)) for (const cap of [0, 1.4, -1.5, 3]) {
    const run = partie(id, "weapon_m41a", cap), avant = JSON.stringify(run), {ctx, appels} = toile();
    assert.equal(dessinerHerosDebout(ctx, run), true, id);
    assert.ok(appels.length > 200 && appels.every(a => a.slice(1).every(v => typeof v !== "number" || Number.isFinite(v))), id);
    assert.equal(appels.filter(a => a[0] === "save").length, appels.filter(a => a[0] === "restore").length);
    assert.ok(!appels.some(a => a[0] === "drawImage")); assert.equal(JSON.stringify(run), avant);
  }
  for (const w of Object.keys(WEAPON_DEFS)) assert.equal(dessinerHerosDebout(toile().ctx, partie("marine", w, 2.5)), true, w);
});

test("vue de dessus, héros ou arme inconnus : rien n'est dessiné", () => {
  assert.equal(herosDebout(toile("topdown").ctx, partie("marine", "weapon_m41a")), false);
  for (const run of [partie("inconnu", "weapon_m41a"), partie("marine", "unarmed"), partie("marine", undefined)]) { const {ctx, appels} = toile(); assert.equal(dessinerHerosDebout(ctx, run), false); assert.equal(appels.length, 0); }
});

test("le moteur de sprites passe par ce corps et n'ajoute pas une seconde arme", () => {
  const {ctx} = toile(), run = partie("sergeant_apone", "weapon_m42a");
  assert.equal(drawIndividualHero(ctx, run), true); assert.equal(drawIndividualWeapon(ctx, run), true);
});

test("bouche du canon : devant le corps, à hauteur de poitrine, du côté visé ; recul puis retour", () => {
  const {ctx} = toile(), b = (cap, plus) => boucheHerosDebout(ctx, partie("marine", "weapon_m41a", cap, plus));
  assert.ok(b(0).x > 15 && b(Math.PI).x < -15 && b(0).y < -20 && b(0).hauteur < -20);
  assert.ok(Math.abs(Math.cos(b(Math.PI).angle) + 1) < 1e-6);
  assert.ok(b(Math.PI / 2).y > b(-Math.PI / 2).y, "vers le bas de l'écran quand on vise en bas");
  assert.ok(b(0, {marineLastShot: 100}).x < b(0).x && b(0, {marineLastShot: 90}).x === b(0).x);
  assert.equal(boucheHerosDebout(toile("topdown").ctx, partie("marine", "weapon_m41a")), null);
});
