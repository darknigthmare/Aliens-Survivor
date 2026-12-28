// ORI · la civière occupe la cabine médicale du transport. Aucun duplicata
// du patient ni des soins dans le véhicule. L’unique jauge reste sur la civière.
import {clearSight,getZone,transferVehicle,vehicleNear,cancelWorldDropshipTransfer} from "./world-engine.mjs";
import {AID_POST,newStretcher,stretcherAlignment,releaseCarriers,deliverPatient} from "./world-stretcher.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {signalField} from "./field-cues.mjs";
import {helped} from "./world-specialists.mjs";

const DURATION=3, ZONE=AID_POST.zone;
const label=v=>v.kind==="apc"?"APC":"Cheyenne";
const mobile=v=>v?.kind==="apc"||v?.kind==="dropship";
const ready=s=>!!s.medevac&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const passenger=s=>s.squad.members.find(m=>m.id===s.stretcher.patient);
const medic=s=>s.squad.members.find(m=>m.role==="medic"&&m.recruited&&m.aboard&&m.hp>0);
const speedLimit=v=>v.airborne?35:15;
const reserved=(s,v)=>s.relief?.phase==="transit"&&s.relief.carrier===v.kind;
const parked=v=>!v.airborne&&Math.abs(v.speed)<=.05;
const atPost=(world,v)=>parked(v)&&vehicleDistance(v,AID_POST.x,AID_POST.y)<=3&&
  clearSight(getZone(world,ZONE),v,AID_POST);

export function newMedevac(world){
  if(newStretcher(world))return {carrier:"",elapsed:0};
}

export function restoreMedevac(world,s,legacy=false){
  const fresh=newMedevac(world);
  if(!fresh)return !Object.hasOwn(s,"medevac");
  if(legacy&&!Object.hasOwn(s,"medevac"))s.medevac=fresh;
  const t=s.medevac,b=s.stretcher,v=s.vehicles[s.seat];
  if(!t||!b||Object.keys(t).length!==2||!Number.isFinite(t.elapsed)||t.elapsed<0||t.elapsed>=DURATION)return false;
  if(b.phase!=="aboard")return t.carrier===""&&t.elapsed===0;
  // La posture, l’identité et le statut du blessé sont contrôlés par restoreStretcher.
  return !legacy&&mobile(v)&&v.kind===t.carrier&&!reserved(s,v)&&s.zone===ZONE&&v.zone===ZONE&&
    s.player.x===v.x&&s.player.y===v.y&&(!t.elapsed||atPost(world,v));
}

// Le joueur rejoint le marchepied. Les deux porteurs peuvent rester en
// retrait mais le blessé doit avoir un accès direct à la même coque.
function loadingIssue(world,s,v){
  if(s.stretcher.patient==="ward")return "Noa · Rejoignez à pied le relais indiqué.";
  if(s.stretcher.phase!=="carry")return "Attendez la stabilisation du blessé.";
  if(s.seat!==-1||s.zone!==ZONE||!mobile(v))return "À pied, approchez à 2 m de l’APC ou du Cheyenne posé.";
  if(reserved(s,v))return "Cabine réservée au convoi médical.";
  const z=getZone(world,ZONE),b=s.stretcher;
  if(distance(s.player,b)>5||vehicleDistance(v,b.x,b.y)>5||!clearSight(z,b,v)||!clearSight(z,s.player,v)||
    !clearSight(z,s.player,b))return "Rapprochez le brancard de la coque et dégagez le passage.";
  return "";
}

function unloadingIssue(v){
  if(v.airborne)return "Posez le Cheyenne pour débarquer.";
  if(!parked(v))return "Immobilisez le véhicule pour débarquer.";
  return "";
}

export function medevacStatus(world,s){
  if(s.stretcher?.patient==="ward")return null;
  if(!s.medevac||!["carry","aboard"].includes(s.stretcher?.phase))return null;
  if(s.dropshipTransfer?.kind==='medical')return {title:'Transfert médical du Cheyenne',hint:'Approche puis chargement · Gardez le passage et la rampe dégagés.',
    actions:[{id:'cancel',label:'Annuler le transfert',hint:'Reprendre au point de départ',enabled:ready(s)}]};
  const b=s.stretcher,t=s.medevac,subject=passenger(s)?.name??"Sacha";
  if(b.phase==="carry"){
    const v=vehicleNear(s)?.v,issue=loadingIssue(world,s,v);
    return {title:"Transport médical",hint:issue||"Le médecin embarqué stabilise le blessé.",
      actions:[{id:"load",label:mobile(v)?"Embarquer · "+label(v):"Embarquer le brancard",
        hint:issue||"Charger "+subject+" et prendre les commandes",enabled:ready(s)&&!issue}]};
  }
  const v=s.vehicles[s.seat],issue=unloadingIssue(v),aid=medic(s);
  const title=subject+" · "+label(v)+" · "+Math.ceil(b.stability)+" %";
  const speed=Math.abs(v.speed)>speedLimit(v)?"Ralentissez":"Conduite douce";
  const hint=t.elapsed?"Soins · Restez à l’arrêt "+Math.ceil(DURATION-t.elapsed)+" s":
    (aid?aid.name+" aux soins":"Sans médecin")+" · "+speed+" ≤ "+speedLimit(v)+" m/s · Arrêt 3 s à 3 m du poste";
  return {title,hint,actions:[{id:"unload",label:"Débarquement d’urgence",hint:issue||"Poursuivre le portage à pied",
    enabled:ready(s)&&!issue}]};
}

