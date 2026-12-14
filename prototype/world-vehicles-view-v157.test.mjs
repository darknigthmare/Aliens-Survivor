import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {drawVehicle,makeVehicle,loadVehicleArt,VEHICLE_TYPES,vehicleObliqueLayout,
  APC_VIEW_V156,CHEYENNE_VIEW_V155,CHEYENNE_LANDED_VIEW_V156,APC_WEST_VIEW_V157,CHEYENNE_WEST_VIEW_V157,CHEYENNE_LANDED_WEST_VIEW_V157} from "./world-vehicles.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";

const image=(id,w,h)=>({id,complete:true,naturalWidth:w,naturalHeight:h});
const png=(id,view)=>{const bytes=readFileSync(new URL("../"+view.path,import.meta.url));return image(id,bytes.readUInt32BE(16),bytes.readUInt32BE(20));};
const art={apc:image("apc-dorsal",768,305),dropship:image("ship-dorsal",1024,423),
  apcThreeQuarter:png("apc-east",APC_VIEW_V156),dropshipThreeQuarter:png("ship-east-flight",CHEYENNE_VIEW_V155),
  dropshipLandedThreeQuarter:png("ship-east-landed",CHEYENNE_LANDED_VIEW_V156),
  apcThreeQuarterWest:png("apc-west",APC_WEST_VIEW_V157),dropshipThreeQuarterWest:png("ship-west-flight",CHEYENNE_WEST_VIEW_V157),
  dropshipLandedThreeQuarterWest:png("ship-west-landed",CHEYENNE_LANDED_WEST_VIEW_V157)};
const cases=[{kind:"apc",airborne:false,key:"apcThreeQuarterWest",east:"apcThreeQuarter",view:APC_WEST_VIEW_V157},
  {kind:"dropship",airborne:true,key:"dropshipThreeQuarterWest",east:"dropshipThreeQuarter",view:CHEYENNE_WEST_VIEW_V157},
  {kind:"dropship",airborne:false,key:"dropshipLandedThreeQuarterWest",east:"dropshipLandedThreeQuarter",view:CHEYENNE_LANDED_WEST_VIEW_V157}];
const vehicle=(spec={},heading=Math.PI)=>({...makeVehicle({kind:spec.kind??"apc",zone:"yard",x:40,y:70,heading}),airborne:!!spec.airborne});
function paint(v,projection="three-quarter",textures=art){
  const calls=[];let depth=0;
  const ctx=new Proxy({}, {get(target,key){return target[key]??((...args)=>{
    if(key==="save")depth++;
    if(key==="restore")assert.ok(--depth>=0);
    for(const value of args)if(typeof value==="number")assert.ok(Number.isFinite(value),key);
    calls.push([key,...args]);
  });}});
  setContextProjection(ctx,projection);
  const before=JSON.stringify(v);drawVehicle(ctx,v,textures);
  assert.equal(depth,0);assert.equal(JSON.stringify(v),before);
  return calls;
}
const hull=calls=>calls.find(([op,frame])=>op==="drawImage"&&frame.id!=="shadow");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);

test("the actual west PNG is selected only around its authored heading, preserving length, pivot and aspect",()=>{
  for(const spec of cases){
    const {view,key,kind}=spec,limit=view.headingWindow;
    for(const heading of [Math.PI,-Math.PI,3*Math.PI,Math.PI-limit,Math.PI+limit]){
      const v=vehicle(spec,heading),calls=paint(v),draw=hull(calls);
      assert.equal(draw[1],art[key]);
      close(draw[4]*view.opaqueWidthFraction,VEHICLE_TYPES[kind].length);
      close(draw[5]/draw[4],art[key].naturalHeight/art[key].naturalWidth);
      close(draw[2],-view.anchor[0]*draw[4]);close(draw[3],-view.anchor[1]*draw[5]);
      assert.ok(!calls.some(([op,x,y])=>op==="scale"&&(x<0||y<0)),"opposite flanks must never be mirrored");
      const layout=vehicleObliqueLayout(v,art,"three-quarter");assert.equal(layout.view,view);
      assert.ok(Math.abs(layout.angle)<Math.PI/12,"only the residual heading may rotate the west image");
      close(layout.angle,Math.atan2(Math.sin(heading-Math.PI)*groundScale("three-quarter"),Math.cos(heading-Math.PI)));
    }
    for(const heading of [Math.PI-limit-.00001,Math.PI+limit+.00001,Math.PI/2,-Math.PI/2])
      assert.equal(hull(paint(vehicle(spec,heading)))[1],art[kind]);
    assert.equal(hull(paint(vehicle(spec,0)))[1],art[spec.east]);
    assert.equal(hull(paint(vehicle(spec),"topdown"))[1],art[kind]);
  }
});

test("missing west views fall back independently without borrowing the east flank or another flight state",()=>{
  for(const spec of cases)for(const incomplete of [undefined,{complete:false,naturalWidth:128,naturalHeight:64},
    {complete:true,naturalWidth:0,naturalHeight:64},{complete:true,naturalWidth:128,naturalHeight:0}]){
    const textures={...art,[spec.key]:incomplete};
    assert.equal(hull(paint(vehicle(spec),"three-quarter",textures))[1],art[spec.kind]);
    assert.equal(hull(paint(vehicle(spec,0),"three-quarter",textures))[1],art[spec.east]);
    assert.equal(vehicleObliqueLayout(vehicle(spec),textures,"three-quarter"),null);
    for(const other of cases.filter(c=>c!==spec))
      assert.equal(hull(paint(vehicle(other),"three-quarter",textures))[1],art[other.key]);
  }
  assert.equal(hull(paint(vehicle({kind:"apc",airborne:true})))[1],art.apc);
});

test("west-bound muzzle flash and shadows use the physical heading after the independently oriented hull",()=>{
  for(const spec of cases){
    const heading=Math.PI+.07,v={...vehicle(spec,heading),flash:.05},calls=paint(v);
    const index=calls.findIndex(([op,frame])=>op==="drawImage"&&frame===art[spec.key]);
    assert.ok(calls.slice(index+1).some(([op,angle])=>op==="rotate"&&angle===heading));
    const k=VEHICLE_TYPES[spec.kind],side=spec.kind==="apc"?k.width*.14:0;
    assert.ok(calls.slice(index+1).some(([op,x,y])=>op==="lineTo"&&x===k.length/2+1.8&&y===side));
  }
});

test("the browser loader uses separate literal URLs for every west view",()=>{
  const previous=globalThis.Image;globalThis.Image=class {addEventListener(){};};
  try{
    const loaded=loadVehicleArt();
    for(const {key,view} of cases)assert.ok(loaded[key].src.pathname.endsWith("/"+view.path));
    assert.notEqual(loaded.apcThreeQuarterWest,loaded.apcThreeQuarter);
    assert.notEqual(loaded.dropshipThreeQuarterWest,loaded.dropshipLandedThreeQuarter);
    assert.notEqual(loaded.dropshipThreeQuarterWest,loaded.dropshipLandedThreeQuarterWest);
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;}
});
