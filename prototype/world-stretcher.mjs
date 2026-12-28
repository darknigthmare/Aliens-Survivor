// Portage ORI à Hadley. Le patient, les deux poignées et les porteurs
// partagent un même axe rigide. Distances en mètres, temps de simulation.
import {blocked,clearSight,getZone,cancelWorldDropshipTransfer} from "./world-engine.mjs";
import {walk,memberOrder,memberLost} from "./world-squad.mjs";
import {helped,supportsSpecialists} from "./world-specialists.mjs";
import {freightBlocked} from "./world-freight.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {incidentBlocked} from "./world-incident.mjs";
import {gridBlocked,gridCrosses} from "./world-grid.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {signalField} from "./field-cues.mjs";
import {WARD_EXITS,wardActive,wardAvailable,wardPatient,wardMarker,wardGoal,wardPost,validWard,wardDoor} from "./world-ward.mjs";
import {STRETCHER_GEOMETRY,stretcherDuration as duration,stretcherHandling,loweringStretcher,loweringElapsed,reliftingElapsed} from "./world-stretcher-pose.mjs";

const ZONE="lv426",REACH=2.8,GRIP=STRETCHER_GEOMETRY.carrier;
export const SACHA=Object.freeze({zone:ZONE,x:1029,y:461,route:"stretcher-patient",label:"Secourir Sacha"});
export const AID_POST=Object.freeze({zone:ZONE,x:1019,y:455,route:"stretcher-post",label:"Poste de soins"});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const here=(s,id=s.stretcher?.patient)=>s.seat===-1&&s.zone===(id==="ward"?wardPatient(s).zone:ZONE);
const ready=s=>!!s.stretcher&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);
const allowed=s=>!!s.stretcher&&!s.stretcher.done&&(!s.career||s.career.stage===5);
const member=(s,id)=>s.squad.members.find(m=>m.id===id);
const present=(s,m)=>m?.recruited&&!memberLost(s,m)&&m.zone===s.zone&&!m.aboard;
const candidate=(s,m)=>present(s,m)&&m.hp>0&&memberOrder(s,m)==="follow";
const canSee=(zone,a,b,reach=REACH)=>dist(a,b)<=reach&&clearSight(zone,a,b);
const point=(p,along)=>({x:p.x+Math.cos(p.heading)*along,y:p.y+Math.sin(p.heading)*along});
const grip=(b,i)=>point(b,i===0?GRIP:-GRIP);
const name=(s,id)=>id==="ward"?"Noa":id==="sacha"?"Sacha":member(s,id)?.name;
const destination=s=>wardActive(s)?wardPost(s):AID_POST;
const waiting=(b,phase)=>{b.phase=phase;b.elapsed=0;};
const stop=m=>{m.moving=false;m.via=null;m.repath=0;};
const winching=s=>s.works?.phase==="rig";
const RELEASE_WINCH="Arrêtez le treuil du chantier avant le portage.";
const enabled=w=>supportsSpecialists(w)&&!!w.freight;
export const stretcherActive=s=>!!s.stretcher&&s.stretcher.phase!=="idle";
export const stretcherReady=s=>s.stretcher?.done===true;
export const stretcherSpeed=s=>!stretcherActive(s)?Infinity:s.stretcher.carriers.length?3.2:1.55;

function idle(sacha,care){
  return {sacha,care,done:care>0,phase:"idle",patient:"",carriers:[],x:sacha.x,y:sacha.y,heading:0,elapsed:0,stability:100};
}
export function newStretcher(world){
  if(enabled(world))return idle({x:SACHA.x,y:SACHA.y},0);
}

function patient(s,id){
  if(id==="ward")return wardAvailable(s)?wardPatient(s):null;
  if(id==="sacha")return allowed(s)?s.stretcher.sacha:null;
  const m=member(s,id);
  return s.zone===ZONE&&present(s,m)&&!m.hp?m:null;
}

