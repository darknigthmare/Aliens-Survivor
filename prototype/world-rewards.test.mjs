import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld, stepWorld, interact, encodeWorld, decodeWorld} from "./world-engine.mjs";
import {hadleyHorde, chooseHorde, hordeDamage} from "./world-horde.mjs";
import {damageWorldContact} from "./world-contacts.mjs";
import {CHEST_CAP, HORDE_UPGRADES, HORDE_PROTOCOLS, nearbyChest, openChest, rewardCards, chooseChest,
  cancelChest, evolved, validHordeRewards, newHordeRewards} from "./world-rewards.mjs";

const zone = {id: "rewards", name: "Essai", exterior: true, w: 100, h: 100, walls: [], portals: []};
const world = {...hadleyHorde, zones: [zone], start: {zone: zone.id, x: 50, y: 50}, objectives: [], operations: undefined,
  vehicles: [{kind: "apc", zone: zone.id, x: 50, y: 50, heading: 0}], extraction: {zone: zone.id, x: 95, y: 95}};
const frame = s => stepWorld(world, s, {}, 1 / 60);
function run(ranks = {}) {
  const s = beginWorld(world);
  const h = s.horde;
  Object.assign(h.ranks, ranks);
  h.levelUps = Object.values(ranks).reduce((a,b) => a + b, 0);
  h.level = 1 + h.levelUps;
  h.nextSpawn = h.nextElite = 1e6;
  return s;
}
function add(s, kind = "elite", dx = 2, hp = 1) {
  const e = {id: s.horde.nextId++, x: 50 + dx, y: 50, zone: zone.id, hp, kind, elite: kind === "elite", heading: 0, moving: false};
  s.horde.enemies.push(e);
  return e;
}
function kill(s, kind, dx) {
  const enemy = add(s, kind, dx), contact = {enemy, source: "horde"};
  assert.ok(damageWorldContact(s, contact, 1));
  return contact;
}
const reload = s => decodeWorld(encodeWorld(s), world);
const ready = {damage: 2, multishot: 1, cadence: 2, range: 1, armor: 2, regen: 1};

test("one lethal elite hit drops one chest and XP, the level-up has priority", () => {
  const s = run(), enemy = add(s);
  frame(s);
  assert.equal(enemy.hp, 0);
  assert.equal(s.horde.kills, 1);
  assert.equal(s.horde.level, 2);
  assert.equal(s.horde.rewards.chests.length, 1);
  assert.equal(damageWorldContact(s, {enemy, source: "horde"}, 99), false);
  assert.equal(s.horde.rewards.chests.length, 1);
  assert.equal(openChest(s), false);
  assert.ok(chooseHorde(s, 0));
  interact(world, s);
  assert.equal(s.horde.rewards.pending.id, enemy.id);
  const cards = rewardCards(s), before = {...s.horde.ranks};
  assert.equal(cards.length, 3);
  assert.ok(chooseChest(s, 1));
  assert.equal(s.horde.ranks[cards[1].id], before[cards[1].id] + 1);
  assert.equal(s.horde.rewards.chests.length, 0);
  assert.ok(reload(s));
});

test("a reserved chest freezes the world and resumes with the same three protocols, cancellation loses nothing", () => {
  const s = run(ready);
  kill(s);
  const before = encodeWorld(s);
  interact(world, s);
  assert.deepEqual(rewardCards(s).map(c => c.id), ["fan", "pursuit", "renewal"]);
  const pending = encodeWorld(s);
  stepWorld(world, s, {x: 1, fire: true}, .05);
  assert.equal(encodeWorld(s), pending);
  assert.ok(cancelChest(s));
  assert.equal(encodeWorld(s), before);
  const restored = decodeWorld(pending, world);
  assert.ok(restored);
  assert.equal(openChest(restored), false);
  for (const bad of [null, 1.5, 3, -1, "0"]) assert.equal(chooseChest(restored, bad), false);
  assert.deepEqual(rewardCards(restored).map(c => c.id), ["fan", "pursuit", "renewal"]);
  assert.ok(chooseChest(restored, 1));
  assert.equal(chooseChest(restored, 1), false);
  assert.deepEqual(reload(restored).horde.rewards, {chests: [], pending: null, evolutions: ["pursuit"]});
  kill(restored);
  assert.ok(openChest(restored));
  assert.deepEqual(rewardCards(restored).map(c => c.id), ["fan", "renewal"]);
});

test("proximity, sight and being on foot are required even for a chest dropped by the APC", () => {
  const s = run({damage: 2, multishot: 1});
  s.seat = 0;
  const enemy = add(s, "elite", 6);
  enemy.y += .511;
  for (let n = 0; n < 20 && enemy.hp > 0; n++) stepWorld(world, s, {fire: true}, 1 / 60);
  assert.equal(enemy.hp, 0);
  const chest = s.horde.rewards.chests[0];
  assert.equal(chest.id, enemy.id);
  assert.equal(nearbyChest(s), null);
  s.seat = -1;
  assert.equal(openChest(s), false);
  Object.assign(s.player, {x: chest.x - 2, y: chest.y});
  const walled = {...world, zones: [{...zone, walls: [[chest.x - 1, 45, .2, 10]]}]};
  interact(walled, s);
  assert.equal(s.horde.rewards.pending, null);
  interact(world, s);
  assert.ok(s.horde.rewards.pending);
  assert.equal(decodeWorld(encodeWorld(s), walled), null);
});

