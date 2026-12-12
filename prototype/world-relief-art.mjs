// Ground markings are in world metres. Keep the centre clear for manoeuvring.
import {TRANSFER,TRIAGE,convoyCount,transferDuration} from "./world-relief.mjs";
const TAU=Math.PI*2;
function patch(ctx,x,y,r,color){
  ctx.fillStyle=color;
  ctx.fillRect(x-r,y-r*.3,2*r,.6*r);
  ctx.fillRect(x-r*.3,y-r,.6*r,2*r);
}
function marker(ctx,p,active,progress,scale,stretchers){
  ctx.save();ctx.translate(p.x,p.y);
  const a=p.radius,tone=active?"#94ead4":"#96aca6";
  ctx.fillStyle=active?"#75e7c01a":"#0b212235";ctx.beginPath();ctx.arc(0,0,a,0,TAU);ctx.fill();
  ctx.strokeStyle=tone;ctx.lineWidth=.11;
  for(let i=0;i<32;i++){
    ctx.rotate(TAU/32);ctx.fillStyle=i%4?"#c3d6c379":tone;
    ctx.fillRect(-.14,-a,.28,i%4?.44:.97);
  }
  ctx.beginPath();ctx.arc(0,0,a-.5,0,TAU);ctx.stroke();
  if(progress>0){
    ctx.strokeStyle="#f1ca84";ctx.lineWidth=.38;
    ctx.beginPath();ctx.arc(0,0,a,-Math.PI/2,TAU*progress-Math.PI/2);ctx.stroke();
  }
  for(const sign of [-1,1]){
    ctx.save();ctx.translate(0,sign*a*.62);
    ctx.fillStyle="#132324de";ctx.fillRect(-1.35,-1.35,2.7,2.7);
    if(p===TRIAGE)patch(ctx,0,0,1.05,tone);
    else for(const n of [-1,0,1]){
      ctx.strokeStyle=tone;ctx.lineWidth=.25;ctx.beginPath();
      ctx.moveTo(n*.68-.25,-.85);ctx.lineTo(n*.68+.27,0);ctx.lineTo(n*.68-.25,.85);ctx.stroke();
    }
    ctx.restore();
  }
  const label=p===TRANSFER?"TRANSFERT":"POSTE MÉDICAL";
  // Keep the transfer label east of the shelter, clear of its icon.
  if(p===TRANSFER)ctx.translate(12,-2.5);
  else ctx.translate(0,-a-(stretchers?5.4:0));
  ctx.scale(1/scale,1/scale);
  ctx.fillStyle="#0a181aeb";ctx.fillRect(-54,-24,108,19);
  ctx.fillStyle=tone;ctx.textAlign="center";ctx.font="bold 11px monospace";ctx.fillText(label,0,-10);
  ctx.restore();
}
function treatment(ctx,p,count){
  ctx.save();
  if(p===TRANSFER)ctx.translate(p.x+12,p.y);
  else ctx.translate(p.x,p.y-p.radius-3.1);
  const w=2+count*1.6;
  ctx.fillStyle="#02090860";ctx.fillRect(-w/2+.24,-1.47,w,3.8);
  ctx.fillStyle="#253330";ctx.fillRect(-w/2,-1.8,w,3.6);
  ctx.fillStyle="#66756b";ctx.fillRect(-w/2,-1.8,w,.24);
  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*1.6;
    ctx.fillStyle="#131f20";ctx.fillRect(x-.54,-1.23,1.08,2.46);
    ctx.fillStyle="#b6c1af";ctx.fillRect(x-.45,-1.12,.9,2.24);
    ctx.fillStyle="#3b3631";ctx.beginPath();ctx.arc(x,-.75,.24,0,TAU);ctx.fill();
    ctx.fillStyle=i?"#517062":"#745d48";ctx.fillRect(x-.4,-.48,.8,1.48);
    patch(ctx,x,-.1,.18,"#cfdfd2");
    ctx.fillStyle="#84e0bb";ctx.fillRect(x-.22,-1.55,.44,.12);
  }
  ctx.restore();
}
export function drawConvoy(ctx,s,c){
  if(s.career?.stage!==4||s.zone!==TRANSFER.zone||s.recovery.patient!=="safe")return;
  const b=s.relief,loading=b.phase==="awaiting",done=b.phase==="delivered";
  for(const p of [TRANSFER,TRIAGE]){
    if(p.x<c.x-p.radius||p.x>c.x+c.w+p.radius||p.y<c.y-p.radius||p.y>c.y+c.h+p.radius+6)continue;
    if(p===TRANSFER&&!loading)continue;
    const active=p===TRANSFER||(!loading&&!done);
    const stretchers=p===TRANSFER||done;
    marker(ctx,p,active,active?b.elapsed/transferDuration(b):0,c.scale,stretchers);
    if(stretchers)treatment(ctx,p,convoyCount(s));
  }
}
