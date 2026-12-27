// Optional cargo exercise. All distances in metres. Cargo and healing reserves
// stay with the expedition, with no profile currency or story progress.
import {blocked,clearSight,getZone,dropshipTransferIssue,cancelWorldDropshipTransfer} from "./world-engine.mjs";
import {makeVehicle,vehicleDistance,vehicleFits,LOADER_LOAD,VEHICLE_TYPES} from "./world-vehicles.mjs";
import {signalField} from "./field-cues.mjs";
import {worksLoad} from "./world-works.mjs";
import {dropshipRampIssue,setDropshipRamp,recordDropshipRampLoad} from "./world-dropship-ramp.mjs";
import {newDropshipTransfer} from "./world-dropship-transfer.mjs";
import {PASSAGE,newBlockers,reelIds,isBlocker,cargoName,blocksPassage} from "./world-freight-passage.mjs";
export {PASSAGE,isBlocker,cargoName,blocksPassage,passageBlocked} from "./world-freight-passage.mjs";

export const FREIGHT=Object.freeze({reach:3.3,delivery:3,care:2.8,healing:35,stop:.1});
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hasFreight=w=>!!w.freight && w.vehicles.at(-1)?.kind==="loader" && w.start.zone===w.freight.dock.zone;
export const freightCount=s=>s.freight?.crates.filter(c=>c.state==="delivered").length??0;
const loadIn=(s,state)=>s.freight?.crates.find(c=>c.state===state)??s.freight?.blockers?.find(c=>c.state===state);
export const heldCrate=s=>loadIn(s,"held");
export const stowedFreight=(s,v)=>v&&(v.kind==="apc"||v.kind==="dropship")?loadIn(s,v.kind):undefined;
export function freightObstacles(s,zone){
  const id=zone?.id??zone;
  return s.freight?.blockers?.filter(c=>c.state==="waiting" && c.zone===id)??[];
}
export function freightBlocked(s,zone,x,y,r){
  const id=zone?.id??zone,sum=LOADER_LOAD.radius+r;
  for(const c of s.freight?.blockers??[]){
    if(c.state!=="waiting" || c.zone!==id)continue;
    const dx=x-c.x,dy=y-c.y;
    if(dx*dx+dy*dy<sum*sum)return true;
  }
  return false;
}
export function newFreight(world) {
  if(!hasFreight(world))return undefined;
  return {crates:world.freight.crates.map(c=>({...c,state:"waiting"})),supplies:0,blockers:newBlockers()};
}

const front=(v,r=LOADER_LOAD.offset)=>({x:v.x+Math.cos(v.heading)*r,y:v.y+Math.sin(v.heading)*r});
const berth=(world,crate)=>({x:world.freight.dock.x,y:world.freight.dock.y+(crate.id==="A"?-1:1)});
export function carryFreight(v,crate){
  if(crate)Object.assign(crate,v.kind==="loader"?front(v):{x:v.x,y:v.y});
}

const overlap=(a,b)=>range(a,b)<2*LOADER_LOAD.radius;
const stowed=c=>c.state==="apc"||c.state==="dropship";
function reelFits(world,s,zone,at,ignore){
  const r=LOADER_LOAD.radius;
  return !blocked(zone,at.x,at.y,r) && !zone.portals.some(p=>range(at,p)<2) &&
    range(at,world.freight.dock)>=FREIGHT.delivery+r &&
    range(at,world.extraction)>=7+r &&
    !s.vehicles.some(v=>v.zone===zone.id && !v.airborne && vehicleDistance(v,at.x,at.y)<r) &&
    !s.freight.crates.some(c=>!stowed(c)&&overlap(at,c)) &&
    !s.freight.blockers.some(c=>c!==ignore&&!stowed(c)&&overlap(at,c));
}

function peopleClear(s,zone,at){
  if(s.seat<0 && s.zone===zone.id && range(s.player,at)<LOADER_LOAD.radius+.43)return false;
  if(zone.id==="lv426"&&Array.isArray(s.incident?.people)&&
      s.incident.people.some(p=>p&&range(p,at)<LOADER_LOAD.radius+.34))return false;
  const occupied=m=>m?.zone===zone.id&&!m.aboard&&m.state!=="evacuated"&&!s.career?.roster?.[m.id]?.lost&&
    Number.isFinite(m.x)&&Number.isFinite(m.y)&&range(m,at)<LOADER_LOAD.radius+.34;
  return !(Array.isArray(s.squad?.members)&&s.squad.members.some(occupied))&&
    !(Array.isArray(s.civilians)&&s.civilians.some(occupied));
}

