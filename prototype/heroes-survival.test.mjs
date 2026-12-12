import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,canExtract,xpNeeded,useHeroAbility,TICK,WEAPON_DEFS,MISSION_DEFS} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {HERO_DEFS,heroCooldownLeft} from "./heroes.mjs";
import {SURVIVAL,SURVIVAL_MISSION,SURVIVAL_ELITE_TIMES,survivalNeeded,breathPhase,survivalSpawnInterval,weaponAllowedIn} from "./survival.mjs";
import {COLONIAL_CREW} from "./smartgun-crew.mjs";

const quiet = s => { s.nextSpawn = 10 ** 7; return s; };

test("Hudson keeps the M314 but starts with a lethal backup M41A (COH-18)", () => {
  const s = create(7, "weapon_motion_tracker", "mission_extract", "william_hudson");
  assert.deepEqual(s.supportWeapons.map(w => w.weaponId), ["weapon_m41a"]);
  for (let i = 0; i < 60 * TICK && s.state === "run"; i++) { s.p.hp = s.p.maxHp; step(s); }
  assert.ok(s.kills > 0, "Hudson doit éliminer des ennemis");
  const marine = create(7, "weapon_motion_tracker", "mission_extract");
  assert.equal(marine.supportWeapons.length, 0, "l'observateur des exercices reste sans arme");
});

test("Survie: a non-lethal kit receives the backup rifle, whatever the hero", () => {
  for (const id of Object.keys(WEAPON_DEFS).filter(id => WEAPON_DEFS[id].damage === 0)) {
    const s = create(3, id, SURVIVAL_MISSION);
    assert.ok(s.supportWeapons.some(w => w.weaponId === "weapon_m41a"), id);
    assert.equal(s.supportWeapons.find(w => w.weaponId === "weapon_m41a").rank, 3, "backup at rank 3 (BL-COH-29)");
  }
});

test("every selectable crew member has a passive and an active ability", () => {
  for (const id of Object.keys(COLONIAL_CREW)) {
    const def = HERO_DEFS[id];
    assert.ok(def, id);
    assert.ok(def.passive.length > 10 && def.active.label && def.active.cooldown > 0, id);
  }
});

test("an ability fires once, then waits for its cooldown", () => {
  const s = quiet(create(2, "weapon_m41a", "mission_extract", "dwayne_hicks"));
  assert.ok(useHeroAbility(s));
  assert.equal(useHeroAbility(s), false);
  assert.equal(heroCooldownLeft(s), HERO_DEFS.dwayne_hicks.active.cooldown);
  s.paused = true;
  s.hero.ready = 0;
  assert.equal(useHeroAbility(s), false, "refusée en pause");
});

test("Hicks' cover order raises damage by a quarter", () => {
  const plain = quiet(create(2, "weapon_m41a", "mission_extract", "dwayne_hicks"));
  const order = quiet(create(2, "weapon_m41a", "mission_extract", "dwayne_hicks"));
  useHeroAbility(order);
  const a = addEnemy(plain, "warrior", plain.p.x + 60, plain.p.y), b = addEnemy(order, "warrior", order.p.x + 60, order.p.y);
  a.speed = b.speed = 0;
  for (let i = 0; i < 20; i++) { step(plain); step(order); }
  assert.ok(34 - b.hp > 34 - a.hp, "plus de dégâts sous l'ordre");
});

test("Vasquez' sustained fire halves the M56 interval and slows her", () => {
  const s = quiet(create(4, "weapon_m56", "mission_extract", "jenette_vasquez"));
  const e = addEnemy(s, "warrior", s.p.x + 90, s.p.y); e.speed = 0;
  step(s);
  const normal = s.p.cooldown;
  s.p.cooldown = 0;
  useHeroAbility(s);
  step(s);
  assert.ok(s.p.cooldown <= Math.ceil(normal / 2));
  const x = s.p.x; step(s, {x: 1});
  assert.ok(s.p.x - x < 180 / TICK);
});

test("Vasquez deals 15 % more to elites", () => {
  const v = quiet(create(4, "weapon_pistol", "mission_extract"));
  const q = quiet(create(4, "weapon_m56", "mission_extract", "jenette_vasquez"));
  const e1 = addEnemy(v, "elite", v.p.x + 90, v.p.y), e2 = addEnemy(q, "elite", q.p.x + 90, q.p.y);
  assert.ok(e1 && e2);
  const hp = e2.hp; e2.speed = 0;
  q.p.reload = 10 ** 6; // isolate the multiplier from the gun
  q.bullets.push({x: e2.x, y: e2.y, vx: 0, vy: 0, damage: 20, life: 2});
  step(q);
  assert.equal(hp - e2.hp, 23);
});

