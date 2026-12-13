import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create,step,choose,addEnemy,snapshot,ELITE_TIMES,TICK,DURATION,MISSION_DEFS,enemyCap,canExtract,raisePassive} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {ROSTER_IDS,ALL_ROSTER_IDS,ROSTER_BY_ID,ROSTER_STATS,filmTypes,FILM_MISSIONS} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";
import {lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {lot3ArchiveType} from "./contenu-lot3-v142.mjs";
import {lot4ArchiveType} from "./contenu-lot4-v143.mjs";
import {heroDamageFactor} from "./heroes.mjs";
import {defensiveTerrainFactor} from "./passives.mjs";
import {selectTacticalTarget} from "./tactical-targeting.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {drawRadar} from "./radar.mjs";
import {setContextProjection} from "./mission-projection.mjs";
import {beginWorld,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadleyHorde,chooseHorde} from "./world-horde.mjs";
import {V148_ARCHIVE,V148_ENEMIES,V148_IDS,V148_GUARDIAN,V148_CHESTBURSTER,V148_TITAN,V148_HORDE_IDS,V148_ACTIVE_HORDE,v148ArchiveType,v148BossType,v148ArtReady,
  v148TitanOncePerRun,v148TitanStateValid,v148StateValid,v148Registry} from "./contenu-v148.mjs";

const quiet = (seed=148, weapon="weapon_m41a", crew) => {
  const s=create(seed,weapon,V148_ARCHIVE.mission,crew);
  s.nextSpawn=1e9;s.p.reload=1e9;
  return s;
};
const runToBoss = s => {
  s.tick=V148_ARCHIVE.titanAt*TICK-1;s.eliteMilestones=[...ELITE_TIMES];step(s);
  return s.enemies.find(e=>e.finalElite===true);
};
const resolveChoices = s => {if(s.state==="upgrade")assert.ok(choose(s,s.offers[0]));};
const killWithBullet = (s,e) => {
  Object.assign(e,{x:s.p.x+80,y:s.p.y,hp:1});
  s.bullets.push({x:e.x,y:e.y,vx:0,vy:0,damage:100,life:3});step(s);
  assert.ok(e.dead,"the real damage path killed the target");
};

test("V148 adds source-specific identities without aliasing or changing historical registers",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/content-named-profiles.v148.json",import.meta.url),"utf8"));
  assert.deepEqual(data,JSON.parse(JSON.stringify(v148Registry())));
  assert.deepEqual(V148_IDS,["fr_dd_guardian","fr_dd_chestburster","fr_dd_titan"]);
  for(const entry of V148_ENEMIES){
    assert.ok(!ROSTER_IDS.includes(entry.id)&&!ALL_ROSTER_IDS.includes(entry.id));
    assert.equal(ROSTER_BY_ID[entry.id],entry);
    assert.equal(ROSTER_STATS[entry.id].archetype,entry.archetype);
    assert.equal(entry.source,"G23");assert.equal(entry.canon,"licensed_game");
    assert.equal(entry.gameplayStatus,"ADAPTED_GAMEPLAY");
    assert.equal(entry.biologicalCasteClaim,false);assert.equal(entry.retailMovesetCertified,false);
    assert.equal(entry.metricScaleCertified,false);assert.equal(entry.productionReady,false);
  }
  assert.equal(ROSTER_BY_ID[V148_GUARDIAN].family,"human");
  assert.equal(ROSTER_BY_ID.fr_fte_synth_guardian.family,"synthetic");
  assert.equal(ROSTER_BY_ID[V148_TITAN].identityKind,"named_boss_individual");
  assert.equal(ROSTER_BY_ID[V148_TITAN].visualStatus,"REFERENCE_READY_GENERATION_BLOCKED");
  assert.equal(ROSTER_BY_ID[V148_TITAN].art_ready,false);
  assert.deepEqual(ROSTER_BY_ID[V148_TITAN].availableExports,[]);
  assert.equal(v148ArtReady(V148_TITAN),false);assert.equal(v148ArtReady(V148_GUARDIAN),true);
  assert.equal(data.presence.titan.active,false);assert.equal(data.presence.guardian.active,true);
  assert.deepEqual(data.presence.horde.active,V148_ACTIVE_HORDE);
  assert.equal(ROSTER_BY_ID[V148_CHESTBURSTER].identityKind,"life_stage_variant");
  assert.equal(ROSTER_BY_ID[V148_CHESTBURSTER].sourceUrl,"https://tomycurti.artstation.com/projects/zPLvr6");
  assert.equal(ROSTER_BY_ID[V148_CHESTBURSTER].biologicalCasteClaim,false);
  assert.deepEqual(ROSTER_BY_ID[V148_GUARDIAN].requiredExports,["topdown","three-quarter"]);
  assert.deepEqual(ROSTER_BY_ID[V148_CHESTBURSTER].requiredExports,["three-quarter"]);
  assert.deepEqual(ROSTER_BY_ID[V148_CHESTBURSTER].availableExports,["three-quarter"]);
  assert.deepEqual(ROSTER_BY_ID[V148_TITAN].requiredExports,["topdown","three-quarter"]);
  assert.equal(ROSTER_BY_ID[V148_CHESTBURSTER].projectionCoverage,"partial");
  assert.equal(data.presence.chestburster.active,true);assert.equal(data.cameraAffectsSpawns,false);
  for(const id of ["fr_f79_chestburster","fr_f97_chestburster","fr_c17_chestburster","fr_f24_chestburster"]){
    assert.ok(ROSTER_BY_ID[id]);assert.notEqual(ROSTER_BY_ID[V148_CHESTBURSTER],ROSTER_BY_ID[id]);
    assert.notEqual(ROSTER_BY_ID[V148_CHESTBURSTER].source,ROSTER_BY_ID[id].source);
  }
  assert.equal(v148BossType(V148_ARCHIVE.mission),"elite");
  assert.equal(new Set(Object.values(ROSTER_BY_ID).map(e=>e.id)).size,Object.keys(ROSTER_BY_ID).length);
});

