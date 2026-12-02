import test from "node:test";
import assert from "node:assert/strict";
import {NEST,QUEEN_MISSION,queenInstruction} from "./queen-site.mjs";
import {create,step,choose,canExtract,fits,center,addEnemy,interactDoor,MISSION_DEFS} from "./core.mjs";
import {restoreRun,serializeRun,savedQueenState} from "./save.mjs";
import {observeField,consumeField} from "./field-cues.mjs";

const fresh=()=>create(1986,"weapon_m41a",QUEEN_MISSION);
function advance(run,input={}) {
  if (run.state==="upgrade") choose(run,run.offers[0]);
  step(run,input);
}
function walk(run,point) {
  for(let i=0;i<1000;i++) {
    const dx=point.x-run.p.x,dy=point.y-run.p.y, length=Math.hypot(dx,dy);
    if (length<3) return;
    assert.equal(run.state==="dead",false,queenInstruction(run));
    advance(run,{x:dx/length,y:dy/length});
  }
  assert.fail("Chemin bloqué vers "+JSON.stringify(point));
}
function callLift(run) {
  walk(run,center(24,23)); walk(run,center(27,20)); walk(run,NEST.call);
  advance(run,{interact:true});
  assert.equal(run.queen.phase,"defense");
}
function awaitBreach(run) {
  for(let n=0;n<=NEST.defenseTicks+NEST.ruptureTicks && run.queen.phase!=="escape";n++) advance(run);
  assert.equal(run.queen.phase,"escape");
}

test("the landing resume label only accepts validated Queen saves",()=>{
  assert.equal(savedQueenState(null),null);
  assert.equal(savedQueenState("{broken"),null);
  assert.equal(savedQueenState(serializeRun(create())),null);
  assert.equal(savedQueenState(serializeRun(fresh())),"playing");
  const invalid=fresh();
  callLift(invalid);
  invalid.queen.action="charge";
  invalid.queen.actionAt=invalid.tick+NEST.chargeTicks;
  assert.throws(()=>restoreRun(serializeRun(invalid)),/incompatible/);
  assert.equal(savedQueenState(serializeRun(invalid)),null);
});

test("eight contracts include the LV-426 nest, a locked lift and actual eggs",()=>{
  const run=fresh();
  assert.ok(Object.hasOwn(MISSION_DEFS,QUEEN_MISSION));
  assert.equal(run.enemies.length,4);
  assert.ok(run.enemies.every(e=>e.type==="egg"));
  assert.ok(!canExtract(run));
  assert.ok(!fits(run.grid,NEST.grille.x,NEST.grille.y,10));
  assert.ok(!interactDoor(run));
  assert.equal(addEnemy(create(),"queen",NEST.seat.x,NEST.seat.y),null);
  assert.equal(serializeRun(restoreRun(serializeRun(run))),serializeRun(run));
});

test("walk from approach through defense and rupture, restore during escape and board with the Queen alive",()=>{
  let run=fresh();
  observeField(run);
  callLift(run);
  assert.equal(run.terminal.activated,true);
  assert.ok(consumeField(run).some(c=>c.id==="queenAwaken"));
  // Regroup beside the second console while the physical grille is still shut.
  walk(run,center(39,15));walk(run,NEST.breaker);
  awaitBreach(run);
  assert.ok(consumeField(run).some(c=>c.id==="queenBreach"));
  const queen=run.enemies.find(e=>e.type==="queen");
  assert.ok(queen.r>32 && fits(run.grid,queen.x,queen.y,queen.r));
  assert.ok(fits(run.grid,NEST.grille.x,NEST.grille.y,run.p.r));
  assert.ok(!fits(run.grid,NEST.grille.x,NEST.grille.y,queen.r));
  assert.equal(canExtract(run),false);
  const prior=serializeRun(run);
  run=restoreRun(prior);
  assert.equal(serializeRun(run),prior);
  advance(run,{interact:true});
  assert.equal(canExtract(run),true);
  walk(run,center(34,21));walk(run,center(26,14));walk(run,center(22,14));walk(run,NEST.lift);
  advance(run,{interact:true});
  assert.equal(run.bossDefeated,false);
  assert.equal(run.state,"won");
  assert.equal(restoreRun(serializeRun(run)).state,"won");
  assert.equal(savedQueenState(serializeRun(run)),"complete");
});

