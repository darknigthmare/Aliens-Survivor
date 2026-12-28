// Les deux couches originales conservent leurs pivots. Le bassin suit la
// direction mesurée entre deux positions, le torse garde la visée simulée.
import {marineLayers,marineLegImage,marineTorsoImage} from "./marine.mjs";
import {disk,panel,rect,strut} from "./world-hardware-art.mjs";
import {crewMotion} from "./world-crew-motion.mjs";
import {magazine} from "./world-ammo.mjs";
import {drawTeamReloadBody,drawTeamReloadFittings,TEAM_RELOAD_PROFILES} from "./world-team-reload.mjs";
import {teamTransitionFrame} from "./world-team-transitions.mjs";
import {stretcherCarrierPose} from "./world-stretcher-pose.mjs";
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
// Les couleurs de rôle servent aux insignes de l’interface. Sur le corps,
// la toile et les pièces de métal reprennent les tons du Marine peint.
function webbing(g,x1,y1,x2,y2,width=9){
  strut(g,"#1b211bd9",width+4,x1,y1,x2,y2);
  strut(g,"#70694e",width,x1,y1,x2,y2);
  strut(g,"#b1a17a96",1.6,x1-2,y1,x2-2,y2);
}
function pouch(g,x,y,w,h,fill="#585743"){
  // Rabat, soufflet latéral et couture. Le grain reste attaché à la toile.
  g.save();g.translate(x,y);
  g.beginPath();g.moveTo(5,0);g.lineTo(w-6,1);g.lineTo(w,8);
  g.lineTo(w-1,h-7);g.lineTo(w-6,h);g.lineTo(5,h-2);g.lineTo(0,h-8);
  g.lineTo(1,7);g.closePath();g.fillStyle=fill;g.fill();
  g.strokeStyle="#22271f";g.lineWidth=3.1;g.stroke();
  strut(g,"#b7ab7c83",2.1,5,4,w-8,5,w-4,9);
  strut(g,"#24291eaa",4,w-5,10,w-5,h-7,7,h-5);
  for(let i=0;i<7;i++){
    const px=5+(i*19%(w-10)),py=11+(i*13%(h-17));
    strut(g,i%2?"#a79c6d44":"#22281e48",1.7,px,py,px+2,py+4);
  }
  g.setLineDash([2.4,2.1]);
  strut(g,"#b0a0798c",1.2,5,9,6,h-9,w-9,h-7);g.setLineDash([]);
  g.beginPath();g.moveTo(4,6);g.lineTo(w-5,7);g.lineTo(w-8,h*.36);
  g.lineTo(w*.50,h*.42);g.lineTo(6,h*.32);g.closePath();
  g.fillStyle="#858064";g.fill();
  strut(g,"#b8aa7b83",1.8,5,7,w-7,8);
  strut(g,"#303527",2.4,6,h*.32,w*.5,h*.42,w-8,h*.36);
  const bx=w*.48;
  rect(g,"#292d25",bx-5,h*.27,10,14);
  rect(g,"#9d9677",bx-4,h*.28,8,7);rect(g,"#3a3b2e",bx-2,h*.28+2,4,3);
  g.restore();
}
function stencil(g,x,y){
  // Une marque de lot irrégulière, plutôt qu’un pictogramme lumineux.
  for(const [dx,w] of [[0,2],[5,4],[12,2],[16,5]])rect(g,"#c1b68b9c",x+dx,y,w,3);
}
function kit(g,role){
  const light=roleColours[role];
  g.lineJoin="round";g.lineCap="round";
  // Le harnais reste sous les poches et laisse l’armure de base visible.
  for(const y of [-38,29]){
    webbing(g,-54,y,14,y+3,8);
    rect(g,"#32372b",-12,y-3,11,9);rect(g,"#aaa17f",-10,y-2,7,5);
    rect(g,"#55503a",-8,y-1,4,3);
  }
  if(role==="marine"){
    for(const y of [-43,-6]){
      pouch(g,-65,y,42,31,"#555642");
      webbing(g,-45,y+10,-45,y+26,6);
    }
    // Ruban cousu sur l’épaulette, sans toucher au canon ni à la main.
    rect(g,"#30372d",20,-72,23,11);stencil(g,22,-68);
    rect(g,light,37,-68,2,2);
  }else if(role==="medic"){
    pouch(g,-82,-47,67,82,"#62614b");
    for(const y of [-36,17])webbing(g,-78,y,-20,y+1,7);
    // Croix mate et délavée sur un écusson de toile, taille réduite.
    rect(g,"#413f30",-64,-20,29,30);
    rect(g,"#c7c1a0",-52,-16,6,22);rect(g,"#c7c1a0",-60,-8,22,6);
    rect(g,"#55533e",-51,-12,2,3);rect(g,"#55533e",-42,-8,3,2);
    pouch(g,-76,39,55,18,"#716e58");stencil(g,-70,45);
    rect(g,light,-22,42,2,2);
  }else if(role==="scout"){
    // Radio militaire, antenne souple et écouteur câblé sur le casque.
    strut(g,"#20251e",7,-43,-39,-58,-73,-121,-95);
    strut(g,"#8d8a70",2.6,-43,-39,-58,-73,-121,-95);
    strut(g,"#424638",4,-121,-95,-125,-96);
    pouch(g,-70,-52,52,68,"#474d3e");
    for(let i=0;i<5;i++)strut(g,"#242b22",3,-57,-34+i*6,-30,-34+i*6);
    for(const x of [-55,-35]){
      disk(g,"#171e19",x,-46,5.6);disk(g,"#777766",x,-47,3);
    }
    rect(g,"#938b65",-57,5,25,7);stencil(g,-55,7);
    strut(g,"#242c24",5,-22,-9,4,-21,29,-17,39,-40);
    strut(g,"#8e907277",1.8,-22,-9,4,-21,29,-17,39,-40);
    rect(g,light,-26,-43,3,2);
  }else if(role==="engineer"){
    pouch(g,-83,-56,65,101,"#71634b");
    for(const [x,y,colour] of [[-71,-25,"#4d4b37"],[-45,-23,"#61503b"]]){
      webbing(g,x,y-18,x,y+34,8);
      rect(g,"#2a2b23",x-6,y-23,12,15);
      rect(g,"#8e8d77",x-3,y-20,6,10);
      pouch(g,x-10,y+5,23,31,colour);
    }
    pouch(g,-78,29,55,20,"#61573e");
    // Clé et poignée d’outil, métal terni retenu dans sa boucle.
    strut(g,"#1c241e",10,-26,39,-43,64,-82,64);
    strut(g,"#999681",5,-26,39,-43,64,-82,64);
    webbing(g,-60,57,-60,70,6);stencil(g,-69,-45);
    rect(g,light,-22,-48,2,3);
  }else if(role==="synthetic"){
    // Pas d’armure blanche ajoutée au costume. Une trousse de terrain
    // rigide et deux passants distinguent ce spécialiste original.
    pouch(g,-66,-44,50,73,"#555b4a");
    for(const y of [-70,23]){
      pouch(g,14,y,42,25,"#676852");
      webbing(g,27,y+4,27,y+22,6);
    }
    rect(g,"#282e24",-58,-28,34,11);stencil(g,-54,-24);
    rect(g,"#a39d7e",-58,12,28,5);rect(g,light,-26,-26,2,2);
  }else if(role==="pilot"){
    pouch(g,-65,-46,49,78,"#5e604b");
    for(const y of [-64,34])webbing(g,-44,y+6,44,y,10);
    stencil(g,-54,-34);
    // Oreillettes graphite sur l’arceau du casque et câble annelé.
    strut(g,"#242923",9,44,-44,26,-15,43,14,66,21);
    strut(g,"#7d7a60",3,44,-44,26,-15,43,14,66,21);
    strut(g,"#19221c",8,63,18,70,49,58,61,9,61,-27,34);
    strut(g,"#696448",3,63,18,70,49,58,61,9,61,-27,34);
    for(const y of [-47,16]){
      pouch(g,47,y-8,28,19,"#343e32");
      rect(g,"#777e61",52,y-5,13,5);
    }
    rect(g,light,57,-48,2,2);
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
function muzzle(g,rifle,point){
  const [x,y]=point??(rifle?rifleTip:pistolTip),size=rifle?42:31;
  disk(g,"#ffc46542",x+7,y,size*.76);
  g.fillStyle="#ffa842";g.beginPath();g.moveTo(x-3,y);
  for(const [u,v] of [[.5,-.35],[.36,-.09],[1,0],[.44,.09],[.57,.34]])
    g.lineTo(x+u*size,y+v*size);
  g.fill();
  strut(g,"#fff9c6",7,x,y,x+size*.6,y);
}

const ready=im=>im?.complete&&im.naturalWidth;
function uniform(ctx,marine,layers,role,pose,pitch,sway,move,reload){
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
  if(move?.scale&&(!reload?.state||reload.fire)){
    const [x,y]=reload?.muzzle?reload.muzzle.map(v=>v-256):rifle?rifleTip:pistolTip;
    if(move.range>tx+x*pixel){
      ctx.strokeStyle="#b6e4ffb0";ctx.lineWidth=1.1/move.scale;
      ctx.beginPath();ctx.moveTo(tx+x*pixel,ty+y*pixel);ctx.lineTo(move.aimPoint?.[0]??move.range,move.aimPoint?.[1]??0);ctx.stroke();
    }
  }
  ctx.translate(tx,ty);
  ctx.rotate(.32*pose.down);
  if(ready(torso)){
    if(reload?.active&&torso===base){
      ctx.save();ctx.scale(pixel,pixel);
      if(!drawTeamReloadBody(ctx,torso,reload))ctx.drawImage(torso,-256,-256,512,512);
      if(reload.fire){ctx.save();ctx.translate(reload.muzzle[0]-256,reload.muzzle[1]-256);ctx.rotate(reload.weaponTransform.angle);muzzle(ctx,rifle,[0,0]);ctx.restore()}
      ctx.restore();
    }else if(move?.reload&&torso===base){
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
  if(role){ctx.scale(pixel,pixel);kit(ctx,role);if(reload)drawTeamReloadFittings(ctx,reload,torso===base&&ready(torso));}
  ctx.restore();
}

const upright={down:0,forward:0,lateral:0,bank:0};
export function drawRampMarine(ctx,marine,role,heading,stride){
  const layers=marineLayers({tick:1,weaponId:"unarmed",p:{marineHeading:heading,
    marineTravelHeading:heading,marineStride:stride,marineLastStep:1,marineLastShot:-1}});
  uniform(ctx,marine,layers,role,upright,0,0);
}

export function drawFieldMarine(ctx,m,s,marine,weaponId,cooldown,reduced,traceScale=0,reload=null,withTransitions=false){
  const pose={...crewPose(m,s,reduced)},stride=m.stride%40,handling=stretcherCarrierPose(m,s,reduced);
  if(handling)pose.down=Math.max(pose.down,handling.crouch*.52);
  const transitioned=withTransitions&&!!TEAM_RELOAD_PROFILES[m.role]&&m.recruited&&m.hp>0&&!m.aboard;
  if(transitioned)weaponId=TEAM_RELOAD_PROFILES[m.role].weapon;
  const armed=weaponId!=="unarmed"&&m.hp!==0;
  let move=m.role&&!reduced&&armed?crewMotion(m,s.time,pose.walk,magazine(s,m)):null;
  if(transitioned&&!reduced){
    const still=crewMotion(m,s.time,false,{reload:0}),walk=crewMotion(m,s.time,true,{reload:0});move={...walk};
    for(const key of ["pitch","sway","roll","rock"])move[key]=still[key]+(walk[key]-still[key])*pose.drive;
  }
  if(move?.reload&&m.role==="scout")weaponId="weapon_pistol";
  const shooting=(m.role?m.shotAt:s.shotAt);
  const carrier=transitioned&&s.stretcher?.carriers.includes(m.id);
  const fire=!carrier&&!reduced&&s.time-shooting>=0&&s.time-shooting<(m.role?.08:.065);
  const state={tick:s.tick,weaponId,p:{
    x:0,y:0,r:8,marineHeading:pose.heading,marineTravelHeading:pose.travel,marineStride:stride,
    marineLastStep:pose.walk?s.tick:-1,marineLastShot:transitioned?-1:fire?s.tick:-1,cooldown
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
  let pitch=move?move.pitch+breath:(fire?-.051:0)+(pose.walk?.033*Math.sin(phase*2):breath),sway=move?move.sway:pose.walk?.042*Math.sin(phase):0;
  if(transitioned){
    const gesture=teamTransitionFrame(m,s,reduced,{heading:pose.heading,
      offset:[.22*pose.down+.069*pose.forward,.094*pose.lateral+.071*pose.bank],bodyRoll:.32*pose.down,motion:{pitch,sway,roll:move?.roll??0,rock:move?.rock??0}});
    if(gesture){
      reload=gesture;layers.torsoAngle=gesture.heading-.32*pose.down;layers.legAngle-=move?.rock??0;layers.legAngle+=gesture.motion.rock;
      pitch=gesture.motion.pitch;sway=gesture.motion.sway;
      if(gesture.fire&&traceScale&&move){move.scale=traceScale;move.range=Math.hypot(m.aimX-m.x,m.aimY-m.y)}
      if(move?.scale){const dx=m.aimX-m.x,dy=m.aimY-m.y,c=Math.cos(gesture.heading),d=Math.sin(gesture.heading);move.aimPoint=[dx*c+dy*d,-dx*d+dy*c]}
    }
  }
  uniform(ctx,marine,layers,m.role,pose,pitch,sway,move,reload);
  ctx.restore();
  return layers.torsoAngle;
}
