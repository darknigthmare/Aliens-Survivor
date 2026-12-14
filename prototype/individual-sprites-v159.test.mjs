import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {individualSpriteForView,individualSpriteForHeading,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {ROSTER_BY_ID} from "./franchise-roster.mjs";
import {setContextProjection} from "./mission-projection.mjs";
import {create,addEnemy} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const subject="fr_f97_auriga_soldier",dorsalId=subject+"__topdown_v159",eastId=subject+"__three_quarter_east",westId=subject+"__three_quarter_west";
const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v159.json",import.meta.url),"utf8"));
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
const pending=resource=>{resource.failed=false;Object.assign(resource.image,{complete:false,naturalWidth:0,naturalHeight:0});};
const ready=resource=>{
  const png=readFileSync(resource.entry.src);resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});
};
function resources(t){
  const priorImage=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(priorImage===undefined)delete globalThis.Image;else globalThis.Image=priorImage;});
  const art={old:loadIndividualSprite(subject),dorsal:loadIndividualSprite(dorsalId),east:loadIndividualSprite(eastId),west:loadIndividualSprite(westId)};
  for(const resource of Object.values(art))pending(resource);
  return art;
}
function surface(projection){
  const calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??(target[key]=(...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,projection);return {ctx,calls};
}
function render(view,state,enemy,target,expected){
  const saved=serializeRun(state),{ctx,calls}=view;calls.length=0;
  assert.equal(drawFranchiseEnemy(ctx,enemy,target,state.tick),true);
  assert.equal(serializeRun(state),saved,"rendering and asynchronous image state must not alter the run or its saved enemy");
  assert.equal(calls.filter(([op])=>op==="save").length,calls.filter(([op])=>op==="restore").length);
  assert.equal(calls.some(([op,x])=>op==="scale"&&x<0),false,"an asymmetric uniform must never be mirrored");
  const images=calls.filter(([op])=>op==="drawImage");
  assert.deepEqual(images.map(([,image])=>image),expected?[expected.image]:[]);
  if(expected){
    const body=images[0],entry=expected.entry,width=enemy.r*entry.widthFactor,height=width*expected.image.naturalHeight/expected.image.naturalWidth;
    close(body[4],width);close(body[5],height);close(body[2],-width*entry.anchor[0]);close(body[3],-height*entry.anchor[1]);
    if(entry.projection==="three-quarter")assert.equal(calls.some(([op])=>op==="rotate"),false,"the authored flank must remain upright");
  }else assert.ok(calls.filter(([op])=>op==="fill").length>1,"the real tactical body must remain visible beyond its shadow");
}

test("the actual Auriga V159 PNGs use the Archives enemy's radius, defaults and routes, with visible fallback even when its opposite or historical image is ready",t=>{
  const art=resources(t),entries=manifest.entries;
  assert.deepEqual(entries.map(e=>e.id).sort(),[dorsalId,westId].sort());
  for(const entry of entries){
    const registered=INDIVIDUAL_SPRITES[entry.id],png=readFileSync(registered.src);
    assert.equal(String(registered.src),String(new URL("../"+entry.path,import.meta.url)));
    assert.equal(createHash("sha256").update(png).digest("hex"),entry.sha256);
    assert.equal(png.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);
    assert.equal(png[24],8);assert.equal(png[25],6,"the actual asset retains its native RGBA channel");
    assert.equal(registered.mirrorSafe,false);
    assert.deepEqual(spriteMissionPresence(registered),spriteMissionPresence(art.old.entry));
    const route=spriteMissionPresence(registered).routes;
    assert.equal(route.length,1);assert.equal(route[0].id,"mission_salvage");assert.equal(route[0].from,300);
    assert.equal(spriteDestinationHref(route[0],registered.projection),"./index.html?contrat=mission_salvage&vue="+registered.projection);
  }
  assert.equal(individualSpriteForView(subject,"topdown"),art.dorsal.entry);
  assert.equal(individualSpriteForView(subject,"three-quarter"),art.east.entry);
  assert.equal(individualSpriteForHeading(subject,"three-quarter",Math.PI),art.west.entry);
  assert.equal(art.dorsal.entry.supersedesView,subject);
  assert.equal(art.west.entry.projectionDefault,false);assert.equal(art.west.entry.runtimeUse,"authored_character_direction");
  const definition=ROSTER_BY_ID[subject],state=create(159,"weapon_m41a","mission_salvage");state.viewProjection="three-quarter";
  const enemy=addEnemy(state,subject,state.p.x-100,state.p.y);assert.ok(enemy);
  assert.deepEqual([enemy.r,enemy.hp,enemy.speed,enemy.damage,enemy.archetype],[10,44,66,6,"ranged"]);
  assert.deepEqual([definition.r,definition.shot,definition.shotDamage],[10,"kinetic",7]);
  const saved=serializeRun(state),view=surface("three-quarter"),east={x:enemy.x+100,y:enemy.y},west={x:enemy.x-100,y:enemy.y};
  ready(art.old);ready(art.east);
  render(view,state,enemy,east,art.east);
  render(view,state,enemy,west,null);
  ready(art.west);render(view,state,enemy,west,art.west);
  art.east.image.onerror();render(view,state,enemy,west,art.west);ready(art.east);
  art.west.image.onerror();render(view,state,enemy,west,null);render(view,state,enemy,east,art.east);
  setContextProjection(view.ctx,"topdown");
  render(view,state,enemy,east,null);
  ready(art.dorsal);render(view,state,enemy,west,art.dorsal);
  assert.ok(view.calls.some(([op,angle])=>op==="rotate"&&Math.abs(angle-Math.PI)<1e-8));
  art.dorsal.image.onerror();render(view,state,enemy,east,null);
  assert.equal(serializeRun(state),saved);
  const restored=restoreRun(saved);assert.ok(restored);assert.deepEqual(restored.enemies,state.enemies);
  assert.equal(restored.missionId,state.missionId);assert.equal(restored.viewProjection,state.viewProjection);
  assert.equal(restored.crewId,state.crewId);assert.equal(restored.weaponId,state.weaponId);
  assert.equal(individualSpriteForView(restored.enemies[0].type,"topdown"),art.dorsal.entry);
});

test("the real Auriga renderer follows a saved squad movement heading, preserves the shot telegraph and leaves restoration independent of image readiness",t=>{
  const art=resources(t);ready(art.east);ready(art.west);
  const state=create(160,"weapon_m41a","mission_salvage");state.viewProjection="three-quarter";
  const enemy=addEnemy(state,subject,state.p.x-100,state.p.y);assert.ok(enemy);
  // rTicks/rAngle are the existing bounded squad movement fields, not a new
  // sprite direction in the save. The target lies east while movement is west.
  Object.assign(enemy,{rTicks:1,rAngle:Math.PI});
  const view=surface("three-quarter"),east={x:enemy.x+100,y:enemy.y};
  render(view,state,enemy,east,art.west);
  const saved=serializeRun(state),restored=restoreRun(saved);assert.ok(restored);
  assert.deepEqual(restored.enemies,state.enemies);assert.equal(restored.enemies[0].rTicks,1);assert.equal(restored.enemies[0].rAngle,Math.PI);
  render(view,restored,restored.enemies[0],east,art.west);
  pending(art.west);render(view,restored,restored.enemies[0],east,null);
  ready(art.west);render(view,restored,restored.enemies[0],east,art.west);
  // During the existing shot windup the body tracks the target, while the
  // telegraph keeps the stored shot angle. Artwork must not rewrite either.
  Object.assign(enemy,{rTicks:0,rWindup:1});
  render(view,state,enemy,east,art.east);
  const line=view.calls.find(([op])=>op==="lineTo");assert.ok(line);
  close(line[1],enemy.x-170);close(line[2],enemy.y);
  const aiming=restoreRun(serializeRun(state));assert.ok(aiming);assert.deepEqual(aiming.enemies,state.enemies);
});
