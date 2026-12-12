// Expedition-only tuning. All three gauges are percentages, including the
// loader's battery. Travel costs are based on actual motion, not held inputs.
import {clearSight,getZone,vehicleNear} from "./world-engine.mjs";
import {signalField} from "./field-cues.mjs";

const RANGE={apc:6200,dropship:9800,loader:400};
const PARTS=["fuel","drive","steering"];
const CAUTION=35;
export const newMaintenance=()=>({fuel:100,drive:100,steering:100});
export function validMaintenance(m) {
  return !!m && typeof m==="object" && !Array.isArray(m) && Object.keys(m).length===PARTS.length &&
    PARTS.every(key=>Object.hasOwn(m,key) && Number.isFinite(m[key]) && m[key]>=0 && m[key]<=100);
}
export function restoreMaintenance(s,legacy) {
  if(!Array.isArray(s?.vehicles)) return false;
  for(const v of s.vehicles) {
    if(!v || typeof v!=="object" || Array.isArray(v)) return false;
    if(legacy ? Object.hasOwn(v,"maintenance") : !validMaintenance(v.maintenance)) return false;
  }
  if(legacy) for(const v of s.vehicles) v.maintenance=newMaintenance();
  return true;
}

function drain(m,key,amount) {
  m[key]=Math.max(0,m[key]-amount);
}

export function travelWear(v,metres,radians,dt,loaded,mechanic=false) {
  if(!metres && !radians && !v.airborne) return;
  const m=v.maintenance;
  const travel=metres*100/RANGE[v.kind]*(loaded?1.35:1);
  drain(m,"fuel",travel+radians*.1+(v.airborne?dt*.08:0));
  const wear=mechanic?.5:1;
  drain(m,"drive",travel*.32*wear);
  drain(m,"steering",radians*(loaded ? .22 : .16)*wear);
}

// Keep reduced control even if both parts fail. The operator must be able to
// clear the exit, bring a carried crate back, or reach a safe landing site.
export function driveFactor(m) {
  return Math.min(m.fuel===0 ? .18 : 1,.28+.72*Math.min(1,m.drive/CAUTION));
}
export function steeringFactor(m) {
  return .35+.65*Math.min(1,m.steering/CAUTION);
}

export function impactVehicle(v,spec,lateral=null) {
  const reverse=v.speed<0;
  const fraction=Math.abs(v.speed)/(reverse?spec.reverse:spec.forward);
  if(fraction<.25) return;
  const lost=Math.round(42*fraction*fraction);
  drain(v.maintenance,reverse?"drive":"steering",lost);
  if(lateral)drain(lateral.sides,lateral.side,lost);
}

export function damageVehicle(v,source,amount,s) {
  if(!v?.maintenance || v.airborne || !Number.isFinite(amount) || amount<=0 ||
     !Number.isFinite(source?.x) || !Number.isFinite(source?.y)) return false;
  const ahead=(source.x-v.x)*Math.cos(v.heading)+(source.y-v.y)*Math.sin(v.heading);
  const lateral=(source.y-v.y)*Math.cos(v.heading)-(source.x-v.x)*Math.sin(v.heading);
  const sides=s?.recovery?.sides[v.kind];
  if(sides&&Math.abs(lateral)>Math.abs(ahead))drain(sides,lateral<0?"left":"right",amount);
  const key=ahead<0?"drive":"steering";
  drain(v.maintenance,key,amount);
  return true;
}

export function maintenanceStatus(v) {
  const {fuel,drive,steering}=v.maintenance;
  const energyLabel=v.kind==="loader"?"Batterie":"Carburant";
  const driveLabel="Motricité",steeringLabel="Direction";
  const warnings=[];
  if(!fuel) warnings.push(v.airborne?"Réserve de secours · Atterrissez":(v.kind==="loader"?"Batterie vide":"Réservoir vide")+" · Mode secours");
  else if(fuel<=20) warnings.push(energyLabel+" faible");
  if(drive<CAUTION) warnings.push(drive?"Vitesse réduite":"Motricité en panne · Mode secours");
  if(steering<CAUTION) warnings.push(steering?"Virages ralentis":"Direction en panne · Virages ralentis");
  // A positive fractional reserve should not read as a complete outage.
  const percent=n=>(n>0?Math.max(1,Math.floor(n)):0)+" %";
  const summary=energyLabel+" "+percent(fuel)+" · "+driveLabel+" "+percent(drive)+" · "+steeringLabel+" "+percent(steering);
  return {fuel,drive,steering,energyLabel,driveLabel,steeringLabel,summary,warning:warnings.join(" · "),
    disabled:!fuel || !drive || !steering};
}

export function maintenanceAction(world,s) {
  if(s.result!=="playing" || s.seat!==-1 || s.hp<=0 || s.horde?.offers?.length || s.horde?.rewards?.pending) return null;
  const near=vehicleNear(s);
  if(!near || !clearSight(getZone(world,s.zone),s.player,near.v)) return null;
  const {v,i}=near,{fuel,drive,steering}=v.maintenance;
  const {left=100,right=100}=s.recovery?.sides[v.kind]??{};
  const lowest=Math.min(drive,steering,left,right),repair=lowest<100,refuel=fuel<100;
  const part=lowest===drive?"drive":lowest===steering?"steering":lowest===left?"left":"right";
  const failed=lowest===0;
  const label=failed?"Dépanner":refuel?(v.kind==="loader"?"Recharger":"Ravitailler"):repair?"Réviser":"État optimal";
  return {v,i,repair,refuel,label,part,failed};
}

// One command restores one gauge. No consumables are borrowed from squad
// healing, freight supplies, campaign funds or a different vehicle.
export function serviceVehicle(world,s,mode="auto") {
  const action=maintenanceAction(world,s);
  if(!action) return "À pied, approchez-vous d’un véhicule posé et à l’arrêt.";
  const {v,repair,refuel,part,failed}=action;
  if(mode==="auto") mode=failed || !refuel ? "repair" : "refuel";
  let message;
  if(mode==="refuel") {
    if(!refuel) return v.kind==="loader"?"Batterie pleine.":"Réservoir plein.";
    v.maintenance.fuel=100;
    message=v.kind==="loader"?"Batterie rechargée.":"Plein effectué.";
  } else if(mode==="repair") {
    if(!repair) return "Aucune réparation nécessaire.";
    if(part==="left"||part==="right"){
      s.recovery.sides[v.kind][part]=100;
      message="Flanc "+(part==="left"?"gauche":"droit")+" réparé.";
    }else{
      v.maintenance[part]=100;
      message=(part==="drive"?"Motricité":"Direction")+(failed?" rétablie.":" révisée.");
    }
  } else return "";
  signalField(s,"power",v.x,v.y);
  return message;
}
