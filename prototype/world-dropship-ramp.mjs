// Original cargo-access interpretation. The source hull has a real opening;
// doors, retracting deck and payloads are projected independently, never cut
// from an image. Only rampOpen is canonical; animation stays outside saves.
import {dropshipPresentationHeight} from './world-dropship-gear.mjs';
import {vehicleDistance} from './world-vehicles.mjs';
import {drawFreightCase,drawReel} from './world-loader-art.mjs';
export const DROPSHIP_RAMP=Object.freeze({hingeX:-7.28,floor:.8,length:7,width:2.9,doorHeight:2.1,duration:.65,meshLimit:48,phaseBins:33});
const HEIGHT=1/Math.tan(55*Math.PI/180),SIN=Math.sin(55*Math.PI/180),COS=Math.cos(55*Math.PI/180),TAU=2*Math.PI;
const states=new WeakMap(),loads=new WeakMap(),meshes=new Map();let lastDraw=null;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const cap=v=>Math.round((Number.isFinite(v.heading)?v.heading:0)/(Math.PI/8))*Math.PI/8;
const project=(x,y,z,h)=>({x:x*Math.cos(h)+y*Math.sin(h),y:x*Math.sin(h)-y*Math.cos(h)-z*HEIGHT});
const world=(v,x,y=0)=>({x:v.x+x*Math.cos(cap(v))-y*Math.sin(cap(v)),y:v.y+x*Math.sin(cap(v))+y*Math.cos(cap(v))});
export const dropshipRampFoot=v=>world(v,DROPSHIP_RAMP.hingeX-DROPSHIP_RAMP.length);
export const dropshipRampGate=()=>({x:DROPSHIP_RAMP.hingeX,y:0,angle:Math.PI});

export function dropshipRampState(v,operation={}){
  const target=!!v.rampOpen&&!v.airborne,time=Number.isFinite(operation?.time)?operation.time:null;
  let state=states.get(v);
  if(!state||time!==null&&state.time!==null&&time<state.time){state={target,time,start:time,from:target?1:0,fraction:target?1:0};states.set(v,state)}
  if(target!==state.target){state.from=state.fraction;state.start=time;state.target=target}
  if(time!==null&&state.start!==null)state.fraction=mix(state.from,target?1:0,smooth((time-state.start)/DROPSHIP_RAMP.duration));
  else state.fraction=target?1:0;
  state.time=time;
  return {fraction:operation?.reduced?(target?1:0):state.fraction,rawFraction:state.fraction,target,
    phase:Math.abs(state.fraction-(target?1:0))<1e-8?(target?'open':'closed'):(target?'opening':'closing')};
}
export function setDropshipRamp(v,open,time){
  if(v.kind!=='dropship')return false;
  dropshipRampState(v,{time});v.rampOpen=!!open&&!v.airborne;
  dropshipRampState(v,{time});if(!v.rampOpen)loads.delete(v);return v.rampOpen;
}
export function validDropshipRamp(v){
  if(v.kind!=='dropship')return !Object.hasOwn(v,'rampOpen');
  return typeof v.rampOpen==='boolean'&&(!v.airborne||!v.rampOpen);
}
export function restoreDropshipRamps(vehicles){
  for(const v of vehicles){if(v?.kind==='dropship'&&!Object.hasOwn(v,'rampOpen'))v.rampOpen=false;if(!v||!validDropshipRamp(v))return false}
  return true;
}

// Sweep the full width and length, including the landing at the foot. The
// worker/held load may be ignored only by the caller performing that transfer.
export function dropshipRampIssue(v,zone,blocked,vehicles=[],ignore=null){
  if(v.kind!=='dropship'||!zone?.exterior)return 'Rampe indisponible ici.';
  if(v.airborne)return 'Posez le Cheyenne pour ouvrir la rampe.';
  if(Math.abs(v.speed)>.1)return 'Immobilisez le Cheyenne pour ouvrir la rampe.';
  for(let i=0;i<=12;i++)for(const side of [-1,0,1]){
    const p=world(v,DROPSHIP_RAMP.hingeX-(DROPSHIP_RAMP.length+.65)*i/12,side*(DROPSHIP_RAMP.width/2-.22)),r=.3;
    if(p.x<r||p.y<r||p.x>zone.w-r||p.y>zone.h-r||blocked?.(p.x,p.y,r)||
       vehicles.some(other=>other!==v&&other!==ignore&&other.zone===v.zone&&!other.airborne&&vehicleDistance(other,p.x,p.y)<r))return 'Dégagez l’espace derrière la rampe du Cheyenne.';
  }
  return '';
}
export function nearbyDropshipRamp(s){
  const active=s.vehicles[s.seat];
  const v=active?.kind==='dropship'?active:s.seat<0?s.vehicles.find(v=>v.kind==='dropship'&&v.zone===s.zone&&Math.hypot(s.player.x-dropshipRampFoot(v).x,s.player.y-dropshipRampFoot(v).y)<=2.8):null;
  if(!v)return null;const p=dropshipRampFoot(v);
  return {type:'dropshipRamp',zone:s.zone,...p,d:active?0:Math.hypot(s.player.x-p.x,s.player.y-p.y),vehicle:v,
    label:v.airborne?'Rampe verrouillée en vol':v.rampOpen?'Fermer la rampe du Cheyenne':'Ouvrir la rampe du Cheyenne'};
}

