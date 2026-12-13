import test from "node:test";
import assert from "node:assert/strict";
import {drawHordeSignals} from "./world-signals.mjs";
import {beginWorld,encodeWorld} from "./world-engine.mjs";
import {hadleyHorde,HORDE} from "./world-horde.mjs";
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
function fixture(){
  const s=beginWorld(hadleyHorde),pad=hadleyHorde.extraction;
  s.zone=pad.zone;s.player.x=pad.x;s.player.y=pad.y;
  s.horde.elapsed=HORDE.duration+15;s.horde.hold=15;
  return {s,pad};
}
const screen=(call,x,y)=>({x:call.matrix.a*x+call.matrix.c*y+call.matrix.e,y:call.matrix.b*x+call.matrix.d*y+call.matrix.f});

test("the actual evacuation signal keeps its text at 11 screen pixels while its range stays projected",()=>{
  for(const projection of ["topdown","three-quarter"])for(const scale of [8,14,24])for(const side of [-1,1]){
    const {ctx,calls,stack}=surface(),{s,pad}=fixture(),sy=groundScale(projection);
    if(side<0)s.player.y=pad.y+HORDE.extractRadius*.7;
    const camera={x:pad.x-20,y:pad.y-20,w:40,h:40,scale,verticalScale:sy};
    ctx.scale(scale,scale*sy);ctx.translate(-camera.x,-camera.y);setContextProjection(ctx,projection);
    const before=encodeWorld(s);drawHordeSignals(ctx,s,pad,camera,true);
    assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const label=calls.find(c=>c.op==="fillText"&&String(c.args[0]).startsWith("ÉVAC"));
    assert.ok(label);assert.equal(label.font,"bold 11px monospace");
    close(label.matrix.a,1);close(label.matrix.d,1);
    const position=screen(label,label.args[1],label.args[2]);
    close(position.x,(pad.x-camera.x)*scale);
    close(position.y,(pad.y-camera.y)*scale*sy+side*(HORDE.extractRadius*scale*sy+20)+.5);
    const ring=calls.find(c=>c.op==="arc"&&c.args[2]===HORDE.extractRadius*scale);
    assert.ok(ring);close(ring.matrix.a,1);close(ring.matrix.d,sy);
    close(ring.args[2]*ring.matrix.a,HORDE.extractRadius*scale);
    close(ring.args[2]*ring.matrix.d,HORDE.extractRadius*scale*sy);
  }
});

test("the real Expedition renderer forwards its mission projection to the evacuation cartouche without changing the saved run",()=>{
  for(const projection of ["topdown","three-quarter"]){
    const {ctx,calls,stack}=surface(),{s}=fixture();s.viewProjection=projection;
    s.enemies=[];s.pack.enemies=[];s.horde.enemies=[];s.squad.members=[];s.civilians=[];
    const frame={complete:true,naturalWidth:16,naturalHeight:16,width:16,height:16};
    const art={tiles:{wetScree:{}},props:{},patterns:new Map(),vehicles:{},creatures:{},marine:{legs:{idle:frame},torso:{unarmed:frame,m41a:frame,service_pistol:frame,tracker_read:frame}}};
    const before=encodeWorld(s);drawScene(ctx,900,620,hadleyHorde,s,art,null);
    assert.equal(encodeWorld(s),before);assert.equal(stack.length,0);
    const label=calls.find(c=>c.op==="fillText"&&String(c.args[0]).startsWith("ÉVAC"));
    assert.ok(label,"the actual scene must render its evacuation signal");
    close(label.matrix.a,1);close(label.matrix.d,1);
  }
});

test("a partly visible evacuation label remains drawn at the three-quarter viewport edge",()=>{
  const {ctx,calls}=surface(),{s,pad}=fixture(),scale=14,sy=groundScale("three-quarter");
  const camera={x:pad.x-20,y:pad.y+HORDE.extractRadius+26/(scale*sy),w:40,h:40,scale,verticalScale:sy};
  ctx.scale(scale,scale*sy);ctx.translate(-camera.x,-camera.y);setContextProjection(ctx,"three-quarter");
  drawHordeSignals(ctx,s,pad,camera,true);
  const label=calls.find(c=>c.op==="fillText"&&String(c.args[0]).startsWith("ÉVAC"));
  assert.ok(label,"the border is offscreen but the label's last pixels are still inside the viewport");
  const position=screen(label,label.args[1],label.args[2]);close(position.y,-5.5);
  assert.ok(position.y+10>0);
});
