import {drawM577Layers} from "./m577-viewer.mjs";

const loaded=image=>image?.complete&&image.naturalWidth>0;
const TAU=Math.PI*2;

// The frame starts at the extraction beacon. The viewer's 512 × 256
// coordinate system scales uniformly; all cues stay clear of the turret.
export function drawConvoyApc(ctx,at,ready,art){
  const signal=ready?"#89f5b5":"#e7b45b";
  ctx.save();ctx.translate(at.x,at.y);
  ctx.fillStyle="#03060988";ctx.beginPath();ctx.ellipse(52,5,50,21,0,0,TAU);ctx.fill();
  if(loaded(art?.hull)&&loaded(art?.turret)){
    ctx.save();ctx.translate(0,-25);ctx.scale(100/512,100/512);
    drawM577Layers(ctx,art);ctx.restore();
  }else{
    ctx.fillStyle="#41392d";ctx.fillRect(4,-17,92,34);
    ctx.strokeStyle="#bcb5a2";ctx.strokeRect(4,-17,92,34);
  }
  ctx.fillStyle=signal;
  for(const y of [-12,9])ctx.fillRect(4,y,3,3);
  ctx.strokeStyle=signal;ctx.lineWidth=2;
  for(const x of [3,-4]){
    ctx.beginPath();ctx.moveTo(x-3,-4);ctx.lineTo(x+1,0);ctx.lineTo(x-3,4);ctx.stroke();
  }
  const label=ready?"EMBARQUEZ":"APC";
  ctx.font="bold 10px monospace";ctx.textAlign="center";
  ctx.fillStyle="#070d0feb";ctx.fillRect(13,25,70,16);
  ctx.fillStyle=signal;ctx.fillText(label,48,36);
  ctx.restore();
}

export function drawCommonCrate(ctx,crate,tick,reduced=false){
  const heal=crate.kind==="heal",accent=heal?"#90dfba":"#ffd35a";
  ctx.save();ctx.translate(crate.x,crate.y);
  ctx.fillStyle="#04080880";ctx.beginPath();ctx.ellipse(2,11,14,4,0,0,TAU);ctx.fill();
  if(!reduced)ctx.translate(0,Math.sin(tick*.08)*1.5);
  ctx.lineWidth=1.5;ctx.strokeStyle="#0a1416";
  ctx.strokeRect(-5,-14,10,5);
  ctx.fillStyle="#0d1315";ctx.fillRect(-13,-10,26,22);
  ctx.fillStyle=heal?"#849185":"#2d4052";ctx.fillRect(-12,-7,24,17);
  ctx.fillStyle=heal?"#e1e9e3":"#456883";ctx.fillRect(-12,-10,24,17);
  ctx.fillStyle=heal?"#fafffa":"#8ca9ba";ctx.fillRect(-12,-10,24,2);
  for(const x of [-11,8]){
    ctx.fillStyle="#1d2629";ctx.fillRect(x,-10,3,21);
    ctx.fillStyle="#95a7a5";ctx.fillRect(x,5,3,4);
    ctx.fillStyle=accent;ctx.fillRect(x,-8,3,2);
  }
  if(heal){
    ctx.fillStyle="#a62923";ctx.fillRect(-2,-7,4,12);ctx.fillRect(-6,-3,12,4);
  }else{
    ctx.lineWidth=3.5;ctx.strokeStyle=accent;
    ctx.beginPath();ctx.arc(0,-1,5,Math.PI,0);ctx.stroke();
    ctx.fillStyle="#edf8ee";ctx.fillRect(-6.75,-1,3.5,5);ctx.fillRect(3.25,-1,3.5,5);
  }
  ctx.restore();
}

export function drawAlertGrille(ctx,image,x,y,progress,tick,reduced){
  const shake=reduced?0:progress*2.5*Math.sin(tick*1.7);
  ctx.save();ctx.translate(x+shake,y);
  ctx.fillStyle="#0a1013";ctx.fillRect(-16,-10,32,20);
  if(loaded(image)){
    const h=32*image.naturalHeight/image.naturalWidth;
    ctx.drawImage(image,-16,-h/2,32,h);
  }
  for(let n=-2;n<=2;n++){
    ctx.fillStyle=progress>.65?"#ff8b38bf":"#ffba614d";
    ctx.fillRect(-11,n*3,22,1);
  }
  ctx.restore();
}

// Bullet heads, not the trails, are centred on the physical shot point.
// Velocity is already in world space, including ricochets and fan offsets.
export function drawTracer(ctx,shot,reduced=false){
  const hostile=shot.kind==="kinetic",tail=reduced?4:hostile?11:shot.pierce?18:13;
  ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(Math.atan2(shot.vy,shot.vx));
  ctx.fillStyle=hostile?"#ff74486a":"#ffc4585e";ctx.fillRect(-tail,-1,tail,2);
  ctx.fillStyle=hostile?"#ff7041":"#ffc661";ctx.fillRect(-tail*.55,-.8,tail*.55,1.6);
  ctx.beginPath();ctx.arc(0,0,hostile?4:2.6,0,TAU);ctx.fill();
  ctx.fillStyle=hostile?"#ffdeae":"#fff7d1";ctx.fillRect(-2,-1,4,2);
  ctx.restore();
}

export function drawHostileShot(ctx,shot,reduced=false){
  if(shot.kind==="kinetic"){drawTracer(ctx,shot,reduced);return;}
  ctx.save();ctx.translate(shot.x,shot.y);ctx.rotate(Math.atan2(shot.vy,shot.vx));
  if(shot.kind==="scrap"){
    ctx.fillStyle="#512f1b";ctx.strokeStyle="#ffd19e";ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(5,1);ctx.lineTo(-2,4);ctx.lineTo(-5,-4);
    ctx.lineTo(1,-2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle="#e1ba90";ctx.fillRect(-1,-1,2,2);
  }else if(shot.kind==="spore"){
    ctx.fillStyle="#42362a";ctx.strokeStyle="#dfeb9e";ctx.lineWidth=1.2;
    ctx.beginPath();ctx.arc(0,0,4.7,0,TAU);ctx.fill();ctx.stroke();
    ctx.fillStyle="#b0cd79";
    for(let i=0;i<5;i++){
      ctx.beginPath();ctx.arc(4.5,0,1.5,0,TAU);ctx.fill();ctx.rotate(TAU/5);
    }
    ctx.fillStyle="#fff6c1";ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fill();
  }else{
    if(!reduced){
      ctx.fillStyle="#b6e93096";
      ctx.beginPath();ctx.ellipse(-5,0,7,2,0,0,TAU);ctx.fill();
      ctx.beginPath();ctx.arc(-13,2,1.2,0,TAU);ctx.fill();
    }
    ctx.fillStyle="#a7d922";ctx.strokeStyle="#ecff94";ctx.lineWidth=1.2;
    ctx.beginPath();ctx.arc(0,0,3.7,0,TAU);ctx.fill();ctx.stroke();
    ctx.fillStyle="#f8ffe9";ctx.fillRect(0,-2,2,2);
  }
  ctx.restore();
}
