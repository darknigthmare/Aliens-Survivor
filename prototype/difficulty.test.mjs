import test from "node:test";
import assert from "node:assert/strict";
import {create,step,TICK,enemyCap} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {newProfile,migrateProfile,validProfile,loadProfile,PROFILE_KEY,maxMeta,emptyMeta,runSignature,runScore,settleRun} from "./meta.mjs";
import {DIFFICULTIES,DEFAULT_DIFFICULTY,difficultyDefinition,difficultySupported,difficultyEliteTimes} from "./difficulty.mjs";
import {SURVIVAL_ELITE_TIMES,AMBUSH} from "./survival.mjs";

const make=(difficulty,seed=130,mission="mission_survival",meta)=>create(seed,"weapon_m41a",mission,"marine",{difficulty,meta});

test("four difficulties have stable IDs; unsupported drills and daily challenges stay Colonial", () => {
  assert.deepEqual(DIFFICULTIES.map(d=>d.id),["recruit","colonial","veteran","nightmare"]);
  assert.equal(DEFAULT_DIFFICULTY,"colonial");
  for(const id of ["mission_extract","mission_salvage","mission_survival","mission_survival_f79","mission_queen_operation","mission_betty_route","mission_survival_endless"])assert.ok(difficultySupported(id));
  assert.ok(!difficultySupported("mission_egg_drill"));
  assert.equal(make("nightmare",1,"mission_egg_drill").difficulty,"colonial");
  const daily=create(130,"weapon_m41a","mission_survival","marine",{difficulty:"nightmare",meta:maxMeta(),rules:{directives:[],alert:0,daily:"2026-12-10"}});
  assert.equal(daily.difficulty,"colonial");
  assert.deepEqual(daily.meta,emptyMeta());
  for(const bad of ["unknown","__proto__","constructor",false,1]){
    assert.equal(difficultyDefinition(bad),undefined);
    assert.throws(()=>make(bad),/Difficulté/);
  }
});

test("difficulty changes the actual spawn interval without changing population limits", () => {
  const intervals=DIFFICULTIES.map(({id})=>{
    const s=make(id);s.tick=59;step(s,{});
    assert.ok(s.enemies.length<=enemyCap(s.missionId));
    assert.equal(enemyCap(s.missionId),260);
    return s.nextSpawn-s.tick;
  });
  assert.ok(intervals.every((n,i)=>i===0||n<intervals[i-1]),intervals.join(","));
});

test("the actual composition draw produces more special contacts as difficulty rises", () => {
  const totals=DIFFICULTIES.map(({id})=>{
    let count=0;
    for(let i=1;i<=100;i++) {
      const s=make(id,Math.imul(i,0x9e3779b9)>>>0,"mission_extract");
      s.tick=600*TICK;s.nextSpawn=s.tick+1;step(s,{});
      count+=s.enemies.filter(e=>e.type==="hugger"||e.type==="egg").length;
    }
    return count;
  });
  assert.ok(totals.every((n,i)=>i===0||n>totals[i-1]),totals.join(","));
});

test("Veteran and Nightmare add real elite milestones while Recruit keeps alternate milestones", () => {
  const counts=DIFFICULTIES.map(d=>difficultyEliteTimes({difficulty:d.id},SURVIVAL_ELITE_TIMES).length);
  assert.deepEqual(counts,[6,11,16,21]);
  for(const {id} of DIFFICULTIES) {
    const s=make(id);s.tick=240*TICK-1;s.nextSpawn=1e9;s.eliteMilestones=[180];
    step(s,{});
    assert.equal(s.eliteMilestones.includes(240),id==="veteran"||id==="nightmare");
    const back=restoreRun(serializeRun(s));
    assert.deepEqual(back.eliteMilestones,s.eliteMilestones);
  }
  const infiniteBase=[180,300,420,540,660,780,900,1020,1140,1260,1380,1440];
  for(const {id} of DIFFICULTIES) {
    const times=difficultyEliteTimes({difficulty:id},infiniteBase,1440);
    assert.ok(times.includes(1440));
    assert.equal(times.at(-1),1440);
  }
});

test("reinforced conduit ambushes keep the full existing warning and pending cap", () => {
  const alerts=[];
  for(const {id} of DIFFICULTIES) {
    const s=make(id,4055616968);s.tick=600*TICK;s.nextSpawn=s.tick+1;step(s,{});
    alerts.push(s.ventAlerts.length);
    assert.ok(s.ventAlerts.length<=AMBUSH.pending);
    for(const a of s.ventAlerts)assert.equal(a.at-s.tick,AMBUSH.warning);
  }
  assert.deepEqual(alerts,[0,0,1,1]);
});

test("intercalary elite milestones also work and restore in both Operations", () => {
  for(const [mission,at,first] of [["mission_queen_operation",360,240],["mission_betty_route",450,300]]) {
    for(const {id} of DIFFICULTIES) {
      const s=make(id,130,mission);
      s.tick=at*TICK-1;s.nextSpawn=1e9;s.eliteMilestones=[first];
      if(s.queen) {s.queen.phase="defense";s.queen.phaseAt=s.tick+720*TICK;s.terminal.activated=true;}
      step(s,{});
      assert.equal(s.eliteMilestones.includes(at),id==="veteran"||id==="nightmare",mission+" "+id);
      assert.deepEqual(restoreRun(serializeRun(s)).eliteMilestones,s.eliteMilestones);
    }
  }
});

