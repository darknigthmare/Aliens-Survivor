import test from "node:test";
import assert from "node:assert/strict";
import {drawVehicle,makeVehicle,loadVehicleArt,VEHICLE_TYPES,CHEYENNE_VIEW_V155} from "./world-vehicles.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";

const image=(id,w,h)=>({id,complete:true,naturalWidth:w,naturalHeight:h});
const art={apc:image("apc",768,305),dropship:image("dorsal",1024,423),
  dropshipThreeQuarter:image("three-quarter",1536,1024),dropshipShadow:image("ground-shadow",1024,423)};
const vehicle=(options={})=>({...makeVehicle({kind:"dropship",zone:"yard",x:40,y:70,heading:0}),airborne:true,...options});
function paint(v,projection="three-quarter",textures=art){
  const calls=[];let depth=0;
  const ctx=new Proxy({}, {get(target,key){return target[key]??((...args)=>{
    if(key==="save")depth++;
    if(key==="restore")assert.ok(--depth>=0,"balanced canvas state");
    for(const value of args)if(typeof value==="number")assert.ok(Number.isFinite(value),key);
    calls.push([key,...args]);
  });}});
  setContextProjection(ctx,projection);
  const before=JSON.stringify(v);
  drawVehicle(ctx,v,textures);
  assert.equal(depth,0);
  assert.equal(JSON.stringify(v),before,"art must not change flight, collision or save state");
  return calls;
}
const hull=calls=>calls.filter(([op,frame])=>op==="drawImage"&&frame.id!=="ground-shadow").at(-1);

test("the authored east flight view preserves visible length and cancels only the camera squash",()=>{
  const calls=paint(vehicle()),draw=hull(calls),width=draw[4],height=draw[5];
  assert.equal(draw[1],art.dropshipThreeQuarter);
  assert.ok(Math.abs(width*(1490-55)/1536-VEHICLE_TYPES.dropship.length)<1e-10);
  assert.equal(height/width,1024/1536);
  assert.ok(calls.some(([op,x,y])=>op==="scale"&&x===1&&y===1/groundScale("three-quarter")));
  assert.equal(draw[2],-CHEYENNE_VIEW_V155.anchor[0]*width);
  assert.equal(draw[3],-CHEYENNE_VIEW_V155.anchor[1]*height);
});

test("only the documented east window selects the authored flight pose, without mirroring",()=>{
  const limit=CHEYENNE_VIEW_V155.headingWindow;
  for(const heading of [0,limit,-limit,Math.PI*2]){
    const calls=paint(vehicle({heading}));
    assert.equal(hull(calls)[1],art.dropshipThreeQuarter);
    assert.ok(!calls.some(([op,x,y])=>op==="scale"&&(x<0||y<0)));
  }
  for(const heading of [limit+.00001,-limit-.00001,Math.PI/2,Math.PI,-Math.PI/2]){
    assert.equal(hull(paint(vehicle({heading})))[1],art.dropship);
  }
});

test("landing, dorsal camera, incomplete images and other vehicle kinds keep the historical artwork",()=>{
  assert.equal(hull(paint(vehicle({airborne:false})))[1],art.dropship);
  assert.equal(hull(paint(vehicle(),"topdown"))[1],art.dropship);
  for(const incomplete of [undefined,{complete:false,naturalWidth:1536,naturalHeight:1024},
    {complete:true,naturalWidth:1536,naturalHeight:0}]){
    assert.equal(hull(paint(vehicle(),"three-quarter",{...art,dropshipThreeQuarter:incomplete}))[1],art.dropship);
  }
  const apc=vehicle({kind:"apc",airborne:false}),draw=hull(paint(apc));
  assert.deepEqual(draw.slice(1),[art.apc,-4.6,-1.825,9.2,3.65]);
});

test("ground shadow and engine lights stay below the upright hull while flashes follow the physical heading",()=>{
  const heading=CHEYENNE_VIEW_V155.headingWindow,v=vehicle({heading,flash:.05}),calls=paint(v);
  const shadowIndex=calls.findIndex(([op,frame])=>op==="drawImage"&&frame===art.dropshipShadow);
  const uprightIndex=calls.findIndex(([op])=>op==="scale");
  const hullIndex=calls.findIndex(([op,frame])=>op==="drawImage"&&frame===art.dropshipThreeQuarter);
  assert.ok(shadowIndex>=0&&shadowIndex<uprightIndex&&uprightIndex<hullIndex);
  assert.deepEqual(calls[shadowIndex].slice(2),[-12.6,-5.2,25.2,10.4]);
  assert.equal(calls.filter(([op])=>op==="ellipse").length,2,"unchanged hover-light origins");
  const afterHull=calls.slice(hullIndex+1);
  assert.ok(afterHull.some(([op,angle])=>op==="rotate"&&angle===heading));
  assert.ok(afterHull.some(([op,x,y])=>op==="lineTo"&&x===14.4&&y===0));
});

test("the vehicle loader registers the new image alongside both historical textures",()=>{
  const previous=globalThis.Image;
  globalThis.Image=class {addEventListener(){};};
  try{
    const loaded=loadVehicleArt();
    assert.ok(loaded.apc.src.pathname.endsWith("/assets/vehicles/expedition/m577.png"));
    assert.ok(loaded.dropship.src.pathname.endsWith("/assets/vehicles/expedition/ud4l.png"));
    assert.ok(loaded.dropshipThreeQuarter.src.pathname.endsWith("/"+CHEYENNE_VIEW_V155.path));
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;}
});