test("Ripley improvises three blasts and recovers 25 HP", () => {
  const s = quiet(create(5, "weapon_m240", "mission_extract", "ellen_ripley"));
  s.p.hp = 50;
  const e = addEnemy(s, "warrior", s.p.x + 60, s.p.y);
  assert.ok(useHeroAbility(s));
  assert.equal(s.p.hp, 75);
  assert.ok(e.dead || e.hp < 34);
});

test("Rain's link with Andy slows nearby contacts", () => {
  const s = quiet(create(6, "weapon_f44aa", "mission_salvage", "rain_carradine"));
  s.p.reload = 10 ** 6;
  const e = addEnemy(s, "warrior", s.p.x + 200, s.p.y);
  const x0 = e.x; step(s); const free = Math.abs(e.x - x0);
  useHeroAbility(s);
  const x1 = e.x; step(s); const slowed = Math.abs(e.x - x1);
  assert.ok(slowed < free * .75, `${slowed} < ${free}`);
});

test("Hudson's sweep opens a 900 px tracker field; his passive keeps 350 px", () => {
  const s = quiet(create(1, "weapon_motion_tracker", "mission_extract", "william_hudson"));
  s.supportWeapons = []; s.p.reload = 10 ** 6;
  step(s);
  assert.ok(s.radarUntil > s.tick && s.radarRange >= 350);
  useHeroAbility(s);
  assert.equal(s.radarRange, 900);
});

test("the marine sprints, Drake fires faster standing still", () => {
  const m = quiet(create(1, "weapon_m41a", "mission_extract"));
  useHeroAbility(m);
  const x = m.p.x; step(m, {x: 1});
  assert.ok(m.p.x - x > 180 / TICK * 1.5);
  const moving = quiet(create(1, "weapon_m56", "mission_extract", "mark_drake"));
  const still = quiet(create(1, "weapon_m56", "mission_extract", "mark_drake"));
  for (const s of [moving, still]) { const e = addEnemy(s, "warrior", s.p.x + 120, s.p.y); e.speed = 0; }
  step(moving, {y: 1}); step(still);
  assert.ok(still.p.cooldown <= moving.p.cooldown);
});

test("hero state survives a save, and a v1.20 save without it is migrated", () => {
  const s = quiet(create(9, "weapon_m41a", "mission_salvage", "dwayne_hicks"));
  useHeroAbility(s); step(s);
  const back = restoreRun(serializeRun(s));
  assert.deepEqual(back.hero, s.hero);
  const legacy = JSON.parse(serializeRun(s));
  delete legacy.run.hero;
  assert.deepEqual(restoreRun(JSON.stringify(legacy)).hero, {ready: 0, until: 0, uses: 0});
});

test("Survie lasts 30 minutes: extraction opens at 25:00 after the final elite", () => {
  assert.equal(MISSION_DEFS[SURVIVAL_MISSION].label, "Survie (30 min)");
  const s = quiet(create(11, "weapon_m41a", SURVIVAL_MISSION));
  s.terminal.activated = true; s.bossSpawned = s.bossDefeated = true;
  s.tick = SURVIVAL.extractAt * TICK - 1;
  assert.equal(canExtract(s), false);
  s.tick++;
  assert.equal(canExtract(s), true);
  s.bossDefeated = false;
  assert.equal(canExtract(s), false);
});

test("Survie schedules eleven elites, then the final one at 24:00, and saves them", () => {
  const s = create(12, "weapon_m41a", SURVIVAL_MISSION);
  s.p.reload = 10 ** 6;
  s.tick = SURVIVAL_ELITE_TIMES[0] * TICK - 1; s.nextSpawn = 10 ** 7;
  step(s);
  assert.deepEqual(s.eliteMilestones, [SURVIVAL_ELITE_TIMES[0]]);
  assert.ok(!s.bossSpawned);
  s.eliteMilestones = [...SURVIVAL_ELITE_TIMES];
  assert.deepEqual(restoreRun(serializeRun(s)).eliteMilestones, [...SURVIVAL_ELITE_TIMES]);
  s.enemies = []; s.tick = SURVIVAL.bossAt * TICK - 1;
  step(s);
  assert.ok(s.bossSpawned);
  assert.equal(s.enemies.find(e => e.type === "elite" && e.finalElite).hp, SURVIVAL.bossHp);
});

