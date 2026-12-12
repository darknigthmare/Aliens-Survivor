import {RUN_MISSIONS} from "./survival.mjs";

// Original prototype tuning of bible 01 §3 / BL-COH-54. These are simulation ticks,
// never wall-clock time: pause, requisitions and a saved run cannot consume them.
export const EXTRACTION_HOLD=Object.freeze({ticks:30*60,radius:40});
export const usesExtractionHold=missionId=>RUN_MISSIONS.has(missionId)||missionId==="mission_hunt_lv426";
export const validExtractionHold=value=>Number.isSafeInteger(value)&&value>=-1&&value<=EXTRACTION_HOLD.ticks;
export const insideExtractionPad=s=>Math.hypot(s.p.x-s.exit.x,s.p.y-s.exit.y)<EXTRACTION_HOLD.radius;

export function stepExtractionHold(s,ready,interact=false){
  if(!usesExtractionHold(s.missionId))return null;
  if(s.paused||s.state==="won")return null;
  if(!["run","upgrade"].includes(s.state)||!ready||!insideExtractionPad(s)){
    if(s.extractionHold>=0){s.extractionHold=-1;return "cancelled";}
    return null;
  }
  // An upgrade can open in the middle of a simulated frame. Cancel an invalid
  // attempt above, but never count that choice screen towards the hold below.
  if(s.state==="upgrade")return null;
  if(s.extractionHold<0){
    if(interact){s.extractionHold=0;return "started";}
    return null;
  }
  s.extractionHold=Math.min(EXTRACTION_HOLD.ticks,s.extractionHold+1);
  return s.extractionHold===EXTRACTION_HOLD.ticks?"complete":null;
}

// Read-only UI hook; call canExtract separately if the interface needs eligibility.
export function extractionStatus(s){
  const supported=usesExtractionHold(s.missionId),active=supported&&s.extractionHold>=0;
  const ticks=active?s.extractionHold:0;
  return {supported,active,progress:ticks/EXTRACTION_HOLD.ticks,
    secondsRemaining:Math.ceil((EXTRACTION_HOLD.ticks-ticks)/60)};
}
