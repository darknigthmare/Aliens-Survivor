// The forward base lives in the campaign snapshot. No second wallet, timer
// or profile grant can outlive a rollback or a cancelled deployment.
import {clearSight,getZone} from "./world-engine.mjs";
import {canMobilize,mobilize} from "./world-specialists.mjs";
import {freightCount} from "./world-freight.mjs";
import {signalField} from "./field-cues.mjs";
import {restMorale} from "./world-morale.mjs";
import {restoreSides} from "./world-recovery.mjs";
import {triggerEnding} from "./world-ending.mjs";

export const ROOMS=Object.freeze({ops:"Opérations",clinic:"Infirmerie",hangar:"Hangar",quarters:"Dortoirs"});
export const PACKAGES=Object.freeze({supply:"Fortification",medevac:"Secours",logistics:"Dépannage"});
const MAX_STOCK=30;
export const newBase=()=>({stock:12,rooms:{ops:1,clinic:1,hangar:1,quarters:1},
  prep:"",tier:0,used:false,deployed:false,rested:false});
const exact=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const level=n=>Number.isInteger(n)&&n>=1&&n<=3;
const inRange=(world,s)=>s.zone===world.start.zone&&[world.start,world.extraction].some(p=>
  p.zone===s.zone&&Math.hypot(s.player.x-p.x,s.player.y-p.y)<=8&&clearSight(getZone(world,s.zone),s.player,p));

export function restoreBase(world,s,legacy){
  if(!s.career)return !Object.hasOwn(s,"base");
  if(legacy){
    s.base=newBase();
    s.base.deployed=!inRange(world,s)||s.visited.length>1;
  }
  const b=s.base;
  return !!(world.id==="hadley"&&s.bonds&&s.defense&&exact(b,Object.keys(newBase()))&&
    Number.isInteger(b.stock)&&b.stock>=0&&b.stock<=MAX_STOCK&&
    exact(b.rooms,Object.keys(ROOMS))&&Object.values(b.rooms).every(level)&&
    [b.used,b.deployed,b.rested].every(v=>typeof v==="boolean")&&typeof b.prep==="string"&&
    (b.prep===""?b.tier===0&&!b.used:
      Object.hasOwn(PACKAGES,b.prep)&&level(b.tier)&&b.tier<=b.rooms.ops&&(b.prep!=="supply"||b.used)));
}
export const atBase=(world,s)=>!!s.base&&s.result==="playing"&&s.seat<0&&s.hp>0&&inRange(world,s);
export const baseIncome=(s,log)=>!log.won?0:Math.min(MAX_STOCK-s.base.stock,
  6+log.rescued*2+freightCount(s)+s.base.rooms.ops-1);
const liveCrew=s=>s.squad.members.filter(m=>m.hp>0&&!s.career.roster[m.id].lost);
const fleetKeys=["fuel","drive","steering"];
function restoreFleet(vehicles,points){
  for(const v of vehicles)for(const k of fleetKeys)v.maintenance[k]=Math.min(100,v.maintenance[k]+points);
}
export function transferBase(prior,next,income){
  const b=next.base=newBase();
  b.rooms={...prior.base.rooms};
  b.stock=prior.base.stock+income;
  restoreFleet(next.vehicles,15*(b.rooms.hangar-1));
  // Only new shifts earn automatic care, never reloading the same shift.
  if(b.rooms.clinic>1){
    const patients=liveCrew(next).filter(m=>next.career.roster[m.id].injured);
    for(const m of patients.slice(0,b.rooms.clinic-1))next.career.roster[m.id].injured=false;
  }
}
function bondPairs(s){
  const team=s.squad.members,crew=liveCrew(s),indices=[];
  for(let i=0;i<team.length;i++)for(let j=0;j<i;j++)
    if(crew.includes(team[i])&&crew.includes(team[j]))indices.push(i*(i-1)/2+j);
  return indices;
}

export function packageEffect(id,tier){
  const boost=20+10*tier;
  if(id==="supply")return "+"+(3+2*tier)+" matériaux de défense dès maintenant.";
  if(id==="medevac")return "+"+boost+" PV la première fois que votre santé tombe à 45 PV ou moins.";
  if(id==="logistics")return "+"+(boost+20)+" points sur les trois jauges du premier engin piloté dont une jauge tombe à 35 % ou moins.";
  return "Un seul soutien par sortie, à choisir avant de quitter la plateforme.";
}