test("the tail and charge lock a bearing, give a warning and can both miss a sidestep",()=>{
  const run=fresh();
  callLift(run);
  awaitBreach(run);
  const e=run.enemies.find(e=>e.type==="queen");
  // Combat-fixture positions, tested inside the real brood-room geometry.
  run.enemies=[e];
  Object.assign(e,center(31,19));
  Object.assign(run.p,{x:e.x+85,y:e.y});
  run.queen.action="watch";
  run.p.reload=2000;
  observeField(run);
  advance(run);
  assert.equal(run.queen.action,"tailWindup");
  assert.ok(consumeField(run).some(c=>c.id==="queenTailWindup"));
  const angle=run.queen.heading, health=run.p.hp;
  for (let n=0;n<48;n++) advance(run,{y:1});
  assert.equal(run.queen.heading,angle);
  assert.equal(run.p.hp,health);
  assert.ok(consumeField(run).some(c=>c.id==="queenTail"));
  Object.assign(e,center(31,19));Object.assign(run.p,{x:e.x-188,y:e.y});
  run.queen.action="watch";
  advance(run);
  assert.equal(run.queen.action,"chargeWindup");
  for(let n=0;n<56;n++) advance(run,{y:-1});
  assert.equal(run.queen.action,"chargeWindup");
  const x=e.x;
  for(let n=0;n<48;n++) advance(run);
  assert.ok(e.x<x-100);
  assert.equal(run.p.hp,health);
  assert.ok(consumeField(run).some(c=>c.id==="queenCharge"));
  assert.ok(fits(run.grid,e.x,e.y,e.r));
});

test("departure expires in simulation time, preserves pause and rejects forged mission states",()=>{
  const run=fresh();
  callLift(run);
  awaitBreach(run);
  run.tick=run.queen.deadline-1;
  run.paused=true;
  advance(run);
  assert.equal(run.state,"run");
  run.paused=false;
  advance(run);
  assert.equal(run.state,"dead");
  assert.match(queenInstruction(run),/reparti/);
  assert.equal(restoreRun(serializeRun(run)).state,"dead");
  assert.equal(savedQueenState(serializeRun(run)),"lost");
  const tamper=JSON.parse(serializeRun(fresh()));
  tamper.run.queen.freed=true;
  assert.throws(()=>restoreRun(JSON.stringify(tamper)),/monte-charge/);
});

test("a wall stops a Queen charge and exposes a recovery, defeating her preserves the timed escape objective",()=>{
  const run=fresh();
  callLift(run);awaitBreach(run);
  const queen=run.enemies.find(e=>e.type==="queen");
  run.enemies=[queen];
  Object.assign(queen,center(25,21));Object.assign(run.p,center(27,21));
  Object.assign(run.queen,{action:"charge",heading:Math.PI,actionAt:run.tick+49});
  observeField(run);
  for(let n=0;n<18;n++) advance(run);
  assert.equal(run.queen.action,"stagger");
  assert.ok(consumeField(run).some(c=>c.id==="queenStagger"));
  assert.ok(fits(run.grid,queen.x,queen.y,queen.r));
  const hp=queen.hp;
  run.bullets.push({x:queen.x,y:queen.y,vx:0,vy:0,damage:10,life:2});
  advance(run);
  assert.equal(queen.hp,hp-15);
  run.bullets.push({x:queen.x,y:queen.y,vx:0,vy:0,damage:NEST.queenHp,life:2});
  advance(run);
  assert.equal(run.bossDefeated,true);
  assert.ok(consumeField(run).some(c=>c.id==="queenFall"));
  assert.ok(!canExtract(run));
  assert.equal(restoreRun(serializeRun(run)).bossDefeated,true);
});
