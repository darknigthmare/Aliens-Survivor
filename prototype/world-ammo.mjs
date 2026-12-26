// Règles ORI. Une unité représente une salve effective du binôme.
// Le mode classique et les anciennes sauvegardes n’ont pas d’inventaire.
import {clearSight,getZone} from "./world-engine.mjs";
import {boardingDistance} from "./world-vehicles.mjs";
import {hordeChoosing} from "./world-horde.mjs";

const SPARES=3,SUPPLY_TIME=2;
export const capacity=m=>m.role==="marine"?6:5;
export const reloadTime=m=>m.role==="marine"?2.2:1.8;
export const magazine=(s,m)=>s.squad?.ammo?.active?s.squad.ammo.clips[m.id]:null;
const live=(s,m)=>m.recruited&&m.hp>0&&!s.career?.roster[m.id]?.lost;
const handsFree=(s,m)=>!m.aboard&&!s.stretcher?.carriers.includes(m.id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ready=s=>s.squad&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);

export function equipSquad(q){
  q.ammo??={active:true,source:null,remaining:0,clips:{}};
  for(const m of q.members)
    q.ammo.clips[m.id]??={left:capacity(m),spares:SPARES,reload:0};
}

export function validAmmo(q){
  const a=q.ammo;
  if(!a||Object.keys(a).length!==4||typeof a.active!=="boolean"||
    !Number.isFinite(a.remaining)||a.remaining<0||a.remaining>SUPPLY_TIME||
    (a.remaining?(!a.active||!["pad","apc"].includes(a.source)):a.source!==null)||
    !a.clips||Object.keys(a.clips).length!==q.members.length)return false;
  return q.members.every(m=>{
    const clip=a.clips[m.id];
    if(!clip||Object.keys(clip).length!==3)return false;
    const {left,spares,reload}=clip;
    return Number.isInteger(left)&&left>=0&&left<=capacity(m)&&
      Number.isInteger(spares)&&spares>=0&&spares<=SPARES&&
      Number.isFinite(reload)&&reload>=0&&reload<=reloadTime(m)&&
      (reload>0)===(!left&&spares>0)&&
      (m.recruited||left===capacity(m)&&spares===SPARES);
  });
}

function cancelSupply(a){
  a.source=null;a.remaining=0;
}

export function toggleAmmo(s){
  if(!ready(s))return "Ordre indisponible.";
  const q=s.squad;
  if(!q.ammo)equipSquad(q);
  else q.ammo.active=!q.ammo.active;
  cancelSupply(q.ammo);
  return q.ammo.active?"Chargeurs limités. Les binômes se couvrent pendant la recharge.":
    "Mode classique. Les réserves tactiques sont conservées.";
}

// L’APC doit rester accessible par la coque et à l’arrêt. À bord,
// la soute reste disponible aux passagers et aux équipiers restés proches.
export function supplyPoint(world,s,source){
  if(!ready(s)||!s.squad.ammo?.active)return null;
  const zone=getZone(world,s.zone),p=world.start;
  const pad=s.seat===-1&&s.zone===p.zone&&distance(p,s.player)<=8&&clearSight(zone,s.player,p);
  const apc=s.vehicles.find(v=>v.kind==="apc"&&v.zone===s.zone);
  const depot=apc&&Math.abs(apc.speed)<=.65&&(apc===s.vehicles[s.seat]||
    s.seat===-1&&Number.isFinite(boardingDistance(apc,s.player))&&clearSight(zone,s.player,apc));
  // Choisir le dépôt qui dessert le plus de réserves, puis le conserver
  // jusqu’à la fin du transfert, même si les deux aires se chevauchent.
  let best=null;
  for(const [type,point] of [["pad",pad&&p],["apc",depot&&apc]]){
    if(!point||source&&source!==type)continue;
    const team=s.squad.members.filter(m=>live(s,m)&&m.zone===s.zone&&
      distance(point,m)<=8&&clearSight(zone,point,m)&&magazine(s,m).spares<SPARES);
    if(!best||team.length>best.team.length)best={type,team};
  }
  return best;
}

export function orderSupply(world,s){
  if(!ready(s)||!s.squad.ammo?.active)return "Activez les chargeurs limités.";
  const a=s.squad.ammo;
  if(a.remaining){
    cancelSupply(a);
    return "Ravitaillement annulé.";
  }
  const point=supplyPoint(world,s);
  if(!point)return "Rejoignez le départ à pied ou l’APC à l’arrêt.";
  if(!point.team.length)return "Aucun équipier à ravitailler à moins de 8 m.";
  a.source=point.type;a.remaining=SUPPLY_TIME;
  return "Reprenez la partie et restez au dépôt pendant deux secondes.";
}

function supply(world,s,dt){
  const a=s.squad.ammo;
  const point=supplyPoint(world,s,a.source);
  if(!point?.team.length){cancelSupply(a);return;}
  a.remaining-=dt;
  if(a.remaining>1e-8)return;
  for(const m of point.team){
    const clip=magazine(s,m);
    clip.spares=SPARES;
    if(!clip.left&&!clip.reload)clip.reload=reloadTime(m);
  }
  cancelSupply(a);
}

// Formation de binômes disjoints dans l’ordre du groupe. Les ordres
// individuels de repli, les porteurs et les cloisons rompent le relais.
export function fireTeams(s,zone){
  const mates=new Map();
  const team=s.squad.members.filter(m=>{
    const clip=magazine(s,m);
    return live(s,m)&&handsFree(s,m)&&m.zone===s.zone&&(clip?.left||clip?.reload)&&
      !["retreat","rally"].includes(m.task?.order??s.squad.order);
  });
  for(let i=0;i<team.length;i++){
    const m=team[i];
    if(mates.has(m))continue;
    for(let j=i+1;j<team.length;j++){
      const n=team[j];
      if(mates.has(n)||distance(m,n)>8||!clearSight(zone,m,n))continue;
      mates.set(m,n);mates.set(n,m);break;
    }
  }
  return mates;
}

export function stepAmmo(world,s,dt){
  for(const m of s.squad.members){
    const clip=magazine(s,m);
    if(!clip.reload||!live(s,m)||!handsFree(s,m))continue;
    clip.reload-=dt;
    if(clip.reload<=1e-8){
      clip.reload=0;clip.spares--;clip.left=capacity(m);
    }
  }
  if(s.squad.ammo.remaining)supply(world,s,dt);
}

export function spendBurst(m,clip){
  if(--clip.left===0&&clip.spares)clip.reload=reloadTime(m);
}

export function ammoReadout(s,m,mate){
  const clip=magazine(s,m);
  const text=clip.reload?"Recharge "+(Math.ceil(clip.reload*10)/10).toFixed(1).replace(".",",")+" s":
    clip.left?clip.left+"/"+capacity(m)+" salves":"À sec";
  return text+" · "+clip.spares+" en réserve"+(mate?" · "+(magazine(s,mate).reload?"Couvre ":"Avec ")+mate.name:"");
}
