// Display only. The simulations own squad membership, cargo and movement.
import {memberLost} from "./world-squad.mjs";
import {roles,bondStatus,personality} from "./world-specialists.mjs";
import {defenseObstacles} from "./world-defense.mjs";
import {packReadout} from "./world-pack.mjs";
import {generatorReadout} from "./world-generator.mjs";
import {alertReadout} from "./world-alert.mjs";
import {heldCrate,stowedFreight,cargoName,isBlocker,blocksPassage,passageBlocked,PASSAGE} from "./world-freight.mjs";

export const orderName={follow:"Suivre",hold:"Tenir",cover:"Couvrir",retreat:"Repli",move:"Point désigné",guard:"Garde",rally:"Rappel"};
export const roleName=Object.fromEntries(roles.map(role=>[role.role,role.label]));
export const roster=s=>(s.squad?.members??[]).filter(m=>!memberLost(s,m));

// BL-LORE-25 et 26 — états de campagne qui portent le terminal de fin. Lignes
// sobres : rien tant que le générateur principal est intact et l'alerte calme.
export function campaignReadout(s){
  return [generatorReadout(s),alertReadout(s)].filter(Boolean).join("\n");
}

export function emergencyReadout(s){
  const aid=s.morale?.rescue;
  if(!aid||s.result!=="playing")return "";
  const members=roster(s);
  const helper=members.find(m=>m.id===aid.helper),target=members.find(m=>m.id===aid.target);
  if(!helper?.hp||!target||target.hp)return "";
  if(!aid.elapsed)return helper.name+" rejoint "+target.name;
  const remaining=Math.ceil((1.5-aid.elapsed)*10)/10;
  return helper.name+" secourt "+target.name+" · "+String(remaining).replace(".",",")+" s";
}

export function memberReadout(s,m){
  const {label,effect}=personality(m);
  const profile=label+" · "+effect;
  if(!s.bonds)return {profile,bond:"",active:false};
  const {score,level,partner,active}=bondStatus(s,m);
  const bond=partner?[partner.name,score+"/100",score<20?"Confiance à 20":level,score>=20&&(active?"Bonus actif":"Rapprochez-les")].filter(Boolean).join(" · ")
    :"Lien à former · Restez proches sur le terrain.";
  return {profile,bond,active};
}

// Use the local side of a lock so the player is never sent through a
// sealed door to reach its mechanism. Keep one entry per installation.
export function defensePoints(s,zone=s.zone){
  if(!s.defense?.items.length)return [];
  const faces=defenseObstacles(s,zone);
  const names={barricade:"Barricade",generator:"Générateur",seal:"Verrou"};
  return s.defense.items.map(item=>{
    const {x,y,zone}=faces.find(p=>p.id===item.id)??item;
    return {x,y,zone,installation:item.id,route:"defense-"+item.id,label:names[item.kind]+" "+item.id};
  });
}

export const bearingName=angle=>["E","SE","S","SO","O","NO","N","NE"][(Math.round(angle/(Math.PI/4))+8)%8];
export function warningReadout(s,pos){
  const text=packReadout(s),warning=s.pack?.warning;
  if(!text||!warning||warning.zone!==s.zone)return text;
  const dx=warning.x-pos.x,dy=warning.y-pos.y,d=Math.round(Math.hypot(dx,dy));
  return text+" · "+(d?bearingName(Math.atan2(dy,dx))+" "+d+" m":"Ici");
}

export function logisticsPoints(world,s){
  const points=[];
  for(const m of roster(s)){
    if(!m.aboard)points.push({zone:m.zone,x:m.x,y:m.y,member:m.id,route:"ally-"+m.id,label:m.name+" · "+roleName[m.role]});
  }
  if(s.freight){
    for(const c of s.freight.crates)if(c.state==="waiting")points.push({...c,route:"crate-"+c.id,label:"Caisse de fret "+c.id});
    points.push({...world.freight.dock,route:"dock",label:"Quai de livraison"});
    for(const c of s.freight.blockers)if(c.state==="waiting")points.push({...c,route:"blocker-"+c.id,label:"Bobine "+c.id});
  }
  return points;
}

