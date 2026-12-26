// Évacuation ORI en exploration libre. Les deux parcours empruntent les
// accès existants et rejoignent chacun une équipe de soins à l’extérieur.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {doorSealed} from "./world-defense.mjs";

export const NOA=Object.freeze({zone:"operations",x:22,y:15});
export const WARD_ROUTE="stretcher-ward";
export const WARD_EXITS=Object.freeze({
  casino:{label:"Passerelle du casino",zone:"lv426",x:1099,y:727},
  "block-e":{label:"Ascenseur du bloc E",zone:"lv426",x:1202,y:830}
});
export const wardActive=s=>s.stretcher?.patient==="ward";
export const wardAvailable=s=>s.worldId==="hadley"&&!!s.stretcher&&!s.career&&!s.ward?.care;
export const wardPatient=s=>s.ward??NOA;
export const wardPost=s=>s.ward?.zone==="lv426"?WARD_EXITS[s.ward.via]:null;
export const wardMarker=s=>({...wardPatient(s),route:WARD_ROUTE,label:"Medlab · Secourir Noa"});
export function wardDoor(s,door){
  if(!wardActive(s)||door?.type!=="portal")return false;
  return s.zone==="operations"?Object.hasOwn(WARD_EXITS,door.to):
    s.zone===s.ward.via&&(door.to==="operations"||door.to==="lv426");
}

// L'itinéraire proposé ne ferme jamais l'autre issue. Une fois la première
// porte franchie, le choix reste enregistré même si le brancard est déposé.
export function wardGoal(world,s){
  const b=s.stretcher;
  if(!wardActive(s))return wardAvailable(s)?wardMarker(s):null;
  if(b.phase!=="carry"&&b.phase!=="handoff")return {...wardMarker(s),label:"Stabiliser Noa"};
  const {zone,via}=s.ward,post=wardPost(s);
  if(post)return {...post,route:WARD_ROUTE,label:"Relais de soins · "+post.label};
  const next=zone==="operations"?via:"lv426";
  const gate=getZone(world,zone).portals.find(p=>p.to===next);
  return {zone,x:gate.x,y:gate.y,route:WARD_ROUTE,label:gate.label};
}

// Depuis la plateforme, contourner les bâtiments par l’ouest. L’accès nord
// rejoint directement le chevet. Si le casino est scellé, passer par le bloc E.
export function wardEntry(world,s,goal){
  if(goal.route!==WARD_ROUTE||goal.zone!=="operations"||s.seat!==-1)return;
  const {x,y}=s.player;
  const turn=(x,y)=>({zone:s.zone,x,y,detour:true});
  if(s.zone==="lv426"&&x<1160){
    const z=getZone(world,s.zone),casino=z.portals.find(p=>p.to==="casino");
    if(!casino||doorSealed(s,z,casino))return;
    if(x>=900&&x<1040&&y<619&&y>390)return turn(940,620);
    if(x>=900&&x<1060&&y>=619&&y<724)return turn(1040,725);
    return casino;
  }
  if(s.zone==="block-e"&&x<38&&y>82)return turn(35,81.5);
}

// Le secteur E ne dispose que de deux passages dans cette portion de la
// coursive centrale. Viser successivement leurs axes évite de longer le mur
// avec une poignée de travers. Garde le repère du sas final sur la carte.
export function wardTurn(s,goal){
  if(goal?.route!==WARD_ROUTE||s.zone!==goal.zone)return goal;
  const {x,y}=s.player;
  const turn=(x,y)=>({zone:s.zone,x,y,detour:true});
  if(s.zone==="operations"){
    if(goal.x>38&&goal.y>80){
      if(x<27.8)return turn(28,12.5);
      if(x<34.85)return turn(35,12.5);
      if(y<81&&x<38)return turn(35,81.5);
    }else if(goal.x<32&&goal.y<24){
      if(x>37.5&&y>35)return turn(35,81.5);
      if(x>32&&y>13)return turn(35,12.5);
    }
  }
  if(s.zone==="block-e"&&goal.x===35&&goal.y===91&&x>35.5)return turn(35,81.5);
  return goal;
}

export function validWard(world,s){
  if(!Object.hasOwn(s,"ward"))return !wardActive(s);
  const w=s.ward;
  if(world.id!=="hadley"||s.career||!w||typeof w!=="object"||Object.keys(w).length!==5||
     typeof w.via!=="string"||!Object.hasOwn(WARD_EXITS,w.via)||!Number.isInteger(w.care)||w.care<0||w.care>100||
     !["operations",w.via,"lv426"].includes(w.zone)||!s.visited.includes("operations")||!s.visited.includes(w.zone)||
     (w.zone==="lv426"&&!s.visited.includes(w.via))||!Number.isFinite(w.x)||!Number.isFinite(w.y))return false;
  const z=getZone(world,w.zone);
  if(!z||blocked(z,w.x,w.y,.34))return false;
  if(wardActive(s))return !w.care&&s.zone===w.zone&&s.seat===-1&&!s.trailer&&s.stretcher.phase!=="aboard";
  if(!w.care)return true;
  const post=wardPost(s);
  return !!post&&Math.hypot(w.x-post.x,w.y-post.y)<=2.8&&clearSight(z,w,post);
}