test("all V148 profiles are rejected outside Archives, including all film and Hadley missions",()=>{
  for(const [id,mission] of Object.entries(MISSION_DEFS)){
    if(id===V148_ARCHIVE.mission)continue;
    const s=create(148,mission.starter??starterWeapon(id),id);
    const before=[s.nextId,s.rng,s.bossSpawned,s.enemies.length];
    for(const type of V148_IDS)assert.equal(addEnemy(s,type,s.p.x,s.p.y),null,id+" "+type);
    assert.deepEqual([s.nextId,s.rng,s.bossSpawned,s.enemies.length],before);
  }
  for(const id of FILM_MISSIONS)for(const type of V148_IDS)assert.equal(filmTypes(id).has(type),false,id);
});

test("Guardian and the larva share the existing archive interval only when art-ready; Titan never enters the pool",()=>{
  const {mission,guardianFrom,bandFrom,bandTo}=V148_ARCHIVE;
  for(const band of [0,.03,.15,.4,bandFrom-.00001,bandTo,.55,.67,.75,.9])
    assert.equal(v148ArchiveType(mission,.5,band,guardianFrom),null,String(band));
  assert.equal(v148ArchiveType(mission,.5,bandFrom,guardianFrom-1),null);
  assert.equal(v148ArchiveType("mission_survival",.5,bandFrom,guardianFrom),null);
  assert.deepEqual(V148_HORDE_IDS,[V148_GUARDIAN,V148_CHESTBURSTER]);
  assert.deepEqual(V148_ACTIVE_HORDE,V148_HORDE_IDS.filter(v148ArtReady));
  const counts=new Map();
  for(let n=0;n<100;n++){
    const type=v148ArchiveType(mission,n/100,bandFrom,guardianFrom);
    assert.ok(v148ArtReady(type));assert.notEqual(type,V148_TITAN);
    counts.set(type,(counts.get(type)??0)+1);
  }
  assert.deepEqual([...counts.keys()],V148_ACTIVE_HORDE);
  for(const count of counts.values())assert.equal(count,100/V148_ACTIVE_HORDE.length);
  for(const band of [bandFrom,(bandFrom+bandTo)/2])
    for(const old of [lot2ArchiveType,lot3ArchiveType,lot4ArchiveType])assert.equal(old(mission,.5,band,9999),null);
});

