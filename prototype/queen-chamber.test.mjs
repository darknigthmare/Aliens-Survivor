// v1.24 (BL-COH-28) : Chambre de la Reine générée par seed, Opération seulement.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, restoreGrid, floor, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {generateChamber, validChamber, chamberGrid, chamberMouths, CHAMBER_MODULES, CHAMBER_MODULE_IDS, COLUMN_SITES} from "./queen-chamber.mjs";
import {broodGrid, NEST} from "./queen-site.mjs";

test("chambre : tirage déterministe, valide, sans repli sur 300 seeds, variété de modules", () => {
  const seen = new Set();
  for (let i = 1; i <= 300; i++) {
    const a = generateChamber(i * 7919), b = generateChamber(i * 7919);
    assert.deepEqual(a, b);
    assert.ok(!a.fallback, "seed " + i);
    assert.ok(validChamber(a.modules, a.columns));
    assert.ok(a.modules.length >= 2 && a.modules.length <= 4 && a.columns.length >= 1 && a.columns.length <= 3);
    seen.add(a.modules.join() + "|" + a.columns.join(";"));
  }
  assert.ok(seen.size >= 50, "combinaisons " + seen.size);
});

test("chambre : le validateur refuse modules inconnus, doublons, sites hors liste et colonnes qui bloquent", () => {
  assert.ok(validChamber([], []));
  assert.ok(!validChamber(["inconnu"], []));
  assert.ok(!validChamber(["galerie_nord", "galerie_nord"], []));
  assert.ok(!validChamber([], [[30, 15]]));
  assert.ok(!validChamber([], [[32, 11], [32, 11]]));
  assert.ok(!validChamber([], [[39, 26]]));
  for (const id of CHAMBER_MODULE_IDS) assert.ok(validChamber([id], []), id);
  for (const site of COLUMN_SITES) assert.ok(validChamber([], [site]), site.join());
});

test("chambre : l'Opération la tire, le scénario court garde la chambre fixe", () => {
  const op = create(4242, "weapon_m41a", "mission_queen_operation", "marine");
  assert.ok(op.chamber && op.chamber.modules.length >= 2);
  assert.deepEqual([...op.grid], [...chamberGrid(op.chamber, false)]);
  const short = create(4242, "weapon_m41a", "mission_queen_lv426", "marine");
  assert.equal(short.chamber, null);
  assert.deepEqual([...short.grid], [...broodGrid(64, 44, false)]);
  const surv = create(4242, "weapon_m41a", "mission_survival", "marine");
  assert.equal(surv.chamber, null);
});

test("chambre : galeries creusées, colonnes pleines, bouches de module ajoutées et praticables", () => {
  const op = create(99, "weapon_m41a", "mission_queen_operation", "marine");
  for (const id of op.chamber.modules) {
    const [x, y] = CHAMBER_MODULES[id].carve[0];
    assert.equal(op.grid[y * 64 + x], 1, id);
  }
  for (const [x, y] of op.chamber.columns) assert.equal(op.grid[y * 64 + x], 0);
  for (const m of chamberMouths(op.chamber)) assert.ok(floor(op.grid, m.x, m.y));
  op.queen.phase = "escape";
  restoreGrid(op);
  assert.deepEqual([...op.grid], [...chamberGrid(op.chamber, true)]);
});

test("chambre : sauvegarde restaurée, chambre falsifiée refusée, ancienne Opération sans chambre acceptée", () => {
  const op = create(321, "weapon_m41a", "mission_queen_operation", "marine");
  for (let i = 0; i < 30; i++) step(op, {x: 1, y: 0});
  const back = restoreRun(serializeRun(op));
  assert.deepEqual(back.chamber, op.chamber);
  assert.deepEqual([...back.grid], [...op.grid]);
  const raw = JSON.parse(serializeRun(op)), run = raw.run ?? raw;
  run.chamber = {modules: ["galerie_nord"], columns: [[30, 15]]};
  assert.throws(() => restoreRun(JSON.stringify(raw)));
  delete run.chamber;
  const legacy = restoreRun(JSON.stringify(raw));
  assert.deepEqual(legacy.chamber, {modules: [], columns: []});
  const short = JSON.parse(serializeRun(create(1, "weapon_m41a", "mission_queen_lv426", "marine")));
  (short.run ?? short).chamber = {modules: ["galerie_nord"], columns: []};
  assert.throws(() => restoreRun(JSON.stringify(short)));
});

test("chambre : la Reine reste au siège et le départ atteint l'appel de l'ascenseur", () => {
  const op = create(77, "weapon_m41a", "mission_queen_operation", "marine");
  assert.ok(floor(op.grid, NEST.seat.x, NEST.seat.y));
  assert.ok(floor(op.grid, NEST.call.x, NEST.call.y));
  assert.ok(op.nav[Math.floor(NEST.call.y / 32) * 64 + Math.floor(NEST.call.x / 32)] >= 0);
});
