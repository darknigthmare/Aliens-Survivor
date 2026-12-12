// v1.26 (BL-COH-35) : secteur modulaire par Survie de film.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, layout, TICK, COLS, field, fits, center, addEnemy, rebuildNav} from "./core.mjs";
import {createHash} from "node:crypto";
import {SURVIVAL_ELITE_TIMES} from "./survival.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {FILM_SECTORS, FILM_SECTOR_MISSIONS, sectorPlanFor, planOfSector} from "./film-sectors.mjs";
import {generateSector, validSector, buildSector, HADLEY_PLAN, LEGACY_HADLEY_PLAN, MODULE_IDS, moduleSpawnPoints} from "./survival-sector.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";
import {runDossiers} from "./meta.mjs";
const DOSSIER_RE = /^(enemy|weapon|evolution|place):[a-z0-9_:]{1,60}$/;

test("chaque Survie de film a un plan de secteur, distinct de Hadley's Hope", () => {
  assert.deepEqual([...FILM_SECTOR_MISSIONS].sort(), [...FILM_MISSIONS].sort());
  for (const id of FILM_SECTOR_MISSIONS) {
    const def = FILM_SECTORS[id], plan = sectorPlanFor(id);
    assert.equal(def.labels.length, 6);
    assert.equal(Object.keys(def.modules).length, 6);
    assert.ok(Object.values(def.modules).some(m => m.loop) && Object.values(def.modules).some(m => m.nest));
    for (const mid of Object.keys(def.modules)) assert.ok(!MODULE_IDS.includes(mid) && DOSSIER_RE.test("place:module:" + mid), mid);
    assert.notEqual(plan, HADLEY_PLAN);
  }
  assert.equal(sectorPlanFor("mission_survival"), HADLEY_PLAN);
});

test("1000 graines par film : secteur valide, sans repli, chaque module tiré", () => {
  const base = layout();
  for (const id of FILM_SECTOR_MISSIONS) {
    const plan = sectorPlanFor(id), seen = new Set();
    for (let seed = 1; seed <= 1000; seed++) {
      const r = generateSector(base, seed, plan);
      assert.ok(!r.fallback, id + " graine " + seed);
      assert.ok(validSector(base, r.modules, r.barricades, plan));
      const grid = buildSector(base, r.modules, r.barricades, plan), nav = field(grid, plan.anchors[0][1] * COLS + plan.anchors[0][0], 17);
      for (const point of moduleSpawnPoints(r.modules, plan))
        assert.ok(nav[Math.floor(point.y / 32) * COLS + Math.floor(point.x / 32)] >= 0, id + " spawn " + seed);
      for (let i = 0; i < grid.length; i++) {
        const c = center(i % COLS, (i / COLS) | 0);
        if (fits(grid, c.x, c.y, 17)) assert.ok(nav[i] >= 0, id + " large-body pocket seed " + seed);
      }
      r.modules.forEach(m => seen.add(m));
    }
    assert.equal(seen.size, 6, id);
  }
});

test("les modules d'un film sont refusés par un autre plan", () => {
  const base = layout(), f79 = sectorPlanFor("mission_survival_f79");
  const {modules, barricades} = generateSector(base, 7, f79);
  assert.equal(validSector(base, modules, barricades, HADLEY_PLAN), false);
  assert.equal(validSector(base, modules, barricades, sectorPlanFor("mission_survival_f92")), false);
});

test("une Survie de film crée, joue et restaure son secteur de film", () => {
  for (const id of FILM_SECTOR_MISSIONS) {
    const s = create(11, starterWeapon(id), id);
    const plan = sectorPlanFor(id);
    assert.ok(s.sector.modules.length >= 3 && s.sector.modules.every(m => Object.hasOwn(plan.modules, m)), id);
    assert.equal(planOfSector(id, s.sector), plan);
    for (const [x, y, w, h] of plan.fill) assert.equal(s.grid[y * 64 + x], 0, "pilier " + id);
    for (let i = 0; i < 120; i++) step(s, {x: 0, y: 0});
    const back = restoreRun(serializeRun(s));
    assert.deepEqual(back.sector, s.sector);
    assert.deepEqual([...back.grid], [...s.grid]);
    for (const m of s.sector.modules) assert.ok(runDossiers(s).includes("place:module:" + m), m);
  }
});

test("une Survie de film sauvegardée en v1.25 (modules de Hadley) reste restaurable", () => {
  const id = "mission_survival_f79", s = create(5, starterWeapon(id), id, undefined, {sectorRevision:1});
  const doc = JSON.parse(serializeRun(s));
  doc.run.sector = generateSector(layout(), 5, LEGACY_HADLEY_PLAN);   // modules de Hadley, comme en v1.25
  delete doc.run.sector.version; delete doc.run.sector.attempts;
  const back = restoreRun(JSON.stringify(doc));
  assert.equal(planOfSector(id, back.sector), LEGACY_HADLEY_PLAN);
  // Un mélange de modules de deux plans est refusé.
  doc.run.sector = {modules: ["f79_sas", "dortoirs"], barricades: []};
  assert.throws(() => restoreRun(JSON.stringify(doc)), /secteur de Survie/);
});

