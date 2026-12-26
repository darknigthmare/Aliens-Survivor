// Les deux couches originales conservent leurs pivots. Le bassin suit la
// direction mesurée entre deux positions, le torse garde la visée simulée.
import {marineLayers,marineLegImage,marineTorsoImage} from "./marine.mjs";
import {disk,panel,rect,strut} from "./world-hardware-art.mjs";
import {crewMotion} from "./world-crew-motion.mjs";
import {magazine} from "./world-ammo.mjs";
const poses=new WeakMap(),TURN=Math.PI*2;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const lerpAngle=(a,b,t)=>a+wrap(b-a)*Math.min(1,t);
export function crewPose(m,s,reduced){
  const down=m.hp===0,age=s.time-m.shotAt;
  const walk=m.moving&&!down&&!reduced;
  const moving=walk&&m.role;
  const previous=poses.get(m);
  const dt=previous?s.time-previous.time:Infinity;
  const continuous=!reduced&&dt>=0&&dt<.2&&previous.zone===s.zone&&
    (previous.x-m.x)**2+(previous.y-m.y)**2<4;
  let travel=m.travelHeading??m.heading;
  if(moving&&continuous){
    const dx=m.x-previous.x,dy=m.y-previous.y;
    travel=dx*dx+dy*dy>.000001?Math.atan2(dy,dx):previous.travel;
  }
  // Ne pas tourner le torse avec les jambes pendant la salve d’un allié.
  const sight=!!m.role&&age>=0&&age<.18&&!down&&!reduced;
  const heading=sight?Math.atan2(m.aimY-m.y,m.aimX-m.x):m.heading;
  const pose=previous??{};
  // Le transfert d'appui est dans le repère du corps. Un virage charge le
  // pied extérieur, une marche à reculons garde le poids vers les talons.
  const change=continuous&&dt>0?wrap(heading-previous.heading)/dt:0;
  const lean=walk?Math.max(-1,Math.min(1,change*.13)):0;
  const balance=continuous?1-Math.exp(-dt*13):1;
  pose.bank=continuous?previous.bank+(lean-previous.bank)*balance:0;
  pose.drive=continuous?previous.drive+(Number(!!walk)-previous.drive)*balance:Number(!!walk);
  pose.heading=continuous&&m.role&&!sight?lerpAngle(previous.heading,heading,dt*17):heading;
  pose.travel=continuous&&walk?lerpAngle(previous.travel,travel,dt*21):travel;
  pose.forward=pose.drive*Math.cos(pose.travel-pose.heading);
  pose.lateral=pose.drive*Math.sin(pose.travel-pose.heading);
  pose.down=continuous?previous.down+(Number(down)-previous.down)*Math.min(1,dt*10):Number(down);
  pose.zone=s.zone;pose.time=s.time;pose.x=m.x;pose.y=m.y;pose.walk=walk;
  poses.set(m,pose);
  return pose;
}

// Équipement ORI dans le repère 512 × 512 du torse, origine au pivot du
// sprite. Les points d’attache suivent aussi le recul, la chute et la rampe.
export const roleColours={marine:"#94d7ff",medic:"#92f2c5",scout:"#d8bcff",
  engineer:"#ffc465",synthetic:"#e7f5ff",pilot:"#5de0ec"};
