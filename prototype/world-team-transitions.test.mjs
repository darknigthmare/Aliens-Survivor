import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,decodeWorld,encodeWorld,interact,stepWorld} from "./world-engine.mjs";
import {hadley as world} from "./world-hadley.mjs";
import {mobilize} from "./world-specialists.mjs";
import {commandSquad,stepSquad} from "./world-squad.mjs";
import {capacity,magazine,reloadTime,toggleAmmo} from "./world-ammo.mjs";
import {stretcherAction,SACHA} from "./world-stretcher.mjs";
import {teamTransitionFrame,teamTransitionState,clearTeamTransitions} from "./world-team-transitions.mjs";
import {teamReloadFrame} from "./world-team-reload.mjs";
const pixel=2.912/512,distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function team(){const s=beginWorld(world);for(let i=0;i<3;i++)interact(world,s);mobilize(world,s);toggleAmmo(s);commandSquad(world,s,"hold");s.enemies.forEach(e=>e.hp=0);s.time=20;s.tick=1200;return s}
const point=(m,f,p)=>{const x=(p[0]-256)*pixel+f.offset[0],y=(p[1]-256)*pixel+f.offset[1];return[m.x+x*Math.cos(f.heading)-y*Math.sin(f.heading),m.y+x*Math.sin(f.heading)+y*Math.cos(f.heading)]};
function bed(s,m,angle=0){
 const b=s.stretcher,other=s.squad.members.find(x=>x!==m);Object.assign(b,{phase:"carry",patient:"sacha",carriers:[m.id,other.id],heading:angle,x:m.x+Math.cos(angle)*1.47,y:m.y+Math.sin(angle)*1.47});
 m.heading=angle;return b;
}
function validBones(f){for(const arm of[f.holding,f.working]){assert.ok(Math.abs(distance(arm.shoulder,arm.elbow)-72)<1e-8);assert.ok(Math.abs(distance(arm.elbow,arm.hand)-72)<1e-8)}if(f.magazine.held&&f.magazine.visible)assert.ok(distance(f.working.hand,f.magazine.grip)<1e-8)}

test("six roles use their same two arms on the real two handles in eight caps and both effects modes",()=>{
 for(let role=0;role<6;role++)for(let cap=0;cap<8;cap++)for(const reduced of[false,true]){
  const s=team(),m=s.squad.members[role],b=bed(s,m,cap*Math.PI/4),before=encodeWorld(s),f=teamTransitionFrame(m,s,reduced);
  assert.equal(f.state,"carry");validBones(f);const u=Math.cos(b.heading),v=Math.sin(b.heading);
  const targets=[-1,1].map(side=>[b.x-1.13*u-side*v*.34,b.y-1.13*v+side*u*.34-.18]);
  for(const [i,arm]of[f.holding,f.working].entries())assert.ok(distance(point(m,f,arm.hand),targets[i])<1e-8);
  assert.equal(encodeWorld(s),before);
 }
});

test("changing from running to cover, reload, carrying and resumed fire never resets either hand at the boundary",()=>{
 for(let role=0;role<6;role++)for(let cap=0;cap<8;cap++){
  const s=team(),m=s.squad.members[role],clip=magazine(s,m);m.heading=cap*Math.PI/4;m.moving=true;
  let previous=teamTransitionFrame(m,s);
  for(const state of["cover","reload","carry","reload","fire","idle"]){
   s.time+=.4;s.tick+=24;previous=teamTransitionFrame(m,s);
   m.moving=false;s.squad.order="cover";s.stretcher.carriers=[];s.stretcher.phase="idle";
   if(state==="reload"){clip.left=0;clip.reload=reloadTime(m)*.65;m.shotAt=-100}
   else if(state==="carry")bed(s,m,cap*Math.PI/4);
   else {clip.reload=0;clip.left=capacity(m);if(state==="fire")m.shotAt=s.time;else m.shotAt=-100;if(state==="idle")s.squad.order="hold"}
   const next=teamTransitionFrame(m,s);assert.equal(next.state,state);validBones(next);
   assert.ok(distance(next.holding.hand,previous.holding.hand)<1e-8,state+" holding "+m.role);
   assert.ok(distance(next.working.hand,previous.working.hand)<1e-8,state+" working "+m.role);
   assert.equal(next.transition.progress,0);
  }
 }
});

function sequence(hz,role){
 const s=team(),m=s.squad.members[role],clip=magazine(s,m),frames=[];m.heading=.7;m.shotAt=-100;
 for(let n=0;n<=hz*4;n++){
  const t=n/hz;s.time=20+t;s.tick=1200+Math.round(t*60);m.moving=t<.4;s.squad.order="cover";
  s.stretcher.phase="idle";s.stretcher.carriers=[];
  if(t>=.8&&t<3.6){clip.left=0;clip.reload=reloadTime(m)*.7;if(t>=1.4&&t<2)bed(s,m,.7)}else{clip.left=capacity(m);clip.reload=0}
  m.shotAt=t>=3.6?23.6:-100;
  const f=teamTransitionFrame(m,s,false,{motion:{pitch:m.moving?.03:0,sway:m.moving?.02:0,roll:m.moving?.03:0,rock:0}});validBones(f);
  if(n%(hz/30)===0)frames.push(f);
 }
 return frames;
}
test("absolute-time handoffs agree at shared 30/60 Hz samples and paused calls make no progress",()=>{
 for(let role=0;role<6;role++){
  const a=sequence(30,role),b=sequence(60,role);assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i++)for(const name of["holding","working"]){assert.equal(a[i].state,b[i].state);assert.ok(distance(a[i][name].hand,b[i][name].hand)<1e-7,role+" "+i+" "+name)}
 }
 const s=team(),m=s.squad.members[0];m.moving=true;teamTransitionFrame(m,s);m.moving=false;s.squad.order="cover";teamTransitionFrame(m,s);s.time+=.1;
 const frame=teamTransitionFrame(m,s),before=encodeWorld(s);for(let i=0;i<100;i++)assert.deepEqual(teamTransitionFrame(m,s),frame);assert.equal(encodeWorld(s),before);
});

