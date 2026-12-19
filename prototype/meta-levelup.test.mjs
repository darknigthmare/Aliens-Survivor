import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, upgradeOffers, refreshRequisitions, refreshesLeft, banishOffer, canBanish, skipLevel, canSkip, xpNeeded, SKIP_XP_RATIO} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {newProfile, validProfile, buyRequisition, refundRequisition, refundAll, rankCost, runMeta, emptyMeta, maxMeta, metaPower, POWER_CAP,
  settleRun, runCredits, runScore, earnedUnlocks, crewLocked, weaponLocked, loadProfile, saveProfile, PROFILE_KEY, PROFILE_BACKUP_KEY,
  REQUISITIONS, totalSpent, REVIVE_RATIO} from "./meta.mjs";

const quiet = s => { s.nextSpawn = 10 ** 9; return s; };
function levelUp(s) {
  s.p.xp = xpNeeded(s);
  step(s, {x: 0, y: 0});
  assert.equal(s.state, "upgrade");
  return s;
}
const memory = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), map: m}; };

test("« Passer » closes the level-up with 10 % of the requirement as samples and is saved", () => {
  const s = levelUp(quiet(create(7, "weapon_m41a", "mission_survival")));
  const need = xpNeeded(s), before = s.p.xp;
  assert.ok(canSkip(s));
  assert.ok(skipLevel(s));
  assert.equal(s.state, "run");
  assert.deepEqual(s.offers, []);
  assert.equal(s.p.xp, before + Math.max(1, Math.ceil(need * SKIP_XP_RATIO)));
  assert.equal(skipLevel(s), false, "nothing to skip while running");
  const restored = restoreRun(serializeRun(s));
  assert.equal(restored.p.xp, s.p.xp);
});

test("« Passer » is refused on a chest evolution choice and outside run missions", () => {
  const s = levelUp(quiet(create(7, "weapon_m41a", "mission_survival")));
  s.offers = ["evolve:weapon_m41a"];
  assert.equal(canSkip(s), false);
  const drill = quiet(create(7, "weapon_m41a", "mission_hangar_patrol"));
  drill.state = "upgrade"; drill.offers = ["heal"];
  assert.equal(skipLevel(drill), false, "no levelTools outside run missions");
});

test("« Écarter » removes a card from the pool for the rest of the run, once by default", () => {
  const s = levelUp(quiet(create(11, "weapon_m41a", "mission_survival")));
  const target = s.offers.find(id => canBanish(s, id));
  assert.ok(target, "a banishable card is offered: " + s.offers.join());
  assert.equal(canBanish(s, "damage"), false, "weapon rank is never banishable");
  assert.ok(banishOffer(s, target));
  assert.equal(s.levelTools.banish, 0);
  assert.equal(s.state, "upgrade");
  assert.equal(s.offers.length, 3);
  assert.ok(!s.offers.includes(target));
  const other = s.offers.find(id => id !== "damage" && id !== "heal");
  assert.equal(banishOffer(s, other ?? s.offers[0]), false, "no banish left");
  // Ten more level-ups never show the banished card again.
  for (let i = 0; i < 10; i++) {
    choose(s, s.offers[0]);
    levelUp(s);
    assert.ok(!s.offers.includes(target), `level ${s.p.level}: ${s.offers.join()}`);
    assert.ok(!upgradeOffers(s).includes(target));
  }
});

test("banishing a support weapon also removes its later rank cards", () => {
  const s = levelUp(quiet(create(3, "weapon_m41a", "mission_extract")));
  s.offers = ["equip:weapon_m240", "heal", "damage"];
  assert.ok(banishOffer(s, "equip:weapon_m240"));
  assert.deepEqual(s.levelTools.banished, ["equip:weapon_m240"]);
  for (let i = 0; i < 6; i++) { choose(s, s.offers[0]); levelUp(s); assert.ok(!s.offers.some(id => id.endsWith(":weapon_m240"))); }
});

test("the save keeps banished cards and rejects a forged allowance or a banished offer", () => {
  const s = levelUp(quiet(create(11, "weapon_m41a", "mission_survival")));
  const target = s.offers.find(id => canBanish(s, id));
  banishOffer(s, target);
  const restored = restoreRun(serializeRun(s));
  assert.deepEqual(restored.levelTools, s.levelTools);
  const forged = JSON.parse(serializeRun(s));
  forged.run.levelTools.banish = 3;
  assert.throws(() => restoreRun(JSON.stringify(forged)), /cartes écartées/);
  const shown = JSON.parse(serializeRun(s));
  shown.run.offers[0] = target;
  assert.throws(() => restoreRun(JSON.stringify(shown)), /choix écarté|choix/);
  // A v1.22 save without levelTools/meta/stats migrates to the base allowance.
  const legacy = JSON.parse(serializeRun(quiet(create(5, "weapon_m41a", "mission_survival"))));
  delete legacy.run.levelTools; delete legacy.run.meta; delete legacy.run.stats;
  const migrated = restoreRun(JSON.stringify(legacy));
  assert.deepEqual(migrated.levelTools, {banish: 1, banished: [], refresh: 0});
  assert.deepEqual(migrated.meta, emptyMeta());
});