const ink="#10191a",pixel=2.912/512;
function kit(g,role){
  const light=roleColours[role];
  g.lineJoin="round";g.lineCap="round";
  // Les deux sangles et la toile restent sous le contenu du paquetage.
  panel(g,"#312e23",-54,-48,59,86,12);
  for(const y of [-42,28]){
    strut(g,ink,14,-33,y,5,y,16,y*1.25);
    strut(g,"#877258",8,-33,y,5,y,16,y*1.25);
    rect(g,"#beb595",-9,y-5,6,9);
  }
  if(role==="marine"){
    // Porte-chargeurs et double chevron de l'épaule gauche.
    for(const y of [-48,-11]){
      panel(g,"#515846",-67,y,49,35,7);
      rect(g,"#222f25",-49,y+2,11,30);
      rect(g,"#a7a78a",-51,y+12,15,8);
    }
    for(const x of [22,34])strut(g,light,6,x,-75,x+7,-64,x,-53);
  }else if(role==="medic"){
    panel(g,"#325c50",-89,-58,78,99,13);
    panel(g,"#203b33",-79,-47,59,76,8);
    for(const y of [-46,21])rect(g,"#d1c9a1",-71,y,42,6);
    rect(g,light,-57,-34,16,50);rect(g,light,-74,-17,50,16);
    panel(g,"#a8b8ac",-78,42,63,21,6);
    for(const x of [-65,-38])rect(g,"#3c4d45",x,42,8,21);
    strut(g,light,8,32,-71,47,-61);
  }else if(role==="scout"){
    // Antenne déportée à gauche, bobine et récepteur sur le harnais.
    strut(g,ink,10,-44,-43,-62,-77,-124,-96);
    strut(g,"#9ea6ac",4,-44,-43,-62,-77,-124,-96);
    strut(g,light,7,-115,-93,-124,-96);
    panel(g,"#43464c",-74,-62,61,83,9);
    for(let i=0;i<3;i++)rect(g,"#1e2c32",-63,-49+i*9,38,5);
    disk(g,ink,-46,7,30);disk(g,"#7e7489",-46,7,23);
    disk(g,light,-46,7,17);disk(g,"#313040",-46,7,8);
    rect(g,light,20,-68,22,10);
  }else if(role==="engineer"){
    panel(g,"#514639",-89,-66,78,120,11);
    for(const y of [-46,-9,28]){
      panel(g,y===-9?"#c67831":"#9d692e",-84,y-15,68,31,9);
      rect(g,light,-76,y-11,49,7);
    }
    for(const x of [-72,-35]){
      rect(g,"#272a25",x,-61,11,105);rect(g,"#beb796",x-2,-14,15,14);
    }
    strut(g,ink,14,-20,42,-42,70,-87,70);
    strut(g,light,6,-20,42,-42,70,-87,70);
    for(const x of [26,44])strut(g,light,8,x+13,-73,x,-57);
  }else if(role==="synthetic"){
    // Deux plaques de protection, trousse rigide et fermoir en losange.
    panel(g,"#617375",-63,-53,51,87,9);
    for(const y of [-73,19]){
      panel(g,"#a2b6b5",12,y,52,34,10);
      rect(g,light,24,y+6,30,9);
    }
    strut(g,light,9,-38,-33,-21,-10,-38,13,-55,-10,-38,-33);
  }else if(role==="pilot"){
    panel(g,"#1b4754",-60,-53,48,90,10);
    for(let i=0;i<5;i++)strut(g,"#10272c",5,-51,i*10-33,-25,i*10-33);
    strut(g,"#96b0ad",4,-50,20,-38,26,-26,20);
    for(const y of [-67,34]){
      strut(g,ink,22,-46,y+8,18,y+4,42,y);
      strut(g,"#327787",14,-46,y+8,18,y+4,42,y);
      strut(g,light,7,-30,y+7,2,y+5);
    }
    // Casque radio, oreillettes et tuyau annelé sur l'épaule droite.
    strut(g,ink,13,44,-41,30,-15,44,12,65,21);
    strut(g,"#809599",6,44,-41,30,-15,44,12,65,21);
    strut(g,ink,12,65,21,73,53,60,66,7,66,-28,36);
    strut(g,"#c18a48",6,65,21,73,53,60,66,7,66,-28,36);
    for(const y of [-48,15]){
      panel(g,"#185069",48,y-9,34,22,7);
      rect(g,light,56,y-5,17,9);
    }
  }
  // Usure des arêtes. Les rayures restent fixes à la marche.
  for(const y of [-37,10]){
    strut(g,"#f7e3a560",2,-49,y,-47,y+7);
    strut(g,"#100e0c85",2,-29,y+2,-30,y+14);
  }
}

