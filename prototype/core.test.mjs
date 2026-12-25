import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";
import {create,step,choose,layout,field,center,COLS,TILE,move,fits,clearLine,addEnemy,addHatchlingCluster,snapshot,IDS,TICK,DURATION,deploy,evolve,toggleDoor,DOOR_DEFS,doorCenter,rebuildNav,pathClear,WEAPON_DEFS,ELITE_TIMES,PASSIVE_IDS,passiveSlots,passiveRank,equipWeapon,raisePassive,upgradeOffers,MISSION_DEFS,CACHE_DEFS,interactCache,cacheCount,canExtract,FLOODED_ZONES,COOLANT_BANKS,HEAT_ZONES,FREIGHT_STACKS,VENT_NODES,TUNNEL_NODES,SCAFFOLD_POSTS,RAIL_TRACKS,HULL_HATCH,inFloodZone,inCoolantBank,inHeatZone,nearFreight,isEnemyConcealed} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {eligibleEvolutions} from "./core.mjs";
const at=(x,y)=>y*COLS+x;
// The dedicated hold suite exercises all 1800 ticks; these cases test the objective gates.
const finishHold=s=>{assert.equal(s.extractionHold,0);if(s.state==="upgrade")assert(choose(s,s.offers[0]));s.extractionHold=1799;step(s);};
const read=f=>JSON.parse(fs.readFileSync(new URL("../data/"+f+".json",import.meta.url),"utf8"));
test("prototype IDs resolve to Bible definitions",()=>{for(const [file,id] of [["characters",IDS.hero],["weapons",IDS.weapon],["stages",IDS.stage],["enemies",IDS.warrior],["enemies",IDS.hugger],["enemies",IDS.egg]])assert(read(file)[file].some(r=>r.id===id));assert(read("skills").passives.some(r=>r.id===IDS.passive));});
test("all six rooms connected and extraction reachable",()=>{const g=layout(),d=field(g,at(7,21));for(const [x,y] of [[7,21],[25,7],[25,25],[42,25],[57,20],[25,38]])assert(d[at(x,y)]>=0);});
test("wall collision and line of sight",()=>{const g=layout(),e={...center(2,14),r:10};move(g,e,-20,0);assert(fits(g,e.x,e.y,e.r));assert(!clearLine(g,center(7,14),center(25,7)));});
test("fixed tick seed determinism",()=>{const a=create(13),b=create(13);for(let i=0;i<800;i++){const input={x:i<100?1:0,y:0};step(a,input);step(b,input);if(a.state==="upgrade"){choose(a,a.offers[0]);choose(b,b.offers[0]);}}assert.equal(snapshot(a),snapshot(b));});
test("pause freezes all simulation",()=>{const s=create();s.paused=true;const before=snapshot(s);for(let i=0;i<60;i++)step(s,{x:1});assert.equal(snapshot(s),before);});
test("automatic shot and reload",()=>{const s=create();s.nextSpawn=99999;addEnemy(s,"warrior",s.p.x+80,s.p.y);step(s);assert.equal(s.p.ammo,98);assert(s.bullets.length>0);step(s,{reload:true});assert(s.p.reload>0);for(let i=0;i<150;i++)step(s);assert(s.p.reload===0);assert(s.p.ammo>=98);});
test("XP choice pauses and applies upgrade",()=>{const s=create();s.nextSpawn=99999;s.drops.push({x:s.p.x,y:s.p.y,xp:8});step(s);assert.equal(s.state,"upgrade");assert.equal(s.p.level,2);const t=s.tick;step(s);assert.equal(s.tick,t);assert(choose(s,"damage"));assert.equal(s.p.rank,2);assert.equal(s.state,"run");});
test("egg opens after sustained nearby trigger",()=>{const s=create();s.nextSpawn=99999;s.p.reload=999;const e=addEnemy(s,"egg",s.p.x+60,s.p.y);assert(e);for(let i=0;i<75;i++)step(s);assert(s.enemies.some(e=>e.type==="hugger"));assert(!s.enemies.some(e=>e.type==="egg"));});
test("acid causes damage with cooldown",()=>{const s=create();s.nextSpawn=99999;s.acid.push({x:s.p.x,y:s.p.y,r:25,until:120});for(let i=0;i<40;i++)step(s);assert.equal(s.p.hp,97);});
test("extraction requires time, elite and proximity",()=>{const s=create();s.nextSpawn=999999;s.bossSpawned=true;s.bossDefeated=false;s.tick=DURATION*TICK;s.p.x=s.exit.x;s.p.y=s.exit.y;step(s,{interact:true});assert.equal(s.state,"run");s.bossDefeated=true;step(s,{interact:true});assert.equal(s.state,"run");s.terminal.activated=true;step(s,{interact:true});assert.equal(s.state,"run");finishHold(s);assert.equal(s.state,"won");});
test("director spawns away from player and within navigable map",()=>{const s=create(19);for(let i=0;i<60;i++)step(s);assert(s.enemies.length);for(const e of s.enemies){assert(fits(s.grid,e.x,e.y,e.r));assert(Math.hypot(e.x-s.p.x,e.y-s.p.y)>320);}});

test("terminal is local and activates only on interaction",()=>{const s=create();s.nextSpawn=999999;step(s,{interact:true});assert(!s.terminal.activated);Object.assign(s.p,{x:s.terminal.x,y:s.terminal.y});step(s,{interact:true});assert(s.terminal.activated);});
test("sentry has deployment cooldown and finite ammo",()=>{const s=create();s.nextSpawn=999999;s.p.reload=999;assert(deploy(s));assert(!deploy(s));const t=s.sentries[0];addEnemy(s,"warrior",s.p.x+80,s.p.y);step(s);assert.equal(t.ammo,44);assert(s.bullets.length);t.ammo=0;step(s);assert.equal(s.sentries.length,0);});
test("evolution eligibility requires weapon rank 8 and cadence rank 3; its local chest consumes once",()=>{const s=create();assert.deepEqual(eligibleEvolutions(s),[]);s.p.rank=8;s.p.cadence=2;assert.deepEqual(eligibleEvolutions(s),[]);s.p.cadence=3;assert.deepEqual(eligibleEvolutions(s),[s.weaponId]);s.chests.push({x:s.p.x+100,y:s.p.y});assert(!evolve(s));s.chests[0].x=s.p.x;assert(evolve(s));assert(s.evolved);assert.equal(s.chests.length,0);assert(!evolve(s));});
test("evolved shot spawns three distinct projectiles",()=>{const s=create();s.nextSpawn=999999;s.evolved=true;addEnemy(s,"warrior",s.p.x+110,s.p.y);step(s);assert.equal(s.bullets.length,3);assert.equal(s.p.ammo,98);assert.equal(new Set(s.bullets.map(b=>b.vy)).size,3);});

