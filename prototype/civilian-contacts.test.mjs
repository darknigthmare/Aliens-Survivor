import test from "node:test";
import assert from "node:assert/strict";
import {create,step,sceneOf,doorCenter,toggleDoor,interactCache,fits,pathClear,TILE,addEnemy,restoreGrid} from "./core.mjs";
import {civilianAction} from "./civilian-actions.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {civilianContactTarget,CIVILIAN_CONTACT,requestCivilianContact} from "./civilian-contacts.mjs";
import {CIVILIAN_CONTACT_OFFSETS,CIVILIAN_CONTACT_ATLAS} from "./civilian-contact-atlas-v152.mjs";
const make=()=>{const r=create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");r.nextSpawn=1e9;r.p.cooldown=1e8;return r};
function start(kind,offset=35){const r=make(),d=sceneOf(r).doors[0],target=kind==="door"?doorCenter(d):kind==="pickup"?r.cacheTerminals[0]:r.terminal;r.p.x=target.x+offset;r.p.y=target.y;const ok=kind==="door"?toggleDoor(r,d.id):kind==="pickup"?interactCache(r):(step(r,{interact:true}),true);assert.equal(ok,true);return r}
const committed=r=>r.civilianContact?.committed;
const progress=(r,until,max=90)=>{for(let i=0;i<max&&!until(r);i++)step(r);assert.ok(until(r));return r};
test("approach uses normal ticks, floor collision, a bounded route and commits each real object once",()=>{
 for(const kind of ["door","panel","pickup"]){
  const r=start(kind),c=r.civilianContact;assert.ok(c);const origin={...r.p},rng=r.rng;
  assert.equal(c.phase,"approach");assert.equal(c.committed,false);
  assert.ok(pathClear(r.grid,r.p,c.stand,r.p.r));assert.ok(Math.hypot(c.stand.x-r.p.x,c.stand.y-r.p.y)<=60);
  let previous={...r.p},steps=0;
  while(r.civilianContact&&!committed(r)){
   step(r);steps++;assert.ok(fits(r.grid,r.p.x,r.p.y,r.p.r));assert.ok(Math.hypot(r.p.x-previous.x,r.p.y-previous.y)<=3.001);previous={...r.p};assert.ok(steps<75);
  }
  assert.ok(Math.hypot(r.p.x-origin.x,r.p.y-origin.y)>1);assert.equal(r.rng,rng);assert.ok(committed(r));
  const xp=r.p.xp,value=kind==="door"?r.doors[c.targetId]:kind==="panel"?r.terminal.activated:r.cacheTerminals.find(x=>x.id===c.targetId).claimed;
  assert.equal(value,!c.before);progress(r,r=>r.civilianContact===null);assert.equal(r.p.xp,xp);
 }
});
test("held rendered fingers stay on real sockets through frames 2, 3 and 4 for all costumes and caps",()=>{
 const dirs=Object.keys(CIVILIAN_CONTACT_OFFSETS.door);
 for(const costume of Object.keys(CIVILIAN_CONTACT_ATLAS))for(const kind of ["door","pickup"])for(const dir of dirs){
  const art=CIVILIAN_CONTACT_ATLAS[costume][kind][dir],offset=CIVILIAN_CONTACT_OFFSETS[kind][dir],anchor={x:111,y:222},stand={x:111-offset[0],y:222-offset[1]};
  for(const frame of [2,3,4])assert.deepEqual(art.frames[frame],{...art.frames[3],frame});
  assert.ok(Math.abs(stand.x+(art.contactPixel[0]-192)*56/384-anchor.x)<1e-5);
  assert.ok(Math.abs(stand.y+(art.contactPixel[1]-192)*56/(384*Math.sin(65*Math.PI/180))-anchor.y)<1e-5);
 }
});
test("manual walking and real automatic fire interrupt before commit; a fresh command resumes without rewards",()=>{
 for(const stage of ["approach","contact"]){
  for(const interrupt of ["walk","fire"]){
   const r=start("pickup");if(stage==="contact")progress(r,r=>r.civilianContact?.phase==="contact");
   const cache=r.cacheTerminals[0],before=r.p.xp;
   if(interrupt==="walk")step(r,{x:.5});
   else{r.p.cooldown=0;addEnemy(r,"fr_big_chap",r.p.x+55,r.p.y);step(r);assert.equal(r.p.marineLastShot,r.tick);r.enemies=[];r.p.cooldown=1e8}
   assert.equal(r.civilianContact,null);assert.equal(cache.claimed,false);assert.equal(r.p.xp,before);
   for(let i=0;i<8;i++)step(r);assert.equal(interactCache(r),true);progress(r,r=>r.cacheTerminals[0].claimed);assert.equal(r.p.xp,before+6);
  }
 }
});
test("pause and save restore preserve approach/contact/committed states and consume only once",()=>{
 for(const stage of ["approach","contact","committed"]){
  const r=start("pickup");if(stage==="contact")progress(r,r=>r.civilianContact?.phase==="contact");if(stage==="committed")progress(r,committed);
  r.paused=true;const snapshot=serializeRun(r);for(let i=0;i<10;i++)step(r);assert.equal(serializeRun(r),snapshot);
  const restored=restoreRun(snapshot);assert.deepEqual(restored.civilianContact,r.civilianContact);restored.paused=false;progress(restored,r=>r.civilianContact===null);
  assert.equal(restored.cacheTerminals[0].claimed,true);assert.equal(restored.p.xp,6);
 }
 const r=make(),doc=JSON.parse(serializeRun(r));delete doc.run.civilianContact;assert.equal(restoreRun(JSON.stringify(doc)).civilianContact,null);
});
test("unreachable routes use portable control, and changing or consumed targets cancel pending contact",()=>{
 const r=make(),d=sceneOf(r).doors[0],center=doorCenter(d);r.p.x=center.x+87;r.p.y=center.y;for(const dx of [-1,0,1])for(const dy of [-1,0,1])r.grid[(Math.floor(center.y/TILE)+dy)*64+Math.floor(center.x/TILE)+dx]=0;assert.equal(fits(r.grid,r.p.x,r.p.y,r.p.r),true);assert.equal(toggleDoor(r,d.id),true);
 assert.equal(r.civilianContact,null);assert.equal(r.doors[d.id],false);assert.equal(civilianAction(r)?.contact,undefined);assert.equal(civilianAction(r)?.kind,"door");
 const near=start("pickup"),c=near.civilianContact;near.cacheTerminals[0].claimed=true;step(near);assert.equal(near.civilianContact,null);assert.equal(near.p.xp,0);
 const block=start("panel"),planned=block.civilianContact;block.grid[Math.floor(planned.stand.y/TILE)*64+Math.floor(planned.stand.x/TILE)]=0;step(block);assert.equal(block.civilianContact,null);assert.equal(block.terminal.activated,false);
 const fresh=make(),target=civilianContactTarget(fresh,"panel","relay",sceneOf(fresh).doors,TILE);assert.equal(requestCivilianContact(fresh,"panel","relay",target,()=>false),false);
});
test("save validation rejects forged anchors, long approaches, changed targets and premature commitments",()=>{
 for(const change of [r=>r.civilianContact.anchor.x+=2,r=>r.civilianContact.origin.x+=100,r=>r.civilianContact.age=50,r=>r.civilianContact.committed=true,r=>r.civilianContact.targetId="missing",r=>r.civilianContact.extra=1,r=>r.cacheTerminals[0].claimed=true]){
  const r=start("pickup");change(r);assert.throws(()=>restoreRun(serializeRun(r)),/contact civil/);
 }
});
test("closed sas remains reopenable by contact from both sides, and post-commit interruption cannot duplicate XP",()=>{
 for(const side of [-1,1]){
  const r=make(),door=sceneOf(r).doors[0],p=doorCenter(door);r.doors[door.id]=false;restoreGrid(r);
  // Use the real grid rebuild rather than synthesizing an opening.
  r.p.x=p.x+side*35;r.p.y=p.y;
  assert.equal(toggleDoor(r,door.id),true);progress(r,committed);assert.equal(r.doors[door.id],true);
 }
 const r=start("pickup");progress(r,committed);step(r,{y:1});assert.equal(r.civilianContact,null);assert.equal(r.p.xp,6);assert.equal(interactCache(r),false);
});
