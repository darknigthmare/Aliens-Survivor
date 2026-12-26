// ORI — berceau de dépannage sur quatre galets orientables. L’APC ne braque
// pas. Le bras se verrouille en translation, le Loader pivote sur sa sellette.
import {blocked,getZone} from "./world-engine.mjs";
import {vehicleDistance,vehicleFits,stepVehicle,LOADER_LOAD} from "./world-vehicles.mjs";
import {heldCrate,stowedFreight,freightObstacles} from "./world-freight.mjs";
import {worksLoad} from "./world-works.mjs";
import {signalField} from "./field-cues.mjs";

export const CLEARANCE=6,REPAIR_SECONDS=3;
const apc=s=>s.vehicles.find(v=>v.kind==="apc");
const pilot=s=>s.vehicles[s.seat];
const stopped=v=>Math.abs(v.speed)<=.1;
const shift=(t,a)=>Math.hypot(a.x-t.x,a.y-t.y);
const gauges=(s,a)=>[a.maintenance,s.recovery.sides.apc];
const failure=(s,a)=>gauges(s,a).some(p=>Object.values(p).some(n=>n<35));
const enabled=(world,s)=>world.id==="hadley"&&!s.career&&s.zone==="lv426"&&pilot(s)?.kind==="loader";
const busy=(s,a)=>s.recovery.tow||s.recovery.patient==="carried"||s.stretcher.phase!=="idle"||
  s.medevac.carrier||["auto","stopping"].includes(s.convoy.mode)||stowedFreight(s,a)||heldCrate(s)||worksLoad(s);
const distance=(a,b)=>vehicleDistance(a,b.x,b.y);

// Le contrôle du bras couvre aussi l’espace libre entre les deux coques.
function clearBar(zone,a,b,rest,cargo){
  const n=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/.2);
  for(let i=1;i<n;i++){
    const u=i/n,x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u;
    if(blocked(zone,x,y,.21)||rest.some(v=>!v.airborne&&v.zone===zone.id&&vehicleDistance(v,x,y)<.21)||
      cargo.some(p=>Math.hypot(p.x-x,p.y-y)<LOADER_LOAD.radius+.21))return false;
  }
  return true;
}

function clearance(world,s,a,b){
  const zone=getZone(world,s.zone),d=distance(a,b);
  if(d<1.6-1e-6)return "Reculez à 1,6 m de la coque de l’APC.";
  if(d>6+1e-6)return "Approchez à 6 m de la coque de l’APC.";
  const rest=s.vehicles.filter(v=>v!==a&&v!==b),obstacles=freightObstacles(s,zone);
  const ground=()=>false;
  ground.obstacles=obstacles;
  if(!vehicleFits(a,zone,s.vehicles,false,ground)||!vehicleFits(b,zone,s.vehicles,false,ground)||
    !clearBar(zone,a,b,rest,obstacles))return "Dégagez les deux engins et le bras de remorquage.";
  return "";
}

function hitchIssue(world,s){
  if(!enabled(world,s))return "Montez dans le Power Loader en exploration libre de Hadley.";
  const a=apc(s),b=pilot(s);
  if(busy(s,a))return "Libérez les pinces, la soute et les secours.";
  if(!stopped(a)||!stopped(b))return "Immobilisez le Loader et l’APC.";
  return clearance(world,s,a,b);
}

export function validTrailer(world,s){
  if(!Object.hasOwn(s,"trailer"))return true;
  const t=s.trailer,a=apc(s),b=pilot(s);
  if(!enabled(world,s)||s.result==="complete"||!t||typeof t!=="object"||Object.keys(t).length!==5||
    !["haul","repair","ready"].includes(t.phase)||![t.x,t.y,t.elapsed].every(Number.isFinite)||
    typeof t.obstructed!=="boolean"||busy(s,a)||a.speed!==0||Math.abs(b.speed)>2.731||
    clearance(world,s,a,b)||!vehicleFits({...a,x:t.x,y:t.y},getZone(world,s.zone)))return false;
  if(t.phase==="haul")return !t.elapsed&&(!t.obstructed||!b.speed);
  return !b.speed&&!t.obstructed&&shift(t,a)>=CLEARANCE&&
    (t.phase==="ready"?!t.elapsed&&!failure(s,a):t.elapsed>=0&&t.elapsed<REPAIR_SECONDS);
}

export function trailerHint(s){
  const t=s.trailer,a=apc(s);
  if(t.phase==="ready")return "APC opérationnel · Dételer";
  if(t.phase==="repair")return "Dépannage · "+(REPAIR_SECONDS-t.elapsed).toFixed(1).replace(".",",")+" s";
  const remaining=CLEARANCE-shift(t,a);
  if(t.obstructed&&remaining>0)return "Remorque bloquée · Inversez la marche ou dételez dans Secours";
  if(remaining>0)return "APC attelé · Dégager encore "+(Math.ceil(remaining*10)/10).toFixed(1).replace(".",",")+" m";
  return stopped(pilot(s))?"APC dégagé · Dépanner":"APC dégagé · Freiner";
}

