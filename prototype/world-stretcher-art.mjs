// Accessoires de sauvetage ORI. Axe X local vers la tête du blessé.
// Les prises à ±1,13 m coïncident avec les mains des deux volontaires.
import {drawWorker} from "./world-civilian-art.mjs";
import {litterOnRamp} from "./world-boarding-art.mjs";
import {panel,strut} from "./world-hardware-art.mjs";
import {AID_POST,stretcherActive} from "./world-stretcher.mjs";
import {wardActive,wardAvailable,wardPatient,wardPost} from "./world-ward.mjs";
import {STRETCHER_GEOMETRY,stretcherHandling,loweringStretcher} from "./world-stretcher-pose.mjs";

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

function station(ctx,c,handoff,offset,post=AID_POST){
  ctx.save();ctx.translate(post.x,post.y);
  lens(ctx,"#62e3be18",0,0,2.8);
  ctx.lineWidth=.075;ctx.strokeStyle="#93e9bdac";
  ctx.beginPath();ctx.arc(0,0,2.8,0,TAU);ctx.stroke();
  if(handoff)timer(ctx,2.53,handoff);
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
  if(handoff){
    for(let i=0;i<6;i++)box(ctx,handoff*6>=i+1?MINT:INK,-.53+i*.18,.98,.14,.1);
    for(const sign of [-1,1]){
      box(ctx,INK,sign*1.35-.13,.26,.26,1.7);
      box(ctx,"#95b9a2",sign*1.35-.08,.28,.16,1.52);
      box(ctx,MINT,sign*1.35-.08,.32,.16,.29);
    }
  }
  ctx.restore();
  tag(ctx,c,post,offset,post===AID_POST?"POSTE DE SOINS":"RELAIS MÉDICAL",MINT);
}

function ease(t){
  const k=Math.max(0,Math.min(1,t));
  return k*k*(3-2*k);
}

// L’horloge de chaque phase vient du moteur. Si le joueur quitte la zone,
// le même retour à zéro rouvre les sangles et remet la rampe au repos.
export function carePose(s,reduced=false){
  const b=s.stretcher,stabilizing=b.phase==="stabilize",giving=b.phase==="handoff";
  const handling=stretcherHandling(s,reduced);
  const stage=(t,start,length)=>reduced?Number(t>=start+length):ease((t-start)/length);
  const progress=b.phase==="idle"||b.phase==="approach"?0:stabilizing?b.elapsed/(b.carriers.length?2:4):1;
  const handoff=giving?b.elapsed/3:b.phase==="aboard"?(s.medevac?.elapsed??0)/3:0;
  // La remise motorisée se fait dans la cabine, la dépose à pied au sol.
  const release=giving?handoff:0;
  const porter=b.carriers.length?s.squad.members.find(m=>m.id===b.carriers[0]):s.player;
  const pressure=b.stability<=20;
  const stepping=!reduced&&b.phase==="carry"&&porter?.moving;
  const sway=stepping?Math.sin(porter.stride*TAU/40):0;
  const breathing=reduced?0:Math.sin(s.time*(pressure?3.9:2.55));
  return {...handling,progress,handoff,breathing,sway,
    blanket:stage(progress,0,.26),
    firstBelt:stage(progress,.26,.25)*(1-stage(release,.76,.22)),
    secondBelt:stage(progress,.5,.26)*(1-stage(release,.54,.22)),
    mask:stage(progress,.74,.15)};
}

function belt(ctx,x,t,side){
  ctx.save();ctx.translate(x,0);ctx.scale(1,side);
  const y=-.34+t*.34,loose=.092*(1-t);
  // Deux demi-sangles se rejoignent dans la boucle centrale.
  for(const s of [-1,1]){
    const tx=loose*s,ty=y*s;
    strut(ctx,"#0c2527",.137,0,-.35*s,tx,ty);
    strut(ctx,"#467572",.081,0,-.35*s,tx,ty);
    strut(ctx,"#789d8d",.019,-.026,-.35*s,tx-.026,ty);
    panel(ctx,"#b7bda7",tx-.067,ty-.053,.134,.106,.022);
    box(ctx,"#2b4240",tx-.036,ty-.022,.072,.044);
  }
  if(t>.94){
    panel(ctx,"#a4b8ac",-.074,-.068,.148,.136,.032);
    box(ctx,"#354745",-.034,-.021,.068,.042);
  }
  ctx.restore();
}

