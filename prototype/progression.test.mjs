import test from "node:test";
import assert from "node:assert/strict";
import {create,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {starterWeapon} from "./survival.mjs";
import {newProfile,migrateProfile,validProfile,settleRun,loadProfile,saveProfile,PROFILE_KEY,PROFILE_BACKUP_KEY,crewLocked,weaponLocked} from "./meta.mjs";
import {ACCESS_VERSION,LEGACY_ACCESS_VERSION,CHAPTERS,OPERATION_UNLOCK_TICKS,newProgression,validProgression,chapterForMission,chapterUnlocked,missionAccess,profileAccessReason,worldAccess,recordProgress,hasLegacyAccess,isLegacyAccess} from "./progression.mjs";

const legacyProfile=(version=3)=>{
  const p=newProfile();delete p.progression;p.version=version;p.unlocks.push("crew:rain_carradine");
  if(version<3)delete p.choices.difficulty;
  if(version===1){delete p.choices;delete p.dossiers;delete p.daily;}
  return p;
};
const won=(missionId="mission_survival",difficulty="colonial")=>{
  // Progression consumes the terminal facts produced by the simulation, not a profile.
  const s=create(133,starterWeapon(missionId),missionId,undefined,{difficulty});
  s.tick=(missionId==="mission_survival_apc"?2100:1500)*60;s.state="won";
  return s;
};
const proof=(profile,id,difficulty="colonial")=>recordProgress(profile,won(id,difficulty));
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),data};};

test("a new v4 profile starts at Hadley, with short scenarios and exercises open",()=>{
  const p=newProfile();assert.equal(p.version,4);assert.ok(validProfile(p));
  assert.deepEqual(p.progression,newProgression());
  for(const id of ["mission_survival","mission_survival_apc","mission_extract","mission_queen_lv426","mission_seegson_lockdown","mission_warrior_drill"])
    assert.equal(missionAccess(p,id).allowed,true,id);
  for(const id of [...CHAPTERS.slice(1).map(c=>c.missionId),"mission_salvage","mission_queen_operation","mission_betty_route","mission_survival_endless","mission_hunt_lv426"])
    assert.equal(missionAccess(p,id).allowed,false,id);
  assert.equal(worldAccess(p,"hadley-horde").allowed,false);
  for(const id of ["hadley","nostromo","renaissance"])assert.equal(worldAccess(p,id).allowed,true,id);
});

test("the Operations milestone is global, exact at 15 minutes and idempotent",()=>{
  const p=newProfile(),s=create(133,"weapon_m41a","mission_survival");
  s.tick=OPERATION_UNLOCK_TICKS-1;assert.equal(recordProgress(p,s).changed,false);
  assert.equal(missionAccess(p,"mission_queen_operation").allowed,false);
  s.tick++;assert.deepEqual(recordProgress(p,s),{changed:true,unlocked:[]});
  assert.equal(missionAccess(p,"mission_queen_operation").allowed,true);
  assert.deepEqual(p.progression.survived15,["F86"]);assert.equal(recordProgress(p,s).changed,false);
  assert.deepEqual(p.progression.wins,[]);assert.ok(validProfile(p));
});

test("the global Operations milestone does not bypass the Betty chapter prerequisite",()=>{
  const p=newProfile(),s=create(133,"weapon_m41a","mission_survival");s.tick=OPERATION_UNLOCK_TICKS;recordProgress(p,s);
  assert.equal(chapterForMission("mission_betty_route"),"F97");assert.equal(chapterForMission("mission_queen_operation"),"F86");
  assert.equal(missionAccess(p,"mission_queen_operation").allowed,true);
  assert.equal(missionAccess(p,"mission_betty_route").allowed,false);assert.match(profileAccessReason(p,"mission_betty_route"),/Fiorina/);
  for(const id of ["mission_survival","mission_survival_f79","mission_survival_f92"])proof(p,id);
  assert.equal(missionAccess(p,"mission_betty_route").allowed,true);
  const before=JSON.stringify(p.progression),operation=create(133,"weapon_m41a","mission_betty_route");operation.tick=1500*60;operation.state="won";
  assert.equal(recordProgress(p,operation).changed,false);assert.equal(JSON.stringify(p.progression),before,"operation is access mapping, never a Survival proof");
});