test("bulkhead blocks sight and movement, then reopens locally",()=>{const s=create();s.nextSpawn=999999;const def=DOOR_DEFS[0],c=doorCenter(def);Object.assign(s.p,{x:c.x-48,y:c.y});assert(toggleDoor(s,def.id));assert(!s.doors[def.id]);assert(!clearLine(s.grid,s.p,{x:c.x+48,y:c.y}));assert(!fits(s.grid,c.x,c.y,10));assert(toggleDoor(s,def.id));assert(clearLine(s.grid,s.p,{x:c.x+48,y:c.y}));});
test("bulkhead refuses remote operation and crushing actors",()=>{const s=create();const def=DOOR_DEFS[0],c=doorCenter(def);assert(!toggleDoor(s,def.id));Object.assign(s.p,c);assert(!toggleDoor(s,def.id));s.p.x-=48;assert(addEnemy(s,"warrior",c.x,c.y));assert(!toggleDoor(s,def.id));});
test("large actor routing accounts for width at corners",()=>{const s=create();s.nextSpawn=999999;s.p.reload=999999;s.bossSpawned=true;const c=center(31,10),e=addEnemy(s,"elite",c.x,c.y);assert(e);rebuildNav(s);const original=Math.hypot(e.x-s.p.x,e.y-s.p.y);for(let i=0;i<1600&&Math.hypot(e.x-s.p.x,e.y-s.p.y)>45;i++){step(s);assert(fits(s.grid,e.x,e.y,e.r));}assert(Math.hypot(e.x-s.p.x,e.y-s.p.y)<Math.min(100,original/3));});
test("versioned save preserves open and closed doors, objectives, RNG and upgrade state",()=>{const s=create(33);const def=DOOR_DEFS[0],c=doorCenter(def);Object.assign(s.p,{x:c.x-48,y:c.y});assert(toggleDoor(s,def.id));s.terminal.activated=true;s.p.rank=3;s.p.xp=10;s.state="upgrade";s.offers=["damage","heal"];s.tick=380;s.deployReady=400;const restored=restoreRun(serializeRun(s));assert.equal(serializeRun(restored),serializeRun(s));assert(!restored.doors[def.id]);assert(!fits(restored.grid,c.x,c.y,10));assert(choose(restored,"damage"));assert.equal(restored.p.rank,4);});
test("restored run continues deterministically",()=>{const a=create(71);for(let i=0;i<100;i++)step(a,{x:1});const b=restoreRun(serializeRun(a));for(let i=0;i<450;i++){const input={x:i<100?1:0,y:0};step(a,input);step(b,input);if(a.state==="upgrade"){choose(a,a.offers[0]);choose(b,b.offers[0]);}}assert.equal(serializeRun(a),serializeRun(b));});
test("corrupt or incompatible save is rejected",()=>{const s=create();const d=JSON.parse(serializeRun(s));assert.throws(()=>restoreRun("not JSON"));assert.throws(()=>restoreRun(JSON.stringify({...d,schemaVersion:99})));delete d.run.doors;assert.throws(()=>restoreRun(JSON.stringify(d)));const b=JSON.parse(serializeRun(s));b.run.p.x=-99;assert.throws(()=>restoreRun(JSON.stringify(b)));});

test("each playable weapon and its recipe resolve against the base Bible or the Romulus supplement",()=>{
  const romulus=read("rain-carradine.v120");
  const arsenal=[...read("franchise-arsenal.v125").weapons,...read("content-armes.v142").weapons,...read("content-lot2.v142").armes.entries,...read("content-lot3.v142").armes.entries,...read("content-lot4.v143").armes.entries];
  const weapons=[...read("weapons").weapons,romulus.weapon,...arsenal];
  const skills=read("skills"),passives=[...skills.passives,romulus.passive],recipes=[...skills.evolutions,romulus.evolution,...arsenal.map(w=>w.evolution)];
  assert.deepEqual(new Set(Object.keys(WEAPON_DEFS)),new Set(weapons.map(w=>w.id)));
  for(const [id,w] of Object.entries(WEAPON_DEFS)){
    assert(weapons.some(x=>x.id===id&&x.passive===w.passive));
    assert(passives.some(x=>x.id===w.passive));
    assert(recipes.some(x=>x.weaponId===id&&x.passiveId===w.passive&&x.name===w.evolution));
    assert.equal(create(1,id,"mission_salvage").p.mag,w.mag);
  }
  assert.throws(()=>create(1,"unknown"));
  assert(read("enemies").enemies.some(x=>x.id==="xeno_spitter_extended"));
});
test("M56 has its own ammo, cadence, and evolved pattern",()=>{const s=create(7,"weapon_m56");s.nextSpawn=99999;s.evolved=true;addEnemy(s,"warrior",s.p.x+100,s.p.y);step(s);assert.equal(s.p.ammo,59);assert.equal(s.p.cooldown,10);assert.equal(s.bullets.length,1);});
test("M240 cone damages visible enemies and uses an independent flame effect",()=>{const s=create(3,"weapon_m240");s.nextSpawn=99999;const a=addEnemy(s,"warrior",s.p.x+90,s.p.y),b=addEnemy(s,"warrior",s.p.x+100,s.p.y+20),c=addEnemy(s,"warrior",s.p.x-125,s.p.y);step(s);assert(a.hp<34&&b.hp<34&&c.hp===34);assert.equal(s.effects.length,1);assert.equal(s.bullets.length,0);});
test("non-M41A evolution eligibility requires its associated passive rank",()=>{const s=create(5,"weapon_pistol");s.p.rank=8;s.p.cadence=5;assert.deepEqual(eligibleEvolutions(s),[]);s.specialization=3;assert.deepEqual(eligibleEvolutions(s),[s.weaponId]);s.chests.push({x:s.p.x,y:s.p.y});assert(evolve(s));addEnemy(s,"warrior",s.p.x+110,s.p.y);s.nextSpawn=999999;step(s);assert.equal(s.bullets.length,1);assert.equal(s.p.ammo,11);});
test("spitter telegraphs before spawning a separate projectile",()=>{const s=create(9);s.nextSpawn=999999;s.p.reload=999999;const e=addEnemy(s,"spitter",s.p.x+200,s.p.y);step(s);assert.equal(e.windup,36);assert.equal(s.enemyShots.length,0);for(let i=0;i<36;i++)step(s);assert.equal(s.enemyShots.length,1);assert(s.enemyShots[0].vx<0);});
test("v1 save migrates without losing original weapon or progress",()=>{const s=create(43);s.p.rank=4;s.p.cadence=2;s.tick=123;const d=JSON.parse(serializeRun(s));d.schemaVersion=1;for(const k of ["weaponId","specialization","enemyShots","effects","supportWeapons","extraPassives","zones","mines","strikes","radarUntil","radarRange","eliteMilestones","missionId","cacheTerminals","alarmUntil"])delete d.run[k];const migrated=restoreRun(JSON.stringify(d));assert.equal(migrated.weaponId,"weapon_m41a");assert.equal(migrated.p.rank,4);assert.equal(migrated.p.cadence,2);assert.equal(migrated.tick,123);assert.equal(JSON.parse(serializeRun(migrated)).schemaVersion,5);});
test("v3 save round-trips alternate weapon, spitter and flame FX",()=>{const s=create(17,"weapon_m240");s.specialization=3;s.nextSpawn=999999;addEnemy(s,"spitter",s.p.x+220,s.p.y);addEnemy(s,"warrior",s.p.x+90,s.p.y);step(s);assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));});

