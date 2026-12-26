// Original field installations. The encounter radius is in world metres.
// Typography and thin illuminated lines retain a minimum size on small screens.
import {RADIO_SITES,frontierMeter,frontierPoints,relayRange,holdRange} from "./world-frontier.mjs";
import {recorderPoint,tracks,escortRadius} from "./world-recorder.mjs";
import {disk,panel,strut,fan,rect} from "./world-hardware-art.mjs";

const TAU=Math.PI*2;
const amber="#ffcc7c",mint="#a1edd2",ice="#91ddff";
const captions={relay:"RELAIS   /   06",tower:"TOUR   /   EST",shelter:"POMPES / NORD",beacon:"BALISE   /   10"};
const color=id=>id==="shelter"?ice:id==="tower"?amber:mint;
function path(ctx,points,tone,width){
  ctx.strokeStyle=tone;ctx.lineWidth=width;ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
}
function pipe(ctx,start,end,tone,time,on){
  const points=[[start.x,start.y],[end.x,end.y]];
  path(ctx,points,"#050f12ba",.43);
  path(ctx,points,"#687b78",.2);
  ctx.save();ctx.setLineDash([.48,.9]);ctx.lineDashOffset=-time*1.5;
  path(ctx,points,on?tone:"#243438",.11);ctx.restore();
}
function skid(ctx,tone){
  ctx.fillStyle="#03060983";ctx.fillRect(-1.25,-.6,3,2.14);
  ctx.fillStyle="#101b1e";ctx.fillRect(-1.5,-1.03,3,2.06);
  ctx.fillStyle="#4a5855";ctx.fillRect(-1.4,-1,2.8,1.66);
  ctx.fillStyle="#192826";ctx.fillRect(-1.16,-.84,2.32,1.33);
  for(const sign of [-1,1]){
    ctx.fillStyle="#9faaa3";ctx.fillRect(sign*1.26-.035,-.95,.07,1.5);
    ctx.fillStyle=tone;ctx.fillRect(sign*1.26-.13,.68,.26,.23);
    for(let n=0;n<5;n++){
      ctx.fillStyle="#2e4244";ctx.fillRect(sign*.8-.25,-.64+.21*n,.5,.13);
    }
  }
}
function radio(ctx,id,tone,t){
  skid(ctx,tone);ctx.save();
  if(id==="shelter"){
    for(const x of [-.48,.48]){
      ctx.save();ctx.translate(x,-.15);
      ctx.fillStyle="#091519";ctx.beginPath();ctx.arc(0,0,.49,0,TAU);ctx.fill();
      ctx.rotate(t*2.7);
      for(let i=0;i<5;i++){
        ctx.rotate(TAU/5);ctx.fillStyle="#80918c";ctx.fillRect(-.085,.06,.17,.34);
      }
      ctx.restore();
    }
  }else if(id==="relay"||id==="tower"){
    const tall=id==="tower"?3.8:2.6;
    path(ctx,[[-.55,.18],[0,-tall],[.55,.18]],"#071112",.33);
    path(ctx,[[-.55,.18],[0,-tall],[.55,.18]],"#98a6a0",.14);
    for(let i=0;i<4;i++){
      const y=-tall*i/5;path(ctx,[[-.5+.09*i,y],[.5-.09*i,y-.42]],"#71847d",.1);
    }
    ctx.translate(0,-tall+.56);ctx.rotate(-.53);
    ctx.fillStyle="#48585a";ctx.beginPath();ctx.ellipse(0,0,.96,.53,0,0,Math.PI);ctx.fill();
    path(ctx,[[-1,0],[1,0]],"#cedecc",.13);
    path(ctx,[[-.78,0],[0,-.52],[.78,0]],"#b5c7be",.07);
    ctx.fillStyle=tone;ctx.fillRect(-.12,-.64,.24,.25);
    for(let n=0;n<2;n++){
      ctx.globalAlpha=.48+.22*Math.sin(3*t-n);
      ctx.strokeStyle=tone;ctx.lineWidth=.09;ctx.beginPath();ctx.arc(0,-.5,.51+.42*n,-2.36,-.79);ctx.stroke();
    }
  }else{
    ctx.translate(0,-.34);
    ctx.fillStyle="#91a69f";ctx.beginPath();ctx.arc(0,0,.68,0,TAU);ctx.fill();
    ctx.fillStyle="#1d3331";ctx.beginPath();ctx.arc(0,0,.5,0,TAU);ctx.fill();
    ctx.rotate(t*2);ctx.fillStyle=tone;ctx.fillRect(-.08,-.42,.16,.84);
  }
  ctx.restore();
}
function platform(ctx,p,scale,selected,meter,t){
  ctx.save();ctx.translate(p.x,p.y);
  const end=p.id==="beacon",r=end?holdRange:relayRange,tone=color(p.id);
  const grade=ctx.createRadialGradient(0,0,0,0,0,r);
  grade.addColorStop(0,tone+"3d");grade.addColorStop(1,tone+"0b");
  ctx.fillStyle=grade;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
  ctx.strokeStyle=selected?tone:"#90a5a1aa";ctx.lineWidth=Math.max(.08,1.4/scale);ctx.stroke();
  if(end){
    ctx.save();ctx.rotate(t*.92);
    ctx.fillStyle="#9ce8d522";ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,0,.65);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  ctx.save();
  for(let n=0;n<32;n++){
    ctx.rotate(TAU/32);
    ctx.fillStyle=n%4?"#dae3df66":tone;ctx.fillRect(-.065,r-.44,.13,n%4?.19:.54);
  }
  ctx.restore();
  if(selected&&meter?.duration){
    ctx.strokeStyle=meter.interrupted?amber:tone;ctx.lineWidth=.3;
    ctx.beginPath();ctx.arc(0,0,r+.12,-Math.PI/2,TAU*meter.fraction-Math.PI/2);ctx.stroke();
  }
  ctx.save();ctx.translate(0,-r*.36);radio(ctx,p.id,tone,t);ctx.restore();
  ctx.translate(0,-r-(p.id==="tower"?2.7:1.55));ctx.scale(1/scale,1/scale);
  const text=captions[p.id];
  ctx.textAlign="center";ctx.font="bold 11px monospace";
  const width=ctx.measureText(text).width+18;
  ctx.fillStyle="#081213ec";ctx.fillRect(-width/2,-17,width,18);
  ctx.fillStyle=tone;ctx.fillText(text,0,-4);
  ctx.restore();
}
export function drawFrontier(ctx,s,c,reduced=false){
  if(!s.frontier||s.career?.stage<8||s.zone!=="lv426")return;
  const f=s.frontier,t=reduced?0:s.time,meter=frontierMeter(s);
  if(s.career.stage===10)return drawFlight(ctx,f,c,t,meter);
  const {shelter,tower,relay,beacon}=RADIO_SITES;
  const sites=s.career.stage===8?[relay,tower,shelter]:[beacon];
  if(!sites.some(p=>p.x>=c.x-10&&p.x<=c.x+c.w+10&&p.y>=c.y-10&&p.y<=c.y+c.h+10))return;
  ctx.save();
  if(s.career.stage===8){
    pipe(ctx,relay,tower,amber,t,f.links&2);
    pipe(ctx,relay,shelter,ice,t,f.links&1);
  }
  const visible=frontierPoints(s);
  for(const p of sites){
    const active=visible.includes(p);
    if(!active&&p!==relay&&p!==beacon&&!(f.links&(p===tower?2:1)))continue;
    ctx.globalAlpha=active?1:.56;
    platform(ctx,p,c.scale,active,visible.length===1?meter:null,t);
  }
  ctx.restore();
}

