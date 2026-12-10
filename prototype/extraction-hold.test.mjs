import test from "node:test";
import assert from "node:assert/strict";
import {create,step,canExtract,TICK,snapshot} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {RUN_MISSIONS,starterWeapon} from "./survival.mjs";
import {EXTRACTION_HOLD,usesExtractionHold,stepExtractionHold,extractionStatus} from "./extraction-hold.mjs";

const readyRun=(id="mission_extract")=>{
  const s=create(853,starterWeapon(id),id);s.nextSpawn=10**9;s.p.reload=10**9;s.p.invuln=10**9;
  s.tick=2400*TICK;s.bossSpawned=s.bossDefeated=s.terminal.activated=true;
  for(const cache of s.cacheTerminals)cache.claimed=true;
  Object.assign(s.p,s.exit);return s;
};
const save=s=>restoreRun(serializeRun(s));

test("all full runs and the Queen hunt use the hold; authored short operations retain their route",()=>{
  for(const id of RUN_MISSIONS)assert.equal(usesExtractionHold(id),true,id);
  assert.equal(usesExtractionHold("mission_hunt_lv426"),true);
  for(const id of ["mission_egg_drill","mission_warrior_drill","mission_queen_operation","mission_seegson","mission_betty_route"])
    assert.equal(usesExtractionHold(id),false,id);
  const hunt={missionId:"mission_hunt_lv426",state:"run",paused:false,p:{x:50,y:50},exit:{x:50,y:50},extractionHold:-1};
  assert.equal(stepExtractionHold(hunt,true,true),"started");
});

test("interaction starts a full thirty simulation seconds in the pad without a held button",()=>{
  const s=readyRun();assert.equal(canExtract(s),true);
  step(s);assert.equal(s.extractionHold,-1);assert.equal(s.state,"run");
  step(s,{interact:true});assert.equal(s.extractionHold,0);assert.equal(s.state,"run");
  for(let n=0;n<EXTRACTION_HOLD.ticks-1;n++)step(s);
  assert.equal(s.extractionHold,1799);assert.equal(s.state,"run");
  assert.deepEqual(extractionStatus(s),{supported:true,active:true,progress:1799/1800,secondsRemaining:1});
  step(s);assert.equal(s.extractionHold,1800);assert.equal(s.state,"won");
  assert.equal(save(s).state,"won");
});

test("leaving the pad, invalid objectives and death cancel; repeated interaction preserves progress",()=>{
  const s=readyRun();step(s,{interact:true});for(let n=0;n<20;n++)step(s,{interact:true});
  assert.equal(s.extractionHold,20);
  s.p.x=s.exit.x+40;step(s);assert.equal(s.extractionHold,-1,"the pad boundary is exclusive");
  Object.assign(s.p,s.exit);step(s);assert.equal(s.extractionHold,-1,"returning does not restart automatically");
  step(s,{interact:true});s.terminal.activated=false;step(s);assert.equal(s.extractionHold,-1);
  s.terminal.activated=true;step(s,{interact:true});s.p.hp=1;s.p.invuln=0;
  s.tick+=19-(s.tick%20);s.acid.push({...s.p,r:20,until:s.tick+100});step(s);
  assert.equal(s.state,"dead");assert.equal(s.extractionHold,-1);
});

test("pause and requisitions freeze the hold, and a mid-hold restore continues identically",()=>{
  const s=readyRun();step(s,{interact:true});for(let n=0;n<600;n++)step(s);
  const before=snapshot(s);s.paused=true;for(let n=0;n<60;n++)step(s);s.paused=false;
  assert.equal(snapshot(s),before);
  s.state="upgrade";s.offers=["damage","heal"];const t=s.tick;
  for(let n=0;n<60;n++)step(s);assert.equal(s.tick,t);assert.equal(s.extractionHold,600);
  const pausedSave=save(s);assert.equal(pausedSave.state,"upgrade");assert.equal(pausedSave.extractionHold,600);
  s.state="run";s.offers=[];const back=save(s);
  for(let n=0;n<1200;n++){step(s);step(back);}
  assert.equal(s.state,"won");assert.equal(snapshot(back),snapshot(s));
  const interrupted=readyRun();step(interrupted,{interact:true});interrupted.state="upgrade";
  interrupted.p.x+=80;assert.equal(stepExtractionHold(interrupted,true),"cancelled");
  assert.equal(interrupted.extractionHold,-1,"a choice opened on the same tick cannot retain a departed pad");
});

test("old saves resume with no credited hold or door pressure and invalid counters are rejected",()=>{
  const old=readyRun();const doc=JSON.parse(serializeRun(old));delete doc.run.extractionHold;delete doc.run.doorPressure;
  const back=restoreRun(JSON.stringify(doc));assert.equal(back.extractionHold,-1);
  assert.ok(Object.values(back.doorPressure).every(v=>v===0));
  step(back);assert.equal(back.state,"run");
  for(const invalid of [-2,0.5,1801]){
    const bad=JSON.parse(serializeRun(old));bad.run.extractionHold=invalid;
    assert.throws(()=>restoreRun(JSON.stringify(bad)),/maintien/);
  }
  const outside=JSON.parse(serializeRun(old));outside.run.extractionHold=10;outside.run.p.x-=80;
  assert.throws(()=>restoreRun(JSON.stringify(outside)),/conditions du maintien/);
  const legacyWon=JSON.parse(serializeRun(old));legacyWon.run.state="won";delete legacyWon.run.extractionHold;delete legacyWon.run.doorPressure;
  assert.equal(restoreRun(JSON.stringify(legacyWon)).state,"won","historical victories stay completed");
});

test("Endless withdrawal and each film run require the same uninterrupted hold",()=>{
  for(const id of ["mission_survival_endless","mission_survival_f79","mission_survival_f92","mission_salvage"]){
    const s=readyRun(id);step(s,{interact:true});assert.equal(s.state,"run",id);assert.equal(s.extractionHold,0);
    for(let n=0;n<1800;n++)step(s);
    assert.equal(s.state,"won",id);assert.equal(save(s).extractionHold,1800,id);
  }
});
