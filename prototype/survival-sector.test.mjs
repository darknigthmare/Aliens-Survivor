import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, addEnemy, layout, eligibleEvolutions, openSurvivalChest, upgradeOffers, enemyCap, ENEMY_CAP, TICK, COLS, ROWS, center, field, fits} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {generateSector, validSector, buildSector, reachable, SECTOR_MODULES, SECTOR_ANCHORS, MODULE_IDS, BARRICADE_SITES, moduleSpawnPoints} from "./survival-sector.mjs";
import {SURVIVAL_MISSION, SURVIVAL_ELITE_TIMES, SURVIVAL_ENEMY_CAP, survivalPackSize, survivalEliteCount, survivalDropXp, AMBUSH, ENRAGE, CRATE, NEST_FROM, eggCap} from "./survival.mjs";

const quiet = s => { s.nextSpawn = 10 ** 9; return s; };

test("the sector generator is deterministic, valid on 1000 seeds and never falls back", () => {
  const base = layout();
  const used = new Set();
  for (let i = 0; i < 1000; i++) {
    const seed = (i * 2654435761) >>> 0, a = generateSector(base, seed), b = generateSector(base, seed);
    assert.deepEqual(a, b);
    assert.ok(!a.fallback, "seed " + seed);
    assert.ok(a.modules.length >= 3 && a.modules.length <= 5 && a.barricades.length >= 2 && a.barricades.length <= 4);
    assert.ok(validSector(base, a.modules, a.barricades));
    const grid = buildSector(base, a.modules, a.barricades), nav = field(grid, 21 * COLS + 7, 17);
    for (let j = 0; j < grid.length; j++) {
      const c = center(j % COLS, (j / COLS) | 0);
      if (fits(grid, c.x, c.y, 17)) assert.ok(nav[j] >= 0, "large-body pocket seed " + seed);
    }
    a.modules.forEach(m => used.add(m));
  }
  assert.deepEqual([...used].sort(), [...MODULE_IDS].sort(), "every module is reachable by the draw");
});

test("every floor tile of a generated sector is connected, anchors included", () => {
  const base = layout();
  for (const seed of [1, 7, 12345, 99999, 2 ** 31]) {
    const {modules, barricades} = generateSector(base, seed);
    const grid = buildSector(base, modules, barricades), seen = reachable(grid, SECTOR_ANCHORS[0]);
    for (let i = 0; i < grid.length; i++) if (grid[i]) assert.equal(seen[i], 1, `tile ${i % COLS},${(i / COLS) | 0}`);
    for (const p of moduleSpawnPoints(modules)) assert.ok(grid[Math.floor(p.y / 32) * COLS + Math.floor(p.x / 32)]);
  }
});

test("the validator rejects a sealed sector, an unknown module and a barricade on an anchor", () => {
  const base = layout();
  assert.equal(validSector(base, ["dortoirs"], []), false, "no loop module");
  assert.equal(validSector(base, ["galerie_service", "hangar_secret"], []), false);
  assert.equal(validSector(base, ["galerie_service"], [[6, 20]]), false, "not a barricade site");
  assert.equal(validSector(base, ["galerie_service"], [[27, 7]]), false, "too close to the relay vent");
  assert.ok(BARRICADE_SITES.length >= 8);
});

test("Survie uses its sector; other contracts keep the authored outpost", () => {
  const s = create(8919, "weapon_m41a", SURVIVAL_MISSION);
  const x = create(8919, "weapon_m41a", "mission_extract");
  assert.ok(s.sector.modules.length >= 3);
  assert.equal(x.sector, null);
  assert.deepEqual([...x.grid], [...layout()]);
  assert.deepEqual([...s.grid], [...buildSector(layout(), s.sector.modules, s.sector.barricades)]);
  const room = SECTOR_MODULES[s.sector.modules.find(id => SECTOR_MODULES[id].room)].room;
  assert.ok(addEnemy(quiet(s), "warrior", ...Object.values(center(room[0] + 2, room[1] + 2))), "module rooms are walkable");
});

test("a v1.22 save keeps the sector; a v1.21 Survie save is migrated to the authored map", () => {
  const s = quiet(create(31, "weapon_m41a", SURVIVAL_MISSION));
  step(s);
  const back = restoreRun(serializeRun(s));
  assert.deepEqual(back.sector, s.sector);
  assert.deepEqual([...back.grid], [...s.grid]);
  const legacy = JSON.parse(serializeRun(create(31, "weapon_m41a", SURVIVAL_MISSION)));
  for (const k of ["sector", "ventAlerts", "crates", "magnetUntil"]) delete legacy.run[k];
  const old = restoreRun(JSON.stringify(legacy));
  assert.deepEqual(old.sector, {modules: [], barricades: []});
  assert.deepEqual([...old.grid], [...layout()]);
  const forged = JSON.parse(serializeRun(s));
  forged.run.sector.barricades = [[7, 21]];
  assert.throws(() => restoreRun(JSON.stringify(forged)), /secteur/);
});

