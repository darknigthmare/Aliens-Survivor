import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld, blocked, clearSight, decodeWorld, encodeWorld, getZone, interact, nearbyAction,
  nextGoal, operationsLinked, stepWorld} from "./world-engine.mjs";

const {breaker,objective,vents,duration}=hadley.operations;
const terminal=hadley.objectives[objective];
const sector=getZone(hadley,terminal.zone);
const resume=s=>decodeWorld(encodeWorld(s),hadley);
const contacts=s=>s.enemies.filter(e=>e.signalWave);
function place(s,p) {
  s.zone=p.zone;
  Object.assign(s.player,{x:p.x,y:p.y});
}
function advance(s,seconds,input={}) {
  for (let i=0;i<Math.round(seconds*60);i++) stepWorld(hadley,s,input,1/60);
}
function startTransfer() {
  const s=beginWorld(hadley);
  place(s,terminal);
  assert.equal(nearbyAction(hadley,s),undefined);
  interact(hadley,s);
  assert.deepEqual(nextGoal(hadley,s),breaker);
  place(s,breaker);
  assert.match(interact(hadley,s),/Courant rétabli/);
  assert.equal(resume(s).operations.phase,"powered");
  assert.equal(nextGoal(hadley,s),terminal);
  place(s,terminal);
  assert.match(interact(hadley,s),/Transfert lancé/);
  assert.deepEqual(s.checked,[]);
  assert.equal(operationsLinked(hadley,s),true);
  return s;
}

test("the Operations signal pauses outside its radius and resumes across a sector change and a save",()=>{
  let s=startTransfer();
  assert.ok(vents.every(p=>!blocked(sector,p.x,p.y) && clearSight(sector,p,terminal)));
  advance(s,1);
  const reached=s.operations.elapsed;
  place(s,breaker);
  advance(s,5);
  assert.equal(s.operations.elapsed,reached);
  place(s,hadley.start);
  advance(s,1);
  s=resume(s);
  assert.equal(s.operations.elapsed,reached);
  assert.ok(contacts(s).every(e=>e.hp===0));
  place(s,terminal);
  advance(s,2.1);
  assert.deepEqual(contacts(s).map(e=>e.hp),[45,0]);
  s=resume(s);
  advance(s,16,{fire:true});
  assert.equal(s.kills,2);
  assert.equal(s.operations.phase,"complete");
  assert.equal(s.operations.elapsed,duration);
  assert.deepEqual(s.checked,[objective]);
  assert.equal(nextGoal(hadley,s),hadley.objectives[1]);
  assert.deepEqual(resume(s).checked,[objective]);
  advance(s,2);
  assert.deepEqual(s.checked,[objective]);
  assert.equal(s.result,"playing");
});

test("the transfer cannot advance through a wall or while the marine is lost",()=>{
  const s=startTransfer();
  // The divider immediately north of the console separates it from the lab.
  s.player.y=68;
  assert.equal(operationsLinked(hadley,s),false);
  advance(s,1);
  assert.equal(s.operations.elapsed,0);
  place(s,terminal);
  s.result="lost";
  advance(s,20);
  assert.equal(s.operations.elapsed,0);
});

test("old Hadley saves keep their plan progress without reviving unscheduled Warriors",()=>{
  for(const done of [false,true]) {
    const s=beginWorld(hadley);
    delete s.operations;
    s.enemies=s.enemies.filter(e=>!e.signalWave);
    if(done)s.checked=[objective,2];
    const restored=resume(s);
    assert.equal(restored.operations.phase,done?"complete":"idle");
    assert.deepEqual(restored.checked,s.checked);
    assert.deepEqual(contacts(restored).map(e=>e.hp),[0,0]);
    assert.ok(resume(restored));
  }
  const bad=startTransfer();
  contacts(bad)[0].hp=45;
  assert.equal(resume(bad),null);
});

test("a Hadley Warrior locks its claw direction, persists mid-swing and can miss a sidestep",()=>{
  let s=startTransfer();
  advance(s,3.1);
  const enemy=contacts(s)[0];
  Object.assign(enemy,{x:terminal.x+2,y:terminal.y});
  stepWorld(hadley,s,{},1/60);
  assert.equal(enemy.motion.phase,"windup");
  assert.equal(enemy.motion.facing,"west");
  const standing=resume(s);
  advance(standing,.5);
  assert.equal(standing.hp,91);
  assert.equal(contacts(standing)[0].motion.phase,"recover");
  s=resume(s);
  advance(s,.5,{y:1,sprint:true});
  assert.equal(s.hp,100);
  assert.equal(contacts(s)[0].motion.facing,"west");
  assert.equal(contacts(s)[0].motion.phase,"recover");
});
