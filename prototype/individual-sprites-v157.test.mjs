import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {INDIVIDUAL_SPRITES as V157} from "./individual-sprite-registry-v157.mjs";
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {createProjectionIndex,individualSpriteForView,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {ROSTER_BY_ID} from "./franchise-roster.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v157.json",import.meta.url),"utf8"));
const enemies=manifest.entries.filter(e=>e.category==="enemy");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function surface(){
  const calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??(target[key]=(...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,"three-quarter");return {calls,ctx};
}

test("the three V157 enemy identities draw their east pose with its anchor and keep a visible fallback for west, pending or failed images",t=>{
  const priorImage=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(priorImage===undefined)delete globalThis.Image;else globalThis.Image=priorImage;});
  assert.equal(enemies.length,3);
  for(const entry of enemies){
    const def=ROSTER_BY_ID[entry.subjectId],enemy={type:entry.subjectId,id:157,x:30,y:20,r:def.r,hp:def.hp,rTicks:0,rWindup:0,rReady:0};
    const resource=loadIndividualSprite(entry.id),image=resource.image,{ctx,calls}=surface();
    const before=JSON.stringify(enemy);
    const paint=target=>{
      calls.length=0;assert.equal(drawFranchiseEnemy(ctx,enemy,target,1),true);
      assert.equal(JSON.stringify(enemy),before,"rendering preserves the simulation");
      assert.equal(calls.filter(([op])=>op==="save").length,calls.filter(([op])=>op==="restore").length);
      assert.equal(calls.some(([op,x])=>op==="scale"&&x<0),false,"asymmetric artwork is never mirrored");
    };
    const fallback=target=>{
      paint(target);
      assert.equal(calls.some(([op])=>op==="drawImage"),false);
      assert.ok(calls.some(([op])=>op==="rotate")&&calls.filter(([op])=>op==="fill").length>1,"the tactical body remains visible beyond its shadow");
    };
    const east={x:130,y:20},west={x:-70,y:20};
    fallback(east);
    Object.assign(image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});
    paint(east);
    const draws=calls.filter(([op])=>op==="drawImage");assert.equal(draws.length,1);
    const [,used,left,top,width,height]=draws[0];assert.equal(used,image);
    assert.ok(String(image.src).endsWith("/"+entry.path));
    close(width,def.r*entry.widthFactor);close(height/width,entry.dimensions[1]/entry.dimensions[0]);
    close(left,-width*entry.anchor[0]);close(top,-height*entry.anchor[1]);
    close(calls.find(([op])=>op==="scale")[2]*groundScale("three-quarter"),1);
    assert.equal(calls.some(([op])=>op==="rotate"),false,"the authored body stays upright");
    fallback(west);
    image.onerror();assert.equal(resource.failed,true);fallback(east);resource.failed=false;
  }
});

test("Call, the camera operator and the reused recovery leader retain saved identities with only the declared V158 dorsal replacements",()=>{
  const historical=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<157).flatMap(([,batch])=>Object.values(batch));
  const oldView=createProjectionIndex(Object.fromEntries(historical.map(e=>[e.id,e])));
  const alias=V157.fr_wy_recovery_lead__three_quarter_east,source=CURRENT.fr_wy_commando__three_quarter_east;
  assert.notEqual(alias.subjectId,source.subjectId);
  assert.equal(alias.reuseOf,source.id);
  for(const key of ["path","anchor","widthFactor","facing","mirrorSafe","directionCoverage"])assert.deepEqual(alias[key],source[key]);
  const run=create(157,"weapon_m41a","mission_salvage");run.viewProjection="three-quarter";
  const identities=[...enemies.map(e=>e.subjectId),"fr_wy_commando"];
  const revisedDefaults={fr_call_copy:"fr_call_copy__topdown_v158",fr_wy_recovery_tech:"fr_wy_recovery_tech__topdown_v158"};
  const spawned=identities.map((id,i)=>addEnemy(run,id,run.p.x+30+i*20,run.p.y+20));
  assert.ok(spawned.every(Boolean));
  const restored=restoreRun(serializeRun(run));assert.ok(restored);
  assert.equal(restored.viewProjection,"three-quarter");assert.equal(restored.rng,run.rng);
  for(const enemy of spawned){
    const back=restored.enemies.find(e=>e.id===enemy.id);assert.ok(back);
    assert.equal(back.type,enemy.type);assert.equal(back.r,ROSTER_BY_ID[enemy.type].r);assert.equal(back.hp,enemy.hp);
    assert.equal(individualSpriteForView(back.type,"three-quarter"),individualSpriteForView(enemy.type,"three-quarter"));
    const replacement=revisedDefaults[enemy.type];
    if(replacement){
      assert.equal(CURRENT[replacement].subjectId,enemy.type);
      assert.equal(CURRENT[replacement].supersedesView,oldView(enemy.type,"topdown"));
    }
    assert.equal(individualSpriteForView(back.type,"topdown")?.id??null,replacement??oldView(enemy.type,"topdown"));
  }
  for(const entry of enemies){
    assert.equal(individualSpriteForView(entry.subjectId,"three-quarter"),V157[entry.id]);
    assert.equal(ROSTER_BY_ID[entry.id],undefined,"a new camera view does not add a simulation enemy");
  }
  assert.notEqual(spawned.find(e=>e.type==="fr_wy_recovery_lead").id,spawned.find(e=>e.type==="fr_wy_commando").id);
});
