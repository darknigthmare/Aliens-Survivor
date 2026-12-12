// Display only. The simulations own squad membership, cargo and movement.
import {memberLost} from "./world-squad.mjs";
import {heldCrate,stowedFreight,cargoName,isBlocker,blocksPassage,passageBlocked,PASSAGE} from "./world-freight.mjs";

export const orderName={follow:"Suivre",hold:"Tenir",cover:"Couvrir",retreat:"Repli",move:"Point désigné",guard:"Garde",rally:"Rappel"};
export const roleName={marine:"Marine",medic:"Médecin",scout:"Éclaireur"};
export const roster=s=>(s.squad?.members??[]).filter(m=>!memberLost(s,m));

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
  const heading=["E","SE","S","SO","O","NO","N","NE"][(Math.round(v.heading/(Math.PI/4))+8)%8];
  const state=braking?"Frein":v.speed<0?"Recul":"Cap "+heading;
  return Math.round(Math.abs(v.speed)*3.6)+" km/h · "+state;
}

export function pilotInstructions(vehicles){
  const kinds=new Set(vehicles.map(v=>v.kind));
  return "V, X / Carré ou Monter pour embarquer. Haut accélère, bas engage la marche arrière, gauche et droite orientent le véhicule. Maintenez Maj, RB / R1 ou Frein pour vous immobiliser avant de descendre."+
    (kinds.has("dropship")?" En Cheyenne, F ou B / Rond pour décoller et atterrir à faible vitesse sur une aire dégagée.":"")+
    (kinds.has("loader")?" Le Power Loader pivote même à l’arrêt.":"");
}

const shortcuts={keyboard:{interact:"E",board:"V",fly:"F",brake:"Maj",service:"H"},pad:{interact:"A / ×",board:"X / □",fly:"B / ○",brake:"RB / R1",service:"LT / L2"}};
export function fieldPrompt(input,v,action,nearLabel,freightHint,service){
  const hint=(key,text)=>input==="touch"?text:shortcuts[input][key]+" · "+text;
  if(!v){
    const board=nearLabel&&hint("board","Monter · "+nearLabel);
    const maintenance=service&&(service.repair||service.refuel)&&(input==="touch"?"Escouade · Entretien":hint("service",service.label));
    return [action&&hint("interact",action.label),board,maintenance].filter(Boolean).join("   /   ");
  }
  const speed=Math.abs(v.speed);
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
