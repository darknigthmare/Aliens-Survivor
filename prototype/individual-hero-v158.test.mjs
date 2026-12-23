import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {individualSpriteForView,loadIndividualSprite,drawIndividualWeapon} from "./individual-sprites-v145.mjs";
import {drawMarine} from "./marine.mjs";
import {setContextProjection} from "./mission-projection.mjs";
import {create} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const pending=resource=>{
  resource.failed=false;
  Object.assign(resource.image,{complete:false,naturalWidth:0,naturalHeight:0});
};
const ready=resource=>{
  const png=readFileSync(resource.entry.src);
  resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});
};
function resources(t){
  const priorImage=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(priorImage===undefined)delete globalThis.Image;else globalThis.Image=priorImage;});
  const entry=individualSpriteForView("annalee_call","topdown");
  assert.equal(entry?.id,"annalee_call__topdown_v158","the V158 body must be the actual default of the existing hero");
  const art={old:loadIndividualSprite("annalee_call"),hero:loadIndividualSprite(entry.id),layered:loadIndividualSprite("weapon_m41a"),auriga:loadIndividualSprite("weapon_auriga_pistol")};
  for(const resource of Object.values(art))pending(resource);
  return art;
}
function surface(){
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage","beginPath","arc","fill","stroke","moveTo","lineTo","ellipse","fillRect","strokeRect","rect","closePath","quadraticCurveTo","bezierCurveTo","setLineDash","clip"].map(name=>[name,(...args)=>{calls.push([name,...args]);}]));
  const image=tag=>({tag,complete:true,naturalWidth:56,naturalHeight:56});
  const sprites={legs:{idle:image("fallback legs")},torso:{m41a:image("fallback armed torso"),unarmed:image("fallback unarmed torso")},crew:{}};
  setContextProjection(ctx,"topdown");
  return {ctx,calls,sprites};
}
function paint(surface,run){
  const {ctx,calls,sprites}=surface;calls.length=0;
  drawMarine(ctx,run,sprites);
  const separateWeapon=drawIndividualWeapon(ctx,run);
  assert.equal(calls.filter(([op])=>op==="save").length,calls.filter(([op])=>op==="restore").length);
  return {images:calls.filter(([op])=>op==="drawImage").map(([,image])=>image),separateWeapon};
}

test("the active V158 body and a layered weapon switch together despite the old body being ready or failed",t=>{
  const art=resources(t),view=surface();
  // Renderer-only fixture: Call's playable equipment remains the Auriga pistol.
  // This isolates the shared replacement contract for torsos with a baked-in gun.
  const run=Object.freeze({crewId:"annalee_call",weaponId:"weapon_m41a",tick:0,p:Object.freeze({x:10,y:15,r:10,marineHeading:.5,marineTravelHeading:.5,marineStride:0,marineLastStep:-1,marineLastShot:-1,cooldown:0,invuln:0})});
  const fallback=[view.sprites.legs.idle,view.sprites.torso.m41a];
  ready(art.old);ready(art.layered);
  assert.deepEqual(paint(view,run),{images:fallback,separateWeapon:false},"a pending active body cannot add a second gun to the fallback torso");
  ready(art.hero);pending(art.layered);
  assert.deepEqual(paint(view,run),{images:fallback,separateWeapon:false},"a pending weapon retains the complete armed fallback");
  ready(art.layered);
  assert.deepEqual(paint(view,run),{images:[art.hero.image,art.layered.image],separateWeapon:true});
  const draw=view.calls.find(([op,image])=>op==="drawImage"&&image===art.hero.image),entry=art.hero.entry;
  assert.equal(draw[4],entry.drawWidth??56);
  assert.equal(draw[2],-draw[4]*entry.anchor[0]);assert.equal(draw[3],-draw[5]*entry.anchor[1]);
  assert.ok(Math.abs(draw[5]/draw[4]-art.hero.image.naturalHeight/art.hero.image.naturalWidth)<1e-10);
  art.old.image.onerror();
  assert.deepEqual(paint(view,run),{images:[art.hero.image,art.layered.image],separateWeapon:true},"an obsolete export cannot block its ready replacement");
  art.hero.image.onerror();
  assert.deepEqual(paint(view,run),{images:fallback,separateWeapon:false},"a failed active body restores the armed fallback without another gun");
  ready(art.hero);art.layered.image.onerror();
  assert.deepEqual(paint(view,run),{images:fallback,separateWeapon:false},"a failed weapon restores the same complete fallback");
});

test("Call's playable Auriga kit retains a body through loading and errors without changing saves, identity or the oblique fallback",t=>{
  const art=resources(t),view=surface(),run=create(158,"weapon_auriga_pistol","mission_survival_f97","annalee_call");
  run.viewProjection="topdown";
  const saved=serializeRun(run),fallback=[view.sprites.legs.idle,view.sprites.torso.unarmed,art.auriga.image];
  ready(art.old);ready(art.auriga);
  assert.deepEqual(paint(view,run),{images:fallback,separateWeapon:true});
  assert.equal(serializeRun(run),saved,"loading state stays outside the saved game");
  ready(art.hero);art.old.image.onerror();
  assert.deepEqual(paint(view,run),{images:[art.hero.image,art.auriga.image],separateWeapon:true});
  assert.equal(serializeRun(run),saved);
  const restored=restoreRun(saved);assert.ok(restored);
  assert.equal(restored.crewId,"annalee_call");assert.equal(restored.weaponId,"weapon_auriga_pistol");
  assert.equal(restored.viewProjection,"topdown");assert.equal(restored.rng,run.rng);
  assert.equal(serializeRun(restored),saved);
  assert.deepEqual(paint(view,restored),{images:[art.hero.image,art.auriga.image],separateWeapon:true});
  art.hero.image.onerror();
  assert.deepEqual(paint(view,restored),{images:fallback,separateWeapon:true});
  assert.equal(serializeRun(restored),saved);
  ready(art.hero);setContextProjection(view.ctx,"three-quarter");
  assert.deepEqual(paint(view,restored),{images:[],separateWeapon:true},"v1.80: the code-drawn standing body holds the weapon, the dorsal replacement stays unused");
  assert.equal(serializeRun(restored),saved,"the rendering context does not overwrite the saved camera");
});
