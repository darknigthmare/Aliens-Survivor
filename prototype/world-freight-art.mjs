import {FREIGHT,freightAction,heldCrate} from "./world-freight.mjs";
import {LOADER_LOAD} from "./world-vehicles.mjs";
import {drawFreightCase} from "./world-loader-art.mjs";

const AMBER="#ffd276", MINT="#9aefc5", INK="#061516";
const TURN=2*Math.PI;

function dock(ctx,at,scale,supplies,arriving){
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
    ctx.translate(0,-r);ctx.scale(1/scale,1/scale);
    const text="QUAI · "+supplies+(supplies>1?" SOINS":" SOIN");
    ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
    const w=ctx.measureText(text).width+14;
    ctx.fillStyle=INK;ctx.fillRect(-w/2,-21,w,17);
    ctx.fillStyle=c;ctx.fillRect(-w/2,-21,2.5,17);ctx.fillText(text,0,-12);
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

export function drawFreight(ctx,world,s,camera,image){
  const at=world.freight.dock;
  if(s.zone!==at.zone)return;
  const {x,y,w,h,scale}=camera;
  const near=(p,r)=>p.x>x-r&&p.x<x+w+r&&p.y>y-r&&p.y<y+h+r;
  const v=s.vehicles[s.seat],held=heldCrate(s);
  const pilot=v?.kind==="loader";
  if(near(at,6))dock(ctx,at,scale,s.freight.supplies,pilot&&!!held);
  for(const crate of s.freight.crates){
    if(crate.state==="held"||crate.zone!==s.zone||!near(crate,3))continue;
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
