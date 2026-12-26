// ORI · caisson télémétrique sur le toit, marqueur fixe et jauge de remise.
// Les dimensions suivent la silhouette de chaque véhicule à l’échelle du monde.
import {rect,disk,panel,strut} from "./world-hardware-art.mjs";

export function drawMedevac(ctx,s,c,reduced=false){
  if(!s.medevac?.carrier)return;
  const v=s.vehicles[s.seat];
  if(!v||v.zone!==s.zone||v.x<c.x-14||v.x>c.x+c.w+14||v.y<c.y-14||v.y>c.y+c.h+14)return;
  const large=v.kind==="dropship",care=s.stretcher.stability/100;
  const tone=care<=.2?"#ff8b67":care<.6?"#ffd180":"#8ff1c5";
  ctx.save();
  ctx.translate(v.x,v.y);ctx.rotate(v.heading);ctx.translate(large?4.7:2.55,0);
  if(large)ctx.scale(1.7,1.7);
  rect(ctx,"#061419b0",-1.02,-.58,2.24,1.6);
  for(const [color,width] of [["#051216",.15],["#74817d",.05]])
    strut(ctx,color,width,-1,.16,-1.23,.16,-1.36,-.02,-1.36,-.25,-1.5,-.4);
  disk(ctx,"#051216",-1.5,-.4,.15);disk(ctx,"#ccd2c2",-1.5,-.4,.08);
  panel(ctx,"#c0caba",-1.1,-.8,2.2,1.6,.18);
  panel(ctx,"#19343b",-.84,-.66,1.68,1.32);
  rect(ctx,"#0a1a1f",-.73,-.52,1.46,1.04);
  for(const side of [-1,1]){
    const x=side*.94;
    rect(ctx,"#718b83",x-.09,-.78,.18,1.56);
    for(const y of [-.56,.56]){
      rect(ctx,"#20333a",x-.13,y-.12,.26,.24);
      rect(ctx,"#dee3db",x-.085,y-.09,.17,.1);
    }
  }
  rect(ctx,tone,-.66,-.16,.85,.29);
  rect(ctx,tone,-.38,-.44,.29,.85);
  rect(ctx,"#435759",.39,-.48,.23,.96);
  rect(ctx,tone,.39,.48-.96*care,.23,.96*care);
  for(let i=1;i<5;i++)rect(ctx,"#0a1a1f",.39,.48-.192*i,.23,.035);
  const fraction=s.medevac.elapsed/3;
  if(fraction>0){
    // Deux verrous rétractables au début de la remise. Les trois segments
    // restent lisibles à distance, y compris si l’immobilisation est rompue.
    const opening=reduced?1:Math.min(1,fraction*4);
    for(const side of [-1,1]){
      const x=side*(.98+.37*opening);
      panel(ctx,"#4f6260",x-.145,-.63,.29,1.26,.056);
      rect(ctx,"#b5ffdf",x-.078,-.44,.156,.88);
    }
    rect(ctx,"#102324",-1.38,.85,2.76,.39);
    for(let i=0;i<3;i++){
      const x=-1.31+i*.9;
      rect(ctx,"#536962",x,.92,.82,.24);
      rect(ctx,"#ddffcf",x,.92,.82*Math.min(1,Math.max(0,fraction*3-i)),.24);
    }
  }
  if(!reduced)ctx.globalAlpha*=.78+.22*Math.sin(s.time*4);
  rect(ctx,tone,-.52,-.8,1.04,.1);
  ctx.restore();
}
