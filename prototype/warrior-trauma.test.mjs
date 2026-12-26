import test from "node:test";
import assert from "node:assert/strict";
import {create,addEnemy,step,WARRIOR_REMAINS,snapshot} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {warriorHitPart,recordWarriorImpact,warriorImpact,validWarriorSever,warriorPieceFlight,WARRIOR_PARTS} from "./warrior-trauma.mjs";

const target=()=>({type:"warrior",id:2,x:0,y:0,r:10,hp:8,motion:{heading:0}});
test("cosmetic hit sectors select both arms, both legs and tail relative to the Warrior",()=>{
  for(const [source,point,part] of [[{x:100,y:0},{x:1,y:-2},"leftArm"],[{x:100,y:0},{x:1,y:2},"rightArm"],
    [{x:0,y:-100},{x:-1,y:-2},"leftLeg"],[{x:0,y:100},{x:-1,y:2},"rightLeg"],[{x:-100,y:0},{x:-1,y:0},"tail"]]){
    const e=target();assert.equal(warriorHitPart(e,source,point),part);
    e.motion.heading=Math.PI/2;const turn=p=>({x:-p.y,y:p.x});assert.equal(warriorHitPart(e,turn(source),turn(point)),part);
  }
});
test("only fatal sufficiently strong ballistic hits sever; impact presentation neither mutates enemies nor consumes randomness",()=>{
  const run={tick:12,rng:44},e=target(),before=JSON.stringify(e);
  const hit=recordWarriorImpact(run,e,8,{x:10,y:0},"weapon_m41a",{x:1,y:-2});assert.equal(hit.cut,true);assert.equal(hit.part,"leftArm");
  assert.equal(JSON.stringify(e),before);assert.equal(run.rng,44);assert.equal(warriorImpact(e,12),hit);assert.equal(warriorImpact(e,23),hit);assert.equal(warriorImpact(e,24),null);
  assert.equal(recordWarriorImpact(run,e,4,{x:10,y:0},"weapon_m41a").cut,false);
  for(const weapon of ["weapon_m240","weapon_cattle_prod","weapon_motion_tracker",null])assert.equal(recordWarriorImpact(run,e,90,{x:10,y:0},weapon),null);
  assert.equal(recordWarriorImpact(run,{...e,type:"drone"},90,{x:10,y:0},"weapon_m41a"),null);
  assert.equal(recordWarriorImpact(run,e,90,{x:NaN,y:0},"weapon_m41a"),null);
});
function kill(run,weapon="weapon_m41a",power=8){
  const e=addEnemy(run,"warrior",run.p.x+65,run.p.y);e.hp=1;
  run.bullets.push({x:e.x-1,y:e.y,vx:60,vy:0,damage:power,life:2,sourceWeapon:weapon});step(run);return e;
}
test("real lethal projectiles leave one persistent fragment descriptor with unchanged XP, acid and kill rewards",()=>{
  const run=create(149,"weapon_motion_tracker");run.nextSpawn=100000;
  kill(run);assert.equal(run.kills,1);assert.equal(run.drops.length,1);assert.equal(run.acid.length,1);assert.equal(run.warriorRemains.length,1);
  assert.ok(validWarriorSever(run.warriorRemains[0].sever));
  const copy=restoreRun(serializeRun(run));assert.deepEqual(copy.warriorRemains,run.warriorRemains);
  run.paused=true;const before=snapshot(run);step(run);assert.equal(snapshot(run),before);
  run.paused=false;for(let i=0;i<30;i++){step(run);step(copy)}assert.equal(snapshot(run),snapshot(copy));
});
test("old intact bodies migrate unchanged and malformed fragment saves are rejected",()=>{
  const run=create(149,"weapon_motion_tracker");run.nextSpawn=100000;kill(run,"weapon_m41a",2);
  assert.equal(run.warriorRemains[0].sever,undefined);assert.equal(restoreRun(serializeRun(run)).warriorRemains[0].sever,undefined);
  for(const sever of [{part:"head",angle:0},{part:"tail",angle:8},{part:"tail",angle:0,extra:true},null,[],{part:"tail",angle:"0"}]){
    const doc=JSON.parse(serializeRun(run));doc.run.warriorRemains[0].sever=sever;assert.throws(()=>restoreRun(JSON.stringify(doc)),/dépouille/);
  }
});
test("fragments remain bounded by existing body lifetime/cap and have stable floor poses in reduced effects",()=>{
  const run=create(149,"weapon_motion_tracker");run.nextSpawn=100000;
  for(let i=0;i<30;i++)kill(run);
  assert.equal(run.warriorRemains.length,WARRIOR_REMAINS.cap);assert.ok(run.warriorRemains.every(b=>validWarriorSever(b.sever)));
  for(const part of WARRIOR_PARTS){const b={id:1,sever:{part,angle:Math.PI/3}};
    for(let age=0;age<420;age++){const f=warriorPieceFlight(b,age);assert.ok(Object.values(f).every(v=>typeof v!=="number"||Number.isFinite(v)));assert.ok(Math.hypot(f.x,f.y)<=24.00001)}
    assert.deepEqual(warriorPieceFlight(b,0,true),warriorPieceFlight(b,26,true));
    assert.deepEqual(warriorPieceFlight(b,26),warriorPieceFlight(b,419));assert.equal(warriorPieceFlight(b,26).height,Math.sin(Math.PI)*9);
  }
});
