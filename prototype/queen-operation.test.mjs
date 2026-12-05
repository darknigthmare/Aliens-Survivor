import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, xpNeeded, enemyCap, MISSION_DEFS, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {QUEEN_MISSION, QUEEN_OPERATION, OPERATION, NEST, isQueenSite, operationPack, operationInterval, queenInstruction} from "./queen-site.mjs";
import {survivalNeeded} from "./survival.mjs";

function called(seed = 3) {
  const s = create(seed, "weapon_m41a", QUEEN_OPERATION);
  Object.assign(s.p, {x: NEST.call.x, y: NEST.call.y + 20});
  step(s, {interact: true});
  assert.equal(s.queen.phase, "defense");
  return s;
}
function advance(s, ticks) {
  for (let i = 0; i < ticks && s.state !== "dead"; i++) {
    s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") { choose(s, s.offers[0]); continue; }
    step(s, {});
  }
}

test("the Operation is a separate contract on the brood chamber; the short scenario keeps its 5 s defense", () => {
  assert.ok(isQueenSite(QUEEN_OPERATION) && isQueenSite(QUEEN_MISSION));
  assert.ok(MISSION_DEFS[QUEEN_OPERATION]);
  const s = called();
  assert.equal(s.queen.phaseAt - s.tick, OPERATION.descentTicks);
  const short = create(3, "weapon_m41a", QUEEN_MISSION);
  Object.assign(short.p, {x: NEST.call.x, y: NEST.call.y + 20});
  step(short, {interact: true});
  assert.equal(short.queen.phaseAt - short.tick, NEST.defenseTicks);
  assert.match(queenInstruction(s), /Descente du monte-charge : 12:00/);
  assert.equal(enemyCap(QUEEN_OPERATION), OPERATION.enemyCap);
});

test("a continuous Aliens (1986) horde arrives from the chamber mouths, never next to the Marine", () => {
  const s = called();
  advance(s, 90 * TICK);
  assert.ok(s.kills + s.enemies.length > 30, "horde after 90 s: " + (s.kills + s.enemies.length));
  for (const e of s.enemies) assert.ok(["warrior", "hugger", "egg"].includes(e.type), e.type);
  const short = create(3, "weapon_m41a", QUEEN_MISSION);
  for (let i = 0; i < 90 * TICK; i++) step(short, {});
  assert.equal(short.enemies.filter(e => e.type !== "egg").length, 0, "the short scenario has no horde");
  assert.equal(operationPack(0), 1);
  assert.equal(operationPack(720), 4);
  assert.ok(operationInterval(0) > operationInterval(720));
});

test("elites arrive at 4:00, their chest opens on contact, and the save keeps the descent", () => {
  const s = called(5);
  advance(s, OPERATION.eliteTimes[0] * TICK + 30);
  assert.deepEqual(s.eliteMilestones, [OPERATION.eliteTimes[0]]);
  const elite = s.enemies.find(e => e.type === "elite");
  if (elite) elite.hp = 1;
  s.chests.push({x: s.p.x + 4, y: s.p.y});
  const chests = s.chests.length;
  advance(s, 2);
  assert.ok(s.chests.length < chests, "chest opened on contact");
  const restored = restoreRun(serializeRun(s));
  assert.equal(restored.queen.phase, "defense");
  assert.equal(restored.queen.phaseAt, s.queen.phaseAt);
  assert.deepEqual(restored.eliteMilestones, s.eliteMilestones);
  const forged = JSON.parse(serializeRun(s));
  forged.run.eliteMilestones = [300];
  assert.throws(() => restoreRun(JSON.stringify(forged)), /élites/);
});

test("the Operation uses the Survie XP curve and gives at least ten level-ups before the Queen breaks loose", () => {
  const s = called(7);
  assert.equal(xpNeeded(s), survivalNeeded(1));
  let levels = 0, last = s.p.level;
  while (s.queen.phase === "defense") {
    s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") { choose(s, s.offers[0]); continue; }
    const a = s.tick / 240;
    step(s, {x: Math.cos(a), y: Math.sin(a * 1.3)});
    if (s.p.level > last) { levels += s.p.level - last; last = s.p.level; }
  }
  assert.ok(levels >= 10, "level-ups: " + levels);
  advance(s, NEST.ruptureTicks + 5);
  assert.equal(s.queen.phase, "escape");
  assert.ok(s.enemies.some(e => e.type === "queen"));
});
