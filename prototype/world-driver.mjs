// ORI — ligne de ravitaillement de Hadley. Le pilote de l'APC passe par les
// mêmes axes que le joueur. Le chariot aérien suit une voie de service dédiée.
import {boardOrLeave,getZone} from "./world-engine.mjs";
import {vehicleDistance,vehicleFits,VEHICLE_TYPES,LOADER_LOAD} from "./world-vehicles.mjs";
import {driveFactor} from "./world-maintenance.mjs";
import {freightObstacles,heldCrate} from "./world-freight.mjs";
import {worksLoad} from "./world-works.mjs";
import {hordeChoosing} from "./world-horde.mjs";
import {signalField} from "./field-cues.mjs";
import {convoyAction,convoyLeave} from "./world-convoy.mjs";

const ZONE="lv426",LOAD=2.5,BAY=7;
const point=(x,label,id)=>Object.freeze({x,y:445,zone:ZONE,label,route:"driver-"+id});
export const STOPS=Object.freeze({
  east:point(1108,"Poste Est","east"),home:point(1005,"Dépôt de l’APC","home"),
  transfer:point(1019,"Piste de transfert","transfer")
});
export const RAIL=Object.freeze({x:STOPS.home.x,y:435,length:STOPS.east.x-STOPS.home.x,speed:14});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const within=(v,p)=>!!v&&distance(v,p)<=BAY;
const stopped=v=>!!v&&Math.abs(v.speed)<=.1;
const cab=s=>s.vehicles[s.seat]?.kind==="apc"?s.vehicles[s.seat]:null;
const allowed=s=>!!s.driver&&s.result==="playing"&&s.hp>0&&!hordeChoosing(s);
const mission=s=>s.career?.stage===6;
const supports=s=>!s.career||mission(s);
const available=(s,m)=>m.aboard&&m.recruited&&m.hp>0&&!s.career?.roster[m.id]?.lost;
const pilot=(s,id)=>s.squad.members.find(m=>m.id===id&&available(s,m));
const bound=(n,min,max)=>Math.max(min,Math.min(max,n));
const inRange=(n,cap)=>Number.isFinite(n)&&n>=0&&n<=cap;
const onTrack=v=>v.x>=994&&v.x<=1120&&Math.abs(v.y-445)<=8;
const stopId=id=>typeof id==="string"&&Object.hasOwn(STOPS,id);
export const driverReady=s=>s.driver?.phase==="complete";

export function newDriver(world){
  if((world.id!=="hadley"&&world.id!=="hadley-horde")||world.start?.zone!==ZONE||
    !world.freight||!world.vehicles.some(v=>v.kind==="apc"&&v.zone===ZONE))return;
  return {mode:"manual",route:"",memberId:"",phase:"idle",flight:0,velocity:0,elapsed:0,assisted:0,landed:0};
}

export function restoreDriver(world,s,legacy=false){
  const fresh=newDriver(world);
  if(!fresh)return !Object.hasOwn(s,"driver");
  if(legacy&&!Object.hasOwn(s,"driver")){s.driver=fresh;return true;}
  const d=s.driver,v=cab(s);
  if(!s.squad||!d||typeof d!=="object"||Array.isArray(d)||Object.keys(d).length!==Object.keys(fresh).length||
    !Object.keys(fresh).every(k=>Object.hasOwn(d,k))||
    !["idle","convoy","delivered","complete"].includes(d.phase)||
    !["manual","auto","stopping","blocked","parked"].includes(d.mode)||
    !inRange(d.flight,RAIL.length)||!inRange(d.velocity,RAIL.speed)||!inRange(d.assisted,d.flight)||
    !inRange(d.elapsed,LOAD)||d.elapsed===LOAD||!Number.isInteger(d.landed)||
    !inRange(d.landed,s.squad.members.filter(m=>m.recruited).length))return false;
  if(d.mode!=="manual"&&!v)return false;
  if(d.mode==="auto"?!pilot(s,d.memberId):d.memberId!=="")return false;
  if(["auto","parked","blocked"].includes(d.mode)?!stopId(d.route):d.route!=="")return false;
  if(d.mode==="parked"&&(!stopped(v)||!within(v,STOPS[d.route])))return false;
  if(d.phase==="idle")return !d.flight&&!d.elapsed&&!d.assisted&&!d.velocity&&!d.landed;
  if(!supports(s)||(d.phase!=="complete"&&d.landed))return false;
  if(d.phase==="convoy")return !d.elapsed||
    (d.flight===RAIL.length&&!d.velocity&&stopped(v)&&within(v,STOPS.east));
  return d.flight===RAIL.length&&!d.velocity&&!d.elapsed;
}

function mode(d,id,route="",memberId=""){
  d.mode=id;d.route=route;d.memberId=memberId;
}
export function driverLeave(s){
  if(!s.driver)return;
  convoyLeave(s);
  mode(s.driver,"manual");
  s.driver.elapsed=0;
}

