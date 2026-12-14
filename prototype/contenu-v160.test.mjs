import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {create,step,addEnemy,eliteSkin,TICK,ELITE_TIMES,MISSION_DEFS} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {ROSTER_IDS,ALL_ROSTER_IDS,ROSTER_BY_ID,ROSTER_STATS,filmTypes,FILM_MISSIONS,archiveRosterType} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";
import {factionSquadFor} from "./archetypes-v142.mjs";
import {lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {lot3ArchiveType} from "./contenu-lot3-v142.mjs";
import {lot4ArchiveType} from "./contenu-lot4-v143.mjs";
import {v148ArchiveType} from "./contenu-v148.mjs";
import {v155ArchiveType} from "./contenu-v155.mjs";
import {v156ArchiveType} from "./contenu-v156.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {beginWorld,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {V160_RHINO,V160_ARCHIVE,V160_BANDS,V160_IDS,V160_ENEMIES,V160_ACTIVE_HORDE,v160ArchiveType,v160ArtReady,v160Registry,v160StateValid} from "./contenu-v160.mjs";

const PANTHER="fr_panther_neca_2022";
const quiet=(mission="mission_salvage",seed=160)=>{
  const state=create(seed,starterWeapon(mission),mission);state.nextSpawn=1e9;state.p.reload=1e9;return state;
};

test("Rhino retains its original amber NECA edition, both hashed exports and an explicitly local heavy-contact profile",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/content-castes-v160.json",import.meta.url),"utf8"));
  assert.deepEqual(data,JSON.parse(JSON.stringify(v160Registry())));assert.deepEqual(V160_IDS,[V160_RHINO]);
  assert.deepEqual(V160_ACTIVE_HORDE,[V160_RHINO]);assert.equal(ROSTER_BY_ID[PANTHER],undefined);
  const entry=ROSTER_BY_ID[V160_RHINO];assert.equal(entry,V160_ENEMIES[0]);
  assert.equal(entry.source,"EXT");assert.equal(entry.canon,"licensed_collectible");
  assert.equal(entry.manufacturerItem,"51692");assert.equal(entry.manufacturerRelease,"2020-04");
  assert.equal(entry.sourceStatus,"manufacturer_photographs_inspected");assert.equal(entry.centralReference,null);
  assert.equal(entry.centralMatchStatus,"not_matched");assert.equal(entry.gameplayStatus,"ADAPTED_GAMEPLAY");
  assert.equal(entry.visualStatus,"GENERATED_REVIEW_PENDING");
  for(const key of ["biologicalCasteClaim","filmAppearanceClaim","metricScaleCertified","officialCombatClaim","productionReady"])assert.equal(entry[key],false,key);
  for(const key of ["archetype","hp","r","speed","damage","xp"])assert.equal(ROSTER_STATS[V160_RHINO][key],ROSTER_STATS.fr_newborn[key],key+" is an existing local balance value");
  assert.equal(ROSTER_IDS.includes(V160_RHINO),false);assert.equal(ALL_ROSTER_IDS.includes(V160_RHINO),false);
  assert.equal(v160ArtReady(V160_RHINO),true);assert.equal(v160ArtReady(PANTHER),false);
  assert.deepEqual(entry.requiredExports,["topdown","three-quarter"]);assert.deepEqual(entry.availableExports,entry.requiredExports);
  assert.deepEqual(entry.exportProvenance,{topdown:"generated_v160",threeQuarter:"generated_v160"});
  for(const [key,id]of [["topdown",V160_RHINO],["threeQuarter",V160_RHINO+"__three_quarter_east"]]){
    const sprite=INDIVIDUAL_SPRITES[id],png=readFileSync(sprite.src);
    assert.equal(createHash("sha256").update(png).digest("hex"),entry.exportSha256[key]);
    assert.equal(sprite.displayOnly,undefined);
  }
});

