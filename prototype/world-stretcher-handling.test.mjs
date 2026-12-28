import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,interact,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {mobilize} from "./world-specialists.mjs";
import {commandSquad} from "./world-squad.mjs";
import {toggleAmmo,magazine,reloadTime} from "./world-ammo.mjs";
import {SACHA,AID_POST,stretcherAction,stretcherStatus} from "./world-stretcher.mjs";
import {stretcherHandling,stretcherDuration,loweringStretcher} from "./world-stretcher-pose.mjs";
import {teamTransitionFrame,clearTeamTransitions} from "./world-team-transitions.mjs";
import {carePose,drawStretcher} from "./world-stretcher-art.mjs";

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function ready(){
  const s=beginWorld(world);for(let n=0;n<3;n++)interact(world,s);mobilize(world,s);toggleAmmo(s);commandSquad(world,s,"follow");
  s.enemies.forEach(e=>e.hp=0);Object.assign(s.player,{x:SACHA.x,y:SACHA.y});
  s.squad.members.forEach((m,i)=>{Object.assign(m,{x:SACHA.x-3,y:SACHA.y-2+i,shotAt:-100});const clip=magazine(s,m);clip.left=0;clip.reload=reloadTime(m);clip.spares=3});
  stretcherAction(world,s,"start","sacha");return s;
}
function tick(s,n=1,hz=60){for(let i=0;i<n;i++)stepWorld(world,s,{},1/hz)}
function until(s,phase,hz=60){for(let i=0;i<15*hz&&s.stretcher.phase!==phase;i++)tick(s,1,hz);assert.equal(s.stretcher.phase,phase)}
function restore(s){const c=decodeWorld(encodeWorld(s),world);assert.ok(c);assert.deepEqual(c.stretcher,s.stretcher);return c}
function post(s){
  for(let n=0;n<1000&&Math.hypot(s.player.x-AID_POST.x,s.player.y-AID_POST.y)>.2;n++)
    stepWorld(world,s,{x:AID_POST.x-s.player.x,y:AID_POST.y-s.player.y},1/60);
  until(s,"handoff");
}
const worldHand=(m,f,p)=>{const x=(p[0]-256)*2.912/512+f.offset[0],y=(p[1]-256)*2.912/512+f.offset[1];return [m.x+x*Math.cos(f.heading)-y*Math.sin(f.heading),m.y+x*Math.sin(f.heading)+y*Math.cos(f.heading)]};

test("six unchanged kits keep both hands on the painted grips through crouch, lift and set-down in eight caps",()=>{
  for(const reduced of [false,true])for(let role=0;role<6;role++)for(let cap=0;cap<8;cap++)for(const [phase,fraction] of [["stabilize",.35],["stabilize",.74],["stabilize",.95],["carry",0],["handoff",.2],["handoff",.6],["lower-manual",.5]]){
    const s=ready(),m=s.squad.members[role],other=s.squad.members[(role+1)%6],b=s.stretcher,a=cap*Math.PI/4;
    Object.assign(b,{phase,carriers:[m.id,other.id],heading:a,x:SACHA.x,y:SACHA.y});b.elapsed=fraction*stretcherDuration(b);
    for(const [i,actor] of [m,other].entries())Object.assign(actor,{x:b.x+(i?-1:1)*1.47*Math.cos(a),y:b.y+(i?-1:1)*1.47*Math.sin(a),heading:i?a:a-Math.PI,moving:false});
    const handling=stretcherHandling(s,reduced);if(!handling.contact)continue;
    const before=encodeWorld(s);
    for(const [index,actor] of [m,other].entries()){
      clearTeamTransitions();const down=.52*handling.crouch,bodyOffset=[.22*down+.019,.011];
      const f=teamTransitionFrame(actor,s,reduced,{heading:actor.heading,offset:bodyOffset,bodyRoll:.32*down});
      const end=index?-1:1,u=Math.cos(a),v=Math.sin(a);
      for(const [i,arm] of [f.holding,f.working].entries()){
        const side=i?1:-1,target=[b.x+end*1.13*u+side*end*v*.34,b.y+end*1.13*v-side*end*u*.34-.18*handling.lift];
        assert.ok(dist(worldHand(actor,f,arm.hand),target)<1e-8,`${actor.role} cap ${cap} ${phase} ${fraction} reduced ${reduced}`);
        assert.ok(Math.abs(dist(arm.shoulder,arm.elbow)-72)<1e-8);assert.ok(Math.abs(dist(arm.elbow,arm.hand)-72)<1e-8);
      }
    }
    assert.equal(encodeWorld(s),before);assert.equal(carePose(s,reduced).lift,handling.lift);
  }
});

test("manual relay and replacing the two carriers wait for the real set-down; saves resume all three lowering intents",()=>{
  for(const hz of [30,60])for(const intent of ["manual","crew","cancel"]){
    let s=ready();until(s,"carry",hz);const b=s.stretcher,old=[...b.carriers],clips=old.map(id=>({...magazine(s,s.squad.members.find(m=>m.id===id))})),patient={...b.sacha};
    assert.ok(stretcherStatus(world,s).actions.some(a=>a.id===intent&&a.enabled));
    stretcherAction(world,s,intent);assert.equal(b.phase,"lower-"+intent);assert.deepEqual(b.carriers,old);tick(s,Math.round(hz*.3),hz);s=restore(s);
    const elapsed=s.stretcher.elapsed;assert.ok(elapsed>.25&&elapsed<.5);assert.deepEqual(s.stretcher.sacha,patient);
    for(const [i,id] of old.entries())assert.deepEqual(magazine(s,s.squad.members.find(m=>m.id===id)),clips[i]);
    until(s,intent==="crew"?"approach":intent==="cancel"?"idle":"stabilize",hz);
    if(intent==="crew"){assert.equal(s.stretcher.carriers.length,2);assert.ok(s.stretcher.carriers.every(id=>!old.includes(id)));until(s,"carry",hz)}
    else if(intent==="manual"){assert.deepEqual(s.stretcher.carriers,[]);until(s,"carry",hz);stretcherAction(world,s,"crew");assert.equal(s.stretcher.phase,"approach");until(s,"carry",hz)}
    else{assert.equal(s.stretcher.patient,"");assert.equal(s.stretcher.care,0);assert.deepEqual(s.stretcher.sacha,patient)}
    restore(s);
  }
});

