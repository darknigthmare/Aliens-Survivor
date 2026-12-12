// Accessoires de sauvetage ORI. Axe X local vers la tête du blessé.
// Les prises à ±1,16 m coïncident avec les mains des deux volontaires.
import {AID_POST,stretcherActive} from "./world-stretcher.mjs";

const TAU=Math.PI*2,MINT="#8ff1c5",AMBER="#ffd180",INK="#0b1c1e";
const visible=(p,c,r)=>p.x+r>c.x&&p.x-r<c.x+c.w&&p.y+r>c.y&&p.y-r<c.y+c.h;
function box(ctx,fill,x,y,w,h){
  ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
}
function lens(ctx,fill,x,y,r){
  ctx.fillStyle=fill;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}
function cross(ctx,x,y,r,tone){
  box(ctx,tone,x-r,y-r*.33,2*r,.66*r);
  box(ctx,tone,x-r*.33,y-r,.66*r,2*r);
}
function tag(ctx,c,p,offset,text,tone){
  ctx.save();ctx.translate(p.x,p.y+offset);
  ctx.scale(1/c.scale,1/c.scale);
  const w=text.length*6.8+23;
  box(ctx,"#09191af2",-w/2,-9,w,18);box(ctx,tone,-w/2,-9,3,18);
  ctx.font="bold 11px monospace";ctx.fillStyle=tone;ctx.textAlign="center";
  ctx.fillText(text,1,4);ctx.restore();
}
function timer(ctx,r,fraction){
  ctx.lineWidth=.2;ctx.strokeStyle=MINT;ctx.beginPath();
  ctx.arc(0,0,r,-Math.PI/2,TAU*fraction-Math.PI/2);ctx.stroke();
}

function station(ctx,c,b,offset){
  ctx.save();ctx.translate(AID_POST.x,AID_POST.y);
  lens(ctx,"#62e3be18",0,0,2.8);
  ctx.lineWidth=.075;ctx.strokeStyle="#93e9bdac";
  ctx.beginPath();ctx.arc(0,0,2.8,0,TAU);ctx.stroke();
  if(b.phase==="handoff")timer(ctx,2.53,b.elapsed/3);
  for(let i=0;i<24;i++){
    box(ctx,i%3?"#8abcd090":MINT,-.09,-2.8,.18,i%3?.18:.5);
    ctx.rotate(TAU/24);
  }
  // Caisse de soins, charnières et feu de prise en charge.
  box(ctx,"#08111283",-1.02,1.14,2.56,1.36);
  box(ctx,INK,-1.23,.87,2.46,1.31);
  box(ctx,"#455651",-1.13,.97,2.26,1.08);
  for(const sign of [-1,1]){
    box(ctx,"#97b0a2",sign*.82-.08,.91,.16,1.18);
    box(ctx,"#193330",sign*.82-.13,1.72,.26,.23);
    box(ctx,MINT,sign*1.04-.046,1.25,.092,.35);
  }
  cross(ctx,0,1.5,.4,MINT);
  ctx.restore();
  tag(ctx,c,AID_POST,offset,"POSTE DE SOINS",MINT);
}

function litter(ctx,c,b){
  const tone=b.stability<=45?AMBER:MINT;
  ctx.save();ctx.translate(b.x,b.y);
  if(b.phase==="stabilize")timer(ctx,1.19,b.elapsed/(b.carriers.length?2:4));
  box(ctx,"#05141870",-.96,-.34,2.16,.94);
  ctx.rotate(b.heading);
  box(ctx,INK,-1.03,-.45,2.06,.9);
  box(ctx,"#718780",-.94,-.35,1.88,.7);
  for(const side of [-1,1]){
    box(ctx,"#bbcec0",-1.16,.34*side-.043,2.32,.086);
    for(const end of [-1,1]){
      box(ctx,INK,end*1.13-.15,.34*side-.065,.3,.13);
      box(ctx,AMBER,end*.94-.06,.34*side-.065,.12,.13);
    }
    box(ctx,"#192628",-.84,.13*side-.075,.32,.15);
  }
  // Coussin et visage, couverture thermique plissée et deux sangles.
  box(ctx,"#dde0c3",.39,-.295,.5,.59);
  lens(ctx,"#42352d",.656,0,.2);lens(ctx,"#cc936d",.602,0,.15);
  box(ctx,"#bde6d9",.455,-.116,.13,.232);
  box(ctx,"#2b4240",-.7,-.28,1.16,.56);
  box(ctx,b.patient==="sacha"?"#ae6841":"#56695e",-.67,-.23,1.1,.46);
  for(const x of [-.56,-.44,-.26,.08,.28])box(ctx,"#151f2078",x,-.21,.04,.32);
  for(const x of [-.37,.17]){
    box(ctx,"#173432",x,-.34,.116,.68);
    box(ctx,"#a4b8ac",x,-.056,.116,.112);
  }
  cross(ctx,-.055,0,.129,"#fff4d8");
  box(ctx,tone,.62,.316,.25,.07);
  ctx.restore();
}

export function drawStretcher(ctx,s,c){
  if(!s.stretcher||s.zone!==AID_POST.zone)return;
  const b=s.stretcher,active=stretcherActive(s),sacha=!b.done&&(!s.career||s.career.stage===5);
  if(!active&&!sacha)return;
  const near=b.phase==="aboard"&&Math.hypot(b.x-AID_POST.x,b.y-AID_POST.y)<16;
  const offset=near?(s.medevac?.carrier==="dropship"?11:8):3.54;
  if(visible(AID_POST,c,4))station(ctx,c,b,offset);
  if(sacha&&b.patient!=="sacha"&&visible(b.sacha,c,3)){
    const p=b.sacha;
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.43);
    lens(ctx,"#101a1bad",.08,.14,.67);
    box(ctx,"#322e2b",-.79,-.19,.67,.38);
    box(ctx,"#c77848",-.28,-.27,.64,.54);
    box(ctx,"#e7bb83",-.13,-.27,.08,.54);
    lens(ctx,"#463630",.49,0,.22);lens(ctx,"#d49870",.44,0,.15);
    ctx.restore();
    // Au recul de la caméra en véhicule, réserver la ligne du poste.
    const overlap=Math.abs(p.x-AID_POST.x)*c.scale<91&&Math.abs(p.y-1.64-AID_POST.y-offset)*c.scale<22;
    tag(ctx,c,p,overlap?Math.max(1.7,AID_POST.y+offset-p.y+22/c.scale):-1.64,"SACHA",AMBER);
  }
  if(active&&b.phase!=="aboard"&&visible(b,c,3))litter(ctx,c,b);
}