// Service traffic in a previous save may occupy the work strip. Preserve
// the parked fleet and every original actor, relocating only the new reels.
function migrateReels(world,s,zone){
  s.freight.blockers=[];
  for(const c of newBlockers()){
    const fits=at=>reelFits(world,s,zone,at)&&peopleClear(s,zone,at);
    if(!fits(c)){
      let spare;
      for(let i=0;i<36&&!spare;i++){
        const at={x:PASSAGE.x+(i%2?1:-1)*(5+2*Math.floor(i/2)),y:PASSAGE.y};
        if(fits(at))spare=at;
      }
      if(!spare)return false;
      Object.assign(c,spare);
    }
    s.freight.blockers.push(c);
  }
  return true;
}

// Only a genuine pre-squad save can lack the final vehicle. Do not disturb
// an old parked APC or shuttle if it already occupies the new service bay.
export function restoreFreight(world,s,legacy,pre137=legacy){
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
        return migrateReels(world,s,zone);
      }
    }
    return false;
  }
  const f=s.freight,v=s.vehicles.at(-1);
  if(v?.kind!=="loader" || !f || Object.keys(f).length!==(pre137?2:3) || !Array.isArray(f.crates) ||
      f.crates.length!==world.freight.crates.length || !Number.isInteger(f.supplies) || f.supplies<0)return false;
  if(!pre137&&(!Array.isArray(f.blockers)||f.blockers.length!==reelIds.length))return false;
  const all=pre137?f.crates:f.crates.concat(f.blockers);
  const occupied=new Set();
  let delivered=0;
  for(const [i,c] of all.entries()){
    const id=i<f.crates.length?world.freight.crates[i].id:reelIds[i-f.crates.length];
    if(!c || Object.keys(c).length!==5 || c.id!==id || c.zone!==zone.id ||
        !Number.isFinite(c.x) || !Number.isFinite(c.y))return false;
    if(!pre137&&stowed(c)){
      // The drop ship can cross a wall in flight, its payload stays inside.
      const carrier=s.vehicles.find(t=>t.kind===c.state);
      if(!carrier||carrier.zone!==zone.id||occupied.has(c.state)||range(c,carrier)>1e-6)return false;
      occupied.add(c.state);
      continue;
    }
    if(blocked(zone,c.x,c.y,LOADER_LOAD.radius))return false;
    if(c.state==="held"){
      if(occupied.has(c.state)||range(c,front(v))>1e-6||!vehicleFits(v,zone,s.vehicles,true))return false;
      occupied.add(c.state);
    }else if(c.state==="delivered"){
      if(isBlocker(c)||range(c,berth(world,c))>1e-6)return false;
      delivered++;
    }else if(c.state!=="waiting")return false;
  }
  if(f.supplies>delivered)return false;
  if(pre137)return migrateReels(world,s,zone);
  // Validate overlaps only after validating all records and their positions.
  return f.blockers.every(c=>c.state!=="waiting" || (reelFits(world,s,zone,c,c) &&
    (s.seat>=0 || s.zone!==zone.id || range(s.player,c)>=LOADER_LOAD.radius+.43)));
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
    !s.freight.crates.some(other=>other!==c&&!stowed(other)&&overlap(at,other)) &&
    !s.freight.blockers.some(other=>other!==c&&!stowed(other)&&overlap(at,other));
}
function face(v,point) {
  const angle=Math.atan2(point.y-v.y,point.x-v.x)-v.heading;
  return Math.cos(angle)>.94?"Droit devant":Math.sin(angle)>0?"Tourner à droite":"Tourner à gauche";
}

// Rayons dans les axes de la coque. Viser le centre d'un Cheyenne large
// de dix mètres empêcherait une prise pourtant bien alignée sur sa soute.
function hullReach(v,carrier){
  const {length,width}=VEHICLE_TYPES[carrier.kind], angle=v.heading-carrier.heading;
  const dx=v.x-carrier.x,dy=v.y-carrier.y;
  const cos=Math.cos(carrier.heading),sin=Math.sin(carrier.heading);
  let enter=0,leave=FREIGHT.reach;
  for(const [x,dir,edge] of [[dx*cos+dy*sin,Math.cos(angle),length/2],[-dx*sin+dy*cos,Math.sin(angle),width/2]]){
    if(Math.abs(dir)<1e-8){
      if(Math.abs(x)>edge)return Infinity;
      continue;
    }
    const a=(-edge-x)/dir,b=(edge-x)/dir;
    enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
    if(enter>leave)return Infinity;
  }
  return enter;
}

