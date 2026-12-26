import {apcRunningState,apcPresentationHeight,drawApcRunning} from "./world-apc-running.mjs";
import {dropshipGearState,dropshipPresentationHeight,drawDropshipGear} from "./world-dropship-gear.mjs";
import {dropshipRampState,drawDropshipRamp} from "./world-dropship-ramp.mjs";
// Original volumes rendered beneath a fixed oblique world camera.
// Vertical calibration keeps every ground point in the game's metre grid.
export const TRANSPORT_CAMERA=Object.freeze({elevation:55,sine:Math.sin(55*Math.PI/180),heightScale:1/Math.tan(55*Math.PI/180)});
export const TRANSPORT_SPANS=Object.freeze({apc:12.4,dropship:33.2});
export const TRANSPORT_HEADINGS=16;
const directions=["h00","h01","h02","h03","h04","h05","h06","h07","h08","h09","h10","h11","h12","h13","h14","h15"];
const viewCaches=new WeakMap(),VIEW_LIMIT=4;
const presented=new WeakSet();
export function transportDirection(heading){
  const h=Number.isFinite(heading)?heading%(2*Math.PI):0;
  return ((Math.round(h/(Math.PI/8))%16)+16)%16;
}
export function loadTransportViews(){
  const views={};
  for(const kind of ["apc","dropship"]){
    views[kind]={};
    for(const direction of ["h00","h01","h02","h03","h04","h05","h06","h07","h08","h09","h10","h11","h12","h13","h14","h15"]){
      const im=new Image();im.dataset.poseSrc=kind==="apc"?
        new URL(`../assets/vehicles/expedition/v148/apc/${direction}.webp`,import.meta.url):
        new URL(`../assets/vehicles/expedition/v150/dropship/${direction}.webp`,import.meta.url);
      views[kind][direction]=im;
    }
  }
  return views;
}
export function projectTransport(v,x,y,z=0){
  const h=transportDirection(v.heading)*Math.PI/8,c=Math.cos(h),s=Math.sin(h);
  const lift=z>0?(v.kind==="apc"?apcPresentationHeight(v):v.kind==="dropship"?dropshipPresentationHeight(v):0):0;
  return {x:x*c+y*s,y:x*s-y*c-(z+lift)*TRANSPORT_CAMERA.heightScale};
}
export const transportIsPresented=v=>presented.has(v);
export function transportViewCacheInfo(art){
  const cache=viewCaches.get(art);
  return {limitPerKind:VIEW_LIMIT,apc:cache?.apc?.length??0,dropship:cache?.dropship?.length??0,
    estimatedBytes:((cache?.apc?.length??0)+(cache?.dropship?.length??0))*768*768*4};
}
function requestedFrame(art,kind,index){
  const im=art?.transportViews?.[kind]?.[directions[index]];
  if(!im?.dataset?.poseSrc)return im;
  let cache=viewCaches.get(art);if(!cache){cache={apc:[],dropship:[]};viewCaches.set(art,cache)}
  const queue=cache[kind],previous=queue.indexOf(index);if(previous>=0)queue.splice(previous,1);
  queue.push(index);
  if(!im.getAttribute("src"))im.src=im.dataset.poseSrc;
  while(queue.length>VIEW_LIMIT){
    const expired=art.transportViews[kind][directions[queue.shift()]];
    if(expired.removeAttribute)expired.removeAttribute("src");else delete expired.src;
  }
  return im;
}
export function transportFrame(v,art){
  const direction=transportDirection(v.heading),im=requestedFrame(art,v.kind,direction);
  // Warm the adjoining headings only. Each kind retains at most four decoded
  // requests, including the current image and both turn neighbours.
  requestedFrame(art,v.kind,(direction+1)%16);requestedFrame(art,v.kind,(direction+15)%16);
  if(!im?.complete||!im.naturalWidth){presented.delete(v);return null}
  presented.add(v);return im;
}
function plume(g,v,t,reduced){
  const speed=Math.min(1,Math.abs(v.speed)/82);
  for(const side of [-1,1]){
    const p=projectTransport(v,-2.9,side*2.15,3.45),back=projectTransport(v,-4.7-speed,side*2.15,3.45);
    const ramp=g.createRadialGradient(p.x,p.y,.1,p.x,p.y,2.1);
    ramp.addColorStop(0,"#e9fffac0");ramp.addColorStop(.24,"#b5dfd96c");ramp.addColorStop(1,"#619abe00");
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(back.y-p.y,back.x-p.x));
    g.fillStyle=ramp;g.translate(-p.x,-p.y);g.beginPath();g.ellipse(p.x,p.y,2.1+speed,.46,0,0,Math.PI*2);g.fill();g.restore();
    g.fillStyle="#cbf1ed96";g.beginPath();g.ellipse(p.x,p.y,.22+(reduced?0:.025*Math.sin(t*7+side)),.17,0,0,Math.PI*2);g.fill();
  }
}
function flash(g,v,reduced){
  const p=projectTransport(v,v.kind==="apc"?4.5:12.4,v.kind==="apc"?.24:0,v.kind==="apc"?1.59:.98);
  const h=transportDirection(v.heading)*Math.PI/8,r=reduced?.65:.52+Math.min(1,v.flash/.095)*1.45;
  g.save();g.translate(p.x,p.y);g.rotate(h);
  g.fillStyle="#ffb258";g.beginPath();g.moveTo(-.1,-.16);g.lineTo(.28,-.43);g.lineTo(.26,-.2);g.lineTo(r,0);g.lineTo(.23,.18);g.lineTo(.37,.45);g.lineTo(-.1,.15);g.closePath();g.fill();
  g.strokeStyle="#fff9c9";g.lineWidth=.2;g.beginPath();g.moveTo(-.12,0);g.lineTo(r*.73,0);g.stroke();g.restore();
}
function engineMouths(g,v,t,reduced){
  // The aft-facing mouths are visible only when the tail faces the camera.
  // Draw their small luminous cores above the PNG, without shining through
  // the solid dorsal engine housing in the opposite headings.
  const visibility=-Math.sin(transportDirection(v.heading)*Math.PI/8);
  if(visibility<.2)return;
  g.save();g.globalAlpha*=visibility;
  for(const side of [-1,1]){
    const p=projectTransport(v,-2.94,side*2.15,3.45),pulse=reduced?0:.025*Math.sin(t*7+side);
    g.fillStyle="#98d9d2a3";g.beginPath();g.ellipse(p.x,p.y,.27+pulse,.21,0,0,Math.PI*2);g.fill();
    g.fillStyle="#ecfff2c9";g.beginPath();g.ellipse(p.x,p.y,.12,.1,0,0,Math.PI*2);g.fill();
  }
  g.restore();
}
export function drawTransportView(g,v,art,operation){
  const gear=v.kind==="dropship"?dropshipGearState(v,operation):null;
  const im=transportFrame(v,art);if(!im)return false;
  const span=TRANSPORT_SPANS[v.kind],reduced=operation?.reduced;
  const running=v.kind==="apc"?apcRunningState(v,operation):null;
  g.save();g.translate(v.x,v.y);
  if(gear)drawDropshipGear(g,v,gear);
  if(gear)drawDropshipRamp(g,v,dropshipRampState(v,operation));
  if(v.airborne){
    plume(g,v,reduced?0:operation?.time??0,reduced);
  }
  if(running)drawApcRunning(g,v,running);
  if(gear&&typeof operation?.beforeHull==="function"){
    // Payloads and people stand above the deployed deck but below the opaque
    // fuselage/booms. Restore world coordinates for the renderer's callback.
    g.save();g.translate(-v.x,-v.y);operation.beforeHull(g);g.restore();
  }
  const lift=running?.heave??gear?.lift??0;
  g.drawImage(im,-span/2,-span/(2*TRANSPORT_CAMERA.sine)-lift*TRANSPORT_CAMERA.heightScale,span,span/TRANSPORT_CAMERA.sine);
  if(v.airborne)engineMouths(g,v,operation?.time??0,reduced);
  if(v.flash>0)flash(g,v,reduced);
  g.restore();return true;
}
