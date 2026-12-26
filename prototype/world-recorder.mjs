// ORI — sortie 11. Le drone survole le terrain. Le joueur et l’équipe restent
// soumis aux collisions ordinaires. Seule la distance sur le trajet est sauvée.
import {signalField} from "./field-cues.mjs";

export const RECORDER_SHIFT=Object.freeze({
  title:"La boîte noire",
  brief:"Le drone des archives attend au relais. Si une ligne manque, réamorcez son poste. Accompagnez le drone à pied jusqu’à la balise, récupérez le registre des disparus et guidez-le au quai. Deux équipiers proches peuvent accélérer le retour."
});
export const recorderCalls={
  airPatch:["Abri","Les pompes se taisent. Amorcez la batterie de secours au nord."],
  navPatch:["Tour","Sans guidage, le drone ne décollera pas. Alimentez la tour à l’est."],
  patching:["Régie","Gardez le contact avec le poste pendant le couplage."],
  launch:["Archives","La ligne est ouverte. Lancez le drone au relais 06."],
  outbound:["Archives","Restez dans le cercle bleu à pied. Le drone vous attendra si vous décrochez."],
  pickup:["Balise","Registre retrouvé. Confirmez le chargement à pied sous le drone."],
  inbound:["Archives","Boîte arrimée. Escortez le drone vers l’ouest. Attention aux conduits."],
  archived:["Quai","Registre reçu. Rassemblez les survivants sur la plateforme."]
};
const site=(id,x,y,label)=>Object.freeze({id,x,y,label,zone:"lv426",route:"frontier-"+id});
const posts={
  airPatch:site("airPatch",1019,402,"Réamorcer les pompes"),
  navPatch:site("navPatch",1039,418,"Réamorcer le guidage"),
  launch:site("launch",1019,418,"Lancer le drone des archives"),
  pickup:site("pickup",1034,459,"Charger la boîte noire"),
  dock:site("dock",1000,454,"Quai des archives")
};
export const initialCall=links=>["","navPatch","airPatch","launch"][links];
export const escortRadius=6;
const near=(a,b,r)=>a.zone===b.zone&&Math.hypot(a.x-b.x,a.y-b.y)<=r;
const onFoot=(s,p,r)=>s.seat<0&&s.zone===p.zone&&Math.hypot(s.player.x-p.x,s.player.y-p.y)<=r;
const patchTime=f=>6-f.reserves;
const flying=f=>f.phase==="outbound"||f.phase==="inbound";

function track(start,bend,end){
  const first=Math.hypot(bend.x-start.x,bend.y-start.y);
  return {start,bend,end,first,length:first+Math.hypot(end.x-bend.x,end.y-bend.y)};
}
export const tracks={
  outbound:track(posts.launch,{x:1034,y:432},posts.pickup),
  inbound:track(posts.pickup,{x:1016,y:459},posts.dock)
};
export function recorderPoint(f){
  if(!flying(f))return posts[f.phase==="patching"?initialCall(f.links):f.phase];
  const {start,bend,end,first,length}=tracks[f.phase],early=f.elapsed<first;
  const a=early?start:bend,b=early?bend:end;
  const t=early?f.elapsed/first:(f.elapsed-first)/(length-first);
  return {id:"drone",route:"frontier-drone",zone:"lv426",x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,
    heading:Math.atan2(b.y-a.y,b.x-a.x),label:f.phase==="outbound"?"Escorter le drone vers la balise":"Ramener le registre au quai"};
}
export function recorderTeam(s,p){
  let n=0;
  for(const m of s.squad.members)
    if(m.recruited&&m.hp&&!m.aboard&&!s.career.roster[m.id].lost&&near(m,p,escortRadius)&&++n===2)break;
  return n;
}
export function recorderMeter(s){
  const f=s.frontier,p=recorderPoint(f),flight=flying(f),patch=f.phase==="patching";
  const duration=flight?tracks[f.phase].length:patch?patchTime(f):0;
  const interrupted=!!duration&&!onFoot(s,p,flight?escortRadius:4);
  const title=flight?(f.phase==="inbound"?"Retour au quai":"Vers la balise"):patch?"Batterie de secours":p.label;
  const hint=interrupted?"Revenez à pied dans le cercle":flight?"Escorte · "+recorderTeam(s,p)+"/2 en appui · restez à pied":
    patch?"Maintenez la liaison à pied":f.phase==="pickup"?"Confirmez sous le drone":"Rejoignez le poste à pied";
  return {title,hint,interrupted,duration,left:duration-f.elapsed,unit:flight?"m":"s",fraction:duration?f.elapsed/duration:0};
}

export function validRecorder(f){
  const first=initialCall(f.links);
  const phases=first==="launch"?[]:[first,"patching"];
  phases.push("launch","outbound","pickup","inbound","archived");
  const phase=f.phase==="done"?"archived":f.phase,index=phases.indexOf(phase);
  if(index<0||f.phase==="archived"||f.log.length<=index)return false;
  // Chaque étape a exactement un appel. Refuser les sauts de trajet, même
  // quand la mission précédente était déjà à la phase « done ».
  if(!phases.slice(0,index+1).every((id,i)=>f.log.at(i-index-1)===id))return false;
  if(flying(f))return f.elapsed<tracks[f.phase].length;
  return phase==="patching"?f.elapsed<patchTime(f):f.elapsed===0;
}
function change(s,phase,radio){
  s.frontier.phase=phase;s.frontier.elapsed=0;
  return radio(s,phase==="done"?"archived":phase);
}
export function recorderAction(s,radio){
  const f=s.frontier,p=recorderPoint(f);
  const next={airPatch:"patching",navPatch:"patching",launch:"outbound",pickup:"inbound"}[f.phase];
  if(!next||!onFoot(s,p,2.8))return "";
  signalField(s,next==="inbound"?"alarm":"power",p.x,p.y);
  return change(s,next,radio);
}
export function stepRecorder(world,s,dt,warn,radio){
  const f=s.frontier;
  if(f.phase==="patching"&&onFoot(s,recorderPoint(f),4)){
    f.elapsed+=dt;
    if(f.elapsed+1e-8>=patchTime(f))change(s,"launch",radio);
  }else if(flying(f)){
    const p=recorderPoint(f);
    if(!onFoot(s,p,escortRadius))return;
    const before=f.elapsed,leg=tracks[f.phase],out=f.phase==="outbound";
    f.elapsed+=dt*(2.55+.18*f.reserves+.42*recorderTeam(s,p));
    if(before<leg.first&&f.elapsed>=leg.first)warn(world,s,out?3:2);
    if(!out&&before<1&&f.elapsed>=1)warn(world,s,1);
    if(f.elapsed+1e-8<leg.length)return;
    signalField(s,"confirm",leg.end.x,leg.end.y);
    change(s,out?"pickup":"done",radio);
  }
}

export function recorderEnding(s){
  const missing=s.squad.members.filter(m=>s.career.roster[m.id].lost||(m.recruited&&!m.hp)).map(m=>m.name);
  const line=["","La tour a guidé le dernier vol sur batterie.","Les pompes ont tenu sur batterie.","Les deux postes ont reçu une copie."][s.frontier.links];
  return {id:missing.length?"names":"intact",title:missing.length?"Présents à l’appel":"Le registre complet",
    text:line+" "+(missing.length?"Le quai diffuse les noms des disparus. "+missing.join(", ")+".":"Toute l’équipe est en vie. Les familles ont retrouvé le registre du quai.")};
}
