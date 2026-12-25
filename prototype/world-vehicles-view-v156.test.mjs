import test from "node:test";
import assert from "node:assert/strict";
import {drawVehicle,makeVehicle,loadVehicleArt,VEHICLE_TYPES,APC_VIEW_V156,CHEYENNE_VIEW_V155,CHEYENNE_LANDED_VIEW_V156} from "./world-vehicles.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";

const image=(id,w,h)=>({id,complete:true,naturalWidth:w,naturalHeight:h});
const art={apc:image("apc-dorsal",768,305),apcThreeQuarter:image("apc-east",1774,887),
  dropship:image("ship-dorsal",1024,423),dropshipThreeQuarter:image("ship-flight-east",1536,1024),
  dropshipLandedThreeQuarter:image("ship-landed-east",1984,793),
  dropshipShadow:image("ground-shadow",1024,423)};
const vehicle=(options={})=>({...makeVehicle({kind:"apc",zone:"yard",x:40,y:70,heading:0}),...options});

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
  assert.equal(JSON.stringify(v),before,"rendering preserves motion, collision, maintenance and saved state");
  return calls;
}
const hull=calls=>calls.filter(([op,frame])=>op==="drawImage"&&frame.id!=="ground-shadow").at(-1);

test("the APC east pose keeps the gameplay length, original aspect and ground-footprint pivot",()=>{
  const calls=paint(vehicle()),draw=hull(calls),width=draw[4],height=draw[5];
  assert.equal(draw[1],art.apcThreeQuarter);
  assert.ok(Math.abs(width*(1731-43)/1774-VEHICLE_TYPES.apc.length)<1e-10);
  assert.equal(height/width,887/1774);
  assert.equal(draw[2],-APC_VIEW_V156.anchor[0]*width);
  assert.equal(draw[3],-APC_VIEW_V156.anchor[1]*height);
  assert.ok(calls.some(([op,x,y])=>op==="scale"&&x===1&&y===1/groundScale("three-quarter")));
  assert.ok(!calls.some(([op])=>op==="ellipse"),"grounded APC has no flight lights or displaced flight shadow");
});

test("the APC authored view is restricted to the east window and never mirrored for another flank",()=>{
  const limit=APC_VIEW_V156.headingWindow;
  for(const heading of [0,limit,-limit,2*Math.PI,-2*Math.PI]){
    const calls=paint(vehicle({heading}));
    assert.equal(hull(calls)[1],art.apcThreeQuarter);
    assert.ok(!calls.some(([op,x,y])=>op==="scale"&&(x<0||y<0)));
  }
  for(const heading of [limit+.00001,-limit-.00001,Math.PI/2,Math.PI,-Math.PI/2]){
    assert.equal(hull(paint(vehicle({heading})))[1],art.apc);
  }
});

test("top-down, unavailable APC views and an invalid flying APC retain the historical renderer",()=>{
  assert.deepEqual(hull(paint(vehicle(),"topdown")).slice(1),[art.apc,-4.6,-1.825,9.2,3.65]);
  for(const incomplete of [undefined,{complete:false,naturalWidth:1774,naturalHeight:887},
    {complete:true,naturalWidth:0,naturalHeight:887},{complete:true,naturalWidth:1774,naturalHeight:0}]){
    assert.deepEqual(hull(paint(vehicle(),"three-quarter",{...art,apcThreeQuarter:incomplete})).slice(1),
      [art.apc,-4.6,-1.825,9.2,3.65]);
  }
  assert.equal(hull(paint(vehicle({airborne:true})))[1],art.apc);
  const calls=paint(vehicle(),"three-quarter",{});
  assert.ok(calls.some(([op,x,y,w,h])=>op==="fillRect"&&x===-4.6&&y===-1.825&&w===9.2&&h===3.65),
    "initial loading still provides the original procedural footprint");
});