export function driverPoints(s){
  const d=s.driver;
  if(!d)return [];
  if(d.route&&d.mode!=="parked")return [STOPS[d.route]];
  if(d.phase==="convoy"||d.phase==="delivered")return [STOPS.east];
  if(mission(s)&&d.phase==="idle")return [STOPS.home];
  return [];
}

export function driverGoal(world,s){
  const [target]=driverPoints(s);
  if(!target)return null;
  const v=cab(s),d=s.driver;
  if(!v)return {...s.vehicles.find(a=>a.kind==="apc"),label:"Embarquer dans l’APC"};
  const label=s.recovery?.tow?"Libérer le treuil":d.mode==="blocked"?"Voie bloquée · Reprendre le volant":
    !within(v,target)?target.label:!stopped(v)?"Freiner et stationner":
    d.phase==="idle"&&mission(s)?"Former le convoi":d.phase==="delivered"?"Commander le débarquement":
    d.phase==="convoy"&&target===STOPS.east?(d.elapsed?"Livraison au poste Est":"Attendre la navette"):target.label;
  return {...target,label};
}

function mayDrive(s,id){
  const v=cab(s);
  return !!v&&!s.recovery?.tow&&onTrack(v)&&
    !(mission(s)&&s.driver.phase==="idle"&&id!=="home");
}

export function driverStatus(world,s){
  if(!s.driver)return null;
  const v=cab(s),d=s.driver,actions=[],stationary=stopped(v)&&!s.recovery?.tow;
  const members=v?s.squad.members.filter(m=>available(s,m)).map(({id,name})=>({id,name})):[];
  const m=members.find(p=>p.id===d.memberId);
  const summary=!v?"Conduite de l’APC":m?m.name+" · "+STOPS[d.route].label:
    ({manual:"Conduite manuelle",blocked:"Voie bloquée",stopping:"Freinage",parked:"Destination atteinte"})[d.mode]??"Pilote indisponible";
  const hint=!v?"Montez dans l’APC avec un équipier pour lui confier le volant.":
    s.recovery?.tow?"Libérez le treuil avant de partir.":
    d.mode==="blocked"?"Dégagez la piste puis redonnez la destination.":
    d.phase==="convoy"?(d.elapsed?"Livraison · "+d.elapsed.toFixed(1)+" / 2,5 s":
      "Navette · "+Math.floor(d.flight)+" / 103 m · Stationnez au poste Est."):
    d.phase==="delivered"?"Au poste Est, commandez le débarquement.":
    !onTrack(v)?"Rejoignez manuellement la piste Est.":mission(s)&&d.phase==="idle"?"Formez le convoi au dépôt.":
    d.mode==="auto"?"Direction ou frein pour reprendre la main.":members.length?
      "Choisissez un équipier et une destination.":"Conduite manuelle disponible sans équipier.";
  function offer(id,label,hint,enabled){
    actions.push({id,label,hint,enabled:!!enabled&&allowed(s)});
  }
  if(supports(s)&&d.phase==="idle")offer("escort","Former le convoi","À l’arrêt au dépôt de l’APC",stationary&&within(v,STOPS.home));
  for(const [id,p] of Object.entries(STOPS)){
    const range=v?Math.round(distance(v,p))+" m":"APC requis";
    offer(id,p.label,range,mayDrive(s,id)&&members.length&&!(d.mode==="auto"&&d.route===id));
  }
  offer("stop","Arrêter l’APC","Freinage complet",v&&!s.recovery?.tow&&(!stationary||d.mode==="auto"));
  offer("manual","Reprendre le volant","Annuler l’ordre de conduite",v&&d.mode!=="manual");
  offer("unload","Débarquer","Tout le groupe à pied",stationary&&!(d.phase==="convoy"&&within(v,STOPS.east)));
  return {summary,hint,members,memberId:d.memberId,actions};
}

export function driverAction(world,s,id,memberId=""){
  if(!allowed(s))return "Ordre indisponible.";
  const d=s.driver,v=cab(s);
  if(!v)return "Montez dans l’APC.";
  if((id==="stop"||id==="manual")&&["auto","stopping"].includes(s.convoy?.mode))return convoyAction(world,s,id);
  if(id==="manual"){mode(d,"manual");return "Vous avez le volant.";}
  if(s.recovery?.tow)return "Libérez le treuil.";
  if(id==="stop"){mode(d,"stopping");return "Arrêt demandé.";}
  if(id==="escort"){
    if(!supports(s)||d.phase!=="idle")return "Convoi indisponible.";
    if(!stopped(v)||!within(v,STOPS.home))return "Arrêtez l’APC au dépôt.";
    convoyLeave(s);
    mode(d,"manual");d.phase="convoy";
    signalField(s,"radio",v.x,v.y);
    return "Navette chargée. Escortez-la jusqu’au poste Est.";
  }
  if(id==="unload"){
    if(!stopped(v))return "Immobilisez l’APC.";
    if(d.phase==="convoy"&&within(v,STOPS.east))return "Attendez la livraison.";
    const finish=d.phase==="delivered"&&within(v,STOPS.east);
    const count=s.squad.members.filter(m=>available(s,m)).length;
    const response=boardOrLeave(world,s);
    if(s.seat!==-1)return response;
    if(finish){
      d.phase="complete";d.landed=count;
      signalField(s,"confirm",v.x,v.y);
      return "Débarquement confirmé · Convoi livré.";
    }
    return "Débarquement effectué.";
  }
  if(!stopId(id))return "Destination inconnue.";
  const m=pilot(s,memberId);
  if(!m)return "Choisissez un équipier à bord.";
  if(!mayDrive(s,id))return onTrack(v)?"Formez d’abord le convoi au dépôt.":"Rejoignez la piste Est manuellement.";
  convoyLeave(s);
  mode(d,"auto",id,m.id);
  signalField(s,"radio",v.x,v.y);
  return m.name+" prend le volant · "+STOPS[id].label;
}

