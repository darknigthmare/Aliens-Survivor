import test from "node:test";
import assert from "node:assert/strict";
import {create,step,CONTAINMENT,FREIGHT_STACKS,TILE,COLS,canExtract} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {individualSpriteDefinition,individualSpriteForView,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {setContextProjection,groundScale,depthSorted} from "./mission-projection.mjs";
import {TerrainCache} from "./terrain-cache.mjs";
import {drawContainmentSite} from "./containment.mjs";
import {drawOutpostFixtures,drawOutpostFreight} from "./outpost-fixtures.mjs";
import {environmentPropId,environmentPropGeometry,environmentPropArtwork} from "./environment-prop-art-v166.mjs";

const cases=[["prop_containment_vent","open"],["prop_containment_vent","closed"],["prop_freight_stack","fixed"]];
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
globalThis.Image=class{
  constructor(){this.complete=true;}
  set src(value){this.source=value;[this.naturalWidth,this.naturalHeight]=bySource.get(String(value))?.dimensions??[512,512];}
  get src(){return this.source;}
};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function record(projection="three-quarter"){
  const calls=[],ctx={globalAlpha:1,globalCompositeOperation:"source-over",filter:"none",shadowBlur:0,
    shadowOffsetX:0,shadowOffsetY:0,shadowColor:"rgba(0, 0, 0, 0)",lineWidth:1,lineCap:"butt",lineJoin:"miter",
    miterLimit:10,fillStyle:"#000000",strokeStyle:"#000000",imageSmoothingEnabled:true,imageSmoothingQuality:"low",
    getTransform:()=>({a:1,b:0,c:0,d:1}),measureText:t=>({width:t.length*6})};
  for(const name of ["save","restore","translate","scale","drawImage","fillRect","strokeRect","fillText","beginPath","arc","stroke","setTransform","clearRect"])
    ctx[name]=(...args)=>calls.push([name,...args]);
  setContextProjection(ctx,projection);
  const sprites=Object.fromEntries(["open","closed","freight_stack","vent_grille"].map(name=>[name,{name,complete:true,naturalWidth:512,naturalHeight:512}]));
  return {ctx,calls,sprites};
}
const resourceFor=(subject,state)=>loadIndividualSprite(environmentPropId(subject,state));

test("V166 explicit IDs distinguish the floor shutter from the static freight and have no generic alias",()=>{
  assert.equal(environmentPropId("prop_freight_stack","fixed"),"prop_freight_stack__three_quarter_south");
  for(const [subject,state]of cases){
    const entry=individualSpriteDefinition(environmentPropId(subject,state));assert.ok(entry);assert.equal(entry.propState,state);
    assert.equal(entry.runtimeUse,subject==="prop_containment_vent"?"authored_floor_prop_state":"authored_static_obstacle");
    assert.equal(individualSpriteForView(subject,"three-quarter"),null);
  }
  for(const [subject,state]of [["__proto__","open"],["constructor","fixed"],["prop_containment_vent","fixed"],["prop_freight_stack","open"],["prop_archive_case","open"]])
    assert.equal(environmentPropId(subject,state),null);
});

test("V166 geometry preserves native ratios and rejects wrong identities, usages, decoded dimensions or bounds",()=>{
  for(const [subject,state]of cases){
    const entry=individualSpriteDefinition(environmentPropId(subject,state)),image={naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]};
    const art=environmentPropGeometry(entry,image,subject,state);assert.ok(art);close(art.width,entry.drawWidth);close(art.height,entry.drawWidth*image.naturalHeight/image.naturalWidth);
    for(const patch of [{id:"other"},{subjectId:"prop_archive_case"},{propState:"other"},{runtimeUse:"authored_interactive_prop_state"},
      {projectionDefault:true},{mirrorSafe:true},{displayOnly:true},{facing:"east"},{anchor:[NaN,.5]},{anchor:[.5,1.1]},
      {dimensions:[image.naturalWidth,image.naturalHeight+1]},{alphaBounds32:[0,0,image.naturalWidth+1,image.naturalHeight]},{directionCoverage:[]}])
      assert.equal(environmentPropGeometry({...entry,...patch},image,subject,state),null);
  }
});