test("the physical APC muzzle and V155 flight state remain independent of the new chassis image",()=>{
  const heading=APC_VIEW_V156.headingWindow,calls=paint(vehicle({heading,flash:.05,speed:5}));
  const index=calls.findIndex(([op,frame])=>op==="drawImage"&&frame===art.apcThreeQuarter);
  assert.ok(calls.slice(index+1).some(([op,angle])=>op==="rotate"&&angle===heading));
  assert.ok(calls.slice(index+1).some(([op,x,y])=>op==="lineTo"&&Math.abs(x-6.4)<1e-12&&Math.abs(y-.511)<1e-12));
  assert.equal(hull(paint(vehicle({kind:"dropship",airborne:true})))[1],art.dropshipThreeQuarter);
  assert.equal(hull(paint(vehicle({kind:"dropship",airborne:false})))[1],art.dropshipLandedThreeQuarter);
  assert.equal(CHEYENNE_VIEW_V155.path,"assets/vehicles/individual_v155/ud4l__three_quarter_east.png");
});

test("the landed Cheyenne is selected explicitly by state, with a ground pivot and unchanged flight artwork",()=>{
  const landed=vehicle({kind:"dropship",airborne:false}),calls=paint(landed),draw=hull(calls);
  assert.equal(draw[1],art.dropshipLandedThreeQuarter);
  assert.ok(Math.abs(draw[4]*(1947-36)/1984-25.2)<1e-10);
  assert.equal(draw[5]/draw[4],793/1984);
  assert.equal(draw[2],-CHEYENNE_LANDED_VIEW_V156.anchor[0]*draw[4]);
  assert.equal(draw[3],-CHEYENNE_LANDED_VIEW_V156.anchor[1]*draw[5]);
  assert.ok(!calls.some(([op])=>op==="ellipse"),"parked craft has no hover lights or displaced flight shadow");
  assert.equal(hull(paint({...landed,airborne:true}))[1],art.dropshipThreeQuarter);
  assert.equal(hull(paint(landed))[1],art.dropshipLandedThreeQuarter,"landing restores its independent pose");
});

test("landed and flying Cheyenne views fall back independently while loading or outside the east view",()=>{
  const landed=vehicle({kind:"dropship"}),limit=CHEYENNE_LANDED_VIEW_V156.headingWindow;
  for(const heading of [0,limit,-limit,2*Math.PI]){
    assert.equal(hull(paint({...landed,heading}))[1],art.dropshipLandedThreeQuarter);
  }
  for(const heading of [limit+.00001,-limit-.00001,Math.PI/2,Math.PI]){
    assert.equal(hull(paint({...landed,heading}))[1],art.dropship);
  }
  assert.equal(hull(paint(landed,"topdown"))[1],art.dropship);
  for(const incomplete of [undefined,{complete:false,naturalWidth:1984,naturalHeight:793},
    {complete:true,naturalWidth:0,naturalHeight:793},{complete:true,naturalWidth:1984,naturalHeight:0}]){
    const loading={...art,dropshipLandedThreeQuarter:incomplete};
    assert.equal(hull(paint(landed,"three-quarter",loading))[1],art.dropship);
    assert.equal(hull(paint({...landed,airborne:true},"three-quarter",loading))[1],art.dropshipThreeQuarter);
  }
  const flightLoading={...art,dropshipThreeQuarter:undefined};
  assert.equal(hull(paint(landed,"three-quarter",flightLoading))[1],art.dropshipLandedThreeQuarter);
  assert.equal(hull(paint({...landed,airborne:true},"three-quarter",flightLoading))[1],art.dropship);
});

test("the asset loader keeps the two historical textures and all three authored views available",()=>{
  const previous=globalThis.Image;
  globalThis.Image=class {addEventListener(){};};
  try{
    const loaded=loadVehicleArt();
    assert.ok(loaded.apc.src.pathname.endsWith("/assets/vehicles/expedition/m577.png"));
    assert.ok(loaded.dropship.src.pathname.endsWith("/assets/vehicles/expedition/ud4l.png"));
    assert.ok(loaded.apcThreeQuarter.src.pathname.endsWith("/"+APC_VIEW_V156.path));
    assert.ok(loaded.dropshipThreeQuarter.src.pathname.endsWith("/"+CHEYENNE_VIEW_V155.path));
    assert.ok(loaded.dropshipLandedThreeQuarter.src.pathname.endsWith("/"+CHEYENNE_LANDED_VIEW_V156.path));
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;}
});