export function nearbyMedevac(world,s){
  if(!ready(s))return null;
  const status=medevacStatus(world,s),a=status?.actions[0];
  if(!a?.enabled)return null;
  return {type:"medevac",zone:ZONE,x:s.player.x,y:s.player.y,d:0,id:a.id,label:a.label};
}

function relocate(s,b,p,aboard){
  b.x=p.x;b.y=p.y;b.heading=p.heading;
  if(b.patient==="sacha"){
    b.sacha.x=p.x;b.sacha.y=p.y;
  }else{
    const m=passenger(s);
    m.x=p.x;m.y=p.y;m.aboard=aboard;
  }
}

// Essayer d’abord la position de sortie validée par le moteur, puis un
// côté libre à portée de bras. Aucun changement de siège en cas d’échec.
export function medevacExitPlan(world,s,exit){
  const z=getZone(world,ZONE),v=s.vehicles[s.seat];
  const base=Math.atan2(exit.y-v.y,exit.x-v.x);
  for(const turn of [0,1,-1,2,-2,3,-3]){
    const a=base+turn*Math.PI/6;
    const point={x:exit.x+Math.cos(a)*1.25,y:exit.y+Math.sin(a)*1.25};
    const plan=stretcherAlignment(s,z,point,false);
    if(plan&&clearSight(z,exit,plan))return plan;
  }
  return stretcherAlignment(s,z,exit,false);
}

export function medevacAction(world,s,id,immediate=false,reservedRiders=null){
  if(!ready(s))return "Transport médical indisponible.";
  if(s.dropshipTransfer&&!immediate)return cancelWorldDropshipTransfer(world,s);
  const b=s.stretcher,t=s.medevac;
  if(id==="load"&&!t.carrier){
    const v=vehicleNear(s)?.v,issue=loadingIssue(world,s,v);
    if(issue)return issue;
    const answer=transferVehicle(world,s,null,immediate,{kind:"medical",litter:{x:b.x,y:b.y,heading:b.heading,patient:b.patient},reservedRiders});
    if(s.seat<0)return answer;
    releaseCarriers(s,b);
    b.phase="aboard";b.elapsed=0;
    t.carrier=v.kind;t.elapsed=0;
    relocate(s,b,v,true);
    return "Brancard à bord · "+label(v)+(medic(s)?" · Médecin présent.":" · Conduisez doucement.");
  }
  if(id==="unload"&&t.carrier&&b.phase==="aboard"){
    const issue=unloadingIssue(s.vehicles[s.seat]);
    if(issue)return issue;
    let plan;
    const payload={kind:'medical',litter:null,reservedRiders};
    const answer=transferVehicle(world,s,exit=>{
      plan=medevacExitPlan(world,s,exit);
      if(plan)payload.litter={x:plan.x,y:plan.y,heading:plan.heading,patient:b.patient};
      return !!plan;
    },immediate,payload);
    if(s.seat>=0)return answer;
    t.carrier="";t.elapsed=0;
    relocate(s,b,plan,false);
    b.phase=b.stability<=20?"stabilize":"carry";
    return b.phase==="carry"?"Brancard au sol · Portage manuel.":"Brancard au sol · Stabilisez le blessé.";
  }
  return "Transfert indisponible.";
}

export function stepMedevac(world,s,dt){
  if(s.dropshipTransfer?.kind==="medical"||!s.medevac?.carrier||!ready(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  const b=s.stretcher,v=s.vehicles[s.seat],t=s.medevac,aid=medic(s);
  const speed=Math.abs(v.speed),delta=v.heading-b.heading;
  const yaw=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))/dt;
  const strain=Math.max(0,speed-speedLimit(v))*.7+Math.max(0,yaw-.6)*Math.min(speed,14)*.9;
  const critical=b.stability<=20;
  // À vitesse modérée le médecin peut intervenir. Sans médecin la civière
  // immobilisée stabilise lentement le blessé jusqu’au seuil de transport.
  const recovery=strain?0:aid?4:parked(v)&&b.stability<45?Math.min(1,(45-b.stability)/dt):0;
  b.stability=Math.min(100,Math.max(1,b.stability+dt*(recovery-strain*(aid?.5:1))));
  if(!critical&&b.stability<=20)signalField(s,"alarm",v.x,v.y);
  relocate(s,b,v,true);
  if(!atPost(world,v)){t.elapsed=0;return;}
  if((t.elapsed+=dt)<DURATION-1e-8)return;
  if(b.patient==="sacha"){
    b.sacha.x=AID_POST.x;b.sacha.y=AID_POST.y;
  }else if(aid)helped(s,aid,passenger(s));
  // L’équipier rétabli devient un passager ordinaire et descend avec le joueur.
  deliverPatient(s,b);
  t.carrier="";t.elapsed=0;
}
