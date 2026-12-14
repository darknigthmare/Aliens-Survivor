import test from "node:test";
import assert from "node:assert/strict";
import {INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {createProjectionIndex,createHeadingIndex,createIndividualSpriteLoader,createIndividualSpriteRenderer,drawIndividualResource} from "./individual-sprites-v145.mjs";
import {groundScale,setContextProjection} from "./mission-projection.mjs";

const subject="fixture_auriga";
const body=Object.freeze({id:subject,category:"enemy",projection:"topdown",facing:"east",src:"dorsal.png",anchor:[.5,.5],widthFactor:6});
const east=Object.freeze({id:subject+"__east",subjectId:subject,category:"enemy",projection:"three-quarter",facing:"east",src:"east.png",anchor:[.425,.958],widthFactor:6.4,mirrorSafe:false,directionCoverage:["east_authored"]});
const west=Object.freeze({id:subject+"__west",subjectId:subject,category:"enemy",projection:"three-quarter",facing:"west",src:"west.png",anchor:[.58,.95],widthFactor:4.2,mirrorSafe:false,directionCoverage:["west_authored"],projectionDefault:false,runtimeUse:"authored_character_direction"});
const registry=Object.freeze({[body.id]:body,[west.id]:west,[east.id]:east});
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,`${actual} != ${expected}`);

function surface(projection="three-quarter"){
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(op=>[op,(...args)=>{calls.push([op,...args]);}]));
  setContextProjection(ctx,projection);
  return {ctx,calls};
}
function resources(entries=registry){
  const requests=[];
  const load=createIndividualSpriteLoader(entries,()=>{
    const image={complete:false,naturalWidth:0,naturalHeight:0};requests.push(image);return image;
  });
  return {load,requests,draw:createIndividualSpriteRenderer(entries,load)};
}
function ready(resource,width=1254,height=1254){
  resource.failed=false;Object.assign(resource.image,{complete:true,naturalWidth:width,naturalHeight:height});
  return resource;
}
const imageCalls=calls=>calls.filter(([op])=>op==="drawImage");

test("an explicitly authored west flank extends the enemy's headings without replacing its generic east view",()=>{
  const projection=createProjectionIndex(registry),heading=createHeadingIndex(registry);
  assert.equal(projection(subject,"three-quarter"),east.id);
  assert.equal(projection(subject,"topdown"),body.id);
  for(const angle of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI*2,NaN,Infinity,undefined]){
    assert.equal(heading(subject,"three-quarter",angle),east.id,`east or north/south tie at ${angle}`);
  }
  for(const angle of [Math.PI,-Math.PI,Math.PI*.75,-Math.PI*.75,Math.PI*5]){
    assert.equal(heading(subject,"three-quarter",angle),west.id,`authored west at ${angle}`);
  }
  for(const angle of [Math.PI/2+5e-9,-Math.PI/2-5e-9])assert.equal(heading(subject,"three-quarter",angle),east.id,"the existing numerical tie tolerance remains stable");
  for(const angle of [Math.PI/2+2e-8,-Math.PI/2-2e-8])assert.equal(heading(subject,"three-quarter",angle),west.id);
  for(const angle of [0,Math.PI,NaN])assert.equal(heading(subject,"topdown",angle),body.id);
  assert.equal(heading(subject,"unknown-view",Math.PI),body.id,"unknown camera values retain missionView's dorsal default");
  assert.equal(heading("unknown","three-quarter",Math.PI),null);
  assert.equal(heading(west.id,"three-quarter",Math.PI),null,"an inspection ID is not a new simulation subject");
  assert.equal(createHeadingIndex({[west.id]:west})(subject,"three-quarter",Math.PI),null,"an alternate flank cannot create a missing default view");
});

