import test from "node:test";
import assert from "node:assert/strict";
import {ENDLESS_MISSION,ENDLESS,ENDLESS_ELITE_TIMES,isEndless,endlessUnlocked,endlessCycle,endlessClock,endlessPressure,endlessHpFactor,endlessDue,advanceEndlessCycle,boundEndlessLoot} from "./endless.mjs";
import {SURVIVAL,SURVIVAL_ENDLESS,SURVIVAL_MISSION,SURVIVAL_APC_MISSION,isSurvival,RUN_MISSIONS,singleContinuity,survivalTimeline,survivalEliteTimes,breathPhase,survivalSpawnInterval,survivalPackSize} from "./survival.mjs";
import {DIFFICULTIES,difficultyEliteTimes} from "./difficulty.mjs";

test("Infini is a full F86 build-loop variant with finite serializable director data",()=>{
 assert.equal(ENDLESS_MISSION,"mission_survival_endless");assert.ok(isEndless(ENDLESS_MISSION));assert.ok(isSurvival(ENDLESS_MISSION));
 assert.ok(RUN_MISSIONS.has(ENDLESS_MISSION));assert.ok(singleContinuity(ENDLESS_MISSION));assert.equal(survivalTimeline(ENDLESS_MISSION),SURVIVAL_ENDLESS);
 assert.equal(SURVIVAL_ENDLESS.duration,1800);assert.equal(SURVIVAL_ENDLESS.bossAt,1440);assert.equal(SURVIVAL_ENDLESS.extractAt,1500);
 assert.deepEqual(JSON.parse(JSON.stringify(SURVIVAL_ENDLESS)),SURVIVAL_ENDLESS);
 assert.equal(survivalTimeline(SURVIVAL_MISSION),SURVIVAL);assert.equal(survivalTimeline(SURVIVAL_APC_MISSION).duration,2400);
 assert.equal(survivalEliteTimes(ENDLESS_MISSION),ENDLESS_ELITE_TIMES);
 assert.equal(endlessUnlocked({unlocks:["crew:dwayne_hicks"]}),false);
 assert.equal(endlessUnlocked({unlocks:["mode:endless"]}),true);assert.equal(endlessUnlocked(null),false);
});

test("the clock and breathing repeat, while spawn and elite pressure stay bounded",()=>{
 assert.equal(endlessCycle(1799.99),0);assert.equal(endlessCycle(1800),1);assert.equal(endlessClock(1800),0);
 assert.equal(endlessClock(7199.5),1799.5);assert.equal(endlessCycle(7200),4);
 assert.equal(endlessPressure(0),1);assert.equal(endlessPressure(1800),1.12);
 assert.equal(endlessPressure(1800*500),1.6);assert.equal(endlessHpFactor(1800*500),1.5);
 for(const cycle of [0,1,2,20,1000])for(const second of [0,130,165,400,1379,1440,1799]){
  const seconds=cycle*1800+second;
  assert.equal(breathPhase(seconds,SURVIVAL_ENDLESS),breathPhase(second,SURVIVAL));
  assert.ok(Number.isFinite(survivalSpawnInterval(seconds,SURVIVAL_ENDLESS))&&survivalSpawnInterval(seconds,SURVIVAL_ENDLESS)>=8);
  assert.ok(survivalPackSize(seconds,SURVIVAL_ENDLESS)>=1&&survivalPackSize(seconds,SURVIVAL_ENDLESS)<=7);
 }
 assert.equal(breathPhase(1800+165,SURVIVAL_ENDLESS),"accalmie");
 assert.ok(survivalSpawnInterval(1800+165,SURVIVAL_ENDLESS)>8,"the next cycle does not remain in purge");
 for(const bad of [-1,NaN,Infinity])assert.throws(()=>endlessClock(bad),RangeError);
});

