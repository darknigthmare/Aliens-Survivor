import test from "node:test";
import assert from "node:assert/strict";
import {WARRIOR,WARRIOR_DIRECTIONS,warriorDirection,TILE,DOOR_DEFS,create,addEnemy,canExtract,doorCenter,snapshot,step} from "./core.mjs";
import {restoreRun,serializeRun} from "./save.mjs";
import {warriorPose,warriorDrillMessage,drawWarrior} from "./warrior.mjs";

const drill = () => create(110,"weapon_m41a","mission_warrior_drill");
const resume = run => restoreRun(serializeRun(run));
function ticks(run, count, input) {
  for (let n=0; n<count; n++) step(run,input);
}
function approach(run) {
  const enemy = run.enemies[0], poses = new Set();
  for (let n=0; n<220 && enemy.motion.phase === "prowl"; n++) {
    step(run);
    if (enemy.motion.phase === "prowl") poses.add(warriorPose(enemy.motion));
  }
  assert.equal(enemy.motion.phase,"windup");
  assert.equal(warriorPose(enemy.motion),"claw_lift");
  return poses;
}

test("the Warrior approaches on three footfalls, plants both feet and commits to its warned sector", () => {
  const run = drill(), enemy = run.enemies[0];
  assert.equal(run.weaponId,"weapon_motion_tracker");
  assert.equal(enemy.motion.facing,"west");
  assert.deepEqual(approach(run),new Set(["prowl_a","prowl_b","prowl_c"]));
  const before = [enemy.x,enemy.y,enemy.motion.stride];
  const hp = run.p.hp;
  ticks(run,WARRIOR.windupTicks-1);
  assert.equal(run.p.hp,hp);
  assert.deepEqual([enemy.x,enemy.y,enemy.motion.stride],before);
  const copy = resume(run);
  step(run);step(copy);
  assert.equal(run.p.hp,hp-enemy.damage);
  assert.equal(run.warriorDrill,"engaged");
  assert.equal(snapshot(run),snapshot(copy));
  assert.equal(enemy.motion.phase,"recover");
  assert.equal(warriorPose(enemy.motion),"claw_strike");
  for (const [duration,pose] of [[WARRIOR.impactTicks,"claw_sweep"],[8,"claw_retract"],[10,"claw_settle"]]) {
    ticks(run,duration);
    assert.equal(warriorPose(enemy.motion),pose);
    assert.equal(warriorPose(resume(run).enemies[0].motion),pose);
    assert.equal(run.p.hp,hp-enemy.damage);
  }
  ticks(run,WARRIOR.recoverTicks-WARRIOR.impactTicks-18);
  assert.equal(enemy.motion.phase,"prowl");
  assert.equal(run.p.hp,hp-enemy.damage);
});

test("both edges of the drawn claw sector are inclusive at full reach in all eight directions", () => {
  for (const [index,facing] of WARRIOR_DIRECTIONS.entries()) {
    const heading = index > 4 ? (index-8)*Math.PI/4 : index*Math.PI/4;
    for (const sign of [-1,1]) {
      for (const extra of [0,0.001]) {
        const run=drill(), enemy=run.enemies[0];
        Object.assign(enemy.motion,{facing,heading,phase:"windup",remaining:1});
        const angle=heading+sign*(WARRIOR.halfAngle+extra);
        run.p.x=enemy.x+Math.cos(angle)*WARRIOR.reach;
        run.p.y=enemy.y+Math.sin(angle)*WARRIOR.reach;
        step(run);
        assert.equal(run.p.hp,run.p.maxHp-(extra===0?enemy.damage:0));
      }
    }
  }
});

test("sidestepping the locked claw opens the western exit with the live Warrior still in pursuit", () => {
  let run = drill();
  assert(!canExtract(run));
  approach(run);
  const heading = run.enemies[0].motion.heading;
  const hp = run.p.hp;
  const copy = resume(run);
  for (const s of [run,copy]) ticks(s,WARRIOR.windupTicks,{y:1});
  assert.equal(run.enemies[0].motion.heading,heading);
  assert.equal(run.p.hp,hp);
  assert.equal(run.warriorDrill,"evaded");
  assert.deepEqual(snapshot(copy),snapshot(run));
  run=resume(run);
  assert.match(warriorDrillMessage(run),/poursuit/);
  for(let i=0; i<120 && run.state==="run"; i++) {
    const dx=run.exit.x-run.p.x, dy=run.exit.y-run.p.y, length=Math.max(1,Math.hypot(dx,dy));
    step(run,{x:dx/length,y:dy/length,interact:true});
  }
  assert.equal(run.state,"won");
  assert.equal(resume(run).state,"won");
  assert.equal(run.kills,0);
});

test("neutralizing the opponent unlocks the drill as well; its regular acid and XP drops remain", () => {
  const run=drill();
  step(run,{deploy:true});
  for(let i=0;i<400 && run.enemies.length;i++)step(run);
  assert.equal(run.warriorDrill,"neutralized");
  assert.equal(run.kills,1);
  assert(canExtract(resume(run)));
  assert.equal(run.acid.length,1);
  assert.equal(run.drops.length,1);
});

