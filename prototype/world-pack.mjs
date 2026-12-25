// ORI — pression sonore à Hadley. Le directeur de Survie garde ses propres
// tirages et son plafond. Les renforts d'exploration restent hors de sa liste.
import {blocked,clearSight,getZone,operationsLinked} from "./world-engine.mjs";
import {defenseObstacles,defenseBlocked,defenseShields} from "./world-defense.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {signalField} from "./field-cues.mjs";
import {WARRIOR,WARRIOR_DIRECTIONS} from "./core.mjs";

const NOTICE=2.5, COOLDOWN=22, MEMORY=6, LIMIT=2;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const here=s=>s.vehicles[s.seat]??s.player;
const onHadley=w=>(w.id==="hadley"||w.id==="hadley-horde")&&w.start?.zone==="lv426";
const clamp=(value,max)=>Math.min(max,Math.max(0,value));
const range=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;

const fields=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));

export function newPack(world){
  if(onHadley(world))return {zone:world.start.zone,noise:0,decay:0,pressure:0,cooldown:0,
    trail:null,sighting:null,warning:null,enemies:[]};
}

// Conduits de service ORI, dans les coursives praticables. Pas de renforts
// libres au point de départ, au quai ni sur la piste de sauvetage de Mina.
const ducts={
  "block-e":[[53,80],[35,70],[14,81],[63,58],[11,35],[35,12]],
  operations:[[63,58],[42,58],[54,78],[20,35],[43,82]],
  "block-d":[[18,47],[56,28]],
  processor:[[126,98],[74,68],[16,23]],
  hive:[[33,41],[66,58],[90,25]],
  pilot:[[56,47]]
};
// These vents are only powered by the evacuation beacon on shift ten.
export const BEACON_VENTS=[[1046,459],[1034,472],[1021,465],[1043,450],[1047,468]];
const atBeacon=s=>s.career?.stage===9&&["hold","done"].includes(s.frontier?.phase);
const motionKeys=["phase","facing","stride","remaining","heading"];
const bodyKeys=["x","y","zone","kind","hp","heading","moving"];
function validHunter(world,s,e){
  if(!e||typeof e.zone!=="string"||(!Object.hasOwn(ducts,e.zone)&&!(atBeacon(s)&&e.zone==="lv426"))||e.kind!=="warrior"||!range(e.hp,45)||
     typeof e.moving!=="boolean"||!Number.isFinite(e.heading)||!Number.isFinite(e.x)||!Number.isFinite(e.y))return false;
  const zone=getZone(world,e.zone);
  if(!zone||blocked(zone,e.x,e.y,.32))return false;
  if(!Object.hasOwn(e,"motion"))return fields(e,bodyKeys);
  const m=e.motion;
  return fields(e,[...bodyKeys,"motion"])&&fields(m,motionKeys)&&
    ["prowl","windup","recover"].includes(m.phase)&&WARRIOR_DIRECTIONS.includes(m.facing)&&
    Number.isFinite(m.heading)&&range(m.stride,WARRIOR.strideLength)&&m.stride<WARRIOR.strideLength&&
    range(m.remaining,m.phase==="windup"?WARRIOR.windupTicks:WARRIOR.recoverTicks);
}
const clueKeys=["zone","x","y","remaining"];
export function restorePack(world,s,legacy){
  if(!onHadley(world))return !Object.hasOwn(s,"pack");
  if(legacy&&!Object.hasOwn(s,"pack"))s.pack=newPack(world);
  const p=s.pack;
  if(!fields(p,Object.keys(newPack(world)))||!getZone(world,p.zone)||
     !Number.isInteger(p.noise)||!range(p.noise,100)||!range(p.decay,.1)||!range(p.pressure,3)||
     !range(p.cooldown,COOLDOWN)||!Array.isArray(p.enemies)||p.enemies.length>(world.horde?0:LIMIT)||
     !p.enemies.every(e=>validHunter(world,s,e)))return false;
  // A save immediately after a door transition still has the old zone's
  // trail. The next simulation step changes the shared listening sector.
  const zone=getZone(world,p.zone);
  const located=a=>a.zone===zone.id&&range(a.x,zone.w)&&range(a.y,zone.h);
  for(const a of [p.trail,p.sighting]){
    if(a!==null&&(!fields(a,clueKeys)||!located(a)||!range(a.remaining,MEMORY)))return false;
  }
  const w=p.warning;
  if(w===null)return true;
  if(!fields(w,[...clueKeys,"kind"])||!located(w)||!range(w.remaining,NOTICE)||
     blocked(zone,w.x,w.y,.32))return false;
  if(w.kind==="operations")return !world.horde&&world.operations&&w.zone===world.operations.breaker.zone&&
    world.operations.vents.some(v=>w.x===v.x&&w.y===v.y);
  if(world.horde)return w.kind==="horde";
  const exits=w.zone==="lv426"&&atBeacon(s)?BEACON_VENTS:ducts[w.zone];
  return w.kind==="ambush"&&p.enemies.length<LIMIT&&!!exits?.some(([x,y])=>x===w.x&&y===w.y);
}