function patient(ctx,b,pose){
  const {breathing,blanket,firstBelt,secondBelt,mask,sway}=pose;
  const sacha=b.patient==="sacha",ward=b.patient==="ward",coat=ward?"#57aab4":sacha?"#bd7042":"#56695e";
  const edge=ward?"#2d6575":sacha?"#673e2f":"#34493c";
  // Pantalon, manches repliées et vêtement du blessé sous la couverture.
  for(const side of [-1,1]){
    panel(ctx,"#525448",-.77,side*.116-.088,.67,.176,.045);
    box(ctx,"#969378",-.71,side*.116-.08,.52,.021);
  }
  ctx.save();ctx.translate(.005*breathing,.016*sway);
  panel(ctx,edge,-.25,-.237,.66,.474,.094);
  panel(ctx,coat,-.22,-.207,.59,.414,.08);
  strut(ctx,"#e5c392",.055,-.095,-.2,-.09,.2);
  strut(ctx,edge,.035,.28,0,-.22,0);
  for(const side of [-1,1]){
    const hand=-.13+.15*blanket,y=side*(.29-.22*blanket);
    strut(ctx,edge,.175,.28,side*.16,.056,side*.243,hand,y);
    strut(ctx,coat,.125,.28,side*.16,.056,side*.243,hand,y);
    lens(ctx,"#deb188",hand,y,.066);
  }
  if(blanket>0){
    const span=.16+blanket*.98,dy=.262+.015*breathing;
    panel(ctx,coat,-.69,-dy,span,2*dy,.074);
    strut(ctx,"#f0d7b4",.032,span-.735,-dy+.04,span-.735,dy-.04);
    for(const x of [-.56,-.44,-.26,.08,.28]){
      if(x>span-.8)continue;
      strut(ctx,"#141d207e",.048,x,-.18,x+.066,.022,x-.02,.21);
      strut(ctx,"#ffe5bc66",.027,x-.045,-.18,x+.02,.02);
    }
  }
  ctx.restore();
  panel(ctx,"#c0c6ae",.39,-.295,.5,.59,.08);
  lens(ctx,"#463630",.656,0,.2);lens(ctx,"#d49870",.602,0,.15);
  if(sacha||ward)strut(ctx,"#f0e2b9",.066,.68,-.154,.72,.01,.74,.15);
  for(const side of [-1,1])strut(ctx,edge,.022,.603,side*.083,.608,side*.034);
  if(mask>0){
    const y=.24*(1-mask);
    strut(ctx,"#142829",.062,.53,y,.52,.21,.33,.32);
    strut(ctx,"#72938e",.027,.53,y,.52,.21,.33,.32);
    panel(ctx,"#bde6d9",.46,y-.108,.136,.216,.043);
    lens(ctx,"#526d63",.513,y,.04);
  }
  belt(ctx,-.37,firstBelt,1);belt(ctx,.17,secondBelt,-1);
  if(blanket>.77)cross(ctx,-.055,0,.125,"#fff4d8");
}

function litter(ctx,b,pose,heading){
  const tone=b.stability<=20?"#ff8b67":b.stability<=45?AMBER:MINT;
  ctx.save();ctx.translate(0,-STRETCHER_GEOMETRY.liftProjection*pose.lift);ctx.rotate(heading);
  box(ctx,"#0514188f",-.96+.055*pose.lift,-.39+.177*pose.lift,2.08,.94);
  panel(ctx,"#435955",-1.02,-.44,2.04,.88,.13);
  for(const side of [-1,1]){
    box(ctx,"#bbcec0",-1.16,.34*side-.043,2.32,.086);
    box(ctx,"#ecf2e7",-.93,.34*side-.04,1.86,.024);
    for(const end of [-1,1]){
      box(ctx,INK,end*STRETCHER_GEOMETRY.handleEnd-.15,STRETCHER_GEOMETRY.halfWidth*side-.065,.3,.13);
      for(const grip of [-.08,0,.08])box(ctx,"#51615d",end*STRETCHER_GEOMETRY.handleEnd+grip,STRETCHER_GEOMETRY.halfWidth*side-.045,.03,.09);
      box(ctx,AMBER,end*.94-.06,.34*side-.065,.12,.13);
    }
    panel(ctx,"#303a3a",-.88,.13*side-.09,.32,.18,.05);
  }
  patient(ctx,b,pose);
  for(const side of [-1,1]){
    const lock=side<0?pose.firstBelt:pose.secondBelt;
    for(const y of [-.395,.395])box(ctx,lock>.94?MINT:AMBER,side*.29-.113,y-.03,.226,.06);
  }
  box(ctx,tone,.62,.316,.25,.07);
  ctx.restore();
}

