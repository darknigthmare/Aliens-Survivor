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

test("the security synthetic occupies a reachable late wave slot in each of the two survival contracts",()=>{
  for (const mission of ["mission_extract","mission_salvage"]) {
    const run=create(13824,"weapon_motion_tracker",mission);
    run.tick=111*60;
    step(run);
    const guard=run.enemies.find(e=>e.type==="security_synth");
    assert.ok(guard);
    assert.deepEqual([guard.hp,guard.r,guard.speed,guard.damage],[50,11,45,7]);
    assert.equal(run.enemies.some(e=>e.type==="working_joe"),false);
  }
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
  assert.deepEqual(serializeRun(legacy),serializeRun(s));
  for(let n=0;n<8;n++)step(s);
  assert.equal(securitySynthPose(guard,s.tick),"security_aim");

  // Chasing outside projectile range uses the two walking legs.
  Object.assign(s.p,center(19,21));Object.assign(guard,center(4,21));
  const poses=new Set();
  for(let n=0;n<48;n++) {step(s);poses.add(securitySynthPose(guard,s.tick));}
  assert.deepEqual(poses,new Set(["security_stride","security_pass"]));
});