export function warnFrontier(world,s,index){
  if(!atBeacon(s)||s.zone!=="lv426"||s.pack.warning||s.pack.enemies.length>=LIMIT)return;
  for(let i=0;i<BEACON_VENTS.length;i++){
    const [x,y]=BEACON_VENTS[(i+index)%BEACON_VENTS.length];
    if(!safeArrival(s,getZone(world,s.zone),{x,y}))continue;
    warn(s,x,y,"ambush");return;
  }
}

function listenHere(s){
  const p=s.pack;
  if(p.zone!==s.zone){
    p.zone=s.zone;p.noise=p.pressure=p.decay=0;
    p.trail=p.sighting=p.warning=null;
  }
}

export function packNoise(s,point,intensity){
  const p=s.pack;
  if(!p||!point||!Number.isFinite(intensity)||!Number.isFinite(point.x)||!Number.isFinite(point.y)||
     (point.zone&&point.zone!==s.zone)||s.result!=="playing")return;
  listenHere(s);
  const strength=Math.round(clamp(intensity,100));
  if(!strength||strength<p.noise)return;
  p.noise=strength;
  if(strength>=30)p.trail={zone:s.zone,x:point.x,y:point.y,remaining:MEMORY};
}

export function packReadout(s){
  const p=s.pack;
  if(!p||p.zone!==s.zone||s.result!=="playing")return "";
  const w=p.warning;
  if(w?.zone===s.zone)return "Conduit · "+w.remaining.toFixed(1).replace(".",",")+" s";
  if((s.horde?.enemies.length??0)>=3)return "Encerclement";
  if(p.sighting)return "Meute en chasse";
  if(p.enemies.some(e=>e.hp>0&&e.zone===s.zone))return "Embuscade";
  return p.trail?"Piste sonore":"";
}

function listen(s,zone,input,dt){
  const pack=s.pack,p=here(s),v=s.vehicles[s.seat];
  for(const key of ["trail","sighting"]){
    const clue=pack[key];
    if(clue&&(clue.remaining-=dt)<=1e-8)pack[key]=null;
  }
  pack.cooldown=Math.max(0,pack.cooldown-dt);
  pack.decay+=dt;
  if(pack.decay>=.1-1e-8){
    pack.decay=Math.max(0,pack.decay-.1);
    pack.noise=Math.max(0,pack.noise-5);
    const sees=e=>e.zone===zone.id&&e.hp>0&&distance(e,p)<28&&clearSight(zone,e,p);
    if(!v?.airborne&&(s.enemies.some(sees)||pack.enemies.some(sees)||s.horde?.enemies.some(sees)))
      pack.sighting={zone:zone.id,x:p.x,y:p.y,remaining:3.5};
  }
  if(v){
    if(Math.abs(v.speed)>.3||v.flash>0||v.airborne)
      packNoise(s,p,v.kind==="loader"?54:v.kind==="apc"?70:80);
  }else if(p.moving)packNoise(s,p,input.sprint?48:10);
  if(s.shotAt>=0&&s.time-s.shotAt<=dt+1e-8)packNoise(s,p,90);
  for(const m of s.squad?.members??[]){
    if(m.recruited&&m.shotAt>=0&&s.time-m.shotAt<=dt+1e-8)packNoise(s,m,72);
  }
  pack.pressure=clamp(pack.pressure+(pack.noise>=40?1:-2)*dt,3);
}

function warn(s,x,y,kind,remaining=NOTICE){
  s.pack.warning={zone:s.zone,x,y,kind,remaining};
  signalField(s,"packWarning",x,y);
}