test("vehicles, heroes, props and unapproved direction metadata cannot opt an enemy into an alternate image",()=>{
  const invalid=[
    {category:"vehicle"},{category:"hero"},{category:"prop"},
    {runtimeUse:"authored_vehicle_renderer"},{runtimeUse:undefined},
    {projectionDefault:undefined},{projectionDefault:true},{projection:"topdown"},{projection:"high-oblique"},
    {facing:"east"},{mirrorSafe:true},{mirrorSafe:undefined},
    {directionCoverage:["east_authored"]},{directionCoverage:"west_authored"},{directionCoverage:undefined},
    {displayOnly:true},{subjectId:"another_subject"},{subjectId:undefined}
  ];
  for(const override of invalid){
    // Keep the actual generic east default last, even for malformed fixtures
    // that omit projectionDefault and would otherwise replace a camera view.
    const entries={[body.id]:body,[west.id]:{...west,...override},[east.id]:east};
    const heading=createHeadingIndex(entries);
    assert.equal(heading(subject,"three-quarter",0),east.id,JSON.stringify(override));
    assert.equal(heading(subject,"three-quarter",Math.PI),null,JSON.stringify(override));
  }
  for(const category of ["vehicle","hero","prop"]){
    const entries={...registry,[east.id]:{...east,category}};
    assert.equal(createHeadingIndex(entries)(subject,"three-quarter",Math.PI),null,"an enemy flank cannot be attached to a different category's default");
  }
});

test("pending, zero-sized and failed west images retain fallback even while the east image is ready",()=>{
  const {draw,load,requests}=resources(),view=surface();
  const actor=Object.freeze({x:31,y:47,radius:10,heading:Math.PI}),before=JSON.stringify(actor);
  const eastResource=ready(load(east.id));
  assert.equal(draw(view.ctx,subject,actor),false);assert.deepEqual(view.calls,[]);
  const westResource=load(west.id);
  assert.equal(requests.length,2,"only the ready east and chosen west have been requested");
  assert.equal(draw(view.ctx,subject,actor),false);assert.deepEqual(view.calls,[]);
  assert.equal(requests.length,2,"a pending flank is not requested every frame");
  westResource.image.complete=true;
  assert.equal(draw(view.ctx,subject,actor),false);assert.deepEqual(view.calls,[],"complete with zero size is still not an image");
  ready(westResource,1000,1500);
  assert.equal(draw(view.ctx,subject,actor),true);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[westResource.image]);
  assert.equal(JSON.stringify(actor),before,"heading selection never mutates gameplay");
  view.calls.length=0;eastResource.image.onerror();
  assert.equal(draw(view.ctx,subject,actor),true);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[westResource.image],"a west pose does not depend on the opposite image loading successfully");
  ready(eastResource);
  view.calls.length=0;westResource.image.onerror();
  assert.equal(draw(view.ctx,subject,actor),false);assert.deepEqual(view.calls,[]);
  assert.equal(requests.length,2,"a failed flank stays failed instead of retrying or borrowing the opposite side");
  assert.equal(draw(view.ctx,subject,{...actor,heading:0}),true);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[eastResource.image],"a west load failure does not hide a ready east view");
});

test("missing west artwork leaves the caller's tactical fallback available instead of painting east",()=>{
  for(const entries of [
    {[body.id]:body,[east.id]:east},
    {...registry,[west.id]:{...west,src:undefined}},
    {...registry,[west.id]:{...west,displayOnly:true}}
  ]){
    const {draw,load,requests}=resources(entries),view=surface();
    ready(load(east.id));
    assert.equal(draw(view.ctx,subject,{heading:Math.PI,radius:10}),false);
    assert.deepEqual(view.calls,[]);
    assert.equal(requests.length,1,"no wrong-facing or inspection-only image is loaded for that heading");
  }
});

