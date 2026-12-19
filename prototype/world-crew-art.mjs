// Les deux couches originales conservent leurs pivots. Le bassin suit la
// direction mesurée entre deux positions, le torse garde la visée simulée.
import {marineLayers,marineLegImage,marineTorsoImage,drawMarine} from "./marine.mjs";
const poses=new WeakMap(),TURN=Math.PI*2;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const lerpAngle=(a,b,t)=>a+wrap(b-a)*Math.min(1,t);
export function crewPose(m,s,reduced){
  const down=m.hp===0,age=s.time-m.shotAt;
  const walk=m.moving&&!down&&!reduced;
  const moving=walk&&m.role;
  const previous=poses.get(m);
  const dt=previous?s.time-previous.time:Infinity;
  const continuous=!reduced&&dt>=0&&dt<.2&&previous.zone===s.zone&&
    (previous.x-m.x)**2+(previous.y-m.y)**2<4;
  let travel=m.travelHeading??m.heading;
  if(moving&&continuous){
    const dx=m.x-previous.x,dy=m.y-previous.y;
    travel=dx*dx+dy*dy>.000001?Math.atan2(dy,dx):previous.travel;
  }
  // Ne pas tourner le torse avec les jambes pendant la salve d’un allié.
  const sight=!!m.role&&age>=0&&age<.18&&!down&&!reduced;
  const heading=sight?Math.atan2(m.aimY-m.y,m.aimX-m.x):m.heading;
  const pose=previous??{};
  // Le transfert d'appui est dans le repère du corps. Un virage charge le
  // pied extérieur, une marche à reculons garde le poids vers les talons.
  const change=continuous&&dt>0?wrap(heading-previous.heading)/dt:0;
  const lean=walk?Math.max(-1,Math.min(1,change*.13)):0;
  const balance=continuous?1-Math.exp(-dt*13):1;
  pose.bank=continuous?previous.bank+(lean-previous.bank)*balance:0;
  pose.drive=continuous?previous.drive+(Number(!!walk)-previous.drive)*balance:Number(!!walk);
  pose.heading=continuous&&m.role&&!sight?lerpAngle(previous.heading,heading,dt*17):heading;
  pose.travel=continuous&&walk?lerpAngle(previous.travel,travel,dt*21):travel;
  pose.forward=pose.drive*Math.cos(pose.travel-pose.heading);
  pose.lateral=pose.drive*Math.sin(pose.travel-pose.heading);
  pose.down=continuous?previous.down+(Number(down)-previous.down)*Math.min(1,dt*10):Number(down);
  pose.zone=s.zone;pose.time=s.time;pose.x=m.x;pose.y=m.y;pose.walk=walk;
  poses.set(m,pose);
  return pose;
}

export function drawFieldMarine(ctx,m,s,marine,weaponId,cooldown,reduced){
  const pose=crewPose(m,s,reduced),stride=m.stride%40;
  const shooting=(m.role?m.shotAt:s.shotAt);
  const fire=!reduced&&s.time-shooting>=0&&s.time-shooting<(m.role?.08:.065);
  const state={tick:s.tick,weaponId,p:{
    x:0,y:0,r:8,marineHeading:pose.heading,marineTravelHeading:pose.travel,marineStride:stride,
    marineLastStep:pose.walk?s.tick:-1,marineLastShot:fire?s.tick:-1,cooldown
  }};
  const layers=marineLayers(state);
  const legs=marineLegImage(marine,layers.legs),torso=marineTorsoImage(marine,layers.torso);
  ctx.save();
  if(!m.role&&s.hurt>.45)ctx.globalAlpha=reduced?.83:.79+.12*Math.cos((s.hurt-.45)*22);
  if(legs?.complete&&legs.naturalWidth&&torso?.complete&&torso.naturalWidth){
    const phase=stride*TURN/40;
    const cross=pose.walk?Math.sin(phase):0;
    const breath=reduced||pose.walk||pose.down>.05?0:.016*Math.sin(s.time*2.7+(m.role?.76:0));
    const pitch=(fire?-.051:0)+(pose.walk?.033*Math.sin(phase*2):breath);
    ctx.save();ctx.rotate(layers.legAngle);
    ctx.translate(-.37*pose.down,0);ctx.rotate(-.27*pose.down);
    ctx.translate(-.026*pose.forward,-.047*pose.lateral);
    ctx.drawImage(legs,-1.456,-1.456,2.912,2.912);ctx.restore();
    ctx.rotate(layers.torsoAngle);
    ctx.translate(.22*pose.down+pitch+.069*pose.forward,.042*cross+.094*pose.lateral+.071*pose.bank);
    ctx.rotate(.32*pose.down);
    ctx.drawImage(torso,-1.456,-1.456,2.912,2.912);
  }else if(legs&&torso){
    ctx.scale(.052,.052);drawMarine(ctx,state,marine);
  }
  ctx.restore();
  return layers.torsoAngle;
}