// Keep the authored 3 s and 10 s Operations arrivals on the linked console
// clock. Walking out of its radius pauses both the transfer and the warning.
function signalNotice(world,s,dt){
  const p=s.pack,op=s.operations,plan=world.operations;
  if(!plan||op?.phase!=="transferring"||s.zone!==plan.breaker.zone)return false;
  const t=op.elapsed+(operationsLinked(world,s)?dt:0);
  const vent=plan.vents.find(v=>v.at>t&&v.at-t<=NOTICE+1e-8);
  if(!vent)p.warning=null;
  else if(p.warning?.kind==="operations"&&p.warning.x===vent.x&&p.warning.y===vent.y)
    p.warning.remaining=Math.min(NOTICE,vent.at-t);
  else warn(s,vent.x,vent.y,"operations",Math.min(NOTICE,vent.at-t));
  return true;
}

const free=(s,z,x,y)=>!blocked(z,x,y,.45)&&!freightBlocked(s,z,x,y,.45)&&!defenseBlocked(s,z,x,y,.45);
function safeArrival(s,zone,at){
  const p=here(s),d=distance(p,at);
  if(p.airborne||d<5||d>30||!free(s,zone,at.x,at.y))return false;
  const close=m=>m.zone===zone.id&&m.hp>0&&!m.aboard&&distance(m,at)<3;
  return !s.squad?.members.some(close)&&!s.civilians?.some(close);
}

export function stepPack(world,s,input,dt){
  if(!s.pack||s.result!=="playing"||s.horde?.offers.length||s.horde?.rewards.pending)return;
  listenHere(s);
  const zone=getZone(world,s.zone),p=s.pack;
  listen(s,zone,input,dt);
  if(world.horde)return; // BL-LORE-18 : en campagne, la horde n'éteint ni les embuscades ni les conduits de la balise.
  if(p.enemies.some(e=>e.hp<=0))p.enemies=p.enemies.filter(e=>e.hp>0);
  if(signalNotice(world,s,dt))return;
  if(p.warning?.kind==="operations")p.warning=null;
  if(p.warning){
    const w=p.warning;
    if((w.remaining-=dt)>1e-8)return;
    p.warning=null;
    if(safeArrival(s,zone,w)&&p.enemies.length<LIMIT){
      p.enemies.push({x:w.x,y:w.y,zone:zone.id,kind:"warrior",hp:45,heading:0,moving:false});
      signalField(s,"vent",w.x,w.y);
    }
    return;
  }
  if(p.cooldown>0||p.pressure<2-1e-8||p.enemies.length>=LIMIT||!ducts[zone.id])return;
  for(const [x,y] of ducts[zone.id]){
    const d=Math.hypot(s.player.x-x,s.player.y-y);
    if(d<9||d>24||!safeArrival(s,zone,{x,y})||!clearSight(zone,s.player,{x,y}))continue;
    warn(s,x,y,"ambush");p.cooldown=COOLDOWN;
    break;
  }
}

// Réserver un guerrier d'une vague existante. Le directeur a déjà tiré
// l'angle et l'espèce. Aucun tirage supplémentaire, aucune création d'élite.
export function deferHunter(s,zone,x,y){
  const p=s.pack,h=s.horde;
  if(!p||p.warning||p.cooldown>0||p.pressure<2-1e-8||h.elapsed<30||h.nextElite-h.elapsed<4)return false;
  const actor=here(s),d=Math.hypot(x-actor.x,y-actor.y);
  if(d<8)return false;
  const k=Math.min(1,12/d),mouth={x:actor.x+(x-actor.x)*k,y:actor.y+(y-actor.y)*k};
  if(!safeArrival(s,zone,mouth)||!clearSight(zone,actor,mouth))return false;
  warn(s,mouth.x,mouth.y,"horde");
  p.cooldown=COOLDOWN;
  return true;
}

export function hordeArrival(s,zone,dt){
  const w=s.pack?.warning;
  if(w?.kind!=="horde")return;
  if((w.remaining-=dt)>1e-8)return;
  s.pack.warning=null;
  if(w.zone===zone.id&&safeArrival(s,zone,w))return w;
}