test("Chestburster DD uses its real 3/4 minimum export and exercises small-scale contact, acid death and save/resume",()=>{
  const def=ROSTER_BY_ID[V148_CHESTBURSTER],s=quiet();
  assert.deepEqual([def.family,def.archetype,def.hp,def.r,def.speed,def.damage,def.xp],["xeno","swarm",10,6,110,3,1]);
  assert.equal(def.gameplayStatus,"ADAPTED_GAMEPLAY");
  assert.equal(v148ArtReady(V148_CHESTBURSTER),true);
  assert.equal(def.availableExports.includes("topdown"),false,"no fabricated overhead export is advertised");
  const larva=addEnemy(s,V148_CHESTBURSTER,s.p.x+70,s.p.y);
  assert.ok(larva);assert.equal(larva.r,6);
  const initialHp=s.p.hp,initialDistance=Math.hypot(larva.x-s.p.x,larva.y-s.p.y);
  let hurt=false;
  for(let n=0;n<120&&!hurt;n++){step(s);hurt=s.p.hp<initialHp;}
  assert.ok(hurt,"the real swarm contact attack acts in the Archives");
  assert.ok(Math.hypot(larva.x-s.p.x,larva.y-s.p.y)<initialDistance);
  const restored=restoreRun(serializeRun(s));
  assert.equal(restored.enemies[0].type,V148_CHESTBURSTER);assert.equal(restored.enemies[0].r,6);
  for(let n=0;n<60;n++){step(s);step(restored);}
  assert.equal(serializeRun(restored),serializeRun(s));
  s.acid=[];killWithBullet(s,larva);
  assert.equal(s.acid.length,1);assert.ok(s.stats.kinds.includes(V148_CHESTBURSTER));
  assert.ok(!s.stats.kinds.some(id=>id!==V148_CHESTBURSTER&&id.includes("chestburster")));
});

test("the actual Archives director selects Guardian and Chestburster with identical contacts across camera changes and resume",()=>{
  const a=quiet(148);a.tick=300*TICK;a.nextSpawn=a.tick;a.eliteMilestones=[...ELITE_TIMES];
  a.bossSpawned=true;a.bossDefeated=true;
  a.viewProjection="topdown";
  const b=restoreRun(serializeRun(a)),seen=new Set();
  b.viewProjection="three-quarter";
  assert.deepEqual(V148_ACTIVE_HORDE,[V148_GUARDIAN,V148_CHESTBURSTER]);
  for(let n=0;n<240*TICK&&seen.size<V148_ACTIVE_HORDE.length;n++){
    if(n%120===0){a.viewProjection=a.viewProjection==="topdown"?"three-quarter":"topdown";b.viewProjection=b.viewProjection==="topdown"?"three-quarter":"topdown";}
    step(a);step(b);
    for(const enemy of a.enemies)if(V148_HORDE_IDS.includes(enemy.type))seen.add(enemy.type);
    assert.equal(a.rng,b.rng);
    assert.deepEqual(a.enemies,b.enemies);
    a.enemies=[];b.enemies=[];
  }
  assert.deepEqual([...seen].sort(),[...V148_ACTIVE_HORDE].sort());
  assert.equal(snapshot(a),snapshot(b));
  assert.equal(restoreRun(serializeRun(a)).viewProjection,a.viewProjection);
  assert.equal(restoreRun(serializeRun(b)).viewProjection,b.viewProjection);
});

