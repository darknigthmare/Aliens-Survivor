// Dessins ORI en mètres sur les châssis du dépôt. Le vérin rejoint le bord
// de la coque orientée. La sellette libre suit la rotation du Power Loader.
import {rect,panel,disk,strut} from "./world-hardware-art.mjs";
import {VEHICLE_TYPES} from "./world-vehicles.mjs";
import {CLEARANCE,REPAIR_SECONDS} from "./world-trailer.mjs";

const ink="#111b21",steel="#819394",amber="#d58936",mint="#87e7c4";
function bogie(g,x,y,angle,lamp){
  g.save();g.translate(x,y);
  panel(g,amber,-.69,-.21,1.38,.42,.085);
  for(const s of [-1,1]){
    g.save();g.translate(s*.45,0);g.rotate(angle);
    rect(g,ink,-.2,-.18,.4,.36);
    rect(g,steel,-.14,-.125,.28,.25);
    for(const i of [-1,0,1])rect(g,"#2c373e",i*.106-.022,-.12,.044,.24);
    g.restore();
  }
  disk(g,ink,0,0,.165);disk(g,lamp,0,0,.103);
  g.restore();
}

export function drawTrailer(ctx,s,c,reduced=false){
  const t=s.trailer,a=s.vehicles.find(v=>v.kind==="apc"),b=s.vehicles[s.seat];
  const dx=b.x-a.x,dy=b.y-a.y,dir=Math.atan2(dy,dx),local=dir-a.heading;
  const span=Math.hypot(dx,dy),{length,width}=VEHICLE_TYPES.apc;
  const rim=Math.min(length/2/Math.abs(Math.cos(local)),width/2/Math.abs(Math.sin(local)));
  const lamp=t.phase==="ready"?mint:t.obstructed?"#ff724e":"#ffe092";
  ctx.save();ctx.translate(a.x,a.y);
  ctx.save();ctx.rotate(a.heading);
  for(const x of [-3.08,1.72])for(const side of [-1,1])bogie(ctx,x,side*1.72,b.heading-a.heading,lamp);
  ctx.restore();
  ctx.rotate(dir);
  const reach=span-rim-.78;
  ctx.translate(rim,0);
  strut(ctx,"#081118bb",.47,-.21,.17,reach+.14,.17);
  for(const side of [-1,1]){
    const y=side*.16;
    strut(ctx,ink,.155,-.34,y*2,.24,y,reach,y);
    strut(ctx,steel,.067,-.34,y*2,.24,y,reach,y);
    disk(ctx,ink,-.34,y*2,.127);disk(ctx,amber,-.34,y*2,.075);
  }
  panel(ctx,"#b8cbcb",0,-.106,reach,.212,.05);
  panel(ctx,amber,.05,-.2,reach*.54,.4,.065);
  for(let i=.17;i<reach*.54-.06;i+=.24)strut(ctx,ink,.089,i,-.153,i+.11,.15);
  for(const x of [0,reach]){
    disk(ctx,ink,x,0,.265);disk(ctx,steel,x,0,.195);disk(ctx,lamp,x,0,.11);
  }
  const progress=t.phase==="repair"?t.elapsed/REPAIR_SECONDS:
    Math.min(1,Math.hypot(a.x-t.x,a.y-t.y)/CLEARANCE);
  ctx.translate(reach*.56,0);
  const r=Math.max(.4,7/c.scale);
  disk(ctx,ink,0,0,r);
  ctx.beginPath();ctx.arc(0,0,r*.78,-Math.PI/2,Math.PI*(progress*2-.5));
  ctx.strokeStyle=t.phase==="repair"?mint:lamp;ctx.lineWidth=r*.21;ctx.stroke();
  disk(ctx,lamp,0,0,r*(reduced||t.phase!=="repair"?.31:.32+.12*Math.sin(s.time*6)));
  ctx.restore();
}
