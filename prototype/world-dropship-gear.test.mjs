import test from 'node:test';
import assert from 'node:assert/strict';
import {DROPSHIP_GEAR,dropshipGearState,dropshipPresentationHeight,dropshipLegPose,drawDropshipGear,dropshipGearMetrics,clearDropshipGearMeshes} from './world-dropship-gear.mjs';
import {makeVehicle,toggleFlight} from './world-vehicles.mjs';

const ship=airborne=>({...makeVehicle({kind:'dropship',x:50,y:50,heading:0,zone:'yard'}),airborne});
test('gear clears the ground before retracting and extends before the final descent',()=>{
  const v=ship(false);assert.deepEqual(dropshipGearState(v,{time:0}),{deployment:1,lift:0,contact:1,phase:'landed'});
  v.airborne=true;dropshipGearState(v,{time:0});
  const rising=dropshipGearState(v,{time:.25});assert.ok(rising.lift>0);assert.equal(rising.deployment,1);assert.equal(rising.contact,0);
  const half=dropshipGearState(v,{time:.9});assert.ok(half.deployment>0&&half.deployment<1);assert.equal(half.lift,DROPSHIP_GEAR.lift);
  const flying=dropshipGearState(v,{time:1.6});assert.equal(flying.phase,'stowed');assert.equal(flying.deployment,0);
  v.airborne=false;dropshipGearState(v,{time:2});
  const approach=dropshipGearState(v,{time:2.8});assert.ok(approach.deployment>.8);assert.equal(approach.lift,DROPSHIP_GEAR.lift);
  const landed=dropshipGearState(v,{time:3.6});assert.equal(landed.deployment,1);assert.equal(landed.lift,0);assert.equal(landed.contact,1);
});

test('pause is exact, reversal is continuous, and restored vehicles use their authoritative state',()=>{
  const v=ship(false);dropshipGearState(v,{time:10});v.airborne=true;dropshipGearState(v,{time:10});
  const before=JSON.stringify(v),half=dropshipGearState(v,{time:10.7});
  for(let i=0;i<20;i++)assert.deepEqual(dropshipGearState(v,{time:10.7}),half);
  assert.equal(JSON.stringify(v),before);assert.equal(dropshipPresentationHeight(v),half.lift);
  v.airborne=false;const reversed=dropshipGearState(v,{time:10.7});
  assert.equal(reversed.lift,half.lift);assert.equal(reversed.deployment,half.deployment);
  const resumed=dropshipGearState(v,{time:11.2});assert.ok(resumed.deployment>half.deployment);
  for(const airborne of [false,true]){
    const restored=JSON.parse(JSON.stringify({...v,airborne})),saved=JSON.stringify(restored);
    const state=dropshipGearState(restored,{time:11.2});
    assert.equal(state.phase,airborne?'stowed':'landed');assert.equal(state.deployment,airborne?0:1);assert.equal(JSON.stringify(restored),saved);
  }
});

test('reduced effects, repeated no-clock renders and rewound game time remain stable',()=>{
  const v=ship(false);dropshipGearState(v,{time:0});v.airborne=true;dropshipGearState(v,{time:0});
  const reduced=dropshipGearState(v,{time:.4,reduced:true});assert.equal(reduced.deployment,0);assert.equal(reduced.lift,DROPSHIP_GEAR.lift);
  assert.deepEqual(dropshipGearState(v,{time:.4,reduced:true}),reduced);
  assert.deepEqual(dropshipGearState(v,{time:-1}),reduced);
  assert.deepEqual(dropshipGearState(v),reduced);
});

test('the articulated links keep their lengths and all deployed pads contact the ground',()=>{
  for(const x of DROPSHIP_GEAR.axles)for(const side of [-1,1])for(let i=0;i<=32;i++){
    const pose=dropshipLegPose(i/32,x,side),distance=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));
    assert.ok(Math.abs(distance(pose.hip,pose.knee)-Math.hypot(.18,.84))<1e-12);
    assert.ok(Math.abs(distance(pose.knee,pose.ankle)-Math.hypot(.16,.8))<1e-12);
    assert.ok([...pose.hip,...pose.knee,...pose.ankle,pose.roll].every(Number.isFinite));
    if(i===32)assert.ok(Math.abs(pose.ankle[2]-.1)<1e-12);
  }
});

test('sixteen caps and folding phases render finite geometry with a bounded mesh cache',()=>{
  let depth=0,faces=0;
  const g=new Proxy({globalAlpha:1},{get(o,k){return o[k]??((...args)=>{if(k==='save')depth++;if(k==='restore')depth--;if(k==='fill')faces++;assert.ok(args.filter(v=>typeof v==='number').every(Number.isFinite));assert.notEqual(k,'drawImage')})},set(o,k,v){o[k]=v;return true}});
  for(let cap=0;cap<16;cap++)for(let phase=0;phase<=32;phase+=4){
    const v=ship(false);v.heading=cap*Math.PI/8;const before=JSON.stringify(v);
    drawDropshipGear(g,v,{deployment:phase/32,lift:.6,contact:0});assert.equal(before,JSON.stringify(v));
  }
  assert.equal(depth,0);assert.ok(faces>500);const metrics=dropshipGearMetrics();assert.equal(metrics.meshes,metrics.meshLimit);assert.equal(metrics.imageCache,0);clearDropshipGearMeshes();
});

test('gear presentation does not bypass blocked landing, fuel or footprint rules',()=>{
  const v=ship(false),zone={id:'yard',exterior:true,w:100,h:100,walls:[]};
  dropshipGearState(v,{time:0});assert.ok(toggleFlight(v,zone,()=>false,[v]));
  const saved=JSON.stringify(v);dropshipGearState(v,{time:1.6});assert.equal(saved,JSON.stringify(v));
  assert.equal(toggleFlight(v,zone,()=>true,[v]),false);assert.equal(v.airborne,true);
  assert.ok(toggleFlight(v,zone,()=>false,[v]));v.maintenance.fuel=0;
  assert.equal(toggleFlight(v,zone,()=>false,[v]),false);assert.equal(v.airborne,false);
});
