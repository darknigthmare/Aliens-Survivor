import test from "node:test";
import assert from "node:assert/strict";
import {create,addEnemy,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {spitterPose,drawSpitter,drawSpitterShot} from "./spitter-art.mjs";

test("the Spitter's four pursuit frames follow travelled distance and stop with its feet", () => {
  const run = create(113,"weapon_motion_tracker");
  run.nextSpawn = 99999;
  const enemy = addEnemy(run,"spitter",run.p.x+50,run.p.y);
  const seen = new Set();
  for (let i=0;i<85;i++) {
    step(run);
    seen.add(spitterPose(enemy,run.tick));
  }
  assert.deepEqual(seen,new Set(["contact_a","passing_a","contact_b","passing_b","alert"]));
  const restored = restoreRun(serializeRun(run));
  assert.deepEqual(restored.enemies[0].motion,enemy.motion);
  const legacy = JSON.parse(serializeRun(run));
  delete legacy.run.enemies[0].motion;
  assert.equal(spitterPose(restoreRun(JSON.stringify(legacy)).enemies[0],run.tick),"alert");
  legacy.run.enemies[0].motion = {...enemy.motion,lastStep:run.tick+1};
  assert.throws(()=>restoreRun(JSON.stringify(legacy)),/Cracheur/);
});

test("the mouth and projectile stay in phase with an actual shot", () => {
  const run = create(113,"weapon_motion_tracker");
  run.nextSpawn = 99999;
  const enemy = addEnemy(run,"spitter",run.p.x+200,run.p.y);
  step(run);
  assert.equal(spitterPose(enemy,run.tick),"brace");
  for (let i=0;i<35;i++) step(run);
  assert.equal(spitterPose(enemy,run.tick),"brace");
  assert.equal(run.enemyShots.length,0);
  step(run);
  assert.equal(run.enemyShots.length,1);
  assert.equal(spitterPose(enemy,run.tick),"release");
  const releaseMotion = restoreRun(serializeRun(run));
  assert.equal(spitterPose(releaseMotion.enemies[0],releaseMotion.tick),"release");
  for (let i=0;i<7;i++) step(run);
  assert.equal(spitterPose(enemy,run.tick),"alert");
  const calls=[];
  const ctx={save(){},restore(){},translate(){},rotate(theta){calls.push(theta);},
    drawImage(...args){calls.push(args);}};
  const ready={complete:true,naturalWidth:512};
  drawSpitter(ctx,enemy,run,{alert:ready});
  assert.equal(calls[0],0);
  assert.deepEqual(calls[1],[ready,-32,-32,64,64]);
  drawSpitterShot(ctx,run.enemyShots[0],{glob:ready});
  assert.deepEqual(calls[3],[ready,-5,-8,16,16]);
});
