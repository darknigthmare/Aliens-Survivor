// ORI — navette de fret à quatre soufflantes et balises de route.
import {SKYPORT} from "./world-convoy.mjs";
import {rect,disk,strut,panel,fan} from "./world-hardware-art.mjs";
const INK="#102027",LIVE="#88f7cf",NEXT="#fed092",PAST="#a3b5b5";
function tender(ctx,e,t){
  ctx.save();ctx.translate(e.x,e.y);
  ctx.save();ctx.translate(1.6,2.4);ctx.rotate(e.heading);
  ctx.fillStyle="#07111357";ctx.beginPath();
  ctx.moveTo(-2.6,-.61);ctx.lineTo(-2.27,-.95);ctx.lineTo(2.27,-.95);ctx.lineTo(2.6,-.61);
  ctx.lineTo(2.6,.61);ctx.lineTo(2.27,.95);ctx.lineTo(-2.27,.95);ctx.lineTo(-2.6,.61);ctx.closePath();
  for(const a of [-1,1])for(const b of [-1,1]){
    ctx.moveTo(a*1.72+.8,b*1.6);ctx.arc(a*1.72,b*1.6,.8,0,Math.PI*2);
  }
  ctx.fill();
  ctx.restore();ctx.rotate(e.heading);
  for(const a of [-1,1]){
    rect(ctx,INK,a*1.72-.34,-1.7,.68,3.4);
    rect(ctx,"#919d8a",a*1.72-.21,-1.7,.42,3.4);
    for(const b of [-1,1]){
      strut(ctx,INK,.28,a*.47,b*.74,a*1.65,b*1.61);
      strut(ctx,"#b19b7c",.12,a*.47,b*.74,a*1.65,b*1.61);
      fan(ctx,a*1.72,b*1.6,.81,4.7*t*a*b);
    }
  }
  panel(ctx,"#b45f34",-2.59,-.96,5.2,1.92,.34);
  panel(ctx,"#394743",-2.51,-.58,.44,1.16);
  for(let i=0;i<4;i++)rect(ctx,"#0a1a1b",-2.44,-.38+i*.22,.28,.13);
  rect(ctx,INK,-1.95,-.65,2.77,1.3);
  for(const x of [-1.87,-.57]){
    panel(ctx,"#837962",x,-.56,1.19,1.12);
    for(const side of [-.36,.2]){
      rect(ctx,"#514b3c",x+.12,side,.95,.15);
      rect(ctx,"#c0ab82",x+.12,side+.12,.95,.04);
    }
    rect(ctx,INK,x+.38,-.64,.34,1.28);rect(ctx,GOLD,x+.47,-.64,.16,1.28);
    rect(ctx,"#c47e39",x+.54,-.64,.08,1.28);
    rect(ctx,INK,x+.42,.12,.25,.19);rect(ctx,"#b8beb4",x+.45,.15,.19,.09);
    rect(ctx,"#ebeace",x+.72,-.13,.34,.22);
    for(let i=0;i<3;i++)rect(ctx,"#4c4a3e",x+.77+.08*i,-.09,.035,.15);
    for(let i=0;i<11;i++)rect(ctx,i%3?"#5643328c":"#ffdfb39e",x+.06+i*.37%1.03,-.51+i*.27%1,.08,.04);
  }
  panel(ctx,"#293e44",.91,-.76,1.41,1.52,.29);
  panel(ctx,"#55828a",1.37,-.63,.8,1.26,.19);
  strut(ctx,"#a7d6cf",.14,1.46,-.14,1.96,-.41);
  rect(ctx,INK,1.31,-.06,.92,.12);
  for(const sign of [-1,1]){
    rect(ctx,"#f79d52",-1.92,sign*.77-.05,2.64,.1);
    for(const x of [-1.68,-.52,.56]){
      rect(ctx,"#4d3025",x,sign*.77-.1,.13,.2);
      rect(ctx,"#b8beb4",x+.02,sign*.77-.06,.07,.07);
    }
    for(let i=0;i<4;i++)rect(ctx,"#141f21",1.01,sign*(.11+i*.09),.2,.047);
    disk(ctx,LIVE,2.39,sign*.65,.135);
    disk(ctx,"#f9976d",-2.49,sign*.55,.135);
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
export function drawConvoyRoute(ctx,s,c,reduced=false){
  const q=s.convoy;
  if(!q||s.zone!==SKYPORT.zone)return;
  const e=q.escort;
  if(e.state!=="docked"&&e.x>=c.x-7&&e.x<=c.x+c.w+4&&e.y>=c.y-7&&e.y<=c.y+c.h+4)
    tender(ctx,e,reduced?0:s.time);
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