function approach(v,from){
  const h=cap(v),dx=from.x-v.x,dy=from.y-v.y,x=dx*Math.cos(h)+dy*Math.sin(h),y=-dx*Math.sin(h)+dy*Math.cos(h),foot=dropshipRampFoot(v);
  if(x<=DROPSHIP_RAMP.hingeX-DROPSHIP_RAMP.length-.2||x<DROPSHIP_RAMP.hingeX-.5&&Math.abs(y)<DROPSHIP_RAMP.width/2)return [from,foot];
  const side=Math.sign(y)||1,lane=side*Math.max(5.85,Math.abs(y));
  // Pass outside the ten-metre hull before joining the aft deck. A person
  // approaching a wing must not be animated walking across the ship's roof.
  return [from,world(v,x,lane),world(v,DROPSHIP_RAMP.hingeX-DROPSHIP_RAMP.length-.6,lane),foot];
}
export function dropshipAccessDistance(v,from){
  const points=approach(v,from);return points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-points[i].x,p.y-points[i].y),0);
}

// A common approach, deck and inner threshold for people, litter and freight.
// The projected height is separate from world collision coordinates.
export function dropshipAccessPose(v,from,progress,enter=true){
  const phase=clamp(enter?progress:1-progress),foot=dropshipRampFoot(v),gate=world(v,DROPSHIP_RAMP.hingeX);
  let x,y,z=0;
  if(phase<.38){
    const points=approach(v,from),lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
    let remaining=lengths.reduce((sum,n)=>sum+n,0)*smooth(phase/.38),index=0;
    while(index<lengths.length-1&&remaining>lengths[index])remaining-=lengths[index++];
    const t=lengths[index]>0?clamp(remaining/lengths[index]):1;x=mix(points[index].x,points[index+1].x,t);y=mix(points[index].y,points[index+1].y,t);
  }
  else{const t=smooth((phase-.38)/.62),inside=world(v,DROPSHIP_RAMP.hingeX+.85);x=mix(foot.x,inside.x,t);y=mix(foot.y,inside.y,t);z=DROPSHIP_RAMP.floor*clamp(t*(DROPSHIP_RAMP.length+.85)/DROPSHIP_RAMP.length)}
  return {x,y,height:z,screenY:y-z*HEIGHT,heading:cap(v)+(enter?0:Math.PI),alpha:1-smooth((phase-.88)/.12),gate};
}
export function recordDropshipRampLoad(v,crate,from,time,enter,transfer=null,state=null){
  if(v.kind!=='dropship')return;
  const delay=(1-dropshipRampState(v,{time}).rawFraction)*DROPSHIP_RAMP.duration;
  loads.set(v,{crate,from:{...from},start:time,enter,duration:2.5+delay,delay,transfer,state});
}
export function bindDropshipRampTransfer(s){
  const t=s.dropshipTransfer;
  if(t?.kind!=='freight')return;
  const v=s.vehicles[t.vehicle],crate=s.freight?.crates.concat(s.freight.blockers).find(c=>c.id===t.crate);
  if(v&&crate)recordDropshipRampLoad(v,crate,t.ground,s.time,t.enter,t,s);
}
export function dropshipRampLoad(v,time){
  const load=loads.get(v);if(!load)return null;
  if(load.transfer){
    if(load.state?.dropshipTransfer!==load.transfer||v.airborne||!v.rampOpen||Math.abs(v.speed)>.1){loads.delete(v);return null}
    const t=load.transfer;
    return {...load,canonical:true,progress:clamp((t.elapsed-t.delay)/(t.duration-t.delay))};
  }
  const age=time-load.start;
  if(v.airborne||!v.rampOpen||Math.abs(v.speed)>.1||age<0||age>=load.duration){loads.delete(v);return null}
  return {...load,progress:clamp((age-load.delay)/(load.duration-load.delay))};
}
export function rampCargoForDrawing(s,crate,reduced=false){
  if(!crate)return crate;
  return s.vehicles.some(v=>{const load=dropshipRampLoad(v,s.time);return load&&(!reduced||load.canonical)&&(!load.enter||load.canonical)&&load.crate===crate})?null:crate;
}
export function drawDropshipRampLoad(g,v,time,image,reduced=false){
  const load=dropshipRampLoad(v,time);if(!load||reduced&&!load.canonical)return false;
  const pose=dropshipAccessPose(v,load.from,load.progress,load.enter);
  g.save();g.translate(pose.x,pose.screenY);g.rotate(pose.heading);g.globalAlpha*=pose.alpha;
  g.scale(.01,.01);
  if(load.crate.id==='A'||load.crate.id==='B')drawFreightCase(g,image);else drawReel(g,load.crate.id);
  g.restore();return true;
}

