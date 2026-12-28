// ORI handoffs use simulation time and one previous pose per live member.
// No combat or save field is written. Cold loads reconstruct the current task.
import {magazine,reloadTime} from "./world-ammo.mjs";
import {TEAM_RELOAD_PROFILES,teamReloadFrame,teamReloadPose} from "./world-team-reload.mjs";
import {solveReloadArm} from "./marine-reload-rig.mjs";
import {stretcherCarrierPose,stretcherHandles,loweringStretcher} from "./world-stretcher-pose.mjs";

const pixel=2.912/512,clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>(x=clamp(x))*x*(3-2*x);
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const span=(t,a,b)=>ease((t-a)/(b-a));
const rotate=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];
const angleMix=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const itemMix=(a,b,t)=>({position:mix(a.position,b.position,t),angle:angleMix(a.angle,b.angle,t)});
const onItem=(item,point,pivot)=>rotate(point.map((v,i)=>v-pivot[i]),item.angle).map((v,i)=>v+item.position[i]);
let histories=new WeakMap();
export const clearTeamTransitions=()=>{histories=new WeakMap()};
export const TEAM_TRANSITION_LIMITS=Object.freeze({historyPosesPerMember:1,squadMembers:6,duration:.24,additionalImageSurfaces:0});

export function teamTransitionState(m,s){
  if(!TEAM_RELOAD_PROFILES[m.role]||!m.recruited||!m.hp||m.aboard||s.career?.roster?.[m.id]?.lost||s.stretcher?.patient===m.id||s.result!=="playing")return null;
  const b=s.stretcher,carrier=b?.carriers.includes(m.id);
  if(carrier&&(["stabilize","carry","handoff"].includes(b.phase)||loweringStretcher(b)))return "carry";
  if(carrier&&b.phase==="approach")return "approach";
  if(teamReloadFrame(m,s)?.active)return "reload";
  if(s.time-m.shotAt>=0&&s.time-m.shotAt<.18-1e-9)return "fire";
  if(m.moving)return "run";
  return ["cover","guard"].includes(m.task?.order??s.squad?.order)?"cover":"idle";
}
function record(m,s,state,reduced,item){
  let r=histories.get(m);
  let changed=false;
  if(!r||r.zone!==s.zone||s.time<r.time||s.time-r.time>1||Math.hypot(m.x-r.x,m.y-r.y)>4){r={state,at:s.time,from:null,motion:null,pose:null};histories.set(m,r)}
  if(r.state!==state||r.reduced!==reduced||r.item!==item){
    let at=s.time;const clip=magazine(s,m);
    if(state==="fire")at=m.shotAt;
    else if(state==="reload"&&clip?.reload&&r.clipReload>0&&!["carry","approach"].includes(r.state))at=s.time-(reloadTime(m)-clip.reload)+.12;
    else if(r.state==="fire"&&!["carry","approach"].includes(state))at=(r.shotAt??m.shotAt)+.18;
    else if(r.item!==item&&m.role==="scout"&&r.state===state)at=m.shotAt+.35;
    r.from=r.pose;r.fromMotion=r.motion;r.previous=r.state;r.state=state;r.at=Math.max(r.time??s.time,Math.min(s.time,at));changed=true;
  }
  if(changed||r.duration===undefined){
    const raw=teamReloadFrame(m,s),untilGrip=raw?(TEAM_RELOAD_PROFILES[m.role].times[0]-raw.progress)*reloadTime(m)+(s.time-r.at):0;
    r.duration=state==="reload"?untilGrip>0?Math.max(.035,Math.min(.24,untilGrip)):Math.max(.06,Math.min(.24,(magazine(s,m)?.reload??.8)*.6)):state==="fire"?.14:.24;
  }
  if(reduced){r.from=null;r.fromMotion=null}
  r.zone=s.zone;r.time=s.time;r.x=m.x;r.y=m.y;r.reduced=reduced;r.item=item;r.shotAt=m.shotAt;r.clipReload=magazine(s,m)?.reload??0;return r;
}
function grips(m,s,heading,offset,lift){
  const b=s.stretcher,u=Math.cos(b.heading),v=Math.sin(b.heading),end=(m.x-b.x)*u+(m.y-b.y)*v>0?1:-1;
  return stretcherHandles(b,end,lift).map(p=>{
    const local=rotate([p[0]-m.x,p[1]-m.y],-heading);return local.map((value,i)=>256+(value-offset[i])/pixel);
  });
}