test("legacy chapter permission preserves Betty access without an Auriga victory",()=>{
  const p=migrateProfile(legacyProfile());
  assert.ok(hasLegacyAccess(p,"chapter:F97"));assert.ok(hasLegacyAccess(p,"mode:operations"));
  assert.equal(missionAccess(p,"mission_betty_route").allowed,true);assert.deepEqual(p.progression.wins,[]);assert.deepEqual(p.progression.colonialWins,[]);
});

test("only finite Survival proves chapters: no Archives, Endless, short extraction or exercises",()=>{
  const p=newProfile();
  for(const id of ["mission_survival_endless","mission_salvage","mission_extract","mission_warrior_drill","mission_queen_operation"]){
    const s=create(133,"weapon_m41a",id);s.tick=36000*60;s.state="won";
    assert.equal(recordProgress(p,s).changed,false,id);
  }
  assert.deepEqual(p.progression,newProgression());
  assert.equal(chapterForMission("mission_survival_apc"),"F86");
  assert.equal(chapterForMission("mission_survival_endless"),null);
});

test("Recruit wins open the Hadley expedition but require Colonial+ for the next chapter",()=>{
  for(const difficulty of ["recruit","colonial","veteran","nightmare"]){
    const p=newProfile();proof(p,"mission_survival",difficulty);
    assert.equal(worldAccess(p,"hadley-horde").allowed,true,difficulty);
    assert.equal(missionAccess(p,"mission_survival_f79").allowed,difficulty!=="recruit",difficulty);
    assert.deepEqual(p.progression.wins,["F86"]);
    assert.deepEqual(p.progression.colonialWins,difficulty==="recruit"?[]:["F86"]);
  }
});

test("Archives requires two different finite chapters, not Hadley plus APC",()=>{
  const p=newProfile();proof(p,"mission_survival");proof(p,"mission_survival_apc","recruit");
  assert.deepEqual(p.progression.wins,["F86"]);assert.equal(missionAccess(p,"mission_salvage").allowed,false);
  proof(p,"mission_survival_f79","recruit");
  assert.equal(missionAccess(p,"mission_salvage").allowed,true);
  assert.equal(chapterUnlocked(p,"F92"),false,"Recruit can prove a second chapter without opening its successor");
});

test("the documented original chapter order advances one step and grants Rain at Romulus",()=>{
  const p=newProfile();assert.equal(crewLocked(p,"mission_salvage","rain_carradine"),true);
  assert.ok(profileAccessReason(p,"mission_extract",{crewId:"rain_carradine",weaponId:"weapon_f44aa"}));
  assert.equal(weaponLocked(p,"mission_salvage","weapon_f44aa"),false,"Rain is gated, not the F44 weapon");
  for(let i=0;i<CHAPTERS.length;i++){
    const chapter=CHAPTERS[i];assert.equal(missionAccess(p,chapter.missionId).allowed,true,chapter.id);
    if(i+1<CHAPTERS.length)assert.equal(missionAccess(p,CHAPTERS[i+1].missionId).allowed,false,CHAPTERS[i+1].id);
    const result=proof(p,chapter.missionId);
    if(chapter.id==="C17")assert.deepEqual(result.unlocked,["crew:rain_carradine"]);
  }
  assert.equal(crewLocked(p,"mission_salvage","rain_carradine"),false);
  assert.equal(profileAccessReason(p,"mission_salvage",{crewId:"rain_carradine",weaponId:"weapon_f44aa"}),"");
  assert.equal(p.unlocks.filter(id=>id==="crew:rain_carradine").length,1);assert.ok(validProfile(p));
});

test("incomplete victories do not prove a finished chapter; active and dead runs retain the 15 minute milestone",()=>{
  const p=newProfile(),s=won();s.tick=15*60*60;recordProgress(p,s);
  assert.deepEqual(p.progression.wins,[]);
  s.state="dead";assert.equal(recordProgress(p,s).changed,false);
  const apc=won("mission_survival_apc");apc.tick=2100*60-1;recordProgress(p,apc);
  assert.deepEqual(p.progression.wins,[]);apc.tick++;recordProgress(p,apc);assert.deepEqual(p.progression.wins,["F86"]);
});

test("Daily Colonial Survival proves actual milestones, while settlement stays credit-free",()=>{
  const p=newProfile(),s=won();s.rules.daily="2026-12-10";
  const result=settleRun(p,s);assert.equal(result.credits,0);
  assert.deepEqual(p.progression.colonialWins,["F86"]);assert.equal(missionAccess(p,"mission_survival_f79").allowed,true);
  assert.equal(settleRun(p,s),null);assert.ok(validProfile(p));
});

