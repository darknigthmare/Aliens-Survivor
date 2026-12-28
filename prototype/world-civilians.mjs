// Sauvetages facultatifs ORI. Les balises, les personnes et les abris n’ajoutent
// aucune collision, aucun combattant et aucune condition aux objectifs principaux.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {walk,nextDoor} from "./world-squad.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {signalField} from "./field-cues.mjs";
import {defenseShields} from "./world-defense.mjs";

export const RESCUE=Object.freeze({reach:2.8,shelter:5,hp:48});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const point=(zone,x,y)=>({zone,x,y});
const person=(id,name,beacon,position,hint)=>({id,name,beacon,position,hint});
const lv=(x,y)=>point("lv426",x,y);
const hadley={shelter:lv(1021,434),cases:[
  person("mina","Mina",lv(1016,447),lv(1031,447),"Mina attend 15 m à l’est, au bord de la piste."),
  person("ivo","Ivo",lv(1019,492),point("traffic",12,14),"Ivo s’est réfugié dans la tour de contrôle, à l’ouest de la console.")
]};
const plans={hadley,"hadley-horde":hadley,
  fury161:{shelter:point("fury-coast",119,97),cases:[
    person("elio","Elio",point("fury-coast",101,95),point("fury-coast",151,94),"Elio suit la piste des derricks, 50 m à l’est.")
  ]},
  planet4:{shelter:point("p4-valley",109,126),cases:[
    person("sora","Sora",point("p4-valley",117,134),point("p4-valley",151,118),"Sora attend près des blés, au nord-est de la balise.")
  ]}
};
const planFor=world=>Object.hasOwn(plans,world.id)?plans[world.id]:null;
export function newCivilians(world){
  const plan=planFor(world);
  if(!plan||world.start.zone!==plan.shelter.zone||world.unarmed||world.survey||
    !world.vehicles.some(v=>v.zone===world.start.zone&&(v.kind==="apc"||v.kind==="dropship")))return;
  for(const p of [plan.shelter,...plan.cases.flatMap(c=>[c.beacon,c.position])]){
    const z=getZone(world,p.zone);
    if(!z||blocked(z,p.x,p.y,.34))return;
  }
  return plan.cases.map(({id,name,position})=>({id,name,...position,state:"missing",
    hp:RESCUE.hp,maxHp:RESCUE.hp,hurt:0,aboard:false,moving:false,heading:0,stride:0,via:null,repath:0}));
}

export function civilianSummary(s){
  const t={total:0,found:0,escorted:0,down:0,aboard:0,evacuated:0};
  for(const c of s.civilians??[]){
    t.total++;
    if(c.state!=="missing")t.found++;
    if(c.aboard)t.aboard++;
    if(c.state==="escorted"||c.state==="down"||c.state==="evacuated")t[c.state]++;
  }
  return t;
}

// L’indice seul est exposé au navigateur avant sa lecture. Même l’itinéraire
// calculé depuis un secteur différent reste dirigé vers la balise.
export function civilianPoints(world,s){
  if(!s.civilians)return [];
  const plan=planFor(world),points=[];
  for(const [i,c] of s.civilians.entries()){
    if(c.state==="evacuated"||c.aboard)continue;
    const clue=c.state==="missing",p=clue?plan.cases[i].beacon:c;
    const label=clue?"Balise de ":c.state==="down"?"Relever ":c.state==="escorted"?"Escorte de ":"Secourir ";
    points.push({x:p.x,y:p.y,zone:p.zone,route:"civilian-"+c.id,state:c.state,name:c.name,label:label+c.name});
  }
  if(s.civilians.some(c=>c.state!=="evacuated"))
    points.push({...plan.shelter,route:"shelter",label:"Abri des civils"});
  return points;
}

export function civilianTarget(world,s){
  const points=civilianPoints(world,s);
  const v=s.vehicles[s.seat];
  // Ne pas guider un pilote vers un abri vide s’il a laissé son escorte au sol.
  const left=v&&points.find(p=>p.state==="escorted"&&(v.airborne||p.zone!==s.zone||distance(v,p)>36));
  return points.find(p=>p.state==="down")??
    (left?{...left,label:"Rejoindre "+left.name}:null)??
    (s.civilians?.some(c=>c.state==="escorted")?points.find(p=>p.route==="shelter"):null)??
    points.find(p=>p.state==="located")??points[0]??null;
}

function stop(c){
  c.moving=false;c.via=null;c.repath=0;
}

