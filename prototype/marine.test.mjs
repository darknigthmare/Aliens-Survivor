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
    const ctx=new Proxy({save(){},restore(){},translate(x,y){events.push([x,y])},rotate(a){events.push(a)},
      drawImage(im,...rect){events.push([im.name,...rect])}},{get(o,k){return o[k]??(()=>{})}});
    const ready=name=>({name,complete:true,naturalWidth:512});
    drawMarine(ctx,run,{legs:{[pose.legs]:ready("boots")},torso:{[expected]:ready("armor")}});
    const upperSize = id === "weapon_m56" ? 72 : 56;
    assert.deepEqual(events[0],[run.p.x,run.p.y]);
    assert.deepEqual(events.filter(e=>typeof e==="number"),[pose.legAngle,pose.torsoAngle]);
    assert.deepEqual(events.filter(e=>Array.isArray(e)&&typeof e[0]==="string"),
      [["boots",-28,-28,56,56],["armor",-upperSize/2,-upperSize/2,upperSize,upperSize]]);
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

test("Hicks et Hudson conservent leur tenue de mission et affichent les deux gestes de leur équipement", async () => {
  const {marineTorsoImage} = await import("./marine.mjs");
  const {crewAllowed} = await import("./smartgun-crew.mjs");
  for (const [id, weapon, ready, active] of [
    ["dwayne_hicks","weapon_m41a","m41a","m41a_fire"],
    ["william_hudson","weapon_motion_tracker","tracker_read","tracker_scan"]
  ]) {
    const run = create(119,weapon,"mission_salvage",id);
    const sprites = {crew:{[id+"_"+ready]:{},[id+"_"+active]:{}},torso:{}};
    assert.equal(marineLayers(run).torso,ready);
    assert.equal(marineTorsoImage(sprites,ready,id),sprites.crew[id+"_"+ready]);
    addEnemy(run,"warrior",run.p.x+88,run.p.y);
    step(run,{x:1});
    assert.equal(marineLayers(run).torso,active);
    assert.equal(marineTorsoImage(sprites,active,id),sprites.crew[id+"_"+active]);
    assert.notEqual(sprites.crew[id+"_"+ready],sprites.crew[id+"_"+active]);
    const restored = restoreRun(serializeRun(run));
    assert.equal(restored.crewId,id);
    assert.deepEqual(marineLayers(restored),marineLayers(run));
    assert.equal(crewAllowed(id,"weapon_m56"),false);
  }
});

test("le cycle complet de Ripley emploie sa combinaison civile et deux poses distinctes au M240", async () => {
  const {marineLegImage, marineTorsoImage} = await import("./marine.mjs");
  const run = create(119,"weapon_m240","mission_extract","ellen_ripley");
  const sprites = {crew:{},torso:{},legs:{}};
  const cels = ["idle",...Array.from({length:8},(_,i)=>"walk_"+i),"m240","m240_brace"];
  for (const cel of cels) sprites.crew["ellen_ripley_"+cel]={cel};
  assert.equal(marineLegImage(sprites,"idle",run.crewId).cel,"idle");
  const gait = new Set();
  for (let tick=0;tick<60;tick++) {
    step(run,{x:1});
    const pose = marineLayers(run);
    gait.add(marineLegImage(sprites,pose.legs,run.crewId).cel);
    assert.equal(marineTorsoImage(sprites,pose.torso,run.crewId).cel,"m240");
  }
  assert.equal(gait.size,8);
  addEnemy(run,"warrior",run.p.x+68,run.p.y);
  step(run);
  assert.equal(marineTorsoImage(sprites,marineLayers(run).torso,run.crewId).cel,"m240_brace");
  assert.equal(restoreRun(serializeRun(run)).crewId,"ellen_ripley");
});

test("une arme sans buste propre à l’opérateur utilise le calque équipé disponible", async () => {
  const {marineTorsoImage} = await import("./marine.mjs");
  const {COLONIAL_CREW} = await import("./smartgun-crew.mjs");
  const poses = ["m56","m56_fire","m240","m240_brace","m41a","m41a_fire","service_pistol","service_pistol_fire","unarmed","tracker_read","tracker_scan"];
  const torso = Object.fromEntries(poses.map(pose=>[pose,{pose}]));
  const crew = {mark_drake:{id:"Drake"},jenette_vasquez:{id:"Vasquez"}};
  for (const operator of Object.keys(COLONIAL_CREW)) {
    for (const pose of poses) {
      const actual = marineTorsoImage({crew,torso},pose,operator);
      const expected = pose.startsWith("m56") && Object.hasOwn(crew,operator) ? crew[operator] : torso[pose];
      assert.equal(actual,expected);
    }
  }
});
