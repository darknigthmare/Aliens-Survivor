import test from "node:test";
import assert from "node:assert/strict";
import {recordCivilianInteraction,civilianAction,CIVILIAN_ACTION_TICKS} from "./civilian-actions.mjs";
import {create,step,addEnemy,toggleDoor,interactCache,sceneOf,doorCenter,WARRIOR} from "./core.mjs";
import {ROSTER_TIMINGS} from "./franchise-roster.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
const make=()=>create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");

test("cosmetic interaction cues never add saved fields, consume RNG or replace hero identity",()=>{
  const run=make(),before=serializeRun(run),rng=run.rng;
  assert.equal(recordCivilianInteraction(run,"door",{x:run.p.x+30,y:run.p.y}),true);
  const frames=new Set();
  for(let age=0;age<CIVILIAN_ACTION_TICKS;age++){run.tick=age;const one=civilianAction(run);frames.add(one.frame);assert.equal(run.rng,rng)}
  assert.equal(frames.size,7);assert.equal(civilianAction({...run,tick:42}),null);
  run.tick=0;assert.equal(serializeRun(run),before);assert.equal(civilianAction(restoreRun(before)),null);assert.equal(run.crewId,"marine");
  for(const kind of ["pickup","panel","protect"])assert.equal(recordCivilianInteraction(run,kind,{x:run.p.x,y:run.p.y-10}),true);
});

test("movement and firing interrupt gestures permanently; stopping returns to normal aim",()=>{
  for(const field of ["marineLastStep","marineLastShot"]){
    const run=make();recordCivilianInteraction(run,"pickup",{x:run.p.x+20,y:run.p.y});run.tick=5;run.p[field]=5;
    assert.equal(civilianAction(run),null);run.tick=20;assert.equal(civilianAction(run),null);
  }
  const run=make();run.p.marineHeading=Math.PI/2;recordCivilianInteraction(run,"door",{x:run.p.x+20,y:run.p.y});
  run.tick=41;assert.ok(Math.abs(civilianAction(run).heading-Math.PI/2)<1e-8);
  run.tick=42;assert.equal(civilianAction(run),null);
  assert.equal(recordCivilianInteraction({...run,crewId:"ellen_ripley"},"door",run.p),false);
  assert.equal(recordCivilianInteraction({...run,weaponId:"weapon_m41a"},"door",run.p),false);
});

test("core sas/cache/relay contact completes after a real approach, and pause freezes it",()=>{
  const wait=run=>{run.nextSpawn=1e9;run.p.cooldown=1e8;for(let i=0;i<80&&run.civilianContact;i++)step(run)};
  const doorRun=make(),door=sceneOf(doorRun).doors[0],socket=doorCenter(door);
  doorRun.p.x=socket.x+70;doorRun.p.y=socket.y;
  assert.equal(toggleDoor(doorRun,door.id),true);assert.equal(doorRun.civilianContact.kind,"door");assert.equal(doorRun.doors[door.id],true);wait(doorRun);assert.equal(doorRun.doors[door.id],false);
  const cacheRun=make(),cache=cacheRun.cacheTerminals[0];cacheRun.p.x=cache.x+20;cacheRun.p.y=cache.y;
  assert.equal(interactCache(cacheRun),true);assert.equal(cache.claimed,false);wait(cacheRun);assert.equal(cache.claimed,true);assert.equal(cacheRun.p.xp,6);
  const relayRun=make();relayRun.p.x=relayRun.terminal.x+20;relayRun.p.y=relayRun.terminal.y;relayRun.nextSpawn=1e9;
  step(relayRun,{interact:true});assert.equal(relayRun.terminal.activated,false);
  const snapshot=serializeRun(relayRun);relayRun.paused=true;step(relayRun);assert.equal(serializeRun({...relayRun,paused:false}),snapshot);
  const restored=restoreRun(snapshot);wait(restored);assert.equal(restored.terminal.activated,true);
});

test("head protection follows real close Warrior windup/recover and grants no damage reduction",()=>{
  assert.equal(WARRIOR.windupTicks,30);assert.equal(WARRIOR.recoverTicks,36);
  const run=make(),before=serializeRun(run),p={...run.p};
  run.enemies=[{type:"warrior",x:run.p.x+50,y:run.p.y,motion:{phase:"windup",remaining:6}}];
  assert.equal(civilianAction(run).kind,"protect");assert.equal(civilianAction(run).frame,3);assert.deepEqual(run.p,p);
  run.enemies[0].motion={phase:"recover",remaining:28};assert.equal(civilianAction(run).frame,6);
  run.enemies[0].motion.remaining=20;assert.equal(civilianAction(run),null);
  run.enemies=[];assert.equal(serializeRun(run),before);
});
test("the actual F79 Big Chap stalker windup drives protection without changing its attack state",()=>{
  assert.equal(ROSTER_TIMINGS.stalker.windup,16);assert.equal(ROSTER_TIMINGS.stalker.ticks,14);
  const run=make();run.p.cooldown=100;run.nextSpawn=1e9;const enemy=addEnemy(run,"fr_big_chap",run.p.x+50,run.p.y);
  step(run);assert.equal(enemy.rWindup,16);assert.equal(civilianAction(run).kind,"protect");
  for(let i=0;i<12;i++)step(run);
  const before=serializeRun(run);assert.equal(civilianAction(run).frame,3);assert.equal(serializeRun(run),before);assert.equal(run.p.hp,100);
  assert.equal(civilianAction(restoreRun(before)).kind,"protect");
});
