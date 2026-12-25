import test from "node:test";
import assert from "node:assert/strict";
import {create,step,interactCache} from "./core.mjs";
import {serializeRun} from "./save.mjs";
import {setContextProjection,groundScale,depthSorted} from "./mission-projection.mjs";
import {individualSpriteDefinition,loadIndividualSprite,individualSpriteForView} from "./individual-sprites-v145.mjs";
import {drawRelay,drawArchive} from "./hangar-art.mjs";
import {interactivePropId,interactivePropGeometry,interactivePropArtwork,drawInteractivePropLabel} from "./interactive-prop-art-v164.mjs";

const cases=[
  ["prop_colony_relay","standby"],["prop_colony_relay","online"],
  ["prop_archive_case","sealed"],["prop_archive_case","open"]
];
globalThis.Image=class {constructor(){this.complete=true;this.naturalWidth=1254;this.naturalHeight=1254;}};
function record(projection="three-quarter"){
  const calls=[],ctx={measureText:text=>({width:text.length*6})};
  for(const name of ["save","restore","translate","scale","rotate","drawImage","fillRect","fillText"])ctx[name]=(...args)=>calls.push([name,...args]);
  setContextProjection(ctx,projection);
  const sprites=Object.fromEntries(["relay_standby","relay_online","archive_sealed","archive_open"].map(name=>[name,{name,complete:true,naturalWidth:512,naturalHeight:512}]));
  return {ctx,calls,sprites};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);

test("interactive state artwork is selected explicitly, with no generic or mismatched state",()=>{
  for(const [subject,state]of cases){
    assert.equal(interactivePropId(subject,state),subject+"__three_quarter_"+state);
    assert.equal(individualSpriteForView(subject,"three-quarter"),null);
  }
  for(const [subject,state]of [["constructor","standby"],["__proto__","open"],["prop_colony_relay","open"],["prop_archive_case","online"]])assert.equal(interactivePropId(subject,state),null);
});

test("authored prop geometry preserves the PNG aspect and rejects incompatible placement metadata",()=>{
  const image={naturalWidth:1254,naturalHeight:1254};
  for(const [subject,state]of cases){
    const entry=individualSpriteDefinition(interactivePropId(subject,state));assert.ok(entry);
    const art=interactivePropGeometry(entry,image,subject,state);assert.ok(art);
    close(art.width,entry.drawWidth);close(art.height,entry.drawWidth);
    close(art.bounds.left,(entry.alphaBounds32[0]/1254-entry.anchor[0])*entry.drawWidth);
    close(art.bounds.bottom,(entry.alphaBounds32[3]/1254-entry.anchor[1])*entry.drawWidth);
    for(const bad of [{...entry,anchor:[NaN,.8]},{...entry,dimensions:[512,512]},
      {...entry,projectionDefault:true},{...entry,mirrorSafe:true},{...entry,propState:"other"},
      {...entry,directionCoverage:"south_authored"},{...entry,alphaBounds32:[0,0,1255,1254]}]){
      assert.equal(interactivePropGeometry(bad,image,subject,state),null);
    }
  }
});

test("props join the actor queue at their existing interaction coordinates without changing simulation state",()=>{
  const s=create(7,"weapon_m41a","mission_extract"),before=serializeRun(s),{ctx,calls,sprites}=record(),queue=[];
  const relay=drawRelay(ctx,s.terminal,sprites,(y,draw)=>queue.push({y,draw}));
  const archive=drawArchive(ctx,s.cacheTerminals[0],sprites,(y,draw)=>queue.push({y,draw}));
  assert.ok(relay&&archive);assert.equal(calls.length,0);
  assert.deepEqual(queue.map(a=>a.y),[s.terminal.y,s.cacheTerminals[0].y]);
  const order=[];const y=s.terminal.y;
  for(const actor of depthSorted([{y:y+1,draw:()=>order.push("front")},{y,draw:()=>{order.push("relay");queue[0].draw();}},{y:y-1,draw:()=>order.push("rear")}]))actor.draw();
  assert.deepEqual(order,["rear","relay","front"]);
  assert.ok(calls.some(c=>c[0]==="translate"&&c[1]===s.terminal.x&&c[2]===s.terminal.y));
  assert.ok(calls.some(c=>c[0]==="scale"&&c[1]===1&&c[2]===1/groundScale("three-quarter")));
  assert.equal(serializeRun(s),before);
});

