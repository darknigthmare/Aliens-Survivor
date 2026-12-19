// ORI — convoyeur de secours sur voie aérienne. Tout est dessiné en mètres
// sauf les cartouches de destination, lisibles quelle que soit la caméra.
import {RAIL,STOPS,driverPoints} from "./world-driver.mjs";

const STEEL="#879a94",DARK="#122123",TEAL="#8bf6cc",GOLD="#ffca71";
function box(ctx,fill,x,y,w,h){
  ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
}
function plate(ctx,x,y,text,color,scale){
  ctx.save();ctx.translate(x,y);ctx.scale(1/scale,1/scale);
  const width=text.length*6.8+20;
  box(ctx,"#08191bed",-width/2,-11,width,20);
  box(ctx,color,-width/2,-11,3,20);
  ctx.textAlign="center";ctx.font="bold 11px monospace";ctx.fillStyle=color;
  ctx.fillText(text,0,3);ctx.restore();
}
function cargo(ctx,x,y){
  box(ctx,DARK,x-1.11,y-.81,2.22,1.62);
  box(ctx,"#ae7343",x-1.04,y-.74,2.08,1.48);
  box(ctx,"#694935",x-.9,y-.56,1.8,1.12);
  for(const a of [-.78,.65])box(ctx,GOLD,x+a,y-.75,.13,1.5);
  box(ctx,"#eadaba",x-.32,y-.21,.64,.42);
  for(const a of [-.23,-.07,.08,.19])box(ctx,DARK,x+a,y-.15,.05,.3);
}
function trolley(ctx,d){
  const x=RAIL.x+d.flight,done=d.phase==="delivered"||d.phase==="complete";
  ctx.save();ctx.translate(x,RAIL.y);
  box(ctx,"#06111370",-2.5,1.3,6.1,2.8);
  box(ctx,DARK,-3,-1.45,6,2.9);
  box(ctx,"#445552",-2.78,-1.25,5.56,2.5);
  for(const sign of [-1,1]){
    const wx=sign*2.35;
    box(ctx,DARK,wx-.34,-1.6,.68,3.2);
    box(ctx,STEEL,wx-.24,-1.42,.48,2.84);
    for(const a of [-1.25,-.53,.39,1.1])box(ctx,"#4c5d5c",wx-.24,a,.48,.16);
    box(ctx,d.velocity>0?GOLD:TEAL,wx-.23,-.17,.46,.34);
    box(ctx,STEEL,-1.96,sign*1.14-.07,3.92,.14);
    box(ctx,DARK,sign*1.07-.86,-.87,1.72,1.74);
    for(let i=0;i<5;i++)box(ctx,"#314340",sign*1.07-.65+i*.3,-.74,.1,1.48);
    ctx.save();ctx.translate(sign*1.22,done?3.05:d.elapsed*1.22);
    if(done)box(ctx,"#142c29",-1.19,-.97,2.38,1.94);
    ctx.scale(.92,.92);cargo(ctx,0,0);ctx.restore();
  }
  ctx.restore();
}
function line(ctx,p,d,c){
  const tone=d.mode==="blocked"?GOLD:TEAL;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.strokeStyle=tone;ctx.lineWidth=.11;
  ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<24;i++){
    box(ctx,i%3?"#d2dec399":tone,-.13,-7,.26,i%3?.38:.93);
    ctx.rotate(Math.PI/12);
  }
  if(p===STOPS.east&&d.elapsed){
    ctx.strokeStyle=GOLD;ctx.lineWidth=.4;
    ctx.beginPath();ctx.arc(0,0,6.4,-Math.PI/2,Math.PI*(.8*d.elapsed-.5));ctx.stroke();
  }
  // Le chargeur et le quai occupent le bord sud des deux premiers arrêts.
  plate(ctx,0,p===STOPS.east?5.2:-5.2,p.label.toUpperCase(),tone,c.scale);
  ctx.restore();
}
export function drawDriver(ctx,s,c){
  const d=s.driver;
  if(!d||s.zone!==STOPS.home.zone)return;
  const [p]=driverPoints(s);
  if(!p&&d.phase==="idle")return;
  if(c.x>STOPS.east.x+11||c.x+c.w<RAIL.x-11||c.y>453||c.y+c.h<431)return;
  ctx.save();
  if(d.phase!=="idle"){
    const {x,y,length}=RAIL;
    box(ctx,"#06111542",x-2,y+2.7,length+4,.26);
    for(let i=0;i<=length;i+=2){
      box(ctx,"#424e4c",x+i-.09,y-.68,.18,1.36);
      if(i%10===0)box(ctx,TEAL,x+i-.19,y-.8,.38,.16);
    }
    for(const sign of [-1,1]){
      box(ctx,DARK,x-3,y+sign*.44-.12,length+6,.26);
      box(ctx,STEEL,x-3,y+sign*.44-.12,length+6,.09);
    }
    trolley(ctx,d);
  }
  if(p)line(ctx,p,d,c);
  ctx.restore();
}
