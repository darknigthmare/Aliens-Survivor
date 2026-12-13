// Bible 01 §Difficulté and 22 §3. Original prototype rules, not film facts.
import {FILM_MISSIONS} from "./franchise-roster.mjs";

export const DEFAULT_DIFFICULTY = "colonial";
export const DIFFICULTIES = Object.freeze([
  Object.freeze({id:"recruit",label:"Recrue",spawn:.8,specials:.6,eliteCadence:"alternate",ambush:.5,permanent:1,score:.75,
    description:"Apparitions −20 %, contacts spéciaux moins fréquents, un jalon d’élite sur deux et moins d’embuscades. Score ×0,75."}),
  Object.freeze({id:"colonial",label:"Colonial Marine",spawn:1,specials:1,eliteCadence:"standard",ambush:1,permanent:1,score:1,
    description:"Rythme de référence : horde, élites et embuscades habituelles. Réquisitions permanentes à leur pleine valeur."}),
  Object.freeze({id:"veteran",label:"Vétéran",spawn:1.15,specials:1.2,eliteCadence:"extra_alternate",ambush:1.25,permanent:1,score:1.25,
    description:"Apparitions +15 %, davantage de contacts spéciaux, une élite intercalaire tous les deux intervalles et plus d’embuscades. Score ×1,25."}),
  Object.freeze({id:"nightmare",label:"Cauchemar",spawn:1.3,specials:1.45,eliteCadence:"extra_all",ambush:1.5,permanent:.5,score:1.5,
    description:"Apparitions +30 %, davantage de contacts spéciaux, élites intercalaires et embuscades renforcées. Bonus permanents divisés par deux ; extras entiers arrondis en bas, relevé à 7,5 % des PV. Score ×1,5."})
]);
const BY_ID=Object.freeze(Object.fromEntries(DIFFICULTIES.map(d=>[d.id,d])));
export const difficultyDefinition = id => typeof id==="string"&&Object.hasOwn(BY_ID,id)?BY_ID[id]:undefined;
export const difficultyOf = run => difficultyDefinition(run?.difficulty ?? DEFAULT_DIFFICULTY);
export const DIFFICULTY_MISSIONS = Object.freeze(new Set([
  "mission_survival","mission_survival_derelict","mission_survival_apc","mission_survival_endless","mission_extract","mission_salvage",
  "mission_queen_operation","mission_hunt_lv426","mission_betty_route",...FILM_MISSIONS
]));
export const difficultySupported = missionId => DIFFICULTY_MISSIONS.has(missionId);

// Reweight the same draw: no extra RNG call and no cross-continuity replacement.
export const difficultyRoll = (run,roll) => Math.min(1-Number.EPSILON,roll/difficultyOf(run).specials);
export const permanentBonus = (run,key) => (run.meta?.[key]??0)*difficultyOf(run).permanent;
export const permanentCount = (meta,key,id=DEFAULT_DIFFICULTY) => Math.floor((meta?.[key]??0)*difficultyDefinition(id).permanent);

// Keep existing bosses, population caps and attack warnings. Times are seconds;
// the final boss's own schedule is never passed through this helper.
export function difficultyEliteTimes(run,times,leaderAt) {
  const cadence=difficultyOf(run).eliteCadence;
  if(cadence==="standard")return times;
  if(cadence==="alternate")return times.filter((t,i)=>i%2===0||t===leaderAt);
  const result=[];
  for(let i=0;i<times.length;i++) {
    result.push(times[i]);
    if(i+1<times.length&&(cadence==="extra_all"||i%2===0))result.push((times[i]+times[i+1])/2);
  }
  return result;
}