test("six unique simultaneous weapon slots with separate ammunition",()=>{const s=create(5);s.nextSpawn=999999;for(const id of Object.keys(WEAPON_DEFS).filter(id=>id!==s.weaponId).slice(0,5))assert(equipWeapon(s,id));assert.equal(s.supportWeapons.length,5);assert(!equipWeapon(s,s.weaponId));assert(!equipWeapon(s,"weapon_m56"));addEnemy(s,"warrior",s.p.x+100,s.p.y);step(s);assert.equal(s.p.ammo,98);assert(s.supportWeapons.every(w=>w.ammo===w.mag-1));assert.equal(s.shot,6);});
test("six passives max, no duplicate slots and rank cap",()=>{const s=create();for(const id of PASSIVE_IDS.slice(0,6))assert(raisePassive(s,id));assert.equal(passiveSlots(s),6);assert(!raisePassive(s,PASSIVE_IDS[6]));for(let i=0;i<4;i++)assert(raisePassive(s,PASSIVE_IDS[0]));assert.equal(passiveRank(s,PASSIVE_IDS[0]),5);assert(!raisePassive(s,PASSIVE_IDS[0]));});
test("level-up offers can acquire secondary weapon and its passive",()=>{const s=create();s.p.level=2;s.state="upgrade";s.offers=upgradeOffers(s);assert(s.offers.includes("equip:weapon_m56"));assert(choose(s,"equip:weapon_m56"));s.state="upgrade";s.offers=["passive:passive_stabilizer"];assert(choose(s,s.offers[0]));assert.equal(passiveRank(s,"passive_stabilizer"),1);});
test("secondary weapon evolution uses its own passive and consumes one chest",()=>{const s=create();assert(equipWeapon(s,"weapon_m56"));const w=s.supportWeapons[0];w.rank=8;assert.deepEqual(eligibleEvolutions(s),[]);for(let i=0;i<3;i++)assert(raisePassive(s,"passive_stabilizer"));assert.deepEqual(eligibleEvolutions(s),[w.weaponId]);s.chests.push({x:s.p.x,y:s.p.y});assert(evolve(s));assert(w.evolved&&!s.evolved);assert.equal(s.chests.length,0);});
test("grenade travels as independent projectile and explodes",()=>{const s=create(2,"weapon_grenades");s.nextSpawn=999999;const e=addEnemy(s,"warrior",s.p.x+120,s.p.y);e.speed=0;step(s);assert.equal(s.bullets[0].kind,"grenade");assert.equal(e.hp,34);for(let i=0;i<40;i++)step(s);assert(e.hp<34);assert.equal(s.bullets.length,0);});
test("flare creates persistent damaging zone rather than a bullet",()=>{const s=create(2,"weapon_flare");s.nextSpawn=999999;const e=addEnemy(s,"warrior",s.p.x+100,s.p.y);e.speed=0;step(s);assert.equal(s.zones.length,1);assert.equal(s.bullets.length,0);for(let i=0;i<32;i++)step(s);assert(e.hp<34);});
test("v2 save migrates and v3 restores simultaneous loadout",()=>{const s=create(4,"weapon_m56");s.specialization=2;const d=JSON.parse(serializeRun(s));d.schemaVersion=2;for(const k of ["supportWeapons","extraPassives","zones","mines","strikes","radarUntil","radarRange","eliteMilestones","missionId","cacheTerminals","alarmUntil"])delete d.run[k];const m=restoreRun(JSON.stringify(d));assert.equal(m.weaponId,"weapon_m56");assert.equal(m.specialization,2);assert(equipWeapon(m,"weapon_flare"));assert(raisePassive(m,"passive_phosphor"));assert.equal(serializeRun(restoreRun(serializeRun(m))),serializeRun(m));});
test("v3 rejects duplicate weapons and excess passive slots",()=>{const s=create();assert(equipWeapon(s,"weapon_m56"));let d=JSON.parse(serializeRun(s));d.run.supportWeapons.push({...d.run.supportWeapons[0]});assert.throws(()=>restoreRun(JSON.stringify(d)));d=JSON.parse(serializeRun(s));d.run.p.cadence=1;d.run.p.armor=1;for(const id of PASSIVE_IDS.filter(id=>id!=="passive_cadence"&&id!=="passive_armor"))d.run.extraPassives[id]=1;assert.throws(()=>restoreRun(JSON.stringify(d)));});

test("passive slots are counted once even when weapons share their affinity",()=>{assert.equal(PASSIVE_IDS.length,new Set(PASSIVE_IDS).size);const s=create();for(const id of Object.keys(WEAPON_DEFS).filter(k=>k!==s.weaponId).slice(0,5))assert(equipWeapon(s,id));assert(!equipWeapon(s,"weapon_mines"));});
test("intermediate elite is scheduled and does not satisfy final extraction",()=>{const s=create();s.tick=ELITE_TIMES[0]*TICK-1;s.nextSpawn=999999;s.p.reload=999999;step(s);assert.deepEqual(s.eliteMilestones,[ELITE_TIMES[0]]);const elite=s.enemies.find(e=>e.type==="elite");assert(elite&&elite.finalElite===false);elite.x=s.p.x+75;elite.y=s.p.y;elite.hp=1;elite.speed=0;s.bullets.push({x:elite.x,y:elite.y,vx:0,vy:0,damage:5,life:3});step(s);assert.equal(s.chests.length,1);assert.equal(s.bossDefeated,false);step(s);assert.equal(s.eliteMilestones.length,1);});
test("tracker pulse extends radar without dealing damage",()=>{const s=create(1,"weapon_motion_tracker");s.nextSpawn=999999;step(s);assert(s.radarUntil>s.tick);assert(s.radarRange>0);assert.equal(s.bullets.length,0);});
test("automatic sentry creates a separate limited deployable",()=>{const s=create(1,"weapon_sentry");s.nextSpawn=999999;addEnemy(s,"warrior",s.p.x+100,s.p.y);step(s);assert.equal(s.sentries.length,1);assert(s.sentries[0].ammo<=45);assert(s.bullets.length>0);});
test("mine arms before damage and can detonate only once",()=>{const s=create(1,"weapon_mines");s.nextSpawn=999999;const e=addEnemy(s,"warrior",s.p.x+25,s.p.y);e.speed=0;step(s);assert.equal(s.mines.length,1);assert.equal(e.hp,34);for(let i=0;i<31;i++)step(s);assert.equal(s.mines.length,0);assert(e.hp<34);});
test("simulated APC support marks a delayed strike",()=>{const s=create(1,"weapon_apc_support");s.nextSpawn=999999;const e=addEnemy(s,"warrior",s.p.x+120,s.p.y);e.speed=0;step(s);assert.equal(s.strikes.length,1);assert.equal(e.hp,34);for(let i=0;i<90;i++)step(s);assert.equal(s.strikes.length,0);assert(e.hp<=0);});
test("EMP affects only the original security synthetic",()=>{const s=create(1,"weapon_em_pulse");s.nextSpawn=999999;const x=addEnemy(s,"warrior",s.p.x+100,s.p.y),e=addEnemy(s,"security_synth",s.p.x+120,s.p.y);step(s);assert(e.stunUntil>s.tick);assert.equal(x.stunUntil,undefined);assert.equal(s.bullets.length,0);});
test("neutralizer clears nearby acid without damaging creatures",()=>{const s=create(1,"weapon_acid_neutralizer");s.nextSpawn=999999;s.acid.push({x:s.p.x+25,y:s.p.y,r:20,until:100},{x:s.p.x+200,y:s.p.y,r:20,until:100});step(s);assert.equal(s.acid.length,1);assert.equal(s.acid[0].x,s.p.x+200);});
test("v3 migration and v4 tactical state round-trip",()=>{const s=create(8);s.tick=130*TICK;const d=JSON.parse(serializeRun(s));d.schemaVersion=3;for(const k of ["mines","strikes","radarUntil","radarRange","eliteMilestones","missionId","cacheTerminals","alarmUntil"])delete d.run[k];const m=restoreRun(JSON.stringify(d));assert.deepEqual(m.eliteMilestones,[75,120]);m.mines.push({x:m.p.x,y:m.p.y,armAt:m.tick+30,until:m.tick+100,damage:5,blast:20});m.strikes.push({x:m.p.x,y:m.p.y,at:m.tick+30,damage:4,blast:20});assert.equal(serializeRun(restoreRun(serializeRun(m))),serializeRun(m));assert.equal(JSON.parse(serializeRun(m)).schemaVersion,5);});

