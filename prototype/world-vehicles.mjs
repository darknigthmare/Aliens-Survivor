// Distances use world metres. Speeds, handling and weapon values are expedition game rules.
export const VEHICLE_TYPES = Object.freeze({
  apc: {label:"APC M577", length:9.2, width:3.65, forward:33, reverse:8, acceleration:10, brake:18, turn:1.25, interval:.22, shotSpeed:86, damage:28},
  dropship: {label:"UD-4L Cheyenne", length:25.2, width:10.4, forward:82, reverse:16, acceleration:22, brake:31, turn:.85, interval:.38, shotSpeed:114, damage:50}
});

export function makeVehicle(def) {
  return {kind:def.kind, zone:def.zone, x:def.x, y:def.y, heading:def.heading ?? 0,
    speed:0, airborne:false, cooldown:0, flash:0};
}

function canOccupy(v,zone,x,y,heading,airborne,blocked) {
  const spec=VEHICLE_TYPES[v.kind], a=spec.length/2, b=spec.width/2;
  const cos=Math.cos(heading), sin=Math.sin(heading), c=Math.abs(cos), s=Math.abs(sin);
  const ex=a*c+b*s, ey=a*s+b*c;
  if (x<ex || x>zone.w-ex || y<ey || y>zone.h-ey) return false;
  if (airborne) return zone.exterior;

  // Check the oriented vehicle envelope against axis-aligned walls, including wing tips.
  for (const [left,top,width,height] of zone.walls ?? []) {
    const hx=width/2, hy=height/2, dx=left+hx-x, dy=top+hy-y;
    if (Math.abs(dx)>=hx+ex || Math.abs(dy)>=hy+ey) continue;
    if (Math.abs(dx*cos+dy*sin)>=a+hx*c+hy*s) continue;
    if (Math.abs(-dx*sin+dy*cos)>=b+hx*s+hy*c) continue;
    return false;
  }
  // The caller can supply additional temporary obstacles in its collision query.
  const spread=a-b;
  for (let i=-1;i<=1;i++) {
    if (blocked(x+cos*spread*i,y+sin*spread*i,b)) return false;
  }
  return true;
}

export function toggleFlight(v,zone,blocked) {
  if (v.kind!=="dropship" || !zone.exterior || Math.abs(v.speed)>2 ||
      !canOccupy(v,zone,v.x,v.y,v.heading,false,blocked)) return false;
  v.speed=0;
  v.airborne=!v.airborne;
  return true;
}

