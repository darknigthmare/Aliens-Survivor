// Escouade solo, création originale pour la bible 26. Distances en mètres du
// monde d’expédition, délais en secondes de simulation. Aucun tirage aléatoire.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";
import {recordCrewShot} from "./world-crew-motion.mjs";
import {validAmmo,stepAmmo,magazine,spendBurst,fireTeams} from "./world-ammo.mjs";
import {VEHICLE_TYPES,vehicleDistance,LOADER_LOAD} from "./world-vehicles.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {roles,squadMembers,advanceBonds,bondStatus,helped,specialistAid,supportsSpecialists} from "./world-specialists.mjs";
import {colonyDoorClosed} from "./world-colony.mjs";
import {doorSealed,defenseShields} from "./world-defense.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {careerReady} from "./world-career.mjs";
import {incidentBlocked,INCIDENT} from "./world-incident.mjs";
import {gridBlocked,gridCrosses} from "./world-grid.mjs";
import {signalField} from "./field-cues.mjs";
import {moraleState,moraleHit,moraleAid,stepMorale} from "./world-morale.mjs";

const RADIUS=.34, REACH=2.8;
const orders={follow:"Suivre",hold:"Tenir la position",cover:"Couvrir",retreat:"Repli"};
const formations={file:"File",line:"Ligne",triangle:"Triangle"};
const starts={hadley:"lv426","hadley-horde":"lv426",fury161:"fury-coast",planet4:"p4-valley"};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ready=s=>s.squad && s.result==="playing" && !hordeChoosing(s);
const sectorMaps=new WeakMap();
const record=(s,m)=>s.career?.roster?.[m.id];
export const memberLost=(s,m)=>record(s,m)?.lost===true;
export const memberOrder=(s,m)=>m.task?.order??s.squad.order;
const assigned=m=>m.task?.order==="move"||m.task?.order==="guard";
const independent={...orders,move:"Rejoindre et tenir",guard:"Garder une porte",rally:"Rallier le groupe"};
const veteran=(s,m)=>record(s,m)?.specialty==="veteran";
const injured=(s,m)=>record(s,m)?.injured===true;
const carrying=(s,m)=>s.stretcher?.carriers.includes(m.id);
const operating=(s,m)=>m.recruited&&m.hp>0&&!memberLost(s,m);

export function newSquad(world){
  const origin=world.start;
  if(!Object.hasOwn(starts,world.id)||starts[world.id]!==origin.zone||world.unarmed||world.survey||
    !world.vehicles.some(v=>v.zone===origin.zone && (v.kind==="apc"||v.kind==="dropship")))return;
  const zone=getZone(world,origin.zone);
  if(!zone)return;
  const members=squadMembers(world);
  if(members.some(m=>blocked(zone,m.x,m.y,RADIUS)||!clearSight(zone,origin,m)))return;
  const squad={order:"follow",formation:"triangle",members};
  sectorMaps.set(squad,world);
  return squad;
}

export function squadSummary(s,world=sectorMaps.get(s.squad)){
  const result={recruited:0,down:0,aboard:0,evacuated:0};
  for(const m of s.squad?.members??[]){
    if(!m.recruited||memberLost(s,m))continue;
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
    if(memberLost(s,m)||s.stretcher?.patient===m.id||m.zone!==s.zone||m.aboard||(m.recruited&&m.hp))continue;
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

function spatialTask(world,s,m,order,point,restoring=false){
  const zone=getZone(world,point?.zone??s.zone);
  if(!zone||!s.visited.includes(zone.id)||
    (m.zone!==zone.id&&!nextDoor(world,s,m,zone.id,restoring)))return null;
  let at=point;
  if(order==="guard"){
    const origin=point??s.player;
    if(!Number.isFinite(origin.x)||!Number.isFinite(origin.y))return null;
    at=zone.portals.reduce((best,p)=>!best||distance(origin,p)<distance(origin,best)?p:best,null);
    if(!at||(point&&distance(point,at)>6))return null;
  }
  if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y)||blocked(zone,at.x,at.y,RADIUS))return null;
  return {order,zone:zone.id,x:at.x,y:at.y};
}

