// ORI — contact au sol en mètres. Seul l’affichage conserve les pas récents.
// Un changement de sauvegarde crée de nouveaux acteurs et libère leurs traces.
import {clearSight,actor} from "./world-engine.mjs";
import {memberLost} from "./world-squad.mjs";
const histories=new WeakMap(),surfaces=new WeakMap();
const TAU=Math.PI*2;
const spacing={apc:.45,loader:.8,boot:20/22};
const limits={apc:34,loader:16,boot:11};
const cell=12;

// Une flaque par cellule au maximum. Ses rayons et son centre restent à
// l’intérieur de la cellule, donc un seul test suffit par point de contact.
export function poolAt(x,y){
  const i=Math.floor(x/cell),j=Math.floor(y/cell),key=Math.imul(i,1279)^Math.imul(j,277);
  if((key&3)===0)return null;
  const r=.82+.73*Math.abs(Math.sin(key*7));
  return {x:(i+.45)*cell+Math.sin(key*11)*2.65,y:(j+.5)*cell+Math.cos(key*3)*4.7,r,key};
}

export function paintPools(ctx,c,sky){
  if(c.scale<7)return;
  ctx.save();
  const rain=sky.rain;
  for(let i=Math.floor(c.x/cell);i<=(c.x+c.w)/cell;i++)
    for(let j=Math.floor(c.y/cell);j<=(c.y+c.h)/cell;j++){
      const pool=poolAt(i*cell,j*cell);
      if(!pool)continue;
      const {x,y,r,key}=pool;
      ctx.fillStyle="#accde1";ctx.globalAlpha=.026+.085*rain;
      ctx.beginPath();ctx.ellipse(x,y,1.72*r,.54*r,.1,0,TAU);
      ctx.moveTo(x+2.2*r,y+.25);ctx.ellipse(x+r,y+.25,1.2*r,.36*r,.04,0,TAU);ctx.fill();
      if(sky.light&&(key&2))continue;
      const t=(sky.t*.68+Math.abs(Math.sin(key)))%1;
      ctx.strokeStyle="#c8e3f0";ctx.lineWidth=.062;ctx.globalAlpha=rain*.32*(1-t);
      ctx.beginPath();ctx.ellipse(x,y,t*.67+.03,t*.32+.01,0,0,TAU);ctx.stroke();
    }
  ctx.restore();
}

function inPool(x,y){
  const p=poolAt(x,y);
  if(!p)return false;
  const u=(x-p.x)/p.r,v=(y-p.y)/p.r;
  return (u/1.72)**2+((v-u*.1)/.54)**2<1||((u-1)/1.2)**2+((v-.25/p.r)/.36)**2<1;
}

export function groundAt(zone,x,y){
  if(!zone?.exterior)return "dry";
  let map=surfaces.get(zone);
  if(!map){
    map=zone.props.filter(p=>["landingPad","pad","road","path","grate"].includes(p.kind));
    surfaces.set(zone,map);
  }
  if(zone.id==="lv426"&&inPool(x,y))return "water";
  if(map.some(p=>Math.abs(p.x-x)<p.w/2&&Math.abs(p.y-y)<p.h/2))return "pavement";
  if(zone.theme==="planet")return "grass";
  return "shale";
}

function imprint(kind,x,y,a,foot,time,field,speed){
  const {zone,rain=0}=field,tyre=kind==="apc",ox=tyre?-3.08:0;
  const oy=foot*(tyre?1.72:kind==="loader"?.51:.19);
  const u=x+ox*Math.cos(a)-oy*Math.sin(a),v=y+ox*Math.sin(a)+oy*Math.cos(a);
  const ground=groundAt(zone,u,v),wet=ground==="water"?1:rain;
  const life=tyre?2.8:ground==="grass"?2.2:ground==="pavement"?2.4+wet:5.2-wet;
  return {x:u,y:v,ground,wet,life,time,a,foot,speed};
}