test("salvage contract gates extraction after two distinct recoveries",()=>{
  const s=create(21,"weapon_m41a","mission_salvage");s.tick=DURATION*TICK;s.nextSpawn=999999;s.bossSpawned=true;s.bossDefeated=true;s.terminal.activated=true;
  assert(!canExtract(s));assert.equal(MISSION_DEFS[s.missionId].requiredCaches,2);
  for(const cache of s.cacheTerminals.slice(0,2)){s.p.x=cache.x;s.p.y=cache.y;assert(interactCache(s));}
  assert.equal(cacheCount(s),2);assert(canExtract(s));assert.equal(s.p.xp,12);
  s.p.x=s.exit.x;s.p.y=s.exit.y;step(s,{interact:true});assert.notEqual(s.state,"won");finishHold(s);assert.equal(s.state,"won");
});
test("archive interact is local, single-use and triggers a timed deterministic alarm",()=>{
  const a=create(73,"weapon_m41a","mission_salvage"),b=create(73,"weapon_m41a","mission_salvage");
  assert.equal(interactCache(a),false);assert.equal(interactCache(b),false);
  for(const s of [a,b]){s.p.x=s.cacheTerminals[0].x;s.p.y=s.cacheTerminals[0].y;assert(interactCache(s));assert(!interactCache(s));assert.equal(s.alarmUntil,600);assert(s.nextSpawn<=10);step(s);}
  assert.equal(snapshot(a),snapshot(b));assert.equal(a.cacheTerminals[1].claimed,false);
});
test("E collects salvage archive and original extraction contract remains compatible",()=>{
  const s=create(5,"weapon_m41a","mission_salvage");s.nextSpawn=999999;s.p.x=s.cacheTerminals[2].x;s.p.y=s.cacheTerminals[2].y;
  step(s,{interact:true});assert.equal(cacheCount(s),1);
  const normal=create();normal.tick=DURATION*TICK;normal.bossDefeated=true;normal.terminal.activated=true;
  assert(canExtract(normal));assert.throws(()=>create(5,"weapon_m41a","invalid"));
});
test("v5 salvage save roundtrip and v4 legacy migration",()=>{
  const s=create(9,"weapon_m56","mission_salvage");s.p.x=s.cacheTerminals[0].x;s.p.y=s.cacheTerminals[0].y;assert(interactCache(s));const r=restoreRun(serializeRun(s));
  assert.equal(serializeRun(r),serializeRun(s));assert.equal(r.missionId,"mission_salvage");assert.equal(cacheCount(r),1);
  const old=create(12);const doc=JSON.parse(serializeRun(old));doc.schemaVersion=4;
  for(const k of ["missionId","cacheTerminals","alarmUntil"])delete doc.run[k];
  const migrated=restoreRun(JSON.stringify(doc));
  assert.equal(migrated.missionId,"mission_extract");assert.equal(cacheCount(migrated),0);assert.equal(migrated.alarmUntil,0);
  assert.equal(JSON.parse(serializeRun(migrated)).schemaVersion,5);
});
test("v5 refuses tampered cache position, flag or invalid mission",()=>{
  const s=create(9,"weapon_m56","mission_salvage");const raw=JSON.parse(serializeRun(s));
  for(const edit of [d=>d.run.cacheTerminals[0].x++,d=>d.run.cacheTerminals[0].claimed="yes",d=>d.run.missionId="invalid"]){
    const d=structuredClone(raw);edit(d);assert.throws(()=>restoreRun(JSON.stringify(d)));
  }
  assert.equal(CACHE_DEFS.length,3);
});

