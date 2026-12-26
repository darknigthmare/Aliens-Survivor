import test from "node:test";
import assert from "node:assert/strict";
import {makeVehicle,drawVehicle,VEHICLE_TYPES} from "./world-vehicles.mjs";
import {loadTransportViews,transportDirection,transportFrame,transportIsPresented,projectTransport,TRANSPORT_CAMERA,TRANSPORT_SPANS,transportViewCacheInfo} from "./world-transport-views.mjs";

const names=Array.from({length:16},(_,i)=>"h"+String(i).padStart(2,"0"));
const context=()=>{
  const calls=[];let depth=0;
  const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})}, {get(o,k){return o[k]??((...a)=>{
    if(k==="save")depth++;if(k==="restore")depth--;
    assert.ok(depth>=0);assert.ok(a.filter(v=>typeof v==="number").every(Number.isFinite),k);calls.push([k,...a]);
  })}});
  return {ctx,calls,balanced:()=>assert.equal(depth,0)};
};
test("transport headings wrap to sixteen independent source images without NaN",()=>{
  for(let i=-32;i<=32;i++)assert.equal(transportDirection(i*Math.PI/8),((i%16)+16)%16);
  for(const heading of [NaN,Infinity,-Infinity,undefined])assert.equal(transportDirection(heading),0);
});
test("transport views load only the requested direction and retain the old image while decoding",()=>{
  const previous=globalThis.Image,images=[];
  globalThis.Image=class {constructor(){this.dataset={};this.complete=false;this.naturalWidth=0;images.push(this)}getAttribute(k){return this[k]??null}};
  try{
    const art={transportViews:loadTransportViews()},v={kind:"apc",heading:Math.PI/2};
    assert.equal(images.length,32);assert.equal(images.filter(im=>im.src).length,0);
    assert.equal(transportFrame(v,art),null);assert.equal(transportIsPresented(v),false);
    const im=art.transportViews.apc.h04;assert.ok(String(im.src).endsWith('/apc/h04.webp'));
    assert.equal(images.filter(im=>im.src).length,3);im.complete=true;im.naturalWidth=1024;
    assert.equal(transportFrame(v,art),im);assert.equal(transportIsPresented(v),true);
    im.naturalWidth=0;assert.equal(transportFrame(v,art),null);assert.equal(transportIsPresented(v),false);
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
});
test("ready oblique hulls use the fixed world camera, calibration and source ground pivot",()=>{
  const art={transportViews:Object.fromEntries(["apc","dropship"].map(kind=>[kind,Object.fromEntries(names.map(name=>[name,{complete:true,naturalWidth:1024,id:kind+name}]))]))};
  for(const kind of ["apc","dropship"])for(let i=0;i<16;i++){
    const v=makeVehicle({kind,zone:"lv426",x:40,y:50,heading:i*Math.PI/8}),saved=JSON.stringify(v),g=context();
    drawVehicle(g.ctx,v,art);g.balanced();const span=TRANSPORT_SPANS[kind];
    assert.deepEqual(g.calls.filter(c=>c[0]==="drawImage"&&c[1]===art.transportViews[kind][names[i]]),[["drawImage",art.transportViews[kind][names[i]],-span/2,-span/(2*TRANSPORT_CAMERA.sine),span,span/TRANSPORT_CAMERA.sine]]);
    assert.equal(g.calls.filter(c=>c[0]==="rotate").length,0);
    assert.equal(JSON.stringify(v),saved);assert.equal(transportIsPresented(v),true);
    const front=projectTransport(v,VEHICLE_TYPES[kind].length/2,0),h=i*Math.PI/8;
    assert.ok(Math.abs(front.x-Math.cos(h)*VEHICLE_TYPES[kind].length/2)<1e-10);
    assert.ok(Math.abs(front.y-Math.sin(h)*VEHICLE_TYPES[kind].length/2)<1e-10);
  }
});
test("airborne plumes and flashes remain finite, balanced and leave the save unchanged",()=>{
  for(let i=0;i<16;i++){
    const v=makeVehicle({kind:"dropship",zone:"lv426",x:50,y:50,heading:i*Math.PI/8});v.airborne=true;v.speed=60;v.flash=.09;
    const art={transportViews:{dropship:{[names[i]]:{complete:true,naturalWidth:1024}}}},saved=JSON.stringify(v);
    for(const reduced of [false,true]){const g=context();drawVehicle(g.ctx,v,art,{time:27,reduced});g.balanced();assert.equal(g.calls.filter(c=>c[0]==="drawImage").length,1)}
    assert.equal(JSON.stringify(v),saved);
    const p=projectTransport(v,0,0,3.45);assert.equal(Math.abs(p.x),0);assert.ok(Math.abs(p.y+(3.45+1.2)/Math.tan(55*Math.PI/180))<1e-10);
  }
});

test("turning keeps four requested caps per vehicle and releases evicted decoded sources",()=>{
  const previous=globalThis.Image,images=[];
  globalThis.Image=class {
    constructor(){this.dataset={};this.complete=false;this.naturalWidth=0;images.push(this)}
    getAttribute(k){return this[k]??null}
    removeAttribute(k){delete this[k];this.complete=false;this.naturalWidth=0}
  };
  try{
    const art={transportViews:loadTransportViews()},v={kind:"apc",heading:0};
    for(let i=0;i<32;i++){
      v.heading=i*Math.PI/8;transportFrame(v,art);
      const current=art.transportViews.apc[names[i%16]];current.complete=true;current.naturalWidth=768;
      assert.equal(transportFrame(v,art),current);
      assert.ok(images.filter(im=>im.src).length<=4);
      const stats=transportViewCacheInfo(art);assert.ok(stats.apc<=stats.limitPerKind);assert.equal(stats.dropship,0);
      assert.ok(stats.estimatedBytes<=4*768*768*4);
    }
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
});

test("Cheyenne payload layer is above its deck and below its opaque body",()=>{
  const v=makeVehicle({kind:"dropship",zone:"lv426",x:40,y:50,heading:0}),im={complete:true,naturalWidth:768};
  const art={transportViews:{dropship:{h00:im}}},g=context(),saved=JSON.stringify(v);
  drawVehicle(g.ctx,v,art,{time:10,beforeHull:ctx=>ctx.fillRect(123,456,.01,.02)});
  const marker=g.calls.findIndex(c=>c[0]==="fillRect"&&c[1]===123),body=g.calls.findIndex(c=>c[0]==="drawImage"&&c[1]===im);
  assert.ok(marker>0&&body>marker);assert.ok(g.calls.slice(0,marker).some(c=>c[0]==="fill"));g.balanced();assert.equal(JSON.stringify(v),saved);
});