// Selecting a vehicle leads to its door. Once inside the loader, point to
// the closest available load or to the delivery bay, without changing saves.
export function loaderTarget(world,s,v){
  if(!s.freight||v?.kind!=="loader")return null;
  const held=heldCrate(s);
  if(held)return isBlocker(held)
    ?{zone:PASSAGE.zone,x:PASSAGE.x+5.5,y:PASSAGE.y,label:"Déposer la bobine "+held.id+" à l’écart",route:"clear"}
    :{...world.freight.dock,label:"Livrer la caisse "+held.id,route:"dock"};
  let nearest=null,best=Infinity;
  for(const loads of [s.freight.crates,s.freight.blockers]){
    for(const c of loads){
      if(c.state!=="waiting"||c.zone!==v.zone)continue;
      if(isBlocker(c)&&!blocksPassage(c))continue;
      const d=Math.hypot(c.x-v.x,c.y-v.y);
      if(d<best){nearest=c;best=d;}
    }
    if(nearest)break;
  }
  if(nearest)return isBlocker(nearest)
    ?{...nearest,label:"Déplacer la bobine "+nearest.id,route:"blocker-"+nearest.id}
    :{...nearest,label:"Charger la caisse "+nearest.id,route:"crate-"+nearest.id};
  const transport=s.vehicles.find(t=>t.zone===v.zone&&stowedFreight(s,t));
  if(transport)return {zone:v.zone,x:transport.x,y:transport.y,label:"Décharger la "+cargoName(stowedFreight(s,transport)),route:transport.kind};
  return null;
}

export function squadReadout(summary,total,finished){
  const {recruited,down,aboard,evacuated}=summary;
  const status=finished?evacuated+" évacué"+(evacuated>1?"s":""):aboard+" à bord";
  return "Équipe "+recruited+"/"+total+" · "+down+" à secourir · "+status;
}

export function freightReadout(freight,count){
  const held=heldCrate({freight});
  return "Fret "+count+"/"+freight.crates.length+(held?" · "+cargoName(held)+" chargée":"")+
    " · "+freight.supplies+" soin"+(freight.supplies>1?"s":"")+" au quai";
}

export function passageReadout(s){
  const count=passageBlocked(s);
  const fields=[count?"Passage sud · "+count+" bobine"+(count>1?"s":"")+" à déplacer":"Passage sud dégagé"];
  for(const v of s.vehicles){
    const cargo=stowedFreight(s,v);
    if(cargo)fields.push((v.kind==="apc"?"APC":"Cheyenne")+" · "+cargoName(cargo));
  }
  return fields.join(" / ");
}

export function civilianReadout({evacuated,total,escorted,down,aboard,found}){
  const states=[evacuated+"/"+total+" à l’abri"];
  if(down)states.push(down+" à relever");
  if(escorted)states.push(escorted+" sous escorte");
  if(aboard)states.push(aboard+" à bord");
  if(found>evacuated+escorted+down)states.push((found-evacuated-escorted-down)+" à rejoindre");
  if(found<total)states.push((total-found)+" à localiser");
  return states.join(" · ");
}

export function energyReadout({energyLabel,fuel,drive,steering}){
  return energyLabel+" "+Math.ceil(fuel)+" % · État "+Math.ceil(Math.min(drive,steering))+" %";
}

export function vehicleReadout(v,braking){
  const heading=bearingName(v.heading);
  const state=braking?"Frein":v.speed<0?"Recul":"Cap "+heading;
  return Math.round(Math.abs(v.speed)*3.6)+" km/h · "+state;
}

export function pilotInstructions(vehicles){
  const kinds=new Set(vehicles.map(v=>v.kind));
  return "V, X / Carré ou Monter pour embarquer. Haut accélère, bas engage la marche arrière, gauche et droite orientent le véhicule. Maintenez Maj, RB / R1 ou Frein pour vous immobiliser avant de descendre."+
    (kinds.has("dropship")?" En Cheyenne, F ou B / Rond pour décoller et atterrir à faible vitesse sur une aire dégagée.":"")+
    (kinds.has("loader")?" Le Power Loader pivote même à l’arrêt.":"");
}