test("local elites recur each cycle and the leader cannot be removed by a difficulty schedule",()=>{
 assert.equal(endlessDue(179,[]),null);
 assert.deepEqual(endlessDue(180,[]),{at:180,cycle:0,leader:false,count:1,hp:160});
 assert.deepEqual(endlessDue(1440,[]),{at:1440,cycle:0,leader:true,count:1,hp:900},"leader has priority over missed elites");
 assert.equal(endlessDue(1799,[1440]),null);
 assert.deepEqual(endlessDue(3240,[]),{at:1440,cycle:1,leader:true,count:1,hp:990});
 assert.equal(endlessDue(180,[],[300]),null);
 assert.equal(endlessDue(1440,[],[]).leader,true,"even an empty recruitment schedule retains the leader");
 assert.equal(endlessDue(60,[],[180,90,30,30,NaN,-1]).at,30);
 for(const second of [3600+180,1800*1000+1380]){const e=endlessDue(second,[]);assert.ok(e.count<=3&&e.hp<=840);}
 assert.equal(endlessDue(1800*1000+1440,[]).hp,1350);
});

test("cycle boundaries reset only bounded local milestones and preserve the earned retreat",()=>{
 const s={missionId:ENDLESS_MISSION,tick:108000-1,eliteMilestones:[...ENDLESS_ELITE_TIMES],bossSpawned:true,bossDefeated:true};
 assert.equal(advanceEndlessCycle(s),false);s.tick++;assert.equal(advanceEndlessCycle(s),true);
 assert.deepEqual(s.eliteMilestones,[]);assert.equal(s.bossSpawned,true);assert.equal(s.bossDefeated,true);
 const restored=JSON.parse(JSON.stringify(s));restored.tick++;assert.equal(advanceEndlessCycle(restored),false);
 const other={...s,missionId:SURVIVAL_MISSION,eliteMilestones:[180]};assert.equal(advanceEndlessCycle(other),false);assert.deepEqual(other.eliteMilestones,[180]);
 // Twelve hours of local scheduling cannot grow the save's milestone array per cycle.
 for(let cycle=0;cycle<24;cycle++){
  s.tick=cycle*1800*60;advanceEndlessCycle(s);
  for(const at of ENDLESS_ELITE_TIMES){const e=endlessDue(cycle*1800+at,s.eliteMilestones);assert.ok(e);s.eliteMilestones.push(e.at);}
  assert.equal(s.eliteMilestones.length,12);
 }
});

test("all four difficulty schedules remain local and retain the mandatory leader every cycle",()=>{
 for(const {id} of DIFFICULTIES){
  const schedule=difficultyEliteTimes({difficulty:id},ENDLESS_ELITE_TIMES,ENDLESS.leaderAt);
  assert.ok(schedule.length<=24);assert.ok(schedule.includes(1440),id);
  for(const cycle of [0,1,3]){
   const seen=[];
   for(const at of schedule){
    const e=endlessDue(cycle*1800+at,seen,schedule);assert.equal(e.at,at,id);seen.push(e.at);
    assert.ok(e.count<=3&&e.hp<=1350);
   }
   assert.equal(seen.at(-1),1440);
   assert.equal(endlessDue(cycle*1800+1799,seen,schedule),null);
  }
 }
});

test("threshold compaction preserves all XP at original points and expires chests only before replacement",()=>{
 const drops=Array.from({length:ENDLESS.dropCap},(_,i)=>({x:(i%64)*32+3.25,y:(Math.floor(i/64)%44)*32+4.75,xp:1+i%4}));
 const s={missionId:ENDLESS_MISSION,drops,chests:Array.from({length:100},(_,i)=>({x:i,y:0}))};
 const total=drops.reduce((sum,o)=>sum+o.xp,0),positions=new Set(drops.map(o=>o.x+","+o.y));
 assert.ok(boundEndlessLoot(s));assert.ok(s.drops.length<12000);assert.equal(s.drops.reduce((sum,o)=>sum+o.xp,0),total);
 assert.ok(s.drops.every(o=>positions.has(o.x+","+o.y)));assert.equal(s.drops[0].x,3.25);assert.equal(s.drops[0].y,4.75);
 assert.equal(s.chests.length,100,"ordinary kills do not expire an unreplaced chest");
 assert.ok(boundEndlessLoot(s,true));assert.equal(s.chests.length,99);assert.equal(s.chests[0].x,1);
 s.chests.push({x:100,y:0});assert.equal(s.chests.length,100);
 assert.equal(boundEndlessLoot(s),false,"no map allocated below the threshold");
 const other={missionId:SURVIVAL_MISSION,drops,chests:Array.from({length:100},(_,i)=>({x:i,y:0}))};
 assert.equal(boundEndlessLoot(other,true),false);assert.equal(other.drops,drops);assert.equal(other.chests.length,100);
});