test("settlement records progress and reports Rain exactly once without changing credit accounting",()=>{
  const p=newProfile(),s=won("mission_survival_c17");
  const result=settleRun(p,s);assert.ok(result.unlocked.includes("crew:rain_carradine"));
  assert.equal(p.credits,p.earned);assert.ok(p.credits>0);assert.equal(settleRun(p,s),null);
  assert.ok(validProfile(p));
});

test("all valid legacy profile versions preserve old access without inventing victories",()=>{
  for(const version of [1,2,3]){
    const old=legacyProfile(version);old.credits=old.earned=1234;old.unlocks.push("crew:bishop");
    const before=JSON.stringify(old),p=migrateProfile(old);
    assert.equal(JSON.stringify(old),before,"migration never mutates its input");assert.ok(validProfile(p),"v"+version);
    assert.equal(p.version,4);assert.equal(p.credits,1234);assert.ok(p.unlocks.includes("crew:bishop"));
    assert.deepEqual(p.progression.wins,[]);assert.deepEqual(p.progression.colonialWins,[]);assert.deepEqual(p.progression.survived15,[]);
    for(const id of [...CHAPTERS.map(c=>c.missionId),"mission_salvage","mission_queen_operation","mission_betty_route"])assert.equal(missionAccess(p,id).allowed,true,id);
    assert.equal(worldAccess(p,"hadley-horde").allowed,true);assert.equal(crewLocked(p,"mission_salvage","rain_carradine"),false);
    assert.deepEqual(migrateProfile(p),p);assert.ok(!p.unlocks.includes("mode:endless"));assert.ok(!p.unlocks.includes("mode:hunt"));
  }
});

test("v3 purchases, choices, achievements and Dossiers survive migration exactly",()=>{
  const old=legacyProfile();old.ranks.physique=1;old.earned=200;old.choices={directives:[],alert:4,difficulty:"nightmare"};
  old.dossiers=["place:hadley:assembly"];old.lastRun="some old signature";old.runs=8;old.bestScore=901;
  const p=migrateProfile(old);
  for(const key of ["credits","earned","ranks","unlocks","choices","dossiers","lastRun","runs","bestScore"])assert.deepEqual(p[key],old[key],key);
  assert.ok(validProfile(p));
});

test("legacy starter permissions are distinct from a proved sentry achievement or Romulus chapter",()=>{
  const p=migrateProfile(legacyProfile());
  assert.ok(hasLegacyAccess(p,"weapon:weapon_sentry"));assert.ok(isLegacyAccess(p,"weapon:weapon_sentry"));
  assert.equal(weaponLocked(p,"mission_survival","weapon_sentry"),false);
  assert.equal(p.unlocks.includes("weapon:weapon_sentry"),false,"no fictitious 60-second hold achievement");
  assert.ok(isLegacyAccess(p,"crew:rain_carradine"));assert.ok(isLegacyAccess(p,"chapter:F24"));
  p.unlocks.push("weapon:weapon_sentry");assert.equal(isLegacyAccess(p,"weapon:weapon_sentry"),false);
  proof(p,"mission_survival_c17");assert.equal(isLegacyAccess(p,"crew:rain_carradine"),false);assert.equal(isLegacyAccess(p,"chapter:F24"),false);
});

test("corrupt or current profiles cannot masquerade as legacy grants",()=>{
  const p=newProfile();delete p.progression;
  assert.equal(validProfile(migrateProfile(p)),false,"missing current progression is corruption");
  for(const bad of [Object.assign(legacyProfile(),{extra:true}),Object.assign(legacyProfile(),{credits:9}),Object.assign(legacyProfile(),{progression:newProgression(true)})]){
    assert.equal(validProfile(migrateProfile(bad)),false);
  }
  const missingRain=legacyProfile();missingRain.unlocks=missingRain.unlocks.filter(id=>id!=="crew:rain_carradine");
  assert.equal(validProfile(migrateProfile(missingRain)),false,"the actual old start unlock is required");
  const wrongV2Choices=legacyProfile(2);wrongV2Choices.choices.difficulty="corrupt";
  assert.equal(validProfile(migrateProfile(wrongV2Choices)),false,"a field absent from v2 is not silently normalized");
  for(const patch of [{grants:["chapter:future"]},{grants:["mode:archives","mode:archives"]},{wins:["F86","F86"]},{colonialWins:["F79"]},{extra:1}])
    assert.equal(validProgression({...newProgression(),...patch}),false);
});

