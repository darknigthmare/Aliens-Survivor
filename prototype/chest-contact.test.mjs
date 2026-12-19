import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, cancelChestChoice, deferredChest, openSurvivalChest,
  equipWeapon, raisePassive, clearLine, fits, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {CRATE, SURVIVAL, starterWeapon} from "./survival.mjs";
import {NEST} from "./queen-site.mjs";
import {BETTY} from "./betty.mjs";

function run(id="mission_survival"){
  const s=create(135,starterWeapon(id),id);
  s.nextSpawn=10**9;
  s.p.rank=8;
  for(const item of s.supportWeapons)item.rank=8;
  return s;
}
function box(s,kind="elite"){
  s.chests.push({x:s.p.x,y:s.p.y,kind});
}
function reload(s){
  const raw=serializeRun(s), restored=restoreRun(raw);
  assert.equal(serializeRun(restored),raw);
  return restored;
}

test("cancelling an automatic chest survives movement and reload until an explicit interaction",()=>{
  for(const id of ["mission_survival","mission_survival_apc","mission_survival_endless","mission_survival_f79",
    "mission_hunt_lv426","mission_queen_operation","mission_betty_route"]){
    let s=run(id);
    box(s,"boss");step(s);
    assert.equal(s.pendingChest?.type,"complete",id);
    assert.ok(cancelChestChoice(s));
    assert.equal(s.chestRewards.bosses,0);
    assert.match(s.events.at(-1).text,/Interagir/);
    s=reload(s);
    const start=s.p.x;
    for(let i=0;i<30;i++)step(s,{x:i<4?1:0});
    assert.ok(s.p.x>start,id);
    assert.equal(s.state,"run",id);
    assert.equal(deferredChest(s),s.chests[0]);
    const before=s.tick;
    step(s,{interact:true});
    assert.equal(s.tick,before);
    assert.equal(s.pendingChest.kind,"boss");
    s=reload(s);
    assert.ok(choose(s,s.offers[1]));
    assert.equal(s.chestRewards.bosses,1);
    assert.equal(s.chests.length,0);
    assert.equal(deferredChest(s),null);
    assert.equal(cancelChestChoice(s),false);
  }
});

test("manual contracts retain their original loose chest after cancelling",()=>{
  for(const id of ["mission_extract","mission_salvage","mission_queen_lv426"]){
    const s=run(id);box(s);
    const chest={...s.chests[0]};
    step(s);assert.equal(s.state,"run");
    step(s,{interact:true});assert.ok(cancelChestChoice(s));
    assert.deepEqual(reload(s).chests,[chest]);
    assert.equal(deferredChest(s),null);
    step(s);assert.equal(s.state,"run");
    step(s,{interact:true});assert.equal(s.state,"upgrade");
  }
});

test("a deferred evolution reopens on re-entry and does not suppress a second chest",()=>{
  const s=run();
  s.p.cadence=3;
  assert.ok(equipWeapon(s,"weapon_m56"));
  s.supportWeapons[0].rank=8;
  for(let i=0;i<3;i++)assert.ok(raisePassive(s,"passive_stabilizer"));
  box(s,"boss");box(s);
  step(s);assert.equal(s.pendingChest.type,"evolution");assert.ok(cancelChestChoice(s));
  step(s);assert.equal(s.pendingChest.kind,"elite");assert.ok(cancelChestChoice(s));
  step(s);assert.equal(s.state,"run");assert.ok(s.chests.every(c=>c.deferred));
  for(let i=0;i<15;i++)step(s,{x:1});
  assert.ok(s.chests.every(c=>!Object.hasOwn(c,"deferred")));
  for(let i=0;i<15;i++)step(s,{x:-1});
  assert.equal(s.pendingChest.kind,"boss");
  assert.equal(s.pendingChest.type,"evolution");
  assert.ok(choose(s,"evolve:weapon_m41a"));
  assert.equal(s.chestRewards.bosses,1);assert.equal(s.chests.length,1);
  step(s);assert.equal(s.chests.length,0);
  assert.ok(s.evolved&&s.supportWeapons[0].evolved);
});

test("an automatic choice and its explicit reopening both stop before a lethal hit",()=>{
  const s=run();box(s);
  s.p.hp=1;
  s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:2,damage:5,kind:"kinetic"});
  const rng=s.rng;
  step(s);assert.ok(cancelChestChoice(s));
  step(s,{interact:true});assert.equal(s.rng,rng);
  const back=reload(s);
  assert.equal(back.state,"upgrade");assert.equal(back.p.hp,1);
  assert.equal(back.enemyShots[0].life,2);
  assert.ok(cancelChestChoice(back));
  step(back);assert.equal(back.state,"dead");
  assert.equal(reload(back).chests.length,1);
});