test("all other missions reject Rhino as a type, elite skin or killed identity, and Panther cannot be spawned",()=>{
  for(const [id,mission]of Object.entries(MISSION_DEFS)){
    const state=create(160,mission.starter??starterWeapon(id),id),before=[state.nextId,state.rng,state.enemies.length];
    assert.equal(addEnemy(state,PANTHER,state.p.x,state.p.y),null,id+" partial Panther");
    if(id===V160_ARCHIVE.mission)continue;
    assert.equal(addEnemy(state,V160_RHINO,state.p.x,state.p.y),null,id);
    assert.deepEqual([state.nextId,state.rng,state.enemies.length],before,id);
    for(const payload of [{enemies:[{type:V160_RHINO}],stats:{kinds:[]}},
      {enemies:[{type:"elite",skin:V160_RHINO}],stats:{kinds:[]}},
      {enemies:[],stats:{kinds:[V160_RHINO]}}])assert.equal(v160StateValid({missionId:id,...payload}),false,id);
    const document=JSON.parse(serializeRun(state));
    if(document.run.stats){document.run.stats.kinds=[V160_RHINO];assert.throws(()=>restoreRun(JSON.stringify(document)),/éditions NECA V160 des Archives/,id);}
  }
  for(const id of FILM_MISSIONS)assert.equal(filmTypes(id).has(V160_RHINO),false,id);
  const state=quiet("mission_extract"),existing=addEnemy(state,"fr_newborn",state.p.x+70,state.p.y);assert.ok(existing);
  const document=JSON.parse(serializeRun(state));document.run.enemies[0].type=V160_RHINO;
  assert.throws(()=>restoreRun(JSON.stringify(document)),/éditions NECA V160 des Archives/);
  document.run.enemies[0].type=PANTHER;assert.throws(()=>restoreRun(JSON.stringify(document)));
});

test("Rhino uses only the free [0.40,0.42) Archives band from five minutes with no old-band overlap",()=>{
  assert.deepEqual(V160_BANDS,[{id:V160_RHINO,bandFrom:.40,bandTo:.42}]);
  const {mission,from}=V160_ARCHIVE,{bandFrom,bandTo}=V160_BANDS[0];
  for(const band of [0,.03,.15,.36,.38,bandFrom-.000001,bandTo,.44,.46,.49,.5,.61,.62,.71,.72,.79,.8,.99,NaN])
    assert.equal(v160ArchiveType(mission,.5,band,from),null,String(band));
  assert.equal(v160ArchiveType(mission,.5,bandFrom,from-1),null);
  assert.equal(v160ArchiveType("mission_survival",.5,bandFrom,from),null);
  assert.equal(v160ArchiveType(mission,NaN,bandFrom,from),null);
  for(const band of [bandFrom,(bandFrom+bandTo)/2,bandTo-.000001])for(const roll of [0,.5,.999999]){
    assert.equal(v160ArchiveType(mission,roll,band,from),V160_RHINO);
    for(const old of [v148ArchiveType,v155ArchiveType,v156ArchiveType,lot2ArchiveType,lot3ArchiveType,lot4ArchiveType])
      assert.equal(old(mission,roll,band,9999),null,old.name);
    assert.equal(factionSquadFor(mission,roll,band),null);
    assert.ok(ROSTER_IDS.includes(archiveRosterType(roll,band,9999)),"only part of the generic Archives pool is replaced");
  }
});

test("film elites and final bosses retain their film skins and reject a Rhino skin on restore",()=>{
  for(const mission of FILM_MISSIONS)for(const finalElite of [false,true]){
    const state=quiet(mission),enemy=addEnemy(state,"elite",state.p.x+70,state.p.y);assert.ok(enemy,mission);
    Object.assign(enemy,{skin:eliteSkin(mission,finalElite),finalElite});
    const valid=serializeRun(state);assert.equal(restoreRun(valid).enemies[0].skin,eliteSkin(mission,finalElite));
    const forged=JSON.parse(valid);forged.run.enemies[0].skin=V160_RHINO;
    assert.throws(()=>restoreRun(JSON.stringify(forged)),/éditions NECA V160 des Archives/,mission+" final="+finalElite);
  }
});