export function trailerGoal(s){
  const t=s.trailer,a=apc(s);
  const label=t.phase==="ready"?"Dételer l’APC":t.phase==="repair"?"Remise en route":
    shift(t,a)>=CLEARANCE?"Dépanner l’APC":"Dégager l’APC";
  const status=t.phase==="ready"?"Essai terminé":t.phase==="repair"?"Restez à l’arrêt":
    (Math.floor(10*Math.min(CLEARANCE,shift(t,a)))/10).toFixed(1).replace(".",",")+" / "+CLEARANCE+" m";
  return {x:a.x,y:a.y,zone:a.zone,route:"trailer",label,status};
}

export function nearbyTrailer(s){
  const t=s.trailer,b=pilot(s);
  if(!t||!stopped(b))return;
  const offer=(id,label)=>({type:"trailer",id:"trailer-"+id,label,zone:b.zone,x:b.x,y:b.y,d:0});
  if(t.phase==="ready")return offer("release","Dételer l’APC");
  if(t.phase==="repair")return offer("stop","Interrompre le dépannage");
  if(shift(t,apc(s))>=CLEARANCE)return offer("repair","Dépanner l’APC");
}

export function trailerActions(world,s,offer){
  if(!s.trailer){
    const issue=hitchIssue(world,s),failed=failure(s,apc(s));
    offer("trailer-hitch",failed?"Atteler l’APC":"Exercice de remorquage",
      issue||(failed?"Secourir l’APC endommagé":"Simuler une panne sans endommager l’APC"),!issue);
    return;
  }
  const action=nearbyTrailer(s);
  if(action&&action.id!=="trailer-release")offer(action.id,action.label,trailerHint(s),true);
  offer("trailer-release","Dételer l’APC",!stopped(pilot(s))?"Freinez avant de dételer.":
    s.trailer.phase==="ready"?"APC prêt à repartir":"Abandonner sans réparer",stopped(pilot(s)));
}

export function trailerAction(world,s,id){
  if(s.result!=="playing"||!s.hp||!enabled(world,s))return "Remorque indisponible.";
  const a=apc(s),b=pilot(s),t=s.trailer;
  if(!t){
    if(id!=="trailer-hitch")return "Aucune remorque attelée.";
    const issue=hitchIssue(world,s);
    if(issue)return issue;
    s.trailer={x:a.x,y:a.y,phase:"haul",elapsed:0,obstructed:false};
    a.speed=b.speed=0;
    signalField(s,"loaderGrip",b.x,b.y,b.heading);
    return "APC sur galets · Tirez sur 6 m puis freinez.";
  }
  if(id==="trailer-release"&&stopped(b)){
    delete s.trailer;
    b.speed=0;
    signalField(s,"loaderLower",b.x,b.y,b.heading);
    return t.phase==="ready"?"APC dételé · Prêt à repartir.":"APC dételé sans dépannage.";
  }
  if(!id||nearbyTrailer(s)?.id!==id)return trailerHint(s);
  b.speed=0;t.obstructed=false;t.elapsed=0;
  t.phase=id==="trailer-repair"?"repair":"haul";
  return t.phase==="repair"?"Dépannage lancé · Restez à l’arrêt.":"Dépannage interrompu.";
}

export function stepTrailer(s,input,dt,zone,ground){
  const t=s.trailer,b=pilot(s),a=apc(s);
  if(t.phase==="ready")return;
  if(t.phase==="repair"){
    if(input.turn||input.forward&&!input.brake){
      t.phase="haul";t.elapsed=0;
    }else{
      t.elapsed+=dt;
      if(t.elapsed>=REPAIR_SECONDS-1e-8){
        for(const parts of gauges(s,a))
          for(const key of Object.keys(parts))parts[key]=Math.max(45,parts[key]);
        t.elapsed=0;t.phase="ready";
        signalField(s,"power",a.x,a.y);
      }
      return;
    }
  }
  // Avance atomique. Un obstacle sous l’APC arrête aussi le Loader. Les
  // changements de cap du Loader ne déplacent jamais la coque remorquée.
  const rest=s.vehicles.filter(v=>v!==a&&v!==b);
  const drive={...input,rescuing:true},steps=Math.ceil(dt*60);
  for(let i=0;i<steps;i++){
    const trial={...b,maintenance:{...b.maintenance}};
    stepVehicle(trial,drive,dt/steps,zone,ground,rest);
    const x=a.x+(trial.x-b.x),y=a.y+(trial.y-b.y);
    if(!vehicleFits({...a,x,y},zone,rest,false,ground)||!clearBar(zone,{x,y},trial,rest,ground.obstacles)){
      if(!t.obstructed)signalField(s,"wheelBrake",b.x,b.y);
      t.obstructed=true;b.speed=0;
      return;
    }
    if(x!==a.x||y!==a.y)t.obstructed=false;
    a.x=x;a.y=y;Object.assign(b,trial);
  }
}
