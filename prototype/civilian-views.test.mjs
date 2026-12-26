import test from "node:test";
import assert from "node:assert/strict";
import {CIVILIAN_CACHE_LIMITS,CIVILIAN_CAMERA,civilianDirection,civilianGait,civilianFrame,clearCivilianViews,civilianViewMetrics,drawCivilianPart} from "./civilian-views.mjs";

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
