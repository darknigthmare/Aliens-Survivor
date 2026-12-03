import test from "node:test";
import assert from "node:assert/strict";
import {addEnemy, create, step} from "./core.mjs";
import {marineLayers, drawMarine} from "./marine.mjs";
import {serializeRun, restoreRun} from "./save.mjs";

test("actual travel drives eight steps while the tracker can pulse or settle independently", () => {
  const run = create(113,"weapon_motion_tracker","mission_warrior_drill");
  assert.equal(marineLayers(run).legs,"idle");
  assert.equal(marineLayers(run).torso,"tracker_read");
  const frames = new Set(), upperPoses = new Set();
  for (let i=0; i<35; i++) {
    step(run,{x:-1});
    const pose = marineLayers(run);
    frames.add(pose.legs);
    upperPoses.add(pose.torso);
  }
  assert.equal(frames.size,8);
  assert.deepEqual(upperPoses,new Set(["tracker_read","tracker_scan"]));
  step(run);
  assert.equal(marineLayers(run).legs,"idle");
  for (let i=0; i<100; i++) step(run,{x:-1});
  assert.equal(marineLayers(run).legs,"idle");
});

test("shots can turn just the torso and use the same hip when the two layers rotate", () => {
  for (const [id,expected] of [["weapon_m41a","m41a_fire"],["weapon_m56","m56_fire"],["weapon_m240","m240_brace"],["weapon_pistol","service_pistol_fire"]]) {
    const run = create(113,id);
    addEnemy(run,"warrior",run.p.x+80,run.p.y);
    step(run,{y:1});
    const pose = marineLayers(run);
    assert.equal(pose.torso,expected);
    assert.equal(run.p.marineLastShot,run.tick);
    assert.equal(run.p.marineTravelHeading,Math.PI/2);
    assert.ok(Math.abs(pose.legAngle - pose.torsoAngle)>1);
    assert.ok(Math.abs(pose.torsoAngle)<0.1);
    assert.deepEqual(marineLayers(restoreRun(serializeRun(run))),pose);
    const events=[];
    const ctx={save(){},restore(){},translate(x,y){events.push([x,y])},rotate(a){events.push(a)},
      drawImage(im,...rect){events.push([im.name,...rect])}};
    const ready=name=>({name,complete:true,naturalWidth:512});
    drawMarine(ctx,run,{legs:{[pose.legs]:ready("boots")},torso:{[expected]:ready("armor")}});
    const upperSize = id === "weapon_m56" ? 72 : 56;
    assert.deepEqual(events,[[run.p.x,run.p.y],pose.legAngle,["boots",-28,-28,56,56],
      pose.torsoAngle,["armor",-upperSize/2,-upperSize/2,upperSize,upperSize]]);
  }
});

test("the smartgun settles back into its harness between automatic shots", () => {
  const run = create(114,"weapon_m56");
  assert.equal(marineLayers(run).torso, "m56");
  addEnemy(run,"warrior",run.p.x + 80,run.p.y);
  step(run,{y:1});
  const heading = run.p.marineHeading;
  for (let i = 1; i <= 4; i++) {
    step(run,{y:1});
    const pose = marineLayers(run);
    assert.equal(pose.torso, i < 4 ? "m56_fire" : "m56");
    assert.equal(pose.torsoAngle, heading);
  }
});

test("backpedalling reverses the foot cycle while the Marine continues to face the contact", () => {
  const run=create(113,"weapon_m41a");
  addEnemy(run,"warrior",run.p.x+90,run.p.y);
  step(run,{x:-1}); step(run,{x:-1});
  const pose=marineLayers(run);
  assert.equal(pose.legs,"walk_7");
  assert.ok(Math.abs(pose.legAngle)<0.1);
  assert.ok(Math.abs(pose.torsoAngle)<0.1);
  assert.equal(marineLayers({...run, tick:run.tick+5}).torso,"m41a");
});

test("the incinerator recovers after seven ticks and artwork falls back together on slow loads", () => {
  const run=create(112,"weapon_m240");
  assert.equal(marineLayers(run).torso,"m240");
  addEnemy(run,"warrior",run.p.x,run.p.y+70);
  step(run);
  assert.equal(marineLayers(run).torso,"m240_brace");
  const old=JSON.parse(serializeRun(run));
  delete old.run.p.marineLastShot;
  delete old.run.p.marineTravelHeading;
  assert.equal(marineLayers(restoreRun(JSON.stringify(old))).torso,"m240_brace");
  for(let i=0;i<7;i++)step(run);
  assert.equal(marineLayers(run).torso,"m240");
  let circles=0;
  const ctx={save(){},restore(){},translate(){},beginPath(){},arc(){circles++},fill(){},stroke(){}};
  drawMarine(ctx,run,{legs:{idle:{complete:true,naturalWidth:512}},torso:{m240:{complete:false}}});
  assert.equal(circles,1);
  const bad=JSON.parse(serializeRun(run));
  bad.run.p.marineTravelHeading=4;
  assert.throws(()=>restoreRun(JSON.stringify(bad)),/orientation/);
});

test("les opérateurs du M56 conservent leur tenue, leurs appuis et leur identité après reprise", async () => {
  const {marineTorsoImage,crewRecoil} = await import("./marine.mjs");
  const crew = {jenette_vasquez:{}, mark_drake:{}};
  const sprites = {crew, torso:{m56:{}}};
  for (const id of Object.keys(crew)) {
    const run = create(118,"weapon_m56","mission_extract",id);
    assert.equal(marineTorsoImage(sprites,marineLayers(run).torso,id),crew[id]);
    addEnemy(run,"warrior",run.p.x+80,run.p.y);
    step(run,{y:1});
    assert.equal(marineTorsoImage(sprites,marineLayers(run).torso,id),crew[id]);
    assert.ok(crewRecoil(run)>0);
    assert.equal(restoreRun(serializeRun(run)).crewId,id);
    for (let i=0;i<4;i++) step(run,{y:1});
    assert.equal(crewRecoil(run),0);
  }
  const legacy=JSON.parse(serializeRun(create(1,"weapon_m56")));
  delete legacy.run.crewId;
  assert.equal(restoreRun(JSON.stringify(legacy)).crewId,"marine");
  legacy.run.crewId="inconnu";
  assert.throws(()=>restoreRun(JSON.stringify(legacy)),/opérateur/);
  assert.throws(()=>create(1,"weapon_m56","mission_hangar_patrol","mark_drake"),/incompatible/);
});