// Les disques se recouvrent le long de la civière. Vérifier aussi la
// trajectoire entre deux poses pour ne pas couper une cloison dans un virage.
function fits(s,zone,b,crew,from=null){
  const marks=crew?[-GRIP,-.98,-.49,0,.49,.98,GRIP]:[-.8,-.4,0,.4,.8];
  for(const d of marks){
    const p=point(b,d),r=.34;
    if(gridBlocked(s,zone,p.x,p.y,r)||from&&gridCrosses(s,zone,point(from,d),p,r)||
      s.vehicles.some(v=>!v.airborne&&v.zone===zone.id&&vehicleDistance(v,p.x,p.y)<r)||
      blocked(zone,p.x,p.y,r)||freightBlocked(s,zone,p.x,p.y,r)||incidentBlocked(s,zone,p.x,p.y,r)||
      !clearSight(zone,b,p)||from&&!clearSight(zone,point(from,d),p))return false;
  }
  return true;
}

export function stretcherAlignment(s,zone,target,crew){
  const base=Math.atan2(AID_POST.y-target.y,AID_POST.x-target.x);
  for(const turn of [0,1,-1,2,-2,3,-3,4]){
    const a=base+turn*Math.PI/8;
    const heading=Math.atan2(Math.sin(a),Math.cos(a));
    const b={x:target.x,y:target.y,heading};
    if(fits(s,zone,b,crew))return b;
  }
}

function pickup(world,s,id,manual=false,exclude=[]){
  const p=patient(s,id),zone=getZone(world,s.zone);
  if(winching(s)||s.trailer||!p||!here(s,id)||!canSee(zone,s.player,p))return;
  const volunteers=manual?[]:s.squad.members.filter(m=>candidate(s,m)&&!exclude.includes(m.id)&&canSee(zone,m,p,16))
    .sort((a,b)=>dist(p,a)-dist(p,b));
  const carriers=volunteers.slice(0,2);
  if(carriers.length===2){
    const b=stretcherAlignment(s,zone,p,true);
    if(b){
      const [a,c]=carriers,front=grip(b,0),rear=grip(b,1);
      if(dist(c,front)+dist(a,rear)<dist(a,front)+dist(c,rear))carriers.reverse();
      return {...b,carriers:carriers.map(m=>m.id)};
    }
  }
  const b=stretcherAlignment(s,zone,p,false);
  if(b)return {...b,carriers:[]};
}

export function stretcherPoints(s){
  if(!s.stretcher)return [];
  const b=s.stretcher;
  if(wardActive(s))return [wardMarker(s)];
  if(stretcherActive(s)){
    if(b.phase==="carry"||b.phase==="handoff"||b.phase==="aboard"||loweringStretcher(b))return [AID_POST];
    return [{zone:ZONE,x:b.x,y:b.y,route:SACHA.route,label:"Stabiliser "+name(s,b.patient)}];
  }
  return allowed(s)?[{...SACHA,...b.sacha}]:[];
}
export function stretcherGoal(world,s){
  if(wardActive(s))return wardGoal(world,s);
  return stretcherPoints(s)[0]??null;
}

export function nearbyStretcher(world,s){
  if(!ready(s)||s.seat!==-1||winching(s))return null;
  const b=s.stretcher,active=stretcherActive(s);
  if(!active&&wardAvailable(s)&&here(s,"ward")&&canSee(getZone(world,s.zone),s.player,wardPatient(s)))
    return {...wardMarker(s),type:"stretcher",id:"start",memberId:"ward",label:"Secourir Noa"};
  if(!here(s))return null;
  if(active?(b.phase!=="carry"||b.stability>80):!allowed(s))return null;
  const at=active?b:b.sacha;
  if(!canSee(getZone(world,s.zone),s.player,at))return null;
  return {type:"stretcher",zone:s.zone,x:at.x,y:at.y,id:active?"stabilize":"start",
    memberId:active?b.patient:"sacha",label:active?"Stabiliser "+name(s,b.patient):SACHA.label};
}

