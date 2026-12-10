import {enemy,inside,link,mark,point,prop} from "./world-site-layout.mjs";

// The artwork and collision masks use the same 28 × 14 metre local frame.
// Set photographs establish the fixtures; gameplay determines the clearances.
const cryo=inside("renaissance-cryo","Remus · Dépôt de cryocarburant","industrial",28,14,[
  [1,5.5,26,3.5],[3.3,4.9,11,1.4],[7.4,8.6,17.3,1.2],[17.5,4.9,6.6,1.4]
],[{...prop("cryofuel",23.4,9.42,1.08,1.46),collectedAt:0}],[mark(23.3,9.1,"Réserve de cryocarburant"),mark(9,5,"Cadres cryogéniques")],[
  enemy("romulus_hugger",10,5.3),enemy("romulus_hugger",15,9.3)
]);
cryo.backdrop="cryo";
const passage=inside("renaissance-passage","Jonction Remus–Romulus","ship",28,14,[
  [1,5.45,26,3.55],[3.5,4.55,3.8,1.6],[10.1,8.8,4.8,1.2],[19,4.8,3.8,1.4]
],[prop("thermostat",5.7,4.8,1.2,1.55)],[mark(5,5.3,"Andy · Régulation thermique"),mark(25,7,"Sas de Romulus")],[
  enemy("romulus_hugger",14.45,8.9),enemy("romulus_hugger",16.7,6.15),enemy("romulus_hugger",21,8.65)
],[[4.55,4.8,.4,.45]]);
passage.backdrop="passage";
// The only sector where « Pas feutrés » applies (decision of 5 December 2026, bible 153 §7).
passage.quietSector=true;
const lift=inside("renaissance-lift","Romulus · Monte-charge","industrial",28,14,[
  [1,5.55,25.5,3.3],[4.2,4.8,6,1.7],[9,8.6,4.7,1.65],[17.3,4.65,4.5,1.7],[22,5.1,4.5,4.25]
],[prop("callbox",11,9.72,1.08,1.37)],[mark(11,9.25,"Rappel du monte-charge"),mark(25,7,"Cabine de fret")]);
lift.backdrop="lift";
link(cryo,[25.7,7,-2.2,0],passage,[2,7.1,2,0],"Traverser le sas de Remus","Revenir au dépôt cryogénique");
link(passage,[25.6,7,-2.3,0],lift,[2,7,2,0],"Accéder au pont de fret","Regagner la jonction thermique");
cryo.portals[0].requires=0;
passage.portals.find(p=>p.to===lift.id).requires=1;

export const renaissance={
  id:"renaissance",name:"Station Renaissance",
  description:"À bord de Remus, prélevez le cryocarburant pour le Corbelan. Les cadres se réchauffent. Dans la jonction, égalisez la température et passez à pas feutrés entre les facehuggers pour rejoindre le monte-charge de Romulus.",
  start:point(cryo,3.5,7.1),zones:[cryo,passage,lift],vehicles:[],unarmed:true,orderedObjectives:true,
  objectives:[
    point(cryo,23.3,9.1,"Prélever le cryocarburant"),
    point(passage,5.7,5.25,"Aligner la température avec Andy"),
    point(lift,11,9.25,"Rappeler la cabine de fret")
  ],
  extraction:point(lift,25,7,"Embarquer dans le monte-charge")
};

const liftTransitSeconds=4.5;
export const andyStation={zone:passage.id,x:4.76,y:5.04};

export function andyAtConsole(s) {
  if (!s.checked.includes(1)) return {pose:"waiting",angle:.64};
  const elapsed=s.time-s.thermalSetAt;
  if(elapsed<.3) return {pose:"reach",angle:.64-1.48*elapsed/.3};
  if(elapsed<1.08) return {pose:"press",angle:-.84};
  return {pose:elapsed<1.4?"reach":"waiting",angle:-.84};
}

export function liftWait(state) {
  return state.liftCalledAt===null ? 0 : Math.max(0,liftTransitSeconds-(state.time-state.liftCalledAt));
}

export function validRenaissanceSave(s) {
  const regulated=s.checked.includes(1);
  // Older checkpoints already contain the thermostat objective, before the
  // operator received a timed animation. Resume them in his monitoring pose.
  if(!Object.hasOwn(s,"thermalSetAt")) s.thermalSetAt=regulated ? Math.max(0,s.time-1.4) : null;
  if(regulated ? !Number.isFinite(s.thermalSetAt) || s.thermalSetAt<0 || s.thermalSetAt>s.time : s.thermalSetAt!==null) return false;
  const called=s.checked.includes(2);
  if (called ? !Number.isFinite(s.liftCalledAt) || s.liftCalledAt<0 || s.liftCalledAt>s.time : s.liftCalledAt!==null) return false;
  // The gates form a linear outbound route; previously visited decks may be revisited.
  return s.visited.includes(s.zone) && s.visited.length>=s.checked.length &&
    s.visited.length<=s.checked.length+1 && s.visited.every((id,i)=>id===renaissance.zones[i]?.id) &&
    (s.result!=="complete" || !liftWait(s));
}
