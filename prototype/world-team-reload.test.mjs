import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {beginWorld,decodeWorld,encodeWorld,interact} from "./world-engine.mjs";
import {mobilize} from "./world-specialists.mjs";
import {commandSquad} from "./world-squad.mjs";
import {capacity,magazine,reloadTime,stepAmmo,toggleAmmo} from "./world-ammo.mjs";
import {recordCrewShot} from "./world-crew-motion.mjs";
import {drawFieldMarine} from "./world-crew-art.mjs";
import {TEAM_RELOAD_PROFILES,teamReloadFrame,drawTeamReloadBody,drawTeamReloadFittings,teamReloadCacheInfo,clearTeamReloadCache} from "./world-team-reload.mjs";

function team(){
 const s=beginWorld(world);for(let i=0;i<3;i++)interact(world,s);mobilize(world,s);toggleAmmo(s);commandSquad(world,s,"hold");
 s.time=10;s.tick=600;for(const m of s.squad.members)m.shotAt=-100;
 return s;
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function progress(s,m,u){const clip=magazine(s,m);clip.left=0;clip.spares=3;clip.reload=reloadTime(m)*(1-u);return clip;}
function context(){
 const calls=[],stack=[],values={globalAlpha:.63,globalCompositeOperation:"source-over",filter:"none"};
 const g=new Proxy(values,{set(o,k,v){assert.ok(typeof v!=="number"||Number.isFinite(v),k);o[k]=v;return true},get(o,k){
  if(k in o)return o[k];if(k==="createLinearGradient")return()=>({addColorStop(){}});
  return(...args)=>{assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite),k);if(k==="save")stack.push({...values});if(k==="restore")Object.assign(values,stack.pop());calls.push([k,...args]);};
 }});return{g,calls,balanced:()=>assert.equal(stack.length,0)};
}

test("six role paths keep fixed bones, contact, weapon identity and real remaining-time clocks",()=>{
 const s=team(),paths=new Set();assert.equal(s.squad.members.length,6);
 for(const m of s.squad.members){
  const stages=new Set(),trajectory=[];
  for(let tick=0;tick<Math.round(reloadTime(m)*120);tick++){
   const u=tick/(reloadTime(m)*120);progress(s,m,u);const f=teamReloadFrame(m,s);
   assert.equal(f.active,true);assert.ok(Math.abs(f.progress-u)<1e-12);stages.add(f.phase);trajectory.push(f.working.hand);
   assert.equal(f.weaponId,m.role==="marine"?"weapon_m41a":"weapon_pistol");
   for(const arm of [f.holding,f.working]){
    assert.ok(Math.abs(distance(arm.shoulder,arm.elbow)-72)<1e-8);
    assert.ok(Math.abs(distance(arm.elbow,arm.hand)-72)<1e-8);
   }
   const times=TEAM_RELOAD_PROFILES[m.role].times;
   if(f.displayProgress>=times[0]&&f.displayProgress<times[4]+.04)assert.ok(distance(f.working.hand,f.magazine.grip)<1e-8,m.role);
   assert.ok(f.reserveVisible>=0&&f.reserveVisible<=3);
  }
  assert.equal(stages.size,6);paths.add(JSON.stringify(trajectory));
 }
 assert.equal(paths.size,6);
});

test("limited reserves move from pouch to weapon without changing the saved combat state",()=>{
 const s=team();
 for(const m of s.squad.members){
  for(const u of [.05,.25,.42,.6,.77,.96]){
   progress(s,m,u);const saved=encodeWorld(s),f=teamReloadFrame(m,s),copy=decodeWorld(saved,world);
   assert.ok(copy);assert.deepEqual(teamReloadFrame(copy.squad.members.find(x=>x.id===m.id),copy),f);
   for(let i=0;i<20;i++)assert.deepEqual(teamReloadFrame(m,s),f);
   assert.equal(encodeWorld(s),saved);
  }
  const clip=progress(s,m,.96);assert.equal(teamReloadFrame(m,s).reserveVisible,2);
  stepAmmo(world,s,reloadTime(m)*.05);assert.equal(clip.reload,0);assert.equal(clip.spares,2);assert.equal(clip.left,capacity(m));
  assert.equal(teamReloadFrame(m,s).reserveVisible,2);assert.equal(teamReloadFrame(m,s).active,false);
 }
});

