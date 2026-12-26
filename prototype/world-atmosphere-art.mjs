// Éclairage de plateau et brouillard originaux. Les lumières rasantes et les
// ombres passent sous les acteurs. Seule la brume haute passe au premier plan.
const TURN=2*Math.PI;
const ramps=new WeakMap();
const fogBanks=new WeakMap();
const near=(p,c,d)=>p.x>c.x-d&&p.x<c.x+c.w+d&&p.y>c.y-d&&p.y<c.y+c.h+d;
function bloom(ctx,x,y,w,h,tint,alpha){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  let palette=ramps.get(ctx);
  if(!palette){palette=new Map();ramps.set(ctx,palette);}
  let ramp=palette.get(tint);
  if(!ramp){
    ramp=ctx.createRadialGradient(0,0,0,0,0,1);
    ramp.addColorStop(0,tint);ramp.addColorStop(.46,tint+"94");ramp.addColorStop(1,tint+"00");
    palette.set(tint,ramp);
  }
  ctx.globalAlpha=alpha;ctx.fillStyle=ramp;ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

// Deux nappes de rideaux irréguliers. Coordonnées en pixels, vent intégré et
// parallaxe propre à la couche, coût borné même à l’altitude de la navette.
function shadowEdges(ctx,c,p,strength){
  const r=Math.max(c.w,c.h)*.74;
  const shade=ctx.createRadialGradient(p.x,p.y,Math.min(3,r*.25),p.x,p.y,r);
  shade.addColorStop(0,"#081d2800");shade.addColorStop(1,"#05101e");
  ctx.globalAlpha=strength;ctx.fillStyle=shade;ctx.fillRect(c.x,c.y,c.w,c.h);ctx.globalAlpha=1;
}
function mistClouds(ctx,c,sky,high,focus){
  if(focus)shadowEdges(ctx,c,focus,.23+sky.rain*.31+.12*sky.cloud);
  const w=c.w*c.scale,h=c.h*c.scale,depth=high?.41:.78;
  const alpha=(high?.083:.17)*sky.mist;
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(1/c.scale,1/c.scale);
  for(let i=0;i<8;i++){
    const side=high?(i%2===0?.81:.13):.46;
    const rx=(.19+.04*(i%3))*w,ry=(.08+.04*(i%4))*h;
    const area=w+rx*2;
    const offset=i*.621*area-c.x*c.scale*depth-sky.drift*(high?.51:.23);
    const x=(offset%area+area)%area-rx;
    const y=h*side+Math.sin(i*53.24+sky.t*.28-c.y*c.scale*depth/Math.max(1,h))*h*(high?.17:.51);
    bloom(ctx,x,y,rx,ry,i%2?"#b1d3d3":"#7ba1b5",alpha);
  }
  ctx.restore();
}

// Les nappes n'ont pas de contours nets. Calculer leurs dégradés sur une
// grille de quatre pixels CSS, puis les interpoler avant composition. La
// résolution des lampes, acteurs, ombres, gouttes et fumées reste native.
export function drawMist(ctx,c,sky,high=false,focus){
  if(high&&(sky.reduced||sky.light))return;
  if(typeof OffscreenCanvas==="undefined")return mistClouds(ctx,c,sky,high,focus);
  const pitch=sky.light?7:4;
  const w=Math.ceil(c.w*c.scale/pitch),h=Math.ceil(c.h*c.scale/pitch);
  if(w<1||h<1||w*h>256000)return mistClouds(ctx,c,sky,high,focus);
  let layers=fogBanks.get(ctx);
  if(!layers){layers=[];fogBanks.set(ctx,layers);}
  const index=Number(high);
  let fog=layers[index];
  if(!fog||fog.canvas.width!==w||fog.canvas.height!==h||fog.isContextLost?.()){
    fog=new OffscreenCanvas(w,h).getContext("2d");
    if(!fog)return mistClouds(ctx,c,sky,high,focus);
    layers[index]=fog;
  }
  fog.setTransform(1,0,0,1,0,0);fog.clearRect(0,0,w,h);
  fog.setTransform(w/c.w,0,0,h/c.h,-c.x*w/c.w,-c.y*h/c.h);
  mistClouds(fog,c,sky,high,focus);
  ctx.save();ctx.imageSmoothingEnabled=true;
  ctx.drawImage(fog.canvas,c.x,c.y,c.w,c.h);ctx.restore();
}

function steam(ctx,p,sky,hot=false){
  const count=sky.reduced?3:sky.light?4:7;
  for(let i=0;i<count;i++){
    const u=(sky.t*.43+i/count+.17)%1,r=.47+u*1.6;
    const x=p.x+u*(.65*Math.sin(i*5+u*3)-.021*sky.velocity);
    const y=p.y-u*3.1;
    bloom(ctx,x,y,r,r*.79,hot?"#ffd6a2":i%2?"#8da9b6":"#d4e4e6",.28*Math.sin(u*Math.PI));
  }
}

// Intersection rayon/AABB, pour limiter le faisceau aux faces éclairées.
function beam(ctx,zone,p,length,spread){
  const boxes=[];
  for(const b of zone.walls){
    if(b[0]>p.x+length||b[1]>p.y+length||b[0]+b[2]<p.x-length||b[1]+b[3]<p.y-length)continue;
    boxes.push(b);
  }
  ctx.save();ctx.translate(p.x,p.y);
  ctx.beginPath();ctx.moveTo(0,0);
  for(let i=-14;i<=14;i++){
    const a=p.heading+spread*i/14,dx=Math.cos(a)||1e-8,dy=Math.sin(a)||1e-8;
    let reach=length;
    for(const [x,y,w,h] of boxes){
      const x0=(x-p.x)/dx,x1=(x+w-p.x)/dx,y0=(y-p.y)/dy,y1=(y+h-p.y)/dy;
      const enter=Math.max(Math.min(x0,x1),Math.min(y0,y1));
      if(enter>0&&enter<reach&&enter<=Math.min(Math.max(x0,x1),Math.max(y0,y1)))reach=enter;
    }
    ctx.lineTo(dx*reach,dy*reach);
  }
  ctx.closePath();ctx.clip();ctx.rotate(p.heading);
  const beam=ctx.createRadialGradient(.5,0,.1,1,0,length-1);
  beam.addColorStop(0,"#ecf8de25");beam.addColorStop(.49,"#d1edee34");beam.addColorStop(1,"#e1f4f100");
  ctx.fillStyle=beam;ctx.fillRect(0,-length,length,length*2);
  bloom(ctx,length*.52,0,length*.53,length*spread*.82,"#e7ffe8",.085);
  ctx.restore();
}

export function drawHadleyLight(ctx,s,zone,c,sky,scenery=zone){
  const v=s.vehicles[s.seat],p=v??s.player;
  const out=zone.exterior,alarm=s.operations?.phase==="transferring"&&zone.id==="operations";
  const power=zone.id!=="operations"||s.operations?.phase!=="idle";
  const pulse=.5+.5*Math.sin(3*sky.t);
  ctx.save();
  // Le passage d'un nuage éteint doucement la lumière diffuse et accentue
  // les projecteurs. La zone centrale et les acteurs restent lisibles.
  if(out)drawMist(ctx,c,sky,false,p);
  else shadowEdges(ctx,c,p,power?.45:.64);
  for(const item of scenery.props){
    if(!near(item,c,9))continue;
    const {x,y,kind}=item;
    if(kind==="workLight"){
      bloom(ctx,x,y,7.8,5.6,"#ffc879",.25+.13*sky.cloud);
      bloom(ctx,x,y,.81,.56,"#ffefbb",.59);
      bloom(ctx,x,y+1.67,.31,2.4,"#ffe3aa",.17);
    }else if(kind==="beacon"||kind==="operationsBreaker"){
      bloom(ctx,x,y,4.2,4.2,power?"#8bf7cd":"#ff814a",.13+.16*pulse);
    }else if(kind==="operationsCRT"&&power){
      bloom(ctx,x,y+1.1,3.8,3.2,"#80eac9",.21);
    }else if(kind==="vent"||kind==="operationsVent"){
      if(alarm)bloom(ctx,x,y,5,4,"#ff7258",.11+.17*pulse);
      if(!s.pack?.warning||item.x!==s.pack.warning.x||item.y!==s.pack.warning.y)steam(ctx,item,sky);
    }
  }
  for(const g of s.defense?.items??[])if(g.zone===s.zone&&g.kind==="generator"&&near(g,c,6)){
    bloom(ctx,g.x,g.y,4,4,"#84edd6",.19);
    steam(ctx,g,sky);
  }
  for(const vehicle of s.vehicles)if(vehicle.zone===s.zone&&near(vehicle,c,14)){
    const size=vehicle.kind==="apc"?5:vehicle.kind==="loader"?1.5:13;
    bloom(ctx,vehicle.x+.45,vehicle.y+.7,size*1.4,size*.89,"#071113",.64);
    if(vehicle.maintenance.drive<40||vehicle.kind==="apc"&&Math.abs(vehicle.speed)>1){
      const a=vehicle.heading;
      steam(ctx,{x:vehicle.x-Math.cos(a)*size,y:vehicle.y-Math.sin(a)*size},sky);
    }
  }
  if(v?.kind==="apc"){
    const dx=Math.cos(v.heading),dy=Math.sin(v.heading);
    for(const side of [-1,1]){
      const x=v.x+4.19*dx-.91*side*dy,y=v.y+4.19*dy+.91*side*dx;
      bloom(ctx,x,y,.92,.92,"#ecffca",.29);
      beam(ctx,scenery,{x,y,heading:v.heading+.038*side},17,.23);
    }
  }else if(!v?.airborne)beam(ctx,scenery,p,v?.kind==="dropship"?32:10,.46);
  else bloom(ctx,p.x,p.y,21,21,"#a8cdc4",.23);
  ctx.restore();
}

function warningArc(ctx,remaining,r,width){
  const a=-Math.PI*.5;
  ctx.beginPath();ctx.arc(0,0,r,0,TURN);ctx.lineWidth=width*2.4;ctx.strokeStyle="#161e23";ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r,a,a+TURN*Math.min(1,remaining/2.5));
  ctx.lineWidth=width;ctx.strokeStyle="#ff975f";ctx.stroke();
}
export function drawVentWarning(ctx,w,c,sky){
  if(!near(w,c,7))return;
  const phase=sky.reduced?0:sky.t*2.6;
  ctx.save();ctx.translate(w.x,w.y);
  bloom(ctx,0,0,5.8,5.8,"#ff6428",.24+.09*Math.sin(phase));
  ctx.save();ctx.rotate(phase);
  for(let i=0;i<2;i++){
    bloom(ctx,2,0,2.65,.78,"#ff8147",.19);
    ctx.rotate(Math.PI);
  }
  ctx.restore();
  if(w.kind!=="operations"){
    ctx.fillStyle="#0b181e";ctx.fillRect(-1,-.89,2,1.78);
    ctx.strokeStyle="#90a5a7";ctx.lineWidth=.09;ctx.strokeRect(-.94,-.83,1.88,1.66);
    for(let i=-2;i<=2;i++){
      ctx.fillStyle="#524943";ctx.fillRect(-.78,i*.27-.06,1.56,.14);
      ctx.fillStyle="#a18b6e";ctx.fillRect(-.78,i*.27-.06,1.56,.05);
    }
  }
  steam(ctx,{x:0,y:0},sky,true);
  warningArc(ctx,w.remaining,Math.max(1.48,10/c.scale),2/c.scale);
  ctx.restore();
}
// Le secteur entier projette parfois le civil et la bouche du conduit sur le
// même pixel. Écarter le pictogramme sans perdre son point d'ancrage.
export function ventPin(s,z,{ox,oy,scale}){
  const warning=s.pack?.warning;
  if(!warning||warning.zone!==z.id)return;
  const px=ox+warning.x*scale,py=oy+warning.y*scale;
  const p=s.vehicles[s.seat]??s.player;
  const crowded=s.zone===z.id&&Math.hypot(warning.x-p.x,warning.y-p.y)*scale<18;
  return {x:px,y:py-(crowded?20:0),px,py,warning};
}
export function drawVentPin(ctx,{warning,x,y,px,py}){
  ctx.save();ctx.translate(x,y);
  if(y!==py){
    ctx.strokeStyle="#ff975f";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,10);ctx.lineTo(px-x,py-y);ctx.stroke();
  }
  warningArc(ctx,warning.remaining,10,1.85);
  ctx.fillStyle="#331713";ctx.fillRect(-3,-7,6,14);
  ctx.fillStyle="#ffb57d";ctx.fillRect(-1.25,-5,2.5,6);ctx.fillRect(-1.25,3,2.5,2.5);
  ctx.restore();
}
