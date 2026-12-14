// Distances use world metres. Speeds, handling and weapon values are expedition game rules.
import {newMaintenance,validMaintenance,travelWear,impactVehicle,driveFactor,steeringFactor} from "./world-maintenance.mjs";
import {contextProjection,drawUpright,groundScale} from "./mission-projection.mjs";
export const VEHICLE_TYPES = Object.freeze({
  apc: {label:"APC M577", length:9.2, width:3.65, forward:33, reverse:8, acceleration:10, brake:18, turn:1.25, interval:.22, shotSpeed:86, damage:28},
  loader: {label:"Power Loader", length:2.4, width:1.9, forward:4.2, reverse:2, acceleration:5, brake:9, turn:2},
  dropship: {label:"UD-4L Cheyenne", length:25.2, width:10.4, forward:82, reverse:16, acceleration:22, brake:31, turn:.85, interval:.38, shotSpeed:114, damage:50}
});
export const LOADER_LOAD=Object.freeze({offset:1.62,radius:.7});
// One authored, gear-retracted east view. It remains separate from the landed
// V156 pose; these are not an eight-direction or landing animation set.
export const CHEYENNE_VIEW_V155=Object.freeze({
  id:"vehicle_ud4l__three_quarter_east",
  path:"assets/vehicles/individual_v155/ud4l__three_quarter_east.png",
  anchor:Object.freeze([.503,.575]),
  medicalRoof:Object.freeze([.65,.44]),
  opaqueWidthFraction:(1490-55)/1536,
  headingWindow:Math.PI/24,
  visualStatus:"GENERATED_REVIEW_PENDING"
});
// Static east-facing chassis. The pivot locates the centre of its ground
// footprint; wheels and turrets are not an animation or mirrored turn-around.
export const APC_VIEW_V156=Object.freeze({
  id:"vehicle_m577__three_quarter_east",
  path:"assets/vehicles/individual_v156/m577__three_quarter_east.png",
  anchor:Object.freeze([.5,.7]),
  medicalRoof:Object.freeze([.6,.37]),
  opaqueWidthFraction:(1731-43)/1774,
  headingWindow:Math.PI/24,
  visualStatus:"GENERATED_REVIEW_PENDING"
});
// Dedicated deployed-gear pose. Its pivot is under the fuselage, between the
// three footpads. The physical footprint and flight state remain unchanged.
export const CHEYENNE_LANDED_VIEW_V156=Object.freeze({
  id:"vehicle_ud4l__landed_three_quarter_east",
  path:"assets/vehicles/individual_v156/ud4l__landed_three_quarter_east.png",
  anchor:Object.freeze([.5,.87]),
  medicalRoof:Object.freeze([.65,.32]),
  opaqueWidthFraction:(1947-36)/1984,
  headingWindow:Math.PI/24,
  visualStatus:"GENERATED_REVIEW_PENDING"
});
// Dedicated opposite-flank artwork. These west-facing poses are never mirrored
// from an east image. Their physical heading stays separate from the small
// residual screen rotation, so a west-facing hull is never painted upside down.
export const APC_WEST_VIEW_V157=Object.freeze({
  id:"vehicle_m577__three_quarter_west",
  path:"assets/vehicles/individual_v157/m577__three_quarter_west.png",
  anchor:Object.freeze([.5,.7]),
  medicalRoof:Object.freeze([.4,.37]),
  opaqueWidthFraction:(1741-42)/1774,
  authoredHeading:Math.PI,
  headingWindow:Math.PI/24,
  visualStatus:"GENERATED_REVIEW_PENDING"
});
export const CHEYENNE_WEST_VIEW_V157=Object.freeze({
  id:"vehicle_ud4l__three_quarter_west",
  path:"assets/vehicles/individual_v157/ud4l__three_quarter_west.png",
  anchor:Object.freeze([.5,.87]),
  medicalRoof:Object.freeze([.35,.32]),
  opaqueWidthFraction:(1952-38)/1983,
  authoredHeading:Math.PI,
  headingWindow:Math.PI/24,
  visualStatus:"GENERATED_REVIEW_PENDING"
});
export const CHEYENNE_LANDED_WEST_VIEW_V157=Object.freeze({
  id:"vehicle_ud4l__landed_three_quarter_west",
  path:"assets/vehicles/individual_v157/ud4l__landed_three_quarter_west.png",
  anchor:Object.freeze([.5,.87]),
  medicalRoof:Object.freeze([.35,.32]),
  opaqueWidthFraction:(1965-38)/1984,
  authoredHeading:Math.PI,
  headingWindow:Math.PI/24,
  visualStatus:"GENERATED_REVIEW_PENDING"
});
const TAU=2*Math.PI, BOARD_SPEED=.65;

