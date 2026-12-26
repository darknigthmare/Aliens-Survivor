// Tenues de travail et balisage de secours ORI, sans nouvel asset ni état de jeu.
import {actor,clearSight} from "./world-engine.mjs";
import {RESCUE,civilianPoints} from "./world-civilians.mjs";

import {rect,panel,strut} from "./world-hardware-art.mjs";

const TURN=Math.PI*2;
const INK="#061719",CLUE="#ffd381",SAFE="#87e7b4",HELP="#ff9073",PERSON="#8deafa";
// ORI. Garde la palette de chaque plan de secours et la paire ambre/bleu
// des appartements. Le code du vêtement reste entièrement côté affichage.
const workwear={
  // veste, coutures, peau, cheveux, accessoire
  mina:["#df8835","#995029","#d1a67b","#624239","helmet"],
  ivo:["#55a3ba","#35627b","#d1a67b","#624239","radio"],
  elio:["#b58567","#724d35","#d1a67b","#624239","cap"],
  sora:["#be8568","#744831","#d1a67b","#624239","bun"],
  sacha:["#c77848","#81402b","#d49870","#463630","bandage"],
  ward:["#57aab4","#2d6575","#d49870","#463630","bandage"],
  A0:["#bf6f38","#734c35","#deb685","#614335","radio"],
  A1:["#368196","#244858","#ae7a51","#392f2a","cap"],
  B0:["#bf6f38","#734c35","#deb685","#614335","cap"],
  B1:["#368196","#244858","#ae7a51","#392f2a","helmet"],
  D0:["#bf6f38","#734c35","#deb685","#614335","bun"],
  D1:["#368196","#244858","#ae7a51","#392f2a","radio"]
};
function disc(ctx,x,y,r,colour){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.fillStyle=colour;ctx.fill();
}
function segment(ctx,x,y,u,v,width,colour){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
  ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
}

// Icône partagée par le plan et le terrain. Formes différentes même sans couleur.
export function rescuePin(ctx,point){
  const shelter=point.route==="shelter",down=point.state==="down",clue=point.state==="missing";
  const c=shelter?SAFE:clue?CLUE:down?HELP:PERSON;
  disc(ctx,0,0,7,INK);
  ctx.fillStyle=c;ctx.lineWidth=1.6;ctx.strokeStyle=c;
  if(shelter){
    ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(0,-4.5);ctx.lineTo(5,0);ctx.stroke();
    ctx.fillRect(-3.7,0,2,4.5);ctx.fillRect(1.7,0,2,4.5);
  }else if(clue){
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 12px monospace";ctx.fillText("?",0,.8);
  }else if(down){
    ctx.fillRect(-1,-5,2,6);ctx.fillRect(-1,2.4,2,2);
  }else{
    disc(ctx,0,-2.5,2,c);
    ctx.beginPath();ctx.arc(0,4,4,Math.PI,TURN);ctx.fill();
  }
}

function shelter(ctx,p,scale,summary){
  const r=RESCUE.reach;
  ctx.beginPath();ctx.arc(0,0,r,0,TURN);
  ctx.fillStyle="#132f2fa6";ctx.fill();
  ctx.strokeStyle=INK;ctx.lineWidth=4/scale;ctx.stroke();
  ctx.strokeStyle=SAFE;ctx.lineWidth=1.7/scale;ctx.stroke();
  if(summary.escorted){
    ctx.beginPath();ctx.arc(0,0,RESCUE.shelter,0,TURN);
    ctx.setLineDash([.34,.29]);ctx.lineWidth=1.2/scale;ctx.strokeStyle="#b7ffe3c9";ctx.stroke();ctx.setLineDash([]);
  }
  // Portique peint et seuil à trois feux. Le disque central reste dégagé.
  ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(-1.35,.16);ctx.lineTo(0,-1.05);ctx.lineTo(1.35,.16);
  ctx.lineWidth=.21;ctx.strokeStyle="#b3ffdbad";ctx.stroke();
  for(const sign of [-1,1]){
    segment(ctx,sign*.77,0,sign*.77,1.1,.2,"#b3ffdbad");
    for(let i=0;i<3;i++){
      const x=sign*r*Math.cos((i-1)*.34),y=r*Math.sin((i-1)*.34);
      disc(ctx,x,y,.24,INK);disc(ctx,x,y,.14,SAFE);
    }
  }
  ctx.translate(0,-r);ctx.scale(1/scale,1/scale);
  if(scale<10){rescuePin(ctx,p);return;}
  ctx.fillStyle=INK;ctx.fillRect(-41,-22,82,18);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle=SAFE;ctx.fillText("ABRI · "+summary.evacuated+"/"+summary.total,0,-12);
}

