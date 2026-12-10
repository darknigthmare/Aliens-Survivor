// Independent integrated fixtures. Fixed 60 Hz simulation, 30/60 draw schedules;
// stub Canvas calls are NOT a browser FPS benchmark or an artistic review.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {create,step,choose,addEnemy,equipWeapon,raisePassive,WEAPON_DEFS,clearLine,snapshot} from "../prototype/core.mjs";
import {serializeRun,restoreRun} from "../prototype/save.mjs";
import {drawEvolutionZone,drawEvolutionProjectile} from "../prototype/ordnance-art.mjs";
import {drawUtilityEffect,drawAcidShield} from "../prototype/utility-art.mjs";
import {sensorScan} from "../prototype/sensing.mjs";
const option=name=>process.argv.find(a=>a.startsWith("--"+name+"="))?.split("=").slice(1).join("=");
const phase=option("phase")??"all";assert(["all","fixtures","replays"].includes(phase));
const hash=s=>createHash("sha256").update(s).digest("hex");
const paths=readdirSync(new URL("../prototype/",import.meta.url)).filter(p=>p.endsWith(".mjs")&&!p.endsWith(".test.mjs"));
const sources=()=>Object.fromEntries(paths.map(p=>[p,hash(readFileSync(new URL("../prototype/"+p,import.meta.url)))]));
const report={version:"v1.32",date:new Date().toISOString(),phase,node:process.version,sourceHashesBefore:sources(),checks:[],replays:[],
 limits:["Structural fixtures grant equipment/evolutions and durable enemies; they do not prove earned progression or balance.","Replay fixtures restore hero HP every simulated tick; this intervention is identical in each paired run.","30/60 are rendering schedules over the same fixed 60 Hz simulation, using real utility/ordnance render functions on stub Canvas.","No measured browser FPS, human playtest, primary-reference comparison or artistic 1:1 approval."]};