export function stretcherStatus(world,s){
  const b=s.stretcher;
  if(!b||b.phase==="aboard")return null;
  const actions=[];
  const offer=(id,memberId,label,hint,enabled)=>actions.push({id,memberId,label,hint,enabled:enabled&&ready(s)});
  if(!stretcherActive(s)){
    const targets=s.squad.members.filter(m=>patient(s,m.id)).map(m=>m.id);
    if(allowed(s))targets.unshift("sacha");
    if(wardAvailable(s))targets.push("ward");
    if(!targets.length)return null;
    for(const id of targets){
      const plan=pickup(world,s,id);
      const hint=winching(s)?RELEASE_WINCH:!plan?"À pied en vue à 2,8 m sur sol dégagé":plan.carriers.length?
        plan.carriers.map(k=>name(s,k)).join(" et "):"Portage manuel";
      offer("start",id,"Brancard · "+name(s,id),hint,!!plan);
    }
    return {title:"Brancard",hint:"Deux volontaires en Suivre ou portage manuel.",actions};
  }
  const subject=name(s,b.patient),zone=getZone(world,s.zone);
  const close=canSee(zone,s.player,b),crew=b.carriers.length;
  const mode=crew?b.carriers.map(k=>name(s,k)).join(" et "):"Manuel";
  const remaining=Math.ceil(duration(b)-b.elapsed)+" s";
  const post=destination(s),near=post&&dist(s.player,post)<=REACH;
  let hint;
  if(b.phase==="approach")hint="Porteurs en approche · "+mode;
  else if(b.phase==="stabilize")hint=close?stretcherHandling(s).step+" · "+remaining:"Rejoignez le blessé à pied.";
  else if(b.phase==="handoff")hint=stretcherHandling(s).step+" · Restez à l’arrêt · "+remaining;
  else if(loweringStretcher(b))hint=stretcherHandling(s).step+" · "+(b.phase==="lower-manual"?"Relais manuel":b.phase==="lower-crew"?"Changement de porteurs":"Interruption")+" · "+remaining;
  else if(dist(s.player,b)>5)hint="Revenez au brancard et contournez l’obstacle.";
  else if(!post)hint=wardGoal(world,s).label+" · Regroupez-vous au sas puis interagissez.";
  else hint=near?"Attendez au poste de soins.":"Guidez le brancard au poste de soins.";
  if(wardActive(s)&&s.zone==="operations")for(const [id,path] of Object.entries(WARD_EXITS)){
    const selected=s.ward.via===id;
    offer("via",id,path.label,selected?"Trajet sélectionné":id==="casino"?"Itinéraire court par le nord":"Coursive et rampe sud",!selected);
  }
  const replacement=pickup(world,s,b.patient,false,b.carriers);
  if(!loweringStretcher(b)&&replacement?.carriers.length===2)
    offer("crew",b.patient,crew?"Changer de porteurs":"Appeler deux porteurs",replacement.carriers.map(k=>name(s,k)).join(" et "),close);
  if(crew&&!loweringStretcher(b))offer("manual",b.patient,"Prendre le relais","Poser ensemble puis portage manuel · 1,55 m/s",close);
  if(b.phase==="carry")offer("stabilize",b.patient,"Stabiliser "+subject,"À pied à 2,8 m · 80 % ou moins",close&&b.stability<=80);
  offer("cancel",b.patient,"Interrompre le portage","Le blessé reste sur place.",true);
  return {title:subject+" · "+Math.ceil(b.stability)+" %",hint,actions};
}

export function releaseCarriers(s,b){
  for(const id of b.carriers)stop(member(s,id));
  b.carriers=[];
}

function lowerOrRelease(s,b,intent){
  if(b.carriers.length&&(loweringStretcher(b)||stretcherHandling(s).grip>=1)){
    const elapsed=loweringElapsed(s);
    b.phase="lower-"+intent;b.elapsed=elapsed;
    return true;
  }
  return false;
}