// heading and offset describe the same torso matrix used by drawFieldMarine.
// The carry targets are converted from the actual two world-space handles.
export function teamTransitionFrame(m,s,reduced=false,options={}){
  const state=teamTransitionState(m,s);if(!state){histories.delete(m);return null}
  const raw=teamReloadFrame(m,s,reduced),clip=magazine(s,m),profile=TEAM_RELOAD_PROFILES[m.role];
  const tracker=state!=="reload"&&state!=="fire"&&m.role==="scout"&&state!=="carry"&&state!=="approach"&&s.time-m.shotAt>=.35-1e-9;
  const pose=raw??teamReloadPose(m.role,0,reduced),r=record(m,s,state,reduced,tracker?"tracker":"weapon");
  const progress=r.from?clamp((s.time-r.at)/r.duration):1,t=ease(progress),motion={};
  for(const key of ["pitch","sway","roll","rock"]){const target=reduced?0:options.motion?.[key]??0;motion[key]=r.fromMotion?r.fromMotion[key]+(target-r.fromMotion[key])*t:target}
  r.motion=motion;
  const bodyRoll=options.bodyRoll??0,heading=(options.heading??m.heading)+motion.roll+bodyRoll;
  const offset=rotate([(options.offset?.[0]??0)+motion.pitch,(options.offset?.[1]??0)+motion.sway],-bodyRoll);
  const rifle=profile.weapon==="weapon_m41a",pivot=rifle?[407,250]:[419,242],stock=rifle?[431,266]:[421,249],workingGrip=rifle?[389,273]:[404,262];
  const holder=state==="carry"||state==="approach"?null:tracker?"tracker":"weapon";
  const stowed={position:[300,305],angle:rifle?1.28:1.45};
  const items={weapon:holder==="weapon"?{position:[pivot[0],pivot[1]+(state==="run"?12:state==="cover"?-3:0)],angle:state==="run"?.13:state==="cover"?-.025:0}:stowed,
    tracker:{position:tracker?[418,257]:[273,310],angle:tracker?(state==="run"?.10:0):.10}};
  const targetHolding=holder==="tracker"?onItem(items.tracker,[7,3],[0,0]):onItem(items.weapon,stock,pivot);
  let targetWorking=state==="reload"?pose.working.hand:holder==="tracker"?onItem(items.tracker,[-8,10],[0,0]):onItem(items.weapon,workingGrip,pivot);
  const handling=state==="carry"?stretcherCarrierPose(m,s,reduced):null;
  if(state==="carry"){const hands=grips(m,s,heading,offset,handling.lift);targetHolding.splice(0,2,...mix([312,301],hands[0],handling.grip));targetWorking=mix([289,307],hands[1],handling.grip)}
  else if(state==="approach"){targetHolding.splice(0,2,312,301);targetWorking=[289,307]}
  const from=r.from;let holding=targetHolding,working=targetWorking,coupled=holder;
  if(from){
    if(from.holder===holder){for(const key of ["weapon","tracker"])items[key]=itemMix(from.items[key],items[key],t);holding=holder==="weapon"?onItem(items.weapon,stock,pivot):holder==="tracker"?onItem(items.tracker,[7,3],[0,0]):mix(from.holding.hand,targetHolding,t)}
    else{
      // Stow the held item, reach the next grip, then lift. The hand switches
      // attachment only at the shared endpoint of those geometric paths.
      const old=from.holder,next=holder;
      for(const key of ["weapon","tracker"]){const f=key===old?span(progress,0,.35):key===next?span(progress,.65,1):t;items[key]=itemMix(from.items[key],items[key],f)}
      const oldGrip=old==="weapon"?onItem(items.weapon,stock,pivot):old==="tracker"?onItem(items.tracker,[7,3],[0,0]):from.holding.hand;
      const newGrip=next==="weapon"?onItem(items.weapon,stock,pivot):next==="tracker"?onItem(items.tracker,[7,3],[0,0]):targetHolding;
      if(progress<.35&&old){holding=oldGrip;coupled=old}
      else if(progress<.65&&next){holding=mix(oldGrip,newGrip,span(progress,.35,.65));coupled=null}
      else{holding=next?newGrip:mix(oldGrip,targetHolding,span(progress,.35,1));coupled=next}
    }
    working=mix(from.working.hand,targetWorking,t);
  }
  const held=state==="reload"&&pose.magazine.visible&&!pose.magazine.attached;
  const oldHeld=!!(from?.magazine.visible&&from.magazine.held),pouchGrip=[profile.pouch[0],profile.pouch[1]+pose.magazine.length*.48];
  let visible=state==="reload"?pose.magazine.visible:!clip?.reload,magHeld=held;
  if(from&&oldHeld!==held){
    if(oldHeld){working=progress<.35?mix(from.working.hand,pouchGrip,span(progress,0,.35)):mix(pouchGrip,targetWorking,span(progress,.35,1));magHeld=progress<.35;visible=magHeld||visible}
    else if(held){working=progress<.35?mix(from.working.hand,pouchGrip,span(progress,0,.35)):mix(pouchGrip,targetWorking,span(progress,.35,1));visible=progress>=.35;magHeld=visible}
  }
  const mag={...pose.magazine,held:magHeld,visible};
  if(magHeld){mag.top=[working[0]+Math.sin(mag.angle)*mag.length*.48,working[1]-Math.cos(mag.angle)*mag.length*.48]}
  else if(state!=="reload"){mag.top=onItem(items.weapon,pose.magazine.top,pivot);mag.angle+=items.weapon.angle}
  mag.grip=[mag.top[0]-Math.sin(mag.angle)*mag.length*.48,mag.top[1]+Math.cos(mag.angle)*mag.length*.48];
  if(m.shotAt!==r.eventShot){r.eventShot=m.shotAt;r.pendingShot=m.shotAt>=0&&s.time-m.shotAt<.3?m.shotAt:null}
  if(r.pendingShot!==null&&r.pendingShot!==undefined&&s.time-r.pendingShot>.3)r.pendingShot=null;
  if(state==="carry"||state==="approach"){r.pendingShot=null;r.flashAt=null}
  if(r.pendingShot!==null&&r.pendingShot!==undefined&&coupled==="weapon"&&distanceReady(items.weapon,rifle?{position:[407,250],angle:0}:{position:[419,242],angle:0})){
    r.flashAt=s.time;r.pendingShot=null;
  }
  const frame={...pose,active:true,reloading:state==="reload",state,mode:clip?"limited":"classic",spares:clip?.spares??null,
    reserveVisible:raw?.reserveVisible??clip?.spares??null,items,holder:coupled,
    holding:solveReloadArm([306,216],holding,-1,72,72),working:solveReloadArm([303,281],working,1,72,72),magazine:mag,
    weaponTransform:{...items.weapon,pivot},trackerTransform:m.role==="scout"?items.tracker:null,
    heading,offset,motion,handling,fire:!reduced&&coupled==="weapon"&&r.flashAt!==null&&r.flashAt!==undefined&&s.time-r.flashAt<.08,
    muzzle:onItem(items.weapon,rifle?[493,247]:[450,240],pivot),transition:{from:r.previous??state,to:state,progress,duration:r.duration,cold:!from}};
  if(from&&progress<.35)frame.reserveVisible=from.reserveVisible;
  r.pose=frame;return frame;
}
function distanceReady(item,ready){return Math.hypot(item.position[0]-ready.position[0],item.position[1]-ready.position[1])<5&&Math.abs(Math.atan2(Math.sin(item.angle),Math.cos(item.angle)))<.08}
