// v1.77 : chargeur de 99 coups du M41A et reprise des parties enregistrées avec l'ancien (30).
import test from "node:test";
import assert from "node:assert/strict";
import {WEAPON_DEFS, create, equipWeapon} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";

test("M41A : 99 coups, cadence inchangée", () => {
  const w = WEAPON_DEFS.weapon_m41a;
  assert.deepEqual([w.mag, w.interval, w.reload], [99, 14, 150]);
  assert.equal(create(1).p.ammo, 99);
});

test("ancienne sauvegarde : le chargeur garde sa part de remplissage, arme tenue ou secondaire ; un chargeur inventé est refusé", () => {
  const doc = JSON.parse(serializeRun(create(1)));
  const reprise = (mag, ammo) => { const d = structuredClone(doc); Object.assign(d.run.p, {mag, ammo}); return restoreRun(JSON.stringify(d)).p; };
  assert.deepEqual([reprise(30, 30).ammo, reprise(30, 10).ammo, reprise(30, 0).ammo, reprise(30, 10).mag], [99, 33, 0, 99]);
  assert.throws(() => reprise(45, 45));
  assert.throws(() => reprise(31, 31), "31 coups sans charge tactique");
  const s = create(2, "weapon_m56"); equipWeapon(s, "weapon_m41a");
  const d = JSON.parse(serializeRun(s)); Object.assign(d.run.supportWeapons[0], {mag: 30, ammo: 15});
  assert.deepEqual([restoreRun(JSON.stringify(d)).supportWeapons[0].mag, restoreRun(JSON.stringify(d)).supportWeapons[0].ammo], [99, 50]);
});