function geometry(h,fraction){
  const faces=[],r=DROPSHIP_RAMP;
  function face(points,rgb){
    const a=points[0],b=points[1],c=points[2],u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);
    const normal=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],length=Math.hypot(...normal);
    if(length<1e-8)return;const n=normal.map(v=>v/length),nx=n[0]*Math.cos(h)+n[1]*Math.sin(h),ny=-n[0]*Math.sin(h)+n[1]*Math.cos(h);
    if(-ny*COS+n[2]*SIN<=.0001)return;
    const light=Math.max(0,-.36*nx-.5*ny+.79*n[2]),k=.36+.74*light;
    faces.push({points:points.map(p=>project(...p,h)),fill:'rgb('+rgb.map(v=>Math.round(clamp(v*k,0,255))).join(',')+')',depth:points.reduce((sum,[x,y,z])=>sum+(-x*Math.sin(h)+y*Math.cos(h))*COS-z*SIN,0)/points.length});
  }
  function box(center,xaxis,yaxis,zaxis,size,rgb){
    const points=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(sign=>center.map((v,i)=>v+(sign[0]*xaxis[i]*size[0]+sign[1]*yaxis[i]*size[1]+sign[2]*zaxis[i]*size[2])/2));
    for(const indices of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])face(indices.map(i=>points[i]),rgb);
  }
  const door=smooth(fraction/.55)*Math.PI/2;
  for(const side of [-1,1]){
    const wide=[-Math.sin(door),-side*Math.cos(door),0],normal=[side*Math.cos(door),-Math.sin(door),0];
    const center=[r.hingeX+wide[0]*.725,side*r.width/2+wide[1]*.725,r.floor+r.doorHeight/2];
    box(center,normal,wide,[0,0,1],[.11,r.width/2,r.doorHeight],[75,82,66]);
    for(const dz of [-.7,0,.7])box([center[0]+normal[0]*.065,center[1]+normal[1]*.065,center[2]+dz],normal,wide,[0,0,1],[.03,1.22,.05],[115,119,94]);
    box([r.hingeX,side*r.width/2,1.75],[1,0,0],[0,1,0],[0,0,1],[.2,.15,2.1],[107,114,92]);
  }
  const extend=smooth((fraction-.2)/.8),fullLength=Math.hypot(r.length,r.floor-.12),length=Math.max(.015,fullLength*extend),slope=Math.atan2(r.floor-.12,r.length),c=Math.cos(slope),s=Math.sin(slope);
  // Vertical thickness leaves the lower face of the deployed toe exactly on
  // z=0. The upper hinge face meets the source cargo floor at z=0.80 m.
  const along=[-c,0,-s],across=[0,1,0],up=[0,0,1],origin=[r.hingeX,0,r.floor-.06];
  const at=(d,y=0,z=0)=>origin.map((v,i)=>v+along[i]*d+across[i]*y+up[i]*z);
  box(at(length/2),along,across,up,[length,r.width,.12],[70,80,67]);
  for(let i=0;i<10;i++)if(length>(i+.5)*fullLength/10)box(at((i+.5)*fullLength/10,0,.067),along,across,up,[.047,r.width-.3,.018],[124,130,103]);
  for(const side of [-1,1]){
    box(at(length/2,side*(r.width/2-.055),.12),along,across,up,[length,.11,.15],[143,133,91]);
    box(at(length*.49,side*(r.width/2+.1),-.12),along,across,up,[length*.8,.09,.13],[95,109,96]);
  }
  return faces.sort((a,b)=>b.depth-a.depth);
}
function mesh(h,fraction){
  const heading=((Math.round(h/(Math.PI/8))%16)+16)%16,phase=Math.round(clamp(fraction)*32),key=heading+':'+phase;
  if(meshes.has(key)){const found=meshes.get(key);meshes.delete(key);meshes.set(key,found);return found}
  const found=geometry(heading*Math.PI/8,phase/32);meshes.set(key,found);while(meshes.size>DROPSHIP_RAMP.meshLimit)meshes.delete(meshes.keys().next().value);return found;
}
export const dropshipRampMetrics=()=>({meshCount:meshes.size,meshLimit:DROPSHIP_RAMP.meshLimit,additionalImages:0,lastDraw:lastDraw?{...lastDraw}:null});
export function drawDropshipRamp(g,v,state){
  const h=cap(v),lift=dropshipPresentationHeight(v);lastDraw={...state,lift,heading:h};
  if(state.fraction>.01&&!v.airborne){
    const foot=project(DROPSHIP_RAMP.hingeX-DROPSHIP_RAMP.length,0,0,h);g.fillStyle='#06120c66';g.beginPath();g.ellipse(foot.x,foot.y,.5,1.65,0,0,TAU);g.fill();
  }
  g.save();g.translate(0,-lift*HEIGHT);
  for(const f of mesh(h,state.fraction)){g.beginPath();f.points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=f.fill;g.fill()}
  g.restore();
}