const shortcuts={keyboard:{interact:"E",board:"V",fly:"F",brake:"Maj",service:"H",recovery:"L"},pad:{interact:"A / ×",board:"X / □",fly:"B / ○",brake:"RB / R1",service:"LT / L2",recovery:"L3"}};
const fieldHint=(input,key,text)=>input==="touch"?text:shortcuts[input][key]+" · "+text;

export function driverPrompt(input,s,atDock){
  const d=s.driver,v=s.vehicles[s.seat];
  if(!d||v?.kind!=="apc"||s.recovery?.tow)return "";
  if(atDock){
    if(Math.abs(v.speed)>.1&&d.mode!=="auto")return fieldHint(input,"brake","Freiner pour la livraison");
    if(d.phase==="delivered")return fieldHint(input,"board","Débarquer");
    if(d.mode!=="auto")return "Restez à bord pour la livraison";
  }
  if(d.mode==="auto")return fieldHint(input,"brake","Freiner pour reprendre le volant");
  if(d.mode==="stopping")return "Arrêt en cours";
  if(Math.abs(v.speed)<=.1&&(d.phase==="convoy"||(d.phase==="idle"&&s.career?.stage===6))){
    if(d.phase==="convoy"&&!roster(s).some(m=>m.aboard&&m.hp>0))return "Conduisez jusqu’au poste Est";
    const tip=d.phase==="idle"?"Former le convoi":"Choisir le conducteur";
    return input==="touch"?"Escouade · Secours · Conduite":fieldHint(input,"recovery","Conduite · "+tip);
  }
  return "";
}

export function convoyPrompt(input,s){
  if(!s.relief||s.recovery.patient!=="safe")return "";
  const v=s.vehicles[s.seat];
  if(!v||s.recovery.tow)return "";
  if(s.relief.elapsed>0)return fieldHint(input,"brake","Gardez le frein et restez à bord");
  if(v.kind==="loader")return Math.abs(v.speed)>.65?fieldHint(input,"brake","Freiner"):fieldHint(input,"board","Descendre du chargeur");
  if(s.relief.phase==="transit"&&s.relief.carrier===v.kind&&v.kind==="apc"&&Math.abs(v.speed)<=.65)
    return "Conduisez les rescapés au poste médical";
  return "";
}

export function fieldPrompt(input,v,action,nearLabel,freightHint,service,tow){
  const hint=(key,text)=>fieldHint(input,key,text);
  if(!v){
    const board=nearLabel&&hint("board","Monter · "+nearLabel);
    const maintenance=service&&(service.repair||service.refuel)&&(input==="touch"?"Escouade · Entretien":hint("service",service.label));
    return [action&&hint("interact",action.label),board,maintenance].filter(Boolean).join("   /   ");
  }
  const speed=Math.abs(v.speed);
  if(tow)return input==="touch"?"Escouade · Secours · Libérer le treuil":hint("recovery","Libérer le treuil");
  if(v.kind==="loader"&&action?.type==="recovery"){
    if(action.id==="brake")return hint("brake",action.label);
    if(action.id==="approach"||action.id==="return")return freightHint||action.label;
    return hint("interact",action.label);
  }
  if(v.kind==="loader"&&freightHint){
    if(action?.type==="freight"){
      const direction=action.label===freightHint?"":"   /   "+freightHint;
      return hint("interact",action.label)+direction;
    }
    return speed>.1?hint("brake",freightHint.startsWith("Freiner")?freightHint:"Frein · "+freightHint):freightHint;
  }
  if(v.airborne)return speed>2?hint("brake","Freiner pour atterrir"):hint("fly","Atterrir");
  if(v.kind==="dropship")return hint("fly","Décoller")+"   /   "+hint("board","Descendre");
  return speed>.65?hint("brake","Freiner"):hint("board","Descendre");
}
