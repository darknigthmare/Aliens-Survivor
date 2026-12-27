// ORI squad gestures; source weapon pixels and existing role pouches remain
// the authority. All clocks are read from combat state, never advanced here.
import {magazine,reloadTime} from "./world-ammo.mjs";
import {crewReload} from "./world-crew-motion.mjs";
import {solveReloadArm} from "./marine-reload-rig.mjs";

export const TEAM_RELOAD_CACHE_LIMIT=2;
export const TEAM_RELOAD_PROFILES=Object.freeze({
  marine:   {weapon:"weapon_m41a",pouch:[212,250],times:[.14,.32,.49,.63,.84],cloth:"#696344"},
  medic:    {weapon:"weapon_pistol",pouch:[206,298],times:[.16,.35,.52,.65,.85],cloth:"#74694e"},
  scout:    {weapon:"weapon_pistol",pouch:[211,263],times:[.20,.37,.53,.66,.84],cloth:"#5d6448"},
  engineer: {weapon:"weapon_pistol",pouch:[208,287],times:[.12,.31,.50,.67,.87],cloth:"#776248"},
  synthetic:{weapon:"weapon_pistol",pouch:[288,279],times:[.10,.28,.45,.57,.79],cloth:"#73765b"},
  pilot:    {weapon:"weapon_pistol",pouch:[215,212],times:[.09,.27,.46,.61,.83],cloth:"#59634e"}
});
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a.map((value,i)=>value+(b[i]-value)*t);
const lerp=(a,b,t,start,end)=>mix(a,b,(t=clamp((t-start)/(end-start)))*t*(3-2*t));
const poses=["Prise","Extraction","Rangement","Réserve","Insertion","Reprise de visée"];
const bases=new Map();
export const teamReloadCacheInfo=()=>({entries:bases.size,limit:TEAM_RELOAD_CACHE_LIMIT,surfaces:bases.size*2,retainedPixelBytesEstimate:bases.size*2*512*512*4});
export const clearTeamReloadCache=()=>bases.clear();

export function teamReloadFrame(m,s,reduced=false){
  const profile=TEAM_RELOAD_PROFILES[m.role];
  if(!profile||!m.recruited||!m.hp||m.aboard||s.career?.roster?.[m.id]?.lost||
    s.stretcher?.carriers.includes(m.id)||s.stretcher?.patient===m.id||s.result!=="playing")return null;
  const clip=magazine(s,m),progress=clip?.reload?clamp(1-clip.reload/reloadTime(m)):crewReload(m,s.time,clip);
  const active=!!(clip?clip.reload&&s.time-m.shotAt>=.12:progress);
  if(!clip&&!active)return null;
  const pose=teamReloadPose(m.role,progress,reduced);
  return {...pose,active,mode:clip?"limited":"classic",spares:clip?.spares??null,
    reserveVisible:clip?Math.max(0,clip.spares-(active&&pose.magazine.fresh&&pose.magazine.visible?1:0)):null};
}

export function teamReloadPose(role,progress=0,reduced=false){
  const profile=TEAM_RELOAD_PROFILES[role];if(!profile)return null;
  progress=Number.isFinite(progress)?clamp(progress):0;
  const [a,b,c,d,e]=profile.times,edges=[0,a,b,c,d,e,1];
  const phase=Math.min(5,edges.slice(1).findIndex(end=>progress<end)<0?5:edges.slice(1).findIndex(end=>progress<end));
  const t=reduced?(edges[phase]+edges[phase+1])*.5:progress,rifle=profile.weapon==="weapon_m41a";
  const well=rifle?[407,263]:[410,256],out=[well[0]-8,well[1]+48],pouch=profile.pouch;
  const lift=[pouch[0]+22,pouch[1]+22],home=rifle?[389,273]:[404,262];
  const length=rifle?37:29,width=rifle?23:15,angle=rifle?-.08:.04;
  let top=[...well];
  if(t>=a&&t<b)top=lerp(well,out,t,a,b);
  else if(t>=b&&t<c)top=lerp(out,pouch,t,b,c);
  else if(t>=c&&t<d)top=lerp(pouch,lift,t,c,d);
  else if(t>=d&&t<e)top=lerp(lift,well,t,d,e);
  else if(t>=e&&t<e+.04)top=[well[0],well[1]-2*Math.sin((t-e)/.04*Math.PI)];
  const grip=[top[0]-Math.sin(angle)*length*.48,top[1]+Math.cos(angle)*length*.48];
  const target=t<a?lerp(home,grip,t,0,a):t>=e+.04?lerp(grip,home,t,e+.04,1):grip;
  const fresh=t>=c,visible=t<c-.018||t>=c+.018;
  return {role,weaponId:profile.weapon,progress,displayProgress:t,phase,stage:poses[phase],
    pouch:[...pouch],cloth:profile.cloth,
    magazine:{top,grip,width,length,angle,visible,fresh,attached:t<a||t>=e},
    holding:solveReloadArm([306,216],rifle?[431,266]:[421,249],-1,72,72),
    working:solveReloadArm([303,281],target,1,72,72)};
}

