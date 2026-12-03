import test from "node:test";
import assert from "node:assert/strict";
import {auriga,BREATH_SECONDS,hasAir} from "./world-auriga.mjs";
import {beginWorld,encodeWorld,decodeWorld,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {toggleTracker} from "./world-tracker.mjs";

test("the Auriga escape cannot bypass quarantine and allows a return to the lab",()=>{
  const s=beginWorld(auriga);
  const [lab,ward]=auriga.zones;
  Object.assign(s.player,{x:lab.portals[0].x,y:lab.portals[0].y});
  assert.equal(nearbyAction(auriga,s).type,"locked");
  assert.match(interact(auriga,s),/registre/);
  assert.equal(s.zone,lab.id);
  Object.assign(s.player,auriga.objectives[0]);interact(auriga,s);
  Object.assign(s.player,{x:lab.portals[0].x,y:lab.portals[0].y});interact(auriga,s);
  assert.equal(s.zone,ward.id);
  const back=ward.portals.find(p=>p.to===lab.id);
  Object.assign(s.player,{x:back.x,y:back.y});interact(auriga,s);
  assert.equal(s.zone,lab.id);
  assert.deepEqual(s.checked,[0]);
});

test("a submerged technician retains breath in a save, surfaces and can drown",()=>{
  const state=beginWorld(auriga),galley=auriga.zones[2];
  state.zone=galley.id;
  state.visited=auriga.zones.slice(0,3).map(z=>z.id);
  state.checked=[0,1];
  state.enemies[0].hp=0;
  Object.assign(state.player,{x:24,y:17});
  assert.equal(hasAir(galley,state.player),false);
  for(let i=0;i<150;i++)stepWorld(auriga,state,{fire:true},1/60);
  assert.equal(state.shots.length,0);assert.equal(toggleTracker(auriga,state),"");
  assert.ok(Math.abs(state.breath-(BREATH_SECONDS-2.5))<1e-8);
  const s=decodeWorld(encodeWorld(state),auriga);
  assert.equal(s.breath,state.breath);
  for(const {x,y} of galley.airWells) assert.ok(hasAir(galley,{x,y}));
  Object.assign(s.player,{x:29,y:19});
  for(let i=0;i<90;i++)stepWorld(auriga,s,{},1/60);
  assert.equal(s.breath,BREATH_SECONDS);
  Object.assign(s.player,{x:24,y:17});
  for(let i=0;i<2400;i++)stepWorld(auriga,s,{},1/60);
  assert.equal(s.result,"lost");assert.equal(s.hp,0);assert.equal(s.breath,0);
  assert.equal(decodeWorld(encodeWorld({...s,breath:99}),auriga),null);
});

test("the Auriga waterline emits a single cue on each crossing",()=>{
  const s=beginWorld(auriga),galley=auriga.zones[2];
  s.zone=galley.id;
  Object.assign(s.player,{x:29,y:19});
  observeField(s);
  for(let i=0;i<70;i++)stepWorld(auriga,s,{x:1},1/60);
  assert.equal(consumeField(s).filter(e=>e.id==="aurigaDive").length,1);
  for(let i=0;i<70;i++)stepWorld(auriga,s,{x:-1},1/60);
  assert.equal(consumeField(s).filter(e=>e.id==="aurigaAir").length,1);
});

test("a v1.18 save on the gangway can board the Betty and return before departure",()=>{
  const state=beginWorld(auriga);
  Object.assign(state,{zone:"auriga-dock",checked:[0,1,2,3],visited:auriga.zones.slice(0,4).map(z=>z.id)});
  Object.assign(state.player,{x:39,y:20});
  const run=decodeWorld(encodeWorld(state),auriga);
  assert.ok(run);
  interact(auriga,run);
  assert.equal(run.zone,"betty-cargo");
  Object.assign(run.player,{x:22,y:8});
  assert.equal(nearbyAction(auriga,run).type,"locked");
  Object.assign(run.player,auriga.objectives[4]);
  interact(auriga,run);
  Object.assign(run.player,{x:22,y:8});
  interact(auriga,run);
  assert.equal(run.zone,"betty-cockpit");
  Object.assign(run.player,{x:1.5,y:5});
  interact(auriga,run);
  assert.equal(run.zone,"betty-cargo");
  const oldVictory=decodeWorld(encodeWorld({...state,result:"complete"}),auriga);
  assert.equal(oldVictory.result,"complete");
  assert.equal(interact(auriga,oldVictory),"");
});
