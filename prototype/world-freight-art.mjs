import {FREIGHT,freightAction,heldCrate,stowedFreight,isBlocker,passageBlocked,PASSAGE} from "./world-freight.mjs";
import {LOADER_LOAD,vehicleDistance,VEHICLE_TYPES} from "./world-vehicles.mjs";
import {drawFreightCase,drawReel} from "./world-loader-art.mjs";

const AMBER="#ffd276", MINT="#9aefc5", INK="#061516";
const TURN=2*Math.PI;

function serviceLane(ctx,s,scale,reduced){
  const n=passageBlocked(s),tint=n?"#ff9963":MINT;
  const span=PASSAGE.width*.5,length=PASSAGE.length*.5;
  ctx.save();ctx.translate(PASSAGE.x,PASSAGE.y);
  ctx.fillStyle="#09191ca8";ctx.fillRect(-span,-length,PASSAGE.width,PASSAGE.length);
  // Les bandes sont peintes au sol. Seules les bobines bloquent le passage.
  for(const sign of [-1,1]){
    const x=sign*(span+.16);
    ctx.fillStyle=INK;ctx.fillRect(x-.17,-length,.34,PASSAGE.length);
    ctx.strokeStyle=tint;ctx.lineWidth=.2;ctx.beginPath();
    for(let i=0;i<10;i++){
      const y=-length+.1+i*.5;
      ctx.moveTo(x-sign*.15,y);ctx.lineTo(x+sign*.15,y+.28);
    }
    ctx.stroke();
    for(const dy of [-1,1]){
      ctx.fillStyle=INK;ctx.fillRect(x-.24,dy*length-.24,.48,.48);
      ctx.fillStyle=tint;ctx.fillRect(x-.15,dy*length-.15,.3,.3);
    }
  }
  for(let i=0;i<3;i++){
    const y=.62*i+1.15;
    ctx.save();ctx.globalAlpha*=reduced ? .96 : .65+.33*Math.cos(s.time*4-i*1.2);
    ctx.beginPath();ctx.moveTo(-.71,y);ctx.lineTo(0,y+.34);ctx.lineTo(.71,y);
    ctx.strokeStyle=tint;ctx.lineWidth=Math.max(.15,2/scale);ctx.stroke();ctx.restore();
  }
  ctx.restore();
}

function groundReel(ctx,c,scale,time,reduced){
  ctx.save();ctx.translate(c.x,c.y);
  ctx.scale(.01,.01);drawReel(ctx,c.id,scale);
  const r=85+(reduced?0:4*Math.sin(time*3));
  ctx.beginPath();
  for(let i=0;i<4;i++){
    const a=TURN*i/4;
    ctx.moveTo(r*Math.cos(a+.38),r*Math.sin(a+.38));ctx.arc(0,0,r,a+.38,a+1.18);
  }
  ctx.lineWidth=270/scale;ctx.strokeStyle=INK;ctx.stroke();
  ctx.lineWidth=130/scale;ctx.strokeStyle="#ff9963";ctx.stroke();
  ctx.restore();
}

// Soute à une place, visible même en vol. L'encadrement fixe au-dessus de
// la coque garde l'identifiant lisible pendant qu'elle change de cap.
export function drawHold(ctx,s,v,camera,reduced=false){
  if(!s.freight||v.zone!==s.zone||v.kind==="loader")return;
  const load=stowedFreight(s,v),pilot=s.vehicles[s.seat];
  const near=!s.trailer&&pilot?.kind==="loader"&&!v.airborne&&vehicleDistance(v,pilot.x,pilot.y)<6;
  if(!load&&!near)return;
  const {scale}=camera,side=VEHICLE_TYPES[v.kind].length*.21;
  const pulse=reduced||!near?0:Math.sin(s.time*4);
  const tint=!load?AMBER:isBlocker(load)?"#ff9963":MINT;
  ctx.save();
  ctx.translate(v.x-side*Math.cos(v.heading),v.y-side*Math.sin(v.heading));
  ctx.scale(1/scale,1/scale);
  const label=load?"SOUTE "+load.id:"SOUTE";
  ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  const w=Math.ceil(ctx.measureText(label).width/2)+4;
  ctx.fillStyle=INK;ctx.fillRect(-w,-8,w*2,16);
  ctx.strokeStyle=tint;ctx.lineWidth=1.5;
  ctx.beginPath();
  for(const sign of [-1,1]){
    const x=sign*(w+1+pulse*1.5);
    ctx.moveTo(x-sign*4,-8);ctx.lineTo(x,-8);ctx.lineTo(x,8);ctx.lineTo(x-sign*4,8);
  }
  ctx.stroke();ctx.fillStyle=tint;ctx.fillText(label,0,.5);ctx.restore();
}

