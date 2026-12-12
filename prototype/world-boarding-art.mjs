// ORI — raccord visuel entre les deux positions déjà validées par le moteur.
// Les observations sont propres à la partie affichée, jamais enregistrées.
import {VEHICLE_TYPES} from "./world-vehicles.mjs";
import {drawMarine} from "./marine.mjs";
import {drawPassenger} from "./world-civilian-art.mjs";

const observations=new WeakMap();
const mix=(a,b,t)=>a+(b-a)*t;
function ease(n){
  const t=Math.max(0,Math.min(1,n));
  return t*t*(3-2*t);
}
function remember(h,person){
  let at=h.people.get(person);
  if(!at){at={};h.people.set(person,at);}
  at.x=person.x;at.y=person.y;at.zone=person.zone;at.aboard=person.aboard;
}

// Choisir un seuil sur la face du châssis la plus proche. Les coordonnées sont
// locales au véhicule, y compris si le joueur amorce déjà une manœuvre.
export function boardingGate(v,ground){
  const {length,width}=VEHICLE_TYPES[v.kind];
  const c=Math.cos(v.heading),d=Math.sin(v.heading);
  const dx=ground.x-v.x,dy=ground.y-v.y;
  const x=dx*c+dy*d,y=dy*c-dx*d;
  if(v.kind==="loader")return {x:-.31,y:0,angle:Math.atan2(y,x)};
  if(Math.abs(x)*width>Math.abs(y)*length)
    return {x:Math.sign(x)*length*.46,y:0,angle:x<0?Math.PI:0};
  const side=Math.sign(y)||1;
  return {x:Math.max(-length*.31,Math.min(length*.31,x)),y:side*width*.43,angle:side*Math.PI/2};
}

function change(s,h,v,enter){
  const end=enter?h.player:s.player;
  const gate=boardingGate(v,end),riders=new Map();
  for(const [person,at] of h.people){
    if(at.zone!==s.zone||person.zone!==s.zone||at.aboard===person.aboard||person.aboard!==enter)continue;
    const position=enter?at:person;
    riders.set(person,{x:position.x,y:position.y});
  }
  return {v,enter,gate,riders,x:end.x,y:end.y,from:h.camera,start:s.time,duration:enter?.58:.48};
}
export function boardingFrame(s,c,reduced=false){
  let h=observations.get(s);
  if(reduced||s.result!=="playing"){
    if(h)observations.delete(s);
    return null;
  }
  if(!h||s.zone!==h.zone||s.time<h.time||s.time-h.time>.75){
    h={zone:s.zone,seat:s.seat,people:new Map(),player:{},transition:null};
    observations.set(s,h);
  }
  if(h.seat!==s.seat){
    const enter=s.seat!==-1,v=s.vehicles[enter?s.seat:h.seat];
    h.transition=v&&v.zone===s.zone?change(s,h,v,enter):null;
  }
  h.seat=s.seat;h.time=s.time;h.player.x=s.player.x;h.player.y=s.player.y;
  for(const m of s.squad?.members??[])remember(h,m);
  for(const p of s.civilians??[])remember(h,p);
  let tr=h.transition;
  if(tr){
    const t=(s.time-tr.start)/tr.duration;
    // Le tir ou le déplacement à pied reprend la priorité immédiatement.
    if(t>=1||tr.v.airborne||Math.abs(tr.v.speed)>3||s.shotAt>tr.start||!tr.enter&&s.player.moving){
      h.transition=tr=null;
    }else{
      tr.t=t;tr.open=ease(t*4)*ease((1-t)*5);
      const progress=ease(t),start=tr.from;
      const scale=mix(start.scale,c.scale,progress);
      const cx=mix(start.x+start.w/2,c.x+c.w/2,progress);
      const cy=mix(start.y+start.h/2,c.y+c.h/2,progress);
      c.w*=c.scale/scale;c.h*=c.scale/scale;c.scale=scale;
      c.x=cx-c.w/2;c.y=cy-c.h/2;
    }
  }
  h.camera=c;
  return tr;
}

function threshold(ctx,tr,heading){
  const {v,open}=tr,loader=v.kind==="loader";
  ctx.save();ctx.rotate(heading);
  const span=loader?.6:v.kind==="apc"?1.13:1.55;
  ctx.scale(span,span);
  // Marches sur vérins, rainures antidérapantes et deux feux de position.
  const len=open*(loader?.72:1.18);
  ctx.fillStyle="#091518";ctx.fillRect(-.3,-.88,len+.37,1.76);
  ctx.fillStyle="#514f43";ctx.fillRect(0,-.8,len,1.6);
  ctx.fillStyle="#8f9587";
  for(let i=0;i<4;i++)ctx.fillRect((i+.35)*len/4,-.72,.1*len,1.44);
  for(const sign of [-1,1]){
    ctx.fillStyle="#c69f58";ctx.fillRect(-.28,sign*.77-.065,len+.4,.13);
    ctx.fillStyle=tr.enter?"#aff8ce":"#ffdc87";ctx.fillRect(len-.09,sign*.77-.085,.2,.17);
    ctx.fillStyle="#7d8c84";
    ctx.fillRect(-.34,sign>0?open*.71:-.75,.41,.75-open*.71);
  }
  ctx.restore();
}

function passenger(ctx,marine,p,target,progress,lead=false){
  const {x,y}=p;
  const alpha=1-ease((progress-.64)/.31);
  if(alpha<.01)return;
  const t=ease(progress),heading=Math.atan2(-y,-x)+(target.enter?0:Math.PI);
  const stride=(t*Math.hypot(x,y)*22)%40;
  ctx.save();ctx.translate(x*(1-t),y*(1-t));
  ctx.globalAlpha=alpha;
  if(p.person?.state){
    drawPassenger(ctx,p.person,heading,stride);
  }else{
    ctx.fillStyle="#08171ab0";ctx.beginPath();ctx.ellipse(.08,.14,.67,.47,heading,0,Math.PI*2);ctx.fill();
    if(lead){
      ctx.strokeStyle="#c2f59e";ctx.lineWidth=.092;
      ctx.beginPath();ctx.arc(0,0,.91,heading+.3,heading+Math.PI*2-.3);ctx.stroke();
    }
    ctx.scale(.052,.052);
    const step=marine.legs["walk_"+Math.floor(stride/5)];
    drawMarine(ctx,{tick:1,weaponId:"unarmed",p:{x:0,y:0,r:8,marineHeading:heading,
      marineTravelHeading:heading,marineStride:stride,marineLastStep:step?1:-1,marineLastShot:-1}},marine);
  }
  ctx.restore();
}

export function drawBoarding(ctx,tr,marine){
  const {gate,v,enter,t}=tr,c=Math.cos(v.heading),d=Math.sin(v.heading);
  const x=v.x+gate.x*c-gate.y*d,y=v.y+gate.x*d+gate.y*c;
  ctx.save();ctx.translate(x,y);
  if(tr.open>.01)threshold(ctx,tr,v.heading+gate.angle);
  let i=0;
  for(const [person,at] of tr.riders){
    const time=(t-.025*i++)/.79;
    passenger(ctx,marine,{x:at.x-x,y:at.y-y,person},tr,enter?time:1-time);
  }
  const phase=(t-.1)/.83;
  passenger(ctx,marine,{x:tr.x-x,y:tr.y-y},tr,enter?phase:1-phase,true);
  ctx.restore();
}
