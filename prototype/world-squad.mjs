// Escouade solo, création originale pour la bible 26. Distances en mètres du
// monde d’expédition, délais en secondes de simulation. Aucun tirage aléatoire.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";
import {VEHICLE_TYPES,vehicleDistance} from "./world-vehicles.mjs";
import {hordeChoosing} from "./world-horde.mjs";

const RADIUS=.34, REACH=2.8;
const roles=[
  {role:"marine",name:"Neri",label:"Marine",maxHp:100,range:15,damage:8,cooldown:.86},
  {role:"medic",name:"Ilyas",label:"Médecin",maxHp:75,range:10,damage:4,cooldown:1.2},
  {role:"scout",name:"Voss",label:"Éclaireur",maxHp:80,range:21,damage:6,cooldown:1}
];
const orders={follow:"Suivre",hold:"Tenir la position",cover:"Couvrir",retreat:"Repli"};
const formations={file:"File",line:"Ligne",triangle:"Triangle"};
const starts={hadley:"lv426","hadley-horde":"lv426",fury161:"fury-coast",planet4:"p4-valley"};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ready=s=>s.squad && s.result==="playing" && !hordeChoosing(s);
const sectorMaps=new WeakMap();

export function newSquad(world){
  const origin=world.start;
  if(!Object.hasOwn(starts,world.id)||starts[world.id]!==origin.zone||world.unarmed||world.survey||
    !world.vehicles.some(v=>v.zone===origin.zone && (v.kind==="apc"||v.kind==="dropship")))return;
  const zone=getZone(world,origin.zone);
  if(!zone)return;
  // Les véhicules de départ sont au nord à Hadley, au sud sur les deux exercices.
  const side=origin.zone==="lv426"?1:-1;
  const members=[[-2.2,.3],[-1.6,1.8],[.6,2.52]].map(([dx,dy],i)=>{
    const {role,name,maxHp}=roles[i], x=origin.x+dx,y=origin.y+side*dy;
    return {id:role,role,name,zone:origin.zone,x,y,heading:0,moving:false,stride:0,
      hp:maxHp,maxHp,recruited:false,aboard:false,hurt:0,cooldown:0,aid:0,
      shotAt:-100,aimX:x,aimY:y,via:null,repath:0};
  });
  if(members.some(m=>blocked(zone,m.x,m.y,RADIUS)||!clearSight(zone,origin,m)))return;
  const squad={order:"follow",formation:"triangle",members};
  sectorMaps.set(squad,world);
  return squad;
}

export function squadSummary(s,world=sectorMaps.get(s.squad)){
  const result={recruited:0,down:0,aboard:0,evacuated:0};
  for(const m of s.squad?.members??[]){
    if(!m.recruited)continue;
    result.recruited++;
    if(!m.hp)result.down++;
    else if(m.aboard)result.aboard++;
    else if(s.result==="complete" && world && m.zone===s.zone && distance(s.player,m)<=7 &&
      clearSight(getZone(world,s.zone),s.player,m))result.evacuated++;
  }
  return result;
}

export function nearbySquad(world,s){
  if(!ready(s)||s.seat!==-1)return null;
  let choice=null;
  for(const [i,m] of s.squad.members.entries()){
    if(m.zone!==s.zone||m.aboard||(m.recruited&&m.hp))continue;
    const d=distance(s.player,m);
    if(d>REACH||!clearSight(getZone(world,s.zone),s.player,m))continue;
    const type=m.recruited?"rescue":"recruit";
    // Le secours passe avant le recrutement même en présence d’une autre recrue.
    if(choice && (choice.type===type?choice.d<=d:choice.type==="rescue"))continue;
    choice={type,d,x:m.x,y:m.y,zone:m.zone,member:m,
      label:(m.recruited?"Secourir ":"Recruter ")+m.name+" · "+roles[i].label};
  }
  return choice;
}

function stop(m){
  m.moving=false;
  m.via=null;
  m.repath=0;
}

