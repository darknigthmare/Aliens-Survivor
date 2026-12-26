// Original articulated reload gestures in the existing 512 px torso frame.
// Anchors follow the carried Betty pistol and Covenant bullpup paintings.
import {WEAPON_DEFS,reloadTicks} from "./core.mjs";

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const along=(a,b,t,start,end)=>mix(a,b,smooth((t-start)/(end-start)));
const weapons=Object.freeze({
  weapon_auriga_pistol:{pose:"auriga_pistol_reload",well:[432,277],out:[432,321],pouch:[337,326],home:[415,275],hold:[430,258],width:14,length:27,angle:.07},
  weapon_covenant_rifle:{pose:"covenant_rifle_reload",well:[374,274],out:[364,321],pouch:[337,326],home:[401,274],hold:[439,263],width:21,length:31,angle:-.12}
});
export const isArticulatedReload=pose=>Object.values(weapons).some(w=>w.pose===pose);

// Two fixed bone lengths solve the wrist target. The bend side is explicit
// so the elbow cannot flip when the hand crosses a magazine anchor.
export function solveReloadArm(shoulder,target,bend,upper=67,fore=78){
  const dx=target[0]-shoulder[0],dy=target[1]-shoulder[1];
  const angle=Math.atan2(dy,dx),distance=Math.hypot(dx,dy);
  const reach=clamp(distance,Math.abs(upper-fore)+.001,upper+fore-.001);
  const joint=angle+bend*Math.acos(clamp((upper*upper+reach*reach-fore*fore)/(2*upper*reach),-1,1));
  const elbow=[shoulder[0]+Math.cos(joint)*upper,shoulder[1]+Math.sin(joint)*upper];
  const hand=[shoulder[0]+Math.cos(angle)*reach,shoulder[1]+Math.sin(angle)*reach];
  return {shoulder:[...shoulder],elbow,hand};
}

export function marineReloadFrame(run,reduced=false){
  const w=weapons[run.weaponId],remaining=run.p?.reload;
  if(!w||!Number.isFinite(remaining)||remaining<=0)return null;
  const duration=reloadTicks(run,WEAPON_DEFS[run.weaponId]);
  const progress=clamp(1-remaining/duration);
  // Keep the true reload clock, with five stable contact poses in reduced FX.
  const t=reduced?[.08,.29,.61,.8,.97][Math.min(4,Math.floor(progress*5))]:progress;
  let top=[...w.well],hand;
  const stage=t<.16?"Déverrouiller":t<.36?"Extraire":t<.56?"Prendre un chargeur":t<.78?"Engager":t<.88?"Verrouiller":"Reprendre la visée";
  if(t>=.16&&t<.36)top=along(w.well,w.out,t,.16,.36);
  else if(t>=.36&&t<.48)top=along(w.out,w.pouch,t,.36,.48);
  else if(t>=.48&&t<.56)top=[...w.pouch];
  else if(t>=.56&&t<.78)top=along(w.pouch,w.well,t,.56,.78);
  else if(t>=.78&&t<.88)top=[w.well[0],w.well[1]-2*Math.sin((t-.78)/.1*Math.PI)];
  const grip=[top[0]-Math.sin(w.angle)*w.length*.48,top[1]+Math.cos(w.angle)*w.length*.48];
  if(t<.16)hand=along(w.home,grip,t,0,.16);
  else if(t>=.88)hand=along(grip,w.home,t,.88,1);
  else hand=grip;
  const magazine={top,width:w.width,length:w.length,angle:w.angle,visible:t<.48||t>=.56,fresh:t>=.56,attached:t<.16||t>=.88,grip};
  return {weaponId:run.weaponId,progress,displayProgress:t,stage,magazine,
    holding:solveReloadArm([306,217],w.hold,-1),working:solveReloadArm([303,283],hand,1)};
}

export function prepareReloadBase(g,pose){
  if(!isArticulatedReload(pose))return false;
  // Remove only the old outer arms and painted weapon after the costume
  // shader. The head and torso keep their source pixels and hip pivot.
  g.save();g.globalCompositeOperation="destination-out";g.fillStyle="#000";
  g.fillRect(343,180,169,170);g.fillRect(284,175,59,34);g.fillRect(284,281,59,60);
  g.restore();return true;
}

