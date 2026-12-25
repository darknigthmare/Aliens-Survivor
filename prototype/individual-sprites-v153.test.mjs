import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES as V153} from "./individual-sprite-registry-v153.mjs";
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {createProjectionIndex,individualSpriteForView,individualSpriteGeometry,individualViewCoverage,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {ROSTER_BY_ID} from "./franchise-roster.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v153.json",import.meta.url),"utf8"));
const historical=[145,146,147,148,149,150,151,152].flatMap(version=>Object.values(INDIVIDUAL_SPRITE_BATCHES[version]));
const historicalSubjects=new Set(historical.map(e=>e.subjectId??e.id));
const throughV153=createProjectionIndex(Object.fromEntries([...historical,...Object.values(V153)].map(e=>[e.id,e])));
const plannedSubjects=["fr_ash","fr_fte_working_joe","fr_fte_synth_sniper","fr_fte_synth_incinerator","fr_fte_crusher","fr_iso_facehugger","fr_joe_hazard"];
const context=()=>{
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage","beginPath","ellipse","arc","moveTo","lineTo","stroke","fill","rect","closePath","setLineDash","fillRect","strokeRect"].map(name=>[name,(...args)=>calls.push([name,...args])]));
  return {calls,ctx};
};

test("V153 adds only delivered views of existing subjects and preserves all eight historical registries",()=>{
  assert.equal(historical.length,182);
  assert.equal(new Set(historical.map(e=>e.path)).size,171);
  assert.equal(historicalSubjects.size,162);
  assert.equal(INDIVIDUAL_SPRITE_BATCHES[153],V153);
  assert.deepEqual(manifest.plannedExports.map(e=>e.subjectId).sort(),[...plannedSubjects].sort());
  assert.deepEqual(Object.keys(V153).sort(),manifest.entries.map(e=>e.id).sort());
  for(const entry of historical)assert.equal(CURRENT[entry.id],entry,entry.id+" must preserve its historical definition");
  for(const entry of manifest.entries){
    assert.ok(historicalSubjects.has(entry.subjectId)&&ROSTER_BY_ID[entry.subjectId]);
    assert.equal(CURRENT[entry.id],V153[entry.id]);
    assert.equal(individualSpriteForView(entry.subjectId,entry.projection),V153[entry.id]);
    assert.equal(ROSTER_BY_ID[entry.id],undefined,"a camera view is not another gameplay enemy");
    for(const version of [145,146,147,148,149,150,151,152])assert.equal(Object.hasOwn(INDIVIDUAL_SPRITE_BATCHES[version],entry.id),false);
    const bytes=readFileSync(new URL("../"+entry.path,import.meta.url));
    assert.equal(bytes.length,entry.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],entry.dimensions);
    assert.deepEqual(individualViewCoverage(entry.subjectId),{topdown:true,threeQuarter:true});
  }
  assert.equal(Object.keys(CURRENT).length,Object.values(INDIVIDUAL_SPRITE_BATCHES).reduce((sum,batch)=>sum+Object.keys(batch).length,0));
  assert.equal(new Set([...historical,...Object.values(V153)].map(e=>e.subjectId??e.id)).size,historicalSubjects.size);
  for(const outcome of manifest.generationResults.filter(row=>row.status!=="generated_review_pending")){
    assert.equal(V153[outcome.id],undefined,outcome.id+" has no delivered image");
    assert.equal(throughV153(outcome.subjectId,outcome.projection),null,"an undelivered V153 view must be absent from its historical batch snapshot");
  }
});

test("the actual renderer selects each delivered V153 oblique view at its native ratio and declared anchor",t=>{
  const previous=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  const {ctx,calls}=context();
  for(const entry of manifest.entries){
    const def=ROSTER_BY_ID[entry.subjectId];
    const enemy={type:entry.subjectId,id:153,x:30,y:20,r:def.r,hp:def.hp,rTicks:0,rWindup:0,rReady:0};
    const resource=loadIndividualSprite(entry.id),image=resource.image;
    Object.assign(image,{complete:false,naturalWidth:0,naturalHeight:0});
    setContextProjection(ctx,entry.projection);calls.length=0;
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:130,y:20},0));
    assert.equal(calls.some(([op,used])=>op==="drawImage"&&used===image),false,"pending export keeps fallback visible");
    assert.ok(String(image.src).endsWith("/"+entry.path));
    Object.assign(image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});calls.length=0;
    const before=JSON.stringify(enemy);
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:130,y:20},1));
    assert.equal(JSON.stringify(enemy),before,"drawing does not mutate gameplay state");
    const draws=calls.filter(([op])=>op==="drawImage");assert.equal(draws.length,1);
    const [,used,left,top,width,height]=draws[0];assert.equal(used,image);
    assert.equal(width,def.r*entry.widthFactor);
    assert.ok(Math.abs(height/width-entry.dimensions[1]/entry.dimensions[0])<1e-10);
    assert.ok(Math.abs(left+width*entry.anchor[0])<1e-10&&Math.abs(top+height*entry.anchor[1])<1e-10);
    assert.equal(calls.some(([op])=>op==="rotate"),false);
    assert.ok(Math.abs(calls.find(([op])=>op==="scale")[2]*groundScale(entry.projection)-1)<1e-10);
    calls.length=0;drawFranchiseEnemy(ctx,enemy,{x:-70,y:20},2);
    if(entry.mirrorSafe){
      assert.equal(calls.filter(([op])=>op==="drawImage").length,1);
      assert.equal(calls.find(([op])=>op==="scale")[1],-1);
    }else{
      assert.equal(calls.some(([op])=>op==="drawImage"),false,"an unprovided west view keeps the tactical fallback");
      assert.equal(individualSpriteGeometry(V153[entry.id],image,{heading:Math.PI,radius:def.r}).mirror,1);
    }
  }
});

test("all seven planned V153 subjects remain playable with their existing identity and saved camera, including unavailable views",()=>{
  for(const entry of manifest.plannedExports){
    const run=create(153,"weapon_m41a","mission_salvage");run.viewProjection="three-quarter";
    const selected=individualSpriteForView(entry.subjectId,run.viewProjection);
    const enemy=addEnemy(run,entry.subjectId,run.p.x+30,run.p.y+20);assert.ok(enemy);
    const restored=restoreRun(serializeRun(run));assert.ok(restored);
    assert.equal(restored.viewProjection,"three-quarter");
    assert.equal(restored.rng,run.rng);
    const back=restored.enemies.find(e=>e.id===enemy.id);
    assert.equal(back.type,entry.subjectId);assert.equal(back.r,ROSTER_BY_ID[entry.subjectId].r);
    assert.equal(individualSpriteForView(back.type,restored.viewProjection),selected,"restoring a save keeps the same available view or fallback");
    restored.viewProjection="topdown";
    assert.equal(individualSpriteForView(back.type,restored.viewProjection)?.path,individualSpriteForView(entry.subjectId,"topdown")?.path);
    assert.equal(back.type,entry.subjectId);assert.equal(back.hp,enemy.hp);
  }
});
