import test from "node:test";
import assert from "node:assert/strict";
import {TerrainCache,TERRAIN_MAX_PIXELS} from "./terrain-cache.mjs";
function context(){return {globalAlpha:1,globalCompositeOperation:"source-over",filter:"none",shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,shadowColor:"rgba(0, 0, 0, 0)",lineWidth:1,lineCap:"butt",lineJoin:"miter",miterLimit:10,fillStyle:"#000000",strokeStyle:"#000000",imageSmoothingEnabled:true,imageSmoothingQuality:"low",getTransform:()=>({a:1,b:0,c:0,d:1}),save(){},restore(){},setTransform(...a){this.transform=a;},clearRect(){},drawImage(...a){this.blit=a;}};}
function fixture(options={}){
  let allocations=0,painted=0;
  const target=context(),cache=new TerrainCache({makeCanvas:()=>{allocations++;return {width:0,height:0,getContext:()=>context()};},...options});
  const config={grid:new Uint8Array(64*44),cols:64,rows:44,tile:32,ox:10,oy:20,width:640,height:480,mode:"hangar",assets:[],paint:(ctx,bounds)=>{painted++;ctx.bounds=bounds;}};
  return {cache,target,config,draw:()=>cache.draw(target,config),allocations:()=>allocations,painted:()=>painted};
}

test("terrain builds after a stable frame, reuses integer camera motion and is bounded to one raster",()=>{
  const f=fixture();assert.equal(f.draw(),false);assert.equal(f.allocations(),0);
  assert.equal(f.draw(),true);assert.equal(f.painted(),1);assert.equal(f.allocations(),1);
  f.config.ox=11;assert.equal(f.draw(),true);assert.equal(f.painted(),1);
  assert.equal(f.cache.stats.hits,1);
  f.config.mode="other film";assert.equal(f.draw(),false);assert.equal(f.draw(),true);
  assert.equal(f.painted(),2);assert.equal(f.allocations(),1,"no bitmap per mission");
  assert.ok(f.cache.stats.bytes<=TERRAIN_MAX_PIXELS*4);
});

test("fractional camera phase is baked once and copied at an integer screen origin",()=>{
  const f=fixture();f.config.ox=101.25;f.config.oy=91.75;f.draw();assert.equal(f.draw(),true);
  const [,x,y]=f.target.blit;
  assert.equal(x-f.config.ox,Math.round(x-f.config.ox));
  assert.equal(y-f.config.oy,Math.round(y-f.config.oy));
  assert.deepEqual(f.cache.context.transform,[1,0,0,1,16-.25-96,16-.75-64]);
  for(let i=0;i<20;i++){f.config.ox+=.1213;assert.equal(f.draw(),false);}
  assert.equal(f.painted(),1,"continuous diagonal motion uses direct painting, without bitmap rebuilds");
  assert.equal(f.draw(),true);assert.equal(f.painted(),2);
});

test("grid changes, restoration, viewport bounds and texture readiness invalidate cached pixels",()=>{
  const callbacks={},image={complete:false,naturalWidth:0,naturalHeight:0,addEventListener:(name,fn)=>callbacks[name]=fn};
  const f=fixture();f.config.assets=[image];f.draw();f.draw();
  const rebuild=()=>{assert.equal(f.draw(),false);assert.equal(f.draw(),true);};
  f.config.grid[5]=1;rebuild();
  f.config.grid=Uint8Array.from(f.config.grid);rebuild();
  f.config.width=390;f.config.height=844;rebuild();
  image.complete=true;image.naturalWidth=512;image.naturalHeight=512;callbacks.load();rebuild();
  callbacks.load();rebuild(); // same dimensions, replaced source pixels
  image.naturalWidth=image.naturalHeight=0;callbacks.error();rebuild();
  f.config.ox=80;rebuild();
  f.cache.invalidate();rebuild();
  assert.equal(f.allocations(),1);
});

test("oversized rasters and non-default composition fall back without allocating or painting",()=>{
  const f=fixture({maxPixels:1000});assert.equal(f.draw(),false);assert.equal(f.allocations(),0);
  const g=fixture();
  for(const [key,value] of [["globalAlpha",.5],["globalCompositeOperation","screen"],["filter","blur(1px)"],["shadowBlur",3],["shadowColor","red"],["lineWidth",4],["lineDashOffset",2]]){
    const old=g.target[key];g.target[key]=value;assert.equal(g.draw(),false);g.target[key]=old;
  }
  g.target.getLineDash=()=>[3,2];assert.equal(g.draw(),false);g.target.getLineDash=()=>[];
  g.target.getTransform=()=>({a:2,b:0,c:0,d:2});assert.equal(g.draw(),false);
  assert.equal(g.allocations(),0);assert.equal(g.painted(),0);
});
