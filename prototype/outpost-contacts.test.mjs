import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create,step,addEnemy,WARRIOR,center} from "./core.mjs";
import {archiveDronePose,drawOutpostMine,securitySynthPose} from "./outpost-contacts.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

test("the first controlled archive wave introduces the generic Drone without changing spawn cadence or combat strength",()=>{
  const archive=create(111,"weapon_motion_tracker","mission_salvage");
  const ordinary=create(111,"weapon_motion_tracker","mission_extract");
  for(let i=0;i<61;i++){step(archive);step(ordinary);}
  const drone=archive.enemies[0],warrior=ordinary.enemies[0];
  assert.equal(drone.type,"drone");
  assert.equal(warrior.type,"warrior");
  for (const key of ["id","hp","r","speed","damage","xp","x","y"]) assert.equal(drone[key],warrior[key]);
  assert.equal(archive.nextSpawn,ordinary.nextSpawn);
  assert.equal(archive.rng,ordinary.rng);
  assert.ok(addEnemy(ordinary,"drone",ordinary.p.x,ordinary.p.y)===null);
  assert.equal(serializeRun(restoreRun(serializeRun(archive))),serializeRun(archive));
});
test("the archive Drone telegraphs its claw, retains the sector through save and recovery, and changes supporting leg",()=>{
  const s=create(9,"weapon_motion_tracker","mission_salvage");
  const entry=center(8,21),drone=addEnemy(s,"drone",entry.x,entry.y);
  const m=drone.motion, first=archiveDronePose(m);
  assert.notEqual(archiveDronePose({...m,stride:WARRIOR.strideLength*.75}),first);
  step(s);
  assert.equal(archiveDronePose(m),"claw_ready");
  const restored=restoreRun(serializeRun(s));
  for(let i=0;i<WARRIOR.windupTicks;i++) {step(s);step(restored);}
  assert.equal(archiveDronePose(m),"claw_strike");
  assert.equal(s.p.hp,92);
  assert.equal(serializeRun(restored),serializeRun(s));
});
test("deployed mines visibly switch asset on the same tick as the simulation arming threshold",()=>{
  const calls=[],ctx={drawImage:(...args)=>calls.push(args)};
  const art={arming:{complete:true,naturalWidth:256},armed:{complete:true,naturalWidth:256}};
  const run=create(2,"weapon_mines");
  addEnemy(run,"warrior",run.p.x+140,run.p.y);
  step(run);
  const [mine]=run.mines;
  drawOutpostMine(ctx,mine,mine.armAt-1,art);
  drawOutpostMine(ctx,mine,mine.armAt,art);
  assert.deepEqual(calls,[[art.arming,mine.x-11,mine.y-11,22,22],[art.armed,mine.x-11,mine.y-11,22,22]]);
  const files=JSON.parse(readFileSync(new URL("../data/outpost-contacts.v118.json",import.meta.url),"utf8"));
  assert.deepEqual(files.sprites.map(s=>s.pose),["stalk_a","stalk_b","claw_ready","claw_strike","arming","armed","security_stride","security_pass","security_aim","security_fire"]);
});

test("the security synthetic occupies a reachable late wave slot in Archives only (bible 06 : one continuity per Extraction)",()=>{
  const run=create(13824,"weapon_motion_tracker","mission_salvage");
  run.tick=111*60;
  step(run);
  const guard=run.enemies.find(e=>e.type==="security_synth");
  assert.ok(guard);
  assert.deepEqual([guard.hp,guard.r,guard.speed,guard.damage],[50,11,45,7]);
  assert.equal(run.enemies.some(e=>e.type==="working_joe"),false);
  const outpost=create(13824,"weapon_motion_tracker","mission_extract");
  outpost.tick=111*60;
  step(outpost);
  assert.equal(outpost.enemies.some(e=>e.type==="security_synth"),false);
});
test("guard poses follow the kinetic discharge, walking distance and locked aim after restoring a legacy save",()=>{
  const s=create(8,"weapon_motion_tracker");
  s.nextSpawn=99999;
  const guard=addEnemy(s,"security_synth",s.p.x+125,s.p.y);
  const document=JSON.parse(serializeRun(s));
  delete document.run.enemies[0].motion;
  const legacy=restoreRun(JSON.stringify(document));
  assert.deepEqual(legacy.enemies[0].motion,guard.motion);
  step(s);step(legacy);
  assert.equal(guard.windup,36);
  assert.equal(securitySynthPose(guard,s.tick),"security_aim");
  for(let n=0;n<36;n++){step(s);step(legacy);}
  assert.equal(s.enemyShots[0].kind,"kinetic");
  assert.equal(s.enemyShots[0].damage,7);
  assert.equal(securitySynthPose(guard,s.tick),"security_fire");
  // Migrated motion can be inserted after the additive birth-alert metadata.
  // Compare every saved value; object-key insertion order is not simulation state.
  assert.deepEqual(JSON.parse(serializeRun(legacy)),JSON.parse(serializeRun(s)));
  for(let n=0;n<8;n++)step(s);
  assert.equal(securitySynthPose(guard,s.tick),"security_aim");

  // Chasing outside projectile range uses the two walking legs.
  Object.assign(s.p,center(19,21));Object.assign(guard,center(4,21));
  const poses=new Set();
  for(let n=0;n<48;n++) {step(s);poses.add(securitySynthPose(guard,s.tick));}
  assert.deepEqual(poses,new Set(["security_stride","security_pass"]));
});

test("Archive Drone kills leave one timed cosmetic body, including across legacy and current saves",()=>{
  const run=create(10,"weapon_motion_tracker","mission_salvage");
  run.nextSpawn=10000;
  const old=JSON.parse(serializeRun(run));delete old.run.archiveRemains;
  assert.deepEqual(restoreRun(JSON.stringify(old)).archiveRemains,[]);
  const drone=addEnemy(run,"drone",run.p.x+65,run.p.y);
  assert.ok(drone);
  drone.hp=1;
  for(let n=0;n<2;n++)
    run.bullets.push({x:drone.x-1,y:drone.y,vx:60,vy:0,damage:2,life:2});
  step(run);
  assert.equal(run.archiveRemains.length,1);assert.equal(run.enemies.length,0);
  assert.equal(run.kills,1);assert.equal(run.drops.length,1);assert.equal(run.acid.length,1);
  const saved=JSON.parse(serializeRun(run));
  for (const mutate of [d=>d.archiveRemains.push(d.archiveRemains[0]),d=>d.archiveRemains[0].at=d.tick+1,
    d=>d.archiveRemains[0].heading=9,d=>d.archiveRemains[0].id=d.nextId]) {
    const corrupt=structuredClone(saved);mutate(corrupt.run);
    assert.throws(()=>restoreRun(JSON.stringify(corrupt)));
  }
  const restored=restoreRun(JSON.stringify(saved));
  for(let i=0;i<359;i++){
    if (i===250) for (const state of [run,restored]) {
      // The existing acid has dissipated. Standing on the remaining artwork
      // must pick up XP once without pushing or hurting the Marine.
      const body=state.archiveRemains[0];
      Object.assign(state.p,{x:body.x,y:body.y});
    }
    step(run);step(restored);
  }
  assert.equal(run.archiveRemains.length,1);
  step(run);step(restored);
  assert.equal(run.archiveRemains.length,0);
  assert.equal(serializeRun(restored),serializeRun(run));
  assert.equal(run.kills,1);assert.equal(run.drops.length,0);assert.equal(run.p.xp,3);assert.equal(run.p.hp,100);
});