export function makeVehicle(def) {
  return {kind:def.kind, zone:def.zone, x:def.x, y:def.y, heading:def.heading ?? 0,
    speed:0, airborne:false, cooldown:0, flash:0,maintenance:newMaintenance(),...(def.kind==="loader"?{stride:0}:{})};
}

// Distance to the footprint, in metres. A point inside the hull has zero clearance.
function clearance(dx,dy,cos,sin,a,b) {
  return Math.hypot(Math.max(0,Math.abs(dx*cos+dy*sin)-a),Math.max(0,Math.abs(-dx*sin+dy*cos)-b));
}
export function vehicleDistance(v,x,y) {
  const k=VEHICLE_TYPES[v.kind];
  return clearance(x-v.x,y-v.y,Math.cos(v.heading),Math.sin(v.heading),k.length/2,k.width/2);
}

export function boardingDistance(v,player) {
  if(v.airborne || Math.abs(v.speed)>BOARD_SPEED) return Infinity;
  const d=vehicleDistance(v,player.x,player.y);
  return d<=2 ? d : Infinity;
}

// Separating axes of both oriented hulls. Consider only craft at the same altitude.
function intersectsFleet(v,vehicles,x,y,cos,sin,a,b,airborne) {
  for(const other of vehicles) {
    if(other===v || other.zone!==v.zone || !!other.airborne!==airborne) continue;
    const k=VEHICLE_TYPES[other.kind], h=k.length/2, w=k.width/2;
    const u=Math.cos(other.heading), t=Math.sin(other.heading);
    const c=Math.abs(cos*u+sin*t), s=Math.abs(sin*u-cos*t);
    const overlaps=(dx,dy)=>Math.abs(dx*cos+dy*sin)<a+h*c+w*s && Math.abs(-dx*sin+dy*cos)<b+h*s+w*c &&
      Math.abs(dx*u+dy*t)<h+a*c+b*s && Math.abs(-dx*t+dy*u)<w+a*s+b*c;
    if(!overlaps(other.x-x,other.y-y)) continue;
    // Old saves could park these two hulls on top of each other. Let the APC
    // drive out only if they already overlap and the motion is away from the ship.
    if(v.kind==="apc" && other.kind==="dropship" && (x!==v.x || y!==v.y) &&
       (x-v.x)*(v.x-other.x)+(y-v.y)*(v.y-other.y)>=0 && overlaps(other.x-v.x,other.y-v.y)) continue;
    return true;
  }
  return false;
}

function diskBlocked(v,zone,x,y,r,blocked,vehicles) {
  if(x<r || y<r || x>zone.w-r || y>zone.h-r || blocked?.(x,y,r)) return true;
  const cargo=blocked?.cargo;
  if(cargo && Math.hypot(cargo.x-x,cargo.y-y)<r+LOADER_LOAD.radius) return true;
  if(blocked?.obstacles?.some(o=>Math.hypot(o.x-x,o.y-y)<r+LOADER_LOAD.radius)) return true;
  for(const [left,top,w,h] of zone.walls??[]) {
    const dx=Math.max(left-x,0,x-left-w),dy=Math.max(top-y,0,y-top-h);
    if(dx*dx+dy*dy<r*r) return true;
  }
  return vehicles.some(other=>other!==v && other.zone===v.zone && !other.airborne && vehicleDistance(other,x,y)<r);
}

