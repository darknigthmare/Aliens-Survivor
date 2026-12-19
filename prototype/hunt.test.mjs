import test from "node:test";
import assert from "node:assert/strict";
import {create,step,enemyCap,canExtract,equipWeapon} from "./core.mjs";
import {weaponAllowedIn} from "./survival.mjs";
import {NEST,queenDefenseTicks,queenEscapeTicks,isQueenSite} from "./queen-site.mjs";
import {HUNT,HUNT_MISSION,HUNT_UNLOCK,HUNT_SUCCESS,huntUnlocked} from "./hunt.mjs";
import {newProfile,earnedUnlocks,settleRun,validProfile,runCredits} from "./meta.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const make=()=>create(131,"weapon_m41a",HUNT_MISSION);
function escape(){
  const s=make();s.nextSpawn=10**9;s.enemies=[];Object.assign(s.p,NEST.call);step(s,{interact:true});
  s.tick=s.queen.phaseAt-1;step(s);assert.equal(s.queen.phase,"rupture");
  s.tick=s.queen.phaseAt-1;step(s);return s;
}
test("Chasse reuses the physical Queen site, has a lethal F86 build and finite duration",()=>{
  const s=make();assert.ok(isQueenSite(s.missionId));assert.equal(enemyCap(s.missionId),140);
  assert.ok(s.fieldCase&&s.levelTools&&s.stats);assert.equal(s.difficulty,"colonial");
  assert.equal(weaponAllowedIn(s.missionId,"weapon_f44aa"),false);
  assert.equal(queenDefenseTicks(s),8*60*60);assert.equal(queenEscapeTicks(s),5*60*60);
  assert.equal(HUNT.durationTicks,15*60*60);assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("calling the lift starts eight minutes of defense then a real mobile Queen and five-minute window",()=>{
  const s=escape();assert.equal(s.queen.phase,"escape");assert.ok(s.bossSpawned);
  assert.equal(s.enemies.filter(e=>e.type==="queen").length,1);
  assert.equal(s.queen.deadline-s.tick,HUNT.escapeTicks);
  const restored=restoreRun(serializeRun(s));assert.equal(restored.queen.deadline,s.queen.deadline);
});
test("a live Queen blocks withdrawal even after the safety is reset; killing her leaves an eligible route",()=>{
  const s=escape();s.queen.freed=true;assert.equal(canExtract(s),false);
  const queen=s.enemies.find(e=>e.type==="queen");s.bullets.push({x:queen.x,y:queen.y,vx:0,vy:0,life:2,damage:100000,kind:"bullet",pierce:0,hitIds:[]});step(s);
  assert.ok(s.bossDefeated);assert.equal(canExtract(s),true);
});
test("Chasse cannot be farmed indefinitely before calling the lift",()=>{
  const s=make();s.nextSpawn=10**9;s.tick=HUNT.durationTicks-1;step(s);
  assert.equal(s.state,"dead");assert.equal(restoreRun(serializeRun(s)).state,"dead");
});
test("Chasse unlock requires a Queen kill and victory grants the defined local reward",()=>{
  const p=newProfile();assert.equal(huntUnlocked(p),false);
  const q=create(131,"weapon_m41a","mission_queen_lv426");q.state="won";
  assert.ok(!earnedUnlocks(q).includes(HUNT_UNLOCK));q.bossDefeated=true;
  for(const id of earnedUnlocks(q))if(!p.unlocks.includes(id))p.unlocks.push(id);
  assert.ok(huntUnlocked(p));assert.ok(validProfile(p));
  const legacy=newProfile();legacy.unlocks.push("crew:ellen_ripley");assert.ok(huntUnlocked(legacy));
  const s=escape();s.bossDefeated=true;s.state="won";s.queen.freed=true;s.enemies=[];s.queen.action="down";
  assert.ok(runCredits(s)>=HUNT.victoryCredits);const result=settleRun(p,s);
  assert.ok(result.unlocked.includes(HUNT_SUCCESS));assert.ok(result.credits>=150);assert.ok(validProfile(p));
  assert.equal(settleRun(p,s),null);
});


test("Chasse timeout expires fire and orbital flares before saving, preserving still-active sources",async()=>{
  const {layFireWall,launchFlareOrbit}=await import("./weapon-evolutions.mjs");
  const s=make();s.nextSpawn=1e9;
  for(const id of ["weapon_m240","weapon_flare"]){assert.ok(equipWeapon(s,id));s.supportWeapons.find(w=>w.weaponId===id).evolved=true;}
  s.tick=HUNT.durationTicks-180;
  layFireWall(s,10,0,0,()=>true);assert.ok(launchFlareOrbit(s,5,0,()=>true));
  const activeFire=s.zones.find(z=>z.kind==="fire"),activeOrbit=s.zones.find(z=>z.kind==="flare_orbit");
  activeFire.until=activeOrbit.until=HUNT.durationTicks+30;
  s.tick=HUNT.durationTicks-1;
  const before=serializeRun(s);assert.equal(serializeRun(restoreRun(before)),before);assert.equal(s.zones.length,6);
  step(s);assert.equal(s.state,"dead");assert.equal(s.tick,HUNT.durationTicks);
  assert.deepEqual(s.zones.map(z=>z.kind).sort(),["fire","flare_orbit"]);
  assert.ok(s.zones.every(z=>z.until===HUNT.durationTicks+30));
  const after=serializeRun(s);assert.equal(serializeRun(restoreRun(after)),after);
});

test("the exact lift deadline also expires sources before its early death return and preserves the terminal save",async()=>{
  const {layFireWall,launchFlareOrbit}=await import("./weapon-evolutions.mjs");
  for(const mission of [HUNT_MISSION,"mission_queen_lv426","mission_queen_operation"]){
    const s=create(131,"weapon_m41a",mission);s.nextSpawn=1e9;s.enemies=[];
    Object.assign(s.p,NEST.call);step(s,{interact:true});
    s.tick=s.queen.phaseAt-1;step(s);s.tick=s.queen.phaseAt-1;step(s);
    const deadline=s.queen.deadline;assert(deadline>0&&(mission!==HUNT_MISSION||deadline<HUNT.durationTicks));
    for(const id of ["weapon_m240","weapon_flare"]){assert(equipWeapon(s,id));s.supportWeapons.find(w=>w.weaponId===id).evolved=true;}
    s.p.reload=1000;s.tick=deadline-180;
    layFireWall(s,10,0,0,()=>true);assert(launchFlareOrbit(s,5,0,()=>true));
    const activeFire=s.zones.find(z=>z.kind==="fire"),activeOrbit=s.zones.find(z=>z.kind==="flare_orbit");
    activeFire.until=activeOrbit.until=deadline+30;
    s.effects.push({x:s.p.x,y:s.p.y,angle:0,range:20,half:1,until:deadline},
      {x:s.p.x,y:s.p.y,angle:0,range:20,half:1,until:deadline+30});
    s.acid.push({x:s.p.x,y:s.p.y,r:16,until:deadline},{x:s.p.x,y:s.p.y,r:16,until:deadline+30});
    s.tick=deadline-1;
    const before=serializeRun(s);assert.equal(serializeRun(restoreRun(before)),before,mission+" before deadline");
    step(s);assert.equal(s.state,"dead");assert.equal(s.tick,deadline);
    assert.deepEqual(s.zones.map(z=>z.kind).sort(),["fire","flare_orbit"]);
    assert(s.zones.every(z=>z.until===deadline+30));assert.deepEqual(s.effects.map(e=>e.until),[deadline+30]);assert.deepEqual(s.acid.map(a=>a.until),[deadline+30]);
    const after=serializeRun(s);assert.equal(serializeRun(restoreRun(after)),after,mission+" terminal save");
    step(s);assert.equal(serializeRun(s),after,"a terminal save remains frozen");
  }
});
