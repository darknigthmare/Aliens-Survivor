import test from "node:test";
import assert from "node:assert/strict";
import {liftWait} from "./world-renaissance.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {
  beginWorld, blocked, decodeWorld, encodeWorld, getZone, interact, nearbyAction,
  nextGoal, routePortal, stepWorld
} from "./world-engine.mjs";

// Plan on a one-metre grid, then move through the normal simulation to catch
// doors that look connected on the map but cannot be used by the marine.
function walkingRoute(zone, from, to) {
  const {w, h} = zone;
  const cell = ({x, y}) => Math.round(y) * w + Math.round(x);
  const start = cell(from), end = cell(to);
  const previous = new Int32Array(w * h).fill(-1);
  const queue = [start];
  previous[start] = start;

  for (let i = 0; i < queue.length && previous[end] === -1; i++) {
    const current = queue[i];
    const x = current % w, y = Math.floor(current / w);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue;
      const next = ny * w + nx;
      if (previous[next] !== -1 || blocked(zone, nx, ny)) continue;
      previous[next] = current;
      queue.push(next);
    }
  }

  assert.notEqual(previous[end], -1, `No route through ${zone.id} to ${to.label}`);
  const route = [];
  for (let n = end; n !== start; n = previous[n]) {
    route.push({x: n % w, y: Math.floor(n / w)});
  }
  return route.reverse();
}

function walkTo(world, state, target) {
  const zone = getZone(world, state.zone);
  for (const point of walkingRoute(zone, state.player, target)) {
    for (let tick = 0; tick < 10; tick++) {
      const dx = point.x - state.player.x, dy = point.y - state.player.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 0.015) break;
      stepWorld(world, state, {x: dx / distance, y: dy / distance, sprint: true, fire: true},
        Math.min(0.05, distance / 7));
    }
    assert.ok(Math.hypot(point.x - state.player.x, point.y - state.player.y) < 0.04,
      `Marine blocked in ${zone.id} on the way to ${target.label} at ${point.x}, ${point.y}`);
  }
}

for (const world of otherWorlds) {
  test(`${world.name} can be traversed, saved, resumed and extracted on foot`, () => {
    let state = beginWorld(world);
    const maxActions = world.zones.length * (world.objectives.length + 1);
    for (let action = 0; action < maxActions && state.result === "playing"; action++) {
      const goal = nextGoal(world, state);
      const portal = state.zone === goal.zone ? null : routePortal(world, state.zone, goal.zone);
      assert.ok(portal || state.zone === goal.zone, `Disconnected goal: ${goal.label}`);
      walkTo(world, state, portal ?? goal);

      if (world.id === "renaissance" && goal === world.extraction) {
        while (liftWait(state)>0) stepWorld(world,state,{},1/60);
      }
      const expected = portal ? "portal" : goal === world.extraction ? "extract" : "objective";
      assert.equal(nearbyAction(world, state)?.type, expected, goal.label);
      interact(world, state);
      if (portal) {
        assert.equal(state.zone, portal.to);
        assert.deepEqual([state.player.x, state.player.y], [portal.exitX, portal.exitY]);
      } else if (goal === world.extraction) {
        assert.equal(state.result, "complete");
      } else {
        assert.ok(state.checked.includes(world.objectives.indexOf(goal)));
      }

      const resumed = decodeWorld(encodeWorld(state), world);
      assert.ok(resumed, `Save at ${state.zone}`);
      assert.deepEqual(resumed, {...state, player: {...state.player, moving: false}, shots: [], impacts: []});
      state = resumed;
    }
    assert.equal(state.result, "complete");
    assert.deepEqual(new Set(state.visited), new Set(world.zones.map(zone => zone.id)));
    assert.equal(state.checked.length, world.objectives.length);
  });
}

test("extraction stays locked while objectives remain and a save belongs to its own world", () => {
  const [world, another] = otherWorlds;
  const state = beginWorld(world);
  assert.equal(decodeWorld(encodeWorld(state), another), null);
  assert.equal(decodeWorld("{", world), null);
  state.zone = world.extraction.zone;
  Object.assign(state.player, {x: world.extraction.x, y: world.extraction.y});
  assert.notEqual(nearbyAction(world, state)?.type, "extract");
  interact(world, state);
  assert.equal(state.result, "playing");
});

test("v1.33: newly begun Explorations and Horde runs carry current access provenance",()=>{
  for(const world of [hadley,hadleyHorde,...otherWorlds]){
    const state=beginWorld(world);
    assert.equal(state.version,1,"the world-state format itself is unchanged");
    assert.equal(state.accessVersion,133,world.id);
    const restored=decodeWorld(encodeWorld(state),world);
    assert.ok(restored,world.id);
    assert.equal(restored.accessVersion,133,world.id);
  }
});

test("v1.33: valid pre-gate world saves migrate to 132 and keep it after play, save and another restore",()=>{
  for(const world of [hadley,hadleyHorde,otherWorlds[0]]){
    const legacy=JSON.parse(encodeWorld(beginWorld(world)));
    delete legacy.accessVersion;
    const migrated=decodeWorld(JSON.stringify(legacy),world);
    assert.ok(migrated,world.id);
    assert.equal(migrated.accessVersion,132);
    stepWorld(world,migrated,{},1/60);
    const serialized=encodeWorld(migrated);
    assert.equal(JSON.parse(serialized).accessVersion,132,"resaving does not promote a legacy run");
    assert.equal(decodeWorld(serialized,world).accessVersion,132);
    assert.equal(beginWorld(world).accessVersion,133,"a genuinely new run stays distinct");
  }
});

test("v1.33: access provenance accepts only the two exact numeric policy versions",()=>{
  for(const world of [hadley,hadleyHorde,otherWorlds[0]]){
    const saved=JSON.parse(encodeWorld(beginWorld(world)));
    for(const invalid of [0,131,134,"133","132",null,false,133.1,{}]){
      saved.accessVersion=invalid;
      assert.equal(decodeWorld(JSON.stringify(saved),world),null,world.id+" marker "+JSON.stringify(invalid));
    }
    for(const valid of [132,133]){
      saved.accessVersion=valid;
      assert.equal(decodeWorld(JSON.stringify(saved),world).accessVersion,valid);
    }
  }
});

test("v1.33: neither a current marker nor legacy migration makes an invalid or wrong-world save acceptable",()=>{
  for(const marker of [undefined,132,133]){
    const saved=JSON.parse(encodeWorld(beginWorld(hadleyHorde)));
    if(marker===undefined)delete saved.accessVersion;else saved.accessVersion=marker;
    saved.result="complete";
    const invalids=[
      {...saved,hp:-1},
      {...saved,zone:"unknown_sector"},
      {...saved,enemies:[]},
      {...saved,horde:{...saved.horde,elapsed:-1}},
      {...saved,worldId:hadley.id}
    ];
    for(const invalid of invalids)assert.equal(decodeWorld(JSON.stringify(invalid),hadleyHorde),null);
    assert.equal(decodeWorld(JSON.stringify(saved),hadley),null,"authored Exploration and Horde have different world identities");
  }
  assert.equal(decodeWorld('{"accessVersion":133}',hadleyHorde),null,"a marker is not a validated run");
});
