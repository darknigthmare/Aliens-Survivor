import test from "node:test";
import assert from "node:assert/strict";
import {CIVILIAN_CACHE_LIMITS,CIVILIAN_CAMERA,civilianDirection,civilianGait,civilianFrame,civilianLocomotion,clearCivilianViews,civilianViewMetrics,drawCivilianPart} from "./civilian-views.mjs";
import {marineLayers,marineLegImage} from "./marine.mjs";
import {create,addEnemy,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {setNostromoCostume,nostromoCostumePreference} from "./marine-appearance.mjs";

const costume="nostromo_dallas",uniform={cloth:"#b7baa4",trousers:"#899884"};
function context(){
  const calls=[],g=new Proxy({calls,createLinearGradient:()=>({addColorStop(){}})}, {
    get(o,key){return key in o?o[key]:(...args)=>{assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite),key);calls.push([key,...args])}},
  });
  return g;
}
function withImages(run){
  const priorImage=globalThis.Image,priorCanvas=globalThis.OffscreenCanvas,images=[],surfaces=[];
  globalThis.Image=class{
    complete=true;naturalWidth=384;naturalHeight=384;
    constructor(){images.push(this)}
    set src(value){this.url=String(value)}
    get src(){return this.url}
    removeAttribute(name){assert.equal(name,"src");this.discarded=true}
  };
  globalThis.OffscreenCanvas=class{
    constructor(width,height){
      this.width=width;this.height=height;this.g=context();surfaces.push(this);
      this.g.getImageData=()=>({data:new Uint8ClampedArray([25,30,20,255,160,165,155,255])});
      this.g.putImageData=data=>{this.pixels=data.data};
    }
    getContext(){return this.g}
  };
  clearCivilianViews();
  try{run({images,surfaces})}finally{
    clearCivilianViews();
    if(priorImage===undefined)delete globalThis.Image;else globalThis.Image=priorImage;
    if(priorCanvas===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=priorCanvas;
  }
}

test("civilian headings wrap at eight authored views and unsupported poses use neutral gait",()=>{
  for(let i=-24;i<24;i++)assert.equal(civilianDirection(i*Math.PI/4),((i%8)+8)%8);
  for(const angle of [NaN,Infinity,-Infinity,undefined])assert.equal(civilianDirection(angle),0);
  for(let i=0;i<8;i++)assert.equal(civilianGait("walk_"+i),"walk_"+i);
  for(const motion of ["strafe_left","strafe_right","backward"])for(let i=0;i<8;i++)assert.equal(civilianGait(motion+"_"+i),motion+"_"+i);
  for(const pose of ["idle","unarmed","walk_8","nostromo_incinerator_fire","nostromo_prod_reload"])assert.equal(civilianGait(pose),"walk_0");
  assert.equal(civilianFrame("torso","idle","unknown",0),null);
});

test("civilian demand is lazy, shares trousers and bounds retained images",()=>withImages(({images})=>{
  assert.equal(civilianViewMetrics().retainedImages,0);
  const first=civilianFrame("torso","idle",costume,0);
  assert.match(first.src,/nostromo_dallas\/east\.webp$/);
  assert.equal(civilianFrame("torso","idle",costume,0),first);
  assert.equal(images.length,1);
  const leg=civilianFrame("legs","walk_3",costume,Math.PI/2);
  assert.match(leg.src,/legs\/walk_3\/south\.webp$/);
  assert.equal(images.length,3,"only current and next gait are requested");
  assert.equal(civilianFrame("legs","walk_3","nostromo_brett",Math.PI/2),leg);
  for(const name of ["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"])
    for(let i=0;i<8;i++)civilianFrame("torso","idle",name,i*Math.PI/4);
  const report=civilianViewMetrics();
  assert.equal(report.retainedImages,CIVILIAN_CACHE_LIMITS.images);
  assert.equal(report.retainedDecodedBytesEstimate,24*384*384*4);
  assert.ok(images.some(im=>im.discarded));
}));

test("lateral and backward cycles load their own geometry, prefetch one step and keep the bank bounded",()=>withImages(({images})=>{
  const g=context();
  for(const motion of ["strafe_left","strafe_right","backward"])for(let phase=0;phase<8;phase++)for(let cap=0;cap<8;cap++){
    const pose=motion+"_"+phase;
    const im=civilianFrame("legs",pose,costume,cap*Math.PI/4);
    assert.ok(im.src.includes("/v149/legs/"+pose+"/"));
    drawCivilianPart(g,cap*Math.PI/4,56,0,"legs",pose,costume,uniform,()=>assert.fail("leg weapon"));
    const m=civilianViewMetrics();assert.ok(m.retainedImages<=24&&m.tintSurfaces<=16);
    assert.ok(m.retainedDecodedBytesEstimate<=18350080);
  }
  assert.ok(images.some(im=>im.src.includes("backward_0/")&&im.discarded));
  assert.equal(g.calls.filter(c=>c[0]==="rotate").length,0,"locomotion selects views instead of rotating pixels");
}));

test("the actual Marine renderer selects lateral/backward footwork for four F79 costumes and all headings",()=>{
  const preference=nostromoCostumePreference();
  try{
  for(const id of ["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"])
    for(let cap=0;cap<8;cap++)for(const [travel,motion] of [[-Math.PI/2,"strafe_left"],[Math.PI/2,"strafe_right"],[Math.PI,"backward"]]){
      const run=create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");
      setNostromoCostume(id);run.p.marineHeading=Math.atan2(Math.sin(cap*Math.PI/4),Math.cos(cap*Math.PI/4));run.p.marineTravelHeading=Math.atan2(Math.sin(run.p.marineHeading+travel),Math.cos(run.p.marineHeading+travel));
      run.p.marineLastStep=run.tick;run.p.marineStride=10;run.p.cooldown=100;
      const before=serializeRun(run),layers=marineLayers(run);
      assert.equal(layers.legs,motion+"_2");
      assert.ok(Math.abs(Math.atan2(Math.sin(layers.legAngle-run.p.marineHeading),Math.cos(layers.legAngle-run.p.marineHeading)))<1e-8);
      assert.equal(layers.torsoAngle,run.p.marineHeading);
      assert.equal(serializeRun(run),before);
      assert.deepEqual(marineLayers(restoreRun(before)),layers);
      const fallback={};assert.equal(marineLegImage({legs:{walk_2:fallback}},layers.legs,id),fallback);
    }
  assert.equal(civilianLocomotion(Math.PI/4,2),null);
  const diagonal=civilianLocomotion(Math.PI*5/8,9);
  assert.equal(diagonal.pose,"strafe_right_1");assert.ok(Math.abs(diagonal.hipOffset-Math.PI/8)<1e-8);
  assert.equal(civilianLocomotion(-Math.PI,-1).pose,"backward_7");
  }finally{setNostromoCostume(preference||"")}
});

test("real F79 shots hold the target heading through lateral/backward player input",()=>{
  for(const weapon of ["weapon_nostromo_incinerator","weapon_cattle_prod"])
    for(const [input,motion] of [[{y:-1},"strafe_left"],[{y:1},"strafe_right"],[{x:-1},"backward"]]){
      const run=create(1979,weapon,"mission_survival_f79","marine");
      addEnemy(run,"warrior",run.p.x+30,run.p.y);
      step(run,input);
      assert.equal(run.p.marineLastShot,run.tick,"shot state must reach the costume renderer");
      assert.ok(Math.abs(run.p.marineHeading)<.2);
      assert.ok(marineLayers(run).legs.startsWith(motion+"_"));
      const heading=run.p.marineHeading;
      step(run,input);
      assert.equal(run.p.marineHeading,heading,"cooldown keeps the independent aim heading");
      const before=serializeRun(run),resumed=restoreRun(before);
      assert.deepEqual(marineLayers(resumed),marineLayers(run));
    }
});

test("decoded views notify a static gallery and evicted images release the callback",()=>withImages(({images})=>{
  const dispatch=globalThis.dispatchEvent,events=[];
  globalThis.dispatchEvent=event=>events.push(event.type);
  try{
    civilianFrame("torso","idle",costume,0);images[0].onload();
    assert.deepEqual(events,["civilianviewsready"]);
    clearCivilianViews();assert.equal(images[0].onload,null);
  }finally{if(dispatch===undefined)delete globalThis.dispatchEvent;else globalThis.dispatchEvent=dispatch}
}));

test("hip pivot stays fixed without rotating source art; weapon is drawn once separately",()=>withImages(()=>{
  const g=context();
  assert.equal(drawCivilianPart(g,Math.PI/2,56,1.3,"legs","walk_2",costume,uniform,()=>assert.fail("leg weapon")),true);
  const draw=g.calls.find(c=>c[0]==="drawImage");
  assert.deepEqual(draw.slice(2),[-29.3,-56/CIVILIAN_CAMERA.sine/2,56,56/CIVILIAN_CAMERA.sine]);
  assert.ok(!g.calls.some(c=>c[0]==="rotate"));
  let weapons=0;
  drawCivilianPart(g,Math.PI/2,56,0,"torso","nostromo_incinerator",costume,uniform,(ctx,pose,id)=>{
    assert.equal(ctx,g);assert.equal(pose,"nostromo_incinerator");assert.equal(id,costume);weapons++;
  });
  assert.equal(weapons,1);
  assert.equal(g.calls.filter(c=>c[0]==="drawImage").length,2,"one torso layer and one leg layer");
  assert.equal(g.calls.filter(c=>c[0]==="save").length,g.calls.filter(c=>c[0]==="restore").length);
}));

test("trouser derivatives preserve dark boots and are bounded and evicted with their source",()=>withImages(({surfaces})=>{
  const g=context();
  for(let heading=0;heading<8;heading++)for(const trousers of ["#899884","#454b45","#9c9b8a"])
    drawCivilianPart(g,heading*Math.PI/4,56,0,"legs","walk_0",costume,{...uniform,trousers},()=>{});
  assert.equal(civilianViewMetrics().tintSurfaces,16);
  assert.equal(surfaces.length,24);
  assert.ok(surfaces.every(c=>c.width===256&&c.height===256));
  assert.deepEqual([...surfaces[0].pixels.slice(0,4)],[25,30,20,255]);
  assert.notDeepEqual([...surfaces[0].pixels.slice(4)],[160,165,155,255]);
  for(const name of ["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"])
    for(let i=0;i<8;i++)civilianFrame("torso","idle",name,i*Math.PI/4);
  assert.equal(civilianViewMetrics().tintSurfaces,0,"an evicted Image cannot retain its derived canvases");
  clearCivilianViews();
  assert.deepEqual(civilianViewMetrics(),{retainedImages:0,tintSurfaces:0,retainedDecodedBytesEstimate:0,imageLimit:24,tintLimit:16});
}));
