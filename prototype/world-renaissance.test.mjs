import test from "node:test";
import assert from "node:assert/strict";
import {renaissance as world,andyAtConsole,liftWait} from "./world-renaissance.mjs";
import {beginWorld,blocked,decodeWorld,encodeWorld,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {consumeField,observeField} from "./field-cues.mjs";

const [cryo,passage,lift]=world.zones;
function actionAt(state,point) {
  Object.assign(state.player,{x:point.x,y:point.y});
  return interact(world,state);
}
function regulate(state) {
  actionAt(state,world.objectives[0]);
  actionAt(state,cryo.portals[0]);
  actionAt(state,world.objectives[1]);
}

test("stations, canister, exits and enemy spawn points lie on the intended deck surfaces",()=>{
  for (const z of world.zones) {
    for(const p of [world.start,...world.objectives,world.extraction].filter(p=>p.zone===z.id))
      assert.equal(blocked(z,p.x,p.y),false,p.label);
    for(const e of z.enemies) assert.equal(blocked(z,e.x,e.y,.18),false);
    for(const p of z.portals) {
      const dest=world.zones.find(z=>z.id===p.to);
      assert.equal(blocked(dest,p.exitX,p.exitY),false,p.label);
    }
    assert.equal(blocked(z,14,2),true);
    assert.equal(blocked(z,14,12),true);
  }
  assert.equal(cryo.props[0].collectedAt,0);
});

test("Rain retrieves the canister and crosses silently between the live contacts",()=>{
  const s=beginWorld(world);
  assert.match(actionAt(s,cryo.portals[0]),/verrouillé/);
  const frozen=s.enemies.map(e=>[e.x,e.y]);
  for(let i=0;i<180;i++) stepWorld(world,s,{fire:true},1/60);
  assert.equal(s.shots.length,0);
  assert.deepEqual(s.enemies.map(e=>[e.x,e.y]),frozen);
  regulate(s);
  assert.deepEqual(s.checked,[0,1]);
  s.player.y=7.25;
  observeField(s);
  for(let i=0;i<650;i++)stepWorld(world,s,{x:1,quiet:true,sprint:true},1/60);
  assert.equal(s.hp,100);
  assert.ok(s.player.x>25 && s.player.x<26.8);
  assert.ok(s.enemies.filter(e=>e.zone===s.zone).every(e=>e.hunt.phase==="search"));
  assert.equal(consumeField(s).some(e=>e.id==="step"),false);
  interact(world,s);
  assert.equal(s.zone,lift.id);
});

test("the operating lift, its arrival bell and the gate survive a save mid-ascent",()=>{
  const s=beginWorld(world);
  regulate(s);
  actionAt(s,passage.portals.find(p=>p.to===lift.id));
  actionAt(s,world.objectives[2]);
  stepWorld(world,s,{},.05);
  const resumed=decodeWorld(encodeWorld(s),world);
  observeField(resumed);
  assert.match(actionAt(resumed,world.extraction),/approche/);
  while(liftWait(resumed)) stepWorld(world,resumed,{},.05);
  assert.equal(consumeField(resumed).filter(e=>e.id==="door").length,1);
  assert.equal(nearbyAction(world,resumed).type,"extract");
  interact(world,resumed);
  assert.equal(resumed.result,"complete");
  assert.ok(decodeWorld(encodeWorld(resumed),world));
  assert.equal(decodeWorld(encodeWorld({...resumed,liftCalledAt:resumed.time+4}),world),null);
  assert.equal(decodeWorld(encodeWorld({...resumed,checked:[2,1,0]}),world),null);
});


test("Andy operates the thermostat once and retains his gesture across a reload",()=>{
  const s=beginWorld(world);
  actionAt(s,world.objectives[0]);actionAt(s,cryo.portals[0]);
  assert.equal(andyAtConsole(s).pose,"waiting");
  assert.equal(s.thermalSetAt,null);
  assert.match(actionAt(s,world.objectives[1]),/Andy/);
  assert.equal(andyAtConsole(s).pose,"reach");
  for(let i=0;i<30;i++)stepWorld(world,s,{},1/60);
  assert.equal(andyAtConsole(s).pose,"press");
  const restored=decodeWorld(encodeWorld(s),world);
  assert.deepEqual(andyAtConsole(restored),andyAtConsole(s));
  for(let i=0;i<120;i++)stepWorld(world,restored,{},1/60);
  assert.equal(andyAtConsole(restored).pose,"waiting");
  assert.equal(restored.thermalSetAt,s.thermalSetAt);
  delete restored.thermalSetAt;
  const previous=decodeWorld(encodeWorld(restored),world);
  assert.ok(previous);
  assert.equal(andyAtConsole(previous).pose,"waiting");
  assert.equal(decodeWorld(encodeWorld({...previous,thermalSetAt:previous.time+2}),world),null);
});
