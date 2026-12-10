// Independent integrated fixtures. Fixed 60 Hz simulation, 30/60 draw schedules;
// stub Canvas calls are NOT a browser FPS benchmark or an artistic review.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {create,step,choose,addEnemy,equipWeapon,raisePassive,WEAPON_DEFS,clearLine,snapshot,interactCache,xpNeeded,doorCenter,sceneOf} from "../prototype/core.mjs";
import {serializeRun,restoreRun} from "../prototype/save.mjs";
import {drawEvolutionZone,drawEvolutionProjectile} from "../prototype/ordnance-art.mjs";
import {drawUtilityEffect,drawAcidShield} from "../prototype/utility-art.mjs";
import {sensorScan} from "../prototype/sensing.mjs";
import {newProfile,migrateProfile,validProfile,loadProfile,saveProfile,PROFILE_KEY,settleRun,runCredits,runSignature,runScore,earnedUnlocks} from "../prototype/meta.mjs";
import {newProgression,missionAccess,profileAccessReason,worldAccess,recordProgress,isLegacyAccess} from "../prototype/progression.mjs";
import {currentAlert,initialAlert,enemyBirthHpFactor,dynamicCreditUnits,newAlertState,validAlertState} from "../prototype/dynamic-alert.mjs";
import {sasDefenseStatus} from "../prototype/success-stats.mjs";
const option=name=>process.argv.find(a=>a.startsWith("--"+name+"="))?.split("=").slice(1).join("=");
const phase=option("phase")??"all";assert(["all","fixtures","replays"].includes(phase));
const hash=s=>createHash("sha256").update(s).digest("hex");
const paths=readdirSync(new URL("../prototype/",import.meta.url)).filter(p=>p.endsWith(".mjs")&&!p.endsWith(".test.mjs"));
const sources=()=>Object.fromEntries(paths.map(p=>[p,hash(readFileSync(new URL("../prototype/"+p,import.meta.url)))]));
const report={version:"v1.33",date:new Date().toISOString(),phase,node:process.version,sourceHashesBefore:sources(),checks:[],replays:[],
 limits:["Structural fixtures grant equipment/evolutions and durable enemies; they do not prove earned progression or balance.","Replay fixtures restore hero HP every simulated tick; this intervention is identical in each paired run.","30/60 are rendering schedules over the same fixed 60 Hz simulation, using real utility/ordnance render functions on stub Canvas.","No measured browser FPS, human playtest, primary-reference comparison or artistic 1:1 approval."]};