export function nearbyCivilian(world,s){
  if(!s.civilians||s.result!=="playing"||s.seat!==-1||hordeChoosing(s))return;
  const {shelter,cases}=planFor(world),zone=getZone(world,s.zone),p=s.player;
  let choice;
  for(const [i,c] of s.civilians.entries()){
    if(c.state==="evacuated"||c.aboard)continue;
    const escort=c.state==="escorted",clue=c.state==="missing";
    const at=clue?cases[i].beacon:escort?shelter:c;
    if(at.zone!==s.zone)continue;
    const d=distance(p,at);
    if(d>RESCUE.reach||!clearSight(zone,p,at))continue;
    if(escort&&(c.zone!==s.zone||distance(c,shelter)>RESCUE.shelter||
      !clearSight(zone,p,c)||!clearSight(zone,shelter,c)))continue;
    const priority=c.state==="down"?0:escort?1:2;
    if(choice&&(priority>choice.priority||(priority===choice.priority&&d>=choice.d)))continue;
    const verb=clue?"Lire la balise de ":escort?"Évacuer ":c.state==="down"?"Relever ":"Secourir ";
    choice={type:"civilian",x:at.x,y:at.y,zone:at.zone,d,priority,i,label:verb+c.name};
  }
  return choice;
}
export function interactCivilian(world,s){
  const action=nearbyCivilian(world,s);
  if(!action)return "";
  const c=s.civilians[action.i],plan=planFor(world);
  if(c.state==="missing"){
    c.state="located";
    signalField(s,"radio",action.x,action.y);
    return plan.cases[action.i].hint;
  }
  if(c.state==="escorted"){
    Object.assign(c,plan.shelter,{state:"evacuated",heading:0,stride:0,hurt:0});
    stop(c);signalField(s,"power",c.x,c.y);
    return c.name+" à l’abri · évacuation confirmée.";
  }
  if(c.state==="down"){c.hp=RESCUE.hp/2;c.hurt=2;}
  c.state="escorted";signalField(s,"radio",c.x,c.y);
  return c.name+" vous suit. Rejoignez l’abri des civils.";
}

function boardable(c,v,zone,s){
  const reach=v?.kind==="apc"?8:v?.kind==="dropship"?16:0;
  return !s?.dropshipTransfer && reach && !v.airborne && Math.abs(v.speed)<=.65 && c.zone===v.zone &&
    distance(c,v)<=reach && clearSight(zone,c,v);
}
function ride(c,v){
  stop(c);
  Object.assign(c,{aboard:true,x:v.x,y:v.y,heading:v.heading});
}
export function civilianVehicle(world,s){
  const v=s.vehicles[s.seat];
  let slot=0;
  for(const c of s.civilians??[]){
    if(c.state!=="escorted")continue;
    if(!v&&c.aboard){
      stop(c);
      const zone=getZone(world,s.zone),p=s.player;
      const angle=Math.atan2(p.y-c.y,p.x-c.x)+(slot++===0?.85:-.85);
      const exit={x:p.x+1.9*Math.cos(angle),y:p.y+1.9*Math.sin(angle)};
      const free=!blocked(zone,exit.x,exit.y,.34)&&!freightBlocked(s,zone,exit.x,exit.y,.34)&&
        clearSight(zone,p,exit)&&!s.vehicles.some(other=>other.zone===s.zone&&!other.airborne&&
          vehicleDistance(other,exit.x,exit.y)<.34);
      Object.assign(c,{aboard:false,x:free?exit.x:p.x,y:free?exit.y:p.y,heading:p.heading});
    }else if(v&&boardable(c,v,getZone(world,c.zone),s))ride(c,v);
  }
}