// Une consigne individuelle survit aux changements de formation et aux
// ordres destinés au groupe. « Rallier » fait marcher même si le groupe tient.
export function orderMember(world,s,id,order,point){
  if(!ready(s))return "Ordres indisponibles.";
  const m=s.squad.members.find(member=>member.id===id);
  if(!m||!operating(s,m))return "Équipier indisponible.";
  if(carrying(s,m))return "Terminez le portage avant de réaffecter cet équipier.";
  if(order==="group"){
    delete m.task;
    stop(m);
    return m.name+" reprend les ordres du groupe.";
  }
  if(typeof order!=="string"||!Object.hasOwn(independent,order))return "Ordre inconnu.";
  if(m.aboard)return "Faites descendre l’équipier avant de l’affecter.";
  const task=order==="move"||order==="guard"?spatialTask(world,s,m,order,point):{order};
  if(task?.zone&&freightBlocked(s,task.zone,task.x,task.y,RADIUS))return "Déplacez d’abord le fret qui bloque ce point.";
  if(task?.zone&&gridBlocked(s,task.zone,task.x,task.y,RADIUS))return "Réseau inaccessible.";
  if(task?.zone&&incidentBlocked(s,task.zone,task.x,task.y,RADIUS))return "Le capot bloque ce point.";
  if(!task)return order==="guard"?"Choisissez une porte d’un secteur accessible.":"Choisissez un sol libre dans un secteur accessible.";
  stop(m);
  m.task=task;
  return m.name+" · "+independent[order]+".";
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
      if(injured(s,m))m.hp=Math.round(m.maxHp*.6);
      return m.name+" rejoint l’escouade.";
    }
    m.hp=40;
    m.hurt=2;
    moraleAid(s,null,m);
    if(s.morale?.rescue?.target===m.id)s.morale.rescue=null;
    return m.name+" reprend le combat.";
  }
  const order=Object.hasOwn(orders,id);
  if(!order&&id!=="rally"&&!Object.hasOwn(formations,id))return "";
  if(!squad.members.some(m=>m.recruited&&!memberLost(s,m)))return "Recrutez un allié sur l’aire de départ.";
  if(id==="rally"){
    squad.order="follow";
    for(const m of squad.members)if(m.recruited&&!memberLost(s,m)){
      delete m.task;
      stop(m);
    }
    return "Rassemblement de toute l’escouade.";
  }
  if(order)squad.order=id;
  else squad.formation=id;
  for(const m of squad.members)if(operating(s,m)&&!m.task)stop(m);
  return order?orders[id]+".":"Formation · "+formations[id]+".";
}

function ride(m,v){
  stop(m);
  if(m.task?.order==="rally")delete m.task;
  Object.assign(m,{aboard:true,x:v.x,y:v.y,heading:v.heading,zone:v.zone});
}

function canBoard(world,s,m,v){
  const reach=v?.kind==="apc"?8:v?.kind==="dropship"?16:0;
  return !s.dropshipTransfer && !!reach && !assigned(m) && memberOrder(s,m)!=="hold" && m.zone===v.zone && !v.airborne &&
    Math.abs(v.speed)<=.65 && distance(m,v)<=reach && clearSight(getZone(world,v.zone),m,v);
}

// Appelé après la validation de la montée ou de la descente du joueur.
export function squadVehicle(world,s){
  if(!s.squad)return;
  if(s.morale)s.morale.rescue=null;
  const v=s.vehicles[s.seat],zone=getZone(world,s.zone);
  let slot=0;
  for(const m of s.squad.members){
    if(!operating(s,m))continue;
    if(!v&&m.aboard){
      stop(m);
      // Se répartir autour de la sortie validée sans franchir de cloison.
      const unit=1.2/(distance(m,s.player)||1),dx=(s.player.x-m.x)*unit,dy=(s.player.y-m.y)*unit;
      const [along,side]=[[0,-1],[0,1],[1,0],[1,-1],[1,1],[2,0]][slot++];
      const exit={x:s.player.x+dx*along-dy*side,y:s.player.y+dy*along+dx*side};
      const free=passable(s,zone,s.player,exit)&&!s.vehicles.some(other=>other.zone===s.zone&&!other.airborne&&
        vehicleDistance(other,exit.x,exit.y)<RADIUS);
      Object.assign(m,{aboard:false,x:free?exit.x:s.player.x,y:free?exit.y:s.player.y,zone:s.zone,heading:s.player.heading});
    }else if(v&&canBoard(world,s,m,v))ride(m,v);
  }
}