const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const braking=input=>({...input,forward:0,turn:0,brake:true});
// Prévoir le freinage sur la vraie emprise de l’APC. Éviter les autres
// engins et les charges de manutention sans déplacer de véhicule ici.
function freeAhead(world,s,v,dir,range){
  const z=getZone(world,v.zone),rest=s.vehicles.filter(other=>other!==v);
  const hull={...v},loads=freightObstacles(s,z),cargo=heldCrate(s)??worksLoad(s);
  if(cargo)loads.push(cargo);
  const count=Math.ceil(range/.8);
  for(let i=1;i<=count;i++){
    const delta=range*i/count*dir;
    hull.x=v.x+Math.cos(v.heading)*delta;hull.y=v.y+Math.sin(v.heading)*delta;
    if(!vehicleFits(hull,z,rest)||loads.some(o=>vehicleDistance(hull,o.x,o.y)<LOADER_LOAD.radius))return false;
  }
  return true;
}

export function driverInput(world,s,input,dt){
  const d=s.driver;
  if(!d||d.mode==="manual"||!allowed(s))return input;
  const v=cab(s);
  if(!v||s.recovery?.tow||input.brake||Math.abs(input.forward)>.12||Math.abs(input.turn)>.12){
    mode(d,"manual");
    return input;
  }
  if(d.mode!=="auto")return braking(input);
  const m=pilot(s,d.memberId),target=STOPS[d.route],range=distance(v,target);
  if(!m){mode(d,"stopping");return braking(input);}
  if(range<.65){
    if(stopped(v)){
      mode(d,"parked",d.route);
      signalField(s,"confirm",v.x,v.y);
    }
    return braking(input);
  }
  const k=VEHICLE_TYPES.apc,delta=wrap(Math.atan2(target.y-v.y,target.x-v.x)-v.heading);
  const dir=Math.abs(delta)>Math.PI/2?-1:1;
  const turn=wrap(delta-(dir<0?Math.PI:0));
  const lookahead=Math.min(range,1.3+Math.abs(v.speed)*dt+v.speed*v.speed/(2*k.brake));
  if(!onTrack(v)||!freeAhead(world,s,v,dir,lookahead)||Math.abs(turn)>.85&&range<6){
    mode(d,"blocked",d.route);
    signalField(s,"radio",v.x,v.y);
    return braking(input);
  }
  // La consigne est une vitesse en m/s. Un véhicule usé peut demander plus
  // de gaz pour la tenir, toujours dans la limite de sa motricité réelle.
  const capacity=(dir<0?k.reverse:k.forward)*driveFactor(v.maintenance);
  const limit=dir<0?k.reverse:m.role==="pilot"?15:12;
  const speed=Math.min(capacity,limit,Math.sqrt(1.3*k.brake*range),range*2.7,Math.abs(turn)>.3?4:limit);
  return {...input,forward:dir*speed/capacity,turn:dir*bound(turn*2.4,-1,1),brake:false};
}

export function stepDriver(world,s,dt){
  if(!allowed(s)||!Number.isFinite(dt)||dt<=0)return;
  dt=Math.min(.05,dt);
  const d=s.driver,v=cab(s);
  if(d.mode==="stopping"&&stopped(v))mode(d,"manual");
  if(d.phase!=="convoy")return;
  const connected=v&&!s.recovery?.tow&&onTrack(v);
  const atPost=connected&&within(v,STOPS.east)&&stopped(v);
  const limit=atPost?RAIL.length:connected?bound(v.x-RAIL.x,0,RAIL.length):d.flight;
  const dest=Math.max(0,limit-d.flight);
  const desired=Math.min(RAIL.speed,Math.sqrt(24*dest));
  d.velocity+=bound(desired-d.velocity,-18*dt,7*dt);
  const leg=Math.min(RAIL.length-d.flight,d.velocity*dt);
  d.flight+=leg;
  if(d.mode==="auto"&&d.route==="east")d.assisted=Math.min(d.flight,d.assisted+leg);
  if(d.flight===RAIL.length)d.velocity=0;
  if(!atPost||d.flight<RAIL.length){d.elapsed=0;return;}
  d.elapsed+=dt;
  if(d.elapsed+1e-8<LOAD)return;
  d.elapsed=0;d.phase="delivered";
  signalField(s,"power",v.x,v.y);
}
