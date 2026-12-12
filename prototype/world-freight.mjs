// Optional cargo exercise. All distances in metres. Cargo and healing reserves
// stay with the expedition, with no profile currency or story progress.
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {makeVehicle,vehicleDistance,vehicleFits,LOADER_LOAD} from "./world-vehicles.mjs";
import {signalField} from "./field-cues.mjs";

export const FREIGHT=Object.freeze({reach:3.3,delivery:3,care:2.8,healing:35,stop:.1});
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hasFreight=w=>!!w.freight && w.vehicles.at(-1)?.kind==="loader" && w.start.zone===w.freight.dock.zone;
export const freightCount=s=>s.freight?.crates.filter(c=>c.state==="delivered").length??0;
export const heldCrate=s=>s.freight?.crates.find(c=>c.state==="held");
export function newFreight(world) {
  if(!hasFreight(world))return undefined;
  return {crates:world.freight.crates.map(c=>({...c,state:"waiting"})),supplies:0};
}

const front=(v,r=LOADER_LOAD.offset)=>({x:v.x+Math.cos(v.heading)*r,y:v.y+Math.sin(v.heading)*r});
const berth=(world,crate)=>({x:world.freight.dock.x,y:world.freight.dock.y+(crate.id==="A"?-1:1)});
export function carryFreight(v,crate){
  if(crate)Object.assign(crate,front(v));
}

// Only a genuine pre-squad save can lack the final vehicle. Do not disturb
// an old parked APC or shuttle if it already occupies the new service bay.
export function restoreFreight(world,s,legacy){
  if(!hasFreight(world))return !Object.hasOwn(s,"freight");
  const zone=getZone(world,world.freight.dock.zone);
  if(!zone)return false;
  if(legacy){
    if(Object.hasOwn(s,"freight") || s.vehicles.length!==world.vehicles.length-1)return false;
    const def=world.vehicles.at(-1);
    const v=makeVehicle(def);
    for(const dy of [0,5,10,15,-5,-10,-15,21,26,31]){
      v.y=def.y+dy;
      if(vehicleFits(v,zone,s.vehicles) && world.freight.crates.every(c=>vehicleDistance(v,c.x,c.y)>=LOADER_LOAD.radius)){
        s.vehicles.push(v);
        s.freight=newFreight(world);
        return true;
      }
    }
    return false;
  }
  const f=s.freight,v=s.vehicles.at(-1);
  if(v?.kind!=="loader" || !f || Object.keys(f).length!==2 || !Array.isArray(f.crates) ||
      f.crates.length!==world.freight.crates.length || !Number.isInteger(f.supplies) || f.supplies<0)return false;
  let carried=0,delivered=0;
  for(const [i,c] of f.crates.entries()){
    if(!c || Object.keys(c).length!==5 || c.id!==world.freight.crates[i].id || c.zone!==zone.id ||
        !Number.isFinite(c.x) || !Number.isFinite(c.y) || blocked(zone,c.x,c.y,LOADER_LOAD.radius))return false;
    if(c.state==="held"){
      if(++carried>1 || range(c,front(v))>1e-6 || !vehicleFits(v,zone,s.vehicles,true))return false;
    }else if(c.state==="delivered"){
      if(range(c,berth(world,c))>1e-6)return false;
      delivered++;
    }else if(c.state!=="waiting")return false;
  }
  return f.supplies<=delivered;
}

function aligned(v,c) {
  const d=range(v,c);
  return d<=FREIGHT.reach && d>.2 && (c.x-v.x)*Math.cos(v.heading)+(c.y-v.y)*Math.sin(v.heading)>=.64*d;
}
function clearDrop(s,zone,v,at,c){
  const r=LOADER_LOAD.radius;
  return !blocked(zone,at.x,at.y,r) && clearSight(zone,v,at) &&
    !zone.portals.some(p=>range(at,p)<2) &&
    !s.vehicles.some(other=>other!==v && other.zone===zone.id && !other.airborne && vehicleDistance(other,at.x,at.y)<r) &&
    !s.freight.crates.some(other=>other!==c && range(at,other)<2*r);
}
function face(v,point) {
  const angle=Math.atan2(point.y-v.y,point.x-v.x)-v.heading;
  return Math.cos(angle)>.94?"Droit devant":Math.sin(angle)>0?"Tourner à droite":"Tourner à gauche";
}

