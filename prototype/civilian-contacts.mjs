import {CIVILIAN_CONTACT_OFFSETS} from "./civilian-contact-atlas-v152.mjs";
export const CIVILIAN_CONTACT=Object.freeze({maxApproach:60,maxApproachTicks:30,ticks:42,commitAge:18,side:56,tolerance:.05});
const directions=["east","southeast","south","southwest","west","northwest","north","northeast"];
export const civilianContactEligible=run=>(run.crewId||"marine")==="marine"&&["weapon_nostromo_incinerator","weapon_cattle_prod"].includes(run.weaponId);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const recentShot=run=>run.p.marineLastShot>=0&&run.tick-run.p.marineLastShot<7;
export function civilianDoorHandles(def,tile){
  const x=(def.x+def.w/2)*tile,y=(def.y+def.h/2)*tile,depth=Math.min(def.w,def.h)*tile/2+2;
  return [-1,1].map(side=>({x:x+(def.h>def.w?side*depth:0),y:y+(def.h>def.w?0:side*depth)}));
}
export function civilianContactTarget(run,kind,id,doors,tile){
  if(kind==="door"){
    const door=doors.find(d=>d.id===id);if(!door)return null;
    return {value:run.doors[id],sockets:civilianDoorHandles(door,tile),bodyClear:()=>true};
  }
  if(kind==="panel"&&id==="relay")return {value:run.terminal.activated,sockets:[{x:run.terminal.x+12,y:run.terminal.y+7}],bodyClear:p=>distance(p,run.terminal)>=22};
  if(kind==="pickup"){
    const cache=run.cacheTerminals.find(c=>c.id===id);if(!cache)return null;
    return {value:cache.claimed,sockets:[-1,1].map(side=>({x:cache.x+side*10,y:cache.y+11})),bodyClear:p=>p.y-cache.y>=14};
  }
  return null;
}
export function requestCivilianContact(run,kind,targetId,target,routeClear){
  if(!civilianContactEligible(run)||!target||run.state!=="run"||run.paused||recentShot(run)||run.p.marineLastStep===run.tick)return false;
  if(run.civilianContact?.kind===kind&&run.civilianContact.targetId===targetId)return true;
  const action=kind==="pickup"?"pickup":"door";let best=null;
  for(const anchor of target.sockets)for(let cap=0;cap<8;cap++){
    const offset=CIVILIAN_CONTACT_OFFSETS[action][directions[cap]],stand={x:anchor.x-offset[0],y:anchor.y-offset[1]},travel=distance(run.p,stand);
    if(travel>CIVILIAN_CONTACT.maxApproach||!target.bodyClear(stand)||!routeClear(run.p,stand))continue;
    if(!best||travel<best.travel)best={anchor:{...anchor},stand,heading:cap*Math.PI/4,travel};
  }
  if(!best)return false;
  const {anchor,stand,heading}=best;
  run.civilianContact={kind,targetId,phase:"approach",started:run.tick,age:0,origin:{x:run.p.x,y:run.p.y},stand,anchor,heading,before:target.value,committed:false};
  return true;
}
export function cancelCivilianContact(run){if(run.civilianContact)run.civilianContact=null}
function targetMatches(contact,target){return target&&target.value===(contact.committed?!contact.before:contact.before)&&target.sockets.some(p=>distance(p,contact.anchor)<CIVILIAN_CONTACT.tolerance)&&target.bodyClear(contact.stand)}
export function approachCivilianContact(run,input,target,routeClear,advance){
  const contact=run.civilianContact;if(!contact)return;
  if(!civilianContactEligible(run)||Number(input.x)||Number(input.y)||input.reload||input.ability||input.deploy||input.medical||input.noisemaker||recentShot(run)||!targetMatches(contact,target)||!routeClear(run.p,contact.stand))return cancelCivilianContact(run);
  if(contact.phase!=="approach"){
    if(distance(run.p,contact.stand)>CIVILIAN_CONTACT.tolerance)cancelCivilianContact(run);
    return;
  }
  if(run.tick-contact.started>CIVILIAN_CONTACT.maxApproachTicks)return cancelCivilianContact(run);
  const travel=distance(run.p,contact.stand);
  if(travel>CIVILIAN_CONTACT.tolerance)advance(contact.stand);
  if(distance(run.p,contact.stand)<=CIVILIAN_CONTACT.tolerance){contact.phase="contact";contact.age=0;run.p.marineHeading=Math.atan2(Math.sin(contact.heading),Math.cos(contact.heading))}
}
export function finishCivilianContact(run,target,routeClear,commit){
  const contact=run.civilianContact;if(!contact)return;
  if(run.state!=="run"||run.p.marineLastShot===run.tick||!targetMatches(contact,target)||!routeClear(run.p,contact.stand))return cancelCivilianContact(run);
  if(contact.phase!=="contact")return;
  if(distance(run.p,contact.stand)>CIVILIAN_CONTACT.tolerance)return cancelCivilianContact(run);
  contact.age++;
  if(!contact.committed&&contact.age>=CIVILIAN_CONTACT.commitAge){
    if(!commit(contact))return cancelCivilianContact(run);
    contact.committed=true;
  }
  if(contact.age>=CIVILIAN_CONTACT.ticks)cancelCivilianContact(run);
}
export function validCivilianContact(run,target,routeClear){
  const c=run.civilianContact;if(c===null)return true;
  if(!c||typeof c!=="object"||Array.isArray(c)||!civilianContactEligible(run))return false;
  if(Object.keys(c).sort().join()!=="age,anchor,before,committed,heading,kind,origin,phase,stand,started,targetId")return false;
  if(!["door","panel","pickup"].includes(c.kind)||typeof c.targetId!=="string"||c.targetId.length<1||c.targetId.length>80||!["approach","contact"].includes(c.phase)||typeof c.before!=="boolean"||typeof c.committed!=="boolean")return false;
  if(![c.origin,c.stand,c.anchor].every(p=>point(p)&&Object.keys(p).sort().join()==="x,y")||!Number.isSafeInteger(c.started)||c.started<0||c.started>run.tick||!Number.isSafeInteger(c.age)||c.age<0||c.age>=CIVILIAN_CONTACT.ticks||!Number.isFinite(c.heading)||c.heading<0||c.heading>Math.PI*7/4||Math.abs(c.heading/(Math.PI/4)-Math.round(c.heading/(Math.PI/4)))>1e-8)return false;
  if(c.kind!=="door"&&c.before||c.age>run.tick-c.started+1)return false;
  if(distance(c.origin,c.stand)>CIVILIAN_CONTACT.maxApproach||!targetMatches(c,target)||!routeClear(run.p,c.stand))return false;
  const action=c.kind==="pickup"?"pickup":"door",offset=CIVILIAN_CONTACT_OFFSETS[action][directions[Math.round(c.heading/(Math.PI/4))]];
  if(distance({x:c.stand.x+offset[0],y:c.stand.y+offset[1]},c.anchor)>CIVILIAN_CONTACT.tolerance)return false;
  if(c.phase==="approach")return c.age===0&&!c.committed&&run.tick-c.started<=CIVILIAN_CONTACT.maxApproachTicks&&distance(run.p,c.origin)+distance(run.p,c.stand)<=CIVILIAN_CONTACT.maxApproach+.1;
  return run.tick-c.started-c.age<=CIVILIAN_CONTACT.maxApproachTicks&&distance(run.p,c.stand)<=CIVILIAN_CONTACT.tolerance&&c.committed===(c.age>=CIVILIAN_CONTACT.commitAge);
}