export function commandSquad(world,s,id){
  if(!ready(s)||typeof id!=="string")return "";
  const squad=s.squad;
  if(id==="recruit"||id==="rescue"){
    const action=nearbySquad(world,s);
    if(action?.type!==id)return "Approchez-vous à pied et en vue de l’allié.";
    const m=action.member;
    if(id==="recruit"){
      m.recruited=true;
      return m.name+" rejoint l’escouade.";
    }
    m.hp=40;
    m.hurt=2;
    return m.name+" reprend le combat.";
  }
  const order=Object.hasOwn(orders,id);
  if(!order&&!Object.hasOwn(formations,id))return "";
  if(!squad.members.some(m=>m.recruited))return "Recrutez un allié sur l’aire de départ.";
  if(order)squad.order=id;
  else squad.formation=id;
  for(const m of squad.members)stop(m);
  return order?orders[id]+".":"Formation · "+formations[id]+".";
}

function ride(m,v){
  stop(m);
  Object.assign(m,{aboard:true,x:v.x,y:v.y,heading:v.heading,zone:v.zone});
}

function canBoard(world,s,m,v){
  const reach=v?.kind==="apc"?8:v?.kind==="dropship"?16:0;
  return !!reach && s.squad.order!=="hold" && m.zone===v.zone && !v.airborne &&
    Math.abs(v.speed)<=.65 && distance(m,v)<=reach && clearSight(getZone(world,v.zone),m,v);
}

// Appelé après la validation de la montée ou de la descente du joueur.
export function squadVehicle(world,s){
  if(!s.squad)return;
  const v=s.vehicles[s.seat],zone=getZone(world,s.zone);
  let slot=0;
  for(const m of s.squad.members){
    if(!m.recruited||!m.hp)continue;
    if(!v&&m.aboard){
      stop(m);
      // Se répartir autour de la sortie validée sans franchir de cloison.
      const unit=1.2/(distance(m,s.player)||1),dx=(s.player.x-m.x)*unit,dy=(s.player.y-m.y)*unit;
      const [along,side]=[[0,-1],[0,1],[1,0]][slot++];
      const exit={x:s.player.x+dx*along-dy*side,y:s.player.y+dy*along+dx*side};
      const free=passable(zone,s.player,exit)&&!s.vehicles.some(other=>other.zone===s.zone&&!other.airborne&&
        vehicleDistance(other,exit.x,exit.y)<RADIUS);
      Object.assign(m,{aboard:false,x:free?exit.x:s.player.x,y:free?exit.y:s.player.y,zone:s.zone,heading:s.player.heading});
    }else if(v&&canBoard(world,s,m,v))ride(m,v);
  }
}

// N’autoriser la reconstruction que pour une sauvegarde antérieure au module.
// Une escouade présente, même ancienne, doit rester cohérente avec sa mission.
export function restoreSquad(world,s,legacy=false){
  const fresh=newSquad(world);
  if(!fresh)return s.squad===undefined;
  if(s.squad===undefined && legacy){s.squad=fresh;return true;}
  const q=s.squad, v=s.vehicles[s.seat];
  if(!q||Object.keys(q).length!==3||typeof q.order!=="string"||typeof q.formation!=="string"||
    !Object.hasOwn(orders,q.order)||!Object.hasOwn(formations,q.formation)||
    !Array.isArray(q.members)||q.members.length!==roles.length)return false;
  const inRange=(n,cap)=>Number.isFinite(n)&&n>=0&&n<=cap;
  for(const [i,m] of q.members.entries()){
    const original=fresh.members[i], zone=getZone(world,m?.zone);
    if(!zone||!m||Object.keys(m).length!==Object.keys(original).length||m.id!==original.id||m.name!==original.name||m.role!==original.role||
      m.maxHp!==original.maxHp||!inRange(m.hp,m.maxHp)||!Number.isInteger(m.hp)||
      ![m.moving,m.recruited,m.aboard].every(b=>typeof b==="boolean")||
      ![m.heading,m.shotAt,m.aimX,m.aimY].every(Number.isFinite)||m.shotAt>s.time||
      !inRange(m.x,zone.w)||!inRange(m.y,zone.h)||!inRange(m.stride,40)||
      !inRange(m.cooldown,roles[i].cooldown)||!inRange(m.hurt,2)||!inRange(m.repath,.5)||
      !inRange(m.aid,m.role==="medic"?18:0))return false;
    if(!m.recruited && Object.keys(original).some(key=>m[key]!==original[key]))return false;
    if(!m.hp&&(m.moving||m.via!==null))return false;
    if(m.aboard){
      if(!m.hp||m.moving||m.via!==null||!v||!["apc","dropship"].includes(v.kind)||
        m.zone!==v.zone||m.x!==v.x||m.y!==v.y)return false;
    }else if(blocked(zone,m.x,m.y,RADIUS))return false;
    if(m.via!==null&&(!m.via||!inRange(m.via.x,zone.w)||!inRange(m.via.y,zone.h)||
      blocked(zone,m.via.x,m.via.y,RADIUS)||!clearSight(zone,m,m.via)))return false;
  }
  sectorMaps.set(q,world);
  return true;
}