function beacon(ctx,p,scale,pulse){
  const radius=.8+.24*pulse;
  ctx.beginPath();ctx.arc(0,0,radius,0,TURN);
  ctx.lineWidth=1.1/scale;ctx.strokeStyle=CLUE;ctx.stroke();
  ctx.fillStyle=INK;ctx.fillRect(-.46,-.24,.92,.72);
  ctx.fillStyle="#62706c";ctx.fillRect(-.4,-.23,.8,.51);
  ctx.fillStyle=CLUE;ctx.fillRect(-.28,-.11,.42,.24);
  segment(ctx,.31,-.1,.42,-.75,.09,INK);
  disc(ctx,.42,-.75,.12,CLUE);
  ctx.translate(0,-.8);ctx.scale(1/scale,1/scale);ctx.translate(0,-7);rescuePin(ctx,p);
}

function head(g,x,skin,hair,gear,coat,seam){
  g.save();g.translate(x,0);
  disc(g,0,0,23,INK);disc(g,2,0,19,skin);
  strut(g,skin,7,17,1,22,1);
  strut(g,"#fff2c287",3,16,-7,19,-2,22,-1);
  for(const side of [-1,1])disc(g,0,side*18,4,skin);
  if(gear==="bun"){
    disc(g,-22,-9,12,INK);disc(g,-22,-9,10,hair);
    strut(g,"#ddb477",5,-20,-12,-23,-5);
  }
  disc(g,-4,0,18,hair);
  strut(g,"#2b1d1b94",6,-15,6,-6,13,4,9);
  strut(g,"#e8c29861",4,-16,-5,-9,-12,1,-11);
  if(gear==="radio"){
    strut(g,INK,7,-2,-18,-9,-1,-1,18);
    strut(g,"#9ea494",3,-2,-18,-9,-1,-1,18);
    for(const y of [-20,20])panel(g,"#455651",-8,y-6,17,12,4);
    strut(g,INK,4,4,21,19,18,24,10);
    disc(g,24,10,4,"#9ce9d0");
  }else if(gear==="bandage"){
    strut(g,"#f0e2b9",8,0,-15,6,0,7,16);
  }else if(gear==="helmet"||gear==="cap"){
    const hard=gear==="helmet";
    strut(g,INK,12,17,-12,hard?21:25,-6,hard?21:25,6,17,12);
    strut(g,hard?"#dbbe72":seam,8,17,-12,hard?21:25,-6,hard?21:25,6,17,12);
    disc(g,-2,0,hard?22:19,seam);disc(g,-4,-1,hard?19:16,hard?"#c69446":coat);
    strut(g,"#2c221b61",4,-16,7,-6,13,6,11);
    strut(g,"#ffe7be6e",4,-13,-10,-4,-13,3,-12);
    strut(g,hard?"#ffeda1":"#dbc6a0",hard?8:4,-19,0,-3,-2,12,-2);
    if(hard)panel(g,"#fef5c5",11,-8,9,16,3);
  }
  g.restore();
}