function handling(world,s){
  const v=s.vehicles[s.seat],zone=getZone(world,v.zone);
  if(Math.abs(v.speed)>FREIGHT.stop)return {hint:"Freiner pour utiliser les pinces"};
  const crate=heldCrate(s),dock=world.freight.dock;
  if(crate){
    if(range(v,dock)<=FREIGHT.delivery && clearSight(zone,v,dock))
      return {op:"deliver",label:"Livrer la caisse "+crate.id,crate,at:berth(world,crate)};
    const at=front(v,2.1);
    if(!clearDrop(s,zone,v,at,crate))return {hint:"Dégager l’espace devant les pinces"};
    return {op:"drop",label:"Poser la caisse "+crate.id,crate,at};
  }
  const next=s.freight.crates.filter(c=>c.state==="waiting" && aligned(v,c) && clearSight(zone,v,c))
    .sort((a,b)=>range(a,v)-range(b,v))[0];
  if(!next)return {};
  if(!vehicleFits(v,zone,s.vehicles,true) || !clearDrop(s,zone,v,front(v),next))
    return {hint:"Dégager les pinces avant de charger"};
  return {op:"load",label:"Saisir la caisse "+next.id,crate:next,at:front(v)};
}

export function freightHint(world,s){
  const v=s.vehicles[s.seat];
  if(!s.freight || v?.kind!=="loader")return "";
  const hold=heldCrate(s), action=handling(world,s);
  const target=hold?world.freight.dock:s.freight.crates.filter(c=>c.state==="waiting")
    .sort((a,b)=>range(a,v)-range(b,v))[0];
  if(!target)return "Fret livré · Soins au quai à pied";
  if(action.op==="deliver"||action.op==="load")return action.label;
  const d=range(v,target);
  if(action.hint && (Math.abs(v.speed)<=FREIGHT.stop || d<=(hold?FREIGHT.delivery:FREIGHT.reach)))return action.hint;
  const label=hold?"Quai":"Caisse "+target.id;
  return label+" · "+Math.round(d)+" m · "+face(v,target);
}

export function freightAction(world,s){
  if(!s.freight || s.zone!==world.freight.dock.zone || s.result!=="playing")return;
  const v=s.vehicles[s.seat],dock=world.freight.dock;
  if(v?.kind==="loader"){
    const action=handling(world,s);
    if(action.op)return {...action.at,zone:s.zone,d:range(v,action.at),label:action.label,type:"freight"};
  }else if(!v && s.hp<100 && s.freight.supplies>0 && range(s.player,dock)<=FREIGHT.care &&
      clearSight(getZone(world,s.zone),s.player,dock)){
    return {...dock,d:range(s.player,dock),label:"Utiliser un soin du quai",type:"supply"};
  }
}

export function useFreight(world,s){
  const action=freightAction(world,s);
  if(!action)return freightHint(world,s);
  const f=s.freight,v=s.vehicles[s.seat];
  if(action.type==="supply"){
    const gain=Math.min(100-s.hp,FREIGHT.healing);
    f.supplies--;s.hp+=gain;
    signalField(s,"power",s.player.x,s.player.y);
    return "Soin du quai · +"+Math.ceil(gain)+" PV";
  }
  const {op,at,crate}=handling(world,s);
  v.speed=0;v.flash=.18;
  Object.assign(crate,at);
  signalField(s,op==="load"?"loaderGrip":"loaderLower",at.x,at.y,v.heading);
  if(op==="deliver"){
    signalField(s,"confirm",at.x,at.y);
    crate.state="delivered";f.supplies++;
    return "Caisse "+crate.id+" livrée · Un soin disponible à pied au quai.";
  }
  crate.state=op==="load"?"held":"waiting";
  return op==="load"?"Caisse "+crate.id+" chargée · Rejoignez le quai.":"Caisse "+crate.id+" déposée.";
}
