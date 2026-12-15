// ORI · caisson télémétrique sur le toit, marqueur fixe et jauge de remise.
// Les dimensions suivent la silhouette de chaque véhicule à l’échelle du monde.
import {contextProjection,drawUpright} from "./mission-projection.mjs";
import {vehicleObliqueLayout} from "./world-vehicles.mjs";

export function drawMedevac(ctx,s,c,reduced=false,vehicleArt){
  if(!s.medevac?.carrier)return;
  const v=s.vehicles[s.seat];
  if(!v||v.zone!==s.zone||v.x<c.x-14||v.x>c.x+c.w+14||v.y<c.y-14||v.y>c.y+c.h+14)return;
  const large=v.kind==="dropship",care=s.stretcher.stability/100;
  const tone=care<=.2?"#ff8b67":care<.6?"#ffd180":"#8ff1c5";
  const box=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  ctx.save();
  ctx.translate(v.x,v.y);
  const layout=vehicleObliqueLayout(v,vehicleArt,contextProjection(ctx));
  const paint=()=>{
    if(large)ctx.scale(1.7,1.7);
    box("#061419b0",-1.02,-.58,2.24,1.6);
    box("#c0caba",-1.1,-.8,2.2,1.6);
    box("#19343b",-1,-.7,2,1.4);
    box("#0a1a1f",-.82,-.6,1.64,1.2);
    for(const side of [-1,1]){
      box("#718b83",side*.94-.09,-.83,.18,1.66);
      box("#20333a",side*.94-.09,.36,.18,.21);
    }
    box(tone,-.66,-.16,.85,.29);
    box(tone,-.38,-.44,.29,.85);
    box("#435759",.4,-.48,.21,.96);
    box(tone,.4,.48-.96*care,.21,.96*care);
    const fraction=s.medevac.elapsed/3;
    if(fraction>0){
      box("#102324",-1,.84,2,.19);
      box("#ddffcf",-1,.84,2*fraction,.19);
    }
    if(!reduced)ctx.globalAlpha*=.78+.22*Math.sin(s.time*4);
    box(tone,-.52,-.8,1.04,.1);
  };
  if(layout){
    // The same image-space roof point and residual rotation as the selected
    // hull. Cancel camera squash so cross and stability gauge stay legible.
    drawUpright(ctx,0,0,()=>{
      ctx.rotate(layout.angle);ctx.translate(layout.medicalRoof.x,layout.medicalRoof.y);paint();
    });
  }else{
    // Preserve the historical dorsal/tactical placement while a view loads.
    ctx.rotate(v.heading);ctx.translate(large?4.7:2.55,0);paint();
  }
  ctx.restore();
}
