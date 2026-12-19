// ORI — navette de fret à quatre soufflantes et balises de route.
import {SKYPORT} from "./world-convoy.mjs";
const INK="#102027",LIVE="#88f7cf",NEXT="#fed092",PAST="#a3b5b5",PI2=Math.PI*2;
function rect(ctx,fill,x,y,w,h){ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
function disk(ctx,fill,x,y,r){ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,PI2);ctx.fill();}
function pod(ctx,x,y){
  disk(ctx,INK,x,y,.81);disk(ctx,"#819697",x,y,.72);disk(ctx,"#22363b",x,y,.57);
  ctx.save();ctx.translate(x,y);
  for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);rect(ctx,"#648080",.14,-.045,.37,.11);}
  disk(ctx,INK,0,0,.24);disk(ctx,"#d49651",0,0,.16);ctx.restore();
}
function tender(ctx,e){
  ctx.save();ctx.translate(e.x,e.y);
  ctx.save();ctx.translate(1.6,2.4);ctx.rotate(e.heading);
  rect(ctx,"#07111345",-2.5,-1,5,2);
  for(const a of [-1,1])for(const b of [-1,1])disk(ctx,"#0711134a",a*1.72,b*1.6,.8);
  ctx.restore();ctx.rotate(e.heading);
  for(const a of [-1,1]){
    rect(ctx,INK,a*1.72-.34,-1.7,.68,3.4);
    rect(ctx,"#919d8a",a*1.72-.21,-1.7,.42,3.4);
    for(const b of [-1,1])pod(ctx,a*1.72,b*1.6);
  }
  rect(ctx,INK,-2.62,-.98,5.25,1.96);
  rect(ctx,"#a65736",-2.46,-.85,4.92,1.7);
  rect(ctx,"#db854d",-2.34,-.81,4.66,.28);
  rect(ctx,"#693d2e",-2.34,.57,4.66,.22);
  rect(ctx,INK,-1.95,-.65,2.77,1.3);
  for(const x of [-1.87,-.57]){
    rect(ctx,"#80755e",x,-.55,1.19,1.1);rect(ctx,"#afa184",x,-.54,1.19,.25);
    rect(ctx,GOLD,x+.48,-.64,.15,1.28);
  }
  rect(ctx,INK,.98,-.7,1.28,1.4);rect(ctx,"#5a9096",1.3,-.56,.74,1.12);
  rect(ctx,"#9dc8be",1.35,-.52,.62,.22);
  for(const sign of [-1,1]){
    rect(ctx,LIVE,2.48,sign*.67-.09,.21,.18);
    rect(ctx,"#f9976d",-2.7,sign*.55-.1,.21,.2);
  }
  ctx.restore();
}
const GOLD="#f2bc64";
function badge(ctx,x,y,n,color){
  disk(ctx,INK,x,y,10);disk(ctx,color,x,y,8.2);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle=INK;ctx.fillText(String(n),x,y+.5);
}
const color=(q,i)=>i===q.index?LIVE:i<q.index?PAST:NEXT;
export function drawConvoyRoute(ctx,s,c){
  const q=s.convoy;
  if(!q||s.zone!==SKYPORT.zone)return;
  if(q.escort.state!=="docked")tender(ctx,q.escort);
  for(let i=0;i<q.points.length;i++){
    const p=q.points[i];
    if(p.x<c.x-3||p.x>c.x+c.w+3||p.y<c.y-3||p.y>c.y+c.h+3)continue;
    ctx.save();ctx.translate(p.x,p.y);
    const tone=color(q,i);
    for(let n=0;n<12;n++){
      rect(ctx,tone,-.12,-2.3,.24,n%3?.33:.63);ctx.rotate(Math.PI/6);
    }
    ctx.scale(1/c.scale,1/c.scale);badge(ctx,0,-3*c.scale,i+1,tone);ctx.restore();
  }
}
export function drawConvoyRouteMap(ctx,s,z,{scale,ox,oy}){
  const q=s.convoy;
  if(!q||z.id!==SKYPORT.zone||!q.points.length&&q.escort.state==="docked")return;
  const px=p=>ox+p.x*scale,py=p=>oy+p.y*scale,v=s.vehicles.find(a=>a.kind==="apc");
  ctx.save();
  let start=v;
  for(let i=q.index;i<q.points.length;i++){
    const route=i===q.index&&q.path.length?q.path:[q.points[i]];
    ctx.beginPath();ctx.moveTo(px(start),py(start));
    for(const p of route)ctx.lineTo(px(p),py(p));
    ctx.setLineDash([]);ctx.lineWidth=3.5;ctx.strokeStyle=INK;ctx.stroke();
    ctx.setLineDash([6,4]);ctx.lineWidth=1.8;ctx.strokeStyle=color(q,i);ctx.stroke();
    start=q.points[i];
  }
  q.points.forEach((p,i)=>badge(ctx,px(p),py(p),i+1,color(q,i)));
  const e=q.escort;
  if(e.state!=="docked"){
    ctx.translate(px(e),py(e));ctx.rotate(e.heading);
    rect(ctx,INK,-5,-5,10,10);
    for(const x of [-3,3])for(const y of [-3,3])disk(ctx,GOLD,x,y,1.8);
    rect(ctx,LIVE,4,-1,4,2);
  }
  ctx.restore();
}
