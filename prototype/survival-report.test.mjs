import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {newProfile,emptyMeta} from "./meta.mjs";
import {dailySeed} from "./rules.mjs";
import {survivalReport,retrySettings} from "./survival-report.mjs";

function fresh(options={},mission="mission_survival"){
  const s=create(2000,"weapon_m41a",mission,"marine",options);s.nextSpawn=1e6;
  return s;
}
function hit(s,kind="kinetic"){
  s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:5,kind,damage:150});
  step(s);
}
test("Survival reports the actual lethal hit and saves it without guessing from leftover attacks",()=>{
  for(const [kind,cause] of [["kinetic","shot"],["gland_acid","acidShot"]]){
    const s=fresh();s.tick=19;
    s.acid.push({x:s.p.x,y:s.p.y,r:15,until:60});
    hit(s,kind);
    assert.equal(s.state,"dead");assert.equal(s.fatalHit,cause);
    assert.deepEqual(survivalReport(restoreRun(serializeRun(s))),survivalReport(s));
  }
  const s=fresh();
  s.tick=19;s.p.hp=1;s.acid.push({x:s.p.x,y:s.p.y,r:15,until:60});step(s);
  assert.equal(survivalReport(s).cause,"Flaque d’acide");
  assert.equal(s.stats.acid,1);
  const elite=fresh();
  elite.p.hp=1;
  assert.ok(addEnemy(elite,"elite",elite.p.x+10,elite.p.y));
  step(elite);assert.equal(elite.fatalHit,"elite");
});
test("A revive suppresses the fatal hit, and an older or malformed record cannot invent a cause",()=>{
  const s=fresh({meta:{...emptyMeta(),revive:1}});
  hit(s);assert.equal(s.state,"run");assert.equal(s.fatalHit,null);assert.equal(survivalReport(s),null);
  assert.throws(()=>restoreRun(serializeRun({...s,fatalHit:"acid"})));
  s.p.invuln=0;hit(s);assert.equal(s.fatalHit,"shot");
  for(const v of ["bogus","__proto__",["acid"],true])assert.throws(()=>restoreRun(serializeRun({...s,fatalHit:v})));
  delete s.fatalHit;
  const old=restoreRun(serializeRun(s));assert.equal(old.fatalHit,null);
  assert.match(survivalReport(old).cause,/inconnue/);
  assert.equal(survivalReport(fresh({},"mission_extract")),null);
});
test("Retry recreates the sector and selected rules but does not restore spent run items or reuse old access",()=>{
  const profile=newProfile(),s=fresh({difficulty:"recruit"});
  assert.equal(retrySettings(profile,s),null);
  hit(s);const last=serializeRun(s);
  const opts=retrySettings(profile,s);
  const next=create(s.seed,s.weaponId,s.missionId,s.crewId,opts);
  assert.deepEqual(next.sector,s.sector);assert.equal(next.difficulty,"recruit");
  assert.equal(next.p.level,1);assert.equal(next.tick,0);assert.equal(next.fatalHit,null);
  assert.equal(serializeRun(s),last);
  assert.equal(retrySettings(profile,{...s,weaponId:"weapon_m240"}),null);
  assert.equal(retrySettings(profile,{...s,crewId:"rain_carradine"}),null);
  assert.equal(retrySettings(profile,{...s,rules:{...s.rules,directives:["silence"]}}),null);
});
test("Only today's shared daily configuration can be replayed and its zero meta is preserved",()=>{
  const date="2026-12-12",profile=newProfile();
  const s=create(dailySeed(date),"weapon_m41a","mission_survival","marine",{rules:{alert:0,directives:[],daily:date}});
  hit(s);
  const opts=retrySettings(profile,s,date);assert.ok(opts);
  assert.equal(retrySettings(profile,s,"2026-12-13"),null);
  assert.equal(retrySettings(profile,{...s,seed:1},date),null);
  profile.ranks.physique=1;
  assert.deepEqual(create(s.seed,s.weaponId,s.missionId,s.crewId,retrySettings(profile,s,date)).meta,emptyMeta());
});