test("a contact choice cancels a hold when the opening step left the pad",()=>{
  const s=run();
  s.tick=SURVIVAL.extractAt*TICK;
  s.terminal.activated=s.bossDefeated=s.bossSpawned=true;
  Object.assign(s.p,s.exit);s.p.x+=39;
  step(s,{interact:true});assert.equal(s.extractionHold,0);
  box(s);step(s,{x:1});
  assert.equal(s.state,"upgrade");
  assert.equal(reload(s).extractionHold,-1);
});

test("a due attack or a timed objective is saved and resolved only after a contact choice",()=>{
  const s=run("mission_hunt_lv426");
  Object.assign(s.p,NEST.call);
  step(s,{interact:true});
  s.tick=s.queen.phaseAt-1;step(s);
  s.tick=s.queen.phaseAt-1;step(s);
  assert.equal(s.queen.phase,"escape");
  s.queen.action="recover";s.queen.actionAt=s.tick+1;
  box(s);step(s);
  const queen=reload(s);
  assert.equal(queen.queen.actionAt,queen.tick+1);
  assert.ok(cancelChestChoice(queen));step(queen);
  assert.notEqual(queen.queen.action,"recover");

  const b=run("mission_betty_route");
  Object.assign(b.p,BETTY.objectives[0].point);
  step(b,{interact:true});b.tick=b.betty.holdUntil-1;
  box(b);step(b);
  const route=reload(b);
  assert.equal(route.betty.step,0);
  assert.ok(cancelChestChoice(route));step(route);
  assert.equal(reload(route).betty.step,1);
});

test("healing and magnet crates stay in place until the player can use them",()=>{
  const s=run();
  const crate=kind=>({x:s.p.x,y:s.p.y,kind});
  s.crates.push(crate("heal"),crate("heal"),crate("magnet"),crate("magnet"));
  step(s);assert.equal(s.stats.crates,1);
  const expires=s.tick+CRATE.magnetTicks;
  assert.equal(s.magnetUntil,expires);
  s.p.hp--;
  step(s);assert.equal(s.p.hp,s.p.maxHp);
  assert.equal(s.stats.crates,2);
  assert.deepEqual(reload(s).crates,[crate("heal"),crate("magnet")]);
  while(s.tick<expires-1)step(s);
  assert.equal(s.magnetUntil,expires);assert.equal(s.stats.crates,2);
  step(s);assert.equal(s.stats.crates,3);
  assert.equal(s.magnetUntil,expires+CRATE.magnetTicks);
  assert.deepEqual(s.crates,[crate("heal")]);
});

test("a solid corner blocks both automatic and manual collection within the pickup radius",()=>{
  const s=run(),drop={x:1131,y:215};
  Object.assign(s.p,{x:1109,y:235,hp:40});
  assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r)&&fits(s.grid,drop.x,drop.y,8));
  assert.ok(Math.hypot(s.p.x-drop.x,s.p.y-drop.y)<CRATE.reach+s.p.r);
  assert.equal(clearLine(s.grid,s.p,drop),false);
  s.crates.push({...drop,kind:"heal"},{...drop,kind:"magnet"});
  s.chests.push({...drop,kind:"elite"});
  assert.equal(openSurvivalChest(s,0),false);
  step(s,{interact:true});
  assert.equal(s.stats.crates,0);assert.equal(s.crates.length,2);
  assert.equal(s.p.hp,40);assert.equal(s.magnetUntil,0);assert.equal(s.chests.length,1);
  Object.assign(s.p,{x:1109,y:213});
  assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r)&&clearLine(s.grid,s.p,drop));
  step(s);
  assert.equal(s.stats.crates,2);assert.equal(s.p.hp,40+CRATE.heal);
  assert.equal(reload(s).pendingChest.type,"complete");
});

test("only typed automatic chests in contact can carry the saved deferral flag",()=>{
  const s=run();
  s.chests.push({x:s.p.x,y:s.p.y});
  const original=reload(s);
  step(original);assert.ok(cancelChestChoice(original));
  const saved=serializeRun(original);
  for(const change of [c=>c.deferred=1,c=>c.deferred=false,c=>c.deferred=null,c=>delete c.kind,
    c=>c.kind="unknown",c=>c.x+=38,c=>c.y=-1,c=>c.id=1]){
    const doc=JSON.parse(saved);change(doc.run.chests[0]);
    assert.throws(()=>restoreRun(JSON.stringify(doc)),/coffre/);
  }
  const manual=run("mission_extract");box(manual);manual.chests[0].deferred=true;
  assert.throws(()=>restoreRun(serializeRun(manual)),/coffre différé/);
  s.crates.push({x:-1,y:s.p.y,kind:"heal"});
  assert.throws(()=>restoreRun(serializeRun(s)),/caisses/);
});