function canOccupy(v,zone,x,y,heading,airborne,blocked,vehicles,loaded=false) {
  if(!zone.exterior || (zone.id!==undefined && v.zone!==zone.id)) return false;
  const spec=VEHICLE_TYPES[v.kind], a=spec.length/2, b=spec.width/2;
  const cos=Math.cos(heading), sin=Math.sin(heading), c=Math.abs(cos), s=Math.abs(sin);
  const ex=a*c+b*s, ey=a*s+b*c;
  if (x<ex || x>zone.w-ex || y<ey || y>zone.h-ey) return false;
  if (intersectsFleet(v,vehicles,x,y,cos,sin,a,b,airborne)) return false;
  if (airborne) return v.kind==="dropship";
  const cargo=blocked?.cargo;
  if(cargo && clearance(cargo.x-x,cargo.y-y,cos,sin,a,b)<LOADER_LOAD.radius) return false;
  if(blocked?.obstacles?.some(o=>clearance(o.x-x,o.y-y,cos,sin,a,b)<LOADER_LOAD.radius)) return false;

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
    if (blocked?.(x+cos*spread*i,y+sin*spread*i,b)) return false;
  }
  if(loaded && v.kind==="loader") {
    const {offset,radius}=LOADER_LOAD;
    return !diskBlocked(v,zone,x+cos*offset,y+sin*offset,radius,blocked,vehicles);
  }
  return true;
}

export function vehicleFits(v,zone,vehicles=[],loaded=false) {
  return canOccupy(v,zone,v.x,v.y,v.heading,!!v.airborne,null,vehicles,loaded);
}

// A winch draws the disabled chassis without changing its orientation.
// Test the same oriented footprint and clearances as a normally driven vehicle.
export function winchStep(v,x,y,zone,vehicles,obstacles,cab){
  const test=()=>false;
  test.obstacles=obstacles;
  if(v.airborne)return "blocked";
  if(!canOccupy(v,zone,x,y,v.heading,false,test,vehicles)){
    // At a sideways approach the centre distance alone can suggest contact
    // even with a reel between both vehicles. Only the tug may stop the pull.
    const rest=vehicles.filter(o=>o!==cab);
    return canOccupy(v,zone,x,y,v.heading,false,test,rest)?"hitched":"blocked";
  }
  v.x=x;v.y=y;v.speed=0;
  return "moving";
}

export function validVehicle(v,def,zone) {
  if(!v || !def || !zone?.exterior || v.kind!==def.kind || v.zone!==def.zone || v.zone!==zone.id ||
     !Object.hasOwn(VEHICLE_TYPES,v.kind) || typeof v.airborne!=="boolean" || !validMaintenance(v.maintenance) ||
     ![v.x,v.y,v.speed,v.heading,v.cooldown,v.flash].every(Number.isFinite)) return false;
  const k=VEHICLE_TYPES[v.kind];
  const maxFlash=v.kind==="loader" ? .18 : .095;
  if(v.speed < -k.reverse || v.speed>k.forward || v.cooldown<0 || v.cooldown>(k.interval??0) ||
     v.flash<0 || v.flash>maxFlash || v.x<0 || v.x>zone.w || v.y<0 || v.y>zone.h) return false;
  if(v.airborne && v.kind!=="dropship") return false;
  if(v.kind==="dropship" && !v.airborne && v.speed!==0) return false;
  // Old maps could have different wall geometry when these vehicles were parked.
  if(v.kind!=="loader") return true;
  return Number.isFinite(v.stride) && v.stride>=0 && v.stride<TAU && vehicleFits(v,zone);
}

export function toggleFlight(v,zone,blocked,vehicles=[]) {
  if(v.kind!=="dropship" || !zone.exterior || Math.abs(v.speed)>2) return false;
  if(!v.airborne && !v.maintenance.fuel) return false;
  // Lift vertically out of a legacy APC overlap, never land on it.
  const ground=v.airborne ? vehicles : vehicles.filter(other=>other.kind!=="apc");
  if(!canOccupy(v,zone,v.x,v.y,v.heading,false,blocked,ground)) return false;
  if(v.airborne) {
    if(!exitPosition(v,zone,blocked,vehicles)) return false;
  } else if(!canOccupy(v,zone,v.x,v.y,v.heading,true,blocked,vehicles)) return false;
  v.speed=0;
  v.airborne=!v.airborne;
  return true;
}