test("packs grow with time, swell at the peak and shrink in the lull", () => {
  assert.equal(survivalPackSize(30), 1);
  assert.equal(survivalPackSize(140), 2, "first peak");
  assert.equal(survivalPackSize(170), 1, "lull");
  assert.equal(survivalPackSize(1300), 5);
  assert.ok(survivalPackSize(1430) <= 7);
  assert.deepEqual([300, 700, 1300].map(survivalEliteCount), [1, 2, 3]);
});

test("a Survie spawn drops a whole pack around one socket", () => {
  const s = create(5, "weapon_m41a", SURVIVAL_MISSION);
  s.p.reload = 10 ** 6;
  s.eliteMilestones = [...SURVIVAL_ELITE_TIMES];
  let fresh = [];
  for (let t = 0; t < 200 && fresh.length < 2; t++) {
    // 21:40, a build-up phase: packs of five (ambushes and egg drops are skipped by the retry).
    s.tick = (1300 + t % 5) * TICK; s.nextSpawn = s.tick + 1; s.enemies = []; s.ventAlerts = [];
    step(s); step(s);
    fresh = s.enemies.filter(e => e.type !== "egg");
  }
  assert.ok(fresh.length >= 2, `${fresh.length} warriors`);
  const cx = fresh.reduce((a, e) => a + e.x, 0) / fresh.length, cy = fresh.reduce((a, e) => a + e.y, 0) / fresh.length;
  assert.ok(fresh.every(e => Math.hypot(e.x - cx, e.y - cy) < 80), "the pack stays together");
});

test("a conduit ambush is announced 1.5 s before the drop and survives a save", () => {
  const s = create(9, "weapon_m41a", SURVIVAL_MISSION);
  s.p.reload = 10 ** 6;
  let at = null;
  for (let t = 0; t < 4000 && at === null; t++) {
    s.tick = (AMBUSH.from + t) * TICK; s.nextSpawn = s.tick + 1; s.enemies = []; s.ventAlerts = [];
    step(s); step(s);
    if (s.ventAlerts.length) at = s.ventAlerts[0].at;
  }
  assert.ok(at !== null, "an ambush happens after 8:00");
  const alert = s.ventAlerts[0];
  assert.equal(at - s.tick, AMBUSH.warning - 1);
  assert.ok(Math.hypot(alert.x - s.p.x, alert.y - s.p.y) >= AMBUSH.minDistance);
  const back = restoreRun(serializeRun(s));
  assert.deepEqual(back.ventAlerts, s.ventAlerts);
  s.nextSpawn = 10 ** 9;
  const before = s.enemies.length;
  while (s.tick < at) step(s);
  assert.equal(s.ventAlerts.length, 0);
  assert.ok(s.enemies.length > before);
  assert.ok(s.events.some(e => e.text.startsWith("Conduit")));
});

test("Survie elites come in groups and enter a frenzy under 40 % health", () => {
  const s = create(14, "weapon_m41a", SURVIVAL_MISSION);
  s.p.reload = 10 ** 6; s.nextSpawn = 10 ** 9;
  s.tick = 660 * TICK - 1; s.eliteMilestones = [180, 300, 420, 540];
  step(s);
  const elites = s.enemies.filter(e => e.type === "elite");
  assert.equal(elites.length, 2);
  const e = elites[0], speed = e.speed, damage = e.damage;
  assert.equal(e.enrageAt, Math.round(e.hp * ENRAGE.ratio));
  e.hp = e.enrageAt;
  step(s);
  assert.ok(e.enraged && e.speed === Math.round(speed * ENRAGE.speed) && e.damage === damage + ENRAGE.damage);
  assert.ok(s.events.some(v => v.text.includes("frénésie")));
  assert.deepEqual(restoreRun(serializeRun(s)).enemies.find(x => x.id === e.id).enraged, true);
});