test("requisitions are bought at base × rank and a full refund returns exactly what was spent", () => {
  const p = newProfile();
  p.credits = p.earned = 20000;
  assert.ok(validProfile(p));
  assert.ok(buyRequisition(p, "physique"));
  assert.equal(p.credits, 20000 - rankCost("physique", 1));
  assert.ok(buyRequisition(p, "physique"));
  assert.equal(p.credits, 20000 - 200 - 400);
  assert.ok(buyRequisition(p, "souffle"));
  assert.equal(buyRequisition(p, "souffle"), false, "single rank");
  for (const r of REQUISITIONS) while (buyRequisition(p, r.id));
  assert.ok(validProfile(p));
  const spent = totalSpent(p);
  assert.equal(p.credits + spent, 20000);
  refundAll(p);
  assert.equal(p.credits, 20000);
  assert.ok(REQUISITIONS.every(r => p.ranks[r.id] === 0));
  assert.equal(refundRequisition(p, "physique"), false);
  const poor = newProfile();
  assert.equal(buyRequisition(poor, "physique"), false);
});

test("the profile validator rejects forged credits, ranks and unlocks", () => {
  const p = newProfile();
  assert.ok(validProfile(p));
  assert.equal(validProfile({...p, credits: 500}), false, "credits not earned");
  assert.equal(validProfile({...p, ranks: {...p.ranks, physique: 9}}), false);
  assert.equal(validProfile({...p, unlocks: [...p.unlocks, "crew:apone"]}), false);
  assert.equal(validProfile({...p, unlocks: []}), false, "start unlocks are permanent");
});

test("all requisitions at maximum stay under the +35 % power cap", () => {
  assert.equal(metaPower(emptyMeta()), 1);
  const max = metaPower(maxMeta());
  assert.ok(max <= POWER_CAP, "power " + max);
  assert.ok(max > 1.3, "the cap is actually used: " + max);
});

test("permanent requisitions change a Survie run and nothing outside Survie/Extraction", () => {
  const p = newProfile();
  p.credits = p.earned = 50000;
  for (const r of REQUISITIONS) while (buyRequisition(p, r.id));
  const s = create(1, "weapon_m41a", "mission_survival", undefined, {meta: runMeta(p, "mission_survival")});
  assert.equal(s.p.maxHp, 115);
  assert.equal(s.levelTools.banish, 4);
  assert.equal(s.levelTools.refresh, 3);
  assert.equal(refreshesLeft(s), 4);
  const base = create(1, "weapon_m41a", "mission_survival");
  assert.ok(xpNeeded(s) < xpNeeded(base));
  const archives = create(1, "weapon_m41a", "mission_salvage", undefined, {meta: runMeta(p, "mission_salvage")});
  assert.equal(archives.p.maxHp, 100);
  assert.deepEqual(archives.meta, emptyMeta());
  const forged = create(1, "weapon_m41a", "mission_salvage", undefined, {meta: maxMeta()});
  assert.deepEqual(forged.meta, emptyMeta(), "create ignores meta outside META_MISSIONS");
  const restored = restoreRun(serializeRun(s));
  assert.equal(restored.p.maxHp, 115);
  const tampered = JSON.parse(serializeRun(s));
  tampered.run.meta.damage = 0.5;
  assert.throws(() => restoreRun(JSON.stringify(tampered)), /réquisitions permanentes/);
});

test("Second souffle revives once at 15 % HP, Blindage reduces each hit", () => {
  const shot = (s, damage) => s.enemyShots.push({x: s.p.x, y: s.p.y, vx: 0, vy: 0, life: 3, damage, kind: "test"});
  const s = quiet(create(2, "weapon_m41a", "mission_survival", undefined, {meta: {...emptyMeta(), revive: 1, armor: 1}}));
  s.p.hp = 3;
  shot(s, 10);
  step(s, {x: 0, y: 0});
  assert.equal(s.state, "run");
  assert.equal(s.meta.revive, 0);
  assert.equal(s.p.hp, Math.ceil(s.p.maxHp * REVIVE_RATIO));
  assert.ok(restoreRun(serializeRun(s)), "a spent revive still saves");
  s.p.invuln = 0; s.p.hp = 3; shot(s, 10);
  step(s, {x: 0, y: 0});
  assert.equal(s.state, "dead", "only once per run");
  const plain = quiet(create(2, "weapon_m41a", "mission_survival", undefined, {meta: {...emptyMeta(), armor: 1}}));
  shot(plain, 8);
  step(plain, {x: 0, y: 0});
  assert.equal(plain.p.maxHp - plain.p.hp, 7, "8 damage − 1 armour");
});

