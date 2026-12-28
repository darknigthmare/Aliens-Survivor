// Cosmetic cues only: core can import this module without any renderer/assets.
export const CIVILIAN_ACTION_TICKS=42;
export const CIVILIAN_ACTION_FRAMES=Object.freeze([0,5,11,18,26,34,41]);
const cues=new WeakMap();
const eligible=run=>(run.crewId||"marine")==="marine"&&["weapon_nostromo_incinerator","weapon_cattle_prod"].includes(run.weaponId);
const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export function recordCivilianInteraction(run,kind,target){
  if(!eligible(run)||!["door","pickup","panel","protect"].includes(kind)||!point(run.p)||!point(target)||!Number.isFinite(run.tick)||run.p.marineLastStep===run.tick||run.p.marineLastShot>=0&&run.tick-run.p.marineLastShot<7)return false;
  if(Object.hasOwn(run,"civilianContact"))run.civilianContact=null;
  const dx=target.x-run.p.x,dy=target.y-run.p.y;
  cues.set(run,{kind:kind==="panel"?"door":kind,at:run.tick,heading:Math.hypot(dx,dy)>.001?Math.atan2(dy,dx):run.p.marineHeading,x:run.p.x,y:run.p.y});
  return true;
}
export function civilianAction(run){
  if(!eligible(run)||run.state&&run.state!=="run")return null;
  const recent=run.p.marineLastShot>=0&&run.tick-run.p.marineLastShot<7;
  if(recent||run.p.marineLastStep===run.tick)return null;
  const contact=run.civilianContact;
  if(contact?.phase==="contact")return {kind:contact.kind==="pickup"?"pickup":"door",heading:contact.heading,age:contact.age,frame:CIVILIAN_ACTION_FRAMES.findLastIndex(t=>t<=contact.age),contact:true,anchor:contact.anchor};
  const cue=cues.get(run),age=cue?run.tick-cue.at:-1;
  if(age>=0&&age<CIVILIAN_ACTION_TICKS&&run.p.marineLastStep<=cue.at&&run.p.marineLastShot<=cue.at&&Math.hypot(run.p.x-cue.x,run.p.y-cue.y)<3){
    const t=Math.max(0,(age-34)/7),turn=Math.atan2(Math.sin(run.p.marineHeading-cue.heading),Math.cos(run.p.marineHeading-cue.heading));
    return {...cue,heading:cue.heading+turn*t,age,frame:CIVILIAN_ACTION_FRAMES.findLastIndex(t=>t<=age)};
  }
  const threat=run.enemies?.find(e=>!e.dead&&Math.hypot(e.x-run.p.x,e.y-run.p.y)<78&&
    (e.type==="fr_big_chap"&&(e.rWindup>0||e.rTicks>0)||e.type==="warrior"&&["windup","recover"].includes(e.motion?.phase)&&(e.motion.phase==="windup"||e.motion.remaining>=24)));
  if(!threat)return null;
  if(threat.type==="fr_big_chap"){
    const charging=threat.rTicks>0,elapsed=charging?14-threat.rTicks:16-threat.rWindup;
    return {kind:"protect",age:elapsed,frame:charging?Math.min(6,3+Math.floor(elapsed/4)):Math.min(3,Math.floor(Math.max(0,elapsed)/4)),
      heading:Math.atan2(threat.y-run.p.y,threat.x-run.p.x)};
  }
  const recovering=threat.motion.phase==="recover",elapsed=recovering?36-threat.motion.remaining:30-threat.motion.remaining;
  return {kind:"protect",age:elapsed,frame:recovering?Math.min(6,4+Math.floor(elapsed/4)):Math.min(3,Math.floor(Math.max(0,elapsed)/8)),
    heading:Math.atan2(threat.y-run.p.y,threat.x-run.p.x)};
}
