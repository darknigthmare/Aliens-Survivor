// Prototype original en plongée. Repère local en centimètres, avant vers +x.
// Les deux images optionnelles (opérateur et caisse) sont déjà chargées par Hadley.
import {isBlocker} from "./world-freight-passage.mjs";
const TURN=Math.PI*2;
const INK="#101617", STEEL="#98a39e", JAUNE="#e6ab30", EDGE="#ffe085";
const ready=image=>image?.complete && image.naturalWidth>0;

function box(ctx,colour,x,y,w,h){
  ctx.fillStyle=colour;ctx.fillRect(x,y,w,h);
}
function link(ctx,colour,width,x1,y1,x2,y2){
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);
  ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
}
function bolt(ctx,x,y,r){
  for(const [ratio,colour] of [[1,INK],[.78,STEEL],[.48,"#434d4b"],[.25,"#252d2b"]]){
    ctx.beginPath();ctx.arc(x,y,r*ratio,0,TURN);ctx.fillStyle=colour;ctx.fill();
  }
  ctx.beginPath();ctx.arc(x,y,r*.68,Math.PI,4.95);ctx.lineWidth=2;ctx.strokeStyle="#faf2ce";ctx.stroke();
  link(ctx,"#c4c6b6",2,x-3,y-2,x+3,y+2);
}
function ribs(ctx,x,y,count){
  for(let i=0;i<count;i++)link(ctx,INK,5,x+i*11,y,x+6+i*11,y+10);
}
function bevel(ctx,y,depth,steel=false){
  const ramp=ctx.createLinearGradient(0,y,0,y+depth);
  ramp.addColorStop(0,steel?"#485559":"#90601d");
  ramp.addColorStop(.24,steel?"#e1ebdd":"#ffdf78");
  ramp.addColorStop(.5,steel?"#95a19d":"#dfa22f");
  ramp.addColorStop(.76,steel?"#566460":"#c48117");
  ramp.addColorStop(1,steel?"#222c2c":"#71411b");
  return ramp;
}

// Éclats fixes dans le repère local de la tôle. Pas de bruit animé ni de RNG.
function scuffs(ctx,x,y,w,h){
  for(let i=0;i<9;i++){
    const u=x+i*19%(w-4),v=y+i*7%(h-2);
    box(ctx,i%3?"#452f1a8c":"#fff7c0af",u,v,1+i%4,1+i%2);
  }
}

// Le même boîtier de 1,4 × 1,2 m reste identifiable sur la palette et entre les mâchoires.
export function drawFreightCase(ctx,image,delivered=false){
  box(ctx,"#06101294",-65,-48,143,118);
  box(ctx,INK,-70,-60,140,120);
  box(ctx,"#4c5753",-66,-54,132,108);
  if(ready(image))ctx.drawImage(image,-68,-49,136,86);
  for(const side of [-1,1]){
    const y=side*49-7;
    box(ctx,delivered?"#89ebca":JAUNE,-65,y,130,14);
    ribs(ctx,-58,y+2,11);
  }
  box(ctx,"#101a1acd",-22,-25,44,44);
  const c=delivered?"#9dffd8":"#ffe6a4";
  box(ctx,c,-15,-9,30,11);box(ctx,c,-5,-19,10,31);
}

// Touret de câble ORI. Deux flasques en acier, des spires cuivrées et six
// rayons peints sur un disque de 1,4 m. Même dessin au sol et dans les pinces.
export function drawReel(ctx,id,scale=22){
  const disc=(r,fill)=>{
    ctx.beginPath();ctx.arc(0,0,r,0,TURN);ctx.fillStyle=fill;ctx.fill();
  };
  ctx.save();
  ctx.translate(4,8);disc(70,"#060a10a6");ctx.translate(-4,-8);
  disc(70,INK);disc(65,bevel(ctx,-65,130,true));disc(59,"#1a2426");
  for(let i=0;i<5;i++){
    const r=54-i*6;
    ctx.beginPath();ctx.arc(0,0,r,.12,TURN-.08);
    ctx.strokeStyle=i%2?"#b86536":"#f39c52";ctx.lineWidth=4;ctx.stroke();
  }
  for(let i=0;i<6;i++){
    ctx.rotate(TURN/6);
    box(ctx,INK,18,-10,42,20);
    box(ctx,"#c64c26",23,-7,42,14);
    box(ctx,"#ffab69",23,-7,42,5);
    box(ctx,INK,54,-3,6,6);
  }
  const radius=Math.max(24,Math.min(37,460/scale));
  disc(radius+4,"#f79457");disc(radius,INK);
  ctx.font="bold "+Math.round(radius*2)+"px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle="#fff0bd";ctx.fillText(id,0,2);
  ctx.restore();
}

