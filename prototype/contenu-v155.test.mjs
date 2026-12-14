import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create,step,addEnemy,eliteSkin,TICK,ELITE_TIMES,MISSION_DEFS} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {ROSTER_IDS,ALL_ROSTER_IDS,ROSTER_BY_ID,ROSTER_STATS,filmTypes,FILM_MISSIONS,archiveRosterType} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";
import {factionSquadFor} from "./archetypes-v142.mjs";
import {lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {lot3ArchiveType} from "./contenu-lot3-v142.mjs";
import {lot4ArchiveType} from "./contenu-lot4-v143.mjs";
import {v148ArchiveType} from "./contenu-v148.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {V155_MANTIS,V155_ARCHIVE,V155_IDS,V155_ENEMIES,v155ArchiveType,v155ArtReady,v155Registry} from "./contenu-v155.mjs";

const quiet = (mission="mission_salvage",seed=155) => {
  const s=create(seed,starterWeapon(mission),mission);
  s.nextSpawn=1e9;s.p.reload=1e9;
  return s;
};

test("Mantis keeps its exact collector edition and local combat provenance outside historical rosters",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/content-castes-v155.json",import.meta.url),"utf8"));
  assert.deepEqual(data,JSON.parse(JSON.stringify(v155Registry())));
  assert.deepEqual(V155_IDS,[V155_MANTIS]);
  const d=ROSTER_BY_ID[V155_MANTIS];
  assert.equal(d,V155_ENEMIES[0]);
  assert.equal(d.source,"EXT");assert.equal(d.canon,"licensed_collectible");
  assert.equal(d.work,"NECA Kenner Tribute Series 10 (2016)");
  assert.equal(d.gameplayStatus,"ADAPTED_GAMEPLAY");
  for(const key of ["biologicalCasteClaim","filmAppearanceClaim","metricScaleCertified","officialCombatClaim","productionReady"])assert.equal(d[key],false,key);
  assert.equal(ROSTER_STATS[V155_MANTIS].archetype,"chaser");
  assert.equal(ROSTER_IDS.includes(V155_MANTIS),false);assert.equal(ALL_ROSTER_IDS.includes(V155_MANTIS),false);
  assert.equal(v155ArtReady(V155_MANTIS),true);
  assert.deepEqual(d.exportProvenance,{topdown:"generated_v155",threeQuarter:"unchanged_alien_base_v10_reuse"});
});

test("the collector cannot spawn or restore in film, Hadley or any non-Archives mission",()=>{
  for(const [id,mission] of Object.entries(MISSION_DEFS)){
    if(id===V155_ARCHIVE.mission)continue;
    const s=create(155,mission.starter??starterWeapon(id),id);
    const before=[s.nextId,s.rng,s.enemies.length];
    assert.equal(addEnemy(s,V155_MANTIS,s.p.x,s.p.y),null,id);
    assert.deepEqual([s.nextId,s.rng,s.enemies.length],before,id);
  }
  for(const id of FILM_MISSIONS)assert.equal(filmTypes(id).has(V155_MANTIS),false,id);
  const s=quiet("mission_extract"),unrelated=addEnemy(s,"fr_resurrection_warrior",s.p.x+70,s.p.y);
  assert.ok(unrelated);
  const doc=JSON.parse(serializeRun(s));
  doc.run.enemies[0].type=V155_MANTIS;
  assert.throws(()=>restoreRun(JSON.stringify(doc)),/variantes de collection des Archives/);
  const deadOnly=JSON.parse(serializeRun(s));
  deadOnly.run.enemies=[];deadOnly.run.stats.kinds=[V155_MANTIS];
  assert.throws(()=>restoreRun(JSON.stringify(deadOnly)),/variantes de collection des Archives/);
});