// Les couloirs et les portes ne sont jamais bloqués par un compagnon.
// On emploie les mêmes solides que le Marine, y compris les cloisons minces.
function passable(zone,from,to){
  if(blocked(zone,to.x,to.y,RADIUS)||!clearSight(zone,from,to))return false;
  const scale=RADIUS/(distance(from,to)||1);
  const x=(to.y-from.y)*scale,y=(from.x-to.x)*scale;
  return clearSight(zone,{x:from.x+x,y:from.y+y},{x:to.x+x,y:to.y+y})&&
    clearSight(zone,{x:from.x-x,y:from.y-y},{x:to.x-x,y:to.y-y});
}

function projected(from,to,step){
  const k=Math.min(1,step/(distance(from,to)||1));
  return {x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k};
}

// Recherche locale bornée. Évite de quadriller les 12 km² de la surface.
// Seul le premier virage en vue est conservé, y compris dans une sauvegarde.
function bypass(zone,m,target){
  const open=[{x:m.x,y:m.y,i:0,j:0,cost:0,score:0}],seen=new Set(["0,0"]);
  for(let n=0;n<360&&open.length;n++){
    let first=0;
    for(let i=1;i<open.length;i++)if(open[i].score<open[first].score)first=i;
    const here=open.splice(first,1)[0];
    if(here.parent && passable(zone,here,projected(here,target,10))){
      let point=here;
      while(point.parent && !passable(zone,m,point))point=point.parent;
      return {x:point.x,y:point.y};
    }
    for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const i=here.i+di,j=here.j+dj,key=i+","+j;
      if(seen.has(key))continue;
      const next={x:m.x+i*.8,y:m.y+j*.8,i,j,parent:here};
      if(!passable(zone,here,next))continue;
      next.cost=here.cost+distance(here,next);
      next.score=next.cost+distance(next,target);
      seen.add(key);
      open.push(next);
    }
  }
  return null;
}

function walk(zone,m,target,speed,dt){
  m.moving=false;
  if(distance(m,target)<.1){stop(m);return;}
  if(m.via&&distance(m,m.via)<.08)m.via=null;
  if(!m.via&&!passable(zone,m,projected(m,target,1))){
    if(m.repath)return;
    m.via=bypass(zone,m,target);
    if(!m.via){m.repath=.5;return;}
  }
  const pos=projected(m,m.via??target,speed*dt);
  if(!passable(zone,m,pos)){m.via=null;return;}
  const d=distance(m,pos);
  m.heading=Math.atan2(pos.y-m.y,pos.x-m.x);
  m.moving=d>.0001;
  m.stride=(m.stride+d*22)%40;
  m.x=pos.x;m.y=pos.y;
}

function formationPoint(zone,s,index,vehicle){
  const {order,formation}=s.squad,p=vehicle??s.player;
  const heading=vehicle?vehicle.heading:p.travelHeading;
  const c=Math.cos(heading),d=Math.sin(heading);
  // Le chargeur est monoplace. Garder la formation derrière son châssis
  // plutôt que marcher sur les pinces ou au centre du véhicule.
  const rear=vehicle?VEHICLE_TYPES[vehicle.kind].length/2:0;
  const point=(depth,side=0)=>({x:p.x+c*(depth-rear)-d*side,y:p.y+d*(depth-rear)+c*side});
  const direction=!vehicle&&order==="cover"?1:-1;
  const column=point(direction*(1.15+index*1.25));
  const lane=[0,-1.55,1.55][index];
  const wanted=order==="retreat"?point(-.85,lane*.6):
    formation==="file"?column:point(direction*(formation==="triangle"&&index>0?2.9:1.55),lane);
  if(passable(zone,p,wanted))return wanted;
  return passable(zone,p,column)?column:vehicle?null:p;
}