function validTask(world,s,m){
  if(!Object.hasOwn(m,"task"))return true;
  const t=m.task;
  if(!t||!operating(s,m)||typeof t.order!=="string"||!Object.hasOwn(independent,t.order))return false;
  if(!assigned(m))return Object.keys(t).length===1 && (!m.aboard||!["hold","rally"].includes(t.order));
  if(m.aboard||Object.keys(t).length!==4||typeof t.zone!=="string")return false;
  const target=spatialTask(world,s,m,t.order,t,true);
  return !!target&&target.x===t.x&&target.y===t.y;
}

// N’autoriser la reconstruction que pour une sauvegarde antérieure au module.
// Une escouade présente, même ancienne, doit rester cohérente avec sa mission.
export function restoreSquad(world,s,legacy=false){
  const fresh=newSquad(world);
  if(!fresh)return s.squad===undefined;
  if(s.squad===undefined && legacy){s.squad=fresh;return true;}
  const q=s.squad, v=s.vehicles[s.seat];
  if(!q||Object.keys(q).length!==3+Number(Object.hasOwn(q,"ammo"))||typeof q.order!=="string"||typeof q.formation!=="string"||
    !Object.hasOwn(orders,q.order)||!Object.hasOwn(formations,q.formation)||
    !Array.isArray(q.members))return false;
  if(q.members.length===6&&supportsSpecialists(world))fresh.members=squadMembers(world,6);
  if(q.members.length!==fresh.members.length)return false;
  const inRange=(n,cap)=>Number.isFinite(n)&&n>=0&&n<=cap;
  for(const [i,m] of q.members.entries()){
    const original=fresh.members[i], zone=getZone(world,m?.zone);
    if(!zone||!m||Object.keys(m).length!==Object.keys(original).length+Number(Object.hasOwn(m,"task"))||
      m.id!==original.id||m.name!==original.name||m.role!==original.role||
      m.maxHp!==original.maxHp||!inRange(m.hp,m.maxHp)||!Number.isInteger(m.hp)||
      ![m.moving,m.recruited,m.aboard].every(b=>typeof b==="boolean")||
      ![m.heading,m.shotAt,m.aimX,m.aimY].every(Number.isFinite)||m.shotAt>s.time||
      !inRange(m.x,zone.w)||!inRange(m.y,zone.h)||!inRange(m.stride,40)||
      !inRange(m.cooldown,roles[i].cooldown)||!inRange(m.hurt,2)||!inRange(m.repath,.5)||
      !inRange(m.aid,roles[i].aid))return false;
    if((m.recruited&&(memberLost(s,m)||!s.visited.includes(m.zone)))||!validTask(world,s,m))return false;
    if(!m.recruited && Object.keys(original).some(key=>m[key]!==original[key]))return false;
    if(!m.hp&&(m.moving||m.via!==null))return false;
    if(m.aboard){
      const patient=s.stretcher?.phase==="aboard"&&s.stretcher.patient===m.id&&s.medevac?.carrier===v?.kind;
      if((!m.hp&&!patient)||m.moving||m.via!==null||!v||!["apc","dropship"].includes(v.kind)||
        m.zone!==v.zone||m.x!==v.x||m.y!==v.y)return false;
    }else if(blocked(zone,m.x,m.y,RADIUS)||(!memberLost(s,m)&&freightBlocked(s,zone,m.x,m.y,RADIUS)))return false;
    if(m.via!==null&&(!m.via||Object.keys(m.via).length!==2||!inRange(m.via.x,zone.w)||!inRange(m.via.y,zone.h)||
      blocked(zone,m.via.x,m.via.y,RADIUS)||!clearSight(zone,m,m.via)))return false;
  }
  if(Object.hasOwn(q,"ammo")&&!validAmmo(q))return false;
  sectorMaps.set(q,world);
  return true;
}