test("real relay and archive interactions select their authored state without adding gameplay flags",()=>{
  for(const mission of ["mission_extract","mission_salvage","mission_hangar_patrol"]){
    const s=create(7,"weapon_m41a",mission),{ctx,calls,sprites}=record();
    drawRelay(ctx,s.terminal,sprites);
    assert.equal(calls.find(c=>c[0]==="drawImage")[1],loadIndividualSprite(interactivePropId("prop_colony_relay","standby")).image);
    Object.assign(s.p,{x:s.terminal.x,y:s.terminal.y+20});step(s,{interact:true});assert.equal(s.terminal.activated,true);
    calls.length=0;drawRelay(ctx,s.terminal,sprites);
    assert.equal(calls.find(c=>c[0]==="drawImage")[1],loadIndividualSprite(interactivePropId("prop_colony_relay","online")).image);
    if(mission!=="mission_hangar_patrol"){
      const cache=s.cacheTerminals[0];Object.assign(s.p,{x:cache.x,y:cache.y+20});
      calls.length=0;drawArchive(ctx,cache,sprites);
      assert.equal(calls.find(c=>c[0]==="drawImage")[1],loadIndividualSprite(interactivePropId("prop_archive_case","sealed")).image);
      assert.equal(interactCache(s),true);assert.equal(cache.claimed,true);
      calls.length=0;drawArchive(ctx,cache,sprites);
      assert.equal(calls.find(c=>c[0]==="drawImage")[1],loadIndividualSprite(interactivePropId("prop_archive_case","open")).image);
    }
  }
});

test("unavailable or invalid authored states keep the matching historical fallback instead of another state",()=>{
  for(const [subject,state]of cases){
    const resource=loadIndividualSprite(interactivePropId(subject,state)),image=resource.image,anchorX=resource.entry.anchor[0];
    for(const mode of ["pending","failed","invalid"]){
      const {ctx,calls,sprites}=record(),queued=[];
      if(mode==="pending")resource.image={complete:false,naturalWidth:0,naturalHeight:0};
      if(mode==="failed")resource.failed=true;
      if(mode==="invalid")resource.entry.anchor[0]=NaN;
      try{
        assert.equal(interactivePropArtwork(ctx,subject,state),null);
        if(subject==="prop_colony_relay")drawRelay(ctx,{x:20,y:30,activated:state==="online"},sprites,(...args)=>queued.push(args));
        else drawArchive(ctx,{x:20,y:30,claimed:state==="open"},sprites,(...args)=>queued.push(args));
        assert.equal(queued.length,0);
        const historicName=(subject==="prop_colony_relay"?"relay_":"archive_")+state;
        assert.equal(calls.find(c=>c[0]==="drawImage")[1],sprites[historicName]);
      }finally{resource.image=image;resource.failed=false;resource.entry.anchor[0]=anchorX;}
    }
  }
});

test("top-down props retain their historical draw rectangles even when the authored views are ready",()=>{
  const {ctx,calls,sprites}=record("topdown"),queue=[];
  drawRelay(ctx,{x:100,y:120,activated:true},sprites,(...a)=>queue.push(a));
  drawArchive(ctx,{x:200,y:220,claimed:true},sprites,(...a)=>queue.push(a));
  assert.deepEqual(calls,[["drawImage",sprites.relay_online,78,98,44,44],["drawImage",sprites.archive_open,176,189,48,48]]);
  assert.equal(queue.length,0);
});

test("BALISE readout is upright and its backing ends above the opaque silhouette",()=>{
  const {ctx,calls}=record(),art=interactivePropArtwork(ctx,"prop_colony_relay","standby");assert.ok(art);
  drawInteractivePropLabel(ctx,art,200,300,"BALISE");
  assert.ok(calls.some(c=>c[0]==="scale"&&c[1]===1&&c[2]===1/groundScale("three-quarter")));
  const box=calls.find(c=>c[0]==="fillRect"),text=calls.find(c=>c[0]==="fillText");
  close(box[2]+box[4],art.bounds.top-8);assert.ok(text[3]<art.bounds.top);
});