// Articulations en centimètres, origine entre les hanches. Le pas oppose
// avant-bras et jambe. Un blessé debout protège son bras, à terre il s’allonge.
export function drawWorker(g,id,p,reduced=false,wave=0,injured=false){
  const [coat,seam,skin,hair,gear]=workwear[id];
  const down=p.state==="down",walking=!down&&!reduced&&p.moving;
  const phase=walking?p.stride*TURN/40:0,step=Math.sin(phase);
  const breath=down&&!reduced?p.breath??0:0;
  g.save();g.rotate(p.heading);g.scale(.01,.01);
  g.lineCap="round";g.lineJoin="round";
  g.beginPath();g.ellipse(6,7,down?85:55,42,0,0,TURN);g.fillStyle="#030c11a3";g.fill();
  for(const side of [-1,1]){
    const boot=down?(side>0?-76:-59):6+side*(4+step*37);
    const knee=down?-39:boot*.56+6;
    const spread=side*(down&&side<0?33:14);
    strut(g,INK,23,-7,side*11,knee,spread,boot,side*16);
    strut(g,"#5a5346",16,-7,side*11,knee,spread,boot,side*16);
    strut(g,"#928870",5,-7,side*12,knee,spread);
    strut(g,INK,18,boot,side*18,boot+(down?-8:14),side*20);
    strut(g,"#676051",7,boot+1,side*18-3,boot+(down?-6:10),side*20-3);
  }
  g.translate(down?11+breath*1.6:0,0);g.rotate(down?.12+breath*.033:-.085*step);
  for(const side of [-1,1]){
    const signal=!down&&!injured&&side===1&&wave>0;
    const guard=injured&&side<0;
    const shoulder=side*(26+breath*1.5);
    const ex=down?-3:signal?18:guard?18:-6-side*step*17;
    const ey=side*(down?43:signal?44:38);
    const hx=down?(side>0?24:-26):signal?38+wave*13:guard?28:22-side*step*30;
    const hy=side*(down?36-breath*5:signal?39+wave*18:guard?13:40-3*step);
    strut(g,INK,22,5,shoulder,ex,ey,hx,hy);
    strut(g,seam,16,5,shoulder,ex,ey,hx,hy);
    strut(g,coat,12,6,shoulder,ex,ey-2,hx,hy-2);
    strut(g,"#e9d99b",6,4,shoulder,.5*(ex+5),.5*(shoulder+ey));
    disc(g,ex,ey,7,seam);
    strut(g,"#ffdfb06e",3,ex-2,ey-4,ex*.5+hx*.5,ey*.5+hy*.5-5);
    disc(g,hx,hy,9,INK);disc(g,hx+1,hy-1,7,skin);
    strut(g,"#fff8dd66",3,hx-1,hy-5,hx+4,hy-3);
  }
  panel(g,seam,-29,-32,45,64,12);
  panel(g,coat,-23,-32,39,63,10);
  strut(g,"#fff0c645",4,-17,-24,-8,-28,8,-25);
  strut(g,"#30241d7a",3,-23,18,-16,25,7,27);
  strut(g,"#ede0ae",6,-15,-26,-13,0,-15,26);
  for(const y of [-16,14])strut(g,seam,6,-23,y,5,y*1.35);
  panel(g,"#514c40",-31,8,17,20,4);
  rect(g,"#bca77e",-27,13,9,5);
  if(injured)strut(g,"#ecdec1",7,-25,19,8,-23);
  head(g,down?35:20,skin,hair,gear,coat,seam);
  g.restore();
}

function survivor(ctx,c,scale,reduced,pulse,passenger=false){
  const down=c.state==="down";
  drawWorker(ctx,c.id,c,reduced,!reduced&&c.state==="located"?pulse:0,c.hp<=c.maxHp/2&&!down);
  if(passenger)return;
  ctx.translate(0,-.82);ctx.scale(1/scale,1/scale);ctx.translate(0,-6);
  rescuePin(ctx,c);
  if(!down&&c.hp<c.maxHp){
    ctx.fillStyle=INK;ctx.fillRect(-9,-11,18,4);
    ctx.fillStyle=c.hp<=c.maxHp/2?HELP:PERSON;ctx.fillRect(-8,-10,16*c.hp/c.maxHp,2);
  }
}

export function drawPassenger(ctx,c,heading,stride){
  survivor(ctx,{...c,heading,stride,moving:true},1,false,0,true);
}

export function drawCivilians(ctx,world,s,zone,camera,reduced,transition){
  const {x,y,w,h,scale}=camera,viewer=actor(s),pulse=reduced?.5:.5+.5*Math.sin(s.time*3);
  const near=(p,r)=>p.zone===s.zone&&p.x>x-r&&p.x<x+w+r&&p.y>y-r&&p.y<y+h+r;
  for(const p of civilianPoints(world,s)){
    const isShelter=p.route==="shelter";
    if(!near(p,isShelter?6:2+15/scale)||!clearSight(zone,viewer,p))continue;
    ctx.save();ctx.translate(p.x,p.y);
    if(isShelter)shelter(ctx,p,scale,{escorted:s.civilians.some(c=>c.state==="escorted"),
      evacuated:s.civilians.filter(c=>c.state==="evacuated").length,total:s.civilians.length});
    else if(p.state==="missing")beacon(ctx,p,scale,pulse);
    else {
      const civilian=s.civilians.find(c=>"civilian-"+c.id===p.route);
      if(!transition?.riders.has(civilian))survivor(ctx,civilian,scale,reduced,pulse);
    }
    ctx.restore();
  }
}