const palettes={
  annalee_call:{cloth:"#57483a",light:"#988567",skin:"#bc9c85",shadow:"#3e2e25"},
  walter:{cloth:"#9b9d8a",light:"#d1d2b9",skin:"#c0aa8d",shadow:"#5a5748"}
};
const basePalette={cloth:"#62664d",light:"#b4b28b",skin:"#8f8e71",shadow:"#303a2c"};
function line(g,color,width,...xy){
  g.strokeStyle=color;g.lineWidth=width;g.lineCap="round";g.lineJoin="round";
  g.beginPath();g.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);g.stroke();
}
function bone(g,a,b,width,palette,source){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
  g.save();g.translate(...a);g.rotate(angle);
  const ramp=g.createLinearGradient(0,-width/2,0,width/2);
  ramp.addColorStop(0,palette.light);ramp.addColorStop(.24,palette.cloth);ramp.addColorStop(.74,palette.cloth);ramp.addColorStop(1,palette.shadow);
  g.beginPath();g.moveTo(-4,-width*.39);g.bezierCurveTo(length*.25,-width*.51,length*.7,-width*.37,length-6,-width*.31);
  g.quadraticCurveTo(length+4,0,length-6,width*.31);g.bezierCurveTo(length*.7,width*.36,length*.28,width*.47,-4,width*.41);g.quadraticCurveTo(-width*.38,0,-4,-width*.39);g.closePath();
  g.fillStyle=ramp;g.fill();g.strokeStyle="#222d258c";g.lineWidth=1.5;g.stroke();
  if(source?.complete&&source.naturalWidth){
    g.save();g.clip();g.filter="grayscale(1)";g.globalCompositeOperation="soft-light";g.globalAlpha*=.5;
    g.drawImage(source,333,270,58,25,-2,-width*.4,length+5,width*.8);g.restore();
  }
  line(g,palette.light+"77",1.1,3,-width*.3,length-11,-width*.24);
  for(let i=0;i<6;i++){
    const x=length*.18+i*length*.14;
    line(g,i%2?"#d9d4b52e":"#1e2b2245",1.15,x,-width*.24,x+2,width*.2);
  }
  g.restore();
}
function arm(g,rig,palette,source){
  bone(g,rig.shoulder,rig.elbow,29,palette,source);bone(g,rig.elbow,rig.hand,23,palette,source);
  const a=Math.atan2(rig.hand[1]-rig.elbow[1],rig.hand[0]-rig.elbow[0]);
  const cuff=[rig.hand[0]-Math.cos(a)*11,rig.hand[1]-Math.sin(a)*11];
  line(g,palette.shadow,3,cuff[0]+Math.sin(a)*8,cuff[1]-Math.cos(a)*8,cuff[0]-Math.sin(a)*8,cuff[1]+Math.cos(a)*8);
}
function hand(g,rig,palette,angle){
  g.save();g.translate(...rig.hand);g.rotate(angle);
  const skin=g.createLinearGradient(-7,-8,7,9);skin.addColorStop(0,"#e0c7a6");skin.addColorStop(.35,palette.skin);skin.addColorStop(1,palette.shadow);
  g.fillStyle=skin;g.strokeStyle="#3b3b2bb3";g.lineWidth=1;
  g.beginPath();g.ellipse(0,0,9,7,0,0,Math.PI*2);g.fill();g.stroke();
  for(let i=0;i<4;i++)line(g,palette.skin,3.8,2,-5+i*3.1,9,-4.5+i*2.7);
  line(g,"#e5d6b17a",.85,-1,-4,4,-3);line(g,palette.shadow+"8c",.8,3,-2,7,-1);
  g.restore();
}
function magazine(g,frame){
  const m=frame.magazine;if(!m.visible)return;
  g.save();g.translate(...m.top);g.rotate(m.angle);
  const ramp=g.createLinearGradient(-m.width/2,0,m.width/2,0);
  ramp.addColorStop(0,"#1b2b30");ramp.addColorStop(.28,m.fresh?"#8d9c93":"#68796e");ramp.addColorStop(.46,"#526768");ramp.addColorStop(1,"#1d3036");
  g.fillStyle=ramp;g.strokeStyle="#18262c";g.lineWidth=1.2;
  g.beginPath();g.moveTo(-m.width/2,0);g.lineTo(m.width/2,0);g.lineTo(m.width/2+1,m.length-3);g.lineTo(m.width/2-2,m.length);g.lineTo(-m.width/2+2,m.length);g.closePath();g.fill();g.stroke();
  for(let y=7;y<m.length-2;y+=5)line(g,"#b7c1a68c",.8,-m.width*.28,y,m.width*.28,y);
  line(g,"#c3c6a9",1.4,-m.width*.4,1,m.width*.4,1);g.restore();
}

export function drawMarineReload(g,run,angle,side=56,reduced=false,source){
  const frame=marineReloadFrame(run,reduced);if(!frame)return false;
  const palette=palettes[run.crewId]||basePalette;
  g.save();g.rotate(angle);g.scale(side/512,side/512);g.translate(-256,-256);
  arm(g,frame.holding,palette,source);arm(g,frame.working,palette,source);
  magazine(g,frame);
  hand(g,frame.holding,palette,Math.atan2(frame.holding.hand[1]-frame.holding.elbow[1],frame.holding.hand[0]-frame.holding.elbow[0]));
  const handAngle=frame.magazine.visible&&frame.displayProgress>=.16&&frame.displayProgress<.88?frame.magazine.angle+Math.PI/2:
    Math.atan2(frame.working.hand[1]-frame.working.elbow[1],frame.working.hand[0]-frame.working.elbow[0]);
  hand(g,frame.working,palette,handAngle);
  g.restore();return true;
}
