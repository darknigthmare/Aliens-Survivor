// ORI — réseau des salles habitées, intégration en coordonnées métriques.
import {HOUSING,DISPATCH,ISOLATOR,colonyDoorClosed,colonySaved,colonyFire,colonyLeak} from "./world-colony.mjs";
import {clearSight} from "./world-engine.mjs";
import {doorSealed} from "./world-defense.mjs";

const INK="#061417",STEEL="#69848b",MINT="#89f0bf",HEAT="#ff9168",ICE="#9de9ff",AMBER="#ffd274";
const TURN=2*Math.PI;
const visible=(p,c,r=3)=>p.x+r>c.x&&p.x-r<c.x+c.w&&p.y+r>c.y&&p.y-r<c.y+c.h;
function disc(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.fill();
}
function line(ctx,x,y,u,v,width,color){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
}
function frame(ctx,x,y,r,tint){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);
  ctx.lineWidth=.11;ctx.strokeStyle=tint;ctx.stroke();
}
function label(ctx,p,c,dy,text,tint){
  if(c.scale<10)return;
  ctx.save();ctx.translate(p.x,p.y+dy);ctx.scale(1/c.scale,1/c.scale);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  const w=Math.ceil(ctx.measureText(text).width/2)+6;
  ctx.fillStyle=INK;ctx.fillRect(-w,-8,w*2,16);
  ctx.fillStyle=tint;ctx.fillRect(-w,-8,2,16);ctx.fillText(text,1,.5);
  ctx.restore();
}
function consoleAt(ctx,p,tint){
  ctx.save();ctx.translate(p.x,p.y);
  ctx.fillStyle="#0212138c";ctx.fillRect(-.98,-.84,2.4,2.25);
  ctx.fillStyle=INK;ctx.fillRect(-1.18,-1,2.36,2);
  ctx.strokeStyle=STEEL;ctx.lineWidth=.14;ctx.strokeRect(-1.07,-.9,2.14,1.8);
  ctx.fillStyle=tint;
  for(let n=0;n<3;n++)ctx.fillRect(-.71+n*.53,-.6,.38,.55);
  line(ctx,-.7,.32,.7,.32,.18,"#748e94");
  disc(ctx,.36,.33,.23,tint);disc(ctx,.36,.33,.105,INK);
  ctx.restore();
}
function dispatch(ctx,a,c,time){
  const idle=a.phase==="idle",done=a.phase==="safe",active=idle?AMBER:done?MINT:ICE;
  const {x,y}=DISPATCH;
  line(ctx,x,y,ISOLATOR.x,y,.54,INK);
  line(ctx,x,y,ISOLATOR.x,y,.12,a.isolated||done?MINT:STEEL);
  for(let n=0;n<3;n++){
    const b=a.blocks[n],dx=x+2.56+n*1.45;
    const alert=b.heat>=40||b.pressure<50;
    disc(ctx,dx,y,.54,INK);frame(ctx,dx,y,.46,alert?HEAT:active);
    ctx.fillStyle=alert?HEAT:active;ctx.font="bold .7px monospace";ctx.textAlign="center";
    ctx.textBaseline="middle";ctx.fillText(HOUSING[n].id,dx,y);
  }
  consoleAt(ctx,DISPATCH,active);
  consoleAt(ctx,ISOLATOR,done||a.isolated?MINT:idle?STEEL:AMBER);
  if(idle||!a.isolated&&!done)frame(ctx,idle?x:ISOLATOR.x,y,1.64+.12*Math.sin(time*3),AMBER);
  label(ctx,DISPATCH,c,2,done?"6 À L’ABRI":"LOGEMENTS",active);
  label(ctx,ISOLATOR,c,2,done?"SAS LIBRES":a.isolated?"LIAISONS":"SAS",a.isolated?MINT:AMBER);
}
function ventilation(ctx,r,b,c,time){
  ctx.save();ctx.translate(r.fan.x,r.fan.y);
  const tint=b.fan?MINT:AMBER;
  disc(ctx,0,0,1.14,INK);frame(ctx,0,0,1,tint);
  ctx.rotate(b.fan?time*4:0);
  for(let n=0;n<6;n++){
    ctx.rotate(TURN/6);
    ctx.beginPath();ctx.moveTo(.13,0);ctx.lineTo(.64,-.42);ctx.lineTo(.9,-.08);
    ctx.lineTo(.71,.18);ctx.lineTo(.18,.16);ctx.closePath();
    ctx.fillStyle=n%2?"#7f989a":"#56727b";ctx.fill();
  }
  disc(ctx,0,0,.24,INK);disc(ctx,0,0,.13,tint);
  ctx.restore();
  label(ctx,r.fan,c,-1.7,"AIR "+r.id+" · "+b.pressure+" %",tint);
}
function ventDamage(ctx,r,b,time){
  const air=colonyLeak(b),fire=colonyFire(b);
  ctx.save();ctx.translate(r.source.x,r.source.y);
  ctx.fillStyle=INK;ctx.fillRect(-.98,-.86,1.96,1.72);
  for(let n=-3;n<=3;n++)line(ctx,n*.24,-.68,n*.24,.68,.12,STEEL);
  if(air){
    disc(ctx,0,0,air,ICE+"1e");
    ctx.setLineDash([.34,.16]);frame(ctx,0,0,air,ICE);ctx.setLineDash([]);
    ctx.save();
    for(let n=0;n<12;n++){
      ctx.rotate(TURN/12);
      const x=air-.17-((time*1.8+n*.33)%(air-1.05));
      line(ctx,x,-.18,x-.28,0,.075,ICE);
      line(ctx,x,.18,x-.28,0,.075,ICE);
    }
    ctx.restore();
  }
  if(fire){
    disc(ctx,0,0,fire,HEAT+"27");
    ctx.setLineDash([.21,.17]);frame(ctx,0,0,fire,HEAT);ctx.setLineDash([]);
    for(let n=0;n<12;n++){
      const p=(n*.72+time*.64)%1;
      disc(ctx,Math.sin(n)*fire*.54+p*.7,-.52-1.92*p,.26+p*.68,"#99989348");
    }
    for(let n=0;n<26;n++){
      const spread=Math.sqrt(n/26)*fire*.64;
      const x=Math.cos(n*2.4)*spread,y=Math.sin(n*2.4)*spread*.7+.4;
      const angle=Math.sin(time*5+n)*.25;
      for(const size of [1,.5]){
        const w=.43*size,h=(1.03+.42*Math.cos(time*7+n))*size;
        ctx.beginPath();ctx.moveTo(x-w,y);
        ctx.bezierCurveTo(x-w*1.12,y-.32,x+.35,y-h*.55,x+angle,y-h);
        ctx.quadraticCurveTo(x+w*2.1,y-.28,x+w*.58,y+.12);
        ctx.quadraticCurveTo(x,y+w,x-w,y);ctx.closePath();
        ctx.fillStyle=size===1?"#ff7229c3":"#ffe68ad5";ctx.fill();
      }
    }
  }
  ctx.restore();
}
function inhabitant(ctx,p,index,waiting,injured,reduced,time){
  const tint=index?ICE:AMBER,coat=index?"#368196":"#bf6f38";
  const swing=p.moving&&!reduced?Math.sin(p.stride*TURN/40):0;
  const wave=waiting ? .12+.1*Math.sin(time*3+index):0;
  ctx.save();ctx.translate(p.x,p.y);
  frame(ctx,0,0,.68,injured?HEAT:waiting?tint:MINT);
  ctx.rotate(p.heading);ctx.lineCap="round";
  disc(ctx,.08,.08,.51,"#020a0b7e");
  for(const k of [-1,1]){
    const toe=.17+k*swing*.3,hand=.2-k*swing*.31;
    line(ctx,-.16,k*.17,toe,k*.17,.21,INK);
    line(ctx,-.1,k*.17,toe-.1,k*.17,.14,"#646057");
    line(ctx,-.14,k*.26,hand,k*(.36+wave),.2,INK);
    line(ctx,-.14,k*.26,hand,k*(.36+wave),.135,coat);
    disc(ctx,hand,k*(.36+wave),.087,"#e3b17d");
  }
  line(ctx,-.08,-.18,-.08,.18,.55,INK);
  line(ctx,-.08,-.18,-.08,.18,.46,coat);
  line(ctx,-.2,-.26,-.2,.26,.07,"#fff4c2");
  disc(ctx,.12,0,.235,INK);disc(ctx,.16,0,.188,index?"#ae7a51":"#deb685");
  disc(ctx,.07,0,.175,index?"#392f2a":"#614335");
  line(ctx,.07,-.15,.07,.15,.075,tint);
  ctx.restore();
}
function passage(ctx,p,c,sealed){
  const tint=sealed?HEAT:MINT;
  frame(ctx,p.x,p.y,1.25,tint);
  if(!sealed)return;
  for(let n=0;n<6;n++){
    const x=p.x-.9+n*.34;
    line(ctx,x,p.y-.65,x+.24,p.y+.65,.28,INK);
    line(ctx,x,p.y-.65,x+.24,p.y+.65,.14,tint);
  }
  label(ctx,p,c,1.85,"SAS FERMÉ",tint);
}
export function drawColony(ctx,world,s,zone,c,reduced=false){
  const a=s.colony;
  if(!a)return;
  const outside=zone.id===DISPATCH.zone,n=HOUSING.findIndex(r=>r.zone===zone.id);
  if(outside&&!visible(DISPATCH,c,14)||!outside&&(a.phase==="idle"||n<0&&zone.id!=="post"))return;
  const t=reduced?0:s.time;
  ctx.save();
  if(outside)dispatch(ctx,a,c,t);
  else{
    for(const door of zone.portals){
      if(!visible(door,c))continue;
      const sealed=colonyDoorClosed(s,zone,door);
      if(sealed||door.to===DISPATCH.zone)passage(ctx,door,c,sealed||doorSealed(s,zone,door));
    }
    if(n>=0){
      const r=HOUSING[n],b=a.blocks[n];
      if(visible(r.fan,c))ventilation(ctx,r,b,c,t);
      if(visible(r.source,c,5))ventDamage(ctx,r,b,t);
      const injured=b.damage>=75&&!b.treated;
      for(const [index,p] of b.people.entries()){
        if(p.leg===r.path.length||!visible(p,c)||!clearSight(zone,s.player,p))continue;
        inhabitant(ctx,p,index,!b.released,injured,reduced,t);
      }
      if(!b.released&&visible(r.group,c)&&clearSight(zone,s.player,r.group))
        label(ctx,r.group,c,-2.36,injured?"SOINS · "+r.id:"GROUPE "+r.id,injured?HEAT:AMBER);
      if(a.phase==="safe"&&visible(r.exit,c))label(ctx,r.exit,c,1.9,colonySaved(s)+"/6 À L’ABRI",MINT);
    }
  }
  ctx.restore();
}
