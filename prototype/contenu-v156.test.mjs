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
import {v155ArchiveType} from "./contenu-v155.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {V156_SNAKE,V156_ARCHIVE,V156_IDS,V156_ENEMIES,v156ArchiveType,v156ArtReady,v156Registry,v156StateValid} from "./contenu-v156.mjs";

const quiet = (mission="mission_salvage",seed=156) => {
  const s=create(seed,starterWeapon(mission),mission);
  s.nextSpawn=1e9;s.p.reload=1e9;
  return s;
};

test("Snake keeps its NECA edition, inspected source and local gameplay outside historical rosters",()=>{
  const data=JSON.parse(readFileSync(new URL("../data/content-castes-v156.json",import.meta.url),"utf8"));
  assert.deepEqual(data,JSON.parse(JSON.stringify(v156Registry())));
  assert.deepEqual(V156_IDS,[V156_SNAKE]);
  const d=ROSTER_BY_ID[V156_SNAKE];
  assert.equal(d,V156_ENEMIES[0]);
  assert.equal(d.source,"EXT");assert.equal(d.canon,"licensed_collectible");
  assert.equal(d.work,"NECA Kenner Tribute Series 13 (2019)");
  assert.equal(d.centralReference.entityId,"profile.whw.extended.kenner-snake");
  assert.equal(d.gameplayStatus,"ADAPTED_GAMEPLAY");
  assert.equal(d.visualStatus,"GENERATED_REVIEW_PENDING");
  for(const key of ["biologicalCasteClaim","filmAppearanceClaim","metricScaleCertified","officialCombatClaim","productionReady"])assert.equal(d[key],false,key);
  assert.equal(ROSTER_STATS[V156_SNAKE].archetype,"chaser");
  assert.equal(ROSTER_IDS.includes(V156_SNAKE),false);assert.equal(ALL_ROSTER_IDS.includes(V156_SNAKE),false);
  assert.equal(v156ArtReady(V156_SNAKE),true);
  assert.deepEqual(d.exportProvenance,{topdown:"generated_v156",threeQuarter:"generated_v156"});
});

test("no mission outside Archives can spawn the collector or accept its type, skin or historical stats",()=>{
  for(const [id,mission] of Object.entries(MISSION_DEFS)){
    if(id===V156_ARCHIVE.mission)continue;
    const s=create(156,mission.starter??starterWeapon(id),id);
    const before=[s.nextId,s.rng,s.enemies.length];
    assert.equal(addEnemy(s,V156_SNAKE,s.p.x,s.p.y),null,id);
    assert.deepEqual([s.nextId,s.rng,s.enemies.length],before,id);
    for(const payload of [{enemies:[{type:V156_SNAKE}],stats:{kinds:[]}},
      {enemies:[{type:"elite",skin:V156_SNAKE}],stats:{kinds:[]}},
      {enemies:[],stats:{kinds:[V156_SNAKE]}}])
      assert.equal(v156StateValid({missionId:id,...payload}),false,id);
    const deadOnly=JSON.parse(serializeRun(s));
    // The historical drill/cartography save formats have no kill statistics.
    // Exercise this restore channel only where the actual serialized format has it.
    if(deadOnly.run.stats){
      deadOnly.run.stats.kinds=[V156_SNAKE];
      assert.throws(()=>restoreRun(JSON.stringify(deadOnly)),/Snake collector des Archives/,id);
    }
  }
  for(const id of FILM_MISSIONS)assert.equal(filmTypes(id).has(V156_SNAKE),false,id);
  const s=quiet("mission_extract"),unrelated=addEnemy(s,"fr_resurrection_warrior",s.p.x+70,s.p.y);
  assert.ok(unrelated);
  const doc=JSON.parse(serializeRun(s));
  // Both identities use the ordinary chaser profile; preserve mission-specific birth fields.
  doc.run.enemies[0].type=V156_SNAKE;
  assert.throws(()=>restoreRun(JSON.stringify(doc)),/Snake collector des Archives/);
});