// L’avant-bras droit et le chargeur sont solidaires de la main pendant la
// prise. Le coude suit deux segments de longueur fixe dans le repère du PNG.
function serviceArm(g,rifle,move,light){
  const u=move.reload;
  const bow=Math.sin(Math.PI*u)**2;
  const seat=rifle?151:145;
  const x=seat+(move.reach-seat)*bow,y=14+66*bow+18*Math.sin(Math.PI*2*u)**2;
  const dx=x-51,dy=y-39;
  const bend=Math.sqrt(Math.max(0,55*55/(dx*dx+dy*dy)-.25));
  const elbowX=51+dx/2-dy*bend,elbowY=39+dy/2+dx*bend;
  g.lineCap=g.lineJoin="round";
  for(const [width,colour] of [[37,ink],[32,"#564a3b"],[25,"#786650"]])
    strut(g,colour,width,51,39,elbowX,elbowY,x,y);
  g.save();g.translate(51,39);g.rotate(Math.atan2(elbowY-39,elbowX-51));
  for(let i=0;i<4;i++){
    const start=5+i*10;
    strut(g,i%2?"#634838":"#394235",8,start,-10+i,start+5,2,start+3,10);
    strut(g,"#a5916c",3,start-3,-8,start+1,-2,start,5);
  }
  strut(g,"#2b2d25",5,26,13,35,3,33,-11);
  strut(g,"#9f8760",3,6,9,12,12,25,11);
  g.restore();
  disk(g,"#413a30",elbowX,elbowY,15);
  disk(g,"#615a43",elbowX,elbowY-3,11);
  g.save();g.translate(elbowX,elbowY);g.rotate(Math.atan2(y-elbowY,x-elbowX));
  for(let i=0;i<5;i++){
    const left=i*8-9;
    strut(g,i%2?"#383932":"#4d412e",7,left,-12,left+4,0,left,11);
    strut(g,"#b49772",3,left+3,-9,left+6,-2);
  }
  rect(g,"#201e1b",29,-14,8,28);rect(g,"#827460",30,-10,5,11);
  g.restore();
  // Puits d’alimentation visible entre extraction et insertion.
  panel(g,"#2b2c2a",seat-12,rifle?-1:-13,24,19,4);
  rect(g,"#0a1113",seat-9,rifle?8:-3,18,6);
  g.save();g.translate(x,y);g.rotate(-.64*bow);
  const w=rifle?24:16,h=rifle?37:30;
  if(u>.39&&u<.57)rect(g,"#d9bf78",-w*.39,-15,w*.78,8);
  panel(g,"#3d4649",-w/2,-8,w,h,4);
  for(let n=0;n<3;n++)rect(g,"#131e21",-w*.35,1+n*6,w*.70,3);
  rect(g,u<.45?"#a8977b":light,-w*.49,h-15,w*.98,5);
  panel(g,"#27221d",-20,-5,24,22,6);
  for(let i=0;i<3;i++)strut(g,"#605143",4,-11,i*5,-3,i*5-2);
  g.restore();
}

// Bouche mesurée sur les deux calques de feu. Le trait et la flamme
// partagent le même point, même lorsque le personnage se déplace de côté.
const rifleTip=[223,-15],pistolTip=[186,-21];
function muzzle(g,rifle){
  const [x,y]=rifle?rifleTip:pistolTip,size=rifle?42:31;
  disk(g,"#ffc46542",x+7,y,size*.76);
  g.fillStyle="#ffa842";g.beginPath();g.moveTo(x-3,y);
  for(const [u,v] of [[.5,-.35],[.36,-.09],[1,0],[.44,.09],[.57,.34]])
    g.lineTo(x+u*size,y+v*size);
  g.fill();
  strut(g,"#fff9c6",7,x,y,x+size*.6,y);
}

