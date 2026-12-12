export function loadOrdnance() {
  const bank={};
  for (const id of ["flare","grenade"]) {
    const image=new Image();
    image.src=new URL(`../assets/equipment/outpost_ordnance/${id}.png`,import.meta.url);
    bank[id]=image;
  }
  return bank;
}
function paint(ctx,image,width) {
  if (image.complete && image.naturalWidth) {
    const height=width*image.naturalHeight/image.naturalWidth;
    ctx.drawImage(image,-width/2,-height/2,width,height);
  }
}
function groundLight(ctx,x,y,radius,center,edge) {
  const light=ctx.createRadialGradient(x,y,0,x,y,radius);
  light.addColorStop(0,center);light.addColorStop(.65,edge);light.addColorStop(1,"transparent");
  ctx.fillStyle=light;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
}
export function drawFlare(ctx,zone,tick,image,reduced) {
  ctx.save();ctx.translate(zone.x,zone.y);
  groundLight(ctx,0,0,zone.lightRadius??zone.r,"#e96a395e","#bd4c202e");
  ctx.strokeStyle="#e6a16d91";ctx.lineWidth=1;ctx.setLineDash([4,7]);
  ctx.beginPath();ctx.arc(0,0,zone.r,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  // Shell orientation stays fixed throughout its burn. The sparks originate at its left tip.
  ctx.rotate(-.36);paint(ctx,image,24);ctx.translate(-11,0);
  groundLight(ctx,0,0,reduced?8:12,"#fff0babd","#f7973e55");
  ctx.fillStyle="#fff0c5";ctx.beginPath();ctx.ellipse(0,0,2.8,1.8,0,0,Math.PI*2);ctx.fill();
  if (!reduced) {
    const clock=(tick+Math.floor(zone.x+zone.y))%144;
    for(let i=0;i<5;i++) {
      const t=((clock+i*13)%36)/36;
      const drift=-3-(i%3)*4;
      ctx.strokeStyle=`rgba(255,201,121,${1-t})`;ctx.lineWidth=1.2;
      ctx.beginPath();ctx.moveTo(t*drift,-t*(8+i));ctx.lineTo(t*drift-1,-t*(8+i)-2);ctx.stroke();
    }
    for(let i=0;i<3;i++) {
      const t=((clock+i*24)%72)/72;
      ctx.fillStyle=`rgba(128,142,151,${.12*(1-t)})`;
      ctx.beginPath();ctx.ellipse(-2-7*t,-4-25*t,3+6*t,2+4*t,.4,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}
export function drawThrownGrenade(ctx,bullet,image,reduced) {
  // Old snapshots preserve the projectile path but carry no launch time.
  const progress=bullet.flightTicks ? Math.max(0,1-bullet.life/bullet.flightTicks) : 1;
  const height=reduced?0:Math.sin(Math.PI*progress)*17;
  ctx.save();ctx.translate(bullet.x,bullet.y);
  ctx.fillStyle="#05090899";ctx.beginPath();ctx.ellipse(0,2,5.5,2.3,0,0,Math.PI*2);ctx.fill();
  ctx.translate(0,-height);ctx.rotate(Math.atan2(bullet.vy,bullet.vx)+(reduced?0:progress*2.9));
  paint(ctx,image,19);ctx.restore();
}
export function drawGrenadeImpact(ctx,e,tick,reduced) {
  const age=Math.max(0,Math.min(1,1-(e.until-tick)/12));
  ctx.save();ctx.translate(e.x,e.y);
  ctx.lineWidth=reduced?1.5:2;ctx.strokeStyle=`rgba(248,187,123,${.9-age*.5})`;
  ctx.beginPath();ctx.arc(0,0,reduced?e.range:e.range*(.42+.58*age),0,Math.PI*2);ctx.stroke();
  if (!reduced) {
    groundLight(ctx,0,0,e.range*(.35+.5*age),"#ffc17966","#a1341b26");
    for(let n=0;n<6;n++) {
      const a=n*2.399+e.x%5, rad=(.16+.59*age)*e.range;
      ctx.fillStyle=`rgba(79,82,83,${(1-age)*.42})`;
      ctx.beginPath();ctx.arc(Math.cos(a)*rad,Math.sin(a)*rad-7*age,3+5*age,0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

// ORI protocol effects use existing equipment sprites and separate Canvas fire/shards.
export function drawEvolutionZone(ctx,zone,tick,flareImage,reduced=false) {
  if(!['fire','flare_orbit','flare'].includes(zone.kind))return false;
  if(zone.active===false)return true;
  if(zone.kind!=='fire'){drawFlare(ctx,zone,tick,flareImage,reduced);return true;}
  ctx.save();ctx.translate(zone.x,zone.y);
  groundLight(ctx,0,0,zone.lightRadius??zone.r,'#f77c363b','#bf4a1b1b');
  ctx.fillStyle='#bd4c2744';ctx.beginPath();ctx.ellipse(0,0,zone.r,zone.r*.55,0,0,Math.PI*2);ctx.fill();
  const tongues=reduced?1:4;
  for(let n=0;n<tongues;n++){
    const pulse=reduced?.6:((tick+n*11)%24)/24,x=(n-(tongues-1)/2)*8;
    ctx.fillStyle=reduced?'#f7b76fa6':`rgba(255,176,77,${.8-pulse*.4})`;
    ctx.beginPath();ctx.moveTo(x-5,0);ctx.quadraticCurveTo(x-8,-10-pulse*12,x,-18-pulse*13);ctx.quadraticCurveTo(x+7,-7,x+5,0);ctx.fill();
  }
  ctx.restore();return true;
}
export function drawEvolutionProjectile(ctx,bullet,reduced=false) {
  if(bullet.kind!=='fragment')return false;
  ctx.save();ctx.translate(bullet.x,bullet.y);ctx.rotate(Math.atan2(bullet.vy,bullet.vx));
  ctx.strokeStyle='#ffcf80';ctx.lineWidth=reduced?2:1.5;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(3,0);ctx.stroke();ctx.restore();return true;
}