function check(id,work){try{const result=work();report.checks.push({id,status:"PASS",result});return result;}catch(e){report.checks.push({id,status:"FAIL",error:e.stack});process.exitCode=1;return null;}}
function rank(s,id,n){for(let k=0;k<n;k++)assert(raisePassive(s,id),id);}
function equip(s,id){if(s.weaponId!==id&&!s.supportWeapons.some(w=>w.weaponId===id))assert(equipWeapon(s,id));}
function spawn(s,type,dx,dy=0){const e=addEnemy(s,type,s.p.x+dx,s.p.y+dy);assert(e,type);e.hp=10000;e.speed=0;return e;}
const BUILDS=[
 {id:"ballistic-counter",primary:"weapon_pistol",support:["weapon_m41a","weapon_m56","weapon_motion_tracker"],affinities:[["passive_precision",3],["passive_cadence",3],["passive_stabilizer",3],["passive_processor",3]]},
 {id:"utility-chain",primary:"weapon_em_pulse",support:["weapon_acid_neutralizer","weapon_m41a","weapon_motion_tracker"],affinities:[["passive_processor",3],["passive_filter",3],["passive_cadence",3]]},
 {id:"deployment-network",primary:"weapon_sentry",support:["weapon_mines","weapon_apc_support","weapon_m240"],affinities:[["passive_circuits",5],["passive_magazine",3],["passive_logistics",3],["passive_fuel",3]]}
];
function fixture(seed,build){
 const s=create(seed,build.primary,"mission_salvage","marine");s.nextSpawn=1e9;s.enemies=[];
 for(const id of build.support)equip(s,id);for(const [id,n]of build.affinities)rank(s,id,n);
 s.p.rank=8;s.evolved=true;for(const w of s.supportWeapons){w.rank=8;w.evolved=true;}
 spawn(s,"warrior",50);spawn(s,"warrior",100,30);spawn(s,"warrior",140,-25);
 for(const d of [180,330,480,630,780,930])spawn(s,"security_synth",d);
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
function replay(seed,build,hz,interrupted){
 let s=fixture(seed,build),draws=0,paused=false,resumed=false;
 const peaks={effects:0,bullets:0,sentries:0,mines:0,strikes:0,empLinks:0,shieldTicks:0,counterQueue:0};
 for(let n=0;n<900;n++){
  if(s.state==="upgrade")pick(s);
  assert.equal(s.state,"run");s.p.hp=s.p.maxHp; // Disclosed structural intervention, not an invulnerable product setting.
  if(build.id==="utility-chain"&&[0,240,480].includes(n))s.acid.push({x:s.p.x+10,y:s.p.y,r:12,until:s.tick+240});
  const input=n<90?{}:{x:Math.sin(n/40)*.3,y:Math.cos(n/50)*.2,deploy:build.id==="deployment-network"&&n===120};
  step(s,input);
  peaks.effects=Math.max(peaks.effects,s.effects.length);peaks.bullets=Math.max(peaks.bullets,s.bullets.length);
  for(const key of ["sentries","mines","strikes"])peaks[key]=Math.max(peaks[key],s[key].length);
  peaks.empLinks=Math.max(peaks.empLinks,s.effects.filter(e=>e.kind==="emp_chain").length);
  peaks.shieldTicks=Math.max(peaks.shieldTicks,(s.acidShieldUntil??0)>s.tick?s.acidShieldUntil-s.tick:0);
  peaks.counterQueue=Math.max(peaks.counterQueue,...[s.p,...s.supportWeapons].map(w=>w.counterfire?.length??0));
  if(s.tick%(60/hz)===0){const before=serializeRun(s);paint(s);assert.equal(serializeRun(s),before,"render changed state");draws++;}
  if(interrupted&&!paused&&s.tick>=120){s.paused=true;const stopped=serializeRun(s);for(let p=0;p<60;p++)step(s,{x:1,ability:true});assert.equal(serializeRun(s),stopped);s.paused=false;paused=true;}
  if(interrupted&&!resumed&&s.tick>=300){const saved=serializeRun(s);s=restoreRun(saved);assert.equal(serializeRun(s),saved);resumed=true;}
  if(s.tick%120===0)assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
 }
 assert(peaks.effects<=300&&peaks.bullets<=1500&&peaks.sentries<=3&&peaks.mines<=12&&peaks.strikes<=6);
 if(build.id==="utility-chain"){assert.equal(peaks.empLinks,4);assert.equal(peaks.shieldTicks,120);}
 return {hash:hash(serializeRun(s)),seconds:s.tick/60,draws,paused,resumed,peaks,kills:s.kills,hp:s.p.hp,injuryEvidence:s.passiveState.lastDamageAt,
   interventions:["Equipment granted rank8/evolved through existing state/API fixtures","Affinities granted through raisePassive","Nine durable fixture enemies, 10000HP and speed0","Hero HP restored every tick","No natural spawns; utility fixture injects three acid puddles"]};
}
if(phase!=="replays"){
 check("counterfire source defeats a closer decoy and resumes the pending target",()=>{
  let s=create(132,"weapon_pistol","mission_extract","marine");s.nextSpawn=1e9;s.evolved=true;s.p.cooldown=2;
  const source=spawn(s,"warrior",0,55),decoy=spawn(s,"warrior",30);
  Object.assign(source.motion,{phase:"windup",remaining:1,heading:-Math.PI/2});step(s);
  assert.deepEqual(s.p.counterfire,[{enemyId:source.id,at:1}]);s=restoreRun(serializeRun(s));step(s);
  assert.equal(s.p.counterfire,undefined);assert.equal(s.p.ammo,11);assert(Math.abs(s.p.angle-Math.PI/2)<1e-8);
  return {source:source.id,decoy:decoy.id,queueSaved:true,shots:s.shot};
 });
 check("utility immunity expires before a pending chest and has no stale timer",()=>{
  const s=fixture(132,BUILDS[1]);s.p.reload=9999;for(const w of s.supportWeapons)w.reload=9999;
  s.tick=1;s.acidShieldUntil=2;s.chests.push({x:s.p.x,y:s.p.y,kind:"boss"});
  // Archives open their local chest through Interagir; all available recipes are explicitly granted above.
  step(s,{interact:true});assert.equal(s.acidShieldUntil,0);assert(restoreRun(serializeRun(s)));
  return {tick:s.tick,state:s.state,timer:s.acidShieldUntil,saveAccepted:true};
 });
}
if(phase!=="fixtures")for(const seed of [13201,13202])for(const build of BUILDS){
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
if(option("markdown"))writeFileSync(option("markdown"),`# Simulation intégrée v1.32\n\n${report.passed} contrôles réussis, ${report.failed} échecs. Sources modifiées pendant les contrôles : ${report.changedDuringExecution.length}.\n\n`+
 `Les trois builds sont des fixtures structurelles : équipement et évolutions accordés, ennemis durables et PV du héros restaurés à chaque tick. Les parties ne prouvent aucun équilibrage humain.\n\n`+
 `Deux seeds sont rejouées par build : référence à 60 Hz, rendu à 30 Hz avec pause/reprise et rendu à 60 Hz avec pause/reprise. La simulation reste à 60 ticks/s. Les hashes de sauvegarde sont comparés ; le rendu ne modifie aucun état de jeu. Aucun FPS navigateur n’est mesuré.\n\n`+
 report.replays.map(r=>`- ${r.seed} / ${r.build} : ${r.baseline.seconds} s ; hashes identiques ; pics ${JSON.stringify(r.hz60.peaks)}.`).join("\n")+"\n");