function foot(ctx,phase){
  const toe=20+phase*24;
  // Les patins dépassent devant la cage. Les cacher sous le pilote faisait
  // disparaître les jambes et donnait au chargeur une silhouette sur roues.
  ctx.save();ctx.translate(30,18);
  box(ctx,"#030e1299",toe-29,13,75,31);
  box(ctx,INK,toe-32,9,74,31);
  box(ctx,"#45483f",toe-28,12,68,25);
  box(ctx,"#a46b1d",toe-25,13,64,23);
  box(ctx,bevel(ctx,12,25),toe+16,12,22,25);
  box(ctx,EDGE,toe+33,13,4,23);
  for(const x of [18,25])box(ctx,"#795321",toe+x,13,3,23);
  for(let x=-22;x<12;x+=8){
    box(ctx,"#292e28",toe+x,12,3,5);
    box(ctx,"#292e28",toe+x,33,3,5);
  }
  box(ctx,"#484636",toe+9,14,5,21);
  link(ctx,INK,19,-48,26,toe,25);
  link(ctx,STEEL,10,-48,26,toe,25);
  link(ctx,"#dbe1cf",3,-42,23,toe,22);
  const shin=(toe-45)*.5;
  box(ctx,INK,shin-12,16,24,19);
  box(ctx,bevel(ctx,17,15),shin-10,17,20,15);
  box(ctx,"#5a3d18",shin-7,18,3,14);
  box(ctx,"#5a3d18",shin+4,18,3,14);
  bolt(ctx,toe,25,11);
  ctx.restore();
}

function arm(ctx,phase,grip,side){
  const elbow=-10-phase*8, wrist=50+grip*8, jaw=80-grip*5;
  // Flexible et double vérin, visibles dans le vide sous le bras.
  for(const [color,width] of [[INK,8],[side===1?"#c46839":"#798780",3]]){
    ctx.beginPath();ctx.moveTo(-89,44);ctx.bezierCurveTo(-98,113,-32,41,wrist,64);
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  link(ctx,INK,14,elbow,70,wrist,47);
  link(ctx,bevel(ctx,44,12,true),9,elbow,70,wrist,47);
  link(ctx,"#f7f3e7",3,elbow,67,wrist,44);
  link(ctx,INK,16,-61,50,-23,34);
  link(ctx,"#d6d5bd",10,-61,50,-23,34);
  link(ctx,INK,34,-66,57,elbow,76);
  link(ctx,"#ad6d1b",25,-66,57,elbow,76);
  link(ctx,bevel(ctx,51,25),19,-66,53,elbow,72);
  scuffs(ctx,-54,56,17,7);
  link(ctx,EDGE,4,-66,49,elbow,68);
  link(ctx,INK,29,elbow,76,wrist,66);
  link(ctx,"#986119",22,elbow,76,wrist,66);
  link(ctx,bevel(ctx,60,18),18,elbow,74,wrist,64);
  scuffs(ctx,6,68,31,7);
  link(ctx,EDGE,4,elbow,68,wrist,58);
  link(ctx,"#70451d",4,-50,60,-39,64);
  link(ctx,"#8a671f",3,6,71,13,70);link(ctx,EDGE,2,14,74,23,72);
  for(let i=0;i<3;i++)link(ctx,"#664924",3,23+i*5,65-i*.8,24+i*5,73-i*.8);
  bolt(ctx,-66,57,15);bolt(ctx,elbow,76,15);
  // Le flexible suit la course réelle du vérin sans dépasser le capotage.
  ctx.beginPath();ctx.moveTo(-84,58);ctx.bezierCurveTo(-60,99,elbow-30,68,elbow,83);
  ctx.lineWidth=5;ctx.strokeStyle=INK;ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle="#979f88";ctx.stroke();
  // Le tablier se télescope jusqu’au bord de la caisse. Les doigts restent à
  // l’intérieur de la largeur de l’engin, y compris quand il est à vide.
  const end=113+grip*81;
  link(ctx,INK,24,wrist,66,end,jaw);
  link(ctx,bevel(ctx,jaw-12,16,true),16,wrist,66,end,jaw);
  link(ctx,"#e1ebdd",2,wrist,62,end,jaw-4);
  box(ctx,INK,65,jaw-13,42,26);
  box(ctx,bevel(ctx,jaw-10,19),66,jaw-10,38,19);ribs(ctx,71,jaw-5,3);
  scuffs(ctx,66,jaw-8,38,14);
  if(grip>.5){
    box(ctx,INK,111,jaw-13,8,21);box(ctx,STEEL,112,jaw-11,4,17);
    box(ctx,"#2e3734",end-26,jaw-11,12,21);box(ctx,"#7f9091",end-23,jaw-8,6,15);
    link(ctx,INK,5,121,jaw-6,end-25,jaw-6);
    link(ctx,"#e8dbc4",2,121,jaw-7,end-25,jaw-7);
  }
  box(ctx,INK,end-10,jaw-30,17,40);
  box(ctx,bevel(ctx,jaw-27,33),end-7,jaw-27,11,33);box(ctx,EDGE,end-6,jaw-26,3,31);
  scuffs(ctx,end-6,jaw-24,9,23);
  box(ctx,INK,end-13,jaw-29,5,15);
  for(const x of [end-13,end-7])box(ctx,"#778175",x,jaw-30,3,6);
  bolt(ctx,wrist,66,14);
}

function cockpit(ctx,pilot,occupied,handling){
  box(ctx,INK,-112,-47,126,94);
  box(ctx,"#596059",-104,-39,107,78);
  box(ctx,"#171f20",-79,-35,96,70);
  // Contrepoids arrière avec ailettes, peinture écaillée et feu de travail.
  box(ctx,"#975b18",-114,-40,32,80);
  box(ctx,bevel(ctx,-37,74),-111,-37,24,74);scuffs(ctx,-111,-35,24,70);
  for(let y=-30;y<=30;y+=10)box(ctx,"#533f26",-108,y,18,5);
  box(ctx,EDGE,-111,-36,3,72);
  box(ctx,INK,-119,-12,24,24);
  box(ctx,handling?"#fff0aa":occupied?"#ff8b38":"#995330",-115,-8,16,16);
  if(occupied){
    const glow=ctx.createRadialGradient(-107,0,2,-107,0,35);
    glow.addColorStop(0,"#ffb44ad4");glow.addColorStop(1,"#ff892400");
    box(ctx,glow,-142,-35,70,70);
    if(ready(pilot))ctx.drawImage(pilot,-172,-128,256,256);
    else {
      box(ctx,"#928365",-38,-28,34,56);
      bolt(ctx,-12,0,17);
    }
    // Deux sangles rejoignent une boucle en taille. Elles restent derrière
    // le casque et ne remplacent pas le torse du personnage à bord.
    for(const side of [-1,1]){
      link(ctx,INK,8,-57,side*27,-23,side*5);
      link(ctx,"#8d7950",5,-57,side*27,-23,side*5);
      link(ctx,"#c9b57d",1.5,-57,side*25,-23,side*3);
    }
    box(ctx,INK,-29,-7,14,14);box(ctx,STEEL,-27,-5,10,10);
    box(ctx,"#232d29",-24,-3,4,6);
  }else{
    for(let i=-1;i<=1;i++){
      box(ctx,"#394644",-62,i*16-4,38,9);
      box(ctx,"#687269",-61,i*16-4,35,2);
    }
    link(ctx,"#937a48",4,-67,-28,-22,27);link(ctx,"#937a48",4,-67,28,-22,-27);
    box(ctx,STEEL,-51,-7,14,14);
  }
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    // Arceau avec retour oblique. Laisser le casque et les bras dégagés au centre.
    for(const [colour,width] of [[INK,16],[JAUNE,10],[EDGE,3]]){
      ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.beginPath();
      ctx.moveTo(-89,34);ctx.lineTo(-64,49);ctx.lineTo(7,46);ctx.lineTo(28,21);ctx.stroke();
    }
    box(ctx,"#734f20",-53,45,9,6);box(ctx,"#7f6339",-15,42,6,4);
    box(ctx,"#4f3d23",-27,47,10,3);box(ctx,"#fff3b7",-63,44,12,2);
    scuffs(ctx,-68,43,61,8);
    // Poignées des deux commandes au bord du torse non armé.
    link(ctx,INK,10,19,23,10,13);
    link(ctx,"#74878a",5,19,23,10,13);
    link(ctx,handling?"#fff0aa":"#bf6d33",5,7,17,13,10);
    box(ctx,INK,15,16,17,17);box(ctx,occupied?"#e0fffd":STEEL,19,19,10,10);
    ctx.restore();
  }
  link(ctx,INK,12,27,-19,27,19);link(ctx,STEEL,6,27,-19,27,19);
  box(ctx,INK,15,-9,12,19);
  box(ctx,occupied?"#8bdbc5":"#334d4a",17,-7,7,8);
  box(ctx,handling?"#fcad44":"#7d6a41",17,4,7,3);
}

