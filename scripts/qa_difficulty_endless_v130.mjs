// v1.30 independent QA harness. No runtime edits; no hidden healing in the vulnerable probe.
// node scripts/qa_difficulty_endless_v130.mjs [--seeds=2] [--seconds=2100] [--structural-seconds=0]
// Outputs JSON on stdout and progress on stderr. Long-run fixtures are explicitly separated.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {cpus} from 'node:os';
import {create,step,choose,addEnemy,TICK,center,WEAPON_DEFS,canExtract} from '../prototype/core.mjs';
import {serializeRun,restoreRun} from '../prototype/save.mjs';
import {DIFFICULTIES} from '../prototype/difficulty.mjs';
import {ENDLESS_MISSION,ENDLESS,endlessCycle,endlessClock} from '../prototype/endless.mjs';
import {survivalDropXp} from '../prototype/survival.mjs';
import {newProfile,runCredits,earnedUnlocks,runDossiers,settleRun} from '../prototype/meta.mjs';
import {benchRun,immortal} from '../prototype/density-bench.mjs';
import {drawWarrior} from '../prototype/warrior.mjs';
import {drawFranchiseEnemy} from '../prototype/franchise-art.mjs';
const arg=(key,fallback)=>Number(process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=')[1]??fallback);
const SEEDS=arg('seeds',2),SECONDS=arg('seconds',2100),STRUCTURAL_SECONDS=arg('structural-seconds',0);
const DENSITY_ONLY=process.argv.includes('--density-only');
const hash=s=>createHash('sha256').update(s).digest('hex');
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const BUILDS=[
 {id:'ballistic',weapon:'weapon_m41a',crew:'marine',support:['weapon_m56','weapon_pistol','weapon_motion_tracker'],passives:['passive_cadence','passive_precision','passive_armor']},
 {id:'fire',weapon:'weapon_m240',crew:'ellen_ripley',support:['weapon_flare','weapon_acid_neutralizer','weapon_sentry'],passives:['passive_fuel','passive_phosphor','passive_filter']},
 {id:'fortify',weapon:'weapon_m56',crew:'jenette_vasquez',support:['weapon_sentry','weapon_mines','weapon_motion_tracker'],passives:['passive_stabilizer','passive_circuits','passive_armor']}
];
function pick(s,build){
 const score=id=>id.startsWith('evolve:')?0:id==='damage'?1:id==='cadence'||id==='specialization'?2:
  id.startsWith('rank:')?3:build.passives.some(p=>id==='passive:'+p)?4:
  build.support.some(w=>id==='equip:'+w)?5:id.startsWith('passive:')?6:id.startsWith('equip:')?7:8;
 return [...s.offers].sort((a,b)=>score(a)-score(b))[0];
}
function inputFor(s,{withdraw=true}={}){
 let x=0,y=0,pressure=0;
 for(const e of s.enemies){
  if(e.dead||e.type==='egg')continue;
  const d=distance(e,s.p);
  if(d>0&&d<220){const q=(220-d)/220;x+=(s.p.x-e.x)/d*q;y+=(s.p.y-e.y)/d*q;pressure+=q;}
  if(((e.rWindup??0)>0||(e.windup??0)>0)&&d<320){const a=e.rWindup>0?e.rAngle:Math.atan2(s.p.y-e.y,s.p.x-e.x),side=e.id&1?1:-1;x+=-Math.sin(a)*side*2.5;y+=Math.cos(a)*side*2.5;pressure++;}
 }
 let loot=null,near=Infinity;
 for(const item of [...s.chests,...s.crates]){const d=distance(item,s.p);if(d<near){loot=item;near=d;}}
 const goal=!s.terminal.activated?s.terminal:withdraw&&canExtract(s)?s.exit:pressure<.6&&near<700?loot:null;
 if(goal){const d=distance(goal,s.p)||1;x+=(goal.x-s.p.x)/d;y+=(goal.y-s.p.y)/d;}
 else {x+=Math.cos(s.tick/900)*.4;y+=Math.sin(s.tick/900*1.3)*.4;}
 const n=Math.hypot(x,y)||1;
 return {x:x/n,y:y/n,ability:s.tick%(50*TICK)===0,interact:!!goal&&distance(goal,s.p)<45};
}
function naturalRun(difficulty,build,seed,maxSeconds,{structural=false}={}){
 const s=create(seed,build.weapon,ENDLESS_MISSION,build.crew,{difficulty});
 let upgrades=0,healedByFixture=0,peak=0,leaderAt=null,withdrawAt=null,maxDrops=0,maxChests=0,saveCheckpoints=[];
 const started=performance.now(),end=maxSeconds*TICK;
 while(s.tick<end&&s.state!=='dead'&&s.state!=='won'){
  if(s.state==='upgrade'){assert.ok(choose(s,pick(s,build)));upgrades++;continue;}
  if(structural){healedByFixture+=s.p.maxHp-s.p.hp;s.p.hp=s.p.maxHp;}
  const before=s.tick;step(s,inputFor(s,{withdraw:!structural}));assert.ok(s.tick>before,'simulation stalled');
  peak=Math.max(peak,s.enemies.length);maxDrops=Math.max(maxDrops,s.drops.length);maxChests=Math.max(maxChests,s.chests.length);
  if(leaderAt===null&&s.bossSpawned)leaderAt=s.tick/TICK;
  if(withdrawAt===null&&canExtract(s))withdrawAt=s.tick/TICK;
  if(structural && s.tick%(5*60*TICK)===0)console.error('structural checkpoint '+s.tick/TICK+'s');
  if(s.tick%(15*60*TICK)===0){assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));saveCheckpoints.push(s.tick/TICK);}
 }
 return {difficulty,build:build.id,seed,method:structural?'continuous structural bot, hero health restored before each step and counted; no fake boss victory':'vulnerable bot, no health/armor/maxHP injection, no forced objective or victory',seconds:s.tick/TICK,state:s.state,hp:s.p.hp,level:s.p.level,upgrades,kills:s.kills,relayActivated:s.terminal.activated,firstLeaderAt:leaderAt,withdrawalEligibleAt:withdrawAt,peakEnemies:peak,maxDrops,maxChests,saveCheckpoints,weapons:[s.weaponId,...s.supportWeapons.map(w=>w.weaponId)],healedByFixture,wallMs:Math.round(performance.now()-started)};
}
const poseFrames=Object.fromEntries(['alert','stalk_a','passing','stalk_b'].map(id=>[id,{complete:true,naturalWidth:768}]));
const warriorFrames=Object.fromEntries(['east','southeast','south','southwest','west','northwest','north','northeast'].map(d=>[d,Object.fromEntries(['prowl_a','prowl_b','prowl_c','claw_lift','claw_ready','claw_strike','claw_sweep','claw_retract','claw_settle'].map(p=>[p,{complete:true,naturalWidth:512}]))]));
const noop=()=>{},ctx=new Proxy({globalAlpha:1},{get(o,k){return o[k]??noop;}});
function paint(s){for(const e of s.enemies)if(e.type==='warrior')drawWarrior(ctx,e,warriorFrames);else if(e.type.startsWith('fr_'))drawFranchiseEnemy(ctx,e,s.p,s.tick,{frames:poseFrames});}
function replay(difficulty,build,seed,fps){
 let s=create(seed,build.weapon,ENDLESS_MISSION,build.crew,{difficulty});
 let steps=0,renders=0,resumed=false,pauseChecked=false;const maximum=120*TICK;
 while(s.tick<maximum&&s.state!=='won'&&s.state!=='dead'){
  if(s.state==='upgrade'){assert.ok(choose(s,pick(s,build)));continue;}
  step(s,inputFor(s));steps++;
  if(s.tick%(TICK/fps)===0){const before=serializeRun(s);paint(s);assert.equal(serializeRun(s),before,'render mutated saved state');renders++;}
  if(!pauseChecked&&s.tick>=10*TICK){s.paused=true;const before=serializeRun(s);for(let n=0;n<60;n++)step(s,{x:1,ability:true});assert.equal(serializeRun(s),before);s.paused=false;pauseChecked=true;}
  if(!resumed&&s.tick>=30*TICK){const text=serializeRun(s);s=restoreRun(text);assert.equal(serializeRun(s),text);resumed=true;}
 }
 return {hash:hash(serializeRun(s)),seconds:s.tick/TICK,state:s.state,steps,renders,resumed,pauseChecked};
}
function measuredDensity(count,fps){
 const s=benchRun(count),samples=[];let renders=0;
 for(let tick=0;tick<660;tick++){
  immortal(s);if(s.state==='upgrade')s.state='run';
  const start=performance.now();step(s,{x:Math.sin(tick/40),y:Math.cos(tick/55)});if(tick>=60)samples.push(performance.now()-start);
  if(tick%(TICK/fps)===0){paint(s);renders++;}
 }
 samples.sort((a,b)=>a-b);
 return {requested:count,actual:s.enemies.length,renderScheduleFps:fps,simulatedSeconds:s.tick/TICK,meanSimulationMs:samples.reduce((a,b)=>a+b)/samples.length,p95SimulationMs:samples[Math.floor(.95*samples.length)],renders,hash:hash(serializeRun(s)),scope:'synthetic immortal density fixture; actual Canvas painting stubbed; not measured FPS'};
}
function weakTarget(s,type,position){
 const e=addEnemy(s,type,position.x,position.y);assert.ok(e,'fixture enemy did not fit');if(type==='elite')e.finalElite=false;e.hp=1;e.speed=0;
 s.bullets.push({x:e.x,y:e.y,vx:0,vy:0,damage:10000,life:2});step(s);assert.ok(e.dead,'fixture target was not killed');return e;
}
function structuralBoundaries(){
 const base=create(13030,'weapon_m41a',ENDLESS_MISSION,'marine');base.nextSpawn=1e9;base.p.reload=1e9;base.terminal.activated=true;
 // A weak leader is genuinely killed by a projectile. Time/objective/HP changes are fixture setup,
 // never presented as a completed vulnerable run.
 base.tick=ENDLESS.leaderAt*TICK-1;step(base);
 const leader=base.enemies.find(e=>e.finalElite);assert.ok(leader,'first mandatory leader missing');
 leader.hp=1;leader.speed=0;base.bullets.push({x:leader.x,y:leader.y,vx:0,vy:0,damage:10000,life:2});step(base);
 assert.equal(base.bossDefeated,true);
 const rows=[];
 for(const minutes of [30,60,90,200]){
  const s=restoreRun(serializeRun(base));
  const boundary=Math.floor(minutes*60/ENDLESS.cycleSeconds)*ENDLESS.cycleSeconds;
  if(boundary){s.tick=boundary*TICK-1;s.nextSpawn=1e9;step(s);assert.deepEqual(s.eliteMilestones,[],'milestones not reset at cycle boundary');}
  if(minutes*60!==boundary){s.tick=minutes*60*TICK-1;s.nextSpawn=1e9;step(s);}
  const saved=serializeRun(s),copy=restoreRun(saved);assert.equal(serializeRun(copy),saved);
  for(let n=0;n<120;n++){step(s,{x:.1});step(copy,{x:.1});}
  assert.equal(serializeRun(copy),serializeRun(s));assert.notEqual(s.state,'dead');assert.equal(s.bossDefeated,true);
  rows.push({checkpointMinutes:minutes,seconds:s.tick/TICK,cycle:endlessCycle(s.tick/TICK),cycleClock:endlessClock(s.tick/TICK),milestones:s.eliteMilestones.length,state:s.state,withdrawEligible:canExtract(s),saveHash:hash(saved),continuedTicks:120});
 }
 return {method:'explicit jumped-time fixtures; first mandatory leader weakened and killed, relay preactivated; not continuous 200-minute run',rows};
}
function lootBoundaries(){
 const s=create(3130,'weapon_m41a',ENDLESS_MISSION,'marine');s.nextSpawn=1e9;s.p.reload=1e9;
 const far=center(25,7);for(let n=0;n<12000;n++)s.drops.push({...far,xp:3});
 const xpBefore=s.drops.reduce((sum,d)=>sum+d.xp,0);const killed=weakTarget(s,'warrior',center(25,25));
 const xpAfter=s.drops.reduce((sum,d)=>sum+d.xp,0);assert.ok(s.drops.length<=12000,'XP collection exceeds persisted bound');assert.equal(xpAfter,xpBefore+survivalDropXp(killed.xp),'XP lost or fabricated during grouping');
 assert.ok(s.drops.some(d=>d.x===far.x&&d.y===far.y&&d.xp===xpBefore),'existing world point changed during grouping');
 assert.ok(s.drops.every(d=>Number.isFinite(d.x)&&Number.isFinite(d.y)&&Number.isFinite(d.xp)));
 s.chests=Array.from({length:100},()=>({...far}));weakTarget(s,'elite',center(42,25));
 assert.equal(s.chests.length,100,'elite chests exceed persisted bound');
 const serialized=serializeRun(s);assert.equal(serializeRun(restoreRun(serialized)),serialized);
 return {method:'synthetic pile12000 XP drops and100 unclaimed chests, then actual projectile kills; not a natural run',drops:s.drops.length,xpBefore,xpAfter,chests:s.chests.length,saveAccepted:true};
}
function scoreOnly(){
 const results=[];
 for(const state of ['dead','won']){
  const s=create(13030,'weapon_m56',ENDLESS_MISSION,'jenette_vasquez');s.state=state;s.tick=2000*TICK;s.kills=2000;s.p.rank=8;s.p.level=40;
  Object.assign(s.stats,{tier:6000,elites:20,eggs:50,explosive:500,healed:500,crates:5,kinds:['warrior']});
  s.terminal.activated=true;s.bossSpawned=true;s.bossDefeated=true;
  assert.equal(runCredits(s),0);assert.deepEqual(earnedUnlocks(s),[]);assert.deepEqual(runDossiers(s),[]);
  const profile=newProfile(),before=JSON.stringify({credits:profile.credits,earned:profile.earned,unlocks:profile.unlocks,dossiers:profile.dossiers,ranks:profile.ranks});
  const settled=settleRun(profile,s);assert.ok(settled);assert.equal(JSON.stringify({credits:profile.credits,earned:profile.earned,unlocks:profile.unlocks,dossiers:profile.dossiers,ranks:profile.ranks}),before);
  assert.equal(settleRun(profile,s),null,'same run settled twice');results.push({state,reward:settled});
 }
 return {method:'terminal-state reward fixtures with all unlock thresholds present, not played runs',results};
}
const report={version:'1.30',node:process.version,cpu:cpus()[0]?.model,source:'scripts/qa_difficulty_endless_v130.mjs',limits:['Bots are diagnostics, not human balance/playtest evidence.','Vulnerable probes use only normal progression and game healing; structural and density fixtures explicitly disclose injected setup.','30/60 labels are draw schedules with fixed60Hz simulation and Canvas stubs, not measured browserFPS.'],checks:[],vulnerable:[],structuralRuns:[],determinism:[],density:[]};
function check(id,work){try{report.checks.push({id,status:'PASS',result:work()});}catch(error){report.checks.push({id,status:'FAIL',error:error.stack});console.error('FAIL '+id+'\n'+error.stack);process.exitCode=1;}}
if(!DENSITY_ONLY){
check('Infini score-only settlement',scoreOnly);
check('Infini jumped boundary saves30/60/90/200min',structuralBoundaries);
check('Infini synthetic XP/chest persistence bounds',lootBoundaries);
for(const difficulty of DIFFICULTIES.map(d=>d.id))for(const build of BUILDS)for(let index=0;index<SEEDS;index++){
 const seed=13030+index*7919;
 check(`determinism ${difficulty}/${build.id}/${seed}`,()=>{const fps60=replay(difficulty,build,seed,60),fps30=replay(difficulty,build,seed,30);assert.equal(fps60.hash,fps30.hash);const row={difficulty,build:build.id,seed,fps30,fps60};report.determinism.push(row);return {same:true,seconds:fps60.seconds};});
 const row=naturalRun(difficulty,build,seed,SECONDS);report.vulnerable.push(row);console.error(`${difficulty}/${build.id}/${seed}: vulnerable ${row.seconds}s ${row.state}`);
}
}
if(DENSITY_ONLY)for(const count of [1,100,500])check(`density ${count}: 30/60 draw schedules`,()=>{const fps30=measuredDensity(count,30),fps60=measuredDensity(count,60);assert.equal(fps30.hash,fps60.hash);report.density.push(fps30,fps60);return {same:true,actual:fps60.actual};});
if(!DENSITY_ONLY&&STRUCTURAL_SECONDS>0)for(const build of BUILDS.slice(0,1)){const row=naturalRun('colonial',build,13030,STRUCTURAL_SECONDS,{structural:true});report.structuralRuns.push(row);console.error(`${build.id}: structural ${row.seconds}s ${row.state}`);}
console.log(JSON.stringify(report,null,2));
