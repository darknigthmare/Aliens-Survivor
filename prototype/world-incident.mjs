// ORI — poste de secours de la piste est de Hadley. Temps de simulation en
// secondes, distances en mètres. L'appel reste volontaire dans les trois modes.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {walk} from "./world-squad.mjs";
import {signalField} from "./field-cues.mjs";
import {packNoise} from "./world-pack.mjs";

const ZONE="lv426",REACH=2.8,LOSS=16;
const point=(x,y)=>Object.freeze({zone:ZONE,x,y});
export const INCIDENT=Object.freeze({
  alert:point(1037,477),vent:point(1044,477),valve:point(1044,482),
  fire:point(1053,477),foam:point(1053,482),cover:point(1046,472),
  power:point(1054,472),lift:point(1061,477),shelter:point(1037,485),
  coverRadius:.9,ventRadius:4.25,liftTime:6
});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const eligible=w=>(w.id==="hadley"||w.id==="hadley-horde")&&w.start?.zone===ZONE;
export const incidentAvailable=s=>!!s.incident&&(!s.career||s.career.stage===3);
export const incidentReady=s=>s.incident?.phase==="clear"&&s.incident.saved>0;
export const survivors=i=>3-Math.floor((i.exposure+1e-8)/LOSS);
export const fireRadius=i=>2.3+Math.min(1.9,i.exposure*.12);
const active=s=>incidentAvailable(s)&&s.result==="playing"&&
  !s.horde?.offers.length&&!s.horde?.rewards.pending;

export function newIncident(world){
  if(eligible(world))return {phase:"idle",sealed:false,extinguished:false,broken:false,powered:false,
    exposure:0,remaining:0,people:[],saved:0};
}

// Le capot se soulève au déclenchement. Tant qu’un engin est garé au même
// endroit, il doit toujours pouvoir repartir. Seuls les piétons le heurtent.
export function incidentBlocked(s,zone,x,y,r=.43){
  const i=s.incident;
  return i?.phase==="crisis"&&!i.broken&&(zone?.id??zone)===ZONE&&
    (x-INCIDENT.cover.x)**2+(y-INCIDENT.cover.y)**2<(INCIDENT.coverRadius+r)**2;
}

function occupant(index,count){
  return {x:INCIDENT.lift.x-1.6,y:INCIDENT.lift.y+(index-(count-1)/2)*1.1,
    heading:Math.PI,stride:0,moving:false,via:null,repath:0};
}
// Une bobine déposée avant la panne peut déjà occuper la sortie. Essayer
// l'autre bord de la cabine avant de demander au joueur de déplacer le fret.
function disembark(s,count){
  const people=Array.from({length:count},(_,n)=>occupant(n,count));
  for(const p of people){
    const x=[-1.6,-.5,.6,1.7].map(dx=>INCIDENT.lift.x+dx)
      .find(x=>!freightBlocked(s,ZONE,x,p.y,.34));
    if(x===undefined)return null;
    p.x=x;
  }
  return people;
}
const exact=(obj,keys)=>!!obj&&typeof obj==="object"&&!Array.isArray(obj)&&
  Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const range=(n,cap)=>Number.isFinite(n)&&n>=0&&n<=cap;
const safePoint=(z,p)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&!blocked(z,p.x,p.y,.34);
function validOccupant(zone,p){
  return exact(p,Object.keys(occupant(0,1)))&&safePoint(zone,p)&&Number.isFinite(p.heading)&&
    typeof p.moving==="boolean"&&range(p.stride,40)&&p.stride<40&&range(p.repath,.5)&&
    (p.via===null||(exact(p.via,["x","y"])&&safePoint(zone,p.via)&&clearSight(zone,p,p.via)));
}

