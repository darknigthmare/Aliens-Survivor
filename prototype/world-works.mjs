// ORI — three service bays east of the pad. The goods sit in recessed
// cradles until gripped. A gantry over each bay doubles as a foot fallback.
import {clearSight,getZone} from "./world-engine.mjs";
import {vehicleFits,LOADER_LOAD} from "./world-vehicles.mjs";
import {heldCrate,freightBlocked} from "./world-freight.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {signalField} from "./field-cues.mjs";

const ZONE="lv426";
const point=(x,label)=>Object.freeze({x,y:451,zone:ZONE,route:"works",label});
const bay=(id,name,x,label,end,dock,done)=>Object.freeze({id,name,from:point(x,label),to:point(end,dock),done});
export const WORKS=Object.freeze([
  bay("salvage","Décombres",1040,"Saisir les décombres",1051,"Vider la benne","Accès dégagé"),
  bay("power","Générateur",1059,"Lever le générateur",1070,"Brancher le groupe","Ventilation renforcée"),
  bay("brace","Étai",1078,"Saisir l’étai",1089,"Étayer la cloison","Cloison renforcée")
]);
export const RIG_SECONDS=10,SECURE_SECONDS=2;
const enabled=w=>(w.id==="hadley"||w.id==="hadley-horde")&&w.start?.zone===ZONE;
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const loader=s=>s.vehicles.find(v=>v.kind==="loader");
const active=s=>s.vehicles[s.seat];
const pointOf=v=>({x:v.x+LOADER_LOAD.offset*Math.cos(v.heading),y:v.y+LOADER_LOAD.offset*Math.sin(v.heading),zone:v.zone});
const carrying=w=>w?.method==="loader"&&["carry","secure"].includes(w.phase);
export function worksLoad(s){
  if(!carrying(s.works))return null;
  const v=loader(s);
  return v?pointOf(v):null;
}
export function newWorks(world){
  if(enabled(world))return {index:0,phase:"idle",method:"",elapsed:0,powered:false,braced:false,driven:0};
}
export function inheritWorks(world,s,next){
  if(!enabled(world)||!s.works)return;
  // Completed installations survive a deployment change. The depot resets
  // a suspended load in its own cradle when the fleet returns to base.
  const {index,driven,powered,braced}=s.works;
  Object.assign(next.works,{index,driven,powered,braced,phase:braced?"complete":index?"ready":"idle"});
}
function canTake(s,v,job){
  const at=job.from,d=range(v,at);
  const ahead=(at.x-v.x)*Math.cos(v.heading)+(at.y-v.y)*Math.sin(v.heading);
  return d<=3.5&&d>.2&&ahead>=d*.58;
}
const canFit=(s,v,z)=>{
  const at=pointOf(v);
  return vehicleFits(v,z,s.vehicles,true)&&!freightBlocked(s,z,at.x,at.y,LOADER_LOAD.radius);
};
const atSocket=(v,job)=>range(pointOf(v),job.to)<=2.35;
const stopped=v=>Math.abs(v.speed)<=.1;
const manual=s=>s.seat<0&&s.zone===ZONE&&(!s.stretcher||s.stretcher.phase==="idle");
const atPanel=(s,job)=>manual(s)&&range(s.player,job.from)<=2.8;
export function restoreWorks(world,s,legacy){
  const fresh=newWorks(world);
  if(!fresh)return !Object.hasOwn(s,"works");
  if(legacy){
    if(Object.hasOwn(s,"works"))return false;
    s.works=fresh;
  }
  const w=s.works;
  if(!w||typeof w!=="object"||Object.keys(w).length!==Object.keys(fresh).length||
    !Object.keys(fresh).every(k=>Object.hasOwn(w,k))||!Number.isInteger(w.index)||w.index<0||w.index>3||
    !Number.isInteger(w.driven)||w.driven<0||w.driven>w.index||
    w.powered!==(w.index>=2)||w.braced!==(w.index===3)||!Number.isFinite(w.elapsed)||w.elapsed<0)return false;
  if(!w.method)return w.method===""&&!w.elapsed&&w.phase===(w.index===3?"complete":w.index?"ready":"idle");
  const job=WORKS[w.index];
  if(!job)return false;
  if(w.method==="winch")return w.phase==="rig"&&w.elapsed<RIG_SECONDS&&atPanel(s,job);
  const v=loader(s);
  if(!carrying(w)||!v||heldCrate(s)||s.recovery?.patient==="carried"||s.recovery?.tow==="loader"||
    !canFit(s,v,getZone(world,v.zone)))return false;
  if(w.phase==="carry")return !w.elapsed;
  return w.elapsed<SECURE_SECONDS&&active(s)===v&&stopped(v)&&atSocket(v,job);
}
export function worksGoal(world,s){
  const w=s.works,job=w&&WORKS[w.index];
  if(!job)return;
  if(carrying(w)&&active(s)?.kind!=="loader"){
    const {x,y,zone}=loader(s);
    return {x,y,zone,route:"works",label:"Retrouver le Power Loader"};
  }
  if(carrying(w))return job.to;
  return s.seat<0?{...job.from,label:"Treuil · "+job.name}:job.from;
}
export function worksPoints(s){
  const p=worksGoal(null,s);
  return p?[p]:[];
}
export function worksStatus(s){
  if(s.trailer)return null;
  const w=s.works,job=w&&WORKS[w.index],v=active(s);
  if(!job||s.zone!==ZONE||s.result!=="playing"||v&&v.kind!=="loader")return null;
  const p=worksGoal(null,s),d=range(v??s.player,p);
  if(!carrying(w)&&w.phase!=="rig"&&d>(v?16:6))return null;
  let hint=job.from.label,percent=0,danger=false;
  if(w.phase==="rig"||w.phase==="secure"){
    const duration=w.phase==="rig"?RIG_SECONDS:SECURE_SECONDS;
    hint=(w.phase==="rig"?"Gardez le treuil en marche":"Restez à l’arrêt")+" · "+(duration-w.elapsed).toFixed(1).replace(".",",")+" s";
    percent=w.elapsed*100/duration;
  }else if(!v)hint=carrying(w)?"Reprenez les commandes de l’engin":"Treuil à pied · Restez près du pupitre";
  else if(heldCrate(s)||s.recovery?.patient==="carried"){hint="Libérez les pinces";danger=true;}
  else if((carrying(w)?atSocket(v,job):canTake(s,v,job))){
    hint=stopped(v)?p.label:"Freinez pour manœuvrer";
  }else{
    const a=Math.atan2(p.y-v.y,p.x-v.x)-v.heading;
    hint=(Math.cos(a)>.94?"Devant":Math.sin(a)>0?"À droite":"À gauche")+" · "+Math.ceil(d)+" m";
  }
  return {title:"Chantier "+(w.index+1)+"/3 · "+job.name,hint,percent,danger};
}
export function nearbyWorks(world,s){
  if(s.trailer)return;
  const w=s.works,job=w&&WORKS[w.index],v=active(s);
  if(!job||s.zone!==ZONE||s.result!=="playing"||hordeChoosing(s))return;
  function action(id,at,label){return {...at,label,d:range(v??s.player,at),type:"works",id};}
  if(!v){
    if(carrying(w)||!atPanel(s,job))return;
    if(w.phase==="rig")return action("cancel",job.from,"Arrêter le treuil");
    return action("rig",job.from,"Treuil · "+job.name);
  }
  if(v.kind!=="loader"||!stopped(v)||heldCrate(s)||s.recovery?.patient==="carried"||s.recovery?.tow)return;
  if(w.phase==="secure")return action("cancel",job.to,"Suspendre la pose");
  if(w.phase==="carry"){
    if(atSocket(v,job))return action("secure",job.to,job.to.label);
    if(range(pointOf(v),job.from)<=2.35)return action("reset",job.from,"Reposer sur le berceau");
    return;
  }
  const z=getZone(world,s.zone);
  if(w.phase!=="rig"&&canTake(s,v,job)&&canFit(s,v,z)&&clearSight(z,v,job.from))
    return action("grip",job.from,job.from.label);
}
const park=w=>Object.assign(w,{phase:w.index?"ready":"idle",method:"",elapsed:0});
export function interruptWorks(s){
  const w=s.works;
  if(w?.phase==="rig")park(w);
  if(w?.phase==="secure")Object.assign(w,{phase:"carry",elapsed:0});
}
export function worksAction(world,s,id){
  const a=nearbyWorks(world,s),w=s.works;
  if(!a||id!==a.id)return "";
  const job=WORKS[w.index];
  if(id==="cancel"){interruptWorks(s);return "Manœuvre interrompue.";}
  if(id==="reset"){
    park(w);signalField(s,"loaderLower",a.x,a.y);return "Charge reposée.";
  }
  if(id==="rig"){
    Object.assign(w,{phase:"rig",method:"winch",elapsed:0});
    signalField(s,"loaderGrip",a.x,a.y);
    return "Treuil engagé · Restez près du pupitre.";
  }
  const v=active(s);
  v.speed=0;v.flash=.18;
  Object.assign(w,{phase:id==="grip"?"carry":"secure",method:"loader",elapsed:0});
  signalField(s,id==="grip"?"loaderGrip":"loaderLower",a.x,a.y,v.heading);
  return id==="grip"?job.name+" · "+job.to.label:"Pose en cours · Restez à l’arrêt.";
}
export function stepWorks(world,s,dt){
  const w=s.works;
  if(!w||s.result!=="playing"||hordeChoosing(s)||!Number.isFinite(dt)||dt<=0)return;
  const rig=w.phase==="rig";
  if(!rig&&w.phase!=="secure")return;
  const job=WORKS[w.index],v=active(s);
  if(rig?!atPanel(s,job):v?.kind!=="loader"||!stopped(v)||!atSocket(v,job)){
    interruptWorks(s);return;
  }
  w.elapsed+=Math.min(.05,dt);
  if(w.elapsed+1e-8<(rig?RIG_SECONDS:SECURE_SECONDS))return;
  if(!rig)w.driven++;
  w.index++;park(w);
  w.powered=w.index>=2;w.braced=w.index===3;
  if(w.braced)w.phase="complete";
  signalField(s,w.index===2?"power":"confirm",job.to.x,job.to.y);
}