test("missing profile starts locked; old main/backup copies migrate without resetting data",()=>{
  const store=memory();assert.equal(loadProfile(store).source,"nouveau");assert.equal(missionAccess(loadProfile(store).profile,"mission_salvage").allowed,false);
  store.setItem(PROFILE_BACKUP_KEY,JSON.stringify(legacyProfile()));store.setItem(PROFILE_KEY,"{broken");
  const loaded=loadProfile(store);assert.equal(loaded.source,"secours");assert.equal(loaded.profile.version,4);
  assert.equal(missionAccess(loaded.profile,"mission_salvage").allowed,true);assert.ok(saveProfile(store,loaded.profile));
  assert.equal(loadProfile(store).source,"profil");assert.ok(validProfile(loadProfile(store).profile));
});

test("deployment provenance round-trips; absent provenance becomes a legacy resume, never a new access grant",()=>{
  const p=newProfile(),s=create(133,"weapon_m41a","mission_salvage");
  assert.equal(s.accessVersion,ACCESS_VERSION);assert.equal(restoreRun(serializeRun(s)).accessVersion,133);
  assert.equal(missionAccess(p,s.missionId,{run:s}).allowed,false);
  const doc=JSON.parse(serializeRun(s));delete doc.run.accessVersion;
  const restored=restoreRun(JSON.stringify(doc));assert.equal(restored.accessVersion,LEGACY_ACCESS_VERSION);
  assert.deepEqual(missionAccess(p,restored.missionId,{run:restored}),{allowed:true,reason:"",legacyResume:true});
  assert.equal(missionAccess(p,restored.missionId).allowed,false,"new deployment stays locked");
  assert.equal(missionAccess(p,"mission_survival_f79",{run:restored}).allowed,false,"legacy contract cannot waive another chapter");
  assert.equal(restoreRun(serializeRun(restored)).accessVersion,132);assert.deepEqual(p.progression,newProgression());
  for(const value of [0,131,134,"132",null]){
    const forged=JSON.parse(serializeRun(s));forged.run.accessVersion=value;
    assert.throws(()=>restoreRun(JSON.stringify(forged)),/version des accès/);
  }
});

test("legacy continuation cannot waive existing Hunt or Endless profile locks",()=>{
  const p=newProfile();
  for(const id of ["mission_hunt_lv426","mission_survival_endless"]){
    const s=create(133,"weapon_m41a",id),doc=JSON.parse(serializeRun(s));delete doc.run.accessVersion;
    const restored=restoreRun(JSON.stringify(doc));assert.equal(missionAccess(p,id,{run:restored}).allowed,false,id);
  }
});

test("legacy Rain can resume the exact saved kit after profile loss, not a changed kit or deployment",()=>{
  const p=newProfile(),s=create(133,"weapon_f44aa","mission_salvage","rain_carradine");
  const doc=JSON.parse(serializeRun(s));delete doc.run.accessVersion;const run=restoreRun(JSON.stringify(doc));
  assert.equal(profileAccessReason(p,run.missionId,{run,crewId:run.crewId,weaponId:run.weaponId}),"");
  assert.ok(profileAccessReason(p,run.missionId,{run,crewId:run.crewId,weaponId:"weapon_m41a"}));
  assert.ok(profileAccessReason(p,"mission_extract",{run,crewId:run.crewId,weaponId:run.weaponId}));
  assert.ok(profileAccessReason(p,"mission_salvage",{crewId:run.crewId,weaponId:run.weaponId}));
});

test("world legacy continuation is separate from new expedition access",()=>{
  const p=newProfile(),before=JSON.stringify(p);
  assert.deepEqual(worldAccess(p,"hadley-horde",{legacyResume:true}),{allowed:true,reason:"",legacyResume:true});
  assert.equal(worldAccess(p,"hadley-horde").allowed,false);assert.equal(JSON.stringify(p),before);
});

test("pure create/restore still accept locked fixtures and simulation has no profile dependency",()=>{
  const p=newProfile(),s=create(133,starterWeapon("mission_survival_f79"),"mission_survival_f79");
  assert.equal(missionAccess(p,s.missionId).allowed,false);s.nextSpawn=1e9;step(s,{x:0,y:0});
  assert.equal(restoreRun(serializeRun(s)).tick,1);
});