test("actual limited-ammo combat at 30/60 Hz is identical with or without presentation calls",()=>{
 for(const hz of[30,60]){
  const a=team(),b=decodeWorld(encodeWorld(a),world);assert.ok(b);
  for(const s of[a,b])s.enemies.push({kind:"warrior",hp:10000,zone:s.zone,x:s.player.x+5,y:s.player.y});
  for(let i=0;i<45*hz;i++){
   for(const s of[a,b]){s.tick++;s.time+=1/hz;stepSquad(world,s,1/hz)}
   for(const m of a.squad.members)teamTransitionFrame(m,a);
  }
  assert.equal(encodeWorld(a),encodeWorld(b));
  for(const m of a.squad.members)assert.deepEqual(magazine(a,m),{left:0,spares:0,reload:0});
 }
});

test("cold saves reconstruct real reload progress and exact carrier grips, without inventing a saved blend clock",()=>{
 const s=team(),m=s.squad.members[0],clip=magazine(s,m);m.moving=true;teamTransitionFrame(m,s);m.moving=false;clip.left=0;clip.reload=reloadTime(m)*.55;teamTransitionFrame(m,s);
 s.time+=.08;const transient=teamTransitionFrame(m,s),saved=encodeWorld(s),copy=decodeWorld(saved,world),restored=copy.squad.members[0],cold=teamTransitionFrame(restored,copy);
 assert.equal(transient.transition.cold,false);assert.equal(cold.transition.cold,true);assert.equal(cold.progress,teamReloadFrame(restored,copy).progress);assert.equal(encodeWorld(s),saved);
 assert.deepEqual(cold.working.hand,teamReloadFrame(restored,copy).working.hand);
 // Reach an actual carrier state through the existing game action and clocks.
 const live=team();commandSquad(world,live,"follow");Object.assign(live.player,{x:SACHA.x,y:SACHA.y});
 live.squad.members.forEach((member,i)=>Object.assign(member,{x:SACHA.x-3,y:SACHA.y-2+i}));
 stretcherAction(world,live,"start","sacha");for(let i=0;i<600&&live.stretcher.phase!=="carry";i++)stepWorld(world,live,{},1/60);
 assert.equal(live.stretcher.phase,"carry");const loaded=decodeWorld(encodeWorld(live),world);assert.ok(loaded);
 for(const id of loaded.stretcher.carriers){const member=loaded.squad.members.find(x=>x.id===id),f=teamTransitionFrame(member,loaded);assert.equal(f.transition.cold,true);assert.equal(f.state,"carry");validBones(f)}
});

test("reduced poses are stable task anchors and interrupted members retain no stale transition",()=>{
 const s=team(),m=s.squad.members[0];m.moving=true;const a=teamTransitionFrame(m,s,true);s.time+=.1;assert.deepEqual(teamTransitionFrame(m,s,true).working,a.working);
 for(const change of[()=>m.aboard=true,()=>m.hp=0]){change();assert.equal(teamTransitionState(m,s),null);assert.equal(teamTransitionFrame(m,s),null);m.aboard=false;m.hp=m.maxHp;assert.equal(teamTransitionFrame(m,s).transition.cold,true)}
 clearTeamTransitions();assert.equal(teamTransitionFrame(m,s).transition.cold,true);
});

test("a real shot cue is shown from a latched raised weapon and never from the scout's holster",()=>{
 const s=team(),m=s.squad.members[2];teamTransitionFrame(m,s);m.shotAt=s.time+.1;
 let cues=0;
 for(let i=0;i<30;i++){
  s.time=20.1+i/120;const f=teamTransitionFrame(m,s);
  if(f.fire){cues++;assert.equal(f.holder,"weapon");assert.ok(Math.abs(f.weaponTransform.angle)<.08);assert.ok(Math.hypot(f.weaponTransform.position[0]-419,f.weaponTransform.position[1]-242)<5)}
 }
 assert.ok(cues>0);assert.equal(m.shotAt,20.1);assert.equal(magazine(s,m).left,capacity(m));
 const delayed=team(),scout=delayed.squad.members[2];teamTransitionFrame(scout,delayed);scout.shotAt=20.1;delayed.time=20.11;teamTransitionFrame(scout,delayed);
 const clip=magazine(delayed,scout);clip.left=0;clip.reload=1.2;delayed.time=20.5;teamTransitionFrame(scout,delayed);delayed.time=20.8;
 assert.equal(teamTransitionFrame(scout,delayed).fire,false,"expired real-shot cue cannot flash during a later reload");
});
