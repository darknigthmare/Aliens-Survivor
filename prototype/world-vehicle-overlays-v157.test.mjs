import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,interact,boardOrLeave,stepWorld,encodeWorld,decodeWorld,flight} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {mobilize} from "./world-specialists.mjs";
import {SACHA,stretcherAction} from "./world-stretcher.mjs";
import {drawScene} from "./world-render.mjs";
import {APC_VIEW_V156,CHEYENNE_VIEW_V155,CHEYENNE_LANDED_VIEW_V156,APC_WEST_VIEW_V157,CHEYENNE_WEST_VIEW_V157,CHEYENNE_LANDED_WEST_VIEW_V157} from "./world-vehicles.mjs";

// Rendering fixture: only the initial pickup positions are placed. Stabilising,
// loading the stretcher and taking the driver's seat use the real game actions.
function transport(kind){
  const s=beginWorld(hadley);
  for(let i=0;i<3;i++)interact(hadley,s);
  mobilize(hadley,s);
  const v=s.vehicles.find(a=>a.kind===kind);
  Object.assign(v,{x:SACHA.x+(kind==="apc"?6.2:14.2),y:SACHA.y,heading:Math.PI});
  Object.assign(s.player,{x:SACHA.x,y:SACHA.y});
  s.squad.members.forEach((m,k)=>Object.assign(m,{x:SACHA.x,y:SACHA.y+k*.1}));
  stretcherAction(hadley,s,"start","sacha");
  for(let i=0;i<420&&s.stretcher.phase!=="carry";i++)stepWorld(hadley,s,{},1/60);
  assert.equal(s.stretcher.phase,"carry");
  boardOrLeave(hadley,s);
  assert.equal(s.medevac.carrier,kind);
  assert.equal(s.vehicles[s.seat],v);
  assert.ok(decodeWorld(encodeWorld(s),hadley));
  return s;
}

const image=(id,w=16,h=16)=>({id,complete:true,naturalWidth:w,naturalHeight:h,width:w,height:h});
function render(s){
  const calls=[],stack=[],marine=image("marine");
  const art={tiles:{wetScree:{}},props:{},patterns:new Map(),creatures:{},vehicles:{
    apc:image("apc"),dropship:image("dropship"),apcThreeQuarter:image("apc-east",1774,887),
    dropshipThreeQuarter:image("ship-flight-east",1536,1024),dropshipLandedThreeQuarter:image("ship-landed-east",1984,793),
    apcThreeQuarterWest:image("apc-west",1774,887),dropshipThreeQuarterWest:image("ship-flight-west",1983,793),
    dropshipLandedThreeQuarterWest:image("ship-landed-west",1984,793)
  },marine:{legs:{idle:marine},torso:{unarmed:marine,m41a:marine,service_pistol:marine,tracker_read:marine}}};
  let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
  function multiply(a,b,c,d,e,f){const m=matrix;matrix={a:m.a*a+m.c*b,b:m.b*a+m.d*b,c:m.a*c+m.c*d,d:m.b*c+m.d*d,e:m.a*e+m.c*f+m.e,f:m.b*e+m.d*f+m.f};}
  const ctx=new Proxy({canvas:{width:900,height:620},globalAlpha:1,
    getTransform:()=>({...matrix}),
    save(){stack.push({matrix:{...matrix},fillStyle:this.fillStyle,globalAlpha:this.globalAlpha});},
    restore(){assert.ok(stack.length);const previous=stack.pop();matrix=previous.matrix;this.fillStyle=previous.fillStyle;this.globalAlpha=previous.globalAlpha;},
    translate(x,y){multiply(1,0,0,1,x,y);},scale(x,y){multiply(x,0,0,y,0,0);},
    rotate(a){multiply(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0);},
    setTransform(a,b,c,d,e,f){matrix=typeof a==="object"?{...a}:{a,b,c,d,e,f};},
    createPattern:()=>({setTransform(){}}),createLinearGradient:()=>({addColorStop(){}}),
    createRadialGradient:()=>({addColorStop(){}}),measureText:t=>({width:String(t).length*7}),
  },{get(target,key){return target[key]??((...args)=>{
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
    calls.push({op:key,args,fillStyle:target.fillStyle,matrix:{...matrix}});
  });}});
  const before=encodeWorld(s);
  drawScene(ctx,900,620,hadley,s,art,null);
  assert.equal(encodeWorld(s),before,"drawing cannot change the loaded patient, care or saved transport");
  assert.equal(stack.length,0);
  return calls;
}
const capsule=call=>call.op==="fillRect"&&call.fillStyle==="#c0caba"&&call.args.join(",")==="-1.1,-0.8,2.2,1.6";
const hull=call=>call.op==="drawImage"&&["apc","dropship","apc-east","apc-west","ship-flight-east","ship-flight-west","ship-landed-east","ship-landed-west"].includes(call.args[0].id);

