import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,canExtract,center,COLS,ROWS,TICK,ENEMY_CAP,enemyCap,equipWeapon} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {ENDLESS_MISSION,ENDLESS,ENDLESS_ELITE_TIMES,endlessUnlocked} from "./endless.mjs";
import {DIFFICULTIES,difficultyEliteTimes} from "./difficulty.mjs";
import {newProfile,migrateProfile,validProfile,earnedUnlocks,runCredits,runDossiers,settleRun} from "./meta.mjs";
const run=(difficulty="colonial")=>{const s=create(2026,"weapon_m41a",ENDLESS_MISSION,"marine",{difficulty});s.nextSpawn=10**9;s.p.reload=10**9;return s;};
const at=(s,seconds,input={})=>{s.tick=Math.round(seconds*TICK)-1;step(s,input);return s;};
const save=s=>restoreRun(serializeRun(s));
function shoot(s,e){e.hp=1;s.bullets.push({x:e.x,y:e.y,vx:0,vy:0,damage:10000,life:2});step(s);}

test("Infini actually spawns at 3/24/33/54 min, resets local history at 30/90 and survives restoration",()=>{
 const s=run();at(s,180);assert.equal(s.enemies.length,1);assert.equal(s.enemies[0].finalElite,false);assert.equal(s.enemies[0].hp,160);
 at(s,1440);const first=s.enemies.find(e=>e.finalElite);assert.ok(first);assert.equal(first.hp,900);assert.equal(s.bossSpawned,true);
 assert.deepEqual(s.eliteMilestones,[180,1440]);assert.deepEqual(save(s).eliteMilestones,s.eliteMilestones);
 at(s,1800);assert.deepEqual(s.eliteMilestones,[]);assert.equal(s.bossSpawned,true);assert.equal(s.state,"run");
 const before=s.enemies.length;at(s,1980);assert.equal(s.enemies.length,before+2);assert.ok(s.enemies.slice(-2).every(e=>e.hp===176&&!e.finalElite));
 const restored=save(s);assert.equal(restored.tick,s.tick);assert.equal(restored.difficulty,"colonial");
 at(restored,3240);assert.equal(restored.enemies.at(-1).hp,990);assert.equal(restored.enemies.at(-1).finalElite,false);
 assert.equal(restored.enemies.filter(e=>e.finalElite).length,1,"only the original leader can award first-leader victory");
 at(restored,5400);assert.deepEqual(restored.eliteMilestones,[]);assert.equal(restored.bossSpawned,true);assert.equal(restored.state,"run");assert.equal(save(restored).state,"run");
});

test("the first leader at a full horde cap still spawns without counting a removed contact as a kill",()=>{
 const s=run();
 for(let y=2;y<ROWS-2&&s.enemies.length<260;y++)for(let x=2;x<COLS-2&&s.enemies.length<260;x++){
  const p=center(x,y);if(Math.hypot(p.x-s.p.x,p.y-s.p.y)<200)continue;addEnemy(s,"hugger",p.x,p.y);
 }
 assert.equal(enemyCap(ENDLESS_MISSION),260);assert.equal(s.enemies.length,260);
 at(s,1440);assert.equal(s.enemies.length,260);assert.equal(s.kills,0);assert.ok(s.enemies.some(e=>e.finalElite&&e.hp===900));
 assert.equal(save(s).enemies.length,260);
});

test("earned withdrawal requires the first leader, relay, 25 min, pad and deliberate interaction; later cycles cannot close it",()=>{
 const s=run();s.terminal.activated=true;at(s,1440);const leader=s.enemies.find(e=>e.finalElite);assert.ok(leader);
 s.enemies=[leader];Object.assign(s.p,s.exit);at(s,1500,{interact:true});assert.equal(s.state,"run");assert.equal(canExtract(s),false);
 shoot(s,leader);assert.equal(s.bossDefeated,true);assert.equal(s.bossSpawned,true);
 s.terminal.activated=false;assert.equal(canExtract(s),false);s.terminal.activated=true;
 at(s,1800);assert.equal(s.bossDefeated,true);assert.equal(canExtract(s),true);
 at(s,3240);assert.equal(s.bossDefeated,true);assert.ok(s.enemies.some(e=>e.type==="elite"&&e.finalElite===false));assert.equal(canExtract(s),true);
 s.enemies=[];s.acid=[];Object.assign(s.p,{x:s.exit.x-60,y:s.exit.y});step(s,{interact:true});assert.equal(s.state,"run","interact outside the pad does not withdraw");
 Object.assign(s.p,s.exit);step(s);assert.equal(s.state,"run","there is no automatic victory");
 step(s,{interact:true});assert.equal(s.state,"run");assert.equal(s.extractionHold,0);s.extractionHold=1799;step(s);assert.equal(s.state,"won");assert.equal(save(s).state,"won");
});