export function restoreIncident(world,s,legacy){
  if(!eligible(world))return !Object.hasOwn(s,"incident");
  if(legacy){
    if(Object.hasOwn(s,"incident"))return false;
    s.incident=newIncident(world);
  }
  const i=s.incident,zone=getZone(world,ZONE);
  if(!zone||!exact(i,Object.keys(newIncident(world)))||
     ![i.sealed,i.extinguished,i.broken,i.powered].every(v=>typeof v==="boolean")||
     !["idle","crisis","rising","arrived","escort","clear"].includes(i.phase)||
     !range(i.exposure,2*LOSS)||!range(i.remaining,INCIDENT.liftTime)||
     !Array.isArray(i.people)||!Number.isInteger(i.saved))return false;
  const count=survivors(i);
  if(i.people.length!==(i.phase==="escort"?count:0)||
     !i.people.every(p=>validOccupant(zone,p)&&!freightBlocked(s,zone,p.x,p.y,.34))||
     i.saved!==(i.phase==="clear"?count:0)||(i.remaining>0)!==(i.phase==="rising"))return false;
  if(i.phase==="idle")return !i.sealed&&!i.extinguished&&!i.broken&&!i.powered&&!i.exposure;
  if(!incidentAvailable(s)||(!i.powered&&i.phase!=="crisis"))return false;
  return !i.powered||(i.broken&&i.sealed&&i.extinguished);
}

const actions={
  alert:"Intervenir sur la piste est",valve:"Isoler la fuite",foam:"Éteindre le feu",
  cover:"Briser le capot",power:"Rétablir le courant",call:"Rappeler l’ascenseur",
  open:"Ouvrir la cabine",shelter:"Évacuer le groupe"
};
const station=id=>id==="call"||id==="open"?INCIDENT.lift:INCIDENT[id];
const gathered=i=>i.people.every(p=>distance(p,INCIDENT.shelter)<=5);
function tasks(i){
  switch(i.phase){
    case "idle":return ["alert"];
    case "crisis":{
      const todo=[];
      if(!i.sealed)todo.push("valve");
      if(!i.extinguished)todo.push("foam");
      if(!i.broken)todo.push("cover");
      if(!todo.length)todo.push(i.powered?"call":"power");
      return todo;
    }
    case "arrived":return ["open"];
    case "escort":return ["shelter"];
    default:return [];
  }
}

export function incidentGoal(s){
  if(!incidentAvailable(s)||incidentReady(s))return null;
  const i=s.incident,id=tasks(i)[0];
  if(i.phase==="rising")return {...INCIDENT.lift,route:"incident",label:"Ascenseur · "+Math.ceil(i.remaining)+" s"};
  const at=station(id);
  // Le guidage aboutit devant la tôle, jamais au milieu d’un obstacle.
  return {...at,x:at.x+(id==="cover"?2:0),route:"incident",label:actions[id]};
}

export function nearbyIncident(world,s){
  if(!active(s)||s.zone!==ZONE||s.seat!==-1)return null;
  for(const id of tasks(s.incident)){
    const at=station(id),d=distance(s.player,at);
    if(d<=REACH&&clearSight(getZone(world,ZONE),s.player,at))
      return {...at,d,label:actions[id],type:"incident",id};
  }
  return null;
}

export function incidentStatus(s){
  if(!incidentAvailable(s)||s.zone!==ZONE)return null;
  const i=s.incident;
  if(i.phase==="idle"&&!s.career&&distance(s.player,INCIDENT.alert)>REACH)return null;
  if(i.phase==="clear")return distance(s.player,INCIDENT.shelter)<8?
    {title:"Piste évacuée",hint:i.saved+"/3 à l’abri",danger:false}:null;
  const goal=incidentGoal(s),n=survivors(i);
  const rate=exposureRate(i);
  if(rate&&i.phase==="crisis"){
    const left=Math.ceil((LOSS*(4-n)-i.exposure)/rate-1e-8);
    return {title:"Cabine · "+n+"/3",hint:goal.label+(n>1?" · Perte dans "+left+" s":""),danger:true};
  }
  if(i.phase==="escort")return {title:"Escorte · "+n+"/3",danger:false,hint:
    s.seat>=0?"Descendre pour guider le groupe":gathered(i)?actions.shelter:"Rejoindre l’abri à pied"};
  const title=i.phase==="idle"?"SOS · Piste est":i.powered?"Cabine · "+n+"/3":"Panne de courant";
  return {title,hint:goal.label,danger:false};
}

