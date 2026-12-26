import {NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";

export const WARRIOR_PARTS=Object.freeze(["leftArm","rightArm","leftLeg","rightLeg","tail"]);
export const WARRIOR_TRAUMA=Object.freeze({minimumSeverDamage:6,impactTicks:12,flightTicks:26,imageLimit:48,imageBytes:32*1024*1024});
const impacts=new WeakMap();
const ballistic=new Set(["weapon_m41a","weapon_m56","weapon_pistol","weapon_grenades","weapon_sentry","weapon_mines","weapon_apc_support","weapon_f44aa",
  ...Object.keys(NEW_WEAPON_DEFS).filter(id=>["spread","pierce","burst","rocket"].includes(NEW_WEAPON_DEFS[id].pattern))]);
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);

// Original cosmetic entry sectors, not per-limb hitboxes or damage modifiers.
export function warriorHitPart(enemy,source,point){
  const heading=enemy.motion?.heading??enemy.heading??0,c=Math.cos(heading),s=Math.sin(heading);
  const dx=source.x-enemy.x,dy=source.y-enemy.y,length=Math.hypot(dx,dy);
  const identity=Number.isSafeInteger(enemy.id)?enemy.id:0;
  if(length<.001)return WARRIOR_PARTS[Math.abs(identity)%5];
  const front=(dx*c+dy*s)/length,side=(-dx*s+dy*c)/length;
  if(front<-.55)return "tail";
  const px=finitePoint(point)?point.x-enemy.x:dx,py=finitePoint(point)?point.y-enemy.y:dy;
  const lateral=-px*s+py*c;
  const left=Math.abs(lateral)>.1?lateral<0:Math.abs(side)>.1?side<0:identity%2===0;
  const suffix=Math.abs(side)>.72&&px*c+py*s<0?"Leg":"Arm";
  return (left?"left":"right")+suffix;
}
export function recordWarriorImpact(run,enemy,amount,source,weapon,point){
  if((enemy.type??enemy.kind)!=="warrior"||!Number.isSafeInteger(run.tick)||run.tick<0||!finitePoint(source)||!Number.isFinite(amount)||amount<=0||!ballistic.has(weapon))return null;
  const dx=enemy.x-source.x,dy=enemy.y-source.y;
  const hit={at:run.tick,part:warriorHitPart(enemy,source,point),angle:Math.hypot(dx,dy)>.001?Math.atan2(dy,dx):enemy.motion?.heading??enemy.heading??0,
    cut:amount>=enemy.hp&&amount>=WARRIOR_TRAUMA.minimumSeverDamage&&ballistic.has(weapon)};
  impacts.set(enemy,hit);return hit;
}
export function warriorImpact(enemy,tick){
  const hit=impacts.get(enemy),age=hit?tick-hit.at:-1;
  return age>=0&&age<WARRIOR_TRAUMA.impactTicks?hit:null;
}
export function validWarriorSever(value){
  return value&&typeof value==="object"&&!Array.isArray(value)&&Object.keys(value).sort().join() === "angle,part"&&
    WARRIOR_PARTS.includes(value.part)&&Number.isFinite(value.angle)&&Math.abs(value.angle)<=Math.PI;
}
export function warriorPieceFlight(body,age,reduced=false){
  const t=reduced?1:Math.max(0,Math.min(1,age/WARRIOR_TRAUMA.flightTicks));
  const distance=(body.sever?.part==="tail"?24:18)*(1-Math.pow(1-t,3));
  const angle=body.sever?.angle??0;
  return {x:Math.cos(angle)*distance,y:Math.sin(angle)*distance,
    height:reduced?0:Math.sin(t*Math.PI)*9,spin:reduced?0:(body.id%2?1:-1)*Math.sin(t*Math.PI)*.65,progress:t,grounded:t===1};
}
