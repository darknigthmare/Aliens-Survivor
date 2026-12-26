// Éclairage de pluie et traces ORI. Les repères des engins sont en mètres,
// +x vers l’avant. Aucun état de mouvement supplémentaire dans la partie.
const TAU=Math.PI*2;
import {paintPools} from "./world-imprints.mjs";
import {TRANSPORT_DETAILS} from "./world-transport-art.mjs";
import {projectTransport,transportDirection,transportIsPresented} from "./world-transport-views.mjs";
export {contactTrail as vehicleWake} from "./world-imprints.mjs";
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
  paintPools(ctx,c,sky);
}

export function drawVehicleGround(ctx,v,sky){
  const loader=v.kind==="loader",ship=v.kind==="dropship";
  ctx.save();ctx.translate(v.x,v.y);ctx.rotate(transportIsPresented(v)?transportDirection(v.heading)*Math.PI/8:v.heading);
  if(ship&&v.airborne){
    ctx.strokeStyle="#b6dadd";ctx.lineWidth=.22;
    for(const side of [-1,1])for(let i=0;i<3;i++){
      const u=(sky.t*.86+i/3)%1;
      ctx.globalAlpha=.32*(1-u);
      ctx.beginPath();ctx.ellipse(TRANSPORT_DETAILS.exhaustX-1.6*u,side*TRANSPORT_DETAILS.exhaustSide,1.4+3.9*u,.7+1.6*u,.22*side,0,TAU);
      ctx.stroke();
    }
  }else{
    const w=loader?1.06:ship?3.45:1.75,x=loader?1.05:ship?9.8:4.54;
    ctx.fillStyle="#07121a77";
    ctx.beginPath();ctx.ellipse(-.23,.29,x*1.07,w*1.16,0,0,TAU);ctx.fill();
    if(!loader&&!ship&&Math.abs(v.speed)>2&&!sky.reduced){
      const direction=Math.sign(v.speed);
      ctx.beginPath();ctx.strokeStyle="#bad3d8";ctx.lineWidth=.085;ctx.globalAlpha=.22+.16*sky.rain;
      for(const side of [-1,1])for(let i=0;i<(sky.light?6:15);i++){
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
  const projected=transportIsPresented(v);
  const x=loader?-.89:ship?projected?4.4:-4.1:projected?-4.4:-4.24,y=loader?.64:ship?projected?5.05:4.8:projected?1.27:1.08;
  for(const side of [-1,1]){
    const p=projected?projectTransport(v,x,y*side,ship?2.74:1.52):{x:cos*x-sin*y*side,y:sin*x+cos*y*side};
    const dx=v.x+p.x,dy=v.y+p.y;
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
        const head=projected?projectTransport(v,4.49,1.12*side,.97):{x:4.19*cos-.91*side*sin,y:4.19*sin+.91*side*cos};
        const hx=v.x+head.x,hy=v.y+head.y;
        lamp(ctx,hx,hy,"#eefbdf",.17);
      }
    }
    ctx.restore();
  }
}