test("v1.26: the final elite still appears at 24:00 when the Marine stands in a pocket that large contacts cannot enter", () => {
  const mission = "mission_survival_f97";
  const saved = JSON.parse(serializeRun(create(1000, starterWeapon(mission), mission, undefined, {sectorRevision:1})));
  saved.run.sector = {modules: ["f97_cuisine", "f97_gymnase", "f97_confinement", "f97_puits", "f97_quai_betty"], barricades: [[16,21],[57,24],[10,25],[4,27]]};
  const s = restoreRun(JSON.stringify(saved));
  assert.ok(s.sector.modules.includes("f97_confinement"));
  s.nextSpawn = 10 ** 9;
  s.eliteMilestones = [...SURVIVAL_ELITE_TIMES];
  s.p.x = 50.5 * 32; s.p.y = 34.5 * 32; // salle de confinement, reliée par un passage de 2 cases
  s.tick = 1440 * TICK - 1;
  step(s, {x: 0, y: 0});
  const reachable = s.navLarge.filter(v => v >= 0).length;
  assert.ok(reachable < 100, "poche fermée aux grands contacts (" + reachable + " cases)");
  assert.ok(s.bossSpawned);
  const boss = s.enemies.find(e => e.finalElite);
  assert.ok(boss && Math.hypot(boss.x - s.p.x, boss.y - s.p.y) > 330);
  assert.equal(restoreRun(serializeRun(s)).bossSpawned, true);
});

test("revision 2 lets a large elite pursue the Marine into the former Auriga pocket", () => {
  const mission = "mission_survival_f97", s = create(1000, starterWeapon(mission), mission, undefined, {sectorRevision:2});
  assert.equal(s.sector.revision, 2);
  assert.ok(s.sector.modules.includes("f97_confinement"));
  s.nextSpawn = 10 ** 9; s.p.reload = 10 ** 6;
  s.p.x = 50.5 * 32; s.p.y = 34.5 * 32;
  rebuildNav(s);
  assert.ok(s.navLarge.filter(v => v >= 0).length > 800);
  const e = addEnemy(s, "elite", 7.5 * 32, 21.5 * 32);
  assert.ok(e);
  for (let t = 0; t < 3000 && Math.hypot(e.x - s.p.x, e.y - s.p.y) > 40; t++) step(s);
  assert.ok(Math.hypot(e.x - s.p.x, e.y - s.p.y) <= 40, "elite actually crossed the connector");
  const back = restoreRun(serializeRun(s));
  assert.equal(back.sector.revision, 2);
  assert.deepEqual(back.grid, s.grid);
});

test("legacy grids retain their exact pre-change bytes and revision is strictly validated", () => {
  const fixtures = [
    ["mission_survival", {modules: ["laboratoire", "station_radio", "reservoirs", "galerie_service", "coursive_ouest"], barricades: [[16,21],[57,24],[10,25],[4,27]]}, "209b1bc0c133f73a3e1611f6ca248e5a541aa22f7345f3937c12f695648574a0"],
    ["mission_survival_f97", {modules: ["f97_cuisine", "f97_gymnase", "f97_confinement", "f97_puits", "f97_quai_betty"], barricades: [[16,21],[57,24],[10,25],[4,27]]}, "c7f690cef0950e403134f2dae98d414a67a6af9f44fc2efe8a09a1f2e8a465d6"]
  ];
  for (const [mission, sector, hash] of fixtures) {
    const doc = JSON.parse(serializeRun(create(1000, starterWeapon(mission), mission, undefined, {sectorRevision:1})));
    doc.run.sector = sector;
    const old = restoreRun(JSON.stringify(doc));
    assert.equal(createHash("sha256").update(old.grid).digest("hex"), hash, mission);
    assert.deepEqual(restoreRun(serializeRun(old)).grid, old.grid);
    doc.run.sector.revision = 4;
    assert.throws(() => restoreRun(JSON.stringify(doc)), /secteur de Survie/);
  }
});

test("an empty revision-2 fallback keeps its film pillars after restoration", () => {
  const mission = "mission_survival_f97", doc = JSON.parse(serializeRun(create(3, starterWeapon(mission), mission, undefined, {sectorRevision:2})));
  doc.run.sector = {revision: 2, modules: [], barricades: []};
  const s = restoreRun(JSON.stringify(doc)), plan = sectorPlanFor(mission,2);
  assert.equal(planOfSector(mission, s.sector), plan);
  assert.deepEqual(s.grid, buildSector(layout(), [], [], plan));
  assert.deepEqual(restoreRun(serializeRun(s)).grid, s.grid);
});