// The UI and the simulation use the same pricing and eligibility rules.
export function baseOptions(world,s,room){
  if(!s.base||!Object.hasOwn(ROOMS,room))return [];
  const b=s.base,level=b.rooms[room],choices=[],crew=liveCrew(s);
  function add(id,label,cost,detail,reason=""){
    const locked=!atBase(world,s)?"Revenez à pied à la plateforme.":reason||(b.stock<cost?"Stock insuffisant.":"");
    choices.push({id,label,cost,detail,locked});
  }
  if(room==="ops"){
    for(const [id,title] of Object.entries(PACKAGES)){
      const selected=b.prep===id;
      add(id,title,2,packageEffect(id,selected?b.tier:level),
        selected?(b.used?"Livré":"En attente"):b.prep?"Soutien déjà choisi.":b.deployed?"Sortie en cours.":
        id==="supply"&&s.defense.materials+3+2*level>30?"Stock de matériaux plein.":"");
    }
  }else if(room==="clinic"){
    const patients=crew.filter(m=>m.hp<m.maxHp||s.career.roster[m.id].injured);
    add("heal","Traiter le groupe",5-level,"Rétablit vos PV et ceux des équipiers valides. Soigne leurs blessures persistantes.",
      !patients.length&&s.hp===100?"Aucun blessé à traiter.":"");
  }else if(room==="hangar"){
    const intact=Object.values(s.recovery.sides).every(parts=>parts.left===100&&parts.right===100);
    add("repair","Réviser le parc",3,"Répare les jauges et les deux flancs des trois engins de "+[0,45,70,100][level]+" points.",
      intact&&s.vehicles.every(v=>fleetKeys.every(k=>v.maintenance[k]===100))?"Le parc est opérationnel.":"");
  }else{
    add("mobilize","Appeler les spécialistes",0,"Paz, Orin et Vale rejoignent directement le groupe. Recrutez les trois autres au départ avec E.",
      canMobilize(world,s)?"":"Aucun renfort disponible.");
    const tired=crew.some(m=>s.morale.crew[m.id].stress>0||s.morale.crew[m.id].morale<100);
    add("rest","Prendre un repos",2,"+"+level*10+" de lien, +"+level*5+" de moral et −"+level*10+" de stress. Une fois par sortie.",
      b.rested?"Repos effectué.":!tired&&!bondPairs(s).some(i=>s.bonds.scores[i]<100)?"Groupe reposé.":"");
  }
  if(level<3){
    const effects={ops:"Soutiens renforcés et +1 stock par victoire.",
      clinic:"Traite "+level+" blessé"+(level>1?"s":"")+" au changement de sortie et réduit le coût des soins.",
      hangar:"Révision à +"+[0,70,100][level]+" points. +"+level*15+" points aux engins à chaque relève.",
      quarters:"Le repos accorde +"+(level+1)*10+" de lien."};
    add("upgrade","Passer au niveau "+(level+1),level===1?4:6,effects[room]);
  }
  return choices;
}

export function baseAction(world,s,room,id){
  if(room==="ops"&&id==="ending")return s.base?triggerEnding(s,atBase(world,s)):null;
  const opt=baseOptions(world,s,room).find(o=>o.id===id);
  if(!opt||opt.locked)return null;
  const b=s.base;
  let message=opt.label+" · effectué";
  if(id==="upgrade"){
    b.rooms[room]++;
    message=ROOMS[room]+" · Niveau "+b.rooms[room];
  }else if(id==="mobilize")message=mobilize(world,s);
  else if(id==="heal"){
    s.hp=100;
    for(const m of liveCrew(s)){m.hp=m.maxHp;s.career.roster[m.id].injured=false;}
  }else if(id==="repair"){
    const points=[0,45,70,100][b.rooms.hangar];
    restoreFleet(s.vehicles,points);restoreSides(s,points);
  }else if(id==="rest"){
    restMorale(s,b.rooms.quarters);
    for(const i of bondPairs(s))s.bonds.scores[i]=Math.min(100,s.bonds.scores[i]+10*b.rooms.quarters);
    b.rested=true;
  }else{
    b.prep=id;b.tier=b.rooms.ops;
    if(id==="supply"){s.defense.materials+=3+2*b.tier;b.used=true;}
    message=PACKAGES[id]+" · "+(b.used?"Matériaux livrés.":"Soutien prêt.");
  }
  b.stock-=opt.cost;
  return message;
}

export function stepBase(world,s){
  const b=s.base;
  if(!b.deployed&&!inRange(world,s))b.deployed=true;
  if(!b.prep||b.used)return;
  const v=s.vehicles[s.seat];
  if(b.prep==="medevac"&&s.hp>0&&s.hp<=45)s.hp=Math.min(100,s.hp+20+10*b.tier);
  else if(b.prep==="logistics"&&v&&fleetKeys.some(k=>v.maintenance[k]<=35))restoreFleet([v],40+10*b.tier);
  else return;
  b.used=true;
  signalField(s,"power",s.player.x,s.player.y);
}