test("fan and pursuit strike distinct visible targets, preserve prior damage and ignore occluded and out-of-range contacts", () => {
  for (const ids of [[], ["fan"], ["pursuit"], ["fan", "pursuit"]]) {
    const s = run(ready);
    for (const id of ids) {
      kill(s);
      assert.ok(openChest(s));
      assert.ok(chooseChest(s, rewardCards(s).findIndex(c => c.id === id)));
    }
    const enemies = [2,3,4,5,6,7,8,19,-9].map(dx => add(s, "warrior", dx, 100));
    const walled = {...world, zones: [{...zone, walls: [[43, 45, 1, 10]]}]};
    stepWorld(walled, s, {}, 1 / 60);
    const ratio = [1,1,ids.includes("fan") ? .6 : 0,ids.includes("fan") ? .6 : 0,0,0,ids.includes("pursuit") ? .75 : 0,0,0];
    assert.deepEqual(enemies.map(e => e.hp), ratio.map(v => 100 - v * hordeDamage(s.horde)));
    assert.equal(s.tracers.length, ratio.filter(Boolean).length);
    assert.ok(decodeWorld(encodeWorld(s), walled));
  }
});

test("Relève heals only on the tenth elimination on foot, never over maximum or while riding", () => {
  const s = run({armor: 2, regen: 1});
  kill(s);
  assert.ok(openChest(s));
  assert.ok(chooseChest(s, 0));
  assert.ok(evolved(s.horde, "renewal"));
  s.hp = 80;
  while (s.horde.kills < 9) kill(s, "warrior");
  assert.equal(s.hp, 80);
  const last = kill(s, "hugger");
  assert.equal(s.hp, 85);
  assert.equal(damageWorldContact(s, last, 1), false);
  assert.equal(s.hp, 85);
  s.seat = 0;
  while (s.horde.kills < 20) kill(s, "warrior");
  assert.equal(s.hp, 85);
  s.seat = -1;
  s.hp = 99;
  while (s.horde.kills < 30) kill(s, "warrior");
  assert.equal(s.hp, 100);
  assert.equal(s.horde.rewards.chests.length, 0);
});

test("a full build keeps a healing chest for later, while an extended expedition bounds old drops", () => {
  const ranks = Object.fromEntries(Object.entries(HORDE_UPGRADES).filter(([id]) => id !== "heal").map(([id,u]) => [id, u.max]));
  const s = run(ranks);
  for (const id of Object.keys(HORDE_PROTOCOLS)) {
    kill(s);
    assert.ok(openChest(s));
    assert.ok(chooseChest(s, 0));
    assert.ok(evolved(s.horde, id));
  }
  for (let i = 0; i < CHEST_CAP + 2; i++) kill(s);
  const r = s.horde.rewards;
  assert.equal(r.chests.length, CHEST_CAP);
  assert.equal(r.chests[0].id, 6);
  assert.equal(nearbyChest(s), null, "an unnecessary heal must not take priority over a doorway");
  assert.equal(openChest(s), false);
  s.hp = 50;
  assert.ok(openChest(s));
  assert.deepEqual(rewardCards(s).map(c => c.id), ["heal"]);
  assert.ok(chooseChest(s, 0));
  assert.equal(s.hp, 85);
  assert.equal(r.chests.length, CHEST_CAP - 1);
  assert.ok(validHordeRewards(s.horde, [s.zone]));
});

test("invalid saved reservations, identities and evolution preconditions fail closed, legacy states start neutral", () => {
  const s = run({damage: 2, multishot: 1});
  // Keep the kill-count constraint satisfied when testing the other guards.
  kill(s, "warrior");
  kill(s, "hugger");
  kill(s);
  assert.ok(openChest(s));
  const raw = encodeWorld(s);
  assert.ok(decodeWorld(raw, world));
  for (const mutate of [
    r => r.chests.push({...r.chests[0]}), r => r.chests[0].zone = "missing",
    r => r.chests[0].x = 101, r => r.chests[0].x = 90, r => r.chests[0].id = 0,
    r => r.evolutions.push("fan", "fan"), r => r.evolutions.push("pursuit"), r => r.evolutions.push("__proto__"),
    r => r.pending.id++, r => r.pending.offers.push("fan"), r => r.pending.offers = ["heal"],
    (r,t) => t.horde.kills = 0, (r,t) => t.seat = 0, (r,t) => t.horde.offers = ["armor"], (r,t) => t.result = "lost"
  ]) {
    const saved = JSON.parse(raw);
    mutate(saved.horde.rewards, saved);
    assert.equal(decodeWorld(JSON.stringify(saved), world), null, String(mutate));
  }
  assert.equal(encodeWorld(s), raw);
  const old = JSON.parse(raw);
  delete old.horde.rewards;
  delete old.horde.hold;
  delete old.horde.receipt;
  assert.deepEqual(decodeWorld(JSON.stringify(old), world).horde.rewards, newHordeRewards());
});