test("each flank uses its own dimensions and foot anchor, without mirroring, rotation or vertical squash",()=>{
  const {draw,load}=resources(),view=surface(),position=Object.freeze({x:31,y:47,radius:10});
  const eastResource=ready(load(east.id)),westResource=ready(load(west.id),1000,1500);
  for(const [heading,resource] of [[0,eastResource],[Math.PI,westResource],[Math.PI*.75,westResource]]){
    view.calls.length=0;
    assert.equal(draw(view.ctx,subject,{...position,heading}),true);
    const entry=resource.entry,width=position.radius*entry.widthFactor,height=width*resource.image.naturalHeight/resource.image.naturalWidth;
    assert.deepEqual(imageCalls(view.calls),[["drawImage",resource.image,-width*entry.anchor[0],-height*entry.anchor[1],width,height]]);
    assert.deepEqual(view.calls.find(([op])=>op==="translate"),["translate",position.x,position.y]);
    assert.equal(view.calls.some(([op])=>op==="rotate"),false);
    assert.equal(view.calls.filter(([op])=>op==="scale").length,1);
    const scale=view.calls.find(([op])=>op==="scale");assert.equal(scale[1],1);close(scale[2]*groundScale("three-quarter"),1);
    assert.equal(view.calls.filter(([op])=>op==="save").length,1);assert.equal(view.calls.filter(([op])=>op==="restore").length,1);
  }
});

test("switching projection still rotates the dorsal body and keeps west loading state out of the selected camera",()=>{
  const {draw,load}=resources(),view=surface(),actor=Object.freeze({x:31,y:47,radius:10,heading:Math.PI});
  const dorsal=ready(load(body.id));ready(load(east.id));
  assert.equal(draw(view.ctx,subject,actor),false,"the west flank is initially pending");
  setContextProjection(view.ctx,"topdown");
  assert.equal(draw(view.ctx,subject,actor),true);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[dorsal.image]);
  assert.deepEqual(view.calls.find(([op])=>op==="rotate"),["rotate",Math.PI]);
  assert.equal(view.calls.some(([op])=>op==="scale"),false);
  view.calls.length=0;
  assert.equal(draw(view.ctx,subject,{...actor,projection:"three-quarter"}),false,"an explicit requested projection takes precedence over the context");
  assert.deepEqual(view.calls,[]);
});

test("the gallery can inspect an authored west resource directly without changing the generic default",()=>{
  const {load}=resources(),resource=ready(load(west.id),1000,1500),view=surface();
  assert.equal(drawIndividualResource(view.ctx,resource,{heading:0,radius:10}),true);
  assert.deepEqual(imageCalls(view.calls).map(([,image])=>image),[resource.image]);
  assert.equal(view.calls.some(([op])=>op==="rotate"),false);
  assert.equal(view.calls.some(([op,x])=>op==="scale"&&x<0),false);
  assert.equal(createProjectionIndex(registry)(subject,"three-quarter"),east.id);
});

test("the 209 historical entries retain their camera defaults and pre-V159 heading coverage, including vehicle state poses",()=>{
  const historical=Object.assign({},...Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<=158).map(([,batch])=>batch));
  assert.equal(Object.keys(historical).length,209);
  const projection=createProjectionIndex(historical),heading=createHeadingIndex(historical);
  const subjects=new Set(Object.entries(historical).map(([id,entry])=>entry.subjectId??id));
  const facing={east:0,south:Math.PI/2,west:Math.PI,north:-Math.PI/2};
  for(const id of subjects)for(const view of ["topdown","three-quarter"])for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const selected=projection(id,view),entry=historical[selected];
    // This is the preserved V158 contract, evaluated over its immutable data.
    const unsupported=entry?.projection==="three-quarter"&&entry.mirrorSafe===false&&entry.directionCoverage?.includes("east_authored")&&Math.cos(angle-(facing[entry.facing]??0))< -1e-8;
    assert.equal(heading(id,view,angle),entry&&!entry.displayOnly&&!unsupported?selected:null,`${id} ${view} ${angle}`);
  }
  for(const entry of Object.values(historical).filter(entry=>entry.runtimeUse==="authored_vehicle_renderer"&&entry.facing==="west")){
    assert.notEqual(heading(entry.subjectId,"three-quarter",Math.PI),entry.id,"vehicle flank/state choice remains the vehicle renderer's responsibility");
  }
});
