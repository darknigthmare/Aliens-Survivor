import test from "node:test";
import assert from "node:assert/strict";
import {eclairement, porteeLumens, retrait, visibilite, opaciteZone, sourcesDeZone, LUMIERE} from "./lumiere-v172.mjs";

test("lumens : loi en 1/d² et portée cohérente", () => {
  assert.ok(Math.abs(eclairement(1000, 2) / eclairement(1000, 4) - 4) < 1e-9);
  const r = porteeLumens(600);
  assert.ok(Math.abs(eclairement(600, r) - LUMIERE.luxMin) < 1e-9);
  assert.ok(retrait(eclairement(600, 7.2)) > 0.6, "la lampe garde l'ancien rayon lisible");
  assert.ok(retrait(0) === 0 && retrait(1e6) > 0.999);
});

test("visibilité : un mur arrête les rayons", () => {
  const zone = {w: 20, h: 20, walls: [[12, 0, 1, 20]]};
  const opaque = opaciteZone(zone);
  assert.equal(opaciteZone(zone), opaque, "grille en cache par zone");
  const pts = visibilite(10, 10, 8, opaque);
  assert.equal(pts.length, LUMIERE.rayons);
  assert.ok(Math.max(...pts.map(([x]) => x)) < 12.5, "aucun rayon ne traverse le mur");
  assert.ok(Math.min(...pts.map(([x]) => x)) < 3, "à l'ouest, la portée complète");
  const cone = visibilite(10, 10, 8, opaque, {cap: Math.PI, demi: .3});
  assert.deepEqual(cone[0], [10, 10]);
  assert.ok(cone.slice(1).every(([x]) => x < 10));
});

test("sources de zone : seuls les props lumineux", () => {
  const s = sourcesDeZone({props: [{kind: "console", x: 1, y: 1, h: 1}, {kind: "crate", x: 2, y: 2}, {kind: "furnace", x: 3, y: 3, h: 4}]});
  assert.equal(s.length, 2);
  assert.ok(s[1].lumens > s[0].lumens);
});