test("V166 received shutters remain in the ground pass while only their captions are queued upright",()=>{
  for(const state of ["open","closed"]){
    const run=create(7,"weapon_m41a","mission_containment");run.containment.shutterClosed=state==="closed";
    const before=serializeRun(run),{ctx,calls,sprites}=record(),overlays=[];
    const art=drawContainmentSite(ctx,run,sprites,draw=>overlays.push(draw));assert.ok(art);
    assert.equal(calls.find(c=>c[0]==="drawImage")[1],resourceFor("prop_containment_vent",state).image);
    assert.equal(calls.filter(c=>c[0]==="scale"&&c[2]===1/groundScale("three-quarter")).length,1);
    assert.ok(calls.some(c=>c[0]==="arc"&&c[3]===42));assert.equal(calls.some(c=>c[0]==="fillText"),false);
    assert.equal(overlays.length,1);overlays[0]();assert.ok(calls.some(c=>c[0]==="fillText"&&c[1]===(state==="open"?"CLAPET OUVERT":"CLAPET FERMÉ")));
    assert.equal(serializeRun(run),before);
  }
});

test("V166 freight leaves no historical underlay and sorts at the existing south pallet edges",()=>{
  const {ctx,calls,sprites}=record(),art=environmentPropArtwork(ctx,"prop_freight_stack","fixed"),queue=[];assert.ok(art);
  const run=create(7,"weapon_m41a","mission_hangar_patrol"),grid=Uint8Array.from(run.grid);
  drawOutpostFixtures(ctx,sprites,false,true);
  assert.equal(calls.some(c=>c[0]==="drawImage"&&c[1]===sprites.freight_stack),false);
  assert.equal(calls.filter(c=>c[0]==="drawImage").length,3,"the ordinary ground vent grilles remain");
  drawOutpostFreight(ctx,art,(y,draw)=>queue.push({y,draw}));assert.deepEqual(queue.map(x=>x.y),[576,544]);
  calls.length=0;const order=[];
  for(const item of depthSorted([{y:575,draw:()=>order.push("rear")},{y:577,draw:()=>order.push("front")},
    {y:queue[0].y,draw:()=>{order.push("freight");queue[0].draw();}}]))item.draw();
  assert.deepEqual(order,["rear","freight","front"]);
  assert.ok(calls.some(c=>c[0]==="translate"&&c[1]===176&&c[2]===576));
  assert.equal(calls.find(c=>c[0]==="drawImage")[1],art.resource.image);
  assert.deepEqual(run.grid,grid);
  for(const z of FREIGHT_STACKS)for(let y=z.y;y<z.y+z.h;y++)for(let x=z.x;x<z.x+z.w;x++)assert.equal(run.grid[y*COLS+x],0);
});

test("V166 pending, failed and invalid resources preserve their matching historical floor drawings",()=>{
  for(const [subject,state]of cases){
    const resource=resourceFor(subject,state),image=resource.image,anchorX=resource.entry.anchor[0];
    for(const mode of ["pending","failed","invalid"]){
      if(mode==="pending")resource.image={complete:false,naturalWidth:0,naturalHeight:0};
      if(mode==="failed")resource.failed=true;if(mode==="invalid")resource.entry.anchor[0]=NaN;
      try{
        const {ctx,calls,sprites}=record(),overlays=[];assert.equal(environmentPropArtwork(ctx,subject,state),null);
        if(subject==="prop_containment_vent"){
          const run=create(7,"weapon_m41a","mission_containment");run.containment.shutterClosed=state==="closed";
          assert.equal(drawContainmentSite(ctx,run,sprites,draw=>overlays.push(draw)),undefined);
          assert.deepEqual(calls.find(c=>c[0]==="drawImage"),["drawImage",sprites[state],533,565,54,54]);assert.equal(overlays.length,0);
        }else{
          const art=environmentPropArtwork(ctx,subject,state);drawOutpostFixtures(ctx,sprites,false,!!art);drawOutpostFreight(ctx,art,()=>assert.fail("missing body queued"));
          assert.deepEqual(calls.filter(c=>c[0]==="drawImage"&&c[1]===sprites.freight_stack).map(c=>c.slice(2)),[[128,480,96,96],[384,448,96,96]]);
        }
      }finally{resource.image=image;resource.failed=false;resource.entry.anchor[0]=anchorX;}
    }
  }
});

