import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde, HORDE} from "./world-horde.mjs";
import {beginWorld, nextGoal, nearbyAction, interact, encodeWorld, decodeWorld, routePortal} from "./world-engine.mjs";
import {hordeOrders, hordeClock} from "./horde-navigation.mjs";

test("horde : ordres chronométrés et repli, sans imposer les relevés d'exploration", () => {
  const s = beginWorld(hadleyHorde);
  assert.equal(hordeOrders(hadley, beginWorld(hadley)), null);
  assert.equal(hordeClock(59.1), "01:00");
  assert.equal(hordeClock(-1), "00:00");
  assert.equal(hordeOrders(hadleyHorde, s).objective, "Tenir encore 15:00");
  assert.equal(nextGoal(hadleyHorde, s), hadleyHorde.extraction);
  assert.notEqual(nextGoal(hadley, beginWorld(hadley)), hadley.extraction);
  s.horde.elapsed = HORDE.duration;
  const orders = hordeOrders(hadleyHorde, s);
  assert.ok(orders.ready);
  assert.equal(orders.objective, hadleyHorde.extraction.label);
  assert.match(orders.instruction, /Interagir.*30 s/);
  assert.doesNotMatch(orders.instruction, /automatique/);
  assert.doesNotMatch(orders.progress, /objectifs/);
  s.horde.kills=1;
  assert.match(hordeOrders(hadleyHorde,s).progress,/1 élimination ·/);
  s.horde.kills=2;
  assert.match(hordeOrders(hadleyHorde,s).progress,/2 éliminations ·/);
});

test("horde : ordres à pied, en véhicule, en défense et après interruption", () => {
  const s = beginWorld(hadleyHorde), orders = () => hordeOrders(hadleyHorde, s);
  s.horde.elapsed = HORDE.duration;
  s.zone = hadleyHorde.extraction.zone;
  Object.assign(s.player, {x:hadleyHorde.extraction.x, y:hadleyHorde.extraction.y});
  s.seat = 0;
  assert.match(orders().objective, /descendre/);
  s.seat = -1;
  assert.match(orders().objective, /Appeler/);
  s.horde.hold = 29.01;
  const saved = encodeWorld(s);
  assert.equal(orders().holding, true);
  assert.equal(orders().holdRemaining, 1);
  assert.match(orders().instruction, /annule/);
  assert.equal(encodeWorld(s), saved);
  s.horde.hold = 0;
  s.player.x += HORDE.extractRadius;
  assert.equal(orders().holding, false);
  assert.equal(orders().objective, hadleyHorde.extraction.label);
});

test("horde : la console d'Opérations ne détourne plus la mission de survie", () => {
  const s = beginWorld(hadleyHorde), breaker = hadleyHorde.operations.breaker;
  s.zone = breaker.zone;
  Object.assign(s.player, breaker);
  assert.notEqual(nearbyAction(hadleyHorde, s)?.type, "objective");
  interact(hadleyHorde, s);
  assert.deepEqual(s.checked, []);
  assert.equal(s.operations.phase, "idle");
  const classic = beginWorld(hadley);
  classic.zone = breaker.zone;
  Object.assign(classic.player, breaker);
  assert.equal(nearbyAction(hadley, classic)?.type, "objective");
});

test("horde : le repli pointe le premier sas depuis la ruche et survit à la reprise", () => {
  const s = beginWorld(hadleyHorde);
  s.zone = "hive";
  Object.assign(s.player, {x: 9, y: 10});
  s.visited.push("hive");
  s.horde.elapsed = 898;
  const back = decodeWorld(encodeWorld(s), hadleyHorde);
  assert.ok(back);
  assert.deepEqual(hordeOrders(hadleyHorde, back), hordeOrders(hadleyHorde, s));
  const via = routePortal(hadleyHorde, s.zone, nextGoal(hadleyHorde, s).zone);
  assert.equal(via.to, "processor");
  assert.equal(nearbyAction(hadleyHorde, s)?.type, "portal");
});