test("after 15:00 eggs arrive in clusters of three inside a nest module", () => {
  assert.equal(eggCap(800, true), 6);
  assert.equal(eggCap(NEST_FROM, true), 15);
  assert.equal(eggCap(NEST_FROM, false), 6);
  let s, seed = 0;
  do s = create(++seed, "weapon_m41a", SURVIVAL_MISSION); while (!s.sector.modules.some(id => SECTOR_MODULES[id].nest));
  s.p.reload = 10 ** 6;
  for (let t = 0; t < 400 && !s.enemies.some(e => e.type === "egg"); t++) {
    s.tick = (NEST_FROM + t) * TICK; s.nextSpawn = s.tick + 1; s.enemies = [];
    step(s); step(s);
  }
  const eggs = s.enemies.filter(e => e.type === "egg");
  assert.equal(eggs.length, 3);
  const rooms = s.sector.modules.filter(id => SECTOR_MODULES[id].nest).map(id => SECTOR_MODULES[id].room);
  assert.ok(eggs.every(e => rooms.some(([x, y, w, h]) => e.x >= x * 32 && e.x < (x + w) * 32 && e.y >= y * 32 && e.y < (y + h) * 32)));
});

test("common crates heal or pull every sample, and never appear outside Survie", () => {
  const s = quiet(create(3, "weapon_m41a", SURVIVAL_MISSION));
  s.p.hp = 50;
  s.crates.push({x: s.p.x + 10, y: s.p.y, kind: "heal"});
  step(s);
  assert.equal(s.p.hp, 50 + CRATE.heal);
  s.drops.push({x: s.p.x + 900, y: s.p.y + 300, xp: 5});
  s.crates.push({x: s.p.x, y: s.p.y + 10, kind: "magnet"});
  const xp = s.p.xp;
  step(s); step(s);
  assert.equal(s.drops.length, 0);
  assert.ok(s.p.xp >= xp + 5 || s.p.level > 1);
  const x = quiet(create(3, "weapon_m41a", "mission_extract"));
  for (let i = 0; i < 2000; i++) { const e = addEnemy(x, "warrior", x.p.x + 200, x.p.y); if (!e) break; e.hp = 1; x.bullets.push({x: e.x, y: e.y, vx: 0, vy: 0, damage: 5, life: 2}); step(x); }
  assert.equal(x.crates.length, 0);
});

test("an elite chest opens on contact: evolution, choice between evolutions, or weapon ranks", () => {
  const s = quiet(create(4, "weapon_m41a", SURVIVAL_MISSION));
  s.chests.push({x: s.p.x + 5, y: s.p.y});
  const rank = s.p.rank;
  step(s);
  assert.equal(s.chests.length, 0);
  assert.ok(s.p.rank > rank && s.p.rank <= rank + 3, "1 to 3 ranks when nothing can evolve");

  s.p.rank = 8; s.p.cadence = 3;
  assert.deepEqual(eligibleEvolutions(s), ["weapon_m41a"]);
  s.chests.push({x: s.p.x, y: s.p.y + 5});
  step(s);
  assert.equal(s.evolved, true);
});

test("two eligible evolutions open a choice that survives a save", async () => {
  const {WEAPON_DEFS} = await import("./core.mjs");
  const s = quiet(create(4, "weapon_m41a", SURVIVAL_MISSION));
  s.p.rank = 8; s.p.cadence = 3;
  const support = Object.keys(WEAPON_DEFS).find(id => id !== "weapon_m41a" && WEAPON_DEFS[id].passive !== "passive_cadence" && WEAPON_DEFS[id].damage > 0);
  s.supportWeapons.push({weaponId: support, rank: 8, mag: WEAPON_DEFS[support].mag, ammo: WEAPON_DEFS[support].mag, reload: 0, cooldown: 0, angle: 0, evolved: false});
  s.extraPassives[WEAPON_DEFS[support].passive] = 3;
  s.chests.push({x: s.p.x, y: s.p.y});
  assert.ok(openSurvivalChest(s, 0));
  assert.equal(s.state, "upgrade");
  assert.deepEqual(s.offers, ["evolve:weapon_m41a", "evolve:" + support]);
  const back = restoreRun(serializeRun(s));
  assert.deepEqual(back.offers, s.offers);
  assert.ok(choose(back, "evolve:" + support));
  assert.equal(back.supportWeapons[0].evolved, true);
  assert.equal(back.evolved, false);
  const forged = JSON.parse(serializeRun(s));
  forged.run.offers = ["evolve:" + Object.keys(WEAPON_DEFS).find(id => id !== "weapon_m41a" && id !== support)];
  assert.throws(() => restoreRun(JSON.stringify(forged)));
});

