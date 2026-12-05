// v1.26 (BL-COH-35) : secteur modulaire par Survie de film.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, layout, TICK, COLS} from "./core.mjs";
import {SURVIVAL_ELITE_TIMES} from "./survival.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {FILM_SECTORS, FILM_SECTOR_MISSIONS, sectorPlanFor, planOfSector} from "./film-sectors.mjs";
import {generateSector, validSector, HADLEY_PLAN, MODULE_IDS} from "./survival-sector.mjs";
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
  const id = "mission_survival_f79", s = create(5, starterWeapon(id), id);
  const doc = JSON.parse(serializeRun(s));
  doc.run.sector = generateSector(layout(), 5);   // modules de Hadley, comme en v1.25
  delete doc.run.sector.version; delete doc.run.sector.attempts;
  const back = restoreRun(JSON.stringify(doc));
  assert.equal(planOfSector(id, back.sector), HADLEY_PLAN);
  // Un mélange de modules de deux plans est refusé.
  doc.run.sector = {modules: ["f79_sas", "dortoirs"], barricades: []};
  assert.throws(() => restoreRun(JSON.stringify(doc)), /secteur de Survie/);
});

test("v1.26: the final elite still appears at 24:00 when the Marine stands in a pocket that large contacts cannot enter", () => {
  const mission = "mission_survival_f97";
  const s = create(1000, starterWeapon(mission), mission);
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