test("run settlement pays credits once, doubles on extraction and keeps them on death", () => {
  const p = newProfile();
  const s = quiet(create(4, "weapon_m41a", "mission_survival"));
  s.tick = 600 * 60; s.stats.tier = 500; s.kills = 200; s.terminal.activated = true; s.state = "dead";
  const credits = runCredits(s);
  assert.equal(credits, 100 + 50 + 100);
  const result = settleRun(p, s);
  assert.equal(result.credits, credits);
  assert.equal(p.credits, credits);
  assert.equal(settleRun(p, s), null, "never paid twice");
  assert.ok(validProfile(p));
  const won = quiet(create(5, "weapon_m41a", "mission_extract"));
  won.tick = 360 * 60; won.state = "won"; won.bossDefeated = true; won.terminal.activated = true;
  const r2 = settleRun(p, won);
  assert.equal(r2.credits, (0 + 100 + 60) * 2);
  assert.ok(r2.unlocked.includes("crew:dwayne_hicks"));
  assert.equal(r2.score, runScore(won));
  assert.equal(runScore(won), 0 + 1000 + 2000 + 3600);
  const drill = quiet(create(5, "weapon_m41a", "mission_hangar_patrol"));
  drill.state = "won";
  assert.equal(runCredits(drill), 0, "exercises give no credits");
});

test("unlock conditions follow bible 22 §4 and lock only the Survie menu", () => {
  const p = newProfile();
  assert.ok(crewLocked(p, "mission_survival", "dwayne_hicks"));
  assert.equal(crewLocked(p, "mission_extract", "dwayne_hicks"), false);
  assert.equal(crewLocked(p, "mission_survival", "marine"), false);
  assert.ok(weaponLocked(p, "mission_survival", "weapon_m56"));
  assert.equal(weaponLocked(p, "mission_survival", "weapon_m41a"), false);
  const s = quiet(create(9, "weapon_motion_tracker", "mission_survival", "marine"));
  s.tick = 600 * 60; s.p.level = 21; s.stats.elites = 15; s.stats.eggs = 30; s.stats.burnedEggs = 30; s.kills = 100;
  const got = earnedUnlocks(s);
  for (const id of ["crew:william_hudson", "crew:jenette_vasquez", "weapon:weapon_m56", "weapon:weapon_m240"]) assert.ok(got.includes(id), id);
  assert.ok(!got.includes("crew:dwayne_hicks"), "no extraction");
  const queen = quiet(create(9, "weapon_m41a", "mission_queen_lv426"));
  queen.bossDefeated = true; queen.state = "won";
  assert.ok(earnedUnlocks(queen).includes("crew:ellen_ripley"));
});

test("profile storage keeps a backup and recovers from a corrupted main copy", () => {
  const store = memory();
  const p = newProfile();
  assert.ok(saveProfile(store, p));
  p.credits = p.earned = 120;
  assert.ok(saveProfile(store, p));
  assert.equal(JSON.parse(store.getItem(PROFILE_BACKUP_KEY)).credits, 0);
  store.setItem(PROFILE_KEY, "{corrompu");
  const loaded = loadProfile(store);
  assert.equal(loaded.source, "secours");
  assert.equal(loaded.profile.credits, 0);
  assert.equal(saveProfile(store, {...p, credits: 99999}), false, "an invalid profile is never written");
  assert.equal(loadProfile(memory()).source, "nouveau");
});

test("the extra refreshes of Logistique avancée are spent after the free one", () => {
  const s = levelUp(quiet(create(13, "weapon_m41a", "mission_survival", undefined, {meta: {...emptyMeta(), refresh: 2}})));
  assert.equal(refreshesLeft(s), 3);
  assert.ok(refreshRequisitions(s));
  assert.equal(s.requisitionRefresh, false);
  assert.equal(refreshesLeft(s), 2);
  assert.ok(refreshRequisitions(s));
  assert.equal(s.levelTools.refresh, 1);
  s.offers = ["evolve:weapon_m41a"];
  assert.equal(refreshRequisitions(s), false, "a chest choice cannot be refreshed");
});
