import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {individualSpriteForView,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {setContextProjection} from "./mission-projection.mjs";
import {create,addEnemy} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const ready=resource=>{
  const png=readFileSync(resource.entry.src);resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});
};

test("the two V158 dorsal corrections replace ready historical images, keep visible error fallback and leave the V157 oblique poses and saved enemies intact",t=>{
  const priorImage=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(priorImage===undefined)delete globalThis.Image;else globalThis.Image=priorImage;});
  for(const subject of ["fr_call_copy","fr_wy_recovery_tech"]){
    const entry=individualSpriteForView(subject,"topdown");assert.equal(entry?.id,subject+"__topdown_v158");
    assert.equal(entry.supersedesView,subject);
    const active=loadIndividualSprite(entry.id),old=loadIndividualSprite(subject),oblique=loadIndividualSprite(individualSpriteForView(subject,"three-quarter").id);
    ready(old);ready(oblique);
    const s=create(158,"weapon_m41a","mission_salvage");s.viewProjection="topdown";
    const enemy=addEnemy(s,subject,s.p.x-100,s.p.y);assert.ok(enemy);
    const saved=serializeRun(s),calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??(target[key]=(...args)=>{calls.push([key,...args]);});}});
    setContextProjection(ctx,"topdown");
    const east={x:enemy.x+100,y:enemy.y},west={x:enemy.x-100,y:enemy.y};
    const paint=target=>{
      calls.length=0;assert.equal(drawFranchiseEnemy(ctx,enemy,target,s.tick),true);
      assert.equal(serializeRun(s),saved);
      assert.equal(calls.filter(([op])=>op==="save").length,calls.filter(([op])=>op==="restore").length);
      assert.equal(calls.some(([op,x])=>op==="scale"&&x<0),false);
      return calls.filter(([op])=>op==="drawImage").map(([,image])=>image);
    };
    const fallback=target=>{
      assert.deepEqual(paint(target),[]);
      assert.ok(calls.filter(([op])=>op==="fill").length>1,"the tactical body is visible beyond its shadow");
    };
    fallback(east);
    ready(active);assert.deepEqual(paint(east),[active.image]);
    const body=calls.find(([op])=>op==="drawImage");
    assert.equal(body[4],enemy.r*entry.widthFactor);
    assert.equal(body[2],-body[4]*entry.anchor[0]);assert.equal(body[3],-body[5]*entry.anchor[1]);
    assert.deepEqual(paint(west),[active.image]);
    assert.ok(calls.some(([op,angle])=>op==="rotate"&&Math.abs(angle-Math.PI)<1e-8),"a dorsal image rotates in the ground plane without a horizontal mirror");
    active.image.onerror();fallback(east);
    setContextProjection(ctx,"three-quarter");assert.deepEqual(paint(east),[oblique.image]);fallback(west);
    const restored=restoreRun(saved);assert.ok(restored);assert.deepEqual(restored.enemies,s.enemies);
    assert.equal(restored.enemies[0].type,subject);assert.equal(restored.viewProjection,"topdown");
    assert.equal(individualSpriteForView(restored.enemies[0].type,"topdown"),entry);
  }
});