// Ne prendre que des passages déjà accessibles au joueur. Parmi plusieurs
// sorties vers un même secteur, privilégier la porte la plus proche.
function nextDoor(world,s,m){
  const queue=[{id:m.zone}],seen=new Set([m.zone]);
  for(let i=0;i<queue.length;i++){
    const {id,first}=queue[i];
    let doors=getZone(world,id).portals;
    if(!first)doors=[...doors].sort((a,b)=>distance(m,a)-distance(m,b));
    for(const door of doors){
      if(seen.has(door.to)||!s.visited.includes(door.to)||
        (door.requires!==undefined&&!s.checked.includes(door.requires)))continue;
      const dest=getZone(world,door.to);
      if(!dest||blocked(dest,door.exitX,door.exitY,RADIUS))continue;
      if(door.to===s.zone)return first??door;
      seen.add(door.to);
      queue.push({id:door.to,first:first??door});
    }
  }
  return null;
}

function follow(world,s,m,index,dt){
  const v=s.vehicles[s.seat],zone=getZone(world,m.zone);
  if(m.aboard){ride(m,v);return;}
  if(s.squad.order==="hold"){stop(m);return;}
  const speed=s.squad.order==="retreat"?9:distance(m,s.player)>6||m.zone!==s.zone?8:7;
  if(m.zone!==s.zone){
    const portal=nextDoor(world,s,m);
    if(!portal){stop(m);return;}
    if(distance(m,portal)>1||!clearSight(zone,m,portal))walk(zone,m,portal,speed,dt);
    else{
      stop(m);
      Object.assign(m,{zone:portal.to,x:portal.exitX,y:portal.exitY,shotAt:-100});
    }
  }else if(v&&canBoard(world,s,m,v))ride(m,v);
  else{
    const goal=formationPoint(zone,s,index,v);
    if(goal)walk(zone,m,goal,speed,dt);
    else stop(m);
  }
}

function engage(s,zone,m,role,contacts){
  let nearest=null, range=role.range;
  for(const contact of contacts){
    const e=contact.enemy;
    if(e.hp<=0)continue;
    const d=distance(m,e);
    if(d>range||!clearSight(zone,m,e))continue;
    nearest=contact;
    range=d;
  }
  if(!nearest)return;
  const e=nearest.enemy;
  if(!m.hurt&&range<1.15){
    m.hp=Math.max(0,m.hp-(e.kind==="elite"?18:e.kind==="hugger"?6:10));
    m.hurt=.8;
    if(!m.hp){stop(m);return;}
  }
  if(m.cooldown||s.squad.order==="retreat")return;
  m.heading=Math.atan2(e.y-m.y,e.x-m.x);
  m.aimX=e.x;m.aimY=e.y;m.shotAt=s.time;
  m.cooldown=role.cooldown*(s.squad.order==="cover"?.78:1);
  damageWorldContact(s,nearest,role.damage);
}

function tend(s,zone,medic){
  if(!medic?.recruited||!medic.hp||medic.aboard||medic.zone!==s.zone||medic.aid)return;
  const near=target=>distance(medic,target)<=4&&clearSight(zone,medic,target);
  if(s.seat===-1&&s.hp>0&&s.hp<100&&near(s.player))s.hp=Math.min(100,s.hp+8);
  else{
    const ally=s.squad.members.find(m=>m.recruited&&!m.aboard&&m.hp>0&&m.hp<m.maxHp&&m.zone===s.zone&&near(m));
    if(!ally)return;
    ally.hp=Math.min(ally.maxHp,ally.hp+8);
  }
  medic.aid=18;
}

export function stepSquad(world,s,dt){
  if(!ready(s)||!Number.isFinite(dt)||dt<=0||!s.squad.members.some(m=>m.recruited&&m.hp))return;
  dt=Math.min(.05,dt);
  const zone=getZone(world,s.zone);
  const contacts=[...worldContacts(s)].filter(({enemy:e})=>e.zone===s.zone&&e.hp>0);
  let index=0;
  for(const [i,m] of s.squad.members.entries()){
    if(!m.recruited||!m.hp)continue;
    for(const k of ["hurt","cooldown","aid","repath"])m[k]=Math.max(0,m[k]-dt);
    follow(world,s,m,index++,dt);
    if(!m.aboard&&m.zone===s.zone)engage(s,zone,m,roles[i],contacts);
  }
  tend(s,zone,s.squad.members[1]);
}
