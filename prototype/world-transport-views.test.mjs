import test from "node:test";
import assert from "node:assert/strict";
import {makeVehicle,drawVehicle,VEHICLE_TYPES} from "./world-vehicles.mjs";
import {loadTransportViews,transportDirection,transportFrame,transportIsPresented,projectTransport,TRANSPORT_CAMERA,TRANSPORT_SPANS} from "./world-transport-views.mjs";

const names=["east","southeast","south","southwest","west","northwest","north","northeast"];
const context=()=>{
  const calls=[];let depth=0;
  const ctx=new Proxy({globalAlpha:1,createRadialGradient:()=>({addColorStop(){}})}, {get(o,k){return o[k]??((...a)=>{
    if(k==="save")depth++;if(k==="restore")depth--;
    assert.ok(depth>=0);assert.ok(a.filter(v=>typeof v==="number").every(Number.isFinite),k);calls.push([k,...a]);
  })}});
  return {ctx,calls,balanced:()=>assert.equal(depth,0)};
};
test("transport headings wrap to sixteen independent source images without NaN",()=>{
  for(let i=-16;i<=16;i++)assert.equal(transportDirection(i*Math.PI/4),((i%8)+8)%8);
  for(const heading of [NaN,Infinity,-Infinity,undefined])assert.equal(transportDirection(heading),0);
});
test("transport views load only the requested direction and retain the old image while decoding",()=>{
  const previous=globalThis.Image,images=[];
  globalThis.Image=class {constructor(){this.dataset={};this.complete=false;this.naturalWidth=0;images.push(this)}getAttribute(k){return this[k]??null}};
  try{
    const art={transportViews:loadTransportViews()},v={kind:"apc",heading:Math.PI/2};
    assert.equal(images.length,16);assert.equal(images.filter(im=>im.src).length,0);
    assert.equal(transportFrame(v,art),null);assert.equal(transportIsPresented(v),false);
    const im=art.transportViews.apc.south;assert.ok(String(im.src).endsWith('/apc/south.png'));
    assert.equal(images.filter(im=>im.src).length,1);im.complete=true;im.naturalWidth=1024;
    assert.equal(transportFrame(v,art),im);assert.equal(transportIsPresented(v),true);
    im.naturalWidth=0;assert.equal(transportFrame(v,art),null);assert.equal(transportIsPresented(v),false);
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
});
test("ready oblique hulls use the fixed world camera, calibration and source ground pivot",()=>{
  const art={transportViews:Object.fromEntries(["apc","dropship"].map(kind=>[kind,Object.fromEntries(names.map(name=>[name,{complete:true,naturalWidth:1024,id:kind+name}]))]))};
  for(const kind of ["apc","dropship"])for(let i=0;i<8;i++){
    const v=makeVehicle({kind,zone:"lv426",x:40,y:50,heading:i*Math.PI/4}),saved=JSON.stringify(v),g=context();
    drawVehicle(g.ctx,v,art);g.balanced();const span=TRANSPORT_SPANS[kind];
    assert.deepEqual(g.calls.filter(c=>c[0]==="drawImage"),[["drawImage",art.transportViews[kind][names[i]],-span/2,-span/(2*TRANSPORT_CAMERA.sine),span,span/TRANSPORT_CAMERA.sine]]);
    assert.equal(g.calls.filter(c=>c[0]==="rotate").length,0);
    assert.equal(JSON.stringify(v),saved);assert.equal(transportIsPresented(v),true);
    const front=projectTransport(v,VEHICLE_TYPES[kind].length/2,0),h=i*Math.PI/4;
    assert.ok(Math.abs(front.x-Math.cos(h)*VEHICLE_TYPES[kind].length/2)<1e-10);
    assert.ok(Math.abs(front.y-Math.sin(h)*VEHICLE_TYPES[kind].length/2)<1e-10);
  }
});
test("airborne plumes and flashes remain finite, balanced and leave the save unchanged",()=>{
  for(let i=0;i<8;i++){
    const v=makeVehicle({kind:"dropship",zone:"lv426",x:50,y:50,heading:i*Math.PI/4});v.airborne=true;v.speed=60;v.flash=.09;
    const art={transportViews:{dropship:{[names[i]]:{complete:true,naturalWidth:1024}}}},saved=JSON.stringify(v);
    for(const reduced of [false,true]){const g=context();drawVehicle(g.ctx,v,art,{time:27,reduced});g.balanced();assert.equal(g.calls.filter(c=>c[0]==="drawImage").length,1)}
    assert.equal(JSON.stringify(v),saved);
    const p=projectTransport(v,0,0,3.45);assert.equal(Math.abs(p.x),0);assert.ok(Math.abs(p.y+3.45/Math.tan(55*Math.PI/180))<1e-10);
  }
});
