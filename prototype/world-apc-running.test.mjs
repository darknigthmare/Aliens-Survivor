import test from "node:test";
import assert from "node:assert/strict";
import {apcRunningState,apcPresentationHeight,drawApcRunning,apcWheelCacheInfo,clearApcWheelCache,APC_WHEEL_RADIUS} from "./world-apc-running.mjs";

test("tires follow signed ground travel, stop under braking and never advance in a paused render",()=>{
  const v={x:40,y:50,heading:0,speed:0},initial=JSON.stringify(v);
  let state=apcRunningState(v,{time:0});assert.equal(state.phase,0);assert.equal(JSON.stringify(v),initial);
  for(let i=1;i<=30;i++){
    v.x=40+i*.1;v.speed=6;
    state=apcRunningState(v,{time:i/60});
  }
  assert.ok(Math.abs(state.phase-3/APC_WHEEL_RADIUS)<1e-10);
  const copy=structuredClone(state),vehicle=JSON.stringify(v);
  assert.deepEqual(apcRunningState(v,{time:.5}),copy);assert.equal(JSON.stringify(v),vehicle);
  v.x-=.1;v.speed=-6;state=apcRunningState(v,{time:31/60});
  assert.ok(Math.abs(state.phase-2.9/APC_WHEEL_RADIUS)<1e-10);
  const phase=state.phase;v.speed=0;
  for(let i=32;i<=200;i++)state=apcRunningState(v,{time:i/60});
  assert.equal(state.phase,phase);assert.ok(Math.abs(state.heave)<1e-6);
  assert.equal(apcPresentationHeight(v),state.heave);
});

test("spring displacement is bounded and reduced effects keep all four contacts static",()=>{
  const v={x:20,y:14,heading:Math.PI/8,speed:12};let moving=0;
  for(let i=0;i<80;i++){
    v.x+=.2*Math.cos(v.heading);v.y+=.2*Math.sin(v.heading);
    const before=JSON.stringify(v),state=apcRunningState(v,{time:i/60});
    assert.equal(JSON.stringify(v),before);assert.ok(Math.abs(state.heave)<=.055);
    assert.ok(state.road.every(h=>Math.abs(h)<=.02600001));moving=Math.max(moving,Math.abs(state.heave));
  }
  assert.ok(moving>1e-4);
  const reduced=apcRunningState(v,{time:2,reduced:true});
  assert.equal(reduced.phase,0);assert.equal(reduced.heave,0);assert.deepEqual(reduced.road,[0,0,0,0]);
});

test("3D running gear draws at sixteen headings without rotating a source image or altering the vehicle",()=>{
  for(let i=0;i<16;i++){
    const v={x:0,y:0,heading:i*Math.PI/8,speed:0},saved=JSON.stringify(v);let depth=0,faces=0;
    const g=new Proxy({}, {get(o,k){return o[k]??((...args)=>{
      if(k==='save')depth++;if(k==='restore')depth--;
      if(k==='fill')faces++;
      assert.ok(args.filter(x=>typeof x==='number').every(Number.isFinite));
      assert.notEqual(k,'rotate');
    })},set(o,k,value){o[k]=value;return true}});
    drawApcRunning(g,v,{phase:.7,heave:.02,road:[.01,0,-.01,0]});
    assert.ok(faces>100);assert.equal(depth,0);assert.equal(JSON.stringify(v),saved);
  }
});

test("projected tire images have a fixed cache ceiling",()=>{
  const previous=globalThis.OffscreenCanvas;
  const g=new Proxy({}, {get(o,k){return o[k]??(()=>{})},set(o,k,v){o[k]=v;return true}});
  globalThis.OffscreenCanvas=class {constructor(w,h){this.width=w;this.height=h}getContext(){return g}};
  try{
    for(let i=0;i<80;i++)drawApcRunning(g,{x:0,y:0,heading:(i%16)*Math.PI/8,speed:0},{phase:i*.31,heave:0,road:[0,0,0,0]});
    const stats=apcWheelCacheInfo();assert.equal(stats.entries,stats.limit);assert.ok(stats.estimatedBytes<=4*1024*1024);
  }finally{clearApcWheelCache();if(previous===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=previous}
});