function transfer(s,zone,v,held){
  for(const carrier of s.vehicles){
    if(carrier===v||carrier.zone!==zone.id||carrier.airborne)continue;
    const cargo=stowedFreight(s,carrier);
    if(!cargo&&!held)continue;
    const d=hullReach(v,carrier);
    if(!Number.isFinite(d))continue;
    const edge=front(v,d),at=front(v);
    if(!clearSight(zone,v,edge))continue;
    const name=carrier.kind==="apc"?"APC":"Cheyenne";
    if(Math.abs(carrier.speed)>FREIGHT.stop)return {hint:"Immobiliser le transport"};
    if(carrier.kind==="dropship"){
      const issue=dropshipRampIssue(carrier,zone,(x,y,r)=>blocked(zone,x,y,r)||freightBlocked(s,zone,x,y,r),s.vehicles,v);
      if(issue)return {hint:issue};
    }
    if(held&&cargo)return {hint:"Soute occupée · Tourner pour poser"};
    if(!held&&(!vehicleFits(v,zone,s.vehicles,true)||!clearDrop(s,zone,v,at,cargo)))
      return {hint:"Reculer pour dégager les pinces"};
    if(s.freight.blockers.some(c=>c.state==="waiting"&&range(edge,c)<LOADER_LOAD.radius))
      return {hint:"Dégager la soute"};
    const crate=held||cargo;
    return {op:held?"embark":"unload",label:(held?"Embarquer la ":"Décharger la ")+cargoName(crate)+" · "+name,
      at:held?edge:at,carrier,crate};
  }
}

function handling(world,s){
  const v=s.vehicles[s.seat],zone=getZone(world,v.zone);
  if(worksLoad(s))return {hint:"Rejoignez le chantier pour déposer la charge"};
  if(Math.abs(v.speed)>FREIGHT.stop)return {hint:"Freiner pour utiliser les pinces"};
  const crate=heldCrate(s),dock=world.freight.dock;
  if(crate){
    if(!isBlocker(crate)&&range(v,dock)<=FREIGHT.delivery && clearSight(zone,v,dock))
      return {op:"deliver",label:"Livrer la caisse "+crate.id,crate,at:berth(world,crate)};
    const bay=transfer(s,zone,v,crate);
    if(bay)return bay;
    const at=front(v,2.1);
    if(!clearDrop(s,zone,v,at,crate))return {hint:"Dégager l’espace devant les pinces"};
    if(isBlocker(crate)){
      if(!reelFits(world,s,zone,at,crate))return {hint:"Éloigner la bobine du quai et de la plateforme"};
      if(!peopleClear(s,zone,at))return {hint:"Attendre que la zone de pose soit libre"};
    }
    return {op:"drop",label:"Poser la "+cargoName(crate),crate,at};
  }
  const next=s.freight.crates.concat(s.freight.blockers).filter(c=>c.state==="waiting" && aligned(v,c) && clearSight(zone,v,c))
    .sort((a,b)=>range(a,v)-range(b,v))[0];
  if(!next)return transfer(s,zone,v,null)??{};
  if(!vehicleFits(v,zone,s.vehicles,true) || !clearDrop(s,zone,v,front(v),next))
    return {hint:"Dégager les pinces avant de charger"};
  return {op:"load",label:"Saisir la "+cargoName(next),crate:next,at:front(v)};
}