const axis=value=>Math.max(-1,Math.min(1,Number(value)||0));
function moveTick(v,input,dt,zone,blocked,vehicles) {
  const k=VEHICLE_TYPES[v.kind], loader=v.kind==="loader", loaded=loader && !!input.loaded;
  const forward=input.brake?0:axis(input.forward);
  const target=forward*(forward<0?k.reverse:k.forward)*(loaded||input.rescuing ? .65 : 1)*driveFactor(v.maintenance);
  const slowing=v.speed*target<=0 || Math.abs(target)<Math.abs(v.speed);
  const change=(input.brake?k.brake*1.7:slowing?k.brake:k.acceleration)*dt*(input.navigation&&(slowing||input.brake)?1.3:1);
  v.speed+=Math.sign(target-v.speed)*Math.min(Math.abs(target-v.speed),change);

  const steering=loader||v.airborne?1:Math.sign(v.speed)*Math.min(1,Math.abs(v.speed)/3);
  const side=input.turn<0?"left":"right",integrity=input.sides?.[side]??100;
  const control=(input.navigation?1.15:1)*(.4+.6*Math.min(1,integrity/50));
  const turn=axis(input.turn)*k.turn*steering*dt*(loaded||input.rescuing ? .75 : 1)*steeringFactor(v.maintenance)*control,angle=v.heading+turn;
  let radians=0,metres=0;
  if (turn && canOccupy(v,zone,v.x,v.y,angle,v.airborne,blocked,vehicles,loaded)) {
    v.heading=Math.atan2(Math.sin(angle),Math.cos(angle));
    radians=Math.abs(turn);
    if(loader) v.stride=(v.stride+radians*2)%TAU;
  }
  if (v.speed) {
    const nx=v.x+Math.cos(v.heading)*v.speed*dt, ny=v.y+Math.sin(v.heading)*v.speed*dt;
    if (canOccupy(v,zone,nx,ny,v.heading,v.airborne,blocked,vehicles,loaded)) {
      v.x=nx;v.y=ny;
      metres=Math.abs(v.speed)*dt;
      // A pair of alternating steps covers 1.6 m. Reverse plays the same cycle back.
      if(loader) v.stride=(v.stride+TAU+v.speed*dt*TAU/1.6)%TAU;
    } else {
      impactVehicle(v,k,turn&&input.sides?{sides:input.sides,side}:null);
      v.speed=0;
    }
  }
  travelWear(v,metres,radians,dt,loaded||input.rescuing,input.mechanic);
}

export function stepVehicle(v,input,dt,zone,blocked,vehicles=[]) {
  if (!Number.isFinite(dt) || dt<=0) return null;
  const time=Math.min(dt,.25);
  v.cooldown=Math.max(0,v.cooldown-time);
  v.flash=Math.max(0,v.flash-time);
  if (!zone.exterior || (v.kind==="dropship" && !v.airborne)) return null;
  const steps=Math.ceil(time*60);
  for (let i=0;i<steps;i++) moveTick(v,input,time/steps,zone,blocked,vehicles);
  if (v.kind==="loader") return null;
  if (!input.fire || v.cooldown>0) return null;
  const k=VEHICLE_TYPES[v.kind], cos=Math.cos(v.heading), sin=Math.sin(v.heading);
  const muzzle=k.length*.5, side=v.kind==="apc"?k.width*.14:0;
  const x=v.x+cos*muzzle-sin*side, y=v.y+sin*muzzle+cos*side;
  v.cooldown=k.interval;v.flash=.095;
  return {x,y,vx:cos*k.shotSpeed,vy:sin*k.shotSpeed,life:2.1,damage:k.damage};
}