function surface(){
  if(typeof OffscreenCanvas!=="undefined")return new OffscreenCanvas(512,512);
  if(typeof document==="undefined")return null;
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;return canvas;
}
function base(source,rifle){
  let layers=bases.get(source);
  if(layers){bases.delete(source);bases.set(source,layers);return layers}
  const body=surface(),weapon=surface();if(!body||!weapon)return null;
  const g=body.getContext("2d");g.drawImage(source,0,0,512,512);
  // Keep the original shoulder armour; only the outer arm pixels move.
  g.globalCompositeOperation="destination-out";g.fillRect(343,179,169,171);g.fillRect(320,282,23,59);
  const w=weapon.getContext("2d"),outline=rifle?
    [[377,244],[395,238],[440,238],[442,233],[451,233],[452,239],[464,241],[496,241],[496,255],[456,258],[448,263],[400,263],[391,255],[377,254]]:
    [[406,234],[451,233],[452,247],[431,249],[425,262],[412,261],[407,250]];
  w.beginPath();outline.forEach(([x,y],i)=>i?w.lineTo(x,y):w.moveTo(x,y));w.closePath();w.clip();w.drawImage(source,0,0,512,512);
  layers={body,weapon};bases.set(source,layers);
  while(bases.size>TEAM_RELOAD_CACHE_LIMIT)bases.delete(bases.keys().next().value);
  return layers;
}
function stroke(g,colour,width,...xy){g.strokeStyle=colour;g.lineWidth=width;g.lineCap=g.lineJoin="round";g.beginPath();g.moveTo(xy[0],xy[1]);for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);g.stroke()}
function bone(g,a,b,width,cloth,source){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);g.save();g.translate(...a);g.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
  const colour=g.createLinearGradient(0,-width/2,0,width/2);colour.addColorStop(0,"#a1936e");colour.addColorStop(.28,cloth);colour.addColorStop(.7,cloth);colour.addColorStop(1,"#30372b");
  g.beginPath();g.moveTo(-4,-width*.4);g.bezierCurveTo(length*.3,-width*.49,length*.7,-width*.35,length-4,-width*.32);g.quadraticCurveTo(length+4,0,length-4,width*.33);g.bezierCurveTo(length*.7,width*.38,length*.25,width*.46,-4,width*.42);g.closePath();
  g.fillStyle=colour;g.fill();g.strokeStyle="#22291fc0";g.lineWidth=2;g.stroke();
  g.save();g.clip();g.globalCompositeOperation="soft-light";g.globalAlpha*=.65;g.drawImage(source,327,269,64,28,0,-width*.5,length,width);g.restore();
  for(let i=0;i<5;i++){const x=8+i*length*.17;stroke(g,i%2?"#a79c6d77":"#2f382b88",3,x,-width*.3,x+4,0,x+1,width*.28)}
  stroke(g,"#b9a88088",1.4,4,-width*.29,length-9,-width*.24);g.restore();
}
function arm(g,rig,cloth,source){bone(g,rig.shoulder,rig.elbow,31,cloth,source);bone(g,rig.elbow,rig.hand,24,cloth,source)}
function hand(g,rig,angle){
  g.save();g.translate(...rig.hand);g.rotate(angle);g.fillStyle="#846e4f";g.strokeStyle="#272a22";g.lineWidth=1.5;
  g.beginPath();g.ellipse(0,0,9,7,0,0,Math.PI*2);g.fill();g.stroke();
  for(let i=0;i<4;i++){stroke(g,"#b09a72",3.6,1,-5+i*3,9,-4+i*2.7);stroke(g,"#3e3a2a",.7,4,-4+i*3,8,-3+i*2.7)}
  stroke(g,"#cfba8b99",1.3,-4,-4,1,-5,4,-3);g.restore();
}
function drawMagazine(g,m,short=false){
  g.save();g.translate(...m.top);g.rotate(m.angle);const h=short?9:m.length;
  const shade=g.createLinearGradient(-m.width/2,0,m.width/2,0);shade.addColorStop(0,"#26322c");shade.addColorStop(.3,m.fresh?"#8b9272":"#69745b");shade.addColorStop(.65,"#4d5b48");shade.addColorStop(1,"#202c28");
  g.fillStyle=shade;g.strokeStyle="#151f1c";g.lineWidth=1.5;g.fillRect(-m.width/2,0,m.width,h);g.strokeRect(-m.width/2,0,m.width,h);
  for(let y=5;y<h;y+=6)stroke(g,"#b0b38a99",1,-m.width*.32,y,m.width*.32,y);
  stroke(g,"#c1bc94",1.5,-m.width*.4,1,m.width*.4,1);g.restore();
}