test("V166 topdown retains the original rectangles and caption positions with no new depth bodies",()=>{
  const run=create(7,"weapon_m41a","mission_containment"),{ctx,calls,sprites}=record("topdown"),overlays=[];
  assert.equal(drawContainmentSite(ctx,run,sprites,draw=>overlays.push(draw)),undefined);
  assert.deepEqual(calls.find(c=>c[0]==="drawImage"),["drawImage",sprites.open,533,565,54,54]);
  assert.deepEqual(calls.filter(c=>c[0]==="fillText").map(c=>c.slice(1)),[["CLAPET OUVERT",560,544],["OUVRIR LE PLATEAU",368,658]]);
  assert.equal(calls.some(c=>c[0]==="scale"),false);assert.equal(overlays.length,0);
  const art=environmentPropArtwork(ctx,"prop_freight_stack","fixed");assert.equal(art,null);
  drawOutpostFixtures(ctx,sprites,true,!!art);drawOutpostFreight(ctx,art,()=>assert.fail("topdown body queued"));
  assert.deepEqual(calls.filter(c=>c[0]==="drawImage"&&c[1]===sprites.freight_stack).map(c=>c.slice(2)),[[128,480,96,96],[384,448,96,96]]);
});

test("V166 received state selection follows genuine release, closing, capture and escape without save mutations",()=>{
  const run=create(7,"weapon_m41a","mission_containment"),{ctx,calls,sprites}=record();
  const verify=state=>{
    calls.length=0;const before=serializeRun(run);drawContainmentSite(ctx,run,sprites);
    assert.equal(calls.find(c=>c[0]==="drawImage")[1],resourceFor("prop_containment_vent",state).image);
    assert.equal(serializeRun(run),before);assert.deepEqual(restoreRun(before).containment,run.containment);
  };
  verify("open");step(run,{interact:true});assert.equal(run.containment.phase,"fleeing");verify("open");
  for(let i=0;i<500&&Math.hypot(run.p.x-CONTAINMENT.vent.x,run.p.y-CONTAINMENT.vent.y)>5;i++)step(run,{x:(CONTAINMENT.vent.x-run.p.x)/3,y:(CONTAINMENT.vent.y-run.p.y)/3});
  step(run,{interact:true});assert.equal(run.containment.shutterClosed,true);verify("closed");
  for(let i=0;i<500&&run.containment.phase==="fleeing";i++)step(run);
  assert.equal(run.containment.phase,"trapped");verify("closed");step(run,{interact:true});assert.equal(run.containment.phase,"secured");assert(canExtract(run));verify("closed");
  const escape=create(7,"weapon_m41a","mission_containment");step(escape,{interact:true});
  for(let i=0;i<500&&escape.state==="run";i++)step(escape);assert.equal(escape.containment.phase,"escaped");assert.equal(escape.containment.shutterClosed,false);
});

test("V166 selected freight image invalidates cached underlay at a stationary camera and after errors",()=>{
  // Identity-matrix cache harness: the actual oblique view still uses the
  // cache's existing direct-render guard. This tests selection-key changes.
  const target=record(),surface=record(),resource=resourceFor("prop_freight_stack","fixed"),image=resource.image,anchorX=resource.entry.anchor[0];
  const cache=new TerrainCache({makeCanvas:()=>({width:0,height:0,getContext:()=>surface.ctx})});
  const config={grid:new Uint8Array(64*44),cols:64,rows:44,tile:TILE,ox:10,oy:20,width:640,height:480,mode:"hangar"};
  let selected=null;
  const frame=()=>{
    selected=environmentPropArtwork(target.ctx,"prop_freight_stack","fixed");
    const paint=ctx=>drawOutpostFixtures(ctx,target.sprites,false,!!selected);
    if(!cache.draw(target.ctx,{...config,assets:[selected?.resource.image??null],paint}))paint(target.ctx);
  };
  const settle=expected=>{
    surface.calls.length=0;frame();frame();
    assert.equal(surface.calls.filter(c=>c[0]==="drawImage"&&c[1]===target.sprites.freight_stack).length,expected);
  };
  try{
    resource.image={complete:false,naturalWidth:0,naturalHeight:0};settle(2);const builds=cache.stats.builds;
    resource.image=image;settle(0);assert.equal(cache.stats.builds,builds+1);assert.ok(selected);
    resource.failed=true;settle(2);assert.equal(selected,null);resource.failed=false;settle(0);
    resource.entry.anchor[0]=NaN;settle(2);resource.entry.anchor[0]=anchorX;settle(0);
    config.ox=11;const n=cache.stats.builds;frame();assert.equal(cache.stats.builds,n,"same tile range and integer camera shift can reuse the clean cache");
    config.ox=80;settle(0);assert.ok(cache.stats.builds>n);
  }finally{resource.image=image;resource.failed=false;resource.entry.anchor[0]=anchorX;}
});
