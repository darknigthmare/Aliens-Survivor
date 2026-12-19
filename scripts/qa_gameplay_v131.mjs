// Independent v1.31 simulation QA. --phase=fixtures|replays|structural|all; no CPU benchmark.
// Draw schedules use real actor/effect renderers on a stub Canvas: never reported as browser FPS.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {create,step,choose,addEnemy,equipWeapon,raisePassive,passiveRank,passiveSlots,canExtract,clearLine,TICK,WEAPON_DEFS} from '../prototype/core.mjs';
import {serializeRun,restoreRun} from '../prototype/save.mjs';
import {HUNT,HUNT_MISSION} from '../prototype/hunt.mjs';
import {NEST} from '../prototype/queen-site.mjs';
import {EXTRACTION_HOLD} from '../prototype/extraction-hold.mjs';
import {GENERAL_PASSIVE_IDS} from '../prototype/passives.mjs';
import {EVOLUTION_LIMITS,layFireWall,launchFlareOrbit} from '../prototype/weapon-evolutions.mjs';
import {sensingRange,litAt,sensorScan} from '../prototype/sensing.mjs';
import {drawWarrior} from '../prototype/warrior.mjs';
import {drawFranchiseEnemy} from '../prototype/franchise-art.mjs';
import {drawEvolutionZone,drawEvolutionProjectile} from '../prototype/ordnance-art.mjs';
const PHASE=process.argv.find(a=>a.startsWith('--phase='))?.slice(8)??'all';
assert.ok(['fixtures','replays','structural','all'].includes(PHASE));
const hash=s=>createHash('sha256').update(s).digest('hex');
const sourcePaths=['prototype/core.mjs','prototype/save.mjs','prototype/passives.mjs','prototype/sensing.mjs','prototype/hunt.mjs','prototype/extraction-hold.mjs','prototype/weapon-evolutions.mjs'];
const sources=()=>Object.fromEntries(sourcePaths.map(p=>[p,hash(readFileSync(new URL('../'+p,import.meta.url)))]));
const report={version:'1.31',phase:PHASE,node:process.version,date:'2026-12-10',sourceHashesBefore:sources(),checks:[],vulnerable:[],replays:[],structural:[],limits:['No human playtest, primary visual comparison or balance approval.','Vulnerable probes have no injected health or build; structural fixtures list every intervention.','30/60 are draw schedules with a fixed60Hz simulation and stub Canvas, never measured browserFPS.','Chest contents/choice transactions BL-COH-59/60 are deliberately outside this report.','No CPU benchmark or200-minute continuous gameplay claimed.']};
function check(id,work){try{const result=work();report.checks.push({id,status:'PASS',result});return result;}catch(e){report.checks.push({id,status:'FAIL',error:e.stack});console.error('FAIL '+id+'\n'+e.stack);process.exitCode=1;return null;}}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const BUILDS=[
 {id:'ballistic',weapon:'weapon_m41a',crew:'marine',support:['weapon_m56','weapon_pistol','weapon_motion_tracker'],passives:['passive_cadence','passive_damage','passive_pickup']},
 {id:'fire',weapon:'weapon_m240',crew:'ellen_ripley',support:['weapon_flare','weapon_acid_neutralizer','weapon_sentry'],passives:['passive_fuel','passive_phosphor','passive_recovery']},
 {id:'fortify',weapon:'weapon_m56',crew:'jenette_vasquez',support:['weapon_sentry','weapon_mines','weapon_motion_tracker'],passives:['passive_stabilizer','passive_circuits','passive_terrain']}
];
function pick(s,build){const rank=id=>id.startsWith('evolve:')?0:id==='damage'?1:['cadence','specialization'].includes(id)?2:id.startsWith('rank:')?3:build.passives.some(p=>id==='passive:'+p)?4:build.support.some(w=>id==='equip:'+w)?5:id.startsWith('passive:')?6:id.startsWith('equip:')?7:8;return [...s.offers].sort((a,b)=>rank(a)-rank(b))[0];}
function decide(s,build){assert.ok(s.offers.length);assert.ok(choose(s,pick(s,build)),'offered choice rejected');}
function botInput(s){
 let x=Math.cos(s.tick/900)*.4,y=Math.sin(s.tick/1100)*.4;
 for(const e of s.enemies){if(e.dead||e.type==='egg')continue;const d=distance(e,s.p);if(d>0&&d<220){const q=(220-d)/220;x+=(s.p.x-e.x)/d*q;y+=(s.p.y-e.y)/d*q;}if((e.rWindup??e.windup??0)>0&&d<320){const a=e.rAngle??0,side=e.id&1?1:-1;x+=-Math.sin(a)*side*2.5;y+=Math.cos(a)*side*2.5;}}
 const n=Math.hypot(x,y)||1;return{x:x/n,y:y/n,ability:s.tick%(50*TICK)===0};
}
const poseFrames=Object.fromEntries(['alert','stalk_a','passing','stalk_b'].map(id=>[id,{complete:true,naturalWidth:768,naturalHeight:768}]));
const warriorFrames=Object.fromEntries(['east','southeast','south','southwest','west','northwest','north','northeast'].map(d=>[d,Object.fromEntries(['prowl_a','prowl_b','prowl_c','claw_lift','claw_ready','claw_strike','claw_sweep','claw_retract','claw_settle'].map(p=>[p,{complete:true,naturalWidth:512}]))]));
const noop=()=>{},ctx=new Proxy({globalAlpha:1,createRadialGradient(){return{addColorStop(){}};}},{get(o,k){return o[k]??noop;}});
function paint(s){for(const e of s.enemies){if(e.type==='warrior')drawWarrior(ctx,e,warriorFrames);else if(e.type.startsWith('fr_'))drawFranchiseEnemy(ctx,e,s.p,s.tick,{frames:poseFrames});}for(const z of s.zones)drawEvolutionZone(ctx,z,s.tick,poseFrames.alert,true);for(const b of s.bullets)drawEvolutionProjectile(ctx,b,true);sensorScan(s,(a,b)=>clearLine(s.grid,a,b));}
function replay(seed,build,fps){
 let s=create(seed,build.weapon,'mission_survival',build.crew,{difficulty:'colonial'}),paused=false,resumed=false,renders=0;
 while(s.tick<120*TICK&&!['dead','won'].includes(s.state)){
  if(s.state==='upgrade'){decide(s,build);continue;}step(s,botInput(s));
  if(s.tick%(TICK/fps)===0){const before=serializeRun(s);paint(s);assert.equal(serializeRun(s),before,'draw changed game state');renders++;}
  if(!paused&&s.tick>=10*TICK){s.paused=true;const before=serializeRun(s);for(let n=0;n<60;n++)step(s,{x:1,ability:true});assert.equal(serializeRun(s),before);s.paused=false;paused=true;}
  if(!resumed&&s.tick>=30*TICK){const before=serializeRun(s);s=restoreRun(before);assert.equal(serializeRun(s),before);resumed=true;}
 }
 return{hash:hash(serializeRun(s)),seconds:s.tick/TICK,state:s.state,hp:s.p.hp,level:s.p.level,kills:s.kills,renders,paused,resumed,healingInjected:0,objectivesInjected:0};
}
function vulnerable(seed,build){
 const s=create(seed,build.weapon,'mission_survival',build.crew,{difficulty:'colonial'});
 while(s.tick<300*TICK&&!['dead','won'].includes(s.state)){if(s.state==='upgrade'){decide(s,build);continue;}step(s,botInput(s));}
 return{seed,build:build.id,seconds:s.tick/TICK,state:s.state,hp:s.p.hp,level:s.p.level,kills:s.kills,healingInjected:0,objectivesInjected:0,method:'Actual normal progression, automatic fire and normal game healing only; bot does not plan a relay route or use manual equipment.'};
}
const evolvedIds=['weapon_m41a','weapon_m56','weapon_m240','weapon_grenades','weapon_flare','weapon_sentry'];
function maximumKit(sensor=false){
 const s=create(131,'weapon_m41a','mission_survival','marine',{rules:{directives:['panne'],alert:0,daily:''}});s.nextSpawn=1e9;
 const ids=sensor?[...evolvedIds.slice(0,5),'weapon_motion_tracker']:evolvedIds;
 for(const id of ids.slice(1))assert.ok(equipWeapon(s,id));
 for(const id of new Set(ids.map(id=>WEAPON_DEFS[id].passive)))for(let n=0;n<3;n++)assert.ok(raisePassive(s,id));
 s.p.rank=8;s.evolved=true;for(const w of s.supportWeapons){w.rank=8;w.evolved=true;}
 assert.equal(passiveSlots(s),6);return s;
}
function sixEvolutions(sensor=false){
 const s=maximumKit(sensor);for(const [x,y]of[[110,0],[140,50],[170,-40]]){const e=addEnemy(s,'warrior',s.p.x+x,s.p.y+y);assert.ok(e);e.hp=5000;e.speed=sensor?15:0;}
 let copy=null;const peaks={bullets:0,fire:0,orbit:0,sentries:0},kinds=new Set();
 for(let tick=0;tick<600;tick++){
  if(s.state==='upgrade'){decide(s,BUILDS[0]);if(copy)decide(copy,BUILDS[0]);}
  s.p.hp=s.p.maxHp;if(copy)copy.p.hp=copy.p.maxHp; // Explicit fixture, not a vulnerable probe.
  const input={x:Math.sin(tick/90)*.2,y:0};step(s,input);if(copy)step(copy,input);
  for(const z of s.zones)kinds.add(z.kind);peaks.bullets=Math.max(peaks.bullets,s.bullets.length);peaks.fire=Math.max(peaks.fire,s.zones.filter(z=>z.kind==='fire').length);peaks.orbit=Math.max(peaks.orbit,s.zones.filter(z=>z.kind==='flare_orbit').length);peaks.sentries=Math.max(peaks.sentries,s.sentries.length);
  if(tick===60){const text=serializeRun(s);copy=restoreRun(text);assert.equal(serializeRun(copy),text);}
  if(copy)assert.equal(serializeRun(copy),serializeRun(s));
 }
 assert.ok(peaks.bullets<=1500&&peaks.fire<=12&&peaks.orbit<=3&&peaks.sentries<=2);assert.ok(kinds.has('fire')&&kinds.has('flare_orbit'));
 assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
 return{sensor,seconds:s.tick/TICK,weapons:[s.weaponId,...s.supportWeapons.map(w=>w.weaponId)],passiveSlots:passiveSlots(s),peaks,kinds:[...kinds],interventions:['Six equipped weapons granted at rank8/evolved, six affinities granted rank3','Three durable fixture enemies with5000HP','Hero HP restored every step','No chest reward or transaction assertions'],saveResumeTicks:539};
}
function passives(){
 assert.equal(GENERAL_PASSIVE_IDS.length,13);const rows=[];
 for(const id of GENERAL_PASSIVE_IDS){const s=create(131);s.nextSpawn=1e9;for(let n=0;n<5;n++)assert.ok(raisePassive(s,id));assert.equal(passiveRank(s,id),5);assert.equal(raisePassive(s,id),false);const text=serializeRun(s);assert.equal(serializeRun(restoreRun(text)),text);rows.push(id);}
 for(let start=0;start<GENERAL_PASSIVE_IDS.length;start+=6){const s=create(131),ids=GENERAL_PASSIVE_IDS.slice(start,start+6);for(const id of ids)assert.ok(raisePassive(s,id));assert.equal(passiveSlots(s),ids.length);if(ids.length===6)assert.equal(raisePassive(s,GENERAL_PASSIVE_IDS.find(id=>!ids.includes(id))),false);assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));}
 return{covered:rows,slots:6,maxRank:5,method:'Direct acquisition API fixtures, not earned-in-play progression; general effect tests remain in passives.test.mjs'};
}
function darkM56(){
 const s=create(131,'weapon_m56','mission_extract','marine',{rules:{directives:['panne'],alert:0,daily:''}});s.nextSpawn=1e9;s.evolved=true;
 const e=addEnemy(s,'warrior',s.p.x+350,s.p.y);assert.ok(e);e.speed=0;
 assert.equal(litAt(s,e,(a,b)=>clearLine(s.grid,a,b)),false);assert.ok(distance(s.p,e)>sensingRange(s,410,e,(a,b)=>clearLine(s.grid,a,b)));
 step(s);assert.equal(s.shot,0,'evolved M56 fired beyond dark sensing range');
 s.zones.push({x:e.x,y:e.y,r:36,damage:0,until:s.tick+100,nextTick:s.tick+30,kind:'flare',lightRadius:100});s.p.cooldown=0;step(s);assert.equal(s.shot,1,'lit target did not restore nominal reach');
 const text=serializeRun(s);assert.equal(serializeRun(restoreRun(text)),text);return{darkShotCount:0,litShotCount:1};
}
function timeoutZones(){
 const s=create(131,'weapon_m41a',HUNT_MISSION);for(const id of['weapon_m240','weapon_flare']){equipWeapon(s,id);s.supportWeapons.find(w=>w.weaponId===id).evolved=true;}
 s.tick=HUNT.durationTicks-180;layFireWall(s,10,0,0,()=>true);launchFlareOrbit(s,5,0,()=>true);
 s.zones.find(z=>z.kind==='fire').until=HUNT.durationTicks+30;s.zones.find(z=>z.kind==='flare_orbit').until=HUNT.durationTicks+30;s.tick=HUNT.durationTicks-1;restoreRun(serializeRun(s));step(s);
 assert.equal(s.state,'dead');assert.equal(s.zones.length,2);assert.ok(s.zones.every(z=>z.until>s.tick));const text=serializeRun(s);assert.equal(serializeRun(restoreRun(text)),text);return{expired:4,activePreserved:2,terminalSaveAccepted:true};
}
function structural(mission){
 let s=create(131,'weapon_m41a',mission,'marine'),healed=0,steps=0,upgrades=0,peak=0;const interventions=[],checkpoints=[];
 const tick=input=>{if(s.state==='upgrade'){decide(s,BUILDS[0]);upgrades++;}healed+=s.p.maxHp-s.p.hp;s.p.hp=s.p.maxHp;const before=s.tick;step(s,input);if(s.tick!==before)steps++;peak=Math.max(peak,s.enemies.length);};
 const place=(point,reason)=>{Object.assign(s.p,{x:point.x,y:point.y});interventions.push({tick:s.tick,kind:'player_placement',reason});};
 if(mission===HUNT_MISSION){place(NEST.call,'Start eight-minute lift defense at actual call console');tick({interact:true});assert.equal(s.queen.phase,'defense');}
 const target=mission===HUNT_MISSION?s.queen.phaseAt+NEST.ruptureTicks:1800*TICK;
 while(s.tick<target&&s.state!=='dead'){
  tick(botInput(s));
  if(s.tick%(120*TICK)===0){const text=serializeRun(s);assert.equal(serializeRun(restoreRun(text)),text);checkpoints.push(s.tick/TICK);console.error(mission+' structural checkpoint '+s.tick/TICK+'s');}
 }
 assert.equal(s.state==='dead',false);if(s.state==='upgrade'){decide(s,BUILDS[0]);upgrades++;}
 const boss=mission===HUNT_MISSION?s.enemies.find(e=>e.type==='queen'):s.enemies.find(e=>e.finalElite);
 if(!s.bossDefeated){assert.ok(boss,'expected boss missing');s.bullets.push({x:boss.x,y:boss.y,vx:0,vy:0,damage:100000,life:2});interventions.push({tick:s.tick,kind:'lethal_projectile_fixture',target:boss.type,damage:100000});tick({});}
 assert.ok(s.bossDefeated);
 place(mission===HUNT_MISSION?NEST.breaker:s.terminal,'Exercise real relay/safety interaction');tick({interact:true});assert.ok(s.terminal.activated);if(mission===HUNT_MISSION)assert.ok(s.queen.freed);
 interventions.push({tick:s.tick,kind:'isolate_terminal_hold',removedEnemies:s.enemies.length,removedShots:s.enemyShots.length,removedAcid:s.acid.length,reason:'Separate extraction-state fixture after the continuous horde; not a combat-defense validation'});
 s.enemies=[];s.enemyShots=[];s.acid=[];s.ventAlerts=[];s.nextSpawn=1e9;
 place(s.exit,'Exercise actual30-second extraction hold');tick({interact:true});assert.ok(s.extractionHold>=0);
 const holdAt=s.tick;let resumed=false;
 for(let n=0;n<EXTRACTION_HOLD.ticks+20&&s.state!=='won';n++){
  tick({});if(!resumed&&s.extractionHold>=EXTRACTION_HOLD.ticks/2){const text=serializeRun(s);s=restoreRun(text);assert.equal(serializeRun(s),text);resumed=true;}
 }
 assert.equal(s.state,'won');assert.ok(s.tick-holdAt>=EXTRACTION_HOLD.ticks);const text=serializeRun(s);assert.equal(serializeRun(restoreRun(text)),text);
 return{mission,seconds:s.tick/TICK,simulatedSteps:steps,continuousBeforeFixtureCompletionSeconds:target/TICK,state:s.state,upgrades,level:s.p.level,kills:s.kills,peakEnemies:peak,healingInjected:healed,bossDefeated:s.bossDefeated,terminalActivated:s.terminal.activated,extractionHold:s.extractionHold,extractionHoldElapsed:s.tick-holdAt,holdResumed:resumed,checkpoints,interventions,method:'Every tick before completion is simulated, no time jump; hero HP restored each tick. Explicit player placements and, if needed, a lethal boss projectile are fixture interventions, not a vulnerable run or a human boss fight.'};
}
if(['all','fixtures'].includes(PHASE)){
 check('Six simultaneous evolutions, load/caps/save',()=>sixEvolutions(false));
 check('Five evolutions plus real tracker, light/save compatibility',()=>sixEvolutions(true));
 check('Thirteen general passives, five ranks and six slots',passives);
 check('Evolved M56 obeys dark per-target reach',darkM56);
 check('Chasse timeout fire/orbit expiry terminal save',timeoutZones);
}
if(['all','replays'].includes(PHASE))for(const seed of[13131,21050])for(const build of BUILDS){
 check('Paired30/60 '+seed+'/'+build.id,()=>{const fps30=replay(seed,build,30),fps60=replay(seed,build,60);assert.equal(fps30.hash,fps60.hash);const row={seed,build:build.id,fps30,fps60};report.replays.push(row);return row;});
 const row=vulnerable(seed,build);report.vulnerable.push(row);console.error('vulnerable '+seed+'/'+build.id+': '+row.seconds+'s '+row.state);
}
if(['all','structural'].includes(PHASE))for(const mission of[HUNT_MISSION,'mission_survival']){const row=check('Continuous structural workflow '+mission,()=>structural(mission));if(row)report.structural.push(row);}
report.sourceHashesAfter=sources();report.changedDuringExecution=sourcePaths.filter(p=>report.sourceHashesBefore[p]!==report.sourceHashesAfter[p]);
console.log(JSON.stringify(report,null,2));