function exitPosition(v,zone,blocked,vehicles) {
  const k=VEHICLE_TYPES[v.kind], radius=.43;
  const exits=v.kind==="apc" ? [[Math.PI/2,k.width/2],[-Math.PI/2,k.width/2],[Math.PI,k.length/2]]
    : [[Math.PI,k.length/2],[Math.PI/2,k.width/2],[-Math.PI/2,k.width/2]];
  for (const [offset,edge] of exits) {
    const a=v.heading+offset, cos=Math.cos(a), sin=Math.sin(a);
    let position=null;
    for (let distance=edge;distance<=edge+.95;distance+=.18) {
      const x=v.x+cos*distance, y=v.y+sin*distance;
      if (diskBlocked(v,zone,x,y,radius,blocked,vehicles)) {
        position=null;break;
      }
      position={x,y};
    }
    if (position) return position;
  }
  return null;
}

export function findExit(v,zone,blocked,vehicles=[]) {
  if (v.airborne || Math.abs(v.speed)>BOARD_SPEED || !zone.exterior) return null;
  const position=exitPosition(v,zone,blocked,vehicles);
  if(position) v.speed=0;
  return position;
}

import {drawLoader} from "./world-loader-art.mjs";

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
  // Keep literal URLs so the standalone exporter can embed every authored PNG.
  for(const [key,src] of [
    ["dropshipThreeQuarter",new URL("../assets/vehicles/individual_v155/ud4l__three_quarter_east.png",import.meta.url)],
    ["apcThreeQuarter",new URL("../assets/vehicles/individual_v156/m577__three_quarter_east.png",import.meta.url)],
    ["dropshipLandedThreeQuarter",new URL("../assets/vehicles/individual_v156/ud4l__landed_three_quarter_east.png",import.meta.url)],
    ["apcThreeQuarterWest",new URL("../assets/vehicles/individual_v157/m577__three_quarter_west.png",import.meta.url)],
    ["dropshipThreeQuarterWest",new URL("../assets/vehicles/individual_v157/ud4l__three_quarter_west.png",import.meta.url)],
    ["dropshipLandedThreeQuarterWest",new URL("../assets/vehicles/individual_v157/ud4l__landed_three_quarter_west.png",import.meta.url)]
  ]){
    const oblique=new Image();
    oblique.src=src;
    art[key]=oblique;
  }
  return art;
}

// Damage follows the affected end of the chassis. Fixed marks stay legible in
// reduced-motion mode and do not replay a collision when a save is loaded.
function drawServiceMarks(ctx,v) {
  const m=v.maintenance;
  if(!m || (m.drive>=85 && m.steering>=85 && m.fuel>20)) return;
  const {length,width}=VEHICLE_TYPES[v.kind];
  const size=Math.max(.22,Math.min(.7,width*.16));
  ctx.save();
  ctx.translate(v.x,v.y);
  ctx.rotate(v.heading);
  for(const end of [-1,1]) {
    const integrity=end<0?m.drive:m.steering;
    if(integrity>=85) continue;
    ctx.save();
    ctx.translate(end*length*.32,end*width*.24);
    ctx.scale(size,size);
    ctx.fillStyle="#130f0ae0";
    ctx.beginPath();ctx.ellipse(0,0,1.3,1,.3,0,TAU);ctx.fill();
    ctx.strokeStyle=!integrity?"#ff8b67":integrity<35?"#ffbd56":"#d6b38a";
    ctx.lineWidth=!integrity ? .42 : .25;
    ctx.beginPath();
    ctx.moveTo(-.7,-.65);ctx.lineTo(.7,.65);
    if(!integrity) {ctx.moveTo(-.7,.65);ctx.lineTo(.7,-.65);}
    else {ctx.moveTo(.05,-.65);ctx.lineTo(.85,.08);}
    ctx.stroke();
    ctx.restore();
  }
  if(m.fuel<=20) {
    ctx.translate(-length*.23,width*.36);
    ctx.scale(size,size);
    ctx.fillStyle="#101816";
    ctx.fillRect(-1.5,-.85,3,1.7);
    ctx.strokeStyle=m.fuel?"#f6c362":"#ff8b67";
    ctx.lineWidth=.2;
    ctx.strokeRect(-1.1,-.55,2,.95);
    ctx.fillStyle=ctx.strokeStyle;
    ctx.fillRect(1,-.28,.25,.42);
    if(m.fuel) ctx.fillRect(-.9,-.35,.35,.55);
  }
  ctx.restore();
}

