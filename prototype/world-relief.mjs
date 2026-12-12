// Original two-shift continuation. No changes to the first three mission IDs.
// The transport retains its patients even if the driver leaves or changes seats.
import {signalField} from "./field-cues.mjs";

export const RELIEF_SHIFTS=Object.freeze([
  {title:"Sous pression",brief:"Gagnez le monte-charge au sud-est. Isolez la fuite, éteignez le feu et rétablissez le courant. Ramenez les occupants à l’abri puis regroupez votre équipe sur la plateforme."},
  {title:"Le dernier convoi",brief:"Au Power Loader, dégagez Liv à l’est du quai et déposez-la aux soins. Stationnez ensuite en APC ou en Cheyenne sur la piste de transfert. Conduisez les rescapés au poste médical à l’est avant de rentrer à pied sur la plateforme."}
]);
export const TRANSFER=Object.freeze({zone:"lv426",x:1019,y:445,radius:7,duration:2.5,route:"relief-load",label:"Piste de transfert"});
export const TRIAGE=Object.freeze({zone:"lv426",x:1108,y:445,radius:10,duration:5,route:"relief-drop",label:"Poste médical Est"});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const transport=v=>v?.kind==="apc"||v?.kind==="dropship";
const parked=(v,point)=>transport(v)&&!v.airborne&&v.zone===point.zone&&Math.abs(v.speed)<=.4&&distance(v,point)<=point.radius;
const aboard=(s,v)=>v?.kind===s.relief.carrier;
const atStation=(s,v,p)=>parked(v,p)&&!s.recovery?.tow;
export function beginRelief(rescued=0){
  return {rescued,phase:"awaiting",carrier:"",elapsed:0,stability:100};
}
// An unstable patient needs up to five extra seconds at triage. The count is
// fixed while parked since strain only accrues at high speed.
export const transferDuration=b=>b.phase==="awaiting"?TRANSFER.duration:
  TRIAGE.duration+Math.ceil((100-b.stability)/20);
export function validRelief(s){
  const stage=s.career?.stage;
  if(stage!==3&&stage!==4)return !Object.hasOwn(s,"relief");
  if(!s.recovery||!s.incident||!s.morale||!s.base)return false;
  const b=s.relief;
  if(!b||typeof b!=="object"||Array.isArray(b)||Object.keys(b).length!==5||
     !Number.isInteger(b.rescued)||!Number.isFinite(b.elapsed)||b.elapsed<0||
     !Number.isFinite(b.stability)||b.stability<0||b.stability>100)return false;
  if(stage===3?b.rescued!==0:b.rescued<1||b.rescued>3)return false;
  const v=s.vehicles[s.seat];
  if(b.phase==="awaiting")return b.carrier===""&&b.stability===100&&b.elapsed<TRANSFER.duration&&
    (!b.elapsed||stage===4&&s.recovery.patient==="safe"&&atStation(s,v,TRANSFER));
  if(stage!==4||s.recovery.patient!=="safe"||!s.vehicles.some(t=>transport(t)&&aboard(s,t)))return false;
  if(b.phase==="delivered")return b.elapsed===0;
  return b.phase==="transit"&&b.elapsed<transferDuration(b)&&(!b.elapsed||aboard(s,v)&&atStation(s,v,TRIAGE));
}
export function convoyPoints(s){
  if(s.career?.stage!==4||s.recovery.patient!=="safe"||s.relief.phase==="delivered")return [];
  return s.relief.phase==="transit"?[TRIAGE]:[TRANSFER,TRIAGE];
}
export function convoyGoal(s){
  const b=s.relief,loading=b.phase==="awaiting",v=s.vehicles[s.seat];
  if(!transport(v)||(!loading&&!aboard(s,v))){
    const available=s.vehicles.filter(t=>transport(t)&&(loading||aboard(s,t)));
    const ref=available.sort((a,b)=>distance(a,s.player)-distance(b,s.player))[0];
    return {...ref,label:"Rejoindre "+(ref.kind==="apc"?"l’APC":"le Cheyenne")};
  }
  const target=loading?TRANSFER:TRIAGE;
  const close=distance(v,target)<=target.radius;
  const label=s.recovery.tow?"Libérer le treuil":!close?target.label:v.airborne?"Poser le Cheyenne":
    Math.abs(v.speed)>.4?"Freiner et rester à l’arrêt":loading?"Embarquement des rescapés":"Transfert à l’équipe médicale";
  return {...target,label};
}
export const convoyCount=s=>s.relief.rescued+1;
export const convoyCondition=s=>s.relief.stability>=80?"Stable":s.relief.stability>=45?"Fragile":"Sous surveillance";
export function stepConvoy(s,dt){
  if(s.career?.stage!==4||s.recovery.patient!=="safe"||s.result!=="playing")return;
  const b=s.relief,v=s.vehicles[s.seat];
  if(b.phase==="delivered")return;
  const loading=b.phase==="awaiting",target=loading?TRANSFER:TRIAGE;
  if(!loading&&aboard(s,v)){
    // Patients tolerate a steady ride. A medic in the same vehicle reduces strain.
    const strain=Math.max(0,Math.abs(v.speed)-(v.airborne?42:18));
    if(strain>0){
      const medic=s.squad.members.some(m=>m.role==="medic"&&m.aboard&&m.hp>0);
      b.stability=Math.max(0,b.stability-strain*dt*(medic?.8:1.6));
    }
  }
  if(!atStation(s,v,target)||(!loading&&!aboard(s,v))){b.elapsed=0;return;}
  b.elapsed+=dt;
  if(b.elapsed+1e-8<transferDuration(b))return;
  b.elapsed=0;
  b.carrier=v.kind;
  b.phase=loading?"transit":"delivered";
  signalField(s,loading?"door":"confirm",target.x,target.y);
}
export function reliefSummary(s){
  if(!s.relief)return "";
  if(s.career.stage===3)return "Monte-charge · "+s.incident.saved+" / 3 à l’abri";
  const b=s.relief,n=convoyCount(s),carrier=b.carrier==="apc"?"APC":"Cheyenne";
  if(b.phase==="delivered")return n+" personnes transférées · "+carrier+" · "+convoyCondition(s)+" · "+Math.ceil(b.stability)+" %";
  if(b.phase==="transit")return n+" à bord · "+carrier+" · "+convoyCondition(s)+" · "+Math.ceil(b.stability)+" %";
  return b.rescued+" du monte-charge · Liv "+({waiting:"à secourir",carried:"au Power Loader",safe:"au quai"})[s.recovery.patient];
}
