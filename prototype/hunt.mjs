// Original Chasse rules (bible 22 §1), using the existing LV-426 Queen encounter.
export const HUNT_MISSION="mission_hunt_lv426";
export const HUNT_UNLOCK="mode:hunt";
export const HUNT_SUCCESS="success:queen_hunt";
export const HUNT=Object.freeze({descentTicks:60*480,escapeTicks:60*300,durationTicks:60*900,enemyCap:140,
  eliteTimes:Object.freeze([180,300,420]),eliteHp:Object.freeze([160,220,280]),victoryCredits:150});
export const isHunt=id=>id===HUNT_MISSION;
// Ripley's existing unlock is evidence of a Queen kill in a previous prototype.
export const huntUnlocked=profile=>Array.isArray(profile?.unlocks)&&
  (profile.unlocks.includes(HUNT_UNLOCK)||profile.unlocks.includes("crew:ellen_ripley"));