test("Snake occupies its own five-minute Archives band without taking another authored selector",()=>{
  const {mission,from,bandFrom,bandTo}=V156_ARCHIVE;
  for(const band of [0,.03,.15,.36,bandFrom-.000001,bandTo,.46,.49,.5,.61,.62,.71,.72,.79,.8,.99])
    assert.equal(v156ArchiveType(mission,.5,band,from),null,String(band));
  assert.equal(v156ArchiveType(mission,.5,bandFrom,from-1),null);
  assert.equal(v156ArchiveType("mission_survival",.5,bandFrom,from),null);
  for(const band of [bandFrom,(bandFrom+bandTo)/2,bandTo-.000001]){
    assert.equal(v156ArchiveType(mission,.1,band,from),V156_SNAKE);
    for(const old of [v148ArchiveType,v155ArchiveType,lot2ArchiveType,lot3ArchiveType,lot4ArchiveType])
      assert.equal(old(mission,.5,band,9999),null,old.name);
    assert.equal(factionSquadFor(mission,.5,band),null);
    assert.ok(ROSTER_IDS.includes(archiveRosterType(.5,band,9999)),"only the prior generic Archives pool is replaced");
  }
});

test("film elite and final-boss skins reject Snake on restore while their film skins remain valid",()=>{
  for(const id of FILM_MISSIONS)for(const finalElite of [false,true]){
    const s=quiet(id),enemy=addEnemy(s,"elite",s.p.x+70,s.p.y);
    assert.ok(enemy,id);
    Object.assign(enemy,{skin:eliteSkin(id,finalElite),finalElite});
    const valid=serializeRun(s),restored=restoreRun(valid);
    assert.equal(restored.enemies[0].skin,eliteSkin(id,finalElite),`${id} normal skin`);
    const altered=JSON.parse(valid);
    altered.run.enemies[0].skin=V156_SNAKE;
    assert.throws(()=>restoreRun(JSON.stringify(altered)),/Snake collector des Archives/,`${id} final=${finalElite}`);
  }
});

test("the Snake chaser approaches, makes contact, leaves generic acid and resumes deterministically",()=>{
  const s=quiet(),enemy=addEnemy(s,V156_SNAKE,s.p.x+70,s.p.y);
  assert.ok(enemy);
  const hp=s.p.hp,dist=Math.hypot(enemy.x-s.p.x,enemy.y-s.p.y);
  for(let n=0;n<120&&s.p.hp===hp;n++)step(s);
  assert.ok(s.p.hp<hp);assert.ok(Math.hypot(enemy.x-s.p.x,enemy.y-s.p.y)<dist);
  const restored=restoreRun(serializeRun(s));
  assert.equal(restored.enemies[0].type,V156_SNAKE);
  for(let n=0;n<60;n++){step(s);step(restored);}
  assert.equal(serializeRun(restored),serializeRun(s));
  Object.assign(enemy,{x:s.p.x+70,y:s.p.y,hp:1});s.acid=[];
  s.bullets.push({x:enemy.x,y:enemy.y,vx:0,vy:0,damage:100,life:3});step(s);
  assert.ok(enemy.dead);assert.equal(s.acid.length,1);
  assert.ok(s.stats.kinds.includes(V156_SNAKE));
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});

test("the real Archives director reaches Snake identically in dorsal and three-quarter views",()=>{
  const a=quiet();a.tick=300*TICK;a.nextSpawn=a.tick;a.eliteMilestones=[...ELITE_TIMES];
  a.bossSpawned=true;a.bossDefeated=true;a.viewProjection="topdown";
  const b=restoreRun(serializeRun(a));b.viewProjection="three-quarter";
  let seen=false;
  for(let n=0;n<360*TICK&&!seen;n++){
    step(a);step(b);assert.equal(a.rng,b.rng);assert.deepEqual(a.enemies,b.enemies);
    seen=a.enemies.some(e=>e.type===V156_SNAKE);
    a.enemies=[];b.enemies=[];
  }
  assert.ok(seen,"an actual seeded director reaches the Snake band");
  assert.equal(restoreRun(serializeRun(a)).viewProjection,"topdown");
  assert.equal(restoreRun(serializeRun(b)).viewProjection,"three-quarter");
});

test("both Snake views route to Archives at five minutes and preserve the selected perspective",()=>{
  for(const projection of ["topdown","three-quarter"]){
    const entry={id:V156_SNAKE+(projection==="topdown"?"":"__three_quarter_east"),subjectId:V156_SNAKE,category:"enemy",projection};
    const presence=spriteMissionPresence(entry);
    assert.equal(presence.routes.length,1);assert.equal(presence.routes[0].id,"mission_salvage");
    assert.equal(presence.routes[0].from,300);
    assert.equal(new URL(spriteDestinationHref(presence.routes[0],projection),"https://example.test").searchParams.get("vue"),projection);
  }
});
