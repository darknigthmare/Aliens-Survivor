import test from "node:test";
import assert from "node:assert/strict";
import {drawGenerator} from "./world-generator-art.mjs";
import {GENERATOR} from "./world-generator.mjs";
import {startCareer} from "./world-career.mjs";
import {launchCampaign} from "./world-progression.mjs";
import {encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {drawScene} from "./world-render.mjs";
import {groundScale,setContextProjection} from "./mission-projection.mjs";

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
function surface(width=900,height=620){
  const calls=[],stack=[],canvas={width,height};
  let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  function multiply(a,b,c,d,e,f){const m=matrix;matrix={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};}
  const record=(op,args)=>calls.push({op,args,matrix:{...matrix},font:ctx.font});
  const ctx=new Proxy({canvas,calls,
    getTransform:()=>({...matrix}),
    save(){stack.push({...matrix});},restore(){assert.ok(stack.length);matrix=stack.pop();},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    setTransform(a,b,c,d,e,f){matrix=typeof a==="object"?{...a}:{a,b,c,d,e,f};},
    createPattern:()=>({setTransform(){}}),
    createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    measureText:text=>({width:String(text).length*7}),isContextLost:()=>false,
  },{get(target,key){return target[key]??((...args)=>{for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);record(key,args);});}});
  canvas.getContext=()=>ctx;
  return {ctx,calls,stack};
}
function fixture(hp=GENERATOR.maxHp){
  const s=startCareer(hadley);assert.ok(launchCampaign(s,"normal","colonial"));
  s.zone=GENERATOR.zone;s.player.x=GENERATOR.x+2;s.player.y=GENERATOR.y;
  s.generator={version:1,hp};
  return s;
}
const labelOf=calls=>calls.find(c=>c.op==="fillText"&&String(c.args[0]).startsWith("GÉNÉRATEUR"));
const screen=(call,x,y)=>({x:call.matrix.a*x+call.matrix.c*y+call.matrix.e,y:call.matrix.b*x+call.matrix.d*y+call.matrix.f});

test("the base generator label and damaged-health gauge retain screen dimensions in both mission views",()=>{
  for(const projection of ["topdown","three-quarter"])for(const scale of [2.7,7,14,25])for(const hp of [600,300,0]){
    const {ctx,calls,stack}=surface(),s=fixture(hp),sy=groundScale(projection);
    const camera={x:GENERATOR.x-20,y:GENERATOR.y-20,w:40,h:40,scale,verticalScale:sy};
    ctx.scale(scale,scale*sy);ctx.translate(-camera.x,-camera.y);setContextProjection(ctx,projection);
    const before=encodeWorld(s);drawGenerator(ctx,s,camera,true);
    assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const label=labelOf(calls);assert.ok(label);assert.equal(label.font,"bold 11px monospace");
    close(label.matrix.a,1);close(label.matrix.d,1);
    const position=screen(label,label.args[1],label.args[2]);
    close(position.x,(GENERATOR.x-camera.x)*scale);
    close(position.y,(GENERATOR.y-camera.y-GENERATOR.radius*1.1-.35)*scale*sy-3);
    const ground=calls.find(c=>c.op==="arc"&&c.args[2]===.42);
    assert.ok(ground);close(ground.matrix.a,scale);close(ground.matrix.d,scale*sy);
    const gauges=calls.filter(c=>c.op==="fillRect"&&c.args[1]===4&&c.args[3]===3);
    assert.equal(gauges.length,hp===300?2:0);
    for(const gauge of gauges){close(gauge.matrix.a,1);close(gauge.matrix.d,1);}
    if(gauges.length)close(gauges[1].args[2]/gauges[0].args[2],.5);
  }
});

test("the real Expedition scene keeps the campaign generator label upright without changing the saved campaign",()=>{
  for(const projection of ["topdown","three-quarter"]){
    const {ctx,calls,stack}=surface(),s=fixture(300);s.viewProjection=projection;
    s.enemies=[];s.pack.enemies=[];s.horde.enemies=[];s.squad.members=[];s.civilians=[];
    const frame={complete:true,naturalWidth:16,naturalHeight:16,width:16,height:16};
    const art={tiles:{wetScree:{}},props:{},patterns:new Map(),vehicles:{},creatures:{},marine:{legs:{idle:frame},torso:{unarmed:frame,m41a:frame,service_pistol:frame,tracker_read:frame}}};
    const before=encodeWorld(s);drawScene(ctx,900,620,hadley,s,art,null);
    assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const label=labelOf(calls);assert.ok(label,"the actual campaign scene must draw the generator label");
    close(label.matrix.a,1);close(label.matrix.d,1);
  }
});

test("the generator's partly visible screen label is retained at the viewport edge while fully distant objects stay culled",()=>{
  const projection="three-quarter",sy=groundScale(projection),scale=2.7;
  for(const edge of ["right","below"]){
    const {ctx,calls,stack}=surface(),s=fixture(300);
    const camera={x:GENERATOR.x-40,y:GENERATOR.y-40,w:40,h:40,scale,verticalScale:sy};
    if(edge==="right")camera.x-=6;else camera.y-=6;
    ctx.scale(scale,scale*sy);ctx.translate(-camera.x,-camera.y);setContextProjection(ctx,projection);
    drawGenerator(ctx,s,camera,true);
    const label=labelOf(calls);assert.ok(label,"label can remain visible when the ground centre is beyond the old 4 m margin");
    const box=calls.find(c=>c.op==="fillRect"&&c.args[1]===-16&&c.args[3]===19);
    const topLeft=screen(box,box.args[0],box.args[1]);
    assert.ok(topLeft.x<camera.w*scale&&topLeft.y<camera.h*scale*sy);
    assert.equal(stack.length,0);
  }
  const {ctx,calls}=surface();drawGenerator(ctx,fixture(),{x:0,y:0,w:40,h:40,scale,verticalScale:sy},true);
  assert.equal(calls.length,0);
});