// The Cheyenne's opaque hull must occlude the patient and litter. The world
// renderer calls this layer before the vehicle rather than above its roof.
export function drawDropshipStretcher(ctx,s,transition,reduced=false){
  if(reduced&&!transition?.canonical||transition?.v?.kind!=="dropship"||!transition.litter||transition.litter.patient!==s.stretcher?.patient)return;
  const p=litterOnRamp(transition);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);ctx.globalAlpha*=p.alpha;
  litter(ctx,s.stretcher,carePose(s,reduced),p.heading);ctx.restore();
}

export function drawStretcher(ctx,s,c,reduced=false,transition=null){
  if(!s.stretcher)return;
  const ward=wardActive(s),noa=wardPatient(s),outside=s.zone===AID_POST.zone;
  if(!ward&&wardAvailable(s)&&s.zone===noa.zone&&visible(noa,c,3)){
    ctx.save();ctx.translate(noa.x,noa.y);
    drawWorker(ctx,"ward",{heading:-.32,state:"down",breath:reduced?0:Math.sin(s.time*2.55)},reduced);
    ctx.restore();
    tag(ctx,c,noa,s.player.y<noa.y?1.64:-1.64,"NOA",AMBER);
  }
  if(!outside&&!ward)return;
  const b=s.stretcher,active=stretcherActive(s),sacha=outside&&!b.done&&(!s.career||s.career.stage===5);
  if(!active&&!sacha)return;
  const near=b.phase==="aboard"&&Math.hypot(b.x-AID_POST.x,b.y-AID_POST.y)<16;
  const offset=near?(s.medevac?.carrier==="dropship"?11:8):3.54;
  const post=ward?wardPost(s):AID_POST;
  const atPost=post&&visible(post,c,4),atSacha=sacha&&b.patient!=="sacha"&&visible(b.sacha,c,3);
  const atRamp=(!reduced||transition?.canonical)&&transition?.litter?.patient===b.patient;
  const onFoot=active&&b.phase!=="aboard"&&visible(b,c,3);
  if(!(atPost||atSacha||atRamp||onFoot))return;
  const pose=carePose(s,reduced);
  if(atPost)station(ctx,c,pose.handoff,offset,post);
  if(atSacha){
    const p=b.sacha;
    ctx.save();ctx.translate(p.x,p.y);
    drawWorker(ctx,"sacha",{heading:-.43,state:"down",breath:pose.breathing},reduced);
    ctx.restore();
    // Au recul de la caméra en véhicule, réserver la ligne du poste.
    const above=p.y-1.64;
    const overlap=Math.abs(p.x-AID_POST.x)*c.scale<91&&Math.abs(above-AID_POST.y-offset)*c.scale<22;
    const blocked=s.seat===-1&&Math.abs(s.player.x-p.x)<.85+29/c.scale&&Math.abs(s.player.y-above)<.85+9/c.scale;
    tag(ctx,c,p,overlap||blocked?Math.max(1.7,AID_POST.y+offset-p.y+22/c.scale):-1.64,"SACHA",AMBER);
  }
  if(atRamp){
    if(transition.v.kind==="dropship")return;
    const p=litterOnRamp(transition);
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);
    if(p.projected)ctx.globalAlpha*=p.alpha;
    else{ctx.beginPath();ctx.rect(0,-16,16,32);ctx.clip()}
    ctx.translate(p.along,p.across);litter(ctx,b,pose,p.heading);
    ctx.restore();
  }else if(onFoot){
    ctx.save();ctx.translate(b.x,b.y);
    if(b.phase==="stabilize"||loweringStretcher(b))timer(ctx,1.19,loweringStretcher(b)?pose.release:pose.progress);
    litter(ctx,b,pose,b.heading);
    ctx.restore();
  }
}
