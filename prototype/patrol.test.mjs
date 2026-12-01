import test from "node:test";
import assert from "node:assert/strict";
import {create, step, canExtract} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";

test("the patrol opens once at the beacon, survives a save and finishes at the west exit", () => {
  let run = create(111,"weapon_pistol","mission_hangar_patrol");
  assert.equal(run.weaponId,"weapon_m41a");
  step(run,{interact:true});
  assert.equal(run.terminal.activated,false);
  while (run.p.x < run.terminal.x - 20) step(run,{x:1});
  step(run,{interact:true});
  step(run,{interact:true});
  assert.equal(run.enemies.length,2);
  assert(!canExtract(run));
  run = restoreRun(serializeRun(run));
  for (let n=0; n<900 && !canExtract(run); n++) step(run);
  assert.equal(run.kills,2);
  assert(canExtract(run));
  while (run.p.x > run.exit.x + 20) step(run,{x:-1});
  step(run,{interact:true});
  assert.equal(run.state,"won");
  assert.equal(restoreRun(serializeRun(run)).state,"won");
});

test("a patrol save cannot clear the bay before starting or lose an active contact", () => {
  const run = create(111,"weapon_m41a","mission_hangar_patrol");
  run.state="won";
  assert.throws(()=>restoreRun(serializeRun(run)),/patrouille/);
  run.state="run";
  run.terminal.activated=true;
  assert.throws(()=>restoreRun(serializeRun(run)),/patrouille/);
});

test("Marine strides follow distance, stop at a wall and migrate from the previous save", () => {
  const run=create(111,"weapon_m41a","mission_hangar_patrol");
  step(run,{x:-1});
  assert.equal(Math.abs(run.p.marineHeading),Math.PI);
  assert.equal(run.p.marineStride,3);
  for (let n=0; n<120; n++) step(run,{x:-1});
  const planted=run.p.marineStride;
  step(run,{x:-1});
  assert.equal(run.p.marineStride,planted);
  const legacy=JSON.parse(serializeRun(run));
  delete legacy.run.p.marineStride;
  delete legacy.run.p.marineHeading;
  legacy.run.p.angle=-1;
  const restored=restoreRun(JSON.stringify(legacy));
  assert.equal(restored.p.marineStride,0);
  assert.equal(restored.p.marineHeading,-1);
});

test("the motion tracker has four moving footfalls and returns to reading at rest", async () => {
  const {marinePose} = await import("./marine.mjs");
  const run = create(112,"weapon_motion_tracker","mission_warrior_drill");
  assert.equal(marinePose(run),"tracker_read");
  step(run);
  assert.equal(marinePose(run),"tracker_scan");
  const walk = new Set();
  for (let i=0; i<18; i++) {
    step(run,{x:-1});
    walk.add(marinePose(run));
  }
  assert.deepEqual(walk,new Set(["tracker_patrol_a","tracker_passing_a","tracker_patrol_b","tracker_passing_b"]));
  assert.equal(marinePose(restoreRun(serializeRun(run))),marinePose(run));
  for (let i=0; i<32; i++) step(run);
  assert.equal(marinePose(run),"tracker_read");
  const old=JSON.parse(serializeRun(run));
  delete old.run.p.marineLastStep;
  assert.equal(marinePose(restoreRun(JSON.stringify(old))),"tracker_read");
});

test("the incinerator brace follows a real emission by the player's primary equipment", async () => {
  const {marinePose} = await import("./marine.mjs");
  const {addEnemy} = await import("./core.mjs");
  const run=create(112,"weapon_m240");
  assert.equal(marinePose(run),"m240_patrol_a");
  for (let i=0; i<8; i++) step(run,{x:1});
  assert.equal(marinePose(run),"m240_patrol_b");
  addEnemy(run,"warrior",run.p.x,run.p.y+70);
  step(run);
  assert.equal(marinePose(run),"m240_brace");
  assert.equal(run.p.marineHeading,run.p.angle);
  assert(run.p.angle>1.3);
  for (let i=0; i<7; i++) step(run);
  assert.equal(marinePose(run),"m240_patrol_b");
  assert.equal(marinePose({...run,weaponId:"weapon_m41a"}),"m41a_patrol_b");
});