export function freightHint(world,s,manual=false){
  if(s.dropshipTransfer?.kind==='freight')return 'Transfert Cheyenne · '+Math.round(s.dropshipTransfer.elapsed/s.dropshipTransfer.duration*100)+' % · E pour annuler';
  if(s.trailer)return "Dételer l’APC pour utiliser les pinces.";
  const v=s.vehicles[s.seat];
  if(!s.freight || v?.kind!=="loader")return "";
  const hold=heldCrate(s), action=handling(world,s);
  if(action.op&&action.op!=="drop")return action.label;
  if(action.hint&&Math.abs(v.speed)<=FREIGHT.stop)return action.hint;
  if(manual)return action.label??action.hint??"Viser la charge ou la soute";
  if(isBlocker(hold))return action.hint??(blocksPassage(hold)?"Sortir la bobine du passage · Tourner ou reculer":action.label);
  const target=hold?world.freight.dock:s.freight.crates.filter(c=>c.state==="waiting")
    .sort((a,b)=>range(a,v)-range(b,v))[0];
  if(!target){
    const remaining=s.freight.blockers.filter(blocksPassage).sort((a,b)=>range(a,v)-range(b,v))[0];
    const done=freightCount(s)===s.freight.crates.length;
    const summary=done?"Fret livré":"Fret en soute";
    return remaining?summary+" · Bobine "+remaining.id+" · "+face(v,remaining):
      summary+(done?" · Soins au quai à pied":" · Viser le transport pour décharger");
  }
  const d=range(v,target);
  if(action.hint && (Math.abs(v.speed)<=FREIGHT.stop || d<=(hold?FREIGHT.delivery:FREIGHT.reach)))return action.hint;
  const label=hold?"Quai":"Caisse "+target.id;
  return label+" · "+Math.round(d)+" m · "+face(v,target);
}

export function freightAction(world,s){
  if(s.trailer)return;
  if(!s.freight || s.zone!==world.freight.dock.zone || s.result!=="playing")return;
  const v=s.vehicles[s.seat],dock=world.freight.dock;
  if(v?.kind==="loader"){
    const action=handling(world,s);
    if(action.op)return {...action.at,zone:s.zone,d:range(v,action.at),label:action.label,type:"freight",op:action.op};
  }else if(!v && s.hp<100 && s.freight.supplies>0 && range(s.player,dock)<=FREIGHT.care &&
      clearSight(getZone(world,s.zone),s.player,dock)){
    return {...dock,d:range(s.player,dock),label:"Utiliser un soin du quai",type:"supply"};
  }
}

export function useFreight(world,s,immediate=false){
  if(s.dropshipTransfer&&!immediate)return cancelWorldDropshipTransfer(world,s);
  const action=freightAction(world,s);
  if(!action)return freightHint(world,s);
  const f=s.freight,v=s.vehicles[s.seat];
  if(action.type==="supply"){
    const gain=Math.min(100-s.hp,FREIGHT.healing);
    f.supplies--;s.hp+=gain;
    signalField(s,"power",s.player.x,s.player.y);
    return "Soin du quai · +"+Math.ceil(gain)+" PV";
  }
  const {op,at,crate,carrier}=handling(world,s);
  if(carrier?.kind==='dropship'&&!immediate){
    const t=newDropshipTransfer(s,carrier,{kind:'freight',enter:op==='embark',ground:op==='embark'?crate:at,crate:crate.id,loader:s.seat});
    setDropshipRamp(carrier,true,s.time);
    const issue=dropshipTransferIssue(world,s,t);if(issue)return issue;
    s.dropshipTransfer=t;
    recordDropshipRampLoad(carrier,crate,t.ground,s.time,t.enter,t,s);
    v.speed=0;
    return 'Transfert de la '+cargoName(crate)+' · Cheyenne · E pour annuler.';
  }
  if(carrier?.kind==="dropship"){
    setDropshipRamp(carrier,true,s.time);
    // The transaction already reached the inner threshold; do not replay it.
  }
  v.speed=0;v.flash=.18;
  Object.assign(crate,at);
  const grip=op==="load"||op==="unload";
  signalField(s,grip?"loaderGrip":"loaderLower",at.x,at.y,v.heading);
  if(carrier){
    signalField(s,"door",at.x,at.y,carrier.heading);
    crate.state=grip?"held":carrier.kind;
    if(!grip)carryFreight(carrier,crate);
    return (isBlocker(crate)?"Bobine ":"Caisse ")+crate.id+(grip?" déchargée":" embarquée")+
      " · "+(carrier.kind==="apc"?"APC":"Cheyenne");
  }
  if(op==="deliver"){
    signalField(s,"confirm",at.x,at.y);
    crate.state="delivered";f.supplies++;
    return "Caisse "+crate.id+" livrée · Un soin disponible à pied au quai.";
  }
  crate.state=op==="load"?"held":"waiting";
  if(isBlocker(crate)){
    const label="Bobine "+crate.id;
    if(grip)return label+" saisie · Libérez le passage ou visez une soute.";
    return label+" déposée"+(blocksPassage(crate)?" · Le passage reste encombré.":".");
  }
  return op==="load"?"Caisse "+crate.id+" chargée · Rejoignez le quai.":"Caisse "+crate.id+" déposée.";
}
