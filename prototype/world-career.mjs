// Optional Hadley tour. One save contains both the field and the personnel file.
// A debrief is a projection. Only replacing the entire save starts the next shift.
import {clearSight,getZone,beginWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {civilianTarget,civilianSummary} from "./world-civilians.mjs";
import {newBase,transferBase,baseIncome} from "./world-base.mjs";
import {inheritSpecialists} from "./world-specialists.mjs";
import {inheritMorale,restMorale} from "./world-morale.mjs";
import {inheritRecovery,recoveryReady,recoveryGoal} from "./world-recovery.mjs";
import {incidentReady,incidentGoal} from "./world-incident.mjs";
import {RELIEF_SHIFTS,beginRelief,convoyGoal} from "./world-relief.mjs";
import {FRONTIER_SHIFTS,frontierReady,frontierGoal,inheritFrontier} from "./world-frontier.mjs";
import {stretcherReady,stretcherGoal} from "./world-stretcher.mjs";
import {driverReady,driverGoal} from "./world-driver.mjs";
import {gridReady,gridReserves,gridGoal,inheritGrid} from "./world-grid.mjs";
import {inheritWorks} from "./world-works.mjs";
import {inheritColony} from "./world-colony.mjs";
import {endingClosed,inheritEnding} from "./world-ending.mjs";
import {beginProgression,inheritProgression,campaignClosed} from "./world-progression.mjs";
import {canFreeplay,freeplayCareer,inheritFreeplay,freeplayReady} from "./world-freeplay.mjs";
import {PASSAGE,isBlocker,blocksPassage,passageBlocked,heldCrate,stowedFreight,freightCount} from "./world-freight.mjs";

export const CAREER_KEY="aliens-survivor-career-1-hadley";
export const SHIFTS=Object.freeze([
  {title:"Signaux de détresse",brief:"Suivez le signal, portez secours à un civil et escortez-le à pied ou en transport jusqu’à l’abri. Confirmez son évacuation à pied, puis regagnez la plateforme."},
  {title:"La voie de service",brief:"Avec le Power Loader, sortez les trois bobines du passage sud. Placez une charge en soute dans l’APC ou le Cheyenne. Posez le reste hors du passage et rejoignez la plateforme à pied."},
  {title:"Dernière transmission",brief:"La voie est libre, le fret est rangé à l’est. Rétablissez le courant au bloc E. Défendez la console d’Opérations pendant 18 secondes, puis évacuez votre équipe sur la plateforme."}
]);
// The original three missions remain a complete tour. Continuing from the
// third debrief is an explicit choice, including for previously finished saves.
const reliefCount=SHIFTS.length+RELIEF_SHIFTS.length;
export const MISSIONS=Object.freeze([...SHIFTS,...RELIEF_SHIFTS,...FRONTIER_SHIFTS]);
export const canExtend=s=>s.career?.stage===SHIFTS.length-1&&s.result==="complete";
export const canContinue=s=>s.career?.stage===reliefCount-1&&s.result==="complete"&&!!s.relief;
export const missionCount=s=>s.frontier?MISSIONS.length:s.relief?reliefCount:SHIFTS.length;
export const SPECIALTIES=Object.freeze({
  engineer:"Répare 16 points",synthetic:"Relève à 40 PV",pilot:"Économise 30 % de carburant",
  marine:"Cadence accrue",medic:"Soins de 12 PV",scout:"Portée de 28 m",survivor:"Dégâts reçus réduits de 25 %"
});
export const SPECIALTY_XP=60;
export const careerFinished=s=>s.career?.stage===missionCount(s)-1 && s.result==="complete";
const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const count=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const rescued=s=>civilianSummary(s).evacuated;
const cargoAboard=s=>s.vehicles.some(v=>v.kind!=="loader"&&stowedFreight(s,v));

export function startCareer(world){
  if(world.id!=="hadley")throw new Error("Campagne réservée à Hadley");
  const s=beginWorld(world);
  s.base=newBase();
  const roster=Object.fromEntries(s.squad.members.map(m=>[m.id,{xp:0,injured:false,lost:false,specialty:""}]));
  s.career={version:1,stage:0,sorties:0,kits:0,safe:0,roster,history:[]};
  return beginProgression(s);
}

export function careerReady(s){
  if(!s.career)return false;
  switch(s.career.stage){
    case 0:return rescued(s)>0;
    case 1:return passageBlocked(s)===0&&cargoAboard(s)&&!heldCrate(s);
    case 2:return s.checked.includes(0)&&s.operations.phase==="complete";
    case 3:return incidentReady(s);
    case 4:return recoveryReady(s)&&s.relief?.phase==="delivered";
    case 5:return stretcherReady(s);
    case 6:return driverReady(s);
    case 7:return gridReady(s);
    case 8:case 9:return frontierReady(s)&&freeplayReady(s); // BL-LORE-31 : temps minimal en sortie libre.
    default:return false;
  }
}

// Return null for the standard Operations objective on shift three.
export function careerGoal(world,s){
  if(careerReady(s))return {...world.extraction,label:"Rassembler et extraire l’équipe"};
  if(s.career.stage===0)return civilianTarget(world,s)??world.extraction;
  if(s.career.stage===3)return incidentGoal(s);
  if(s.career.stage===4)return recoveryReady(s)?convoyGoal(s):recoveryGoal(world,s);
  if(s.career.stage===5)return stretcherGoal(world,s);
  if(s.career.stage===6)return driverGoal(world,s);
  if(s.career.stage===7)return gridGoal(world,s);
  if(s.career.stage>=8)return frontierGoal(s);
  if(s.career.stage!==1)return null;
  const loader=s.vehicles.find(v=>v.kind==="loader");
  if(s.vehicles[s.seat]!==loader)return {...loader,label:"Rejoindre le Power Loader"};
  const load=heldCrate(s),left=passageBlocked(s);
  if(load){
    if(cargoAboard(s))return isBlocker(load)?
      {zone:PASSAGE.zone,x:PASSAGE.x+6,y:PASSAGE.y,label:"Déposer hors du passage"}:
      {...world.freight.dock,label:"Livrer la caisse au quai"};
    const d=v=>Math.hypot(v.x-loader.x,v.y-loader.y);
    const v=s.vehicles.filter(v=>v.kind!=="loader"&&!v.airborne).sort((a,b)=>d(a)-d(b))[0];
    return {...v,label:"Charger "+(v.kind==="apc"?"l’APC":"le Cheyenne")};
  }
  if(left)return {...s.freight.blockers.find(blocksPassage),label:"Dégager le passage · "+left+" / 3"};
  const item=[...s.freight.blockers,...s.freight.crates].find(c=>c.state==="waiting");
  return {...item,label:"Saisir une charge pour le transport"};
}

export function atRally(world,s,m){
  return m.recruited&&m.hp>0&&!m.aboard&&m.zone===s.zone&&
    Math.hypot(m.x-s.player.x,m.y-s.player.y)<=7&&clearSight(getZone(world,s.zone),s.player,m);
}
export function extractionLabel(world,s){
  const down=s.squad.members.filter(m=>m.recruited&&!m.hp).length;
  const absent=s.squad.members.filter(m=>m.recruited&&m.hp&&!atRally(world,s,m)).length;
  if(down)return "Extraire · "+down+" à terre, perte définitive";
  if(absent)return "Extraire · "+absent+" en retard, risque de blessure";
  return "Extraire l’équipe · Fin de sortie";
}

export function validCareer(world,s){
  if(!Object.hasOwn(s,"career"))return true;
  const c=s.career,team=s.squad?.members;
  if(world.id!=="hadley"||!s.squad||!s.freight||!s.civilians||
    !own(c,["version","stage","sorties","kits","safe","roster","history"])||c.version!==1||
    !count(c.stage,missionCount(s)-1)||!count(c.sorties,1e6)||c.sorties<c.stage||!count(c.kits,6)||
    !count(c.safe,rescued(s))||(c.stage>0&&!c.safe)||!own(c.roster,team.map(m=>m.id))||
    !Array.isArray(c.history)||c.history.length!==Math.min(c.sorties,6))return false;
  let stage=c.stage,safe=c.safe,lost=0;
  for(let i=c.history.length-1;i>=0;i--){
    const r=c.history[i];
    if(!own(r,["stage","won","home","lost","rescued"])||typeof r.won!=="boolean"||
       !count(r.stage,missionCount(s)-1)||!count(r.home,team.length)||!count(r.lost,team.length-r.home)||!count(r.rescued,2)||
       (!r.won&&r.home))return false;
    if(r.won)stage--;
    safe-=r.rescued;lost+=r.lost;
    if(r.stage!==stage||safe<0)return false;
  }
  if(stage<0||(c.sorties<=6&&(stage!==0||safe!==0)))return false;
  for(const m of s.squad.members){
    const r=c.roster[m.id];
    if(!own(r,["xp","lost","injured","specialty"])||!count(r.xp,100*c.stage)||
      typeof r.lost!=="boolean"||typeof r.injured!=="boolean"||
      !["","veteran","survivor"].includes(r.specialty)||(r.specialty&&r.xp<SPECIALTY_XP)||
      (r.lost&&(r.injured||m.recruited)))return false;
    if(r.lost)lost--;
  }
  if(lost>0||(c.sorties<=6&&lost!==0))return false;
  if(s.checked.some(i=>i!==0||c.stage!==2)||(c.stage!==2&&s.operations.phase!=="idle"))return false;
  if(s.result==="lost")return s.hp===0;
  if(s.hp<=0)return false;
  return s.result!=="complete"||(careerReady(s)&&s.seat<0&&s.zone===world.extraction.zone&&
    Math.hypot(s.player.x-world.extraction.x,s.player.y-world.extraction.y)<=2.8);
}

export function careerReport(world,s){
  if(!s.career||s.result==="playing")return null;
  const c=structuredClone(s.career),won=s.result==="complete",team=[];
  const safe=rescued(s),rescues=safe-c.safe;
  const kits=won?rescues+s.freight.supplies:0;
  const log={stage:c.stage,won,home:0,lost:0,rescued:rescues};
  for(const m of s.squad.members){
    const r=c.roster[m.id];
    if(r.lost)continue;
    let status="En réserve",gain=0;
    if(!m.recruited){
      if(won)r.injured=false; // A full shift at the infirmary also heals a wound.
    }else if(!m.hp){
      r.lost=true;r.injured=false;log.lost++;status="Perdu définitivement";
    }else if(won&&atRally(world,s,m)){
      gain=60+rescues*10+freightCount(s)*5;
      r.xp+=gain;log.home++;
      r.injured=r.injured||m.hp<m.maxHp*.5;
      status=r.injured?"Évacué blessé":"Évacué";
    }else{
      r.injured=true;status="Récupéré blessé";
    }
    team.push({id:m.id,name:m.name,status,gain});
  }
  c.safe=safe;c.kits=Math.min(6,c.kits+kits);c.sorties++;
  c.history=[...c.history.slice(-5),log];
  if(won)c.stage++;
  return {next:c,team,log,finished:careerFinished(s),earned:c.kits-s.career.kits,
    income:careerFinished(s)?0:Math.min(30-s.base.stock,baseIncome(s,log)+(log.stage===3&&won?s.incident.saved:0))};
}

export function advanceCareer(world,s,extend=false){
  const report=careerReport(world,s);
  if(!report||endingClosed(s)||campaignClosed(s))return null; // BL-LORE-15 et 18 : une campagne close ne repart pas.
  if(extend==="free"?!canFreeplay(s):extend==="frontier"?!canContinue(s):extend===true?!canExtend(s):extend!==false||report.finished)return null;
  if(extend)report.income=baseIncome(s,report.log);
  const next=beginWorld(world);
  next.career=freeplayCareer(s,report.next,extend==="free"); // BL-LORE-27 : étape plafonnée en sortie libre.
  inheritSpecialists(world,s,next);
  inheritMorale(s,next);
  if(next.career.stage>=3&&next.career.stage<reliefCount){
    const rescued=next.career.stage===3?0:s.career.stage===3?s.incident.saved:s.relief.rescued;
    next.relief=beginRelief(rescued);
    if(s.career.stage===3&&report.log.won)restMorale(next,rescued);
  }
  // Retain evacuated civilians and vehicle wear. Each new sortie returns the
  // fleet to the pad, with a fresh work order and its own freight layout.
  for(const v of next.vehicles)v.maintenance={...s.vehicles.find(o=>o.kind===v.kind).maintenance};
  transferBase(s,next,report.income);
  inheritRecovery(world,s,next);
  inheritGrid(world,s,next);
  inheritWorks(world,s,next);
  inheritColony(world,s,next);
  inheritFrontier(s,next,gridReserves(next));
  inheritEnding(s,next);
  inheritProgression(s,next);
  inheritFreeplay(s,next,extend==="free");
  // The depot empties the transport at shift change. Keep the route clear on
  // subsequent visits, without spawning a parked vehicle on top of a reel.
  if(next.career.stage>=2)next.freight.blockers.forEach((c,i)=>{c.x=PASSAGE.x+6+2.5*i;});
  next.civilians=next.civilians.map(p=>{
    const prior=s.civilians.find(o=>o.id===p.id);
    return prior?.state==="evacuated"?structuredClone(prior):p;
  });
  return next;
}

export function trainMember(s,id,skill){
  const c=s.career,record=c&&Object.hasOwn(c.roster,id)?c.roster[id]:null;
  if(!record||s.result!=="playing"||record.lost)return false;
  if(skill==="heal"){
    if(!record.injured||!c.kits)return false;
    c.kits--;record.injured=false;
    const m=s.squad.members.find(x=>x.id===id);
    if(m.recruited&&m.hp>0)m.hp=Math.min(m.maxHp,m.hp+Math.ceil(m.maxHp*.4));
  }else{
    if(record.xp<SPECIALTY_XP||record.specialty||!["veteran","survivor"].includes(skill))return false;
    record.specialty=skill;
  }
  return true;
}

// Validating before a single write keeps the previous sortie recoverable if
// storage is full, unavailable, or a second tab has already advanced the file.
export function writeCareer(storage,world,s,baseline){
  const text=encodeWorld(s);
  if(!s.career||!decodeWorld(text,world))return "invalid";
  if(storage.getItem(CAREER_KEY)!==baseline)return "changed";
  storage.setItem(CAREER_KEY,text);
  return "saved";
}
