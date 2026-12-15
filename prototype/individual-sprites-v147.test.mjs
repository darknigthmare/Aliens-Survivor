import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {INDIVIDUAL_SPRITES as V147} from "./individual-sprite-registry-v147.mjs";
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {individualSpriteForView} from "./individual-sprites-v145.mjs";
import {ROSTER_BY_ID} from "./franchise-roster.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {LOT2_CASTE_IDS,lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTE_IDS,lot3ArchiveType} from "./contenu-lot3-v142.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v147.json",import.meta.url),"utf8"));

test("delivered V147 variants are selectable views of a gameplay subject, never additional enemy types",()=>{
  assert.deepEqual(Object.keys(V147).sort(),manifest.entries.map(entry=>entry.id).sort());
  assert.equal(INDIVIDUAL_SPRITE_BATCHES[147],V147);
  for(const entry of manifest.entries){
    assert.equal(CURRENT[entry.id],V147[entry.id]);
    const subject=entry.subjectId??entry.id;
    assert.ok(ROSTER_BY_ID[subject],subject);
    assert.equal(individualSpriteForView(subject,entry.projection),V147[entry.id]);
    if(entry.id!==subject)assert.equal(ROSTER_BY_ID[entry.id],undefined,"a view must not become a separate caste");
  }
});

test("Dark Descent Facehugger and Crusher already enter Archives through their existing lots, with the original radii and save identity",()=>{
  for(const [id,ids,select,band,radius]of [["fr_dd_facehugger",LOT3_CASTE_IDS,lot3ArchiveType,.67,6],["fr_dd_crusher",LOT2_CASTE_IDS,lot2ArchiveType,.55,15]]){
    const roll=(ids.indexOf(id)+.5)/ids.length;
    assert.ok(ids.includes(id));assert.equal(select("mission_salvage",roll,band,300),id);
    assert.equal(select("mission_salvage",roll,band,299),null);
    assert.equal(select("mission_survival_f24",roll,band,400),null,"do not replace Romulus contacts with a licensed-game variant");
    const run={...create(1,"weapon_m41a","mission_salvage"),viewProjection:"three-quarter"};
    const enemy=addEnemy(run,id,run.p.x,run.p.y);assert.ok(enemy);assert.equal(enemy.r,radius);
    const restored=restoreRun(serializeRun(run));
    assert.equal(restored.enemies.find(e=>e.id===enemy.id).type,id);assert.equal(restored.viewProjection,"three-quarter");
    assert.equal(individualSpriteForView(id,"topdown"),V147[id]);
  }
});

test("the actual franchise renderer loads the selected real view, preserves fallback and never rotates an oblique PNG",t=>{
  const previous=globalThis.Image,requests=[];
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;requests.push(this);}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage","beginPath","ellipse","arc","moveTo","lineTo","stroke","fill","rect","closePath","setLineDash"].map(name=>[name,(...args)=>calls.push([name,...args])]));
  for(const entry of manifest.entries){
    const type=entry.subjectId??entry.id,def=ROSTER_BY_ID[type],enemy=Object.freeze({type,x:30,y:20,r:def.r,hp:def.hp,rTicks:0,rWindup:0});
    setContextProjection(ctx,entry.projection);calls.length=0;
    const before=requests.length;
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:-20,y:20},0));
    assert.equal(calls.filter(([op])=>op==="drawImage").length,0,"pending view uses a procedural fallback");
    assert.equal(requests.length,before+1);
    const image=requests.at(-1);
    assert.ok(String(image.src).endsWith("/"+entry.path));
    Object.assign(image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});calls.length=0;
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:-20,y:20},1));
    const draws=calls.filter(([op])=>op==="drawImage");
    assert.equal(draws.length,1);assert.equal(draws[0][1],image);
    if(entry.projection==="three-quarter"){
      assert.equal(calls.some(([op])=>op==="rotate"),false);
      const scale=calls.find(([op])=>op==="scale");
      assert.equal(scale[1],entry.mirrorSafe?-1:1);
      assert.ok(Math.abs(scale[2]*groundScale("three-quarter")-1)<1e-10);
    }
    image.onerror();calls.length=0;
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:-20,y:20},2));
    assert.equal(calls.some(([op])=>op==="drawImage"),false);
    assert.equal(requests.length,before+1,"failed 3/4 view must not request its dorsal PNG as a replacement camera");
  }
});