test("Mantis uses a separate Archives band after five minutes without absorbing any prior expansion band",()=>{
  const {mission,from,bandFrom,bandTo}=V155_ARCHIVE;
  for(const band of [0,.03,.15,bandFrom-.000001,bandTo,.46,.49,.5,.61,.62,.71,.72,.79,.8,.99])
    assert.equal(v155ArchiveType(mission,.5,band,from),null,String(band));
  assert.equal(v155ArchiveType(mission,.5,bandFrom,from-1),null);
  assert.equal(v155ArchiveType("mission_survival",.5,bandFrom,from),null);
  for(const band of [bandFrom,(bandFrom+bandTo)/2,bandTo-.000001]){
    assert.equal(v155ArchiveType(mission,.1,band,from),V155_MANTIS);
    for(const old of [v148ArchiveType,lot2ArchiveType,lot3ArchiveType,lot4ArchiveType])assert.equal(old(mission,.5,band,9999),null);
    assert.equal(factionSquadFor(mission,.5,band),null);
    assert.ok(ROSTER_IDS.includes(archiveRosterType(.5,band,9999)),"the replaced result is only the old generic archive pool");
  }
});

test("film elite and final-boss skins cannot restore the collector while their normal film appearances remain valid",()=>{
  for(const id of FILM_MISSIONS)for(const finalElite of [false,true]){
    const s=quiet(id),enemy=addEnemy(s,"elite",s.p.x+70,s.p.y);
    assert.ok(enemy,id);
    Object.assign(enemy,{skin:eliteSkin(id,finalElite),finalElite});
    const valid=serializeRun(s),restored=restoreRun(valid);
    assert.equal(restored.enemies[0].skin,eliteSkin(id,finalElite),`${id} normal skin`);
    const altered=JSON.parse(valid);
    altered.run.enemies[0].skin=V155_MANTIS;
    assert.throws(()=>restoreRun(JSON.stringify(altered)),/variantes de collection des Archives/,`${id} final=${finalElite}`);
  }
});

test("the real chaser contact, acid death and resumed simulation work for the collector",()=>{
  const s=quiet(),enemy=addEnemy(s,V155_MANTIS,s.p.x+70,s.p.y);
  assert.ok(enemy);
  const hp=s.p.hp,dist=Math.hypot(enemy.x-s.p.x,enemy.y-s.p.y);
  for(let n=0;n<120&&s.p.hp===hp;n++)step(s);
  assert.ok(s.p.hp<hp);assert.ok(Math.hypot(enemy.x-s.p.x,enemy.y-s.p.y)<dist);
  const restored=restoreRun(serializeRun(s));
  assert.equal(restored.enemies[0].type,V155_MANTIS);
  for(let n=0;n<60;n++){step(s);step(restored);}
  assert.equal(serializeRun(restored),serializeRun(s));
  Object.assign(enemy,{x:s.p.x+70,y:s.p.y,hp:1});s.acid=[];
  s.bullets.push({x:enemy.x,y:enemy.y,vx:0,vy:0,damage:100,life:3});step(s);
  assert.ok(enemy.dead);assert.equal(s.acid.length,1);
  assert.ok(s.stats.kinds.includes(V155_MANTIS));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

test("the actual Archives director selects Mantis identically in dorsal and three-quarter views",()=>{
  const a=quiet();a.tick=300*TICK;a.nextSpawn=a.tick;a.eliteMilestones=[...ELITE_TIMES];
  a.bossSpawned=true;a.bossDefeated=true;a.viewProjection="topdown";
  const b=restoreRun(serializeRun(a));b.viewProjection="three-quarter";
  let seen=false;
  for(let n=0;n<360*TICK&&!seen;n++){
    step(a);step(b);assert.equal(a.rng,b.rng);assert.deepEqual(a.enemies,b.enemies);
    seen=a.enemies.some(e=>e.type===V155_MANTIS);
    a.enemies=[];b.enemies=[];
  }
  assert.ok(seen,"an actual seeded director reaches the collector band");
  assert.equal(restoreRun(serializeRun(a)).viewProjection,"topdown");
  assert.equal(restoreRun(serializeRun(b)).viewProjection,"three-quarter");
});

test("both authored views route only to Archives and preserve the selected mission perspective",()=>{
  for(const projection of ["topdown","three-quarter"]){
    const entry={id:V155_MANTIS+(projection==="topdown"?"":"__three_quarter_east"),subjectId:V155_MANTIS,category:"enemy",projection};
    const presence=spriteMissionPresence(entry);
    assert.equal(presence.routes.length,1);assert.equal(presence.routes[0].id,"mission_salvage");
    assert.equal(presence.routes[0].from,300);
    assert.equal(new URL(spriteDestinationHref(presence.routes[0],projection),"https://example.test").searchParams.get("vue"),projection);
  }
});