// Context is the existing torso's centred 512 px frame; kit remains a separate
// layer. The two cached source masks are shared by all six role trajectories.
export function drawTeamReloadBody(g,source,frame){
  const layers=base(source,frame.weaponId==="weapon_m41a");if(!layers)return false;
  g.save();g.translate(-256,-256);g.drawImage(layers.body,0,0);
  arm(g,frame.holding,frame.cloth,source);arm(g,frame.working,frame.cloth,source);
  if(frame.weaponTransform){g.save();g.translate(...frame.weaponTransform.position);g.rotate(frame.weaponTransform.angle);g.translate(...frame.weaponTransform.pivot.map(v=>-v));g.drawImage(layers.weapon,0,0);g.restore()}
  else g.drawImage(layers.weapon,0,0);
  if(frame.magazine.visible)drawMagazine(g,frame.magazine);
  if(frame.trackerTransform){
    const item=frame.trackerTransform;g.save();g.translate(...item.position);g.rotate(item.angle);
    g.fillStyle="#26382e";g.fillRect(-12,-14,24,31);g.strokeStyle="#a0ab7c";g.lineWidth=1.5;g.strokeRect(-10,-12,20,27);
    g.fillStyle="#879d68";g.fillRect(-6,-9,12,10);stroke(g,"#394531",2,-4,10,4,10);g.restore();
  }
  g.restore();return true;
}
export function drawTeamReloadFittings(g,frame,bodyReady=true){
  g.save();g.translate(-256,-256);
  if(frame.reserveVisible!==null)for(let i=0;i<frame.reserveVisible;i++)drawMagazine(g,{top:[frame.pouch[0]-15+i*11,frame.pouch[1]],angle:0,width:8,length:9,fresh:true},true);
  if(frame.active&&bodyReady){
    if(frame.role==="scout"&&!frame.trackerTransform){
      // Stowed original detector fitting, leaving both hands free for reload.
      g.fillStyle="#303c32";g.fillRect(261,295,24,31);g.strokeStyle="#a0ab7c";g.lineWidth=1.5;g.strokeRect(263,297,20,27);
      g.fillStyle="#879d68";g.fillRect(267,300,12,10);stroke(g,"#394531",2,269,319,277,319);
    }
    for(const rig of [frame.holding,frame.working]){
      const working=rig===frame.working,attached=working&&frame.magazine.visible&&(frame.magazine.held??(frame.displayProgress>=TEAM_RELOAD_PROFILES[frame.role].times[0]&&frame.displayProgress<TEAM_RELOAD_PROFILES[frame.role].times[4]+.04));
      hand(g,rig,attached?frame.magazine.angle+Math.PI/2:Math.atan2(rig.hand[1]-rig.elbow[1],rig.hand[0]-rig.elbow[0]));
    }
  }
  g.restore();
}
