import {clearLine} from "./core.mjs";
import {hasTracker,sensorScan,approachingContacts} from "./sensing.mjs";
import {signalField} from "./field-cues.mjs";
export {hasTracker} from "./sensing.mjs";

export function loadTrackerViewer() {
  const image = new Image();
  image.src = new URL("../assets/equipment/weapon_motion_tracker/aliens_1986/viewer/front_000.png", import.meta.url);
  return image;
}
const scans = new WeakMap();
function halfRing(ctx,r,color) {
  ctx.strokeStyle=color;ctx.beginPath();ctx.arc(0,0,r,Math.PI,2*Math.PI);ctx.stroke();
}
export function drawRadar(ctx,run,viewer,scan=sensorScan(run,(a,b)=>clearLine(run.grid,a,b)),reduced=false) {
  const framed=hasTracker(run)&&viewer.complete&&viewer.naturalWidth>0;
  const x=ctx.canvas.width-82;
  ctx.save();
  if(framed)ctx.drawImage(viewer,x-78,4,156,156);
  else {ctx.fillStyle="#091715e6";ctx.fillRect(x-69,12,138,140);}
  ctx.translate(x,105);if(framed)ctx.scale(.70,.70);
  const grid=framed?"#516d87":"#244d3e";
  for(const r of [20,40,59])halfRing(ctx,r,grid);
  ctx.strokeStyle=grid;ctx.beginPath();ctx.moveTo(-59,0);ctx.lineTo(59,0);ctx.moveTo(0,0);ctx.lineTo(0,-59);ctx.stroke();
  if(scan.active&&!reduced)halfRing(ctx,59*(run.tick%90)/90,"#a5dbec");
  // The Marine's square origin and the fixed baseline cannot be mistaken for an echo.
  ctx.fillStyle="#dcebd8";ctx.fillRect(-1.5,-1.5,3,3);
  const finalLeaders=new Set((run.enemies??[]).filter(e=>e.finalElite===true).map(e=>e.id));
  for(const e of scan.contacts){
    ctx.fillStyle=e.type==="elite"||finalLeaders.has(e.id)?"#ff997a":framed?"#c1ecfd":"#9ecf9b";
    ctx.beginPath();ctx.arc(e.side*59/scan.range,-e.forward*59/scan.range,2.4,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();ctx.save();ctx.fillStyle="#b6c8c8";ctx.font="9px monospace";ctx.textAlign="center";
  const status=!scan.available?"AUCUN DÉTECTEUR":!scan.active?"RECHARGE · SANS ÉCHO":scan.contacts.length?scan.contacts.length+" CONTACT"+(scan.contacts.length>1?"S":""):"AUCUN ÉCHO MOBILE";
  ctx.fillText(status,x,135);
  ctx.fillText(scan.active?(scan.darkRange!==scan.range?Math.round(scan.darkRange)+"–":"")+Math.round(scan.range)+" PX · AVANT 180°":"M314 · EN VEILLE",x,147);
  ctx.restore();
  if(scan.contacts.length){
    const nearest=scan.contacts.reduce((a,b)=>a.distance<b.distance?a:b);
    contactSound(run,nearest);
  }
  return scan;
}
function contactSound(run,e) {
  const previous=scans.get(run)??-Infinity;
  if(run.state==="run"&&!run.paused&&run.tick-previous>=60){
    signalField(run,"trackerContact",e.x,e.y,Math.atan2(e.y-run.p.y,e.x-run.p.x));scans.set(run,run.tick);
  }
}

// Offscreen estimates never generate synthetic contacts or hide existing attack cues.
export function drawSensorWarnings(ctx,run,scan,bounds) {
  const alerts=approachingContacts(scan,bounds);
  if(!alerts.length)return;
  const sy=bounds.verticalScale??1,height=bounds.screenHeight??bounds.h*sy;
  const e=alerts[0],x=Math.max(15,Math.min(bounds.w-15,e.x-bounds.x)),y=Math.max(18,Math.min(height-18,(e.y-bounds.y)*sy));
  const a=Math.atan2((e.y-(bounds.y+bounds.h/2))*sy,e.x-(bounds.x+bounds.w/2));
  ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle="#a5dbec";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-7,-5);ctx.lineTo(0,0);ctx.lineTo(-7,5);ctx.stroke();ctx.restore();
  ctx.save();ctx.fillStyle="#d5e8ec";ctx.font="11px monospace";ctx.textAlign=x>bounds.w/2?"right":"left";
  ctx.fillText("M314 · CONTACT ≈ "+e.seconds+" s",Math.max(14,Math.min(bounds.w-14,x)),Math.max(16,Math.min(height-12,y+16)));ctx.restore();
  contactSound(run,e);
}