test("KESTREL v84 hatchling cluster has three separate colliders and is saveable",()=>{
  const s=create(41);s.nextSpawn=999999;s.p.reload=9999;
  const h=addHatchlingCluster(s,s.p.x+120,s.p.y);
  assert.equal(h.length,3);assert.equal(s.enemies.length,3);
  assert.equal(new Set(h.map(e=>e.id)).size,3);
  assert.equal(new Set(h.map(e=>e.groupId)).size,1);
  assert(h.every(e=>e.type==="ori_hatchling_cluster"&&e.r===5&&e.hp===9));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("KESTREL v84 pressure hunter charges with telegraph only during salvage alarm",()=>{
  const s=create(51,"weapon_m41a","mission_salvage");s.nextSpawn=999999;s.p.reload=9999;
  const e=addEnemy(s,"ori_pressure_hunter",s.p.x+160,s.p.y);assert(e);
  const start=e.x;s.alarmUntil=900;
  step(s);assert.equal(e.chargeWindup,30);
  for(let i=0;i<30;i++)step(s);
  assert.equal(e.chargeWindup,0);assert.equal(e.chargeTicks,28);
  step(s);assert(e.x<start);assert(e.chargeTicks<28);
  const restored=restoreRun(serializeRun(s));
  for(let i=0;i<35;i++){step(s);step(restored);}
  assert.equal(snapshot(restored),snapshot(s));
});
test("KESTREL v84 pressure hunter does not arm charge without objective alarm",()=>{
  const s=create(52);s.nextSpawn=999999;s.p.reload=9999;
  const e=addEnemy(s,"ori_pressure_hunter",s.p.x+160,s.p.y);assert(e);
  e.speed=0;for(let i=0;i<35;i++)step(s);
  assert.equal(e.chargeWindup,0);assert.equal(e.chargeTicks,0);
});
test("KESTREL v84 sentinel approaches a protected egg instead of chasing a distant marine",()=>{
  const s=create(67);s.nextSpawn=999999;s.p.reload=9999;
  const e=addEnemy(s,"ori_hive_sentinel",s.p.x+110,s.p.y);
  const egg=addEnemy(s,"egg",s.p.x+180,s.p.y);
  assert(e&&egg);const x=e.x;
  step(s);assert(e.x>x);assert.equal(e.type,"ori_hive_sentinel");
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

test("KESTREL v85 resin worker telegraphs a nondamaging slow-field and save restores it",()=>{
  const s=create(181);s.nextSpawn=999999;s.p.reload=99999;
  const e=addEnemy(s,"ori_resin_worker",s.p.x+120,s.p.y);assert(e);
  step(s);assert.equal(e.resinWindup,35);
  for(let i=0;i<35;i++)step(s);
  assert.equal(e.resinWindup,0);
  const resin=s.zones.find(z=>z.kind==="resin");assert(resin);
  assert.equal(resin.damage,0);assert.equal(resin.r,43);
  Object.assign(s.p,{x:resin.x,y:resin.y});
  step(s);assert(s.p.slow>0);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("KESTREL v85 acid gland bursts only from damage while charging",()=>{
  const s=create(182);s.nextSpawn=999999;s.p.reload=99999;
  const e=addEnemy(s,"ori_acid_ambusher",s.p.x+135,s.p.y);assert(e);
  e.windup=15;
  s.bullets.push({x:e.x-7,y:e.y,vx:480,vy:0,damage:1,life:10});
  step(s);
  assert.equal(e.windup,0);assert.equal(e.hp,31);
  assert(s.acid.some(a=>a.r===30));
  const a=s.acid.length;
  for(let i=0;i<4;i++)step(s);
  assert.equal(s.acid.length,a);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("KESTREL v85 acid ambusher emits separate gland projectile after a windup",()=>{
  const s=create(183);s.nextSpawn=999999;s.p.reload=99999;
  const e=addEnemy(s,"ori_acid_ambusher",s.p.x+145,s.p.y);assert(e);
  step(s);assert.equal(e.windup,42);
  for(let i=0;i<42;i++)step(s);
  assert.equal(e.windup,0);
  assert(s.enemyShots.some(b=>b.kind==="gland_acid"&&b.damage===7));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("KESTREL v85 juveniles flank on separate sides, not a fused collider",()=>{
  const s=create(184);s.nextSpawn=999999;s.p.reload=99999;
  const h=addHatchlingCluster(s,s.p.x+125,s.p.y);assert.equal(h.length,3);
  const start=h.map(e=>e.y);
  for(let i=0;i<12;i++)step(s);
  assert(h[0].y>start[0]);assert(h[2].y<start[2]);
  assert.equal(new Set(h.map(e=>e.id)).size,3);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

test("v86 industrial flood and vapor footprints stay on traversable room floors",()=>{
  const g=layout();
  for(const z of [...FLOODED_ZONES,...COOLANT_BANKS]){
    const x=(z.x+z.w/2)*TILE,y=(z.y+z.h/2)*TILE;
    assert(fits(g,x,y,10),z.id);
  }
  assert.equal(FLOODED_ZONES.length,2);
  assert.equal(COOLANT_BANKS.length,2);
});
test("v86 brine runner swims swiftly on flooded deck but slows on dry floor",()=>{
  const s=create(61);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(7,25));
  const wp=center(13,25),dp=center(7,22);
  const wet=addEnemy(s,"ori_brine_runner",wp.x,wp.y);
  const dry=addEnemy(s,"ori_brine_runner",dp.x,dp.y);
  assert(wet&&dry);assert(inFloodZone(wet.x,wet.y));assert(!inFloodZone(dry.x,dry.y));
  const w={x:wet.x,y:wet.y},d={x:dry.x,y:dry.y};
  step(s);
  const wetDistance=Math.hypot(wet.x-w.x,wet.y-w.y);
  const dryDistance=Math.hypot(dry.x-d.x,dry.y-d.y);
  assert(wetDistance>dryDistance*1.6);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v86 vapor concealment stops automatic aim until a motion-tracker scan",()=>{
  const s=create(62);s.nextSpawn=999999;
  const p=center(14,21),e=addEnemy(s,"ori_coolant_stalker",p.x,p.y);
  assert(e&&inCoolantBank(e.x,e.y));assert(isEnemyConcealed(s,e));
  step(s);assert.equal(s.p.ammo,99);
  s.radarUntil=s.tick+180;s.radarRange=500;assert(isEnemyConcealed(s,e));
  assert(equipWeapon(s,"weapon_motion_tracker"));
  e.sensorMotion={tick:s.tick,vx:-1,vy:0};assert(!isEnemyConcealed(s,e));
  step(s);assert.equal(s.p.ammo,98);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v86 coolant stalker telegraphs and lunges out of vapor without teleport",()=>{
  const s=create(63);s.nextSpawn=999999;s.p.reload=99999;
  const p=center(13,21),e=addEnemy(s,"ori_coolant_stalker",p.x,p.y);
  assert(e&&inCoolantBank(e.x,e.y));
  step(s);assert.equal(e.ambushWindup,24);
  for(let i=0;i<24;i++)step(s);
  assert.equal(e.ambushTicks,18);
  const before=e.x;step(s);
  assert(e.x<before);assert(before-e.x<5);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v86 slag bulwark blocks frontal shots and exposes joints to rear fire",()=>{
  const s=create(64);s.nextSpawn=999999;s.p.reload=99999;
  const e=addEnemy(s,"ori_slag_bulwark",s.p.x+150,s.p.y);
  assert(e);e.debrisReady=99999;e.facingAngle=Math.PI;
  const hp=e.hp;
  s.bullets.push({x:e.x-7,y:e.y,vx:480,vy:0,damage:10,life:9});
  step(s);assert.equal(e.hp,hp-4);
  const afterFront=e.hp;
  s.bullets.push({x:e.x+7,y:e.y,vx:-480,vy:0,damage:10,life:9});
  step(s);assert.equal(e.hp,afterFront-10);
  assert(e.guardBrokenUntil>s.tick);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v86 slag scrap is a discrete projectile and never creates an acid puddle",()=>{
  const s=create(65);s.nextSpawn=999999;s.p.reload=99999;
  const e=addEnemy(s,"ori_slag_bulwark",s.p.x+150,s.p.y);
  assert(e);e.debrisWindup=2;e.debrisAngle=Math.PI;
  step(s);step(s);
  assert(s.enemyShots.some(x=>x.kind==="scrap"));
  s.enemyShots.forEach(b=>b.life=1);
  step(s);assert.equal(s.acid.length,0);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v86 chamber guardian sweeps a nearby player when eggs remain alive",()=>{
  const s=create(66);s.nextSpawn=999999;s.p.reload=99999;
  const egg=addEnemy(s,"egg",s.p.x+120,s.p.y);
  const e=addEnemy(s,"ori_chamber_guardian",s.p.x+60,s.p.y);
  assert(egg&&e);
  step(s);assert.equal(e.tailWindup,26);
  for(let i=0;i<26;i++)step(s);
  assert(s.p.hp<100);assert(s.effects.some(x=>x.kind==="tail_sweep"));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v86 guardian uses a physical intercept point between the nest and Marine",()=>{
  const s=create(67);s.nextSpawn=999999;s.p.reload=99999;
  const egg=addEnemy(s,"egg",s.p.x+200,s.p.y);
  const e=addEnemy(s,"ori_chamber_guardian",s.p.x+120,s.p.y);
  assert(egg&&e);
  const x=e.x;step(s);
  assert(e.x>x);
});
test("v86 save rejects unknown enemy projectile types and malformed ambush state",()=>{
  const s=create(68);s.nextSpawn=999999;
  const e=addEnemy(s,"ori_coolant_stalker",center(14,21).x,center(14,21).y);assert(e);
  const d=JSON.parse(serializeRun(s));
  const broken=structuredClone(d);broken.run.enemies[0].ambushTicks=9999;
  assert.throws(()=>restoreRun(JSON.stringify(broken)));
  const badShot=structuredClone(d);
  badShot.run.enemyShots=[{x:s.p.x,y:s.p.y,vx:10,vy:0,damage:1,life:10,kind:"unknown"}];
  assert.throws(()=>restoreRun(JSON.stringify(badShot)));
});

test("v86 coverage register enumerates exactly nine available original prototype roles",()=>{
  const roster=read("original-expansion").enemies;
  const coverage=read("prototype-kestrel-coverage.v86");
  assert.equal(coverage.quality.roles,20);
  assert.equal(coverage.roles.length,roster.length);
  assert.equal(coverage.quality.prototypePartial,9);
  assert.equal(coverage.quality.specOnly,11);
  assert.equal(coverage.quality.certifiedSprites,0);
  assert.deepEqual(new Set(coverage.roles.map(x=>x.id)),new Set(roster.map(x=>x.id)));
  const s=create(71);s.nextSpawn=999999;
  for(const entry of coverage.roles){
    assert.equal(entry.fullGameIntegration,false);
    assert.equal(entry.spriteStatus,"missing_not_1to1");
    assert.equal(entry.licensedAssetsCopied,false);
    const e=addEnemy(s,entry.id,s.p.x+120,s.p.y);
    if(entry.gameplayStatus==="prototype_partial")assert(e,entry.id); // historical snapshots do not forbid later implementations
  }
});

test("v87 two physical cargo stacks preserve six-room connectivity and two heat bays",()=>{
  const g=layout();
  assert.equal(HEAT_ZONES.length,2);assert.equal(FREIGHT_STACKS.length,2);
  for(const z of HEAT_ZONES)assert(fits(g,(z.x+z.w/2)*TILE,(z.y+z.h/2)*TILE,10));
  for(const z of FREIGHT_STACKS)assert(!fits(g,(z.x+.5)*TILE,(z.y+.5)*TILE,8));
  const dist=field(g,21*COLS+7);
  for(const [x,y] of [[7,21],[25,7],[25,25],[42,25],[57,20],[25,38]])assert(dist[y*COLS+x]>=0);
});
test("v87 ash guard deposits dust only after a heat-lane telegraph",()=>{
  const s=create(211);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(41,25));
  const pos=center(43,25),e=addEnemy(s,"ori_ash_guard",pos.x,pos.y);
  assert(e&&inHeatZone(e.x,e.y));
  step(s);assert.equal(e.ashWindup,32);
  for(let i=0;i<32;i++)step(s);
  assert(s.p.slow>0);assert(s.effects.some(x=>x.kind==="ash_dust"));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v87 flood warrior guards wet areas with a telegraphed short tail sweep",()=>{
  const s=create(212);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(9,25));
  const pos=center(11,25),e=addEnemy(s,"ori_flood_warrior",pos.x,pos.y);
  assert(e&&inFloodZone(e.x,e.y));
  step(s);assert.equal(e.floodWindup,30);
  for(let i=0;i<30;i++)step(s);
  assert(s.p.hp<100);assert(s.effects.some(x=>x.kind==="water_sweep"));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v87 drain skimmer launches a physical shore jump from wet tiles",()=>{
  const s=create(213);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(9,25));
  const pos=center(13,25),e=addEnemy(s,"ori_drain_skimmer",pos.x,pos.y);
  assert(e&&inFloodZone(e.x,e.y));
  step(s);assert.equal(e.shoreWindup,23);
  for(let i=0;i<23;i++)step(s);
  assert.equal(e.shoreTicks,16);
  const x=e.x;step(s);assert(e.x<x);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v87 thermal scout tracks activated plant heat instead of fictional heat vision",()=>{
  const s=create(214);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(43,25));
  const pos=center(41,25),e=addEnemy(s,"ori_thermal_scout",pos.x,pos.y);
  assert(e&&inHeatZone(s.p.x,s.p.y));
  step(s);assert(e.thermalMarkUntil>s.tick);assert(e.thermalAlertReady>s.tick);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v87 freight runner winds up near solid containers and respects world collision",()=>{
  const s=create(215);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(13,19));
  const pos=center(8,18),e=addEnemy(s,"ori_freight_runner",pos.x,pos.y);
  assert(e&&nearFreight(e.x,e.y));
  step(s);assert.equal(e.freightWindup,25);
  for(let i=0;i<25;i++)step(s);
  assert.equal(e.freightTicks,19);
  const x=e.x;step(s);assert(e.x>x);
  assert(fits(s.grid,e.x,e.y,e.r));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("v87 save migrates old cargo positions deterministically without changing v5 format",()=>{
  const s=create(216);
  const d=JSON.parse(serializeRun(s));assert.equal(d.schemaVersion,5);
  assert.equal(d.layoutRevision,2);
  delete d.layoutRevision;
  const old=center(5,16);d.run.p.x=old.x;d.run.p.y=old.y;
  const restored=restoreRun(JSON.stringify(d));
  assert(fits(restored.grid,restored.p.x,restored.p.y,restored.p.r));
  assert.notDeepEqual({x:restored.p.x,y:restored.p.y},old);
  assert.equal(serializeRun(restoreRun(serializeRun(restored))),serializeRun(restored));
});
test("v87 new saves reject tampered positions within physical cargo blockers",()=>{
  const s=create(217),d=JSON.parse(serializeRun(s)),old=center(5,16);
  d.run.p.x=old.x;d.run.p.y=old.y;
  assert.throws(()=>restoreRun(JSON.stringify(d)));
});
test("v87 old sentries and hostile units also migrate if a crate now covers them",()=>{
  const s=create(218);const e=addEnemy(s,"warrior",s.p.x+120,s.p.y);
  assert(e);assert(deploy(s));
  const d=JSON.parse(serializeRun(s)),p=center(5,16);delete d.layoutRevision;
  for(const item of [d.run.enemies[0],d.run.sentries[0]]){item.x=p.x;item.y=p.y;}
  const migrated=restoreRun(JSON.stringify(d));
  assert(fits(migrated.grid,migrated.enemies[0].x,migrated.enemies[0].y,migrated.enemies[0].r));
  assert(fits(migrated.grid,migrated.sentries[0].x,migrated.sentries[0].y,12));
});
test("v87 coverage register tracks fourteen prototype roles but no certified sprite assets",()=>{
  const roster=read("original-expansion").enemies,coverage=read("prototype-kestrel-coverage.v87");
  assert.equal(coverage.roles.length,20);
  assert.equal(coverage.quality.prototypePartial,14);
  assert.equal(coverage.quality.specOnly,6);
  assert.equal(coverage.quality.certifiedSprites,0);
  assert.deepEqual(new Set(coverage.roles.map(x=>x.id)),new Set(roster.map(x=>x.id)));
  const s=create(219);s.nextSpawn=999999;
  for(const e of coverage.roles){
    assert.equal(e.fullGameIntegration,false);
    assert.equal(e.spriteStatus,"missing_not_1to1");
    if(e.gameplayStatus==="prototype_partial")assert(addEnemy(s,e.id,s.p.x+125,s.p.y),e.id);
  }
});

test("v88 every mapped vent, tunnel, scaffold, rail and maintenance-hatch anchor is physically reachable",()=>{
  const g=layout();
  assert.equal(VENT_NODES.length,3);assert.equal(TUNNEL_NODES.length,3);assert.equal(SCAFFOLD_POSTS.length,3);
  assert.equal(RAIL_TRACKS.length,2);
  const pts=[...VENT_NODES,...TUNNEL_NODES,...SCAFFOLD_POSTS,HULL_HATCH,
    ...RAIL_TRACKS.flatMap(t=>[t.from,t.to])];
  for(const p of pts)assert(fits(g,p.x,p.y,10),p.id||"rail point");
});
const v88AmbushScenarios=[
 ["duct","ori_duct_stalker",[14,18],[17,18],"ventWindup",28,"ventTicks",17,-1],
 ["conduit","ori_conduit_lurker",[15,18],[17,18],"foldWindup",31,"foldTicks",14,-1],
 ["tunnel","ori_tunnel_burster",[7,28],[11,28],"tremorWindup",35,"tremorTicks",20,-1],
 ["scaffold","ori_scaffold_crawler",[10,27],[6,27],"scaffoldWindup",29,"scaffoldTicks",14,1],
 ["rail","ori_rail_climber",[12,20],[7,20],"railWindup",23,"railTicks",15,1],
 ["hatch","ori_vacuum_stowaway",[58,16],[55,16],"hatchWindup",40,"hatchTicks",20,1]
];
for(const [i,[name,id,player,position,wind,delay,dash,ticks,direction]] of v88AmbushScenarios.entries()){
  test("v88 "+name+" announces a physical rush with stable save state",()=>{
    const s=create(321+i);s.nextSpawn=999999;s.p.reload=99999;
    Object.assign(s.p,center(...player));
    if(id==="ori_vacuum_stowaway")s.alarmUntil=s.tick+500;
    const pos=center(...position),e=addEnemy(s,id,pos.x,pos.y);
    assert(e,id);
    step(s);assert.equal(e[wind],delay);
    for(let n=0;n<delay;n++)step(s);
    assert.equal(e[dash],ticks);
    const x=e.x;step(s);
    assert(direction<0?e.x<x:e.x>x,name+" failed movement");
    assert(fits(s.grid,e.x,e.y,e.r));
    assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
  });
}
test("v88 rail climber patrols the real rail endpoints when no player approaches",()=>{
  const s=create(328);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(7,28));
  const pos=center(7,20),e=addEnemy(s,"ori_rail_climber",pos.x,pos.y);
  assert(e);assert.equal(e.railIndex,0);
  const x=e.x;step(s);
  assert(e.x<x);
  assert(fits(s.grid,e.x,e.y,e.r));
});
test("v88 hull-hatch stowaway does not trigger a breach outside a real alarm",()=>{
  const s=create(329);s.nextSpawn=999999;s.p.reload=99999;
  Object.assign(s.p,center(58,16));
  const pos=center(55,16),e=addEnemy(s,"ori_vacuum_stowaway",pos.x,pos.y);
  assert(e);for(let i=0;i<48;i++)step(s);
  assert.equal(e.hatchWindup,0);assert.equal(e.hatchTicks,0);
});
test("v88 anchored movement never traverses a solid cargo stack",()=>{
  const s=create(330);s.nextSpawn=999999;s.p.reload=99999;
  const pos=center(8,16),e=addEnemy(s,"ori_duct_stalker",pos.x,pos.y);
  assert(e);e.ventAngle=Math.PI;e.ventTicks=20;
  for(let i=0;i<20;i++){step(s);assert(fits(s.grid,e.x,e.y,e.r));}
  assert(e.x>7*TILE);
});
test("v88 save rejects forged rail index and impossible alarm attack timers",()=>{
  const s=create(331);s.nextSpawn=999999;
  const pos=center(7,20),e=addEnemy(s,"ori_rail_climber",pos.x,pos.y);assert(e);
  const d=JSON.parse(serializeRun(s));
  const badIndex=structuredClone(d);badIndex.run.enemies[0].railIndex=99;
  assert.throws(()=>restoreRun(JSON.stringify(badIndex)));
  const badTimer=structuredClone(d);badTimer.run.enemies[0].railWindup=1000;
  assert.throws(()=>restoreRun(JSON.stringify(badTimer)));
});
test("v88 coverage register contains twenty separately prototyped original roles and zero certified art",()=>{
  const roster=read("original-expansion").enemies,coverage=read("prototype-kestrel-coverage.v88");
  assert.equal(roster.length,20);assert.equal(coverage.roles.length,20);
  assert.equal(coverage.quality.prototypePartial,20);assert.equal(coverage.quality.specOnly,0);
  assert.equal(coverage.quality.certifiedSprites,0);assert.equal(coverage.quality.fullyIntegratedIntoRelease,0);
  assert.deepEqual(new Set(coverage.roles.map(x=>x.id)),new Set(roster.map(x=>x.id)));
  const s=create(332);s.nextSpawn=999999;
  for(const r of coverage.roles){
    assert.equal(r.gameplayStatus,"prototype_partial");
    assert.equal(r.spriteStatus,"missing_not_1to1");
    assert.equal(r.licensedAssetsCopied,false);
    assert.equal(r.fullGameIntegration,false);
    assert(addEnemy(s,r.id,s.p.x+120,s.p.y),r.id);
  }
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

import {eggPose,facehuggerPose} from "./ovomorph.mjs";
import {sampleGamepad} from "./gamepad.mjs";

test("egg drill renders the correct pose on each side of the hatch threshold, including after reload", () => {
  const s = create(291, "weapon_m41a", "mission_egg_drill");
  assert.equal(s.weaponId, "weapon_motion_tracker");
  const egg = s.enemies[0];
  assert.equal(egg.type, "egg");
  for (let tick = 0; tick < 360; tick++) step(s);
  assert.equal(egg.hatch, 0);
  assert.deepEqual(s.enemies, [egg]);
  assert(!canExtract(s));
  s.p.x = egg.x - 80;
  for (let tick = 0; tick < 24; tick++) step(s);
  assert.equal(eggPose(egg.hatch), "closed");
  step(s);
  assert.equal(eggPose(egg.hatch), "opening");
  for (let tick = 0; tick < 20; tick++) step(s);
  assert.equal(eggPose(egg.hatch), "open");
  const resumed = restoreRun(serializeRun(s));
  resumed.p.x -= 100;
  for (let tick = 0; tick < 30; tick++) step(resumed);
  assert.equal(resumed.enemies[0].hatch, 45);
  resumed.p.x += 100;
  for (let tick = 0; tick < 29; tick++) step(resumed);
  assert.equal(resumed.enemies[0].type, "egg");
  step(resumed);
  assert.deepEqual(resumed.enemies.map(e => e.type), ["hugger"]);
  assert(canExtract(resumed));
  step(resumed, {interact: true});
  assert.equal(resumed.state, "run");
  for (let tick = 0; tick < 55; tick++) step(resumed, {x: -1});
  step(resumed, {interact: true});
  assert.equal(resumed.state, "won");
  assert.equal(restoreRun(serializeRun(resumed)).state, "won");
});

test("a destroyed egg also unlocks the drill and a delayed drill never spawns a second wave", () => {
  const s = create(9, "weapon_motion_tracker", "mission_egg_drill");
  s.tick = 359 * TICK;
  assert(deploy(s));
  for (let tick = 0; tick < 180; tick++) step(s);
  assert.equal(s.enemies.length, 0);
  assert.equal(s.kills, 1);
  assert(canExtract(s));
  assert.equal(s.bossSpawned, false);
  const corrupted = JSON.parse(serializeRun(s));
  corrupted.run.weaponId = "weapon_m41a";
  assert.throws(() => restoreRun(JSON.stringify(corrupted)), /arme du contrat/);
});

test("gamepad edges fire once and held buttons are ignored on connection or device switch", () => {
  const pad = {index: 0, axes: [0, 0], buttons: Array.from({length: 16}, () => ({pressed: false}))};
  pad.buttons[0].pressed = true;
  const initial = sampleGamepad(pad);
  assert(!initial.edges.has("confirm"));
  pad.buttons[0].pressed = false;
  const released = sampleGamepad(pad, initial);
  pad.buttons[0].pressed = true;
  const tap = sampleGamepad(pad, released);
  assert(tap.edges.has("confirm"));
  assert(!sampleGamepad(pad, tap).edges.has("confirm"));
  assert(!sampleGamepad({...pad,index: 1}, released).edges.has("confirm"));
  assert.equal(sampleGamepad(null, tap).x, 0);
});

test("gamepad movement filters stick drift, preserves analog speed, and supports the D-pad", () => {
  const pad = {index: 0, axes: [0.12, -0.12], buttons: Array.from({length: 16}, () => ({pressed: false}))};
  assert.equal(sampleGamepad(pad).x, 0);
  pad.axes[0] = .6; pad.axes[1] = 0;
  assert(Math.abs(sampleGamepad(pad).x - .5) < 1e-6);
  pad.axes = [1, 1];
  const diagonal = sampleGamepad(pad);
  assert(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-6);
  pad.buttons[14].pressed = true;
  assert.equal(sampleGamepad(pad, diagonal).x, -1);
  assert(sampleGamepad(pad, diagonal).edges.has("left"));
});

function huggerDrill(distance=80) {
  const s=create(8,"weapon_motion_tracker","mission_egg_drill");
  s.enemies=[];
  const enemy=addEnemy(s,"hugger",s.p.x+distance,s.p.y);
  assert(enemy);
  return {s,enemy};
}

test("running cycles both frames and the fixed attack line permits a sidestep", () => {
  const {s,enemy}=huggerDrill();
  const poses=new Set();
  while(s.tick<90 && enemy.motion.phase!=="coil") {
    step(s);
    poses.add(facehuggerPose(enemy.motion));
  }
  assert(poses.has("crawl_a") && poses.has("crawl_b"));
  assert.equal(enemy.motion.remaining,30);
  const {x,y}=enemy, heading=enemy.motion.heading, hp=s.p.hp;
  for(let i=0;i<30;i++) step(s,{y:1});
  assert.deepEqual([enemy.x,enemy.y,enemy.motion.heading],[x,y,heading]);
  assert.equal(facehuggerPose(enemy.motion),"leap");
  for(let i=0;i<14;i++) step(s);
  assert.equal(s.p.hp,hp);
  assert.equal(enemy.motion.phase,"recover");
  assert.equal(enemy.motion.remaining,30);
  assert(Math.abs(enemy.x-(x-84))<.001);
  assert(Math.abs(enemy.y-y)<.001);
  const landing=enemy.x;
  assert.equal(facehuggerPose(enemy.motion), "landing");
  for(let i=0;i<15;i++) step(s);
  assert.equal(facehuggerPose(enemy.motion), "rise");
  for(let i=0;i<15;i++) step(s);
  assert.equal(enemy.x,landing);
  assert.equal(enemy.motion.phase,"alert");
});

test("a lunge hits a stationary Marine once and reloads deterministically in all attack phases", () => {
  const {s,enemy}=huggerDrill();
  const hp=s.p.hp;
  for(const expectedPhase of ["coil","leap","attached","recover"]) {
    for(let i=0;i<80 && enemy.motion.phase!==expectedPhase;i++) step(s);
    assert.equal(enemy.motion.phase,expectedPhase);
    const resumed=restoreRun(serializeRun(s));
    assert.equal(serializeRun(resumed),serializeRun(s));
    step(resumed);step(s);
    assert.equal(snapshot(resumed),snapshot(s));
  }
  assert.equal(s.p.hp,hp-enemy.damage);
  assert.equal(s.p.slow,0); // The timed grip, rather than a lingering slow, now owns immobilization.
  for(let i=0;i<28;i++) step(s);
  assert.equal(s.p.hp,hp-enemy.damage);
});

test("a shut bulkhead blocks the warning and a door closed during windup stops the lunge", () => {
  const {s,enemy}=huggerDrill();
  const door=DOOR_DEFS[0], y=(door.y+2.5)*TILE;
  Object.assign(s.p,{x:(door.x+1.5)*TILE,y});
  Object.assign(enemy,{x:(door.x-.5)*TILE,y});
  enemy.motion.readyAt=0;
  assert(toggleDoor(s,door.id));
  for(let k=0;k<8;k++) step(s);
  assert.notEqual(enemy.motion.phase,"coil");
  assert(toggleDoor(s,door.id));
  step(s);
  assert.equal(enemy.motion.phase,"coil");
  assert(toggleDoor(s,door.id));
  for(let k=0;k<34;k++) step(s);
  assert.equal(enemy.motion.phase,"recover");
  assert(enemy.x+enemy.r<door.x*TILE);
  assert.equal(s.p.hp,s.p.maxHp);
});

test("pre-v1.07 Facehuggers migrate and invalid saved phases are rejected", () => {
  const {s}=huggerDrill();
  const old=JSON.parse(serializeRun(s));
  delete old.run.enemies[0].motion;
  const resumed=restoreRun(JSON.stringify(old));
  assert.equal(resumed.enemies[0].motion.phase,"alert");
  for(const invalid of [{phase:"leap",remaining:15},{phase:"coil",remaining:0},{stride:16}]) {
    const doc=JSON.parse(serializeRun(resumed));
    Object.assign(doc.run.enemies[0].motion,invalid);
    assert.throws(()=>restoreRun(JSON.stringify(doc)),/Facehugger/);
  }
  const ordinary=create(1,"weapon_motion_tracker","mission_salvage");
  const mob=addEnemy(ordinary,"hugger",ordinary.p.x+5,ordinary.p.y);
  step(ordinary);
  assert.equal(ordinary.p.hp,ordinary.p.maxHp-mob.damage);
  assert.equal(mob.motion.phase,"crawl");
});

test("survival contracts reserve one lunge, preserve contact damage and resume a charging horde", () => {
  for(const mission of ["mission_extract","mission_salvage"]){
    const s=create(8,"weapon_motion_tracker",mission);
    s.nextSpawn=100000;
    const leader=addEnemy(s,"hugger",s.p.x+75,s.p.y);
    const contact=addEnemy(s,"hugger",s.p.x+7,s.p.y);
    leader.motion.readyAt=0;
    contact.motion.readyAt=0;
    step(s);
    assert.equal(leader.motion.phase,"coil");
    assert.equal(contact.motion.phase,"crawl");
    assert.equal(s.p.hp,s.p.maxHp-contact.damage);
    assert(contact.nextHit > s.tick);
    const invalid=JSON.parse(serializeRun(s));
    invalid.run.enemies[1].motion={...leader.motion};
    assert.throws(()=>restoreRun(JSON.stringify(invalid)),/bonds simultanés/);
    const resumed=restoreRun(serializeRun(s));
    const jumped=new Set();
    for(let i=0;i<240;i++){
      step(s);step(resumed);
      const committed=s.enemies.filter(e=>["coil","leap","attached"].includes(e.motion.phase));
      assert(committed.length<=1);
      if(committed[0]?.motion.phase==="leap") jumped.add(committed[0].id);
      assert.equal(snapshot(s),snapshot(resumed));
    }
    assert.deepEqual(jumped,new Set([leader.id,contact.id]));
  }
});

test("sentry slews to a flank and fires only after alignment; closed doors block tracking", () => {
  const s = create(4, "weapon_motion_tracker");
  s.nextSpawn = 100000;
  assert(deploy(s));
  const turret = s.sentries[0];
  const enemy = addEnemy(s, "warrior", s.p.x-100, s.p.y);
  step(s);
  assert(Math.abs(turret.heading) > 0 && Math.abs(turret.heading) < 0.11);
  assert.equal(turret.ammo, 45);
  const copy = restoreRun(serializeRun(s));
  for (let i=0; i<72; i++) {
    step(s); step(copy);
    assert.equal(snapshot(s), snapshot(copy));
  }
  assert(turret.ammo < 45);
  assert(turret.lastShot > 0);
  assert(enemy.hp < 34);

  const doorState = create(1, "weapon_motion_tracker");
  doorState.nextSpawn = 100000;
  const door = DOOR_DEFS[0], y = (door.y+2.5)*TILE;
  Object.assign(doorState.p,{x:(door.x+1.5)*TILE,y});
  deploy(doorState);
  assert(toggleDoor(doorState, door.id));
  assert(addEnemy(doorState,"warrior",(door.x-.5)*TILE,y));
  step(doorState);
  assert.equal(doorState.sentries[0].heading, 0);
  assert.equal(doorState.sentries[0].ammo, 45);
});

test("a legacy sentry restores with a valid bearing; malformed future shots and wave numbers fail", () => {
  const s=create(1);
  deploy(s);
  const old=JSON.parse(serializeRun(s));
  delete old.run.sentries[0].heading;
  delete old.run.sentries[0].lastShot;
  const restored=restoreRun(JSON.stringify(old));
  assert.equal(restored.sentries[0].heading,0);
  assert.equal(restored.sentries[0].lastShot,-1);
  for (const update of [{heading:4},{lastShot:8}]) {
    const malformed=JSON.parse(serializeRun(restored));
    Object.assign(malformed.run.sentries[0],update);
    assert.throws(()=>restoreRun(JSON.stringify(malformed)),/sentinelle/);
  }
  const drill=JSON.parse(serializeRun(create(1,"weapon_m41a","mission_sentry_drill")));
  drill.run.drillWave=3;
  assert.throws(()=>restoreRun(JSON.stringify(drill)),/vagues de défense/);
});

test("hangar drill waits for deployment, warns before each wave and opens its own exit", () => {
  const s=create(4, "weapon_pistol", "mission_sentry_drill");
  assert.equal(s.weaponId, "weapon_motion_tracker");
  for (let i=0; i<240; i++) step(s, {interact:true});
  assert.equal(s.drillWave, 0);
  assert.equal(s.enemies.length, 0);
  assert(!canExtract(s));
  step(s, {deploy:true});
  assert.equal(s.nextSpawn, s.tick+2*TICK);
  const resumed=restoreRun(serializeRun(s));
  const contacts=new Map();
  for (let i=0; i<900; i++) {
    const done=canExtract(s);
    const input=done ? {x:-1, interact:true} : {};
    step(s,input); step(resumed,input);
    assert.equal(snapshot(s),snapshot(resumed));
    if (s.enemies.length && !contacts.has(s.drillWave)) {
      contacts.set(s.drillWave,s.enemies.map(e=>e.type));
      assert(s.enemies.every(e=>s.drillWave === 1 ? e.x>s.p.x : e.x<s.p.x));
    }
    if (s.state==="won") break;
  }
  assert.deepEqual([...contacts.values()], [["warrior","warrior"],["hugger","hugger"]]);
  assert.equal(s.kills,4);
  assert.equal(s.state,"won");
  assert.equal(s.bossSpawned,false);
  assert.equal(s.terminal.activated,false);
  assert(s.sentries[0].ammo > 0 && s.sentries[0].ammo < 45);
});

test("sentry channels stay with the deployment and legacy saves acquire distinct channels", () => {
  const s = create(3,"weapon_sentry");
  s.nextSpawn = 100000;
  assert(deploy(s));
  addEnemy(s,"warrior",s.p.x+90,s.p.y);
  step(s);
  assert.deepEqual(s.sentries.map(t=>t.channel),["A","B"]);
  const old = JSON.parse(serializeRun(s));
  for (const turret of old.run.sentries) delete turret.channel;
  assert.deepEqual(restoreRun(JSON.stringify(old)).sentries.map(t=>t.channel),["A","B"]);
  old.run.sentries.forEach(t=>t.channel="A");
  assert.throws(()=>restoreRun(JSON.stringify(old)),/canal de sentinelle/);
  s.sentries[0].ammo=0;
  step(s);
  assert.deepEqual(s.sentries.map(t=>t.channel),["B"]);
  s.deployReady=s.tick;
  assert(deploy(s));
  assert.deepEqual(restoreRun(serializeRun(s)).sentries.map(t=>t.channel),["B","A"]);
});