export function interactIncident(world,s){
  const action=nearbyIncident(world,s);
  if(!action)return "";
  const i=s.incident;
  let cue="confirm",message;
  switch(action.id){
    case "alert":
      i.phase="crisis";cue="incidentAlarm";message="Fuite et incendie · Trois personnes bloquées en cabine.";break;
    case "valve":
      i.sealed=true;cue="door";message="Fuite isolée.";break;
    case "foam":
      i.extinguished=true;message="Incendie maîtrisé.";break;
    case "cover":
      i.broken=true;cue="metal";message="Capot brisé · Accès au relais dégagé.";break;
    case "power":
      i.powered=true;cue="power";message="Courant rétabli · Rappelez la cabine.";break;
    case "call":
      i.phase="rising";i.remaining=INCIDENT.liftTime;cue="door";message="Remontée de la cabine · 6 s.";break;
    case "open":{
      const people=disembark(s,survivors(i));
      if(!people)return "Déplacez les bobines devant la cabine.";
      i.phase="escort";i.people=people;cue="door";
      message="Cabine ouverte · Guidez le groupe à pied.";break;
    }
    case "shelter":
      if(!gathered(i))return "Attendez les sinistrés à l’abri.";
      i.saved=i.people.length;i.people=[];i.phase="clear";cue="sectorClear";
      message="Secteur évacué · "+i.saved+"/3 à l’abri.";break;
  }
  signalField(s,cue,action.x,action.y);
  packNoise(s,action,action.id==="cover"?76:40);
  return message;
}

// Chaque danger non maîtrisé consomme la moitié du temps de survie. La
// dernière personne reste protégée par la réserve d’air de la cabine.
const exposureRate=i=>(Number(!i.sealed)+Number(!i.extinguished))/2;
function danger(zone,s,i,dt){
  const before=survivors(i);
  i.exposure=Math.min(2*LOSS,i.exposure+dt*exposureRate(i));
  if(survivors(i)<before)signalField(s,"alarm",INCIDENT.lift.x,INCIDENT.lift.y);
  if(s.zone!==ZONE||s.seat!==-1)return;
  const p=s.player,d=distance(p,INCIDENT.vent);
  const leak=!i.sealed&&d<INCIDENT.ventRadius;
  const burn=!i.extinguished&&distance(p,INCIDENT.fire)<fireRadius(i);
  if(leak&&d>.01){
    const pull=Math.min(1,dt*1.65/d);
    const x=p.x+(INCIDENT.vent.x-p.x)*pull,y=p.y+(INCIDENT.vent.y-p.y)*pull;
    if(!blocked(zone,x,y)&&!freightBlocked(s,zone,x,y,.43)&&!incidentBlocked(s,zone,x,y)){
      p.x=x;p.y=y;
    }
  }
  if((leak||burn)&&!s.hurt){
    s.hp=Math.max(0,s.hp-(burn?9:5));s.hurt=.8;
    signalField(s,"alarm",p.x,p.y);
    if(!s.hp){s.result="lost";if(s.horde)s.horde.hold=0;}
  }
}

function guide(zone,s,i,dt){
  const p=s.player,ready=s.zone===ZONE&&s.seat<0;
  const near=distance(p,INCIDENT.shelter)<=REACH;
  for(const [k,m] of i.people.entries()){
    m.repath=Math.max(0,m.repath-dt);
    if(!ready){m.moving=false;continue;}
    const side=(k-(i.people.length-1)/2)*1.45,a=p.travelHeading;
    const target=near?{x:INCIDENT.shelter.x+1.6,y:INCIDENT.shelter.y+side}:
      {x:p.x-1.8*Math.cos(a)-side*Math.sin(a),y:p.y-1.8*Math.sin(a)+side*Math.cos(a)};
    if(blocked(zone,target.x,target.y,.34)||freightBlocked(s,zone,target.x,target.y,.34))
      Object.assign(target,{x:p.x,y:p.y});
    walk(zone,m,target,near?5.5:distance(p,m)>5?6.6:4.7,dt,s);
  }
}

export function stepIncident(world,s,dt){
  if(!active(s)||!Number.isFinite(dt)||dt<=0)return;
  const i=s.incident;
  if(i.phase==="crisis")danger(getZone(world,ZONE),s,i,dt);
  if(i.phase==="rising"){
    i.remaining-=dt;
    if(i.remaining<=1e-8){
      i.remaining=0;i.phase="arrived";
      signalField(s,"liftReady",INCIDENT.lift.x,INCIDENT.lift.y);
    }
  }
  if(i.phase==="escort")guide(getZone(world,ZONE),s,i,dt);
}
