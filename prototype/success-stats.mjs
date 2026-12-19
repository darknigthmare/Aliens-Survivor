// ORI technical interpretation of bible22 §4. These are run observations,
// never reconstructed from elapsed time, egg totals or past door interactions.
import {INCENDIARY_WEAPONS} from './franchise-arsenal.mjs';
import {usesDoorPressure} from './door-pressure.mjs';

export const SAS_DEFENSE=Object.freeze({ticks:3600,playerRadius:72,threatRadius:224});
const incendiary=new Set(INCENDIARY_WEAPONS);
export const isIncendiarySource=weaponId=>incendiary.has(weaponId);
export const newSasDefense=()=>({doorId:null,ticks:0,bestTicks:0});
export function resetSasDefense(s){
  if(s.sasDefense){s.sasDefense.doorId=null;s.sasDefense.ticks=0;}
}
const center=d=>({x:(d.x+d.w/2)*32,y:(d.y+d.h/2)*32});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mobileThreat=(s,e)=>!e.dead && e.hp>0 && e.speed>0 && e.damage>0 &&
  (e.stunUntil??0)<=s.tick && !(e.motion?.phase==='stunned' && e.motion.until>s.tick);

export function defendingSas(s,defs,visible){
  if(!usesDoorPressure(s.missionId) || s.p.hp<=0 || s.state==='dead')return null;
  const eligible=d=>{
    const point=center(d);
    return distance(s.p,point)<=SAS_DEFENSE.playerRadius && s.enemies.some(e=>
      mobileThreat(s,e) && distance(e,point)<=SAS_DEFENSE.threatRadius && visible(s.p,e));
  };
  const current=defs.find(d=>d.id===s.sasDefense?.doorId);
  return current && eligible(current)?current:defs.find(eligible)??null;
}

export function stepSasDefense(s,defs,visible,advance=true){
  if(!s.sasDefense || s.paused)return;
  const held=s.sasDefense,door=defendingSas(s,defs,visible);
  if(!door){resetSasDefense(s);return;}
  if(!advance || s.state!=='run'){
    if(door.id!==held.doorId){held.doorId=null;held.ticks=0;}
    return;
  }
  held.ticks=door.id===held.doorId?Math.min(SAS_DEFENSE.ticks,held.ticks+1):1;
  held.doorId=door.id;held.bestTicks=Math.max(held.bestTicks,held.ticks);
}

export function validSasDefense(value,defs,tick){
  return Number.isSafeInteger(tick) && tick>=0 && value!==null && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).sort().join()==='bestTicks,doorId,ticks' &&
    Number.isSafeInteger(value.ticks) && value.ticks>=0 && value.ticks<=SAS_DEFENSE.ticks &&
    Number.isSafeInteger(value.bestTicks) && value.bestTicks>=value.ticks && value.bestTicks<=SAS_DEFENSE.ticks && value.bestTicks<=tick &&
    (value.ticks===0?value.doorId===null:defs.some(d=>d.id===value.doorId));
}

export function sasDefenseStatus(s){
  const held=s.sasDefense??newSasDefense(),complete=held.bestTicks===SAS_DEFENSE.ticks;
  return {available:usesDoorPressure(s.missionId),doorId:held.doorId,ticks:held.ticks,bestTicks:held.bestTicks,
    seconds:Math.floor(held.ticks/60),remaining:Math.ceil((SAS_DEFENSE.ticks-held.ticks)/60),
    progress:held.ticks/SAS_DEFENSE.ticks,complete};
}