export function drawLoader(ctx,v,offset,{occupied=false,held=false,clamp=false,pilot,freightCase,reduced=false}={}){
  // La foulée simulée évolue également pendant le pivot sur place.
  const gait=reduced?0:Math.sin(v.stride??0);
  const action=reduced?0:Math.min(1,Math.max(0,(v.flash??0)/.18));
  const grip=held||clamp?1-action*.25:action*.55;
  ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.heading);ctx.scale(.01,.01);
  ctx.lineJoin="round";ctx.lineCap="butt";
  ctx.beginPath();ctx.ellipse(-10,9,112,84,0,0,TURN);ctx.fillStyle="#040e13a8";ctx.fill();
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);foot(ctx,side*gait);ctx.restore();
  }
  if(held){
    ctx.save();ctx.translate(offset*100,0);
    if(isBlocker(held)){
      // L'enrouleur se redresse à la fermeture des mâchoires.
      ctx.rotate(-v.heading+action*.28);
      ctx.scale(1-action*.1,1-action*.1);
      drawReel(ctx,held.id);
    }else{
      ctx.rotate(Math.PI/2);
      drawFreightCase(ctx,freightCase);
    }
    ctx.restore();
  }
  ctx.translate(0,gait*2);
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);arm(ctx,side*gait,grip,side);ctx.restore();
  }
  cockpit(ctx,pilot,occupied,action>0);
  ctx.restore();
}
