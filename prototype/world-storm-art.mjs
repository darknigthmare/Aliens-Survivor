// Éclairage de pluie et traces ORI. Les repères des engins sont en mètres,
// +x vers l’avant. Aucun état de mouvement supplémentaire dans la partie.
import {dessinerNappe} from "./liquides-v173.mjs";
const TAU=Math.PI*2;
const wakes=new WeakMap();
const lit=(p,c,d)=>p.x>c.x-d&&p.x<c.x+c.w+d&&p.y>c.y-d&&p.y<c.y+c.h+d;
function line(ctx,x,y,u,v){
  ctx.moveTo(x,y);ctx.lineTo(u,v);
}
function lamp(ctx,x,y,colour,r){
  ctx.fillStyle=colour;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}

// Guide de reflets au sol. Il suit le relief du béton, jamais la caméra.
function sheen(ctx,x,y,r,tint,level,time){
  ctx.save();ctx.translate(x,y);
  ctx.strokeStyle=tint;ctx.globalAlpha=level;ctx.lineWidth=.084;ctx.beginPath();
  for(let i=0;i<15;i++){
    const u=i/15,bend=Math.sin(i*9.3+time*2)*.14;
    const w=r*(.13+.34*Math.cos(i*4.77+time*.94)**2)*(1-u*.74);
    const y0=.29+u*r*1.52;
    line(ctx,bend-w,y0,bend+w,y0+.018);
  }
  ctx.stroke();ctx.restore();
}

// La brume de pluie et les halos de bord sont déjà posés. Les ombres
// partent ensuite de la source la plus proche, y compris derrière le héros.
export function shadowSource(s,c,scenery){
  const p=s.vehicles[s.seat]??s.player;
  let best=14*14,source=null;
  function consider(l){
    const d=(l.x-p.x)**2+(l.y-p.y)**2;
    if(d<best){best=d;source=l;}
  }
  for(const item of scenery.props)if(item.kind==="workLight"&&lit(item,c,14))consider(item);
  for(const g of s.defense?.items??[])if(g.kind==="generator"&&g.zone===s.zone)consider(g);
  return source;
}

export function crewShadow(ctx,m,light){
  const dx=light?m.x-light.x:.43,dy=light?m.y-light.y:.86;
  const distance=Math.hypot(dx,dy),length=light?.79+Math.min(1,distance*.09):.74;
  ctx.save();ctx.translate(m.x,m.y);ctx.rotate(Math.atan2(dy,dx));
  ctx.fillStyle="#05101688";ctx.beginPath();
  ctx.moveTo(-.18,-.21);ctx.lineTo(length*.64,-.39);ctx.lineTo(length,-.23);
  ctx.arc(length,0,.23,-Math.PI/2,Math.PI/2);
  ctx.lineTo(length*.64,.39);ctx.lineTo(-.18,.21);ctx.closePath();ctx.fill();
  ctx.restore();
}

export function drawWetGround(ctx,scenery,c,sky){
  for(const item of scenery.props){
    if((item.kind!=="workLight"&&item.kind!=="beacon")||!lit(item,c,7))continue;
    const lamp=item.kind==="workLight";
    sheen(ctx,item.x,item.y,lamp?2.45:1.75,lamp?"#ffdb98":"#96ffdb",.09+.19*sky.rain,sky.t);
  }
  if(c.scale<7)return;
  // Flaques discontinues, petites rides sous les rafales. Les cellules sont
  // fixes et identiques après reprise, avec un coût lié à la surface visible.
  const cell=Math.max(11,Math.floor(Math.sqrt(c.w*c.h/36)));
  ctx.save();
  const drizzle=sky.rain,phase=sky.t*.68;
  for(let i=Math.floor((c.x-3)/cell);i<=(c.x+c.w+3)/cell;i++)
    for(let j=Math.floor((c.y-2)/cell);j<=(c.y+c.h+2)/cell;j++){
      const key=Math.imul(i,1279)^Math.imul(j,277);
      if((key&3)===0)continue;
      const x=(i+.52+Math.sin(key*11)*.45)*cell,y=(j+.52+Math.cos(key*3)*.43)*cell;
      const size=.68+.64*Math.abs(Math.sin(key*7));
      // v1.73 : flaque ombrée (ménisque, relief, reflet du ciel) ; sans toile, l'ellipse d'origine.
      ctx.globalAlpha=1;
      if(!dessinerNappe(ctx,"eau",x+.4*size,y+.1,2.1*size,sky.t,key,.45+.5*drizzle,.62)){
        ctx.fillStyle="#accde1";ctx.globalAlpha=.025+.065*drizzle;
        ctx.beginPath();ctx.ellipse(x,y,1.72*size,.44*size,.1,0,TAU);
        ctx.ellipse(x+size,y+.25,1.2*size,.32*size,.04,0,TAU);ctx.fill();
      }
      const t=(phase+Math.abs(Math.sin(key)))%1;
      ctx.strokeStyle="#c8e3f0";ctx.lineWidth=.062;ctx.globalAlpha=drizzle*.3*(1-t);
      ctx.beginPath();ctx.ellipse(x,y,t*.67+.03,t*.32+.01,0,0,TAU);ctx.stroke();
    }
  ctx.restore();
}