// Les couloirs et les portes ne sont jamais bloqués par un compagnon.
// On emploie les mêmes solides que le Marine, y compris les cloisons minces.
function crosses(from,to,c,r){
  const dx=to.x-from.x,dy=to.y-from.y;
  const t=Math.max(0,Math.min(1,((c.x-from.x)*dx+(c.y-from.y)*dy)/(dx*dx+dy*dy||1)));
  return (c.x-from.x-dx*t)**2+(c.y-from.y-dy*t)**2<(RADIUS+r)**2;
}

function passable(s,zone,from,to){
  if(s?.grid?.phase==="fault"&&gridCrosses(s,zone,from,to,RADIUS))return false;
  if(blocked(zone,to.x,to.y,RADIUS)||!clearSight(zone,from,to))return false;
  for(const c of s?.freight?.blockers??[])
    if(c.zone===zone.id&&c.state==="waiting"&&crosses(from,to,c,LOADER_LOAD.radius))return false;
  if(s?.incident?.phase==="crisis"&&incidentBlocked(s,zone,INCIDENT.cover.x,INCIDENT.cover.y)&&
    crosses(from,to,INCIDENT.cover,INCIDENT.coverRadius)){
    // Le capot peut se lever sous les pieds d’un équipier. Il doit pouvoir
    // en sortir en s’éloignant du centre sans invalider la sauvegarde.
    if(!incidentBlocked(s,zone,from.x,from.y,RADIUS)||distance(to,INCIDENT.cover)<=distance(from,INCIDENT.cover))
      return false;
  }
  const scale=RADIUS/(distance(from,to)||1);
  const x=(to.y-from.y)*scale,y=(from.x-to.x)*scale;
  return clearSight(zone,{x:from.x+x,y:from.y+y},{x:to.x+x,y:to.y+y})&&
    clearSight(zone,{x:from.x-x,y:from.y-y},{x:to.x-x,y:to.y-y});
}

function projected(from,to,step){
  const k=Math.min(1,step/(distance(from,to)||1));
  return {x:from.x+(to.x-from.x)*k,y:from.y+(to.y-from.y)*k};
}

// Devant une grande façade, chercher d’abord les angles qui permettent de
// la contourner. Un graphe local de visibilité suffit, sans grille de surface.
function aroundBuildings(s,zone,m,target){
  const walls=[];
  for(const [x,y,w,h] of zone.walls){
    const d=Math.hypot(Math.max(0,x-m.x,m.x-x-w),Math.max(0,y-m.y,m.y-y-h));
    if(d<120)walls.push({x,y,w,h,d});
  }
  const corners=[];
  for(const {x,y,w,h} of walls.sort((a,b)=>a.d-b.d).slice(0,24)){
    for(const a of [x-.65,x+w+.65])for(const b of [y-.65,y+h+.65]){
      if(!blocked(zone,a,b,RADIUS)&&Math.hypot(m.x-a,m.y-b)>.1)
        corners.push({x:a,y:b,cost:Infinity,score:Infinity});
    }
  }
  let here={x:m.x,y:m.y,cost:0};
  while(here){
    here.done=true;
    if(here.first&&passable(s,zone,here,projected(here,target,90)))return here.first;
    let next;
    for(const corner of corners){
      if(corner.done)continue;
      const cost=here.cost+distance(here,corner);
      if(cost<corner.cost&&passable(s,zone,here,corner)){
        corner.cost=cost;
        corner.score=cost+distance(corner,target);
        corner.first=here.first??{x:corner.x,y:corner.y};
      }
      if(corner.score<(next?.score??Infinity))next=corner;
    }
    here=next;
  }
  return null;
}