// Un obstacle qui coupe la route attire le groupe. Un seul assaillant sur
// trois se détourne de la poursuite pour un générateur ou une porte voisine.
function obstruction(s,zone,e,goal,slot){
  if(!s.defense?.items.length)return;
  const shield=goal&&defenseShields(s,zone,e,goal);
  if(!shield&&slot%3!==0)return;
  const dx=goal?goal.x-e.x:0,dy=goal?goal.y-e.y:0,span=dx*dx+dy*dy;
  let best,score=Infinity;
  for(const item of defenseObstacles(s,zone)){
    const r=distance(e,item);
    if(r>18)continue;
    const t=span?((item.x-e.x)*dx+(item.y-e.y)*dy)/span:0;
    const across=shield&&t>0&&t<1&&Math.hypot(e.x+dx*t-item.x,e.y+dy*t-item.y)<=item.radius;
    const lure=item.kind==="generator"?10:item.kind==="seal"?6:0;
    if(!across&&(slot%3!==0||r>lure))continue;
    const grade=across?r:r+20;
    if(grade<score&&clearSight(zone,e,item)){score=grade;best=item;}
  }
  return best;
}

// Dans les coursives, rejoindre le coin visible d'une cloison plutôt que
// pousser contre elle. Un indice sonore ne révèle jamais la position actuelle.
function aroundWall(s,z,e,goal,radius){
  if(z.exterior)return goal;
  const left=Math.min(e.x,goal.x)-radius,top=Math.min(e.y,goal.y)-radius;
  const right=Math.max(e.x,goal.x)+radius,bottom=Math.max(e.y,goal.y)+radius;
  const pad=radius+.24;
  let nearest,score=Infinity;
  for(const [x,y,w,h] of z.walls){
    if(x>right||y>bottom||x+w<left||y+h<top)continue;
    for(const cx of [x-pad,x+w+pad])for(const cy of [y-pad,y+h+pad]){
      const corner={x:cx,y:cy},r=distance(e,corner);
      if(r<.2||r>18||blocked(z,cx,cy,radius)||defenseBlocked(s,z,cx,cy,radius)||!clearSight(z,e,corner))continue;
      const cost=r+distance(corner,goal)+(clearSight(z,corner,goal)?0:4);
      if(cost<score){nearest=corner;score=cost;}
    }
  }
  return nearest??goal;
}

// L'avant-garde va au contact, les deux ailes débordent par des côtés
// opposés, la quatrième créature attend une ouverture quand le groupe se tait.
// Les rangs sont dérivés de l'ordre sauvegardé, sans état caché par créature.
export function packTarget(zone,s,enemy,d,index,radius=.32){
  const actor=here(s),pack=s.pack,horde=index!==undefined;
  if(!pack)return (horde||(d<45&&clearSight(zone,enemy,actor)))?actor:null;
  const seen=d<45&&clearSight(zone,enemy,actor);
  const clue=pack.trail??pack.sighting;
  let goal=seen?actor:clue&&distance(enemy,clue)<38?clue:null;
  // La horde conserve sa direction d'approche si la meute n'a aucune piste.
  if(!goal&&horde)goal=actor;
  const slot=horde?index:s.enemies.indexOf(enemy);
  const rank=slot<0?s.pack.enemies.indexOf(enemy):slot;
  const item=obstruction(s,zone,enemy,goal,rank);
  if(item)return item;
  if(!goal)return null;
  if(!seen&&distance(enemy,goal)<.25)return null;
  // Une ligne de vue tangente à une embrasure ne suffit pas pour y passer.
  if(!zone.exterior){
    const r=seen?d:distance(enemy,goal);
    const ahead=Math.min(1,.7/(r||1));
    if((!seen&&!clearSight(zone,enemy,goal))||
      blocked(zone,enemy.x+(goal.x-enemy.x)*ahead,enemy.y+(goal.y-enemy.y)*ahead,radius))
      return aroundWall(s,zone,enemy,goal,radius);
  }
  if(!seen)return goal;
  if(d<=4||d>24||enemy.elite)return actor;
  const squad=horde?s.horde.enemies.length:
    s.enemies.concat(pack.enemies).filter(e=>e.zone===zone.id&&e.hp>0).length;
  if(squad<3)return actor;
  if(horde&&rank%4===3&&d>=8&&d<14&&pack.noise<35&&s.horde.elapsed%6<1.5)return null;
  const flank=rank%4===1?-1:rank%4===2?1:0;
  if(!flank)return actor;
  const swing=flank*Math.min(6,(d-4)*.85)/d;
  const at={x:actor.x-(actor.y-enemy.y)*swing,y:actor.y+(actor.x-enemy.x)*swing};
  return free(s,zone,at.x,at.y)&&clearSight(zone,enemy,at)?at:actor;
}