test("Rhino's existing brute approaches, damages and pushes on contact, leaves generic acid and resumes deterministically",()=>{
  const state=quiet(),enemy=addEnemy(state,V160_RHINO,state.p.x+70,state.p.y);assert.ok(enemy);
  const hp=state.p.hp,playerOrigin={x:state.p.x,y:state.p.y},distance=Math.hypot(enemy.x-state.p.x,enemy.y-state.p.y);
  // The approach can first enter generic contact after the archetype check.
  // Continue through that cooldown to observe the real brute-contact branch.
  for(let n=0;n<180&&state.p.x===playerOrigin.x&&state.p.y===playerOrigin.y;n++)step(state);
  assert.ok(state.p.hp<hp);assert.ok(Math.hypot(enemy.x-playerOrigin.x,enemy.y-playerOrigin.y)<distance);
  assert.ok(Math.hypot(state.p.x-playerOrigin.x,state.p.y-playerOrigin.y)>0,"the real brute contact pushes the Marine");
  const resumed=restoreRun(serializeRun(state));assert.equal(resumed.enemies[0].type,V160_RHINO);
  for(let n=0;n<60;n++){step(state);step(resumed);}assert.equal(serializeRun(resumed),serializeRun(state));
  Object.assign(enemy,{x:state.p.x+70,y:state.p.y,hp:1});state.acid=[];
  state.bullets.push({x:enemy.x,y:enemy.y,vx:0,vy:0,damage:100,life:3});step(state);
  assert.ok(enemy.dead);assert.equal(state.acid.length,1);assert.ok(state.stats.kinds.includes(V160_RHINO));
  assert.equal(serializeRun(restoreRun(serializeRun(state))),serializeRun(state));
});

test("the actual Archives director reaches Rhino in both cameras with identical RNG and enemy state",()=>{
  const dorsal=quiet();dorsal.tick=300*TICK;dorsal.nextSpawn=dorsal.tick;dorsal.eliteMilestones=[...ELITE_TIMES];
  dorsal.bossSpawned=true;dorsal.bossDefeated=true;dorsal.viewProjection="topdown";
  const oblique=restoreRun(serializeRun(dorsal));oblique.viewProjection="three-quarter";
  let seen=false;
  for(let n=0;n<360*TICK&&!seen;n++){
    step(dorsal);step(oblique);assert.equal(dorsal.rng,oblique.rng);assert.deepEqual(dorsal.enemies,oblique.enemies);
    seen=dorsal.enemies.some(enemy=>enemy.type===V160_RHINO);assert.ok(dorsal.enemies.every(enemy=>enemy.type!==PANTHER));
    dorsal.enemies=[];oblique.enemies=[];
  }
  assert.ok(seen,"the seeded real director reaches the additional free band");
  assert.equal(restoreRun(serializeRun(dorsal)).viewProjection,"topdown");assert.equal(restoreRun(serializeRun(oblique)).viewProjection,"three-quarter");
});

test("Hadley stays in its own world-contact pool and rejects the collector in a saved horde",()=>{
  const exploration=beginWorld(hadley);assert.equal(exploration.horde,undefined);
  assert.ok(exploration.enemies.every(enemy=>enemy.type!==V160_RHINO&&enemy.kind!==V160_RHINO));
  assert.ok(decodeWorld(encodeWorld(exploration),hadley));
  const state=beginWorld(hadleyHorde);state.horde.nextSpawn=0;state.horde.cooldown=1e6;
  for(let i=0;i<120&&!state.horde.enemies.length;i++)stepWorld(hadleyHorde,state,{},1/60);
  assert.ok(state.horde.enemies.length);assert.ok(state.horde.enemies.every(enemy=>["warrior","hugger","elite"].includes(enemy.kind)));
  const saved=encodeWorld(state);assert.ok(decodeWorld(saved,hadleyHorde));
  for(const kind of [V160_RHINO,PANTHER]){
    const forged=JSON.parse(saved);forged.horde.enemies[0].kind=kind;assert.equal(decodeWorld(JSON.stringify(forged),hadleyHorde),null);
  }
});

test("the two Rhino views lead only to Archives at five minutes and Panther inspection exposes no mission link",()=>{
  for(const projection of ["topdown","three-quarter"]){
    const id=V160_RHINO+(projection==="topdown"?"":"__three_quarter_east"),presence=spriteMissionPresence(INDIVIDUAL_SPRITES[id]);
    assert.equal(presence.routes.length,1);assert.equal(presence.routes[0].id,"mission_salvage");assert.equal(presence.routes[0].from,300);
    assert.equal(new URL(spriteDestinationHref(presence.routes[0],projection),"https://example.test").searchParams.get("vue"),projection);
  }
  const presence=spriteMissionPresence(INDIVIDUAL_SPRITES[PANTHER]);assert.equal(presence.artUse,"inspection_only");assert.deepEqual(presence.routes,[]);
});