export function stretcherAction(world,s,id,memberId=""){
  const b=s.stretcher;
  if(!ready(s))return "Brancard indisponible.";
  if(s.dropshipTransfer?.kind==="medical"){
    const answer=cancelWorldDropshipTransfer(world,s);
    if(s.dropshipTransfer)return answer;
  }
  if(!here(s,stretcherActive(s)?b.patient:memberId))return "Brancard indisponible.";
  if(!stretcherActive(s)){
    if(id!=="start")return "Choisissez une personne à secourir.";
    if(winching(s))return RELEASE_WINCH;
    const plan=pickup(world,s,memberId||"sacha");
    if(!plan)return "À pied, approchez-vous du blessé et dégagez le passage.";
    if(memberId==="ward")s.ward??={...wardPatient(s),via:"casino",care:0};
    Object.assign(b,plan,{patient:memberId||"sacha",phase:plan.carriers.length?"approach":"stabilize",elapsed:0});
    for(const k of b.carriers)stop(member(s,k));
    if(s.morale)s.morale.rescue=null;
    signalField(s,"radio",b.x,b.y);
    return name(s,b.patient)+" · "+(b.carriers.length?"Porteurs appelés.":"Stabilisation manuelle.");
  }
  if(id==="via"&&wardActive(s)&&s.zone==="operations"&&Object.hasOwn(WARD_EXITS,memberId)){
    s.ward.via=memberId;
    return "Trajet · "+WARD_EXITS[memberId].label;
  }
  if(id==="cancel"){
    if(lowerOrRelease(s,b,"cancel"))return "Les porteurs posent le blessé avant de se libérer.";
    releaseCarriers(s,b);
    s.stretcher=idle(b.sacha,b.care);
    return "Portage interrompu. Le blessé reste sur place.";
  }
  if(!canSee(getZone(world,s.zone),s.player,b))return "Rejoignez le brancard.";
  if(id==="manual"&&b.carriers.length){
    if(lowerOrRelease(s,b,"manual"))return "Relais manuel · Les porteurs posent la civière.";
    releaseCarriers(s,b);
    waiting(b,"stabilize");
    return "Relais manuel · Restez près du blessé.";
  }
  if(id==="crew"&&!loweringStretcher(b)){
    const plan=pickup(world,s,b.patient,false,b.carriers);
    if(plan?.carriers.length!==2)return "Deux volontaires en Suivre doivent rejoindre le blessé.";
    if(lowerOrRelease(s,b,"crew"))return "Changement de porteurs · Posez ensemble.";
    releaseCarriers(s,b);Object.assign(b,plan);waiting(b,"approach");
    for(const id of b.carriers)stop(member(s,id));
    return "Deux porteurs rejoignent les poignées.";
  }
  if(id==="stabilize"&&b.phase==="carry"&&b.stability<=80){
    waiting(b,"stabilize");
    return "Stabilisation en cours.";
  }
  return "Secours déjà engagé.";
}

export function deliverPatient(s,b){
  const post=destination(s);
  if(wardActive(s))s.ward.care=Math.ceil(b.stability);
  else if(b.patient==="sacha")b.care=Math.ceil(b.stability);
  else{
    const m=member(s,b.patient);
    m.hp=Math.round(m.maxHp*(.5+.25*b.stability/100));
    m.hurt=2;
    for(const id of b.carriers)helped(s,member(s,id),m);
  }
  releaseCarriers(s,b);
  s.stretcher=idle(b.sacha,b.care);
  signalField(s,"confirm",post.x,post.y);
}

function orient(m,b,i){
  const p=grip(b,i),d=dist(m,p);
  m.stride=(m.stride+22*d)%40;
  m.moving=d>.0001;
  m.x=p.x;m.y=p.y;
  m.heading=Math.atan2(b.y-p.y,b.x-p.x);
  m.via=null;m.repath=0;
}

// Préparer toute la traversée avant de déplacer le premier porteur. Si la
// sortie est occupée, la civière et l'équipe restent du même côté du sas.
export function crossWardGate(world,s,door){
  const b=s.stretcher,z=getZone(world,s.zone),dest=getZone(world,door.to);
  if(!wardActive(s)||b.phase!=="carry")return "Attendez la stabilisation avant de franchir le sas.";
  const via=s.zone==="operations"?door.to:s.ward.via;
  if(!wardDoor(s,door))
    return "Passez par le casino ou par la rampe du bloc E.";
  if(!canSee(z,b,door)||!canSee(z,s.player,b,4.9))return "Rapprochez le brancard du sas.";
  const crew=b.carriers.map(id=>member(s,id));
  if(crew.some(m=>!candidate(s,m)))return "Regroupez les porteurs au sas.";
  const {exitX:x,exitY:y}=door;
  const heading=door.to==="lv426"&&via==="block-e"?Math.PI/2:
    door.to==="operations"&&via==="casino"?0:Math.PI;
  const pose={x,y,heading},lead=point(pose,crew.length?2.15:1.55);
  if(!fits(s,dest,pose,crew.length)||blocked(dest,lead.x,lead.y)||!clearSight(dest,pose,lead)||
     freightBlocked(s,dest,lead.x,lead.y,.43)||s.vehicles.some(v=>!v.airborne&&v.zone===dest.id&&vehicleDistance(v,lead.x,lead.y)<.43))
    return "Sortie occupée. Dégagez-la ou prenez l’autre trajet.";
  Object.assign(b,pose);
  Object.assign(s.ward,{zone:dest.id,x,y,via});
  crew.forEach((m,i)=>{
    m.zone=dest.id;
    stop(m);
    Object.assign(m,grip(b,i),{heading:i===0?heading-Math.PI:heading});
  });
  return lead;
}

