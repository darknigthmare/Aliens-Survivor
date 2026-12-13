import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {drawScene,cameraFor} from "./world-render.mjs";
import {groundScale} from "./mission-projection.mjs";

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function surface(width,height){
  const canvas={width,height},calls=[],stack=[];
  let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  function multiply(a,b,c,d,e,f){
    const m=matrix;
    matrix={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};
  }
  const ctx=new Proxy({canvas,calls,
    getTransform:()=>({...matrix}),
    save(){stack.push({...matrix});},restore(){assert.ok(stack.length);matrix=stack.pop();},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    setTransform(a,b,c,d,e,f){matrix={a,b,c,d,e,f};calls.push(["setTransform",a,b,c,d,e,f]);},
    createPattern(){return {setTransform(){}};},
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    measureText:text=>({width:String(text).length*7}),isContextLost:()=>false,
  },{get(target,key){return target[key]??((...args)=>{for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);calls.push([key,...args]);});}});
  canvas.getContext=()=>ctx;
  return {canvas,ctx,calls,stack};
}
function fixture(t){
  const saved=Object.fromEntries(["OffscreenCanvas","DOMMatrix"].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
  const caches=[];
  globalThis.OffscreenCanvas=class{constructor(w,h){const s=surface(w,h);caches.push(s);return s.canvas;}};
  globalThis.DOMMatrix=class{scale(){return this;}};
  t.after(()=>{for(const [key,descriptor]of Object.entries(saved)){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}});
  const frame={complete:true,naturalWidth:16,naturalHeight:16,width:16,height:16};
  const tiles=Object.fromEntries(["wetScree","wetConcrete","colonyDeck"].map(name=>[name,{...frame,src:"fixture:"+name}]));
  const art={tiles,props:{},patterns:new Map(),vehicles:{},creatures:{},marine:{legs:{idle:frame},torso:{unarmed:frame,m41a:frame,service_pistol:frame,tracker_read:frame}}};
  const state=beginWorld(hadley);state.enemies=[];state.pack.enemies=[];state.squad.members=[];state.civilians=[];
  const view=surface(900,620),groundCaches=()=>caches.filter(c=>c.canvas.width===1108&&c.canvas.height===828);
  function draw(){const before=encodeWorld(state);drawScene(view.ctx,900,620,hadley,state,art,null);assert.equal(encodeWorld(state),before,"drawing does not mutate the saved game");assert.equal(view.stack.length,0);}
  return {state,view,art,groundCaches,draw};
}

test("the actual Hadley ground cache paints its landing pad in both camera projections",t=>{
  const {state,view,groundCaches,draw}=fixture(t),zone=getZone(hadley,state.zone);
  const pad=zone.props.filter(p=>p.kind==="pad"||p.kind==="landingPad").sort((a,b)=>Math.hypot(a.x-state.player.x,a.y-state.player.y)-Math.hypot(b.x-state.player.x,b.y-state.player.y))[0];
  assert.ok(pad,"fixture must use the real nearby landing pad");
  for(const projection of ["topdown","three-quarter"]){
    state.viewProjection=projection;draw();
    const ground=groundCaches().at(-1),camera=cameraFor(zone,state,900,620);
    assert.ok(ground,"ground cache is active; a direct-render fallback cannot satisfy this regression");
    assert.ok(view.calls.some(([op,image])=>op==="drawImage"&&image===ground.canvas),"the cache is actually composed into the scene");
    assert.ok(ground.calls.some(([op,x,y,w,h])=>op==="fillRect"&&x===pad.x-pad.w/2&&y===pad.y-pad.h/2&&w===pad.w&&h===pad.h),"the pad footprint remains in the cached ground region");
    const transform=ground.calls.find(([op])=>op==="setTransform");
    close(transform[1],camera.scale);close(transform[4],camera.scale*groundScale(projection));
    const fill=ground.calls.find(([op])=>op==="fillRect");
    close(fill[3]*transform[1],ground.canvas.width);close(fill[4]*transform[4],ground.canvas.height);
  }
});

test("changing the mission camera rebuilds the ground cache while the same camera reuses it",t=>{
  const {state,groundCaches,draw}=fixture(t);
  state.viewProjection="topdown";draw();const top=groundCaches().at(-1);
  draw();assert.equal(groundCaches().at(-1),top);assert.equal(groundCaches().length,1);
  state.viewProjection="three-quarter";draw();const oblique=groundCaches().at(-1);
  assert.notEqual(oblique,top);assert.equal(groundCaches().length,2);
  draw();assert.equal(groundCaches().at(-1),oblique);assert.equal(groundCaches().length,2);
  state.viewProjection="topdown";draw();assert.notEqual(groundCaches().at(-1),oblique);assert.equal(groundCaches().length,3);
});