test("boarding, down, portage and mode changes interrupt visuals while actual timers stay authoritative",()=>{
 const s=team(),m=s.squad.members[0],clip=progress(s,m,.45),before=structuredClone(clip);
 for(const interrupt of ["aboard","down","porter"]){
  if(interrupt==="aboard")m.aboard=true;
  if(interrupt==="down")m.hp=0;
  if(interrupt==="porter")s.stretcher.carriers=[m.id];
  assert.equal(teamReloadFrame(m,s),null);stepAmmo(world,s,.1);assert.deepEqual(clip,before);
  m.aboard=false;m.hp=m.maxHp;s.stretcher.carriers=[];assert.equal(teamReloadFrame(m,s).active,true);
 }
 toggleAmmo(s);assert.equal(teamReloadFrame(m,s),null);assert.deepEqual(clip,before);
 toggleAmmo(s);assert.ok(Math.abs(teamReloadFrame(m,s).progress-.45)<1e-12);
 const start=encodeWorld(s);m.shotAt=s.time;assert.equal(teamReloadFrame(m,s).active,false);m.shotAt=-100;assert.equal(encodeWorld(s),start);
});

test("reduced effects expose six stable contact stages and classic mode invents no reserve count",()=>{
 const s=team();
 for(const m of s.squad.members){
  const steps=new Set();for(let i=0;i<120;i++){progress(s,m,i/120);const a=teamReloadFrame(m,s),b=teamReloadFrame(m,s,true);steps.add(b.displayProgress);assert.equal(a.progress,b.progress)}
  assert.equal(steps.size,6);
 }
 toggleAmmo(s);
 for(const m of s.squad.members){
  for(let i=0;i<capacity(m);i++){m.shotAt=s.time;m.cooldown=1.3;recordCrewShot(m)}
  s.time=m.shotAt+.3;const frame=teamReloadFrame(m,s);assert.equal(frame.mode,"classic");assert.equal(frame.spares,null);assert.equal(frame.reserveVisible,null);
 }
});

test("real field renderer shares two masked sources across roles, caps and frames, preserving drawing state",()=>{
 const previous=globalThis.OffscreenCanvas,created=[];clearTeamReloadCache();
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.c=context();created.push(this)}getContext(){return this.c.g}};
 try{
  const rifle={complete:true,naturalWidth:512},pistol={complete:true,naturalWidth:512},legs={complete:true,naturalWidth:512};
  const sprites={legs:{idle:legs},torso:{m41a:rifle,service_pistol:pistol,unarmed:pistol},crew:{}},s=team(),g=context();
  for(const m of s.squad.members)for(let cap=0;cap<8;cap++)for(const u of [.05,.25,.42,.6,.77,.96]){
   m.heading=cap*Math.PI/4;progress(s,m,u);const f=teamReloadFrame(m,s),saved=encodeWorld(s);
   drawFieldMarine(g.g,m,s,sprites,f.weaponId,0,false,20,f);g.balanced();assert.equal(encodeWorld(s),saved);
   assert.ok(teamReloadCacheInfo().entries<=2);
  }
  assert.equal(created.length,4);assert.deepEqual(teamReloadCacheInfo(),{entries:2,limit:2,surfaces:4,retainedPixelBytesEstimate:4194304});
  const count=created.length;for(let i=0;i<30;i++){const m=s.squad.members[0],f=teamReloadFrame(m,s);drawTeamReloadBody(g.g,rifle,f);drawTeamReloadFittings(g.g,f)}
  assert.equal(created.length,count);assert.equal(g.g.globalAlpha,.63);assert.equal(g.g.globalCompositeOperation,"source-over");g.balanced();
  // A different source image evicts an entry rather than extending the cache.
  drawTeamReloadBody(g.g,{complete:true,naturalWidth:512},teamReloadFrame(s.squad.members[0],s));assert.equal(teamReloadCacheInfo().entries,2);
 }finally{clearTeamReloadCache();if(previous===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=previous}
});
