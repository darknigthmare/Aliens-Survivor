// ORI — réseau d’air et évacuation des quartiers habités. Les points suivent
// les vraies coursives du bloc A à la poste, du bloc B et des familles en D.
import {blocked,getZone,clearSight} from "./world-engine.mjs";
import {doorSealed} from "./world-defense.mjs";
import {walk} from "./world-squad.mjs";
import {signalField} from "./field-cues.mjs";
import {gridReady} from "./world-grid.mjs";

const OUT="lv426",reach=2.8;
const point=(zone,x,y)=>Object.freeze({zone,x,y});
export const DISPATCH=point(OUT,1054,458),ISOLATOR=point(OUT,1062,458);
const block=(id,fan,group,source,exit,turns)=>{
  const zone="block-"+id.toLowerCase(),at=xy=>point(zone,...xy);
  return Object.freeze({id,zone,fan:at(fan),group:at(group),source:at(source),exit:at(exit),
    path:Object.freeze([...turns,exit].map(at))});
};
export const HOUSING=Object.freeze([
  block("A",[29,12.67],[40,12.67],[21,12.67],[29,3],[[29,12.67]]),
  block("B",[29,20],[17,36],[40,36],[3,36],[]),
  block("D",[15,28],[30,28],[40,33],[109,28],[[49,28.5],[63,28.5]])
]);
const links=[["block-a","post"],["post","block-b"],["block-b","block-d"]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const eligible=w=>["hadley","hadley-horde"].includes(w.id)&&w.start?.zone===OUT;
function resident(r,index){
  return {x:r.group.x+1,y:r.group.y+(index?1:-1),heading:Math.PI,stride:0,
    moving:false,via:null,repath:0,leg:0};
}
const fresh=r=>({heat:0,pressure:100,damage:0,fan:false,treated:false,released:false,
  people:[resident(r,0),resident(r,1)]});
export function newColony(world){
  if(eligible(world))return {phase:"idle",locks:[false,false,false],isolated:false,elapsed:0,
    post:{heat:0,pressure:100},blocks:HOUSING.map(fresh)};
}
export function inheritColony(world,s,next){
  if(eligible(world)&&s.colony)next.colony=structuredClone(s.colony);
}
export function colonyDoorClosed(s,zone,portal){
  if(s.colony?.phase!=="alert")return false;
  const src=zone?.id??zone,dest=portal.to;
  return links.some(([a,b],n)=>s.colony.locks[n]&&
    (src===a&&dest===b||src===b&&dest===a));
}
export const colonySaved=s=>s.colony?.blocks.reduce((count,b,n)=>
  count+b.people.filter(p=>p.leg===HOUSING[n].path.length).length,0)??0;
export const colonySummary=s=>s.colony?.phase==="idle"||!s.colony?"":colonySaved(s)+"/6 à l’abri";
const eligibleAction=s=>s.colony&&s.result==="playing"&&!s.horde?.offers.length&&!s.horde?.rewards.pending;
const clean=b=>b.fan&&b.heat===0&&b.pressure===100;
const needsCare=b=>b.damage>=75&&!b.treated;
const exact=(obj,shape)=>!!obj&&typeof obj==="object"&&!Array.isArray(obj)&&
  Object.keys(obj).length===Object.keys(shape).length&&Object.keys(shape).every(k=>Object.hasOwn(obj,k));
const bounds=(v,max)=>Number.isFinite(v)&&v>=0&&v<=max;
const gauge=v=>Number.isInteger(v)&&bounds(v,100);
function validPerson(z,p,original,r,active){
  if(!exact(p,original))return false;
  if(!active)return Object.keys(original).every(k=>original[k]===p[k]);
  if(!Number.isInteger(p.leg)||!bounds(p.leg,r.path.length)||!Number.isFinite(p.heading)||
     typeof p.moving!=="boolean"||!bounds(p.stride,40)||!bounds(p.repath,.5)||
     !Number.isFinite(p.x)||!Number.isFinite(p.y)||blocked(z,p.x,p.y,.34))return false;
  if(p.leg===r.path.length)return !p.moving&&p.via===null&&!p.repath&&distance(p,r.exit)<=.1;
  return p.via===null||exact(p.via,{x:0,y:0})&&Number.isFinite(p.via.x)&&Number.isFinite(p.via.y)&&
    !blocked(z,p.via.x,p.via.y,.34)&&clearSight(z,p,p.via);
}
export function restoreColony(world,s,legacy){
  if(!eligible(world))return !Object.hasOwn(s,"colony");
  const init=newColony(world);
  if(legacy){
    if(Object.hasOwn(s,"colony"))return false;
    s.colony=init;
  }
  const a=s.colony;
  if(!exact(a,init)||!["idle","alert","safe"].includes(a.phase)||
     !bounds(a.elapsed,1)||a.elapsed===1||typeof a.isolated!=="boolean"||
     !exact(a.post,init.post)||!gauge(a.post.heat)||!gauge(a.post.pressure)||
     !Array.isArray(a.locks)||a.locks.length!==3||!a.locks.every(v=>typeof v==="boolean")||
     !Array.isArray(a.blocks)||a.blocks.length!==3)return false;
  if((!a.isolated||a.phase!=="alert")&&a.locks.some(Boolean))return false;
  if(a.phase!=="alert"&&(a.elapsed||a.post.heat||a.post.pressure!==100))return false;
  if(a.phase==="idle"&&a.isolated)return false;
  for(const [n,b] of a.blocks.entries()){
    const r=HOUSING[n],z=getZone(world,r.zone),original=init.blocks[n];
    if(!z||!exact(b,original)||![b.heat,b.pressure].every(gauge)||
       !bounds(b.damage,100)||!Number.isInteger(b.damage*(n===2?2:1))||
       ![b.fan,b.treated,b.released].every(v=>typeof v==="boolean")||
       !Array.isArray(b.people)||b.people.length!==2||
       !b.people.every((p,i)=>validPerson(z,p,original.people[i],r,b.released)))return false;
    if(a.phase==="idle"&&Object.keys(original).some(k=>k!=="people"&&original[k]!==b[k]))return false;
    if((b.treated&&(!clean(b)||b.damage<75))||(b.released&&(!clean(b)||needsCare(b))))return false;
  }
  return (a.phase==="safe")===(colonySaved(s)===6);
}
const goal=(p,id,label)=>({...p,route:"colony",id,label});
const dispatch=()=>goal(DISPATCH,"start","Alerter les logements");
const isolate=()=>goal(ISOLATOR,"isolate","Fermer les sas de liaison");
const fans=(s,n)=>1+Number(!!s.works?.powered)+Number(!!(gridReady(s)&&s.grid.cells[n].circuit));
const protectedCell=(s,n)=>gridReady(s)&&s.grid.cells[n].circuit>0;
const ventDelay=(s,n,b)=>Math.ceil(Math.max(b.heat,100-b.pressure)/(10*fans(s,n)));
const saved=(r,p)=>p.leg===r.path.length;
function task(s,n){
  const b=s.colony.blocks[n],r=HOUSING[n];
  if(!b.fan)return goal(r.fan,"fan"+n,"Ventiler le bloc "+r.id);
  if(!clean(b))return goal(r.group,"wait","Purge "+r.id+" · "+ventDelay(s,n,b)+" s");
  if(needsCare(b))return goal(r.group,"care"+n,"Soigner le groupe "+r.id);
  if(!b.released)return goal(r.group,"release"+n,"Évacuer le groupe "+r.id);
  if(b.people.every(p=>saved(r,p)))return null;
  if(doorSealed(s,r.zone,{...r.exit,to:OUT}))return goal(r.exit,"sealed","Décondamner le sas "+r.id);
  return goal(r.exit,"escape","Vers le sas "+r.id);
}
export function colonyPoints(s){
  const a=s.colony;
  if(!a||a.phase==="safe")return [];
  if(a.phase==="idle")return [dispatch()];
  if(!a.isolated&&s.zone===OUT&&distance(s.player,DISPATCH)<18)return [isolate()];
  const local=HOUSING.findIndex(r=>r.zone===s.zone);
  const tasks=HOUSING.map((_,n)=>task(s,n));
  const active=t=>t&&t.id!=="escape";
  const todo=active(tasks[local])?tasks[local]:tasks.find(active)??tasks[local]??tasks.find(Boolean);
  return todo?[todo]:[];
}
export function colonyGoal(world,s){
  const next=colonyPoints(s)[0];
  if(!next)return null;
  if(s.zone===OUT&&next.zone==="block-a"&&s.player.y<504)
    return goal(point(OUT,1175,510),"cross","Franchir le brise-vent");
  // Par la poste, le joueur peut rouvrir les liaisons et rejoindre B ou D
  // sans ressortir dans la cour, même si les deux trajets ont autant de sas.
  const chain=["block-a","post","block-b","block-d"];
  const from=chain.indexOf(s.zone),to=chain.indexOf(next.zone);
  if(from!==-1&&to!==-1&&from!==to){
    const z=getZone(world,s.zone),p=z.portals.find(p=>p.to===chain[from+Math.sign(to-from)]);
    if(p&&!doorSealed(s,z,p))
      return goal(point(s.zone,p.x,p.y),"passage",colonyDoorClosed(s,z,p)?"Rouvrir · "+p.label:p.label);
  }
  return next;
}
export function colonyStatus(s){
  const a=s.colony;
  if(!a)return null;
  const n=HOUSING.findIndex(r=>r.zone===s.zone),here=n>=0||s.zone==="post";
  if(a.phase==="idle"&&(s.zone!==OUT||distance(s.player,DISPATCH)>reach))return null;
  if(a.phase==="safe")return here?{title:"Quartiers évacués",hint:colonySummary(s),danger:false}:null;
  if(a.phase==="alert"&&!here&&s.zone!==OUT)return null;
  const b=here?n>=0?a.blocks[n]:a.post:null;
  const danger=!!b&&(b.heat>=40||b.pressure<50);
  return {title:b?"Air "+b.pressure+" % · "+colonySaved(s)+"/6":colonySummary(s)||"Quartiers habités",
    hint:colonyPoints(s)[0]?.label??"Évacuation",danger};
}

function actions(world,s){
  if(!eligibleAction(s)||s.seat>=0)return [];
  const a=s.colony;
  if(a.phase==="idle")return [dispatch()];
  if(a.phase==="safe")return [];
  if(s.zone===OUT)return a.isolated?[]:[isolate()];
  const z=getZone(world,s.zone),list=[];
  const n=HOUSING.findIndex(r=>r.zone===s.zone);
  if(n>=0){
    const t=task(s,n);
    if(t&&!["escape","wait","sealed"].includes(t.id))list.push(t);
  }
  for(const p of z.portals)if(colonyDoorClosed(s,z,p)&&!doorSealed(s,z,p)){
    const k=links.findIndex(pair=>pair.includes(z.id)&&pair.includes(p.to));
    list.push(goal(point(z.id,p.x,p.y),"unlock"+k,"Rouvrir le sas de liaison"));
  }
  return list;
}
export function nearbyColony(world,s){
  for(const item of actions(world,s)){
    const d=distance(s.player,item);
    if(item.zone===s.zone&&d<=reach&&clearSight(getZone(world,s.zone),s.player,item))
      return {...item,d,type:"colony"};
  }
  return null;
}
export function colonyAction(world,s,id){
  const action=nearbyColony(world,s);
  if(!action||action.id!==id)return "";
  const a=s.colony;
  let cue="door",msg;
  if(id==="start"){
    a.phase="alert";a.blocks[0].heat=65;a.blocks[2].pressure=42;
    cue="gridAlarm";msg="Feu en A, dépression en D · Fermez les sas de liaison.";
  }else if(id==="isolate"){
    a.locks.fill(true);a.isolated=true;msg="Trois sas fermés · Réouverture locale possible.";
  }else{
    const n=Number(id.at(-1)),b=a.blocks[n],room=HOUSING[n].id;
    switch(id.slice(0,-1)){
      case "unlock":a.locks[n]=false;msg="Sas ouvert · Liaison rétablie.";break;
      case "fan":
        b.fan=true;cue="power";msg="Ventilation "+room+" · Débit ×"+fans(s,n);break;
      case "care":
        b.treated=true;cue="confirm";msg="Groupe "+room+" stabilisé.";break;
      case "release":
        b.released=true;cue="radio";msg="Groupe "+room+" en route vers la sortie.";break;
    }
  }
  signalField(s,cue,action.x,action.y);
  return msg;
}

// Les conduits suivent les trois passerelles intérieures. Chaque mise à jour
// lit les deux extrémités avant toute mutation. La poste sert de volume tampon.
function exchange(world,s){
  const a=s.colony,chain=[a.blocks[0],a.post,a.blocks[1],a.blocks[2]];
  const heat=[0,0,0,0],loss=[0,0,0,0];
  for(const [k,[from,to]] of links.entries()){
    if(a.locks[k])continue;
    const z=getZone(world,from),door=z.portals.find(p=>p.to===to);
    if(doorSealed(s,z,door))continue;
    for(const i of [k,k+1]){
      const neighbor=chain[i===k?k+1:k];
      if(neighbor.heat>=40)heat[i]+=9;
      if(neighbor.pressure<65&&neighbor.pressure<chain[i].pressure)loss[i]+=8;
    }
  }
  const clamp=x=>Math.max(0,Math.min(100,x));
  for(const [i,b] of chain.entries()){
    const n=i<1?i:i-1;
    if(b.fan){
      const gain=10*fans(s,n);
      b.heat=clamp(b.heat-gain);b.pressure=clamp(b.pressure+gain);
      continue;
    }
    const post=i===1;
    b.heat=clamp(b.heat+heat[i]+(post?-3:b.heat>=40?2:-2));
    const leak=i===3?4:0;
    b.pressure=clamp(b.pressure+(leak?0:2)-(loss[i]+leak)/(s.works?.braced?2:1));
    if(!post&&(b.heat>=40||b.pressure<50)){
      // L’étai du bloc D protège les résidents du manque d’air même si
      // le local a déjà perdu toute pression. Le feu contourne cet abri.
      const shelter=i===3&&s.works?.braced&&b.heat<40;
      b.damage=clamp(b.damage+(protectedCell(s,n)?1:2)/(shelter?2:1));
    }
  }
}
export const colonyFire=b=>b.heat>=40?1.4+b.heat*.021:0;
export const colonyLeak=b=>b.pressure<50?2.45+(50-b.pressure)*.04:0;
function hazard(world,s,dt){
  const n=HOUSING.findIndex(r=>r.zone===s.zone);
  if(n<0||s.seat>=0)return;
  const b=s.colony.blocks[n],at=HOUSING[n].source,p=s.player,d=distance(p,at);
  const hot=d<colonyFire(b),air=d<colonyLeak(b),z=getZone(world,s.zone);
  if(!(hot||air)||!clearSight(z,p,at))return;
  if(air&&d>.01){
    const f=Math.min(1,dt*(s.works?.braced ? .85:1.7)/d);
    const x=p.x+(at.x-p.x)*f,y=p.y+(at.y-p.y)*f;
    if(!blocked(z,x,y)){p.x=x;p.y=y;}
  }
  if(!s.hurt){
    s.hp=Math.max(0,s.hp-(hot?7:4));s.hurt=.8;
    signalField(s,"alarm",p.x,p.y);
    if(!s.hp){s.result="lost";if(s.horde)s.horde.hold=0;}
  }
}
function evacuate(world,s,dt){
  for(const [n,r] of HOUSING.entries()){
    const b=s.colony.blocks[n];
    if(!b.released)continue;
    const z=getZone(world,r.zone),exit=z.portals.find(p=>p.to===OUT);
    for(const [index,p] of b.people.entries()){
      if(saved(r,p))continue;
      const target=r.path[p.leg];
      p.repath=Math.max(0,p.repath-dt);
      walk(z,p,target,(b.treated?2.6:3.6)-index*.28,dt,s);
      if(distance(p,target)>.1)continue;
      p.moving=false;p.via=null;p.repath=0;
      if(p.leg===r.path.length-1&&doorSealed(s,z,exit))continue;
      p.leg++;
      if(saved(r,p)&&s.zone===z.id)signalField(s,"door",p.x,p.y);
    }
  }
  if(colonySaved(s)===6){
    const a=s.colony;
    a.phase="safe";a.elapsed=0;a.locks.fill(false);a.post={heat:0,pressure:100};
    signalField(s,"sectorClear",s.player.x,s.player.y);
  }
}
export function stepColony(world,s,dt){
  if(!eligibleAction(s)||s.colony.phase!=="alert"||!Number.isFinite(dt)||dt<=0)return;
  const a=s.colony;
  a.elapsed+=Math.min(dt,120);
  while(a.elapsed>=1-1e-8){
    a.elapsed=a.elapsed<=1+1e-8?0:a.elapsed-1;
    exchange(world,s);
  }
  hazard(world,s,dt);
  if(s.result==="playing")evacuate(world,s,Math.min(.05,dt));
}