// Un équipier regarde vers le centre, l’autre marche à reculons. La civière
// pivote suivant son petit angle, sans échanger les deux poignées en demi-tour.
function carry(s,zone,b,crew,dt){
  const post=destination(s),near=post&&canSee(zone,s.player,post),lead=near?post:s.player;
  const d=dist(b,lead),gap=near?.2:crew.length?2.05:1.15;
  if(d<=gap||dist(s.player,b)>5)return false;
  const angle=Math.atan2(lead.y-b.y,lead.x-b.x),delta=angle-b.heading;
  const turn=Math.atan2(Math.sin(2*delta),Math.cos(2*delta))/2;
  const yaw=b.heading+Math.max(-1.6*dt,Math.min(1.6*dt,turn));
  const travel=Math.min(d-gap,(stretcherSpeed(s)+.2)*dt);
  const next={x:b.x+Math.cos(angle)*travel,y:b.y+Math.sin(angle)*travel,heading:Math.atan2(Math.sin(yaw),Math.cos(yaw))};
  if(!fits(s,zone,next,crew.length,b)){
    next.heading=b.heading;
    if(!fits(s,zone,next,crew.length,b))return false;
  }
  Object.assign(b,next);
  const p=patient(s,b.patient);
  p.x=b.x;p.y=b.y;
  crew.forEach((m,i)=>orient(m,b,i));
  b.stability=Math.max(0,b.stability-travel*(crew.length?.55:1.1));
  return true;
}