test("every difficulty's complete local schedule and late leader have saveable bounded milestones",()=>{
 for(const {id} of DIFFICULTIES){
  const s=run(id),times=difficultyEliteTimes(s,ENDLESS_ELITE_TIMES,ENDLESS.leaderAt);
  assert.ok(times.length<=24);assert.equal(times.at(-1),1440);
  for(const time of times){s.enemies=[];at(s,time);assert.ok(s.enemies.length>0,id+" at "+time);}
  assert.deepEqual(s.eliteMilestones,times);assert.deepEqual(save(s).eliteMilestones,times);
  at(s,1800*6);assert.deepEqual(s.eliteMilestones,[]);
  s.enemies=[];at(s,1800*6+1440);assert.equal(s.enemies[0].hp,1350);assert.equal(s.enemies[0].finalElite,false);assert.equal(save(s).enemies[0].hp,1350);
 }
});

test("real Infini kills compact samples without losing XP and replace only the oldest capped chest",()=>{
 const s=run(),x=s.p.x+128,y=s.p.y;
 s.drops=Array.from({length:ENDLESS.dropCap},()=>({x,y,xp:1}));
 s.chests=Array.from({length:ENDLESS.chestCap},(_,i)=>({x:s.p.x+200+i/1000,y}));
 const oldSecond=s.chests[1].x,e=addEnemy(s,"elite",x,y);assert.ok(e);e.finalElite=false;
 shoot(s,e);
 assert.equal(s.kills,1);assert.ok(s.drops.length<ENDLESS.dropCap);assert.equal(s.drops.reduce((sum,o)=>sum+o.xp,0),12010);
 assert.ok(s.drops.every(o=>o.x===x&&o.y===y));assert.equal(s.chests.length,100);assert.equal(s.chests[0].x,oldSecond);assert.equal(s.chests.at(-1).x,x);
 const restored=save(s);assert.equal(restored.drops.reduce((sum,o)=>sum+o.xp,0),12010);assert.equal(restored.chests.length,100);
});

test("Infini settlement awards score only and cannot leak direct, chained, weapon or Dossier progression",()=>{
 const profile=newProfile();profile.unlocks.push("crew:dwayne_hicks","weapon:weapon_m240");assert.ok(validProfile(profile));
 const s=run("nightmare");equipWeapon(s,"weapon_m56");s.supportWeapons[0].rank=8;s.state="won";s.tick=7200*TICK;s.kills=2000;s.bossSpawned=s.bossDefeated=s.terminal.activated=true;
 s.p.level=50;Object.assign(s.stats,{tier:6000,elites:30,eggs:60,explosive:250,healed:400,crates:8,kinds:["warrior"]});
 s.evolved=true;
 const prior={credits:profile.credits,earned:profile.earned,unlocks:[...profile.unlocks],dossiers:[...profile.dossiers]};
 assert.deepEqual(earnedUnlocks(s),[]);assert.deepEqual(runDossiers(s),[]);assert.equal(runCredits(s),0);
 const result=settleRun(profile,s);assert.equal(result.credits,0);assert.ok(result.score>0);assert.deepEqual(result.unlocked,[]);assert.deepEqual(result.dossiers,[]);
 for(const key of Object.keys(prior))assert.deepEqual(profile[key],prior[key],key);
 assert.equal(profile.runs,1);assert.ok(profile.bestScore>0);assert.equal(settleRun(profile,s),null);assert.equal(profile.runs,1);assert.ok(validProfile(profile));
});

test("only a Hadley 30-minute victory unlocks Infini, including conservative legacy profile migration",()=>{
 for(const {id} of DIFFICULTIES){
  const s=create(5,"weapon_m41a","mission_survival","marine",{difficulty:id});s.state="won";s.tick=1500*TICK;
  assert.ok(earnedUnlocks(s).includes("mode:endless"));
 }
 const legacy=lastRun=>{const p=newProfile();p.version=2;delete p.progression;delete p.choices.difficulty;p.unlocks.push("crew:rain_carradine");p.lastRun=lastRun;return p;};
 const win="mission_survival:5:marine:weapon_m41a:90000:2000:won:",original=legacy(win),before=JSON.stringify(original),migrated=migrateProfile(original);
 assert.ok(endlessUnlocked(migrated));assert.ok(validProfile(migrated));assert.equal(JSON.stringify(original),before);assert.equal(migrateProfile(migrated).unlocks.filter(x=>x==="mode:endless").length,1);
 for(const sig of [null,win.replace("mission_survival:","mission_extract:"),win.replace(":won:",":dead:"),win+"extra","v2:"+win+":colonial:0:"]){
  const p=legacy(sig);p.unlocks.push("crew:dwayne_hicks");assert.equal(endlessUnlocked(migrateProfile(p)),false,String(sig));
 }
});