test("the actual Archives director can produce Guardian and his death creates no xenomorph acid",()=>{
  const s=quiet(148);s.tick=300*TICK;s.nextSpawn=s.tick;s.eliteMilestones=[...ELITE_TIMES];
  s.bossSpawned=true;s.bossDefeated=true; // an older run whose generic leader has already been defeated
  let guardian=null;
  for(let i=0;i<180*TICK&&!guardian;i++){
    step(s);guardian=s.enemies.find(e=>e.type===V148_GUARDIAN);
    if(!guardian)s.enemies=[];
  }
  assert.ok(guardian,"seed 148 reaches the new interval in a running Archives simulation");
  assert.equal(guardian.family,"human");assert.equal(guardian.archetype,"brute");
  assert.ok(!s.enemies.some(e=>e.type===V148_TITAN));
  s.nextSpawn=1e9;s.enemies=[guardian];s.acid=[];
  killWithBullet(s,guardian);
  assert.equal(s.acid.length,0);assert.ok(s.stats.kinds.includes(V148_GUARDIAN));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

test("the actual Archives final leader remains generic while Titan exports are unavailable",()=>{
  const s=quiet(27);s.tick=V148_ARCHIVE.titanAt*TICK-2;s.eliteMilestones=[...ELITE_TIMES];
  step(s);assert.equal(s.bossSpawned,false);assert.equal(s.enemies.length,0);
  step(s);
  const boss=s.enemies.find(e=>e.type==="elite");
  assert.ok(boss);assert.equal(boss.hp,220);assert.equal(boss.finalElite,true);assert.equal(s.bossSpawned,true);
  assert.equal(s.enemies.filter(e=>e.finalElite===true).length,1);
  assert.equal(addEnemy(s,V148_TITAN,s.p.x+100,s.p.y),null);
  const restored=restoreRun(serializeRun(s));
  for(let i=0;i<120;i++){step(s);step(restored);}
  assert.equal(serializeRun(restored),serializeRun(s));
  assert.equal(restored.enemies.filter(e=>e.type===V148_TITAN).length,0);
  killWithBullet(s,boss);
  assert.equal(s.bossDefeated,true);assert.equal(s.bossSpawned,true);
  assert.equal(s.stats.elites,1);assert.equal(s.chests.filter(c=>c.kind==="boss").length,1);
  assert.equal(addEnemy(s,V148_TITAN,s.p.x+100,s.p.y),null);
  const deadBack=restoreRun(serializeRun(s));
  assert.equal(addEnemy(deadBack,V148_TITAN,deadBack.p.x+100,deadBack.p.y),null);
  deadBack.tick=DURATION*TICK;deadBack.terminal.activated=true;
  for(const cache of deadBack.cacheTerminals.slice(0,2))cache.claimed=true;
  assert.equal(canExtract(deadBack),true,"the historical boss still satisfies the Archives extraction objective");
  for(let i=0;i<300;i++){resolveChoices(deadBack);step(deadBack);}
  assert.ok(!deadBack.enemies.some(e=>e.type===V148_TITAN));
});

test("the prepared uniqueness helpers retain the once-per-run contract without enabling production spawn",()=>{
  const empty={missionId:V148_ARCHIVE.mission,enemies:[],bossSpawned:false,bossDefeated:false,stats:{kinds:[]}};
  assert.equal(v148TitanOncePerRun(empty),true);
  const live={...empty,bossSpawned:true,enemies:[{type:V148_TITAN,finalElite:true}]};
  assert.equal(v148TitanOncePerRun(live),false);assert.equal(v148TitanStateValid(live),true);
  assert.equal(v148StateValid(live),false,"art availability remains a separate production gate");
  assert.equal(v148TitanStateValid({...live,enemies:[...live.enemies,...live.enemies]}),false);
  assert.equal(v148TitanStateValid({...live,bossSpawned:false}),false);
  assert.equal(v148TitanStateValid({...live,bossDefeated:true}),false);
  assert.equal(v148TitanStateValid({...live,enemies:[{type:V148_TITAN,finalElite:false}]}),false);
  const dead={...empty,bossSpawned:true,bossDefeated:true,stats:{kinds:[V148_TITAN]}};
  assert.equal(v148TitanStateValid(dead),true);assert.equal(v148TitanOncePerRun(dead),false);
  assert.equal(v148TitanOncePerRun(JSON.parse(JSON.stringify(dead))),false,"the persistent flag survives serialization");
  assert.equal(v148TitanStateValid({...dead,bossSpawned:false}),false);
  assert.equal(v148TitanOncePerRun({...empty,missionId:"mission_survival"}),false);
  const real=quiet();const before=[real.nextId,real.rng,real.bossSpawned,real.enemies.length];
  assert.equal(addEnemy(real,V148_TITAN,real.p.x+180,real.p.y),null);
  assert.deepEqual([real.nextId,real.rng,real.bossSpawned,real.enemies.length],before);
});

test("blocked Titan never consumes state, and a full horde still reserves the historical final boss slot",()=>{
  const s=quiet();const before=[s.nextId,s.rng,s.bossSpawned];
  assert.equal(addEnemy(s,V148_TITAN,-100,-100),null);
  assert.deepEqual([s.nextId,s.rng,s.bossSpawned],before);
  for(let n=0;n<enemyCap(s.missionId);n++)assert.ok(addEnemy(s,V148_GUARDIAN,s.p.x+100,s.p.y));
  assert.equal(addEnemy(s,V148_TITAN,s.p.x+180,s.p.y),null);
  assert.equal(s.bossSpawned,false);
  const boss=runToBoss(s);
  assert.ok(boss);assert.equal(boss.type,"elite");assert.equal(s.enemies.length,enemyCap(s.missionId));
  assert.equal(s.enemies.filter(e=>e.type===V148_TITAN).length,0);
  assert.equal(s.kills,0,"freeing a boss slot does not award a kill");
  assert.ok(restoreRun(serializeRun(s)));
});

test("pre-V148 final leaders stay intact across restore, with no second named boss",()=>{
  for(const defeated of [false,true]){
    const s=quiet(71);s.tick=301*TICK;s.eliteMilestones=[...ELITE_TIMES];s.bossSpawned=true;
    if(defeated)s.bossDefeated=true;
    else {const elite=addEnemy(s,"elite",s.p.x+100,s.p.y);elite.finalElite=true;}
    const back=restoreRun(serializeRun(s));
    assert.equal(serializeRun(back),serializeRun(s));
    assert.equal(addEnemy(back,V148_TITAN,back.p.x+180,back.p.y),null);
    for(let i=0;i<120;i++)step(back);
    assert.ok(!back.enemies.some(e=>e.type===V148_TITAN));
  }
});

test("production saves reject unavailable Titan even with coherent stats, and Guardian cannot cross missions",()=>{
  const s=quiet();assert.ok(runToBoss(s));const doc=JSON.parse(serializeRun(s));
  const prepared={...ROSTER_STATS[V148_TITAN],id:doc.run.nextId++,type:V148_TITAN,
    x:s.p.x+180,y:s.p.y,nextHit:0,hatch:0,rWindup:0,rTicks:0,rAngle:0,rReady:0,finalElite:true};
  doc.run.enemies=[prepared];
  assert.equal(v148TitanStateValid(doc.run),true,"prepared contract alone would accept the state");
  assert.throws(()=>restoreRun(JSON.stringify(doc)),/Dark Descent/);
  const outside=quiet();const guardian=addEnemy(outside,V148_GUARDIAN,outside.p.x+100,outside.p.y);
  const other=JSON.parse(serializeRun(create(148,starterWeapon("mission_survival_f97"),"mission_survival_f97")));
  other.run.enemies=[guardian];other.run.nextId=guardian.id+1;
  assert.throws(()=>restoreRun(JSON.stringify(other)),/Dark Descent/);
  const dead=JSON.parse(serializeRun(s));dead.run.enemies=[];dead.run.bossDefeated=true;
  dead.run.stats.kinds=[V148_TITAN];dead.run.kills=1;
  assert.throws(()=>restoreRun(JSON.stringify(dead)),/Dark Descent/);
});

test("prepared named final-leader modifiers retain elite bonuses without bypassing spawn availability",()=>{
  const s=quiet(148,"weapon_m56","jenette_vasquez");
  const titan={...ROSTER_STATS[V148_TITAN],type:V148_TITAN,id:999,x:s.p.x+180,y:s.p.y,finalElite:true};
  const guardian=addEnemy(s,V148_GUARDIAN,s.p.x+170,s.p.y);
  assert.equal(heroDamageFactor(s,titan,s.p),1.15);assert.equal(heroDamageFactor(s,guardian,s.p),1);
  assert.ok(raisePassive(s,"passive_terrain"));
  s.sentries.push({x:titan.x,y:titan.y,ammo:10,expires:1000});
  assert.equal(defensiveTerrainFactor(s,titan),1);assert.equal(defensiveTerrainFactor(s,guardian),.95);
  assert.equal(selectTacticalTarget(s.p,{},[guardian,titan],s.tick,{marked:e=>e===titan}),titan);
  assert.ok(!s.enemies.some(e=>e.type===V148_TITAN));
});

test("prepared named final-leader art draws an upright exact-HP meter, a ground ring and an elite radar echo",()=>{
  const titan={...ROSTER_STATS[V148_TITAN],type:V148_TITAN,id:7,x:100,y:100,hp:160,finalElite:true};
  for(const projection of ["topdown","three-quarter"]){
    let rotation=0;const stack=[],rects=[],ellipses=[];
    const ctx=new Proxy({
      canvas:{width:800},save(){stack.push(rotation);},restore(){rotation=stack.pop();},
      rotate(angle){rotation+=angle;},
      fillRect(...args){rects.push({args,rotation,color:this.fillStyle});},
      ellipse(...args){ellipses.push(args);}
    },{get(target,key){return key in target?target[key]:()=>{};}});
    setContextProjection(ctx,projection);
    assert.ok(drawFranchiseEnemy(ctx,titan,{x:20,y:20},0));
    const meter=rects.filter(r=>r.color==="#c57c78");
    assert.equal(meter.length,1);assert.equal(meter[0].args[2],24,"160 / 320 fills exactly half of 48 pixels");
    assert.deepEqual(meter[0].args.slice(0,2),[titan.x-24,titan.y-titan.r*2.2],"the meter stays anchored above this actor");
    assert.equal(meter[0].rotation,0,"the health meter never inherits body heading");
    assert.ok(ellipses.some(args=>args[0]===100&&args[1]===100&&args[2]===titan.r*1.6));
  }
  const run=quiet();const fills=[];
  const ctx=new Proxy({canvas:{width:800},fill(){fills.push(this.fillStyle);}},{get(target,key){return key in target?target[key]:()=>{};}});
  const scan={available:true,active:true,range:500,darkRange:500,contacts:[{id:7,type:V148_TITAN,side:10,forward:80}]};
  drawRadar(ctx,{...run,enemies:[titan]},{complete:false,naturalWidth:0},scan,true);
  assert.ok(fills.includes("#ff997a"),"finalElite is read from the matching live actor for the radar color");
  assert.equal(addEnemy(run,V148_TITAN,run.p.x+180,run.p.y),null,"render preparation cannot activate the blocked enemy");
});

test("Hadley expedition keeps its existing creature kinds and rejects either new profile in its saves",()=>{
  const s=beginWorld(hadleyHorde);
  for(let i=0;i<25*TICK;i++){
    if(s.horde.offers.length)chooseHorde(s,0);s.hp=100;stepWorld(hadleyHorde,s,{},1/TICK);
  }
  assert.ok(s.horde.enemies.length>0);
  assert.ok(s.horde.enemies.every(e=>["warrior","hugger","elite"].includes(e.kind)));
  for(const type of V148_IDS){
    const bad=JSON.parse(encodeWorld(s));bad.horde.enemies[0].kind=type;
    assert.equal(decodeWorld(JSON.stringify(bad),hadleyHorde),null);
  }
});