// Drone de relevé ORI. Deux turbines carénées, balises latérales et
// berceau central vide à l’aller, verrouillé sur le boîtier au retour.
function surveyor(g,t,loaded){
  for(const side of [-1,1]){
    strut(g,"#0a1116",.39,-.56,0,-.28,side*.8,.58,0);
    strut(g,"#82969a",.19,-.56,0,-.28,side*.8,.58,0);
    fan(g,-.16,side*.95,.57,side*t*17);
    disk(g,side>0?amber:mint,-.16,side*1.41,.085);
  }
  panel(g,"#95b8bf",-.95,-.47,1.98,.94,.18);
  panel(g,"#19313b",-.79,-.4,1.18,.8,.09);
  if(loaded){
    panel(g,"#e38535",-.72,-.34,1.04,.68,.06);
    for(const x of [-.57,.09])rect(g,"#30393a",x,-.34,.1,.68);
    rect(g,"#ecedcf",-.37,-.13,.34,.26);
  }else for(let i=0;i<4;i++)rect(g,"#59747b",-.63+i*.24,-.26,.09,.52);
  disk(g,"#10252e",.69,0,.26);disk(g,"#a2f7ff",.71,0,.14);
  disk(g,"#fff",.77,-.04,.05);
}
function drawFlight(g,f,c,t,meter){
  const p=recorderPoint(f);
  if(!p||p.x<c.x-10||p.x>c.x+c.w+10||p.y<c.y-10||p.y>c.y+c.h+10)return;
  const id={airPatch:"shelter",navPatch:"tower",launch:"relay",pickup:"beacon"}[p.id];
  if(id)platform(g,RADIO_SITES[id],c.scale,true,meter,t);
  if(p.id!=="drone"&&p.id!=="pickup"&&p.id!=="launch")return;
  g.save();
  const leg=tracks[f.phase];
  if(leg){
    const tone=meter?.interrupted?amber:ice;
    const goal=leg.end;
    // Marquage au sol, sous les silhouettes, jusqu’au prochain arrêt.
    disk(g,"#07151ccc",goal.x,goal.y,.97);
    g.beginPath();g.arc(goal.x,goal.y,.83,0,TAU);
    g.strokeStyle=tone;g.lineWidth=.12;g.stroke();
    for(let i=-1;i<=1;i++)rect(g,tone,goal.x-.39,goal.y+i*.29-.07,.78,.14);
    g.save();g.setLineDash([.56,.68]);g.lineDashOffset=-t*1.9;
    const route=[p,...(f.elapsed<leg.first?[leg.bend]:[]),leg.end].map(a=>[a.x,a.y]);
    path(g,route,tone,.12);g.restore();
    g.beginPath();g.arc(p.x,p.y,escortRadius,0,TAU);
    g.fillStyle=tone+"12";g.fill();g.strokeStyle=tone;g.lineWidth=Math.max(.08,1.4/c.scale);g.stroke();
  }
  g.translate(p.x,p.y);g.fillStyle="#00090b80";
  g.beginPath();g.ellipse(.27,.29,1.34,.91,0,0,TAU);g.fill();
  const height=1.85+.11*Math.sin(t*4);
  strut(g,"#a4efffad",.06,0,0,0,-height);
  disk(g,ice,0,0,.1);
  g.restore();
}

// L’appareil passe au-dessus du groupe et de ses insignes, mais ne masque
// jamais le joueur. Le boîtier orange reste lisible sur une formation serrée.
export function drawRecorder(g,s,c,reduced=false){
  if(s.career?.stage!==10||s.zone!=="lv426")return;
  const f=s.frontier,p=recorderPoint(f);
  if(!p||!["drone","pickup","launch"].includes(p.id)||
     p.x<c.x-3||p.x>c.x+c.w+3||p.y<c.y-3||p.y>c.y+c.h+4)return;
  const t=reduced?0:s.time;
  g.save();g.translate(p.x,p.y-1.85-.11*Math.sin(t*4));
  g.rotate(p.heading??(p.id==="pickup"?Math.PI:.6));
  surveyor(g,t,f.phase==="inbound");g.restore();
}
