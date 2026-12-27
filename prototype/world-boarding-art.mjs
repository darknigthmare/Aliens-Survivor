// ORI — raccord visuel entre les deux positions déjà validées par le moteur.
// Les observations sont propres à la partie affichée, jamais enregistrées.
import {VEHICLE_TYPES} from "./world-vehicles.mjs";
import {drawRampMarine} from "./world-crew-art.mjs";
import {drawPassenger} from "./world-civilian-art.mjs";
import {DROPSHIP_RAMP,dropshipRampGate,dropshipRampFoot,dropshipAccessPose,dropshipAccessDistance,dropshipRampState} from "./world-dropship-ramp.mjs";

import {transferProgress} from "./world-dropship-transfer.mjs";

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
  if(v.kind==="dropship")return dropshipRampGate();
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
  // La civière et son patient forment un seul colis. Seul le bout du trajet
  // à terre est fixe. Le seuil continue de suivre la coque mobile.
  const b=s.stretcher;
  const medical=b?.patient&&b.patient===h.patient&&(enter?b.phase==="aboard":h.aboard);
  let litter;
  if(medical){
    const {x,y,heading}=enter?h.litter:b,own=boardingGate(v,{x,y});
    const adjacent=Math.hypot(own.x-gate.x,own.y-gate.y)<1.9;
    litter={x,y,heading,patient:b.patient,gate:adjacent?gate:own};
  }
  for(const [person,at] of h.people){
    if(b?.patient&&person.id===b.patient)continue;
    if(at.zone!==s.zone||person.zone!==s.zone||at.aboard===person.aboard||person.aboard!==enter)continue;
    const position=enter?at:person;
    const own=boardingGate(v,position);
    // Deux groupes arrivant par des flancs opposés utilisent chacun leur
    // accès. Un coéquipier ne doit pas traverser tout le toit en marchant.
    const entry=v.kind!=="loader"&&Math.cos(own.angle-gate.angle)<.5?own:gate;
    riders.set(person,{x:position.x,y:position.y,gate:entry});
  }
  const approach=v.kind==="dropship"?dropshipAccessDistance(v,end):0;
  const rampDelay=v.kind==="dropship"?(1-dropshipRampState(v,{time:s.time}).rawFraction)*DROPSHIP_RAMP.duration:0;
  const duration=v.kind==="dropship"?rampDelay+Math.min(14,approach/(litter?3.2:4.5)+(DROPSHIP_RAMP.length+.85)/(litter?2.3:3.8)+.4):litter?.91:enter?.58:.48;
  return {v,enter,gate,riders,litter,x:end.x,y:end.y,from:h.camera,start:s.time,duration,rampDelay};
}
export function boardingFrame(s,c,reduced=false){
  const pending=s.dropshipTransfer;
  if(pending&&s.result==='playing'&&pending.kind!=='freight'){
    observations.delete(s);
    const v=s.vehicles[pending.vehicle],riders=new Map();
    for(const row of pending.riders){
      const person=(row.group==='squad'?s.squad?.members:s.civilians)?.find(p=>p.id===row.id);
      if(person)riders.set(person,{x:row.x,y:row.y,gate:dropshipRampGate()});
    }
    const t=pending.elapsed/pending.duration;
    if(!reduced){
      const progress=ease(t),scale=mix(pending.enter?14:7,pending.enter?7:14,progress);
      const target=pending.enter?v:pending.ground,cx=mix(c.x+c.w/2,target.x,progress),cy=mix(c.y+c.h/2,target.y,progress);
      c.w*=c.scale/scale;c.h*=c.scale/scale;c.scale=scale;c.x=cx-c.w/2;c.y=cy-c.h/2;
    }
    return {canonical:true,v,enter:pending.enter,gate:dropshipRampGate(),riders,litter:pending.litter,
      x:pending.ground.x,y:pending.ground.y,t,rampT:transferProgress(pending),open:1};
  }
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
  h.patient=s.stretcher?.patient;
  h.aboard=s.stretcher?.phase==="aboard";
  if(h.patient&&!h.aboard){
    const {x,y,heading}=s.stretcher;
    h.litter??={};Object.assign(h.litter,{x,y,heading});
  }
  for(const m of s.squad?.members??[])remember(h,m);
  for(const p of s.civilians??[])remember(h,p);
  let tr=h.transition;
  if(tr){
    const t=(s.time-tr.start)/tr.duration;
    // Le tir ou le déplacement à pied reprend la priorité immédiatement.
    if(t>=1||tr.v.airborne||tr.v.kind==="dropship"&&!tr.v.rampOpen||Math.abs(tr.v.speed)>3||s.shotAt>tr.start||!tr.enter&&s.player.moving||
       tr.litter&&tr.litter.patient!==h.patient){
      h.transition=tr=null;
    }else{
      tr.t=t;tr.open=ease(t*4)*ease((1-t)*5);
      if(tr.v.kind==="dropship")tr.rampT=Math.max(0,Math.min(1,(s.time-tr.start-tr.rampDelay)/(tr.duration-tr.rampDelay)));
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
  const lamp=tr.enter?"#aff8ce":"#ffdc87";
  ctx.save();ctx.globalAlpha=.17*open;ctx.fillStyle=lamp;
  ctx.beginPath();ctx.moveTo(0,-.64);ctx.lineTo(len+.84,-1.03);
  ctx.lineTo(len+.84,1.03);ctx.lineTo(0,.64);ctx.fill();ctx.restore();
  ctx.fillStyle="#091518";ctx.fillRect(-.3,-.88,len+.37,1.76);
  ctx.fillStyle="#514f43";ctx.fillRect(0,-.8,len,1.6);
  ctx.fillStyle="#8f9587";
  for(let i=0;i<4;i++)ctx.fillRect((i+.35)*len/4,-.72,.1*len,1.44);
  for(const sign of [-1,1]){
    ctx.fillStyle="#c69f58";ctx.fillRect(-.28,sign*.77-.065,len+.4,.13);
    ctx.fillStyle=lamp;ctx.fillRect(len-.09,sign*.77-.085,.2,.17);
    ctx.fillStyle="#7d8c84";
    ctx.fillRect(-.34,sign>0?open*.71:-.75,.41,.75-open*.71);
  }
  ctx.restore();
}

// Une trajectoire quadratique amène les deux pieds dans l’axe de la
// passerelle à l’arrivée. Inverser le parcours à la descente du véhicule.
export function rampPose(x,y,normal,t,enter){
  const u=1-t,lane=Math.min(.91,Math.hypot(x,y)*.46);
  const a=lane*Math.cos(normal),b=lane*Math.sin(normal);
  const dx=(a-x)*u-a*t,dy=(b-y)*u-b*t;
  return {x:x*u*u+2*u*t*a,y:y*u*u+2*u*t*b,
    heading:Math.atan2(dy,dx)+(enter?0:Math.PI)};
}

// Position relative au seuil, axe x vers la rampe et y le long du flanc.
// La coque masque la portion déjà engagée, sans faire varier l'échelle.
export function litterOnRamp(tr){
  if(tr.v.kind==="dropship"){
    const progress=tr.rampT??tr.t,phase=tr.enter?progress:1-progress;
    const p=dropshipAccessPose(tr.v,tr.litter,progress,tr.enter);
    // Local +X is the patient's head. Keep it facing the cargo interior on
    // the deck: unloading reverses the path feet first, not the patient's
    // orientation. Blend from the actual ground pose before reaching the toe.
    const target=Math.round(tr.v.heading/(Math.PI/8))*Math.PI/8;
    const from=tr.litter.heading,turn=Math.atan2(Math.sin(target-from),Math.cos(target-from));
    return {projected:true,x:p.x,y:p.screenY,a:from+turn*ease(phase/.38),along:0,across:0,heading:0,alpha:p.alpha};
  }
  const {v,t,enter,litter:b}=tr,{gate}=b;
  const c=Math.cos(v.heading),d=Math.sin(v.heading);
  const x=v.x+gate.x*c-gate.y*d,y=v.y+gate.x*d+gate.y*c;
  const a=v.heading+gate.angle,u=Math.cos(a),w=Math.sin(a);
  const dx=b.x-x,dy=b.y-y,angle=b.heading-a;
  const phase=enter?t:1-t;
  const k=ease((phase-.05)/.79);
  const pose=rampPose(dx*u+dy*w,dy*u-dx*w,0,k,enter);
  const turn=Math.atan2(Math.sin(Math.PI-angle),Math.cos(Math.PI-angle));
  return {x,y,a,along:pose.x-1.42*ease((phase-.58)/.32),across:pose.y,
    heading:angle+turn*ease(k*1.65)};
}

function passenger(ctx,marine,p,target,progress,lead=false){
  const {x,y}=p;
  const alpha=1-ease((progress-.64)/.31);
  if(alpha<.01)return;
  const t=ease(progress),normal=target.v.heading+(p.gate??target.gate).angle;
  const pose=rampPose(x,y,normal,t,target.enter),heading=pose.heading;
  const stride=(t*Math.hypot(x,y)*22)%40;
  ctx.save();ctx.translate(pose.x,pose.y);
  ctx.globalAlpha=alpha;
  if(p.person?.state){
    drawPassenger(ctx,p.person,heading,stride);
  }else{
    ctx.fillStyle="#08171ab0";ctx.beginPath();ctx.ellipse(.08,.14,.67,.47,heading,0,Math.PI*2);ctx.fill();
    if(lead){
      ctx.strokeStyle="#c2f59e";ctx.lineWidth=.092;
      ctx.beginPath();ctx.arc(0,0,.91,heading+.3,heading+Math.PI*2-.3);ctx.stroke();
    }
    drawRampMarine(ctx,marine,p.person?.role,heading,stride);
  }
  ctx.restore();
}

export function drawBoarding(ctx,tr,marine){
  if(tr.v.kind==="dropship")return drawDropshipBoarding(ctx,tr,marine);
  const {gate,v,enter,t}=tr,c=Math.cos(v.heading),d=Math.sin(v.heading);
  const x=v.x+gate.x*c-gate.y*d,y=v.y+gate.x*d+gate.y*c;
  ctx.save();ctx.translate(x,y);
  if(tr.open>.01)threshold(ctx,tr,v.heading+gate.angle);
  if(tr.litter&&tr.litter.gate!==gate&&tr.open>.01){
    const g=tr.litter.gate,dx=g.x-gate.x,dy=g.y-gate.y;
    ctx.save();ctx.translate(dx*c-dy*d,dx*d+dy*c);
    threshold(ctx,tr,v.heading+g.angle);
    ctx.restore();
  }
  const interval=.35/Math.max(1,tr.riders.size-1);
  let i=0;
  for(const [person,at] of tr.riders){
    const time=(t-interval*i++)/.61;
    const dx=at.gate.x-gate.x,dy=at.gate.y-gate.y;
    const rx=dx*c-dy*d,ry=dx*d+dy*c;
    ctx.save();ctx.translate(rx,ry);
    if(at.gate!==gate&&tr.open>.01)threshold(ctx,tr,v.heading+at.gate.angle);
    passenger(ctx,marine,{x:at.x-x-rx,y:at.y-y-ry,person,gate:at.gate},tr,enter?time:1-time);
    ctx.restore();
  }
  if(tr.litter?.gate===gate){
    // Au même accès, accompagner le rail depuis le pied du brancard.
    // À la descente, le joueur sort en premier et tire la civière.
    const phase=enter?t:1-t,pose=litterOnRamp(tr);
    const along=Math.max(1.64,pose.along+1.67),side=pose.across;
    const a=pose.a,k=ease(phase/.25);
    const at={x:mix(tr.x-x,along*Math.cos(a)-side*Math.sin(a),k),
      y:mix(tr.y-y,along*Math.sin(a)+side*Math.cos(a),k)};
    passenger(ctx,marine,at,tr,(phase-.58)/.4,true);
  }else{
    const phase=(t-.1)/.83;
    passenger(ctx,marine,{x:tr.x-x,y:tr.y-y},tr,enter?phase:1-phase,true);
  }
  ctx.restore();
}

// Every Cheyenne passenger uses the same real cargo opening and deck. The
// generic side threshold is deliberately absent; the ship renderer owns it.
function drawDropshipBoarding(ctx,tr,marine){
  const people=[...tr.riders].map(([person,at])=>({...at,person}));
  people.push({x:tr.x,y:tr.y,lead:true});
  const stagger=.18/Math.max(1,people.length-1);
  for(let i=0;i<people.length;i++){
    const person=people[i],phase=person.lead&&tr.canonical?(tr.rampT??tr.t):Math.max(0,Math.min(1,((tr.rampT??tr.t)-stagger*i)/.8));
    const p=dropshipAccessPose(tr.v,person,phase,tr.enter);
    if(p.alpha<.01)continue;
    const stride=(phase*(DROPSHIP_RAMP.length+Math.hypot(person.x-tr.v.x,person.y-tr.v.y))*22)%40;
    ctx.save();ctx.translate(p.x,p.screenY);ctx.globalAlpha*=p.alpha;
    if(person.person?.state)drawPassenger(ctx,person.person,p.heading,stride);
    else{
      if(person.lead){ctx.strokeStyle="#c2f59e";ctx.lineWidth=.085;ctx.beginPath();ctx.arc(0,0,.82,0,Math.PI*2);ctx.stroke()}
      drawRampMarine(ctx,marine,person.person?.role,p.heading,stride);
    }
    ctx.restore();
  }
}