// Résidu de distance, pas de minuterie par image. Les deux roues suivent
// leur propre courbe. L’angle traverse ±π par le chemin court.
export function contactTrail(actor,time,reduced=false,field={}){
  const {x,y,heading=0}=actor,kind=actor.kind??"boot";
  if(reduced||actor.airborne||!Object.hasOwn(spacing,kind)){
    histories.delete(actor);return;
  }
  let history=histories.get(actor);
  if(!history){
    history={x,y,heading,zone:field.zone,time,prints:[],carry:0,foot:1};
    histories.set(actor,history);
  }
  const {prints}=history,dx=x-history.x,dy=y-history.y,d=Math.hypot(dx,dy),dt=time-history.time;
  if(history.zone!==field.zone||d>5||dt<0||dt>3||(!dt&&d)){
    prints.length=0;history.carry=0;history.foot=1;
  }else if(d>0){
    const step=spacing[kind],da=Math.atan2(Math.sin(heading-history.heading),Math.cos(heading-history.heading));
    const speed=Math.min(kind==="apc"?34:8,d/dt);
    for(let distance=step-history.carry;distance<=d+1e-8;distance+=step){
      const f=Math.min(1,distance/d);
      const a=kind==="boot"?Math.atan2(dy,dx):history.heading+da*f;
      const px=history.x+dx*f,py=history.y+dy*f,at=history.time+dt*f;
      history.foot=-history.foot;
      const hit=imprint(kind,px,py,a,history.foot,at,field,speed);
      if(kind==="apc")hit.other=imprint(kind,px,py,a,-history.foot,at,field,speed);
      prints.push(hit);
    }
    history.carry=Math.max(0,history.carry+d-step*Math.floor((history.carry+d+1e-8)/step));
  }
  Object.assign(history,{x,y,heading,time,zone:field.zone});
  // Les matériaux sèchent à des vitesses différentes, même sur une seule piste.
  let write=0;
  for(const p of prints)if(time-p.time<p.life)prints[write++]=p;
  prints.length=write;
  if(write>limits[kind])prints.splice(0,write-limits[kind]);
  return prints;
}

function spray(ctx,p,age,vehicle){
  const t=age/(vehicle?.44:.32);
  if(t>=1||p.wet<.32||p.speed<.65)return;
  const spread=(vehicle?1.42:.76)*Math.min(1,p.speed/(vehicle?8:4));
  const size=spread*(.1+t);
  ctx.strokeStyle="#c8e7ee";ctx.lineWidth=.064;
  ctx.globalAlpha=(1-t)*p.wet*.65;
  ctx.beginPath();
  if(p.ground==="water")ctx.ellipse(0,0,size,size*.59,.1,0,TAU);
  for(let i=0;i<5;i++){
    const a=1.1+i*.7+p.foot*.33;
    const r=size*(.81+.35*Math.sin(i*17));
    const u=r*Math.cos(a),v=r*Math.sin(a)-.49*4*t*(1-t);
    ctx.moveTo(u,v);ctx.lineTo(u*1.17,v-.056);
  }
  ctx.stroke();
}

function stamp(ctx,p,time,c,kind,light){
  const age=time-p.time;
  if(age>=p.life||p.x<c.x-2||p.x>c.x+c.w+2||p.y<c.y-2||p.y>c.y+c.h+2)return;
  const tyre=kind==="apc",loader=kind==="loader";
  const alpha=(1-age/p.life)**.78;
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
  ctx.globalAlpha=alpha*(p.ground==="pavement"?.35+.14*p.wet:.56);
  ctx.fillStyle=p.ground==="grass"?"#4a4424":p.ground==="water"?"#10272f":"#070f14";
  if(tyre){
    ctx.fillRect(-.23,-.216,.46,.432);
    ctx.fillStyle="#a6babb";ctx.globalAlpha=alpha*(p.wet*.21+.095);
    ctx.fillRect(-.225,.17,.45,.042);
    if(!light)for(const s of [-1,1]){
      ctx.beginPath();ctx.moveTo(-.12,0);ctx.lineTo(-.036,s*.18);
      ctx.lineTo(.063,s*.18);ctx.lineTo(-.036,0);ctx.fill();
    }
  }else{
    ctx.scale(loader?1.68:1,loader?1.68:1);
    ctx.fillRect(-.22,-.103,.14,.206);
    ctx.fillRect(-.034,-.121,.21,.242);
    ctx.beginPath();ctx.arc(.16,0,.12,-Math.PI/2,Math.PI/2);ctx.fill();
    ctx.fillStyle="#bdc7be";ctx.globalAlpha=alpha*.32;
    ctx.fillRect(.035,-.106,.037,.212);
    ctx.fillRect(-.21,-.105,.036,.21);
  }
  if(!light)spray(ctx,p,age,tyre);
  ctx.restore();
}

export function drawTrails(ctx,s,zone,c,sky,transition){
  const field={zone,rain:sky.rain};
  function plot(subject,hidden){
    const marks=contactTrail(subject,s.time,sky.reduced||hidden,field);
    if(!marks)return;
    for(const mark of marks){
      stamp(ctx,mark,s.time,c,subject.kind,sky.light);
      if(mark.other)stamp(ctx,mark.other,s.time,c,subject.kind,sky.light);
    }
  }
  plot(s.player,s.seat!==-1||!!transition);
  for(const m of s.squad?.members??[]){
    plot(m,m.aboard||!m.recruited||!m.hp||m.zone!==s.zone||transition?.riders.has(m)||
      s.stretcher?.patient===m.id||memberLost(s,m)||Math.abs(m.x-c.x-c.w*.5)>c.w*.5+4||
      Math.abs(m.y-c.y-c.h*.5)>c.h*.5+4||!clearSight(zone,actor(s),m));
  }
  for(const v of s.vehicles)plot(v,v.zone!==s.zone);
}