test("every pickup and release stage can be interrupted, without moving or duplicating the patient",()=>{
  for(const stage of ["approach","reach","crouch","lift","carry","handoff","release","lower-crew"]){
    let s=ready();
    if(stage!=="approach")until(s,"stabilize");
    if(stage==="reach")tick(s,6);
    if(stage==="crouch")tick(s,45);
    if(stage==="lift")tick(s,100);
    if(["carry","handoff","release","lower-crew"].includes(stage))until(s,"carry");
    if(["handoff","release"].includes(stage)){post(s);tick(s,stage==="release"?155:30)}
    if(stage==="lower-crew"){stretcherAction(world,s,"crew");tick(s,15)}
    s=restore(s);const b=s.stretcher,position={...b.sacha},pose=stretcherHandling(s);
    stretcherAction(world,s,"cancel");
    if(loweringStretcher(b)){
      const next=stretcherHandling(s);assert.ok(Math.abs(next.lift-pose.lift)<1e-8);assert.ok(Math.abs(next.grip-pose.grip)<1e-8);s=restore(s);until(s,"idle");
    }
    assert.equal(s.stretcher.phase,"idle",stage);assert.deepEqual(s.stretcher.sacha,position);assert.equal(s.stretcher.care,0);assert.equal(s.medevac.carrier,"");restore(s);
  }
});

test("a downed carrier safely returns to manual handling during pickup, lifting, carrying or set-down",()=>{
  for(const phase of ["approach","stabilize","carry","lower-manual","lower-crew","lower-cancel","handoff"]){
    const s=ready();if(phase!=="approach")until(s,phase==="stabilize"?"stabilize":"carry");
    if(phase.startsWith("lower-"))stretcherAction(world,s,phase.slice(6));
    if(phase==="handoff")post(s);
    const at={...s.stretcher.sacha},carrier=s.squad.members.find(m=>m.id===s.stretcher.carriers[0]);
    carrier.hp=0;s.squad.members[4].aid=12;tick(s);
    assert.equal(s.stretcher.phase,"stabilize");assert.deepEqual(s.stretcher.carriers,[]);assert.deepEqual(s.stretcher.sacha,at);assert.equal(s.stretcher.patient,"sacha");restore(s);
  }
});

test("legacy handling saves preserve their clocks; impossible new lowering states are rejected",()=>{
  for(const phase of ["approach","stabilize","carry","handoff"]){const s=ready();if(phase!=="approach")until(s,phase==="stabilize"?phase:"carry");if(phase==="handoff")post(s);if(["stabilize","handoff"].includes(phase))tick(s,11);const c=restore(s);assert.equal(c.stretcher.phase,phase)}
  const s=ready();until(s,"carry");stretcherAction(world,s,"manual");tick(s,10);restore(s);
  for(const change of [t=>t.stretcher.phase="lower-ghost",t=>t.stretcher.carriers=[],t=>t.stretcher.elapsed=.8,t=>t.stretcher.elapsed=-.1]){const bad=structuredClone(s);change(bad);assert.equal(decodeWorld(encodeWorld(bad),world),null)}
});

test("leaving a lifted pickup sets it down; an interrupted handoff lifts again from its current height",()=>{
  const pickup=ready();until(pickup,"stabilize");tick(pickup,102);const lift=stretcherHandling(pickup).lift;
  pickup.player.x+=4;tick(pickup);assert.equal(pickup.stretcher.phase,"lower-manual");assert.ok(Math.abs(stretcherHandling(pickup).lift-lift)<1e-8);restore(pickup);
  until(pickup,"stabilize");assert.deepEqual(pickup.stretcher.carriers,[]);
  const giving=ready();until(giving,"carry");post(giving);tick(giving,35);const height=stretcherHandling(giving).lift;
  stepWorld(world,giving,{x:1},1/60);assert.equal(giving.stretcher.phase,"stabilize");assert.ok(Math.abs(stretcherHandling(giving).lift-height)<1e-8);restore(giving);
  until(giving,"idle");assert.ok(giving.stretcher.care>0);
});

test("handling presentation never advances clocks, magazines, reserves or patient ownership",()=>{
  const s=ready();until(s,"stabilize");tick(s,45);const before=encodeWorld(s),c={x:1000,y:430,w:40,h:40,scale:18};let depth=0;
  const ctx=new Proxy({save(){depth++},restore(){depth--}},{get:(target,key)=>target[key]??((...args)=>assert.ok(args.every(Number.isFinite)))});
  ctx.fillText=()=>{};
  for(let n=0;n<60;n++){drawStretcher(ctx,s,c,n%2===0);for(const id of s.stretcher.carriers)teamTransitionFrame(s.squad.members.find(m=>m.id===id),s,n%2===0)}
  assert.equal(depth,0);assert.equal(encodeWorld(s),before);
});