test("Nightmare halves permanent effects, rounds extra tools down and saves fractional HP losses", () => {
  const s=make("nightmare",130,"mission_survival",maxMeta());
  assert.equal(s.p.maxHp,107.5);
  assert.equal(s.levelTools.refresh,1);
  assert.equal(s.levelTools.banish,2); // one base allowance + floor(3/2)
  assert.deepEqual(s.meta,maxMeta(),"raw rank-validated effects remain unchanged in the save");
  s.nextSpawn=1e9;
  s.acid.push({x:s.p.x,y:s.p.y,r:20,until:100});
  for(let i=0;i<20;i++)step(s,{});
  assert.equal(s.stats.acid,2.5,"half a point of armor still prevents half a point of damage");
  s.acid=[];s.p.hp=105;
  step(s,{medical:true});
  for(let i=0;i<60;i++)step(s,{});
  assert.equal(s.stats.healed,2.5);
  const back=restoreRun(serializeRun(s));
  assert.deepEqual(back.stats,s.stats);
  assert.deepEqual(back.levelTools,s.levelTools);
  s.p.invuln=0;s.p.hp=1;
  s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:5,damage:1000,kind:"kinetic"});
  step(s,{});
  assert.equal(s.p.hp,Math.ceil(s.p.maxHp*.075));
  assert.equal(s.meta.revive,0);
  assert.equal(restoreRun(serializeRun(s)).meta.revive,0);
});

test("legacy runs and v1/v2 profiles migrate to Colonial without losing purchases, unlocks or credits", () => {
  const raw=JSON.parse(serializeRun(make("colonial")));
  delete raw.run.difficulty;
  assert.equal(restoreRun(JSON.stringify(raw)).difficulty,"colonial");
  // Reconstruct the actual pre-v1.33 shape, not a v4 profile with a forged version.
  const previous=newProfile();previous.version=2;delete previous.progression;delete previous.choices.difficulty;previous.unlocks.push("crew:rain_carradine");
  previous.credits=previous.earned=1234;previous.unlocks.push("crew:bishop");previous.choices.alert=2;
  const migrated=migrateProfile(previous);
  assert.equal(migrated.choices.difficulty,"colonial");
  assert.equal(migrated.credits,1234);
  assert.ok(migrated.unlocks.includes("crew:bishop"));
  assert.equal(migrated.choices.alert,2);
  assert.ok(validProfile(migrated));
  assert.equal(loadProfile({getItem:key=>key===PROFILE_KEY?JSON.stringify(previous):null}).profile.choices.difficulty,"colonial");
  const v1={...previous,version:1};delete v1.dossiers;delete v1.daily;delete v1.choices;
  assert.ok(validProfile(migrateProfile(v1)));
});

test("save validation rejects unknown difficulties, non-Colonial drills/dailies and surplus Nightmare tools", () => {
  for(const difficulty of ["unknown","__proto__",null,17]) {
    const doc=JSON.parse(serializeRun(make("colonial")));doc.run.difficulty=difficulty;
    assert.throws(()=>restoreRun(JSON.stringify(doc)),/difficulté/);
  }
  const drill=JSON.parse(serializeRun(make("colonial",1,"mission_egg_drill")));drill.run.difficulty="nightmare";
  assert.throws(()=>restoreRun(JSON.stringify(drill)),/difficulté/);
  const daily=JSON.parse(serializeRun(create(130,"weapon_m41a","mission_survival","marine",{rules:{directives:[],alert:0,daily:"2026-12-10"}})));
  daily.run.difficulty="veteran";assert.throws(()=>restoreRun(JSON.stringify(daily)),/règles/);
  const nightmare=JSON.parse(serializeRun(make("nightmare",130,"mission_survival",maxMeta())));
  nightmare.run.levelTools.refresh=2;assert.throws(()=>restoreRun(JSON.stringify(nightmare)),/cartes écartées/);
});

test("score and settlement identities distinguish difficulty, alert and directive combinations", () => {
  const runs=DIFFICULTIES.map(d=>{const s=make(d.id);s.tick=600*TICK;s.state="dead";return s;});
  assert.equal(new Set(runs.map(runSignature)).size,4);
  const scores=runs.map(runScore);
  assert.ok(scores.every((n,i)=>i===0||n>scores[i-1]));
  const s=runs[1],base=runSignature(s);
  s.rules.alert=1;assert.notEqual(runSignature(s),base);
  s.rules.alert=0;s.rules.directives=["silence"];assert.notEqual(runSignature(s),base);
  const profile=newProfile();
  profile.lastRun=[s.missionId,s.seed,s.crewId,s.weaponId,s.tick,s.kills,s.state,s.rules.daily].join(":");
  assert.equal(settleRun(profile,s),null,"an already settled legacy Colonial run does not pay twice");
});