// Recherche locale bornée. Évite de quadriller les 12 km² de la surface.
// Seul le premier virage en vue est conservé, y compris dans une sauvegarde.
function bypass(s,zone,m,target,ahead){
  if(zone.exterior&&!passable(null,zone,m,ahead)){
    const corner=aroundBuildings(s,zone,m,target);
    if(corner)return corner;
  }
  const open=[{x:m.x,y:m.y,i:0,j:0,cost:0,score:0}],seen=new Set(["0,0"]);
  for(let n=0;n<360&&open.length;n++){
    let first=0;
    for(let i=1;i<open.length;i++)if(open[i].score<open[first].score)first=i;
    const here=open.splice(first,1)[0];
    if(here.parent && passable(s,zone,here,projected(here,target,10))){
      let point=here;
      while(point.parent && !passable(s,zone,m,point))point=point.parent;
      return {x:point.x,y:point.y};
    }
    for(const [di,dj] of [[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const i=here.i+di,j=here.j+dj,key=i+","+j;
      if(seen.has(key))continue;
      const next={x:m.x+i*.8,y:m.y+j*.8,i,j,parent:here};
      if(!passable(s,zone,here,next))continue;
      next.cost=here.cost+distance(here,next);
      next.score=next.cost+distance(next,target);
      seen.add(key);
      open.push(next);
    }
  }
  return null;
}

export function walk(zone,m,target,speed,dt,s){
  m.moving=false;
  if(distance(m,target)<.1){stop(m);return;}
  const corner=m.via&&distance(m,m.via)<.08;
  if(corner)m.via=null;
  // Au virage, regarder plus loin que le pas suivant pour ne pas osciller
  // entre la dernière arête et la direction du point d’arrivée.
  const ahead=projected(m,target,corner?10:1);
  if(!m.via&&!passable(s,zone,m,ahead)){
    if(m.repath)return;
    m.via=bypass(s,zone,m,target,ahead);
    if(!m.via){m.repath=.5;return;}
  }
  const pos=projected(m,m.via??target,speed*dt);
  if(!passable(s,zone,m,pos)){m.via=null;return;}
  const d=distance(m,pos);
  m.heading=Math.atan2(pos.y-m.y,pos.x-m.x);
  m.moving=d>.0001;
  m.stride=(m.stride+d*22)%40;
  m.x=pos.x;m.y=pos.y;
}

function formationPoint(zone,s,index,vehicle,order,rally=false){
  const {formation}=s.squad,p=vehicle??s.player;
  // À l’extraction la couronne garde son orientation, même si le joueur
  // pivote sans cesse pour contrôler les alentours.
  if(rally){
    const angle=index*Math.PI/3;
    const slot={x:p.x+1.75*Math.cos(angle),y:p.y+1.75*Math.sin(angle)};
    if(passable(s,zone,p,slot))return slot;
  }
  const heading=vehicle?vehicle.heading:p.travelHeading;
  const c=Math.cos(heading),d=Math.sin(heading);
  // Le chargeur est monoplace. Garder la formation derrière son châssis
  // plutôt que marcher sur les pinces ou au centre du véhicule.
  const rear=vehicle?VEHICLE_TYPES[vehicle.kind].length/2:0;
  const point=(depth,side=0)=>({x:p.x+c*(depth-rear)-d*side,y:p.y+d*(depth-rear)+c*side});
  const direction=!vehicle&&order==="cover"?1:-1;
  const expanded=s.squad.members.length===6;
  const column=point(direction*(1.15+index*(expanded?1.05:1.25)));
  const lane=[0,-1.55,1.55,-3.1,0,3.1][index];
  const wanted=order==="retreat"?point(index<3?-.85:-1.9,[0,-1,1][index%3]):
    formation==="file"?column:formation==="line"?point(direction*1.55,expanded?(index-2.5)*1.5:lane):
    point(direction*(index===0?1.55:index<3?2.9:4.25),lane);
  if(passable(s,zone,p,wanted))return wanted;
  return passable(s,zone,p,column)?column:vehicle?null:p;
}

// Ne prendre que des passages déjà accessibles au joueur. Parmi plusieurs
// sorties vers un même secteur, privilégier la porte la plus proche.
export function nextDoor(world,s,m,targetZone=s.zone,restoring=false){
  if(m.zone===targetZone)return null;
  const queue=[{id:m.zone}],seen=new Set([m.zone]);
  for(let i=0;i<queue.length;i++){
    const {id,first}=queue[i];
    let doors=getZone(world,id).portals;
    if(!first)doors=[...doors].sort((a,b)=>distance(m,a)-distance(m,b));
    for(const door of doors){
      if(seen.has(door.to)||!s.visited.includes(door.to)||(!restoring&&(doorSealed(s,id,door)||colonyDoorClosed(s,id,door)))||
        (door.requires!==undefined&&!s.checked.includes(door.requires)))continue;
      const dest=getZone(world,door.to);
      if(!dest||blocked(dest,door.exitX,door.exitY,RADIUS)||freightBlocked(s,dest,door.exitX,door.exitY,RADIUS))continue;
      if(door.to===targetZone)return first??door;
      seen.add(door.to);
      queue.push({id:door.to,first:first??door});
    }
  }
  return null;
}

// Les affectations communes gardent des places distinctes. Les gardes se
// postent hors du seuil pour ne masquer ni le repère ni les autres équipiers.
function post(zone,s,m){
  const at=m.task, guard=at.order==="guard";
  let prior=0;
  for(const other of s.squad.members){
    if(other===m)break;
    if(operating(s,other)&&assigned(other)&&other.task.zone===at.zone&&distance(at,other.task)<.5)prior++;
  }
  // Une bobine peut être posée après l’ordre. Patienter à côté du point
  // maintient la consigne et permet de le rejoindre dès qu’il est dégagé.
  const occupied=freightBlocked(s,zone,at.x,at.y,RADIUS)||incidentBlocked(s,zone,at.x,at.y,RADIUS);
  if(!guard&&!prior&&!occupied)return at;
  let slot=guard||occupied?prior:prior-1;
  for(const [x,y] of [[0,-1],[-1,0],[1,0],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]){
    const place={x:at.x+x*1.3,y:at.y+y*1.3};
    if(!freightBlocked(s,zone,place.x,place.y,RADIUS)&&!incidentBlocked(s,zone,place.x,place.y,RADIUS)&&
      passable(occupied?null:s,zone,at,place)&&slot--===0)return place;
  }
  return at;
}

// En posture Entraide, seuls les soignants libres de suivre peuvent se
// rapprocher. Ils restent dans le secteur et en vue de la personne blessée.
function aidTarget(s,zone,m){
  if(m.aid||s.morale?.stance!=="support"||m.zone!==s.zone||s.seat!==-1||
    (m.role!=="medic"&&m.role!=="synthetic"))return;
  const medic=m.role==="medic";
  let best,score=Infinity;
  for(const a of s.squad.members){
    if(a===m||a.aboard||!a.recruited||a.zone!==m.zone||memberLost(s,a)||s.stretcher?.patient===a.id)continue;
    if(medic?(!a.hp||a.hp>=a.maxHp*.6):a.hp>0)continue;
    const d=distance(m,a);
    if(d>12||!clearSight(zone,m,a))continue;
    const priority=medic?a.hp/a.maxHp:d;
    if(priority<score){score=priority;best=a;}
  }
  return best;
}

// Dernier recours sur la plateforme. Un seul volontaire en Suivre à la fois,
// au plus une relève de ce type par blessé et par sortie. Ni garde détourné,
// ni téléportation, ni réanimation à distance. Le joueur et Orin restent libres
// d’intervenir avant lui, avec davantage de PV rendus.
function rescueParty(s,zone,rally){
  const a=s.morale;
  if(!a)return;
  if(!rally||s.stretcher?.patient){a.rescue=null;return;}
  const team=s.squad.members;
  const volunteer=m=>operating(s,m)&&!m.aboard&&m.zone===s.zone&&memberOrder(s,m)==="follow";
  const fallen=m=>m.recruited&&!memberLost(s,m)&&!m.hp&&m.zone===s.zone&&!a.saved.includes(m.id)&&
    distance(m,s.player)<=35;
  const r=a.rescue;
  if(r){
    const helper=team.find(m=>m.id===r.helper),target=team.find(m=>m.id===r.target);
    if(volunteer(helper)&&fallen(target))return {helper,target};
    a.rescue=null;
  }
  let best,score=Infinity;
  for(const target of team){
    if(!fallen(target))continue;
    for(const helper of team){
      if(!volunteer(helper))continue;
      const d=distance(helper,target);
      if(d>=score||!clearSight(zone,helper,target))continue;
      best={helper,target};score=d;
    }
  }
  if(best){
    a.rescue={helper:best.helper.id,target:best.target.id,elapsed:0};
    stop(best.helper);
  }
  return best;
}

function recover(s,zone,party,dt){
  const {helper,target}=party,r=s.morale.rescue;
  if(!helper.hp||target.hp){s.morale.rescue=null;return;}
  if(distance(helper,target)>1.4||!clearSight(zone,helper,target)){r.elapsed=0;return;}
  stop(helper);
  if((r.elapsed+=dt)<1.5-1e-9)return;
  target.hp=20;target.hurt=2;
  s.morale.saved.push(target.id);
  s.morale.rescue=null;
  helped(s,helper,target);
  signalField(s,"radio",target.x,target.y);
}

function follow(world,s,m,index,dt,rally,party){
  const v=s.vehicles[s.seat],zone=getZone(world,m.zone);
  if(m.aboard){ride(m,v);return;}
  let order=memberOrder(s,m);
  const targetZone=assigned(m)?m.task.zone:s.zone;
  if(order==="rally"&&!v&&m.zone===s.zone&&distance(m,s.player)<1.8&&clearSight(zone,m,s.player)){
    delete m.task;
    stop(m);
    order=s.squad.order;
  }
  if(order==="hold"){stop(m);return;}
  const haste=order==="retreat"||order==="rally"||rally&&!assigned(m);
  const catchUp=m.zone!==targetZone||distance(m,s.player)>6;
  const speed=(haste||catchUp&&m.role==="pilot"?9:catchUp?8:7)*(injured(s,m)?.75:1);
  if(m.zone!==targetZone){
    const portal=nextDoor(world,s,m,targetZone);
    if(!portal){stop(m);return;}
    if(distance(m,portal)>1||!clearSight(zone,m,portal))walk(zone,m,portal,speed,dt,s);
    else{
      stop(m);
      Object.assign(m,{zone:portal.to,x:portal.exitX,y:portal.exitY,shotAt:-100});
    }
  }else if(assigned(m)){
    walk(zone,m,post(zone,s,m),speed,dt,s);
    if(!m.moving&&order==="guard")m.heading=Math.atan2(m.task.y-m.y,m.task.x-m.x);
  }else if(v&&canBoard(world,s,m,v))ride(m,v);
  else if(v&&v.kind!=="loader"&&!v.airborne&&Math.abs(v.speed)<=.65){
    // Les derniers rangs d’une équipe de six peuvent être au-delà du rayon
    // d’embarquement. Approcher le transport au lieu de rester en formation.
    walk(zone,m,v,speed,dt,s);
  }else{
    const patient=party?.helper===m?party.target:!rally&&order==="follow"?aidTarget(s,zone,m):null;
    const goal=patient??(order==="rally"&&!v?s.player:formationPoint(zone,s,index,v,order,rally));
    if(patient&&distance(m,patient)<=1.4&&clearSight(zone,m,patient)){stop(m);return;}
    if(goal)walk(zone,m,goal,speed,dt,s);
    else stop(m);
  }
}

function engage(s,zone,m,role,contacts,mate){
  const order=memberOrder(s,m);
  const clip=magazine(s,m);
  const cover=mate?.hp&&mate.zone===m.zone&&!mate.aboard&&magazine(s,mate).reload>0;
  const guard=order==="guard"&&m.task.zone===m.zone&&distance(m,m.task)<=2;
  const state=moraleState(s,m);
  const reach=s.morale?.stance==="quiet"?5:
    (role.range+(veteran(s,m)&&m.role==="scout"?7:0))*(state==="strained"?.75:1);
  let nearest=null, range=Infinity, priority=Infinity;
  for(const contact of contacts){
    const e=contact.enemy;
    if(e.hp<=0)continue;
    const d=distance(m,e);
    if(d>reach)continue;
    // Un contact au corps à corps l’emporte toujours sur un intrus au seuil.
    const priorityTarget=cover&&distance(e,mate)<3.5||m.role==="marine"&&distance(e,s.player)<3.5||m.role==="scout"&&e.kind==="hugger";
    const threat=d<1.15?d-2:guard?distance(m.task,e):priorityTarget?d*.5:d;
    if(threat>priority||!clearSight(zone,m,e))continue;
    priority=threat;
    nearest=contact;
    range=d;
  }
  if(!nearest)return;
  const e=nearest.enemy, bond=bondStatus(s,m);
  if(!m.hurt&&range<1.15&&!defenseShields(s,zone,m,e)){
    const harm=e.kind==="elite"?18:e.kind==="hugger"?6:10;
    const taken=record(s,m)?.specialty==="survivor"?Math.round(harm*.75):harm;
    m.hp=Math.max(0,m.hp-taken+(bond.active?1:0));
    m.hurt=.8;
    moraleHit(s,zone,m);
    if(!m.hp){stop(m);delete m.task;return;}
  }
  if(m.cooldown||order==="retreat"||order==="rally"||carrying(s,m))return;
  // Garder la dernière salve en couverture, sauf danger immédiat.
  if(clip&&(!clip.left||cover&&clip.left===1&&range>3.5&&distance(e,mate)>3.5&&distance(e,s.player)>3.5))return;
  m.heading=Math.atan2(e.y-m.y,e.x-m.x);
  m.aimX=e.x;m.aimY=e.y;m.shotAt=s.time;
  m.cooldown=role.cooldown*(order==="cover"?.78:1)*(veteran(s,m)&&m.role==="marine"?.75:1)*
    (bond.active&&bond.score>=60?.9:1)*(state==="inspired"&&bond.active?.95:1);
  if(clip){
    if(cover)m.cooldown*=.8;
    spendBurst(m,clip);
  }else recordCrewShot(m);
  damageWorldContact(s,nearest,injured(s,m)?Math.round(role.damage*.75):role.damage,{from:m,weapon:m.role==="marine"?"weapon_m41a":"weapon_pistol"});
}

function tend(s,zone,medic){
  if(!operating(s,medic)||medic.aboard||medic.zone!==s.zone||medic.aid||carrying(s,medic))return;
  const dose=veteran(s,medic)?12:8;
  const near=target=>distance(medic,target)<=4&&clearSight(zone,medic,target);
  if(s.seat===-1&&s.hp>0&&s.hp<100&&near(s.player)){
    s.hp=Math.min(100,s.hp+dose);
    moraleAid(s,medic,null);
  }
  else{
    const ally=s.squad.members.filter(m=>operating(s,m)&&!m.aboard&&m.hp<m.maxHp&&m.zone===s.zone&&near(m))
      .sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
    if(!ally)return;
    ally.hp=Math.min(ally.maxHp,ally.hp+dose);
    helped(s,medic,ally);
  }
  medic.aid=18;
}

export function stepSquad(world,s,dt){
  if(!ready(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  const tactical=s.squad.ammo?.active;
  if(tactical)stepAmmo(world,s,dt);
  if(!s.squad.members.some(m=>operating(s,m)))return;
  const zone=getZone(world,s.zone);
  const contacts=[...worldContacts(s)].filter(({enemy:e})=>e.zone===s.zone&&e.hp>0);
  const rally=!!s.morale&&s.seat===-1&&s.zone===world.extraction.zone&&distance(s.player,world.extraction)<=8&&
    (s.horde?s.horde.hold>0:s.career?careerReady(s):s.checked.length===world.objectives.length);
  const party=rescueParty(s,zone,rally);
  const mates=tactical&&contacts.length?fireTeams(s,zone):null;
  let index=0;
  for(const [i,m] of s.squad.members.entries()){
    if(!operating(s,m))continue;
    const transferring=s.dropshipTransfer?.riders.some(r=>r.group==="squad"&&r.id===m.id);
    if(transferring)m.moving=false;
    for(const k of ["hurt","cooldown","aid","repath"])m[k]=Math.max(0,m[k]-dt);
    if(m.aid&&s.morale?.stance==="support"&&(m.role==="medic"||m.role==="synthetic"))
      m.aid=Math.max(0,m.aid-.25*dt);
    if(!carrying(s,m)&&!transferring){
      follow(world,s,m,index,dt,rally,party);
      if(!assigned(m)&&memberOrder(s,m)!=="hold")index++;
    }
    if(!m.aboard&&m.zone===s.zone)engage(s,zone,m,roles[i],contacts,mates?.get(m));
  }
  tend(s,zone,s.squad.members[1]);
  if(s.squad.members.length===6)specialistAid(s,zone);
  if(party)recover(s,zone,party,dt);
  advanceBonds(s,zone,dt);
  stepMorale(s,zone,contacts,dt);
}
