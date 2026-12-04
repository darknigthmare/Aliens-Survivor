import test from "node:test";
import assert from "node:assert/strict";
import {prometheus as world, probeRange, stormConditions, surveySprite} from "./world-prometheus.mjs";
import {beginWorld,blocked,decodeWorld,encodeWorld,getZone,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {toggleTracker} from "./world-tracker.mjs";
import {consumeField,observeField} from "./field-cues.mjs";
const surface=getZone(world,world.survey.surface);
function place(s,p){s.zone=p.zone;Object.assign(s.player,{x:p.x,y:p.y});}
function documented(){
  const s=beginWorld(world);
  for(const o of world.objectives){place(s,o);assert.equal(nearbyAction(world,s).type,"objective");interact(world,s);}
  return s;
}
test("LV-223 has four connected areas and safe destinations in both directions",()=>{
  assert.equal(world.zones.length,4);
  for(const zone of world.zones){
    for(const p of zone.portals){
      assert.equal(blocked(zone,p.x,p.y),false);
      const dest=getZone(world,p.to);
      assert.equal(blocked(dest,p.exitX,p.exitY),false);
      assert.ok(dest.portals.some(back=>back.to===zone.id));
    }
    assert.deepEqual(zone.enemies,[]);
  }
  for(const h of world.survey.shelters)assert.equal(blocked(surface,h.x,h.y),false);
});
test("the 2093 survey instrument scans without firing or equipping a Marine tracker",()=>{
  const s=beginWorld(world);observeField(s);
  assert.deepEqual(s.vehicles,[]);toggleTracker(world,s);assert.equal(s.trackerOn,false);
  for(let i=0;i<30;i++)stepWorld(world,s,{fire:true},1/60);
  assert.deepEqual(s.shots,[]);assert.equal(s.shotAt,-100);
  assert.equal(consumeField(s).filter(e=>e.id==="probe").length,1);
  assert.equal(decodeWorld(encodeWorld(s),world).survey.scannedAt,s.survey.scannedAt);
});
test("later survey points and evacuation are locked until the three readings are registered",()=>{
  const s=beginWorld(world);place(s,world.objectives[2]);assert.equal(nearbyAction(world,s),undefined);
  place(s,world.extraction);assert.notEqual(nearbyAction(world,s)?.type,"extract");
  const done=documented();assert.equal(done.survey.stormAt,done.time);
  assert.deepEqual(done.checked,[0,1,2]);place(done,world.extraction);interact(world,done);
  assert.equal(done.result,"complete");
  const damaged=JSON.parse(encodeWorld(done));damaged.checked=[2,0,1];assert.equal(decodeWorld(JSON.stringify(damaged),world),null);
});
test("silica gusts damage exposed crew, shelter/indoors/lulls are safe and storm survives reload",()=>{
  const s=documented();place(s,{zone:surface.id,x:68,y:60});
  assert.equal(stormConditions(world,s),"warning");s.time+=world.survey.warning+.1;
  assert.equal(stormConditions(world,s),"exposed");stepWorld(world,s,{},1/60);assert.ok(s.hp<100);
  const health=s.hp;s.hurt=0;Object.assign(s.player,world.survey.shelters[0]);
  assert.equal(stormConditions(world,s),"sheltered");stepWorld(world,s,{},1/60);assert.equal(s.hp,health);
  s.time+=world.survey.burst;place(s,{zone:surface.id,x:68,y:60});
  assert.equal(stormConditions(world,s),"lull");stepWorld(world,s,{},1/60);assert.equal(s.hp,health);
  place(s,world.start);assert.equal(stormConditions(world,s),"calm");
  const restored=decodeWorld(encodeWorld(s),world);assert.equal(restored.survey.stormAt,s.survey.stormAt);
});

test("a survey beam terminates on the nearest wall at any heading",()=>{
  const zone={walls:[[4,0,1,3],[7,0,1,3],[0,5,2,1]]},p={x:1,y:1};
  assert.equal(probeRange(zone,p,0,40),3);
  assert.equal(probeRange(zone,p,Math.PI/2,40),4);
  assert.equal(probeRange(zone,p,Math.PI,10),10);
});

test("scientific crew keeps an upright gait for all four cardinal facings",()=>{
  const p={stride:12,moving:true,heading:0};
  assert.deepEqual(surveySprite(p),{key:"lv223_suit_step_a",mirror:false});
  for(const [a,key,mirror] of [[Math.PI,"lv223_suit_step_a",true],[-Math.PI/2,"lv223_suit_north_step_a",false],[Math.PI/2,"lv223_suit_south_step_a",false]]){
    assert.deepEqual(surveySprite({...p,heading:a}),{key,mirror});
  }
});