function check(id,work){try{const result=work();report.checks.push({id,status:"PASS",result});return result;}catch(e){report.checks.push({id,status:"FAIL",error:e.stack});process.exitCode=1;return null;}}
function rank(s,id,n){for(let k=0;k<n;k++)assert(raisePassive(s,id),id);}
function equip(s,id){if(s.weaponId!==id&&!s.supportWeapons.some(w=>w.weaponId===id))assert(equipWeapon(s,id));}
function spawn(s,type,dx,dy=0){const e=addEnemy(s,type,s.p.x+dx,s.p.y+dy);assert(e,type);e.hp=10000;e.speed=0;return e;}
const BUILDS=[
 {id:"ballistic-counter",primary:"weapon_pistol",support:["weapon_m56","weapon_m240","weapon_motion_tracker"],affinities:[["passive_precision",3],["passive_cadence",3],["passive_stabilizer",3],["passive_processor",3]]},
 {id:"utility-chain",primary:"weapon_em_pulse",support:["weapon_acid_neutralizer","weapon_m240","weapon_motion_tracker"],affinities:[["passive_processor",3],["passive_filter",3],["passive_cadence",3]]},
 {id:"deployment-network",primary:"weapon_sentry",support:["weapon_mines","weapon_apc_support","weapon_m240"],affinities:[["passive_circuits",5],["passive_magazine",3],["passive_logistics",3],["passive_fuel",3]]}
];
function fixture(seed,build){
 const s=create(seed,build.primary,"mission_extract","marine");s.nextSpawn=1e9;s.enemies=[];
 for(const id of build.support)equip(s,id);for(const [id,n]of build.affinities)rank(s,id,n);
 s.p.rank=8;s.evolved=true;for(const w of s.supportWeapons){w.rank=8;w.evolved=true;}
 spawn(s,"warrior",50);spawn(s,"warrior",100,30);spawn(s,"warrior",140,-25);
 for(const d of [180,330,480,630,780,930])spawn(s,"security_synth",d);
 for(let n=0;n<20;n++)assert(addEnemy(s,"egg",s.p.x+80,s.p.y));
 return s;
}
const image={complete:true,naturalWidth:512,naturalHeight:512};
const ctx=new Proxy({globalAlpha:1,createRadialGradient(){return{addColorStop(){}};}},{get(o,k){return o[k]??((...args)=>{for(const n of args)if(typeof n==="number")assert(Number.isFinite(n),"nonfinite draw "+String(k));});}});
function paint(s){
 for(const z of s.zones)drawEvolutionZone(ctx,z,s.tick,image,true);
 for(const b of s.bullets)drawEvolutionProjectile(ctx,b,true);
 for(const e of s.effects)drawUtilityEffect(ctx,e,s.tick,true);
 drawAcidShield(ctx,s,true);sensorScan(s,(a,b)=>clearLine(s.grid,a,b));
}
function pick(s){assert(s.offers.length);assert(choose(s,s.offers[0]));}
function quiet(primary="weapon_motion_tracker",mission="mission_extract",alert=0){
 const s=create(133,primary,mission,undefined,{rules:{directives:[],alert,daily:""}});s.nextSpawn=1e9;s.p.reload=100000;s.p.invuln=100000;return s;
}
function relay(s){Object.assign(s.p,{x:s.terminal.x,y:s.terminal.y});step(s,{interact:true});assert(s.terminal.activated);}
function cache(s,id){const c=s.cacheTerminals.find(c=>c.id===id);Object.assign(s.p,{x:c.x,y:c.y});return interactCache(s);}
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v))};};
function replay(seed,build,hz,interrupted){
 let s=fixture(seed,build),draws=0,paused=false,resumed=false;
 const peaks={effects:0,bullets:0,sentries:0,mines:0,strikes:0,empLinks:0,shieldTicks:0,counterQueue:0,burnedEggs:0,sasBestTicks:0};
 for(let n=0;n<1800;n++){
  if(s.state==="upgrade")pick(s);
  assert.equal(s.state,"run");s.p.hp=s.p.maxHp; // Disclosed structural intervention, not an invulnerable product setting.
  if(build.id==="utility-chain"&&[0,240,480].includes(n))s.acid.push({x:s.p.x+10,y:s.p.y,r:12,until:s.tick+240});
  const input=n<90?{}:{x:Math.sin(n/40)*.3,y:Math.cos(n/50)*.2,deploy:build.id==="deployment-network"&&n===120};
  const objective=n===60?s.terminal:n===300?s.cacheTerminals[0]:n===600?s.cacheTerminals[1]:n===900?s.cacheTerminals[2]:null;
  const previousPosition={x:s.p.x,y:s.p.y};
  if(objective){Object.assign(s.p,{x:objective.x,y:objective.y});input.x=0;input.y=0;input.interact=true;}
  step(s,input);
  if(objective)Object.assign(s.p,previousPosition);
  peaks.effects=Math.max(peaks.effects,s.effects.length);peaks.bullets=Math.max(peaks.bullets,s.bullets.length);
  for(const key of ["sentries","mines","strikes"])peaks[key]=Math.max(peaks[key],s[key].length);
  peaks.empLinks=Math.max(peaks.empLinks,s.effects.filter(e=>e.kind==="emp_chain").length);
  peaks.shieldTicks=Math.max(peaks.shieldTicks,(s.acidShieldUntil??0)>s.tick?s.acidShieldUntil-s.tick:0);
  peaks.counterQueue=Math.max(peaks.counterQueue,...[s.p,...s.supportWeapons].map(w=>w.counterfire?.length??0));
  peaks.burnedEggs=Math.max(peaks.burnedEggs,s.stats.burnedEggs);peaks.sasBestTicks=Math.max(peaks.sasBestTicks,s.sasDefense.bestTicks);
  if(s.tick%(60/hz)===0){const before=serializeRun(s);paint(s);assert.equal(serializeRun(s),before,"render changed state");draws++;}
  if(interrupted&&!paused&&s.tick>=120){s.paused=true;const stopped=serializeRun(s);for(let p=0;p<60;p++)step(s,{x:1,ability:true});assert.equal(serializeRun(s),stopped);s.paused=false;paused=true;}
  if(interrupted&&!resumed&&s.tick>=300){const saved=serializeRun(s);s=restoreRun(saved);assert.equal(serializeRun(s),saved);resumed=true;}
  if(s.tick%120===0)assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
 }
 assert(peaks.effects<=300&&peaks.bullets<=1500&&peaks.sentries<=3&&peaks.mines<=12&&peaks.strikes<=6);
 if(build.id==="utility-chain"){assert.equal(peaks.empLinks,4);assert.equal(peaks.shieldTicks,120);}
 assert(peaks.burnedEggs>0);assert.equal(currentAlert(s),4);assert.equal(initialAlert(s),0);assert.equal(s.alertState.events.length,4);
 return {hash:hash(serializeRun(s)),seconds:s.tick/60,draws,paused,resumed,peaks,kills:s.kills,hp:s.p.hp,injuryEvidence:s.passiveState.lastDamageAt,
   alert:s.alertState,creditUnits:dynamicCreditUnits(s),
   interventions:["Equipment granted rank8/evolved through existing state/API fixtures","Affinities granted through raisePassive","Nine durable fixture enemies, 10000HP and speed0; twenty ordinary eggs","Hero HP restored every tick","No natural spawns; utility fixture injects three acid puddles","Teleports to authored relay and caches at ticks61/301/601/901, then restores the previous position; interactions run through step"]};
}
if(phase!=="replays"){
 check("profiles v1/v2/v3 migrate and v4 persists without fabricated progress",()=>{
  const rows=[];
  for(const version of [1,2,3,4]){
   const input=newProfile();input.credits=37;input.earned=237;input.ranks.physique=1;
   if(version<4){delete input.progression;input.version=version;input.unlocks.push("crew:rain_carradine");}
   if(version<3)delete input.choices.difficulty;
   if(version===1){delete input.dossiers;delete input.daily;delete input.choices;}
   const before=JSON.stringify(input),p=migrateProfile(input);assert.equal(JSON.stringify(input),before);assert(validProfile(p));
   assert.equal(p.credits,37);assert.equal(p.earned,237);assert.equal(p.ranks.physique,1);assert.deepEqual(p.progression.wins,[]);
   assert.deepEqual(p.progression.colonialWins,[]);assert.deepEqual(p.progression.survived15,[]);
   assert.equal(missionAccess(p,"mission_salvage").allowed,version<4);assert.equal(worldAccess(p,"hadley-horde").allowed,version<4);
   assert.equal(isLegacyAccess(p,"weapon:weapon_sentry"),version<4);assert(!p.unlocks.includes("weapon:weapon_sentry"));
   const storage=memory();assert(saveProfile(storage,p));assert.deepEqual(loadProfile(storage).profile,p);
   rows.push({from:version,to:p.version,legacyGrants:p.progression.grants.length,credits:p.credits,proofs:p.progression.wins.length});
  }
  return {rows,interventions:["Historical profile shapes reconstructed explicitly, with their actual old Rain start unlock; one purchased Physique rank and37unspent credits"]};
 });
 check("missing profile permits only the exact historical saved kit and preserves old Hunt/Endless gates",()=>{
  const p=loadProfile(memory()).profile,s=create(133,"weapon_f44aa","mission_salvage","rain_carradine");
  const doc=JSON.parse(serializeRun(s));delete doc.run.accessVersion;delete doc.run.alertState;delete doc.run.sasDefense;delete doc.run.stats.burnedEggs;
  const run=restoreRun(JSON.stringify(doc));assert.equal(run.accessVersion,132);
  assert.equal(profileAccessReason(p,run.missionId,{run,crewId:run.crewId,weaponId:run.weaponId}),"");
  assert(profileAccessReason(p,run.missionId,{crewId:run.crewId,weaponId:run.weaponId}));
  assert(profileAccessReason(p,run.missionId,{run,crewId:run.crewId,weaponId:"weapon_m41a"}));
  assert.equal(missionAccess(p,"mission_survival_f79",{run}).allowed,false);
  for(const id of ["mission_hunt_lv426","mission_survival_endless"]){
   const d=JSON.parse(serializeRun(create(133,"weapon_m41a",id)));delete d.run.accessVersion;
   assert.equal(missionAccess(p,id,{run:restoreRun(JSON.stringify(d))}).allowed,false);
  }
  assert.deepEqual(p.progression,newProgression());assert.equal(restoreRun(serializeRun(run)).accessVersion,132);
  return {profileVersion:p.version,resumedAccessVersion:run.accessVersion,proofs:0,interventions:["Current save converted to actual absent v1.33 additive histories, then validated by restoreRun"]};
 });
 check("repeated relay/cache interactions checkpoint credits once without retroactive scoring or signatures",()=>{
  const s=quiet();s.stats.tier=500;relay(s);assert.equal(runCredits(s),150);assert.equal(dynamicCreditUnits(s),0);
  const signature=runSignature(s),score=runScore(s);s.stats.tier=1000;assert.equal(runCredits(s),265);
  for(const id of s.cacheTerminals.map(c=>c.id)){assert(cache(s,id));assert.equal(cache(s,id),false);}
  const events=JSON.stringify(s.alertState.events);relay(s);assert.equal(JSON.stringify(s.alertState.events),events);assert.equal(currentAlert(s),4);
  assert.equal(s.rules.alert,0);assert(validAlertState(s));
  const control={...s,alertState:newAlertState(s)};assert.equal(runSignature(s),runSignature(control));assert.equal(runScore(s),runScore(control));
  const saved=serializeRun(s),copy=restoreRun(saved);assert.equal(serializeRun(copy),saved);
  const credit=runCredits(s);s.state="dead";const p=newProfile();assert.equal(settleRun(p,s).credits,credit);assert.equal(settleRun(p,s),null);assert(validProfile(p));
  return {events:s.alertState.events,credit,scoreAtRelay:score,signatureAtRelay:signature,interventions:["Tier counters injected500then1000 to isolate the monotone reward-source ledger; teleports to authored objectives; terminal state setdead only for economic settlement"]};
 });
 check("alert freezes wounded enemy resistance and old XP while only new sources receive higher risk",()=>{
  const s=quiet("weapon_m41a"),start={x:s.p.x,y:s.p.y};
  const old=spawn(s,"warrior",100);s.p.xp=2;s.drops.push({x:s.p.x+200,y:s.p.y,xp:7});const threshold=xpNeeded(s);
  function hit(e,damage){const before=e.hp;s.bullets.push({x:e.x-8,y:e.y,vx:480,vy:0,life:2,damage,sourceWeapon:"weapon_m41a"});step(s);return before-e.hp;}
  assert.equal(hit(old,80),80);const wounded=old.hp;relay(s);assert.equal(old.hp,wounded);assert.equal(s.p.xp,2);assert.equal(s.drops[0].xp,7);assert.equal(xpNeeded(s),threshold);
  Object.assign(s.p,start);const fresh=spawn(s,"warrior",145,45);
  assert.equal(enemyBirthHpFactor(s,old),1);assert.equal(enemyBirthHpFactor(s,fresh),1.08);
  assert.equal(hit(old,80),80);assert.equal(hit(fresh,80),74);hit(fresh,20000);
  assert.equal(s.drops.at(-1).xp,3*1.1);assert.equal(s.drops[0].xp,7);
  const copy=restoreRun(serializeRun(s));assert.deepEqual(copy.enemies.map(e=>[e.hp,e.alertAtBirth]),s.enemies.map(e=>[e.hp,e.alertAtBirth]));
  return {woundedHp:old.hp,birthLevels:[old.alertAtBirth,fresh.alertAtBirth],oldDrop:7,newDrop:s.drops.at(-1).xp,threshold,
   interventions:["Durable enemies HP10000/speed0, direct projectile fixtures of80/20000damage, preexisting XP orb and2banked XP; teleport to relay then back"]};
 });
 check("thirty actual burned eggs unlock M240 once and preserve attribution across save",()=>{
  const s=create(133,"weapon_m240","mission_extract");s.nextSpawn=1e9;s.p.rank=8;
  for(let n=0;n<30;n++)assert(addEnemy(s,"egg",s.p.x+80,s.p.y));step(s);
  assert.equal(s.stats.eggs,30);assert.equal(s.stats.burnedEggs,30);assert(earnedUnlocks(s).includes("weapon:weapon_m240"));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));step(s);assert.equal(s.stats.burnedEggs,30);
  const p=newProfile();s.state="dead";assert(settleRun(p,s).unlocked.includes("weapon:weapon_m240"));assert.equal(settleRun(p,s),null);assert(validProfile(p));
  return {eggs:s.stats.eggs,burnedEggs:s.stats.burnedEggs,unlocked:p.unlocks.includes("weapon:weapon_m240"),
   interventions:["M240 rank8 granted;30ordinary eggs placed in the actual firing cone; natural spawns disabled; terminal state setdead for settlement"]};
 });
 check("actual sas60s survives alert, pause, choice and save, then records success after real death",()=>{
  let s=quiet();relay(s);const d=sceneOf(s).doors[0],c=doorCenter(d);Object.assign(s.p,{x:c.x-48,y:c.y});
  const e=addEnemy(s,"spitter",c.x+120,c.y);assert(e);
  for(let n=0;n<1500;n++)step(s);assert.equal(s.sasDefense.ticks,1500);
  s.paused=true;const paused=serializeRun(s);for(let n=0;n<120;n++)step(s,{x:1});assert.equal(serializeRun(s),paused);s.paused=false;
  s.state="upgrade";s.offers=["damage"];const choice=serializeRun(s);for(let n=0;n<120;n++)step(s);assert.equal(serializeRun(s),choice);assert(choose(s,"damage"));
  const saved=serializeRun(s);s=restoreRun(saved);assert.equal(serializeRun(s),saved);
  for(let n=0;n<2099;n++)step(s);assert.equal(s.sasDefense.bestTicks,3599);assert(!sasDefenseStatus(s).complete);step(s);assert(sasDefenseStatus(s).complete);
  s.p.hp=1;s.p.invuln=0;s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:2,damage:2,kind:"kinetic"});step(s);
  assert.equal(s.state,"dead");assert.equal(s.sasDefense.ticks,0);assert.equal(s.sasDefense.bestTicks,3600);assert.equal(currentAlert(s),1);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));const p=newProfile();assert(settleRun(p,s).unlocked.includes("weapon:weapon_sentry"));
  return {defense:s.sasDefense,alert:s.alertState,unlocked:p.unlocks.includes("weapon:weapon_sentry"),
   interventions:["Teleport to relay then authored sas; natural spawns disabled, ordinary mobile Spitter added; hero invulnerability100000ticks; one synthetic level-choice pause; final lethal projectile fixture"]};
 });
 check("chest opening reconciles sas and expires sources without creating a second noisy event",()=>{
  const s=quiet("weapon_motion_tracker","mission_survival");relay(s);const d=sceneOf(s).doors[0],c=doorCenter(d);Object.assign(s.p,{x:c.x-48,y:c.y});
  const e=addEnemy(s,"spitter",c.x+120,c.y);assert(e);e.hp=10000;step(s);assert.equal(s.sasDefense.ticks,1);
  s.p.rank=8;s.specialization=3;const primaryBackup=s.supportWeapons.find(w=>w.weaponId==="weapon_m41a");assert(primaryBackup);primaryBackup.rank=8;s.extraPassives.passive_cadence=3;
  s.effects.push({x:s.p.x,y:s.p.y,angle:0,range:1,half:1,until:s.tick+1});
  s.zones.push({x:s.p.x,y:s.p.y,r:1,damage:1,until:s.tick+1,nextTick:s.tick+1});
  s.chests.push({x:s.p.x,y:s.p.y,kind:"elite"});step(s);assert.equal(s.state,"upgrade");
  assert.equal(s.sasDefense.ticks,1);assert.equal(s.effects.length,0);assert.equal(s.zones.length,0);assert.equal(s.alertState.events.length,1);
  const saved=serializeRun(s);assert.equal(serializeRun(restoreRun(saved)),saved);for(let n=0;n<60;n++)step(s,{interact:true});assert.equal(serializeRun(s),saved);
  return {state:s.state,defense:s.sasDefense,alert:s.alertState,remainingExpiredSources:s.zones.length+s.effects.length,
   interventions:["Rank/passive prerequisites granted to force a real elite-chest choice; two cosmetic/damage sources injected exactly one tick before expiry; teleport to relay and sas; durable ordinary Spitter"]};
 });
 check("adversarial ledger, birth and profile fields are rejected while no-progress modes remain sterile",()=>{
  const s=quiet();relay(s);spawn(s,"warrior",80);const raw=serializeRun(s);let rejected=0;
  for(const edit of [r=>r.alertState.events.push({...r.alertState.events[0]}),r=>r.alertState.events[0].base=999999,
   r=>r.alertState.events[0].tick=r.tick+1,r=>r.enemies[0].alertAtBirth=5,r=>delete r.enemies[0].alertAtBirth]){
   const doc=JSON.parse(raw);edit(doc.run);assert.throws(()=>restoreRun(JSON.stringify(doc)));rejected++;
  }
  const p=newProfile();delete p.progression;assert.equal(validProfile(migrateProfile(p)),false);
  const infinite=quiet("weapon_m240","mission_survival_endless");relay(infinite);infinite.stats.tier=500;infinite.stats.burnedEggs=30;infinite.stats.eggs=30;infinite.kills=30;infinite.sasDefense.bestTicks=3600;infinite.tick=180000;infinite.state="dead";
  const profile=newProfile(),proofs=JSON.stringify(profile.progression),result=settleRun(profile,infinite);
  assert.equal(result.credits,0);assert.deepEqual(result.unlocked,[]);assert.deepEqual(result.dossiers,[]);assert.equal(JSON.stringify(profile.progression),proofs);
  return {rejected,corruptCurrentProfileRejected:true,endlessCredits:0,endlessNewProofs:0,
   interventions:["Invalid save copies edited one field each; Endless counters/clock/terminal state set directly to test the reward exclusion gate, not a long run"]};
 });
 check("counterfire source defeats a closer decoy and resumes the pending target",()=>{
  let s=create(132,"weapon_pistol","mission_extract","marine");s.nextSpawn=1e9;s.evolved=true;s.p.cooldown=2;
  const source=spawn(s,"warrior",0,55),decoy=spawn(s,"warrior",30);
  Object.assign(source.motion,{phase:"windup",remaining:1,heading:-Math.PI/2});step(s);
  assert.deepEqual(s.p.counterfire,[{enemyId:source.id,at:1}]);s=restoreRun(serializeRun(s));step(s);
  assert.equal(s.p.counterfire,undefined);assert.equal(s.p.ammo,11);assert(Math.abs(s.p.angle-Math.PI/2)<1e-8);
  return {source:source.id,decoy:decoy.id,queueSaved:true,shots:s.shot};
 });
 check("utility immunity expires on an interaction tick and has no stale timer",()=>{
  const s=fixture(132,BUILDS[1]);s.p.reload=9999;for(const w of s.supportWeapons)w.reload=9999;
  s.tick=1;s.acidShieldUntil=2;s.chests.push({x:s.p.x,y:s.p.y,kind:"boss"});
  // All available recipes are explicitly granted above; this is a source-expiry fixture.
  step(s,{interact:true});assert.equal(s.acidShieldUntil,0);assert(restoreRun(serializeRun(s)));
  return {tick:s.tick,state:s.state,timer:s.acidShieldUntil,saveAccepted:true};
 });
}
if(phase!=="fixtures")for(const seed of [13301,13302])for(const build of BUILDS){
 check("paired rendering/pause/resume "+seed+"/"+build.id,()=>{
  const baseline=replay(seed,build,60,false),hz30=replay(seed,build,30,true),hz60=replay(seed,build,60,true);
  assert.equal(hz30.hash,baseline.hash);assert.equal(hz60.hash,baseline.hash);
  assert(hz30.paused&&hz30.resumed&&hz60.paused&&hz60.resumed);
  const row={seed,build:build.id,baseline,hz30,hz60};report.replays.push(row);return row;
 });
}
report.sourceHashesAfter=sources();report.changedDuringExecution=paths.filter(p=>report.sourceHashesBefore[p]!==report.sourceHashesAfter[p]);
if(report.changedDuringExecution.length)process.exitCode=1;
report.passed=report.checks.filter(c=>c.status==="PASS").length;report.failed=report.checks.filter(c=>c.status!=="PASS").length;
const json=JSON.stringify(report,null,2)+"\n";if(option("report"))writeFileSync(option("report"),json);console.log(json);
if(option("markdown"))writeFileSync(option("markdown"),`# Simulation intégrée v1.33\n\n${report.passed} contrôles réussis, ${report.failed} échecs. Sources modifiées pendant les contrôles : ${report.changedDuringExecution.length}.\n\n`+
 `Les trois builds sont des fixtures structurelles : équipement et évolutions accordés, ennemis durables et PV du héros restaurés à chaque tick. Les parties ne prouvent aucun équilibrage humain.\n\n`+
 `Deux seeds sont rejouées par build : référence à 60 Hz, rendu à 30 Hz avec pause/reprise et rendu à 60 Hz avec pause/reprise. La simulation reste à 60 ticks/s. Les hashes de sauvegarde sont comparés ; le rendu ne modifie aucun état de jeu. Aucun FPS navigateur n’est mesuré.\n\n`+
 report.replays.map(r=>`- ${r.seed} / ${r.build} : ${r.baseline.seconds} s ; hashes identiques ; pics ${JSON.stringify(r.hz60.peaks)}.`).join("\n")+"\n");
