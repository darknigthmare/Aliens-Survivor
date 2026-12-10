// BL-COH-50/51. Distances are prototype pixels, never measurements of the film prop.
// Geometry and eligibility are pure; the WeakMap only holds tick-start positions.
// The last measured displacement is saved so reveal/marking resume deterministically.
export const SENSING = Object.freeze({range:500, darkFactor:.7, projectorRange:146,
  projectorHalf:.52, shoulderOffset:5, flareLight:100, warningTicks:180});
const motion = new WeakMap();
const silence = s => !!s.rules?.directives?.includes("silence");
export const inDarkness = s => !!s.rules?.directives?.includes("panne");
export const hasTracker = s => s.weaponId === "weapon_motion_tracker" ||
  !!s.supportWeapons?.some(w => w.weaponId === "weapon_motion_tracker");
const diagnostic = s => s.crewId === "bishop" && s.hero?.until > s.tick;
export const sensorAvailable = s => !silence(s) && (hasTracker(s) || s.crewId === "william_hudson" || diagnostic(s));

export function sensorRange(s) {
  if (!sensorAvailable(s)) return 0;
  if (s.tick < s.radarUntil && s.radarRange > 0) return s.radarRange;
  return s.crewId === "william_hudson" ? 350 : 0;
}
export function bearing(origin, target, heading = 0) {
  const dx=target.x-origin.x,dy=target.y-origin.y,c=Math.cos(heading),n=Math.sin(heading);
  return {forward:dx*c+dy*n,side:dy*c-dx*n,distance:Math.hypot(dx,dy)};
}
export function projector(s) {
  if (s.crewId === "rain_carradine" || s.crewId === "ellen_ripley") return null;
  const p=s.p,heading=p.marineHeading??p.angle??0;
  return {x:p.x+Math.sin(heading)*SENSING.shoulderOffset,y:p.y-Math.cos(heading)*SENSING.shoulderOffset,
    heading,r:SENSING.projectorRange,half:SENSING.projectorHalf};
}
export function lightRadius(z, tick) {
  if (z.until <= tick || z.active === false || z.kind === "resin") return 0;
  // Untyped legacy zones were the fixed illuminating flares/incendiary pools.
  return z.lightRadius ?? (z.kind === undefined || z.kind === "flare" ? SENSING.flareLight : 0);
}
export function litAt(s, point, visible = () => true) {
  for (const z of s.zones??[]) {
    const r=lightRadius(z,s.tick);
    if (r>0 && Math.hypot(point.x-z.x,point.y-z.y)<=r && visible(z,point)) return true;
  }
  const lamp=projector(s);
  if (!lamp) return false;
  const b=bearing(lamp,point,lamp.heading);
  return b.distance<=lamp.r && Math.abs(Math.atan2(b.side,b.forward))<=lamp.half && visible(lamp,point);
}
export function sensingRange(s, base, target, visible) {
  return base * (inDarkness(s) && !litAt(s,target,visible) ? SENSING.darkFactor : 1);
}
export function withinSensing(s, observer, target, base, visible) {
  return Math.hypot(target.x-observer.x,target.y-observer.y)<=sensingRange(s,base,target,visible);
}
export function beginSensorTick(s) {
  if (!sensorAvailable(s)) return;
  for (const e of s.enemies) {
    const old=motion.get(e);
    if (old) {old.x=e.x;old.y=e.y;}
    else motion.set(e,{x:e.x,y:e.y});
  }
}
export function finishSensorTick(s) {
  if (!sensorAvailable(s)) return;
  for (const e of s.enemies) {
    const m=motion.get(e);
    if (!m) continue; // Newly appended/hatching agents have not acted yet.
    const sample=e.sensorMotion??={tick:s.tick,vx:0,vy:0};
    sample.vx=e.x-m.x;sample.vy=e.y-m.y;sample.tick=s.tick;
  }
}
export function movingContact(s,e) {
  const m=e.sensorMotion;
  return !e.dead && e.type!=="egg" && (e.stunUntil??0)<=s.tick && !!m &&
    m.tick>=s.tick-1 && (m.vx*m.vx+m.vy*m.vy)>1e-8;
}
export function sensorDetects(s,e,visible) {
  const range=sensorRange(s);
  if (!range || !movingContact(s,e)) return false;
  const b=bearing(s.p,e,s.p.marineHeading??s.p.angle??0);
  return b.forward>=-1e-8 && withinSensing(s,s.p,e,range,visible);
}
export function sensorScan(s,visible) {
  const range=sensorRange(s),contacts=[];
  if (range) for (const e of s.enemies) if (sensorDetects(s,e,visible)) {
    const b=bearing(s.p,e,s.p.marineHeading??s.p.angle??0),m=e.sensorMotion;
    contacts.push({id:e.id,type:e.type,x:e.x,y:e.y,...b,vx:m.vx,vy:m.vy});
  }
  return {available:sensorAvailable(s),active:range>0,range,darkRange:inDarkness(s)?range*SENSING.darkFactor:range,contacts};
}
// A constant-velocity estimate from observed motion, tied to a real contact.
// Telegraphs and duct cues remain independent of this optional instrument.
export function approachingContacts(scan,bounds) {
  const out=[];
  for (const e of scan.contacts) {
    if(e.x>=bounds.x&&e.x<=bounds.x+bounds.w&&e.y>=bounds.y&&e.y<=bounds.y+bounds.h)continue;
    let enter=0,leave=SENSING.warningTicks;
    for (const [pos,v,low,high] of [[e.x,e.vx,bounds.x,bounds.x+bounds.w],[e.y,e.vy,bounds.y,bounds.y+bounds.h]]) {
      if(!v){if(pos<low||pos>high){leave=-1;break;}continue;}
      const a=(low-pos)/v,b=(high-pos)/v;
      enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
    }
    if(enter<=leave&&leave>=0&&enter<=SENSING.warningTicks)out.push({...e,seconds:Math.max(1,Math.ceil(enter/60))});
  }
  return out.sort((a,b)=>a.seconds-b.seconds||a.distance-b.distance);
}