export function vehicleWake(v,time,reduced){
  if(reduced||v.airborne||v.kind==="dropship"){
    wakes.delete(v);return;
  }
  let history=wakes.get(v);
  if(!history){
    history={x:v.x,y:v.y,time,prints:[]};
    wakes.set(v,history);
  }
  const distance=Math.hypot(v.x-history.x,v.y-history.y);
  if(distance>5||time<history.time||time-history.time>3){
    history.x=v.x;history.y=v.y;history.prints.length=0;
  }else if(distance>=(v.kind==="loader"?.55:.41)){
    history.prints.push({x:v.x,y:v.y,a:v.heading,time,foot:v.stride<Math.PI?-1:1});
    history.x=v.x;history.y=v.y;
  }
  history.time=time;
  const list=history.prints;
  while(list.length>34||list.length&&time-list[0].time>2.8)list.shift();
  return list;
}

export function drawVehicleGround(ctx,v,sky){
  const loader=v.kind==="loader",ship=v.kind==="dropship";
  const prints=vehicleWake(v,sky.t,sky.reduced);
  if(prints?.length){
    ctx.save();ctx.fillStyle="#060f18";
    for(const p of prints){
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
      ctx.globalAlpha=(1-(sky.t-p.time)/2.8)*.35;
      if(loader){
        ctx.fillRect(-.23,p.foot*.51-.15,.46,.3);
      }else{
        ctx.fillRect(-.33,-1.62,.65,.38);ctx.fillRect(-.33,1.24,.65,.38);
      }
      ctx.restore();
    }
    ctx.restore();
  }
  ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.heading);
  if(ship&&v.airborne){
    // Deux appuis d'air aux ancrages historiques : le souffle chasse la pluie
    // au sol, sans ajouter une altitude ou une poussée à la simulation.
    ctx.fillStyle="#061219";ctx.globalAlpha=.17;
    ctx.beginPath();ctx.ellipse(-1.6,0,7.2,6.1,0,0,TAU);ctx.fill();
    if(!sky.reduced){
      ctx.strokeStyle="#b6dadd";ctx.lineWidth=.14;
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const u=(sky.t*.86+i/3)%1;
        ctx.globalAlpha=(.11+.14*sky.rain)*(1-u);
        ctx.beginPath();ctx.ellipse(-1.8-1.6*u,side*3.35,1.4+3.9*u,.7+1.6*u,.22*side,.17,TAU-.58);
        ctx.stroke();
      }
      ctx.lineWidth=.075;ctx.globalAlpha=.09+.17*sky.rain;ctx.beginPath();
      for(const side of [-1,1])for(let i=0;i<12;i++){
        const u=(sky.t*1.35+i*.618)%1,angle=i*2.399;
        const dx=Math.cos(angle)*(1.2+4.4*u)-u*.011*sky.velocity;
        const dy=Math.sin(angle)*(.65+2.25*u);
        const x=-1.8+dx,y=side*3.35+dy;
        line(ctx,x-dx*.09,y-dy*.09,x,y);
      }
      ctx.stroke();
    }
  }else{
    const w=loader?1.06:ship?3.45:1.75,x=loader?1.05:ship?9.8:4.54;
    ctx.fillStyle="#07121a77";
    ctx.beginPath();ctx.ellipse(-.23,.29,x*1.07,w*1.16,0,0,TAU);ctx.fill();
    if(!loader&&!ship&&Math.abs(v.speed)>2&&!sky.reduced){
      const direction=Math.sign(v.speed);
      ctx.beginPath();ctx.strokeStyle="#bad3d8";ctx.lineWidth=.085;ctx.globalAlpha=.22+.16*sky.rain;
      for(const side of [-1,1])for(let i=0;i<15;i++){
        const u=(sky.t*2.7+i*.618)%1;
        const dx=-direction*(2.91+u*(1.9+Math.abs(v.speed)*.084));
        const dy=side*(1.39+u*(.68+.46*Math.cos(i*42)));
        line(ctx,dx,dy,dx-direction*(1-u)*.34,dy+side*.08);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawRunningLights(ctx,v,active,sky){
  const loader=v.kind==="loader",ship=v.kind==="dropship";
  const cos=Math.cos(v.heading),sin=Math.sin(v.heading);
  const x=loader?-.89:ship?-4.1:-4.24,y=loader?.64:ship?4.8:1.08;
  for(const side of [-1,1]){
    const dx=v.x+cos*x-sin*y*side,dy=v.y+sin*x+cos*y*side;
    const tint=ship?side>0?"#95ebc6":"#ff8b67":loader?"#ffc873":"#ff845f";
    const intensity=active?.9:.47,radius=loader?.108:ship?.211:.158;
    if(active&&!v.airborne)sheen(ctx,dx,dy,loader?.61:1.1,tint,.11+.22*sky.rain,sky.t);
    ctx.save();ctx.globalAlpha=intensity;
    lamp(ctx,dx,dy,"#161d1f",radius*1.6);lamp(ctx,dx,dy,tint,radius);
    if(active){
      ctx.globalAlpha=.18+.035*Math.sin(sky.t*2.7);
      lamp(ctx,dx,dy,tint,radius*2.1);
      ctx.globalAlpha=1;
      lamp(ctx,dx,dy,"#fff4d4",radius*.52);
      if(!loader&&!ship){
        const hx=v.x+4.19*cos-.91*side*sin,hy=v.y+4.19*sin+.91*side*cos;
        lamp(ctx,hx,hy,"#eefbdf",.17);
      }
    }
    ctx.restore();
  }
}