function dock(ctx,at,scale,supplies,arriving,station){
  const c=supplies||arriving?MINT:AMBER;
  const r=FREIGHT.delivery;
  ctx.save();ctx.translate(at.x,at.y);
  ctx.beginPath();ctx.arc(0,0,r,0,TURN);ctx.fillStyle="#10242678";ctx.fill();
  ctx.lineWidth=3/scale;ctx.strokeStyle=INK;ctx.stroke();
  ctx.setLineDash([.6,.18]);ctx.lineWidth=1.5/scale;ctx.strokeStyle=c;ctx.stroke();ctx.setLineDash([]);
  // Couloir de dépose, deux emplacements et chevrons peints sur le béton.
  for(const side of [-1,1]){
    ctx.strokeStyle="#dde5ce96";ctx.strokeRect(-.91,side-.76,1.82,1.52);
    ctx.fillStyle=INK;ctx.fillRect(side*1.52-.19,-1.96,.38,3.92);
    ctx.strokeStyle=c;ctx.lineWidth=.21;ctx.beginPath();
    for(let i=0;i<8;i++){
      const y=-1.85+i*.46;
      ctx.moveTo(side*1.52-.16,y);ctx.lineTo(side*1.52+.16,y+.28);
    }
    ctx.stroke();
  }
  for(let i=0;i<3;i++){
    const x=-5+i*.62;
    ctx.beginPath();ctx.moveTo(x,-.45);ctx.lineTo(x+.34,0);ctx.lineTo(x,.45);
    ctx.lineWidth=4/scale;ctx.strokeStyle="#0a181999";ctx.stroke();
    ctx.lineWidth=2/scale;ctx.strokeStyle=c;ctx.stroke();
  }
  if(scale>=10){
    ctx.translate(station?2:0,station?-r-25/scale:r);ctx.scale(1/scale,1/scale);
    const text="QUAI · "+supplies+(supplies>1?" SOINS":" SOIN");
    ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
    const w=ctx.measureText(text).width+14;
    ctx.fillStyle=INK;ctx.fillRect(-w/2,4,w,17);
    ctx.fillStyle=c;ctx.fillRect(-w/2,4,2.5,17);ctx.fillText(text,0,13);
  }
  ctx.restore();
}

function guides(ctx,v,scale,held,action){
  ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.heading);
  // Deux mâchoires projetées au point de préhension. Le trait plein confirme la
  // disponibilité de l'interaction réelle, y compris les contrôles d'obstacles.
  if(!held){
    ctx.translate(LOADER_LOAD.offset,0);ctx.beginPath();
    for(const sign of [-1,1]){
      ctx.moveTo(-.5,sign*.91);ctx.lineTo(.64,sign*.91);ctx.lineTo(.64,sign*.62);
    }
  }else if(action){
    ctx.restore();ctx.save();
    ctx.beginPath();ctx.arc(action.x,action.y,LOADER_LOAD.radius,0,TURN);
  }else{
    ctx.restore();return;
  }
  ctx.strokeStyle=INK;ctx.lineWidth=4/scale;ctx.stroke();
  if(!action)ctx.setLineDash([.25,.13]);
  ctx.strokeStyle=action?MINT:AMBER;ctx.lineWidth=2/scale;ctx.stroke();
  ctx.restore();
}

export function drawFreight(ctx,world,s,camera,image,reduced=false){
  const at=world.freight.dock;
  if(s.zone!==at.zone)return;
  const {x,y,w,h,scale}=camera;
  const near=(p,r)=>p.x>x-r&&p.x<x+w+r&&p.y>y-r&&p.y<y+h+r;
  const v=s.vehicles[s.seat],held=heldCrate(s);
  const pilot=v?.kind==="loader"&&!s.trailer;
  const station=s.stretcher&&(s.stretcher.phase!=="idle"||!s.stretcher.done&&(!s.career||s.career.stage===5));
  if(near(at,6))dock(ctx,at,scale,s.freight.supplies,pilot&&!!held&&!isBlocker(held),station);
  if(near(PASSAGE,3))serviceLane(ctx,s,scale,reduced);
  for(const c of s.freight.blockers){
    if(c.state==="waiting"&&c.zone===s.zone&&near(c,1))groundReel(ctx,c,scale,s.time,reduced);
  }
  for(const crate of s.freight.crates){
    if((crate.state!=="waiting"&&crate.state!=="delivered")||crate.zone!==s.zone||!near(crate,3))continue;
    const delivered=crate.state==="delivered";
    ctx.save();ctx.translate(crate.x,crate.y);ctx.scale(.01,.01);
    drawFreightCase(ctx,image,delivered);
    if(!delivered && scale>=10){
      ctx.scale(100/scale,100/scale);
      ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillStyle=INK;ctx.fillRect(-6,-6,12,12);
      ctx.fillStyle=AMBER;ctx.fillText(crate.id,0,.5);
    }
    ctx.restore();
  }
  if(pilot)guides(ctx,v,scale,held,freightAction(world,s));
}
