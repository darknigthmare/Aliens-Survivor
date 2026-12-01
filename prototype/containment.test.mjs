import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {CONTAINMENT, IDS, addEnemy, canExtract, create, fits, snapshot, step} from "./core.mjs";
import {restoreRun,serializeRun} from "./save.mjs";
import {chestbursterPose,containmentMessage,drawChestburster} from "./containment.mjs";

const start = () => create(901,"weapon_m41a","mission_containment");
const interact = s => step(s,{interact:true});
const restored = s => restoreRun(serializeRun(s));

function walkTo(s, target) {
  for (let i=0; i<500; i++) {
    const dx = target.x-s.p.x, dy = target.y-s.p.y;
    if (Math.hypot(dx,dy) <= 5) return;
    step(s,{x:dx/3,y:dy/3});
  }
  assert.fail("Destination unreachable");
}

test("the live specimen uses the F86 story-only entity and stays at rest until approached",()=>{
  const s=start(), specimen=s.enemies[0];
  const catalog=JSON.parse(readFileSync(new URL("../data/enemies.json",import.meta.url)));
  assert(catalog.enemies.some(e=>e.id===IDS.chestburster && e.continuity==="F86" && e.spawnPolicy==="event_only"));
  assert.equal(s.weaponId,"weapon_motion_tracker");
  assert.equal(chestbursterPose(specimen,s.containment),"rest");
  assert.equal(addEnemy(create(),"chestburster",specimen.x,specimen.y),null);
  walkTo(s,CONTAINMENT.vent);
  interact(s);
  for (let i=0; i<350; i++) step(s);
  assert.deepEqual(s.containment,{phase:"ready",shutterClosed:false});
  assert.equal(s.enemies.length,1);
  assert.deepEqual(snapshot(restored(s)),snapshot(s));
});

test("closing the grille, collecting the live specimen and extracting survives every checkpoint",()=>{
  let s=start();
  interact(s);
  assert.equal(s.containment.phase,"fleeing");
  walkTo(s,CONTAINMENT.vent);
  interact(s);
  assert(s.containment.shutterClosed);
  assert(!canExtract(s));
  const copy=restored(s), poses=new Set(), legs=new Set();
  for (let i=0; i<300 && s.containment.phase==="fleeing"; i++) {
    step(s); step(copy);
    const e=s.enemies[0];
    assert(fits(s.grid,e.x,e.y,e.r));
    poses.add(chestbursterPose(e,s.containment)); legs.add(e.leg);
  }
  assert.deepEqual(poses,new Set(["scurry_a","scurry_b","rest"]));
  assert.deepEqual(legs,new Set([0,1]));
  assert.equal(s.containment.phase,"trapped");
  assert.equal(snapshot(s),snapshot(copy));
  s=restored(s);
  interact(s);
  assert.equal(s.containment.phase,"secured");
  assert.equal(s.enemies.length,0);
  assert.equal(s.kills,0);
  s=restored(s);
  assert(canExtract(s));
  walkTo(s,s.exit); interact(s);
  assert.equal(s.state,"won");
  assert.match(containmentMessage(s),/vivant/);
  assert.equal(restored(s).state,"won");
});

test("an open vent loses the specimen and a deployed sentry can spoil a live capture",()=>{
  const run=start();
  interact(run);
  for(let i=0;i<400;i++) step(run);
  assert.equal(run.state,"dead");
  assert.equal(restored(run).containment.phase,"escaped");
  assert.equal(run.enemies.length,0);
  assert.equal(run.kills,0);
  assert.equal(run.p.hp,run.p.maxHp);
  assert.match(containmentMessage(run),/conduit ouvert/);
  const killed=start();
  step(killed,{deploy:true});
  for(let i=0;i<150;i++) step(killed);
  assert.equal(killed.state,"dead");
  assert.equal(restored(killed).containment.phase,"destroyed");
  assert.match(containmentMessage(killed),/abattu/);
  assert.equal(killed.drops.length,0);
});

test("saves reject mismatched grille or actor states and keep prior v5 contracts loadable",()=>{
  function corrupt(fn) {
    const doc=JSON.parse(serializeRun(start()));
    fn(doc.run);
    assert.throws(()=>restoreRun(JSON.stringify(doc)),/Sauvegarde invalide/);
  }
  corrupt(s=>{s.containment.phase="secured"});
  corrupt(s=>{s.enemies=[]});
  corrupt(s=>{s.enemies[0].stride=25});
  corrupt(s=>{s.containment.phase="fleeing";s.enemies[0].y-=90});
  corrupt(s=>{s.containment.shutterClosed=true});
  corrupt(s=>{s.containment={phase:"trapped",shutterClosed:true}});
  for (const id of ["mission_extract","mission_salvage","mission_egg_drill","mission_sentry_drill"]) {
    const original=create(7,"weapon_m41a",id);
    const doc=JSON.parse(serializeRun(original));
    assert.equal(doc.schemaVersion,5);
    assert(!Object.hasOwn(doc.run,"containment"));
    assert.equal(snapshot(restoreRun(JSON.stringify(doc))),snapshot(original));
  }
});


test("opposing sprite profiles use their own anchors and mirror only as a fallback",()=>{
  const ready = () => ({complete:true,naturalWidth:512});
  const sprites = {
    east:{rest:ready(),scurry_a:ready(),scurry_b:ready()},
    west:{rest:ready(),scurry_a:ready(),scurry_b:ready()}
  };
  const actor={x:120,y:80,leg:0,stride:15}, objective={phase:"fleeing"};
  function draw(){
    const calls={mirrored:false}, ctx={
      save(){},restore(){},translate(x,y){assert.deepEqual([x,y],[120,80]);},
      scale(x,y){assert.deepEqual([x,y],[-1,1]);calls.mirrored=true;},
      drawImage(image,x,y,w,h){calls.image=image;calls.x=x;assert.deepEqual([y,w,h],[-72*0.62,72,72]);}
    };
    drawChestburster(ctx,actor,objective,sprites);
    return calls;
  }
  assert.deepEqual(draw(),{mirrored:false,image:sprites.east.scurry_b,x:-72*0.65});
  actor.leg=1;
  assert.deepEqual(draw(),{mirrored:false,image:sprites.west.scurry_b,x:-72*0.35});
  sprites.west.scurry_b.naturalWidth=0;
  assert.deepEqual(draw(),{mirrored:true,image:sprites.east.scurry_b,x:-72*0.65});
  objective.phase="trapped";
  assert.deepEqual(draw(),{mirrored:false,image:sprites.west.rest,x:-72*0.35});
});
