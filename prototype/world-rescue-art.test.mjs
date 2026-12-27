import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {beginWorld,stepWorld,boardOrLeave,interact,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {stretcherAction,SACHA,AID_POST} from "./world-stretcher.mjs";
import {carePose,drawStretcher,drawDropshipStretcher} from "./world-stretcher-art.mjs";
import {boardingFrame,boardingGate,litterOnRamp} from "./world-boarding-art.mjs";
import {DROPSHIP_RAMP,dropshipRampFoot} from "./world-dropship-ramp.mjs";

const cam=()=>({x:1000,y:430,w:75,h:60,scale:14});
const advance=(s,n,hz=60,input={})=>{
  for(let i=0;i<n;i++)stepWorld(world,s,input,1/hz);
};
// Match the renderer's observation cadence while the longer aft-deck
// connection runs; a gap of more than .75 s deliberately discards it.
const advanceBoarding=(s,n)=>{
  for(let i=0;i<n;i++){advance(s,1);boardingFrame(s,cam());}
};
function setup(kind,patient="sacha"){
  const s=beginWorld(world);
  if(kind)for(let i=0;i<3;i++)interact(world,s);
  const {x,y}=SACHA;
  Object.assign(s.player,{x,y});
  if(kind){
    Object.assign(s.vehicles.find(v=>v.kind===kind),{x:x+(kind==="apc"?6.2:14.2),y,heading:Math.PI});
    s.squad.members.forEach((m,i)=>Object.assign(m,{x,y:y+i*.1,...(m.id===patient?{hp:0}:{})}));
  }
  stretcherAction(world,s,"start",patient);
  return s;
}
function until(s,phase){
  for(let i=0;i<420&&s.stretcher.phase!==phase;i++)advance(s,1);
  assert.equal(s.stretcher.phase,phase);
}
function frame(s,reduced=false,tr=null,c=cam()){
  const calls=[],stack=[];
  const ctx=new Proxy({globalAlpha:1},{get(t,key){
    return t[key]??((...args)=>{
      if(key==="save")stack.push(t.globalAlpha);
      if(key==="restore"){assert.ok(stack.length);t.globalAlpha=stack.pop();}
      for(const value of args)if(typeof value==="number")assert.ok(Number.isFinite(value),key);
      calls.push([key,t.fillStyle,...args]);
    });
  }});
  const before=encodeWorld(s);
  if(tr?.v.kind==="dropship")drawDropshipStretcher(ctx,s,tr,reduced);
  drawStretcher(ctx,s,c,reduced,tr);
  assert.equal(stack.length,0);
  assert.equal(encodeWorld(s),before);
  return calls;
}

test("les deux sangles et le masque suivent le chronomètre. L’éloignement et l’annulation interrompent la pose",()=>{
  for(const hz of [30,60]){
    const s=setup();
    advance(s,hz,hz);
    const open=carePose(s);
    assert.ok(open.blanket>.98);
    assert.equal(open.firstBelt+open.secondBelt+open.mask,0);
    advance(s,1.4*hz,hz);
    const clipped=carePose(s);
    assert.equal(clipped.firstBelt,1);assert.ok(clipped.secondBelt>0&&clipped.secondBelt<1);
    advance(s,hz,hz);
    const mask=carePose(s);
    assert.ok(mask.mask>0&&mask.mask<1);
    const restored=decodeWorld(encodeWorld(s),world);
    assert.deepEqual(frame(restored),frame(s));
    s.player.x-=3;
    advance(s,1,hz);
    assert.equal(carePose(s).progress,0);assert.equal(carePose(s).mask,0);
    stretcherAction(world,s,"cancel");
    assert.equal(s.stretcher.phase,"idle");
    assert.equal(carePose(s).firstBelt,0);
    assert.ok(frame(s).some(([op,,label])=>op==="fillText"&&label==="SACHA"));
  }
});

test("l’approche ne valide rien. Après deux secondes les porteurs prennent les poignées, une chute impose un relais",()=>{
  const s=setup("apc");
  assert.equal(s.stretcher.phase,"approach");
  assert.equal(carePose(s).firstBelt,0);
  until(s,"stabilize");advance(s,95);
  assert.equal(carePose(s).secondBelt,1);
  advance(s,25);
  assert.equal(s.stretcher.phase,"carry");assert.equal(carePose(s).lift,1);
  const m=s.squad.members.find(x=>s.stretcher.carriers.includes(x.id));
  m.hp=0;advance(s,1);
  assert.equal(s.stretcher.phase,"stabilize");
  assert.equal(carePose(s).lift,0);
  advance(s,60);
  assert.ok(Math.abs(carePose(s).progress-.25)<1e-8);
  assert.equal(carePose(s).firstBelt,0);
});

test("les verrous se libèrent au poste. Reprendre la marche les referme sans attribuer les soins",()=>{
  const s=setup();
  until(s,"carry");
  for(let i=0;i<600;i++){
    const dx=AID_POST.x-s.player.x,dy=AID_POST.y-s.player.y,d=Math.hypot(dx,dy);
    if(d<.1)break;
    advance(s,1,60,{x:dx/d,y:dy/d});
  }
  until(s,"handoff");
  advance(s,140);
  const release=carePose(s);
  assert.ok(release.handoff>.76&&release.lift===0&&release.secondBelt===0&&release.firstBelt>.9);
  advance(s,1,60,{x:1});
  assert.equal(carePose(s).handoff,0);
  assert.equal(carePose(s).secondBelt,1);assert.equal(s.stretcher.done,false);
  until(s,"idle");assert.ok(s.stretcher.done);
});

test("APC et Cheyenne. Un seul patient ; la reprise et les effets réduits conservent le transfert canonique du Cheyenne",()=>{
  for(const kind of ["apc","dropship"])for(const patient of ["marine","sacha"]){
    const s=setup(kind,patient);
    until(s,"carry");
    assert.equal(boardingFrame(s,cam()),null);
    boardOrLeave(world,s);
    const tr=boardingFrame(s,cam());
    const duration=s.dropshipTransfer?.duration??tr.duration;
    assert.equal(tr.litter.patient,patient);
    assert.ok(![...tr.riders.keys()].some(m=>m.id===patient));
    advanceBoarding(s,Math.round(duration*30));
    const middle=boardingFrame(s,cam());
    assert.ok(middle.t>.4&&middle.t<.6);
    const drawn=frame(s,false,middle);
    // APC uses the side clip. Cheyenne is drawn once below its opaque hull.
    assert.equal(drawn.filter(([op])=>op==="clip").length,kind==="apc"?1:0);
    const heads=drawn.filter(([op,,x,y,r])=>op==="arc"&&x===.656&&y===0&&r===.2);
    assert.equal(heads.length,1);
    assert.equal(frame(s,true,middle).filter(([op])=>op==="clip").length,0);
    assert.equal(frame(s,true,middle).filter(([op,,x,y,r])=>op==="arc"&&x===.656&&y===0&&r===.2).length,kind==="dropship"?1:0);
    const copy=decodeWorld(encodeWorld(s),world);
    assert.ok(copy);
    if(kind==="dropship"){
      const resumed=boardingFrame(copy,cam(),true);
      assert.equal(resumed.canonical,true);assert.equal(resumed.litter.patient,patient);assert.equal(resumed.t,middle.t);
      assert.equal(copy.seat,-1);assert.equal(copy.stretcher.phase,"carry");
      advanceBoarding(copy,Math.ceil(duration*30)+2);
      assert.equal(copy.dropshipTransfer,undefined);assert.equal(copy.stretcher.phase,"aboard");
    }else assert.equal(boardingFrame(copy,cam()),null);
    advanceBoarding(s,Math.ceil(duration*30)+2);
    assert.equal(boardingFrame(s,cam()),null);
    boardOrLeave(world,s);
    const out=boardingFrame(s,cam());
    assert.equal(out.enter,false);assert.equal(out.litter.patient,patient);
    assert.ok(![...out.riders.keys()].some(m=>m.id===patient));
    advanceBoarding(s,Math.round((s.dropshipTransfer?.duration??out.duration)*15));
    const exiting=frame(s,false,boardingFrame(s,cam()));
    assert.equal(exiting.filter(([op,,x,y,r])=>op==="arc"&&x===.656&&y===0&&r===.2).length,1);
    assert.equal(exiting.filter(([op])=>op==="clip").length,kind==="apc"?1:0);
    stretcherAction(world,s,"cancel");
    assert.equal(boardingFrame(s,cam()),null);
    if(kind==="dropship"){assert.equal(s.stretcher.phase,"aboard");assert.equal(s.medevac.carrier,"dropship")}
  }
});

test("le seuil et la civière restent alignés dans les seize caps, à l’aller comme au retour",()=>{
  for(const kind of ["apc","dropship"])for(let i=0;i<16;i++){
    const heading=i*Math.PI/8,v={x:10,y:15,heading,kind};
    const c=Math.cos(heading),d=Math.sin(heading);
    for(const side of [-1,1]){
      const litter={x:v.x-d*8*side,y:v.y+c*8*side,heading:heading-.4};
      litter.gate=boardingGate(v,litter);
      const at=(t,enter)=>litterOnRamp({v,litter,t,enter});
      const p=at(0,true);
      assert.ok(Math.abs(p.x+Math.cos(p.a)*p.along-Math.sin(p.a)*p.across-litter.x)<1e-8);
      assert.ok(Math.abs(p.y+Math.sin(p.a)*p.along+Math.cos(p.a)*p.across-litter.y)<1e-8);
      for(const t of [0,.25,.5,.75,1])assert.deepEqual(at(t,true),at(1-t,false));
      const inside=at(1,true);
      if(kind==="dropship"){
        const x=DROPSHIP_RAMP.hingeX+.85;
        assert.ok(Math.abs(inside.x-(v.x+x*c))<1e-8);
        assert.ok(Math.abs(inside.y-(v.y+x*d-DROPSHIP_RAMP.floor/Math.tan(55*Math.PI/180)))<1e-8);
        assert.deepEqual(litter.gate,{x:DROPSHIP_RAMP.hingeX,y:0,angle:Math.PI});
        const toe=at(.38,true),foot=dropshipRampFoot(v);
        assert.ok(Math.hypot(toe.x-foot.x,toe.y-foot.y)<1e-8);
        // +X is the head; front and rear handles stay on this rigid axis.
        // The inverse journey must not rotate patient or handles by pi.
        for(const t of [.38,.5,.75,1])for(const enter of [true,false]){
          const pose=at(enter?t:1-t,enter),axis=pose.a+pose.heading;
          assert.ok(Math.cos(axis-heading)>.99999);
          const head={x:pose.x+.656*Math.cos(axis),y:pose.y+.656*Math.sin(axis)};
          const front={x:pose.x+1.16*Math.cos(axis),y:pose.y+1.16*Math.sin(axis)};
          const rear={x:pose.x-1.16*Math.cos(axis),y:pose.y-1.16*Math.sin(axis)};
          assert.ok((head.x-pose.x)*c+(head.y-pose.y)*d>0);
          assert.ok(Math.abs(Math.hypot(front.x-rear.x,front.y-rear.y)-2.32)<1e-8);
        }
      }else{
        assert.ok(inside.along<-1.3);
        assert.ok(Math.cos(inside.heading)<-.99999);
      }
    }
  }
});

test("le mode réduit conserve les étapes mais immobilise les gestes et omet le raccord",()=>{
  const s=setup();
  advance(s,133);
  const fixed=frame(s,true),moving=frame(s);
  s.time+=.29;
  assert.deepEqual(frame(s,true),fixed);
  assert.notDeepEqual(frame(s),moving);
  assert.deepEqual(frame(s,false,null,{...cam(),x:0}),[]);
});