test("the actual Expedition paints its medical capsule once, above the carrying hull, in both mission views",()=>{
  for(const kind of ["apc","dropship"])for(const viewProjection of ["topdown","three-quarter"]){
    const s=transport(kind),v=s.vehicles[s.seat];s.viewProjection=viewProjection;
    // Both authored flanks and the historical loading fallback must keep the
    // existing medical attachment above the carrying hull.
    for(const heading of [0,Math.PI]){
      v.heading=heading;s.stretcher.heading=heading;
      const calls=render(s),body=calls.findIndex(c=>hull(c)&&
        (kind==="apc"?c.args[0].id.startsWith("apc"):!c.args[0].id.startsWith("apc"))),cap=calls.findIndex(capsule);
      assert.ok(body>=0,"the carrying vehicle must actually be painted");
      assert.equal(calls.filter(capsule).length,1,"one patient, one capsule");
      assert.ok(cap>body,`${kind} ${viewProjection} heading ${heading}: medical capsule was hidden underneath its hull`);
    }
  }
});

test("the medical capsule shares its vehicle's depth, rather than floating over foreground vehicles",()=>{
  const s=transport("apc"),v=s.vehicles[s.seat];s.viewProjection="three-quarter";
  const front=s.vehicles.find(a=>a.kind==="dropship");
  Object.assign(front,{x:v.x,y:v.y+14,heading:Math.PI});
  const calls=render(s),apc=calls.findIndex(c=>hull(c)&&c.args[0].id==="apc-west"),cap=calls.findIndex(capsule),
    foreground=calls.findIndex(c=>hull(c)&&c.args[0].id==="ship-landed-west");
  assert.ok(apc>=0&&foreground>=0,"both transport layers must be visible in the scene fixture");
  assert.ok(apc<cap&&cap<foreground,"the capsule belongs between its carrying hull and the foreground craft");
});

test("the medical cross and gauge share the selected image's roof point and keep their aspect in three quarters",()=>{
  const views={"apc-east":APC_VIEW_V156,"apc-west":APC_WEST_VIEW_V157,
    "ship-flight-east":CHEYENNE_VIEW_V155,"ship-flight-west":CHEYENNE_WEST_VIEW_V157,
    "ship-landed-east":CHEYENNE_LANDED_VIEW_V156,"ship-landed-west":CHEYENNE_LANDED_WEST_VIEW_V157};
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
  for(const kind of ["apc","dropship"])for(const airborne of kind==="dropship"?[false,true]:[false]){
    const s=transport(kind),v=s.vehicles[s.seat];s.viewProjection="three-quarter";
    if(airborne)assert.equal(flight(hadley,s),"En vol.");
    s.stretcher.stability=50;
    for(const heading of [0,.07,Math.PI,Math.PI+.07]){
      v.heading=heading;s.stretcher.heading=heading;
      const calls=render(s),body=calls.find(c=>hull(c)&&
        (kind==="apc"?c.args[0].id.startsWith("apc"):!c.args[0].id.startsWith("apc"))),cap=calls.find(capsule);
      const view=views[body.args[0].id];
      assert.ok(view,"each selected hull must expose its authored roof attachment");
      const [,left,top,w,h]=body.args,roof={x:left+w*view.medicalRoof[0],y:top+h*view.medicalRoof[1]},m=body.matrix;
      close(cap.matrix.e,m.a*roof.x+m.c*roof.y+m.e);close(cap.matrix.f,m.b*roof.x+m.d*roof.y+m.f);
      const gauge=calls.find(c=>c.op==="fillRect"&&c.fillStyle==="#435759"&&c.args[0]===.4&&c.args[1]===-.48);
      assert.ok(gauge,"the health gauge must remain painted");
      close(Math.hypot(gauge.matrix.a,gauge.matrix.b),Math.hypot(gauge.matrix.c,gauge.matrix.d));
      assert.ok(view.medicalRoof[1]<view.anchor[1],"attachment belongs to the roof, above the ground support");
    }
  }
});

test("an empty transport has no medical capsule in either mission view",()=>{
  for(const viewProjection of ["topdown","three-quarter"]){
    const s=beginWorld(hadley);s.viewProjection=viewProjection;
    boardOrLeave(hadley,s);
    assert.equal(s.medevac.carrier,"");
    assert.equal(render(s).filter(capsule).length,0);
  }
});
