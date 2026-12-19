import {signalField} from "./field-cues.mjs";
import {worldContacts} from "./world-contacts.mjs";

export const TRACKER_RANGE=30;
const scans=new WeakMap();
const periodFor=distance=>0.62+0.83*Math.min(1,distance/TRACKER_RANGE);

export function stowTracker(s) {
  s.trackerOn=false;
  scans.delete(s);
}

export function toggleTracker(world,s) {
  if (world.survey || world.unarmed || s.result!=="playing" || s.seat!==-1) return "";
  if (s.trackerOn) {
    stowTracker(s);
    return "M41A en main.";
  }
  s.trackerOn=true;
  return "M314 en main. Orientez le Marine pour balayer devant lui.";
}

export function trackerScan(s) {
  const scan=scans.get(s);
  return scan?.zone===s.zone?scan:undefined;
}

// Sample motion and bearing at the emission of a sweep. Each return appears
// only when the expanding wave reaches that sampled distance.
function emitSweep(s,previous) {
  const {x,y,heading}=s.player, cos=Math.cos(heading),sin=Math.sin(heading);
  const pending=[];
  for (const {enemy:e,key} of worldContacts(s)) {
    if (e.zone!==s.zone || e.hp<=0 || !e.moving) continue;
    const dx=e.x-x,dy=e.y-y,dist=Math.hypot(dx,dy);
    const forward=dx*cos+dy*sin,side=dy*cos-dx*sin;
    if (dist>TRACKER_RANGE || forward<0) continue;
    pending.push({key,forward,side,dist});
  }
  pending.sort((a,b)=>a.dist-b.dist);
  return {zone:s.zone,period:periodFor(previous?.contacts[0]?.dist??TRACKER_RANGE),
    elapsed:0,pending,contacts:[],lastContact:previous?.contacts[0]??null};
}

export function advanceTracker(s,dt) {
  if (!s.trackerOn) return;
  let scan=scans.get(s);
  if (!scan || scan.zone!==s.zone || scan.elapsed>=scan.period) {
    scan=emitSweep(s,scan?.zone===s.zone?scan:null);
    scans.set(s,scan);
  }
  scan.elapsed+=dt;
  const radius=TRACKER_RANGE*scan.elapsed/scan.period;
  while (scan.pending.length && scan.pending[0].dist<=radius) {
    const echo=scan.pending.shift();
    if (!scan.contacts.length) signalField(s,"trackerContact",s.player.x,s.player.y);
    scan.contacts.push(echo);
  }
}

export function trackerReadout(scan) {
  const echo=scan?.contacts[0]??scan?.lastContact;
  if (!echo) return "Aucun écho · portée 30 m";
  const angle=Math.round(Math.atan2(echo.side,echo.forward)*180/Math.PI);
  const direction=Math.abs(angle)<4?"droit devant":Math.abs(angle)+"° "+(angle<0?"gauche":"droite");
  const label=scan.contacts.length?"Écho":"Écho précédent";
  return label+" · "+echo.dist.toLocaleString("fr-FR",{maximumFractionDigits:1})+" m · "+direction;
}

export function drawTrackerScope(ctx,w,h,viewer,scan,reduced) {
  ctx.fillStyle="#101c20";ctx.fillRect(0,0,w,h);
  const size=Math.min(w,h),left=(w-size)/2,top=(h-size)/2;
  if (viewer.complete && viewer.naturalWidth) ctx.drawImage(viewer,left,top,size,size);
  const x=w/2,y=top+size*.65,r=size*.285;
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle="#3e677c";ctx.lineWidth=1;
  for (const fraction of [.33,.67,1]){
    ctx.beginPath();ctx.arc(0,0,r*fraction,Math.PI,2*Math.PI);ctx.stroke();
  }
  ctx.beginPath();ctx.moveTo(-r,0);ctx.lineTo(r,0);ctx.moveTo(0,0);ctx.lineTo(0,-r);ctx.stroke();
  if (scan && !reduced) {
    const radius=Math.min(1,scan.elapsed/scan.period)*r;
    ctx.strokeStyle="#90cadd";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(0,0,radius,Math.PI,2*Math.PI);ctx.stroke();
  }
  ctx.fillStyle="#c1f0ff";
  for (const echo of scan?.contacts??[]) {
    ctx.beginPath();ctx.arc(echo.side*r/TRACKER_RANGE,-echo.forward*r/TRACKER_RANGE,2.4,0,Math.PI*2);ctx.fill();
  }
  ctx.fillRect(-1.7,-1.7,3.4,3.4);
  ctx.restore();
}