function escort(world,s,c,index,dt){
  const v=s.vehicles[s.seat],zone=getZone(world,c.zone);
  if(c.aboard){ride(c,v);return;}
  if(c.zone!==s.zone){
    const door=nextDoor(world,s,c);
    if(!door){stop(c);return;}
    if(distance(c,door)>1||!clearSight(zone,c,door))walk(zone,c,door,5.5,dt,s);
    else {stop(c);Object.assign(c,{zone:door.to,x:door.exitX,y:door.exitY});}
    return;
  }
  if(v&&boardable(c,v,zone,s)){ride(c,v);return;}
  const p=v??s.player,d=distance(c,p);
  if(v?.airborne||(v&&d>36)){stop(c);return;}
  let target=p,rest=v?4:1.1;
  if(!v&&d<=8){
    // Deux couloirs décalés des formations militaires. Dans une coursive
    // étroite, suivre les pas du joueur plutôt que viser l’autre côté du mur.
    const shelter=planFor(world).shelter,near=shelter.zone===s.zone&&distance(p,shelter)<=RESCUE.reach;
    const side=(index?1:-1)*(near?1.45:s.squad?.members.some(m=>m.recruited&&m.hp&&!m.aboard)?2.4:1.1);
    const cos=Math.cos(p.travelHeading),sin=Math.sin(p.travelHeading);
    const lane={x:p.x-1.25*cos-side*sin,y:p.y-1.25*sin+side*cos};
    if(!blocked(zone,lane.x,lane.y,.34)&&!freightBlocked(s,zone,lane.x,lane.y,.34)&&clearSight(zone,p,lane)){
      target=lane;rest=.18;
    }
  }
  if(distance(c,target)<=rest&&clearSight(zone,c,target)){stop(c);return;}
  walk(zone,c,target,d>4?7.3:5.5,dt,s);
}
function threatened(s,c,zone){
  const contact=e=>e.zone===c.zone&&e.hp>0&&Math.abs(c.x-e.x)<1.25&&Math.abs(c.y-e.y)<1.25&&
    distance(c,e)<1.25&&clearSight(zone,c,e)&&!defenseShields(s,zone,c,e);
  if(!s.enemies.some(contact)&&!s.horde?.enemies.some(contact)&&!s.pack?.enemies.some(contact))return;
  c.hp=Math.max(0,c.hp-12);c.hurt=1;
  if(!c.hp){
    stop(c);c.state="down";c.hurt=0;
    signalField(s,"alarm",c.x,c.y);
  }
}
export function stepCivilians(world,s,dt){
  if(!s.civilians||s.result!=="playing"||hordeChoosing(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  let index=0;
  for(const c of s.civilians){
    if(c.state!=="escorted")continue;
    const transferring=s.dropshipTransfer?.riders.some(r=>r.group==='civilian'&&r.id===c.id);
    c.hurt=Math.max(0,c.hurt-dt);c.repath=Math.max(0,c.repath-dt);
    if(transferring)c.moving=false;else escort(world,s,c,index++,dt);
    if(!c.aboard&&c.zone===s.zone&&!c.hurt)threatened(s,c,getZone(world,s.zone));
  }
}

export function restoreCivilians(world,s,legacy=false){
  const fresh=newCivilians(world);
  if(!fresh)return !Object.hasOwn(s,"civilians");
  if(legacy){
    if(Object.hasOwn(s,"civilians"))return false;
    s.civilians=fresh;return true;
  }
  if(!Array.isArray(s.civilians)||s.civilians.length!==fresh.length)return false;
  const shelter=planFor(world).shelter,v=s.vehicles[s.seat];
  const inside=(n,cap)=>Number.isFinite(n)&&n>=0&&n<=cap;
  for(const [i,c] of s.civilians.entries()){
    const init=fresh[i],z=getZone(world,c?.zone);
    if(!c||!z||Object.keys(c).length!==Object.keys(init).length||c.id!==init.id||
       c.name!==init.name||c.maxHp!==RESCUE.hp||!Number.isInteger(c.hp)||!inside(c.hp,RESCUE.hp)||
       !inside(c.x,z.w)||!inside(c.y,z.h)||!inside(c.hurt,2)||!inside(c.repath,.5)||
       !Number.isFinite(c.heading)||!inside(c.stride,40)||typeof c.moving!=="boolean"||
       typeof c.aboard!=="boolean"||!["missing","located","escorted","down","evacuated"].includes(c.state)||
       (c.state==="down")!==(c.hp===0))return false;
    if(c.state==="missing"||c.state==="located"){
      if(Object.keys(init).some(k=>k!=="state"&&c[k]!==init[k]))return false;
      continue;
    }
    if(!s.visited.includes(c.zone))return false;
    if(c.state!=="escorted"&&(c.aboard||c.moving||c.via!==null||c.repath||c.hurt))return false;
    if(c.state==="evacuated"&&(c.zone!==shelter.zone||c.x!==shelter.x||c.y!==shelter.y||c.heading||c.stride))return false;
    if(c.aboard){
      if(!v||!["apc","dropship"].includes(v.kind)||v.zone!==c.zone||c.x!==v.x||c.y!==v.y||
         c.moving||c.via!==null||c.repath)return false;
    }else if(blocked(z,c.x,c.y,.34))return false;
    if(c.via!==null&&(!c.via||!inside(c.via.x,z.w)||!inside(c.via.y,z.h)||
       blocked(z,c.via.x,c.via.y,.34)||!clearSight(z,c,c.via)))return false;
  }
  return true;
}