const ready=im=>im?.complete&&im.naturalWidth;
function uniform(ctx,marine,layers,role,pose,pitch,sway,move){
  const step=marineLegImage(marine,layers.legs),base=marineTorsoImage(marine,layers.torso);
  // Pendant le chargement, conserver une couche prête puis passer au bon
  // pas ou à la bonne arme dès le décodage. Aucun pion à la place du corps.
  const legs=ready(step)?step:marine.legs.idle;
  const torso=ready(base)?base:marine.torso.unarmed;
  if(pose.down>0){
    // Quand le torse bascule, déployer le treillis entre les deux pivots.
    ctx.save();ctx.rotate(layers.torsoAngle);ctx.scale(pose.down,pose.down);
    panel(ctx,"#565340",-.46,-.22,.71,.44,.09);
    for(const x of [-.29,-.21,-.13])strut(ctx,"#28281e",.046,x,-.16,x+.047,.02,x+.012,.17);
    strut(ctx,"#92815a",.032,-.09,-.13,-.04,.04);
    ctx.restore();
  }
  ctx.save();ctx.rotate(layers.legAngle);
  ctx.translate(-.37*pose.down,0);ctx.rotate(-.27*pose.down);
  ctx.translate(-.026*pose.forward,-.047*pose.lateral);
  if(ready(legs))ctx.drawImage(legs,-1.456,-1.456,2.912,2.912);
  else for(const side of [-1,1]){
    ctx.lineCap="round";ctx.lineJoin="round";
    strut(ctx,ink,.2,-.08,0,-.11,side*.37,.13,side*.42);
    strut(ctx,"#5e604b",.15,-.08,0,-.11,side*.37);
    strut(ctx,"#685d46",.054,-.02,side*.38,.12,side*.41);
  }
  ctx.restore();
  ctx.save();ctx.rotate(layers.torsoAngle);
  const tx=.22*pose.down+pitch+.069*pose.forward,ty=sway+.094*pose.lateral+.071*pose.bank;
  const rifle=layers.torso.startsWith("m41a");
  if(move?.scale){
    const [x,y]=rifle?rifleTip:pistolTip;
    if(move.range>tx+x*pixel){
      ctx.strokeStyle="#b6e4ffb0";ctx.lineWidth=1.1/move.scale;
      ctx.beginPath();ctx.moveTo(tx+x*pixel,ty+y*pixel);ctx.lineTo(move.range,0);ctx.stroke();
    }
  }
  ctx.translate(tx,ty);
  ctx.rotate(.32*pose.down);
  if(ready(torso)){
    if(move?.reload&&torso===base){
      ctx.save();ctx.scale(pixel,pixel);
      // Détourer uniquement l’avant-bras et le chargeur de l’image au repos.
      ctx.save();ctx.beginPath();
      ctx.moveTo(-256,-256);ctx.lineTo(256,-256);ctx.lineTo(256,rifle?6:-9);
      ctx.lineTo(137,rifle?4:-6);ctx.lineTo(87,18);ctx.lineTo(59,33);
      ctx.lineTo(53,61);ctx.lineTo(53,256);ctx.lineTo(-256,256);ctx.clip();
      ctx.drawImage(torso,-256,-256,512,512);ctx.restore();
      serviceArm(ctx,rifle,move,roleColours[role]);ctx.restore();
    }else{
      ctx.drawImage(torso,-1.456,-1.456,2.912,2.912);
      if(move?.aim&&torso===base&&layers.torso.endsWith("_fire")){
        ctx.save();ctx.scale(pixel,pixel);muzzle(ctx,rifle);ctx.restore();
      }
    }
  }
  else{
    ctx.lineCap="round";ctx.lineJoin="round";
    panel(ctx,"#666144",-.19,-.4,.51,.73,.11);
    for(const side of [-1,1]){
      strut(ctx,ink,.21,.2,side*.3,.41,side*.24,.59,side*.16);
      strut(ctx,"#796445",.13,.2,side*.3,.41,side*.24,.59,side*.16);
      panel(ctx,"#5e604b",.05,side*.29-.12,.27,.19,.055);
    }
    disk(ctx,ink,.36,-.07,.23);disk(ctx,"#776946",.36,-.07,.2);
    strut(ctx,"#524931",.081,.29,-.21,.26,-.1,.29,.024);
    strut(ctx,"#ad9c78",.032,.38,-.22,.48,-.14,.49,-.07);
  }
  if(role){ctx.scale(pixel,pixel);kit(ctx,role);}
  ctx.restore();
}

const upright={down:0,forward:0,lateral:0,bank:0};
export function drawRampMarine(ctx,marine,role,heading,stride){
  const layers=marineLayers({tick:1,weaponId:"unarmed",p:{marineHeading:heading,
    marineTravelHeading:heading,marineStride:stride,marineLastStep:1,marineLastShot:-1}});
  uniform(ctx,marine,layers,role,upright,0,0);
}

export function drawFieldMarine(ctx,m,s,marine,weaponId,cooldown,reduced,traceScale=0){
  const pose=crewPose(m,s,reduced),stride=m.stride%40;
  const armed=weaponId!=="unarmed"&&m.hp!==0;
  const move=m.role&&!reduced&&armed?crewMotion(m,s.time,pose.walk,magazine(s,m)):null;
  if(move?.reload&&m.role==="scout")weaponId="weapon_pistol";
  const shooting=(m.role?m.shotAt:s.shotAt);
  const fire=!reduced&&s.time-shooting>=0&&s.time-shooting<(m.role?.08:.065);
  const state={tick:s.tick,weaponId,p:{
    x:0,y:0,r:8,marineHeading:pose.heading,marineTravelHeading:pose.travel,marineStride:stride,
    marineLastStep:pose.walk?s.tick:-1,marineLastShot:fire?s.tick:-1,cooldown
  }};
  const layers=marineLayers(state);
  if(move){
    layers.legAngle+=move.rock;
    layers.torsoAngle=pose.heading+move.roll;
    if(fire&&traceScale){
      move.scale=traceScale;
      move.range=Math.hypot(m.aimX-m.x,m.aimY-m.y);
    }
  }
  ctx.save();
  if(!m.role&&s.hurt>.45)ctx.globalAlpha=reduced?.83:.79+.12*Math.cos((s.hurt-.45)*22);
  const phase=stride*TURN/40;
  const breath=reduced||pose.walk||pose.down>.05?0:.016*Math.sin(s.time*2.7+(m.role?.76:0));
  const pitch=move?move.pitch+breath:(fire?-.051:0)+(pose.walk?.033*Math.sin(phase*2):breath);
  uniform(ctx,marine,layers,m.role,pose,pitch,move?move.sway:pose.walk?.042*Math.sin(phase):0,move);
  ctx.restore();
  return layers.torsoAngle;
}