test("XP curve v1.21 keeps the early pace and stretches after level 20", () => {
  const s = create(1, "weapon_m41a", SURVIVAL_MISSION), x = create(1);
  for (const level of [1, 5, 10, 20]) { s.p.level = x.p.level = level; assert.equal(xpNeeded(s), xpNeeded(x)); }
  s.p.level = 25; assert.equal(xpNeeded(s), 300);
  assert.equal(survivalNeeded(40), 630);
});

test("the director breathes: every cycle has a lull, none in the last minute before the boss", () => {
  const phases = new Set();
  for (let t = 0; t < 180; t++) phases.add(breathPhase(t));
  assert.deepEqual([...phases].sort(), ["accalmie", "montée", "pic"]);
  assert.ok(survivalSpawnInterval(170) > 2 * survivalSpawnInterval(140));
  for (let t = SURVIVAL.bossAt - 60; t < SURVIVAL.duration; t++) assert.notEqual(breathPhase(t), "accalmie");
  assert.equal(survivalSpawnInterval(SURVIVAL.duration), 8, "purge");
});

test("Survie and Extraction stay inside Aliens (1986); Archives may mix", () => {
  assert.equal(weaponAllowedIn("mission_extract", "weapon_f44aa"), false);
  assert.equal(weaponAllowedIn(SURVIVAL_MISSION, "weapon_f44aa"), false);
  assert.equal(weaponAllowedIn("mission_salvage", "weapon_f44aa"), true);
  const s = create(77, "weapon_m41a", SURVIVAL_MISSION);
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    // Jump across the 30 minutes, one spawn at a time.
    s.tick = Math.floor(i * 1500 / 40) * TICK; s.nextSpawn = s.tick + 1; s.enemies = [];
    step(s); step(s);
    for (const e of s.enemies) seen.add(e.type);
    if (s.state === "upgrade") s.state = "run";
  }
  for (const type of seen) assert.ok(["warrior", "hugger", "egg", "elite"].includes(type), type);
});

// BL-LORE-17 (bible 175, LORE-10) : Bishop n'est jamais armé d'un fusil dans le film.
test("BL-LORE-17 : Bishop part avec la sentinelle en soutien, Hudson garde le M41A", async () => {
  const {create, step, BACKUP_RANK, BISHOP_BACKUP} = await import("./core.mjs");
  const {serializeRun, restoreRun} = await import("./save.mjs");
  const {heroDefinition} = await import("./heroes.mjs");
  assert.equal(BISHOP_BACKUP, "weapon_sentry");
  for (const mission of ["mission_survival", "mission_survival_apc", "mission_extract"]) {
    const s = create(7, "weapon_motion_tracker", mission, "bishop");
    assert.ok(!s.supportWeapons.some(w => w.weaponId === "weapon_m41a"), mission + " : aucun fusil");
    const sentry = s.supportWeapons.find(w => w.weaponId === "weapon_sentry");
    assert.equal(sentry?.rank, BACKUP_RANK, mission);
  }
  const hudson = create(7, "weapon_motion_tracker", "mission_survival", "william_hudson");
  assert.equal(hudson.supportWeapons[0].weaponId, "weapon_m41a");
  assert.doesNotMatch(heroDefinition("bishop").passive, /M41A/);
  assert.match(heroDefinition("bishop").passive, /sentinelle/);

  // Une partie neuve se sauvegarde et se recharge à l'identique pendant le jeu.
  const s = create(11, "weapon_motion_tracker", "mission_survival", "bishop");
  for (let i = 0; i < 600; i++) {
    step(s); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run";
    if (i % 97 === 0) { const text = serializeRun(s); assert.equal(serializeRun(restoreRun(text)), text, "tick " + i); }
  }

  // Sauvegarde antérieure : Bishop avec son M41A de rang 3. Elle se recharge sans être modifiée.
  const old = create(11, "weapon_motion_tracker", "mission_survival", "bishop");
  const slot = old.supportWeapons.find(w => w.weaponId === "weapon_sentry");
  const rifle = create(11, "weapon_motion_tracker", "mission_survival", "william_hudson").supportWeapons[0];
  Object.assign(slot, structuredClone(rifle));
  const legacy = serializeRun(old);
  const restored = restoreRun(legacy);
  assert.equal(restored.crewId, "bishop");
  assert.equal(restored.supportWeapons[0].weaponId, "weapon_m41a");
  assert.equal(serializeRun(restored), legacy);
});