export function stepStretcher(world,s,dt){
  if(!stretcherActive(s)||s.result!=="playing"||!here(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  if(s.dropshipTransfer?.kind==="medical")return;
  const b=s.stretcher,zone=getZone(world,s.zone);
  const crew=b.carriers.map(id=>member(s,id));
  if(crew.some(m=>!candidate(s,m))){
    releaseCarriers(s,b);waiting(b,"stabilize");
    signalField(s,"alarm",b.x,b.y);
    return;
  }
  if(hordeChoosing(s))return;
  if(b.phase==="approach"){
    crew.forEach((m,i)=>walk(zone,m,grip(b,i),s.career?.roster[m.id]?.injured?4.5:6,dt,s));
    if(crew.every((m,i)=>dist(m,grip(b,i))<.1)&&fits(s,zone,b,true)){
      crew.forEach((m,i)=>orient(m,b,i));
      waiting(b,"stabilize");
    }
    return;
  }
  for(const m of crew)m.moving=false;
  if(loweringStretcher(b)){
    if((b.elapsed+=dt)<duration(b)-1e-8)return;
    const intent=b.phase,previous=[...b.carriers];
    const plan=intent==="lower-crew"?pickup(world,s,b.patient,false,previous):null;
    releaseCarriers(s,b);
    if(intent==="lower-cancel")s.stretcher=idle(b.sacha,b.care);
    else if(plan?.carriers.length===2){
      Object.assign(b,plan);waiting(b,"approach");
      for(const id of b.carriers)stop(member(s,id));
    }else waiting(b,"stabilize");
    return;
  }
  if(b.phase==="stabilize"){
    if(!canSee(zone,s.player,b)){
      if(!lowerOrRelease(s,b,"manual"))b.elapsed=0;
      return;
    }
    if((b.elapsed+=dt)>=duration(b)-1e-8){
      b.stability=100;
      waiting(b,"carry");
      signalField(s,"power",b.x,b.y);
    }
    return;
  }
  const post=destination(s);
  const atPost=()=>post&&!s.player.moving&&canSee(zone,s.player,post)&&canSee(zone,b,post);
  if(b.phase==="handoff"){
    if(!atPost()){
      if(crew.length){const elapsed=reliftingElapsed(s);waiting(b,"stabilize");b.elapsed=elapsed}
      else waiting(b,"carry");
      return;
    }
    if((b.elapsed+=dt)>=duration(b)-1e-8)deliverPatient(s,b);
    return;
  }
  if(!atPost())carry(s,zone,b,crew,dt);
  if(s.hurt>0||crew.some(m=>m.hurt>0))b.stability=Math.max(0,b.stability-18*dt);
  if(b.stability<=20){
    waiting(b,"stabilize");
    signalField(s,"alarm",b.x,b.y);
  }else if(atPost())waiting(b,"handoff");
}

const exact=(obj,keys)=>obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const number=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;

export function restoreStretcher(world,s,legacy=false){
  if(!validWard(world,s))return false;
  const fresh=newStretcher(world);
  if(!fresh)return !Object.hasOwn(s,"stretcher");
  if(legacy&&!Object.hasOwn(s,"stretcher")){s.stretcher=fresh;return true;}
  const b=s.stretcher,z=getZone(world,ZONE);
  if(!z||!s.squad||!exact(b,Object.keys(fresh))||!exact(b.sacha,["x","y"])||
    !number(b.sacha.x,0,z.w)||!number(b.sacha.y,0,z.h)||
    (!(b.phase==="aboard"&&b.patient==="sacha")&&blocked(z,b.sacha.x,b.sacha.y,.34))||
    !Number.isInteger(b.care)||b.care<0||b.care>100||b.done!==(b.care>0)||typeof b.patient!=="string"||!Array.isArray(b.carriers)||
    ![0,2].includes(b.carriers.length)||!number(b.stability,0,100)||!number(b.heading,-Math.PI,Math.PI))return false;
  if(s.career&&s.career.stage!==5&&(b.done||dist(b.sacha,SACHA)>0))return false;
  if(b.done&&!canSee(z,b.sacha,AID_POST))return false;
  if(b.phase==="idle")return !b.patient&&!b.carriers.length&&b.elapsed===0&&b.heading===0&&b.stability===100&&
    b.x===b.sacha.x&&b.y===b.sacha.y;
  if(b.phase==="aboard"){
    const v=s.vehicles[s.seat],m=member(s,b.patient);
    if(!v||s.zone!==ZONE||v.zone!==ZONE||s.medevac?.carrier!==v.kind||
       b.x!==v.x||b.y!==v.y||b.heading!==v.heading||b.elapsed!==0||b.carriers.length||b.stability<1)return false;
    return b.patient==="sacha"?allowed(s)&&b.sacha.x===b.x&&b.sacha.y===b.y:
      !!m&&m.aboard&&m.recruited&&!m.hp&&!memberLost(s,m)&&m.x===b.x&&m.y===b.y;
  }
  if(!here(s)||!["approach","stabilize","carry","handoff"].includes(b.phase)&&!loweringStretcher(b)||
    !number(b.elapsed,0,duration(b))||b.elapsed>=duration(b)||
    (b.phase==="approach"||b.phase==="carry")&&b.elapsed!==0)return false;
  const p=patient(s,b.patient);
  const hereZone=getZone(world,s.zone),post=destination(s);
  if(!p||b.x!==p.x||b.y!==p.y||!fits(s,hereZone,b,b.carriers.length))return false;
  if(b.phase==="handoff"&&(!post||!canSee(hereZone,s.player,post)||!canSee(hereZone,b,post)))return false;
  if(((b.phase==="approach"||loweringStretcher(b))&&b.carriers.length!==2)||(b.phase==="handoff"&&b.stability<=20))return false;
  if(new Set(b.carriers).size!==b.carriers.length)return false;
  return b.carriers.every((id,i)=>{
    const m=member(s,id);
    return present(s,m)&&m.hp>0&&(b.phase==="approach"||dist(m,grip(b,i))<.001);
  });
}
