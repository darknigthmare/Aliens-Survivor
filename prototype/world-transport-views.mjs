// Original volumes rendered beneath a fixed oblique world camera.
// Vertical calibration keeps every ground point in the game's metre grid.
export const TRANSPORT_CAMERA=Object.freeze({elevation:55,sine:Math.sin(55*Math.PI/180),heightScale:1/Math.tan(55*Math.PI/180)});
export const TRANSPORT_SPANS=Object.freeze({apc:12.4,dropship:33.2});
const directions=["east","southeast","south","southwest","west","northwest","north","northeast"];
const presented=new WeakSet();
export function transportDirection(heading){
  const h=Number.isFinite(heading)?heading%(2*Math.PI):0;
  return ((Math.round(h/(Math.PI/4))%8)+8)%8;
}
export function loadTransportViews(){
  const views={};
  for(const kind of ["apc","dropship"]){
    views[kind]={};
    for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"]){
      const im=new Image();im.dataset.poseSrc=new URL(`../assets/vehicles/expedition/v147/${kind}/${direction}.png`,import.meta.url);
      views[kind][direction]=im;
    }
  }
  return views;
}
export function projectTransport(v,x,y,z=0){
  const h=transportDirection(v.heading)*Math.PI/4,c=Math.cos(h),s=Math.sin(h);
  return {x:x*c-y*s,y:x*s+y*c-z*TRANSPORT_CAMERA.heightScale};
}
export const transportIsPresented=v=>presented.has(v);
export function transportFrame(v,art){
  const im=art?.transportViews?.[v.kind]?.[directions[transportDirection(v.heading)]];
  if(im?.dataset?.poseSrc&&!im.getAttribute("src"))im.src=im.dataset.poseSrc;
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
  const h=transportDirection(v.heading)*Math.PI/4,r=reduced?.65:.52+Math.min(1,v.flash/.095)*1.45;
  g.save();g.translate(p.x,p.y);g.rotate(h);
  g.fillStyle="#ffb258";g.beginPath();g.moveTo(-.1,-.16);g.lineTo(.28,-.43);g.lineTo(.26,-.2);g.lineTo(r,0);g.lineTo(.23,.18);g.lineTo(.37,.45);g.lineTo(-.1,.15);g.closePath();g.fill();
  g.strokeStyle="#fff9c9";g.lineWidth=.2;g.beginPath();g.moveTo(-.12,0);g.lineTo(r*.73,0);g.stroke();g.restore();
}
function engineMouths(g,v,t,reduced){
  // The aft-facing mouths are visible only when the tail faces the camera.
  // Draw their small luminous cores above the PNG, without shining through
  // the solid dorsal engine housing in the opposite headings.
  const visibility=-Math.sin(transportDirection(v.heading)*Math.PI/4);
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
  const im=transportFrame(v,art);if(!im)return false;
  const span=TRANSPORT_SPANS[v.kind],reduced=operation?.reduced;
  g.save();g.translate(v.x,v.y);
  if(v.airborne){
    // Ground footprint, kept below the hull and separate from its height.
    g.save();g.translate(2,3.8);g.rotate(transportDirection(v.heading)*Math.PI/4);g.fillStyle="#0711166b";
    g.beginPath();g.ellipse(0,0,11.8,4.55,0,0,Math.PI*2);g.fill();g.restore();
    plume(g,v,reduced?0:operation?.time??0,reduced);
  }
  g.drawImage(im,-span/2,-span/(2*TRANSPORT_CAMERA.sine),span,span/TRANSPORT_CAMERA.sine);
  if(v.airborne)engineMouths(g,v,operation?.time??0,reduced);
  if(v.flash>0)flash(g,v,reduced);
  g.restore();return true;
}