test("a weapon at rank 8 puts its evolution passive in the offers (Survie)", () => {
  const s = quiet(create(4, "weapon_m41a", SURVIVAL_MISSION));
  s.p.rank = 8; s.p.cadence = 1;
  for (let level = 2; level < 30; level++) { s.p.level = level; assert.ok(upgradeOffers(s).includes("cadence"), "level " + level); }
  const x = quiet(create(4, "weapon_m41a", "mission_extract"));
  x.p.rank = 8; x.p.cadence = 1;
  const missing = [];
  for (let level = 2; level < 30; level++) { x.p.level = level; if (!upgradeOffers(x).includes("cadence")) missing.push(level); }
  assert.ok(missing.length > 0, "Extraction keeps its rotation");
});

test("Survie drops 2 samples per adult and raises the enemy cap to 260", () => {
  assert.equal(survivalDropXp(3), 2);
  assert.equal(survivalDropXp(15), 10);
  assert.equal(survivalDropXp(0), 0);
  assert.equal(enemyCap(SURVIVAL_MISSION), SURVIVAL_ENEMY_CAP);
  assert.equal(enemyCap("mission_extract"), ENEMY_CAP);
  const s = quiet(create(1, "weapon_m41a", SURVIVAL_MISSION));
  s.p.reload = 10 ** 6;
  let n = 0;
  for (let y = 2; y < ROWS - 2 && n < 400; y++) for (let x = 2; x < COLS - 2 && n < 400; x++) {
    const c = center(x, y);
    if (Math.hypot(c.x - s.p.x, c.y - s.p.y) < 200) continue;
    if (addEnemy(s, "hugger", c.x, c.y)) n++;
  }
  assert.equal(s.enemies.length, SURVIVAL_ENEMY_CAP);
  assert.equal(restoreRun(serializeRun(s)).enemies.length, SURVIVAL_ENEMY_CAP);
});

test("v1.26: the final elite appears at 24:00 even when the horde is at the cap", () => {
  const s = quiet(create(1, "weapon_m41a", SURVIVAL_MISSION));
  s.p.reload = 10 ** 6;
  s.eliteMilestones = [...SURVIVAL_ELITE_TIMES];
  let n = 0;
  for (let y = 2; y < ROWS - 2 && n < 400; y++) for (let x = 2; x < COLS - 2 && n < 400; x++) {
    const c = center(x, y);
    if (Math.hypot(c.x - s.p.x, c.y - s.p.y) < 200) continue;
    if (addEnemy(s, "hugger", c.x, c.y)) n++;
  }
  assert.equal(s.enemies.length, SURVIVAL_ENEMY_CAP);
  const kills = s.kills;
  s.tick = 1440 * TICK - 1;
  step(s, {x: 0, y: 0});
  assert.ok(s.bossSpawned, "élite final apparu au plafond");
  const boss = s.enemies.find(e => e.type === "elite" && e.finalElite);
  assert.ok(boss);
  assert.ok(s.enemies.length <= SURVIVAL_ENEMY_CAP);
  assert.equal(s.kills, kills, "le contact retiré ne compte pas comme élimination");
  assert.equal(restoreRun(serializeRun(s)).bossSpawned, true);
});

test("v1.26: a chest evolution choice is not overwritten by a level-up in the same tick", async () => {
  const {WEAPON_DEFS, xpNeeded} = await import("./core.mjs");
  const s = quiet(create(4, "weapon_m41a", SURVIVAL_MISSION));
  s.p.rank = 8; s.p.cadence = 3;
  const support = Object.keys(WEAPON_DEFS).find(id => id !== "weapon_m41a" && WEAPON_DEFS[id].passive !== "passive_cadence" && WEAPON_DEFS[id].damage > 0);
  s.supportWeapons.push({weaponId: support, rank: 8, mag: WEAPON_DEFS[support].mag, ammo: WEAPON_DEFS[support].mag, reload: 0, cooldown: 0, angle: 0, evolved: false});
  s.extraPassives[WEAPON_DEFS[support].passive] = 3;
  s.chests.push({x: s.p.x, y: s.p.y});
  s.p.xp = xpNeeded(s);
  const level = s.p.level;
  step(s);
  assert.equal(s.state, "upgrade");
  assert.deepEqual(s.offers, ["evolve:weapon_m41a", "evolve:" + support]);
  assert.equal(s.p.level, level, "la montée de niveau attend le choix du coffre");
  assert.ok(choose(s, "evolve:" + support));
  step(s);
  assert.equal(s.state, "upgrade", "la montée de niveau suit au tick suivant");
  assert.equal(s.p.level, level + 1);
  assert.ok(s.offers.every(o => !o.startsWith("evolve:" + support)));
});