// Layout shared by the hull and its ORI medical attachment. Roof points are
// visual metadata on each inspected image, not new physical/canonical mounts.
export function vehicleObliqueLayout(v,art,projection){
  if(projection!=="three-quarter"||v.kind==="loader")return null;
  const k=VEHICLE_TYPES[v.kind],west=Math.cos(v.heading)<0;
  const view=v.kind==="apc"&&!v.airborne?(west?APC_WEST_VIEW_V157:APC_VIEW_V156):
    v.kind==="dropship"?(v.airborne?(west?CHEYENNE_WEST_VIEW_V157:CHEYENNE_VIEW_V155):
      (west?CHEYENNE_LANDED_WEST_VIEW_V157:CHEYENNE_LANDED_VIEW_V156)):null;
  const key=v.kind==="apc"?"apcThreeQuarter":v.airborne?"dropshipThreeQuarter":"dropshipLandedThreeQuarter";
  const image=art?.[key+(west?"West":"")];
  const delta=v.heading-(view?.authoredHeading??0),residual=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(!view||!Number.isFinite(residual)||Math.abs(residual)>view.headingWindow+1e-12||
    !image?.complete||!(image.naturalWidth>0&&image.naturalHeight>0))return null;
  const width=k.length/view.opaqueWidthFraction,height=width*image.naturalHeight/image.naturalWidth;
  return {view,image,width,height,angle:Math.atan2(Math.sin(residual)*groundScale(projection),Math.cos(residual)),
    medicalRoof:{x:(view.medicalRoof[0]-view.anchor[0])*width,y:(view.medicalRoof[1]-view.anchor[1])*height}};
}

export function drawVehicle(ctx,v,art,operation) {
  if(v.kind==="loader"){
    drawLoader(ctx,v,LOADER_LOAD.offset,operation);
    drawServiceMarks(ctx,v);
    return;
  }
  const k=VEHICLE_TYPES[v.kind],image=art[v.kind],layout=vehicleObliqueLayout(v,art,contextProjection(ctx));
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
  const hoverLight=()=>{
    ctx.fillStyle="rgba(168,218,222,.46)";
    for (const side of [-1,1]) {
      ctx.beginPath(); ctx.ellipse(-k.length*.07,side*k.width*.34,1.1,.45,0,0,Math.PI*2);ctx.fill();
    }
  };
  if(layout){
    // Shadows and hover lights remain on the physical ground plane. The
    // authored hull keeps its height instead of being squashed a second time.
    if(v.airborne){ctx.save();ctx.rotate(v.heading);hoverLight();ctx.restore();}
    drawUpright(ctx,0,0,()=>{
      const {view,image,width,height,angle}=layout;
      ctx.save();
      ctx.rotate(angle);
      ctx.drawImage(image,-view.anchor[0]*width,-view.anchor[1]*height,width,height);
      ctx.restore();
    });
    // The existing muzzle flash still follows the physical heading.
    ctx.rotate(v.heading);
  } else {
    ctx.rotate(v.heading);
    if(v.airborne)hoverLight();
    if (image?.complete && image.naturalWidth) {
      ctx.drawImage(image,-k.length/2,-k.width/2,k.length,k.width);
    } else {
      ctx.fillStyle="#7a8178";ctx.fillRect(-k.length/2,-k.width/2,k.length,k.width);
      ctx.fillStyle="#aebabb";ctx.fillRect(k.length*.24,-k.width*.3,k.length*.13,k.width*.6);
    }
  }
  if (v.flash>0) {
    const side=v.kind==="apc"?k.width*.14:0;
    ctx.fillStyle="#ffe5a0";ctx.beginPath();ctx.moveTo(k.length/2,side-.25);
    ctx.lineTo(k.length/2+1.8,side);ctx.lineTo(k.length/2,side+.25);ctx.fill();
  }
  ctx.restore();
  drawServiceMarks(ctx,v);
}
