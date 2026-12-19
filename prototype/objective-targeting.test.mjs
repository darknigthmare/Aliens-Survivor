import test from "node:test";
import assert from "node:assert/strict";
import {selectTacticalTarget,rememberTacticalTarget} from "./tactical-targeting.mjs";
import {create,step,addEnemy,equipWeapon,trackerMark,sceneOf,doorCenter,toggleDoor,clearLine,TICK} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {BETTY,BETTY_MISSION} from "./betty.mjs";

const origin={x:0,y:0};
const actor=(id,x,y=0,extra={})=>({id,x,y,type:"warrior",damage:8,speed:70,...extra});
const quiet=(mission="mission_extract",weapon="weapon_m41a")=>{
  const s=create(134,weapon,mission);
  s.nextSpawn=1e9;s.enemies=[];
  return s;
};
function spawn(s,x,y,type="warrior"){
  const e=addEnemy(s,type,s.p.x+x,s.p.y+y);
  assert.ok(e,"fixture fits the real map");
  return e;
}
const copy=s=>restoreRun(serializeRun(s));

test("the nearest band is anchored to the closest contact, then marked elite, defended position, distance and ID",()=>{
  const close=actor(1,-100),guard=actor(2,118),elite=actor(4,132,0,{type:"elite"});
  const other=actor(3,132,0,{type:"elite"}),far=actor(5,133,0,{type:"elite"});
  const settings={objective:{x:22,y:0},marked:e=>e.type==="elite"};
  const pick=pool=>selectTacticalTarget(origin,{},pool,7,settings);
  assert.equal(pick([close,guard,elite,other,far]),other);
  assert.equal(pick([far,other,elite,guard,close]),other);
  assert.equal(pick([close,guard,far]),guard,"the 96 px objective zone includes its boundary");
  assert.equal(pick([far,close]),close,"a distant marked target cannot lurch the focus away");
  assert.equal(selectTacticalTarget(origin,{},[guard,elite,close],7),close);
  for(const extra of [{stunUntil:8},{staggerUntil:8},{damage:0},{speed:0},{x:119}])
    assert.equal(pick([{...guard,...extra},close]),close);
  assert.equal(selectTacticalTarget(origin,{},[guard,close],7,{...settings,visible:()=>false}),close);
});

test("context never overrides a live lock, an emergency or a specialized area pattern",()=>{
  const retained=actor(1,-90),elite=actor(2,100,0,{type:"elite"}),slot={};
  const options={marked:()=>true,objective:{x:100,y:0}};
  rememberTacticalTarget(slot,retained,1);
  const pool=[elite,retained];
  assert.equal(selectTacticalTarget(origin,slot,pool,15,options),retained);
  assert.equal(selectTacticalTarget(origin,slot,pool,16,options),elite);
  for(const danger of [actor(3,155,0,{windup:2}),actor(4,80,0,{type:"hugger",motion:{phase:"attached"}})])
    assert.equal(selectTacticalTarget(origin,slot,[danger,...pool],15,options),danger);
  for(const kind of ["group","cone"]){
    const crowd=[actor(5,-105,3),actor(6,-110,-7),retained];
    assert.equal(selectTacticalTarget(origin,{},[elite,...crowd],16,{...options,kind}),retained);
  }
});

test("actual moving elite mark redirects primary and support fire, including across a save",()=>{
  for(const primary of [true,false]){
    const s=quiet("mission_extract",primary?"weapon_m41a":"weapon_motion_tracker");
    assert.ok(equipWeapon(s,primary?"weapon_motion_tracker":"weapon_m41a"));
    const slot=primary?s.p:s.supportWeapons[0];
    slot.cooldown=2;
    const decoy=spawn(s,80,10),elite=spawn(s,100,-24,"elite");
    step(s); // Acquire real motion from both contacts before firing.
    assert.ok(trackerMark(s,elite)>1);
    const resumed=copy(s);
    step(s);
    assert.equal(slot.aimLock.id,elite.id);
    assert.ok(s.bullets[0].vy<0,"the shot actually travels towards the marked contact");
    for(let i=0;i<14;i++)step(s);
    for(let i=0;i<15;i++)step(resumed);
    assert.equal(decoy.hp,34);assert.ok(elite.hp<220);
    assert.equal(serializeRun(resumed),serializeRun(s));
  }
});

test("an inactive pulse, an elite outside the sensor arc and an immobile one do not gain priority",()=>{
  for(const reason of ["expired","behind","stationary"]){
    const s=quiet();assert.ok(equipWeapon(s,"weapon_motion_tracker"));s.p.cooldown=2;
    const decoy=spawn(s,80,10),elite=spawn(s,100,-24,"elite");
    if(reason==="stationary")elite.speed=0;
    if(reason==="behind")s.p.marineHeading=Math.PI;
    step(s);if(reason==="expired")s.radarUntil=s.tick;
    assert.equal(trackerMark(s,elite),1,reason);
    step(s);assert.equal(s.p.aimLock.id,decoy.id,reason);
  }
});

test("Betty and the extraction pad attract focus only during their actual holds",()=>{
  for(const mission of [BETTY_MISSION,"mission_extract"]){
    const s=quiet(mission),betty=mission===BETTY_MISSION;
    if(!betty){
      s.tick=400*TICK;s.terminal.activated=s.bossDefeated=s.bossSpawned=true;
      for(const c of s.cacheTerminals)c.claimed=true;
    }
    Object.assign(s.p,betty?BETTY.objectives[0].point:s.exit);
    s.p.x+=34;s.p.cooldown=2;
    const decoy=spawn(s,64,37),attacker=spawn(s,-92,0);
    const idle=copy(s);step(idle);step(idle);
    assert.equal(idle.p.aimLock.id,decoy.id);
    step(s,{interact:true});
    assert.ok(betty?s.betty.holdUntil>s.tick:s.extractionHold===0);
    const resumed=copy(s),interrupted=copy(s);
    if(betty)interrupted.betty.holdUntil=interrupted.tick+1;
    else interrupted.p.x+=6; // Exactly on the exclusive edge, both contacts still in the same band.
    step(interrupted);assert.equal(interrupted.p.aimLock.id,decoy.id);
    step(s);step(resumed);
    assert.equal(s.p.aimLock.id,attacker.id);assert.ok(s.bullets[0].vx<0);
    assert.equal(serializeRun(s),serializeRun(resumed));
  }
});

test("an active sas focuses visible attackers on its own side, including at a closed door",()=>{
  for(const closed of [false,true]){
    const s=quiet(),door=sceneOf(s).doors[0];
    Object.assign(s.p,doorCenter(door));s.p.x-=closed?70:50;s.p.cooldown=2;
    if(closed)assert.ok(toggleDoor(s,door.id));
    spawn(s,...(closed?[-45,30]:[-74,0]));
    const intruder=spawn(s,...(closed?[40,-43]:[92,0]));
    if(closed){
      const behind=spawn(s,115,0);
      assert.equal(clearLine(s.grid,s.p,behind),false);
    }
    step(s);assert.equal(s.sasDefense.doorId,door.id);
    const resumed=copy(s);step(s);step(resumed);
    assert.equal(s.p.aimLock.id,intruder.id);assert.ok(s.bullets[0].vx>0);
    assert.equal(serializeRun(s),serializeRun(resumed));
  }
});
