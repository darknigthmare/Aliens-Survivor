import test from "node:test";
import assert from "node:assert/strict";
import {drawTransportFittings,TRANSPORT_DETAILS} from "./world-transport-art.mjs";
import {drawVehicle,makeVehicle,VEHICLE_TYPES} from "./world-vehicles.mjs";

function render(callback){
  const calls=[];let depth=0;
  const gradient={addColorStop(){}};
  const g=new Proxy({globalAlpha:1,createRadialGradient:()=>gradient},{
    get(target,key){return target[key]??((...args)=>{
      if(key==="save")depth++;if(key==="restore")depth--;
      assert.ok(depth>=0);
      assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite),key);
      calls.push([key,...args]);
    })}
  });
  callback(g);assert.equal(depth,0);return calls;
}
test("four roof lifting eyes and two separate exhaust mouths stay inside the source footprint",()=>{
  const apc=render(g=>drawTransportFittings(g,"apc"));
  assert.equal(apc.filter(([op])=>op==="arc").length,8);
  const {exhaustX,exhaustSide}=TRANSPORT_DETAILS,k=VEHICLE_TYPES.dropship;
  assert.ok(Math.abs(exhaustX)+.4<k.length/2&&exhaustSide+.5<k.width/2);
  const ship=render(g=>drawTransportFittings(g,"dropship"));
  assert.deepEqual(ship.filter(([op])=>op==="translate").map(c=>c.slice(1)),[[exhaustX,-exhaustSide],[exhaustX,exhaustSide]]);
});
test("fittings do not stretch source textures, alter saved state or rotate separately from the hull",()=>{
  for(const kind of ["apc","dropship"])for(let i=0;i<8;i++){
    const v=makeVehicle({kind,zone:"lv426",x:40,y:40,heading:i*Math.PI/4}),before=JSON.stringify(v);
    const image={complete:true,naturalWidth:kind==="apc"?768:1024};
    const calls=render(g=>drawVehicle(g,v,{[kind]:image}));
    const k=VEHICLE_TYPES[kind];
    assert.deepEqual(calls.filter(([op])=>op==="drawImage"),[["drawImage",image,-k.length/2,-k.width/2,k.length,k.width]]);
    assert.deepEqual(calls.filter(([op])=>op==="rotate"),[["rotate",v.heading]]);
    assert.equal(JSON.stringify(v),before);
  }
});