const axis=value=>Math.max(-1,Math.min(1,Number(value)||0));
function moveTick(v,input,dt,zone,blocked) {
  const k=VEHICLE_TYPES[v.kind], forward=axis(input.forward);
  const target=forward*(forward<0?k.reverse:k.forward);
  const slowing=v.speed*target<=0 || Math.abs(target)<Math.abs(v.speed);
  const change=(slowing?k.brake:k.acceleration)*dt;
  v.speed+=Math.sign(target-v.speed)*Math.min(Math.abs(target-v.speed),change);

  const steering=v.airborne?1:Math.sign(v.speed)*Math.min(1,Math.abs(v.speed)/3);
  const angle=v.heading+axis(input.turn)*k.turn*steering*dt;
  if (angle!==v.heading && canOccupy(v,zone,v.x,v.y,angle,v.airborne,blocked)) {
    v.heading=Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  if (!v.speed) return;
  const nx=v.x+Math.cos(v.heading)*v.speed*dt, ny=v.y+Math.sin(v.heading)*v.speed*dt;
  if (canOccupy(v,zone,nx,ny,v.heading,v.airborne,blocked)) { v.x=nx;v.y=ny; }
  else v.speed=0;
}

export function stepVehicle(v,input,dt,zone,blocked) {
  if (!Number.isFinite(dt) || dt<=0) return null;
  const time=Math.min(dt,.25);
  v.cooldown=Math.max(0,v.cooldown-time);
  v.flash=Math.max(0,v.flash-time);
  if (!zone.exterior || (v.kind==="dropship" && !v.airborne)) return null;
  const steps=Math.ceil(time*60);
  for (let i=0;i<steps;i++) moveTick(v,input,time/steps,zone,blocked);
  if (!input.fire || v.cooldown>0) return null;
  const k=VEHICLE_TYPES[v.kind], cos=Math.cos(v.heading), sin=Math.sin(v.heading);
  const muzzle=k.length*.5, side=v.kind==="apc"?k.width*.14:0;
  const x=v.x+cos*muzzle-sin*side, y=v.y+sin*muzzle+cos*side;
  v.cooldown=k.interval;v.flash=.095;
  return {x,y,vx:cos*k.shotSpeed,vy:sin*k.shotSpeed,life:2.1,damage:k.damage};
}

export function findExit(v,zone,blocked) {
  if (v.airborne || Math.abs(v.speed)>.65 || !zone.exterior) return null;
  const k=VEHICLE_TYPES[v.kind], radius=.43;
  const exits=v.kind==="apc" ? [[Math.PI/2,k.width/2],[-Math.PI/2,k.width/2],[Math.PI,k.length/2]]
    : [[Math.PI,k.length/2],[Math.PI/2,k.width/2],[-Math.PI/2,k.width/2]];
  for (const [offset,edge] of exits) {
    const a=v.heading+offset, cos=Math.cos(a), sin=Math.sin(a);
    let position=null;
    for (let distance=edge;distance<=edge+.95;distance+=.18) {
      const x=v.x+cos*distance, y=v.y+sin*distance;
      if (x<radius || y<radius || x>zone.w-radius || y>zone.h-radius || blocked(x,y,radius)) {
        position=null;break;
      }
      position={x,y};
    }
    if (position) { v.speed=0; return position; }
  }
  return null;
}

export function loadVehicleArt() {
  const art={};
  for (const name of ["m577","ud4l"]) {
    const im=new Image();
    if (name==="ud4l") im.addEventListener("load",()=>{
      const shadow=document.createElement("canvas");
      shadow.width=im.naturalWidth;shadow.height=im.naturalHeight;
      const g=shadow.getContext("2d");
      if (!g) return;
      g.drawImage(im,0,0);
      g.globalCompositeOperation="source-in";
      g.fillStyle="#071116";g.fillRect(0,0,shadow.width,shadow.height);
      art.dropshipShadow=shadow;
    });
    im.src=new URL(`../assets/vehicles/expedition/${name}.png`,import.meta.url);
    art[name==="m577"?"apc":"dropship"]=im;
  }
  return art;
}

export function drawVehicle(ctx,v,art) {
  const k=VEHICLE_TYPES[v.kind], image=art[v.kind];
  ctx.save();
  ctx.translate(v.x,v.y);
  if (v.airborne) {
    ctx.save();
    ctx.translate(2,3.8);ctx.rotate(v.heading);
    if (art.dropshipShadow) {
      ctx.globalAlpha*=.42;
      ctx.drawImage(art.dropshipShadow,-k.length/2,-k.width/2,k.length,k.width);
    } else {
      ctx.fillStyle="rgba(5,12,15,.35)";
      ctx.beginPath();ctx.ellipse(0,0,k.length*.42,k.width*.35,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  ctx.rotate(v.heading);
  if (v.airborne) {
    ctx.fillStyle="rgba(168,218,222,.46)";
    for (const side of [-1,1]) {
      ctx.beginPath(); ctx.ellipse(-k.length*.07,side*k.width*.34,1.1,.45,0,0,Math.PI*2);ctx.fill();
    }
  }
  if (image?.complete && image.naturalWidth) {
    ctx.drawImage(image,-k.length/2,-k.width/2,k.length,k.width);
  } else {
    ctx.fillStyle="#7a8178";ctx.fillRect(-k.length/2,-k.width/2,k.length,k.width);
    ctx.fillStyle="#aebabb";ctx.fillRect(k.length*.24,-k.width*.3,k.length*.13,k.width*.6);
  }
  if (v.flash>0) {
    const side=v.kind==="apc"?k.width*.14:0;
    ctx.fillStyle="#ffe5a0";ctx.beginPath();ctx.moveTo(k.length/2,side-.25);
    ctx.lineTo(k.length/2+1.8,side);ctx.lineTo(k.length/2,side+.25);ctx.fill();
  }
  ctx.restore();
}
