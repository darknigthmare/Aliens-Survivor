import {warriorImpact,WARRIOR_PARTS} from "./warrior-trauma.mjs";
import {WARRIOR_REACTION_ATLAS,WARRIOR_NEUTRAL_ATLAS} from "./warrior-reaction-atlas.mjs";
import {constrainedWarriorStage} from './warrior-clearance.mjs';
export const WARRIOR_REACTION_LIMITS=Object.freeze({images:128,bytes:32*1024*1024});
export const warriorReactionStage=age=>!Number.isFinite(age)||age<0||age>=12?null:age<3?0:age<8?1:2;
const directions=["east","southeast","south","southwest","west","northwest","north","northeast"];
const cache=new Map();let bank,generation=0,warmBatches=0;
const poses=['prowl_a','prowl_b','prowl_c','claw_ready','claw_strike','claw_sweep','claw_retract','claw_settle','claw_lift'];
const warmFrames=Array.from({length:72},()=>({tick:null,generation:-1}));
function sources(){
  if(bank)return bank;
  const result={};
  for(const part of ["leftArm","rightArm","leftLeg","rightLeg","tail"]){result[part]={};
    for(const pose of ["prowl_a","prowl_b","prowl_c","claw_ready","claw_strike","claw_sweep","claw_retract","claw_settle","claw_lift"]){result[part][pose]={};
      for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"])
        result[part][pose][direction]=String(new URL(`../assets/enemies/xeno_warrior/aliens_1986/reactions/v150/${part}/${pose}/${direction}.webp`,import.meta.url));
    }
  }
  result.neutral={};
  for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"])
    result.neutral[direction]=String(new URL(`../assets/enemies/xeno_warrior/aliens_1986/reactions/v150/neutral/${direction}.webp`,import.meta.url));
  return bank=result;
}
function drop(key){cache.get(key)?.image.removeAttribute?.('src');cache.delete(key);generation++}
export function clearWarriorReactions(){for(const key of cache.keys())drop(key);generation++}
export function warriorReactionMetrics(){return {images:cache.size,estimatedPixelBytes:[...cache.values()].reduce((sum,x)=>sum+x.bytes,0),imageLimit:WARRIOR_REACTION_LIMITS.images,byteLimit:WARRIOR_REACTION_LIMITS.bytes,warmBatches}}
function demand(url,info){
  if(typeof Image==='undefined')return null;
  let item=cache.get(url);if(item){cache.delete(url);cache.set(url,item);return item}
  const image=new Image();item={image,info,bytes:info.width*info.height*4};cache.set(url,item);image.src=url;
  while(cache.size>WARRIOR_REACTION_LIMITS.images||warriorReactionMetrics().estimatedPixelBytes>WARRIOR_REACTION_LIMITS.bytes)drop(cache.keys().next().value);
  return item;
}
export function warmWarriorReaction(part,pose,heading){
  if(!WARRIOR_PARTS.includes(part)||typeof Image==='undefined')return null;
  const direction=directions[((Math.round((Number.isFinite(heading)?heading:0)/(Math.PI/4))%8)+8)%8],info=WARRIOR_REACTION_ATLAS[part]?.[pose]?.[direction];if(!info)return null;
  return demand(sources()[part][pose][direction],info);
}
export function warmVisibleWarriorReaction(pose,heading,tick){
  const p=poses.indexOf(pose);if(p<0||!Number.isFinite(tick))return;
  const direction=((Math.round((Number.isFinite(heading)?heading:0)/(Math.PI/4))%8)+8)%8,stamp=warmFrames[p*8+direction];
  if(stamp.tick===tick&&stamp.generation===generation)return;
  for(const part of ['leftArm','rightArm','tail'])warmWarriorReaction(part,pose,heading);
  stamp.tick=tick;stamp.generation=generation;warmBatches++;
}
function drawFrame(g,art,frame){
  if(!frame||!art.image.complete||!art.image.naturalWidth)return false;
  g.drawImage(art.image,frame.sx,frame.sy,frame.sw,frame.sh,-36+frame.dx*72/256,-72*430/512+frame.dy*72/256,frame.sw*72/256,frame.sh*72/256);return true;
}
export function drawWarriorReactionFrame(g,part,pose,heading,phase){const art=warmWarriorReaction(part,pose,heading);return !!art&&drawFrame(g,art,art.info.frames[phase])}
export function drawWarriorNeutral(g,pose,heading){
  const direction=directions[((Math.round((Number.isFinite(heading)?heading:0)/(Math.PI/4))%8)+8)%8],info=WARRIOR_NEUTRAL_ATLAS[direction];
  const art=demand(sources().neutral[direction],info);return !!art&&drawFrame(g,art,info.frames.find(f=>f.pose===pose));
}
export function drawWarriorReaction(g,enemy,pose,tick,reduced=false,environment=null){
  if(reduced)return false;
  const hit=warriorImpact(enemy.visualSource??enemy,tick);if(!hit||hit.cut)return false;
  let phase=warriorReactionStage(tick-hit.at);if(phase===null)return false;
  phase=constrainedWarriorStage(enemy,hit.part,pose,phase,environment);if(phase===null)return false;
  return drawWarriorReactionFrame(g,hit.part,pose,enemy.motion.heading,phase);
}