test("closed bulkheads stop an incoming claw and prevent a new warning through the wall", () => {
  const run=create(20,"weapon_motion_tracker");
  const door=DOOR_DEFS[0], c=doorCenter(door);
  Object.assign(run.p,{x:c.x-26,y:c.y});
  const enemy=addEnemy(run,"warrior",c.x+26,c.y);
  run.nextSpawn=10000;
  step(run);
  assert.equal(enemy.motion.phase,"windup");
  step(run,{door:true});
  assert.equal(run.doors[door.id],false);
  ticks(run,130);
  assert.equal(run.p.hp,run.p.maxHp);
  assert.equal(enemy.motion.phase,"prowl");
  assert(enemy.x>door.x*TILE);
});

test("all eight approaches use their own heading and footfalls, keep their bearing at rest and aim with the claw", () => {
  for (const [index,facing] of WARRIOR_DIRECTIONS.entries()) {
    const run=create(42,"weapon_motion_tracker");
    run.nextSpawn=10000;
    const heading=index*Math.PI/4, dx=Math.cos(heading), dy=Math.sin(heading);
    const enemy=addEnemy(run,"warrior",run.p.x-95*dx,run.p.y-95*dy);
    const poses=new Set();
    for(let i=0;i<35;i++) {
      step(run); poses.add(warriorPose(enemy.motion));
      assert.equal(enemy.motion.facing,facing);
    }
    assert.equal(poses.size,3);
    const before={...enemy.motion};
    enemy.speed=0; step(run);
    assert.deepEqual(enemy.motion,before);
    run.p.x=enemy.x+Math.cos(heading+Math.PI/2)*40;
    run.p.y=enemy.y+Math.sin(heading+Math.PI/2)*40;
    step(run);
    assert.equal(enemy.motion.phase,"windup");
    assert.equal(enemy.motion.facing,WARRIOR_DIRECTIONS[(index+2)%8]);
    assert.equal(enemy.motion.facing,warriorDirection(enemy.motion.heading));
    assert.equal(snapshot(resume(run)),snapshot(run));
  }
  const run=create();
  const other=addEnemy(run,"ori_flood_warrior",run.p.x+55,run.p.y);
  assert(!Object.hasOwn(other,"motion"));
});

test("old Warrior saves acquire a facing and counter, malformed attack states and false extractions are rejected", () => {
  const old=create(105,"weapon_motion_tracker");
  const enemy=addEnemy(old,"warrior",old.p.x+85,old.p.y);
  const doc=JSON.parse(serializeRun(old));
  delete doc.run.enemies[0].motion;
  const loaded=restoreRun(JSON.stringify(doc));
  assert.deepEqual(loaded.enemies[0].motion,enemy.motion);
  function reject(change) {
    const doc=JSON.parse(serializeRun(drill()));
    change(doc.run);
    assert.throws(()=>restoreRun(JSON.stringify(doc)),/Sauvegarde invalide/);
  }
  reject(s=>{s.enemies[0].motion.phase="windup"});
  reject(s=>{s.enemies[0].motion.stride=WARRIOR.strideLength});
  reject(s=>{s.enemies[0].motion.facing="up"});
  reject(s=>{s.warriorDrill="neutralized"});
  reject(s=>{s.state="won"});
});

test("the renderer selects the authored direction, respects the ground pivot and retains a fallback marker", () => {
  const run=drill(), actor=run.enemies[0];
  const sprites=Object.fromEntries(WARRIOR_DIRECTIONS.map(side=>[side,{}]));
  for(const side of Object.keys(sprites))for(const id of ["prowl_a","prowl_b","prowl_c","claw_ready","claw_strike","claw_sweep","claw_retract","claw_settle","claw_lift"]) {
    sprites[side][id]={complete:true,naturalWidth:512};
  }
  const calls=[];
  const ctx={save(){},restore(){},translate(){},beginPath(){},moveTo(){},closePath(){},fill(){},stroke(){},ellipse(){},arc(){},drawImage(...args){calls.push(args);}};
  for(const side of WARRIOR_DIRECTIONS) {
    actor.motion.facing=side;actor.motion.phase="prowl";
    for(const [stride,pose] of [[0,"prowl_a"],[8,"prowl_b"],[16,"prowl_c"]]){
      actor.motion.stride=stride;
      drawWarrior(ctx,actor,sprites);
      assert.deepEqual(calls.at(-1),[sprites[side][pose],-36,-72*430/512,72,72]);
    }
    for (const [phase,remaining,pose] of [["windup",30,"claw_lift"],["windup",20,"claw_ready"],["recover",WARRIOR.recoverTicks,"claw_strike"],
      ["recover",30,"claw_sweep"],["recover",22,"claw_retract"],["recover",12,"claw_settle"]]) {
      actor.motion.phase=phase;actor.motion.remaining=remaining;
      drawWarrior(ctx,actor,sprites);
      assert.deepEqual(calls.at(-1),[sprites[side][pose],-36,-72*430/512,72,72]);
    }
  }
  actor.motion.phase="prowl";
  sprites.northeast.prowl_c.naturalWidth=0;
  drawWarrior(ctx,actor,sprites);
  // v1.71 : 8 directions × 9 poses, plus le fondu vers l'appui suivant aux pas 8 et 16 (fraction non nulle de la foulée de 28).
  assert.equal(calls.length,72+16);
});
