// Bible 22 §§1,4,11. Original prototype progression order, not film chronology.
// Access permissions are separate from proofs: migration never invents a victory.
import {ENDLESS_MISSION,endlessUnlocked} from "./endless.mjs";
import {HUNT_MISSION,huntUnlocked} from "./hunt.mjs";

export const ACCESS_VERSION=133, LEGACY_ACCESS_VERSION=132;
export const OPERATION_UNLOCK_TICKS=15*60*60;
export const CHAPTERS=Object.freeze([
  {id:"F86",label:"Hadley’s Hope",missionId:"mission_survival"},
  {id:"F79",label:"Nostromo",missionId:"mission_survival_f79"},
  {id:"F92",label:"Fiorina 161",missionId:"mission_survival_f92"},
  {id:"F97",label:"Auriga",missionId:"mission_survival_f97"},
  {id:"P12",label:"LV-223",missionId:"mission_survival_p12"},
  {id:"C17",label:"Planète 4",missionId:"mission_survival_c17"},
  {id:"F24",label:"Renaissance · Romulus",missionId:"mission_survival_f24"}
].map(Object.freeze));
// v1.44 (bible 181 §23, décisions 69 et 70) : chapitres libres, hors de la chaîne ci-dessus. Ils
// s'enregistrent comme les Survies par film (15 min, victoire, victoire en Colonial Marine ou plus)
// mais ne se débloquent par rien et n'ouvrent aucun chapitre de la chaîne. CHAPTERS reste inchangé
// (ordre verrouillé par les registres v1.33) ; un profil sans ces identifiants reste valide.
export const FREE_CHAPTERS=Object.freeze([
  {id:"DER",label:"Derelict · LV-426",missionId:"mission_survival_derelict"}
].map(Object.freeze));
const LINKED_IDS=CHAPTERS.map(c=>c.id);
const CHAPTER_IDS=[...LINKED_IDS,...FREE_CHAPTERS.map(c=>c.id)];
const ALL_CHAPTERS=[...CHAPTERS,...FREE_CHAPTERS];
const LEGACY_GRANTS=Object.freeze([
  ...CHAPTERS.slice(1).map(c=>"chapter:"+c.id),"mode:operations","mode:archives","world:hadley-horde",
  "weapon:weapon_sentry","crew:rain_carradine"
]);
const OPERATION_IDS=new Set(["mission_queen_operation","mission_betty_route"]);
const survivalChapterForMission=id=>id==="mission_survival_apc"?"F86":ALL_CHAPTERS.find(c=>c.missionId===id)?.id??null;
export const chapterForMission=id=>id==="mission_queen_operation"?"F86":id==="mission_betty_route"?"F97":survivalChapterForMission(id);
export const newProgression=(legacy=false)=>({version:1,grants:legacy?[...LEGACY_GRANTS]:[],survived15:[],wins:[],colonialWins:[]});
const boundedIds=(values,ids)=>Array.isArray(values)&&values.length<=ids.length&&new Set(values).size===values.length&&values.every(id=>ids.includes(id));
export function validProgression(p){
  return !!p&&typeof p==="object"&&!Array.isArray(p)&&Object.keys(p).sort().join()==="colonialWins,grants,survived15,version,wins"&&p.version===1&&
    boundedIds(p.grants,LEGACY_GRANTS)&&[p.survived15,p.wins,p.colonialWins].every(a=>boundedIds(a,CHAPTER_IDS))&&
    p.colonialWins.every(id=>p.wins.includes(id));
}
export const hasLegacyAccess=(profile,id)=>profile?.progression?.grants?.includes(id)??false;
const hasGrant=hasLegacyAccess;
// UI can distinguish an old permission from a newly proved achievement. Rain's old
// unconditional unlock remains in the profile, so its new proof is the C17 victory.
export function isLegacyAccess(profile,id){
  if(!hasLegacyAccess(profile,id))return false;
  if(id==="crew:rain_carradine")return !profile?.progression?.colonialWins?.includes("C17");
  if(id==="weapon:weapon_sentry")return !profile?.unlocks?.includes(id);
  if(id==="mode:operations")return !(profile?.progression?.survived15?.length);
  if(id==="mode:archives")return (profile?.progression?.wins?.length??0)<2;
  if(id==="world:hadley-horde")return !profile?.progression?.wins?.includes("F86");
  const index=LINKED_IDS.indexOf(id.slice("chapter:".length));
  return id.startsWith("chapter:")&&index>0&&!profile?.progression?.colonialWins?.includes(LINKED_IDS[index-1]);
}
export function chapterUnlocked(profile,id){
  if(FREE_CHAPTERS.some(c=>c.id===id))return true; // décision 69 : libre dès le départ
  const index=LINKED_IDS.indexOf(id);
  return index===0||index>0&&(hasGrant(profile,"chapter:"+id)||!!profile?.progression?.colonialWins?.includes(LINKED_IDS[index-1]));
}
export const rainUnlocked=profile=>!!profile?.unlocks?.includes("crew:rain_carradine")||chapterUnlocked(profile,"F24");
const access=(allowed,reason="",legacyResume=false)=>({allowed,reason:allowed?"":reason,legacyResume});
const historicalRun=(id,run)=>run?.missionId===id&&run.accessVersion===LEGACY_ACCESS_VERSION;

// The application passes an already validated restoreRun result. The pure simulation and
// decoder stay profile-independent. Historical resumes waive only the NEW v1.33 gates.
export function missionAccess(profile,missionId,{run=null}={}){
  if(missionId===ENDLESS_MISSION)return access(endlessUnlocked(profile),"Gagner la Survie de Hadley’s Hope pour débloquer l’Infini.");
  if(missionId===HUNT_MISSION)return access(huntUnlocked(profile),"Vaincre la Reine dans son contrat ou son Opération pour débloquer la Chasse.");
  const chapter=chapterForMission(missionId);
  let reason="";
  if(chapter&&!chapterUnlocked(profile,chapter)){
    const previous=CHAPTERS[LINKED_IDS.indexOf(chapter)-1];
    reason=`Gagner la Survie de ${previous.label} en Colonial Marine, Vétéran ou Cauchemar pour débloquer ce chapitre.`;
  }else if(missionId==="mission_salvage"&&!hasGrant(profile,"mode:archives")&&(profile?.progression?.wins?.length??0)<2){
    reason="Gagner une Survie dans deux chapitres différents pour débloquer les Archives.";
  }else if(OPERATION_IDS.has(missionId)&&!hasGrant(profile,"mode:operations")&&!(profile?.progression?.survived15?.length)){
    reason="Survivre 15 min dans une Survie pour débloquer les Opérations.";
  }
  return reason&&historicalRun(missionId,run)?access(true,"",true):access(!reason,reason);
}
// A historical kit can resume, but cannot be selected for a new deployment. Weapon/crew
// continuity and the pre-existing hero/weapon achievements remain the caller's checks.
export function profileAccessReason(profile,missionId,{run=null,crewId=null,weaponId=null}={}){
  const gate=missionAccess(profile,missionId,{run});
  if(!gate.allowed)return gate.reason;
  if(crewId==="rain_carradine"&&!rainUnlocked(profile)&&!(historicalRun(missionId,run)&&run.crewId===crewId&&(!weaponId||run.weaponId===weaponId)))
    return "Débloquer le chapitre Romulus pour recruter Rain Carradine.";
  return "";
}
// legacyResume is supplied only after the expedition's decoder validates an old save.
export function worldAccess(profile,worldId,{legacyResume=false}={}){
  const allowed=worldId!=="hadley-horde"||hasGrant(profile,"world:hadley-horde")||!!profile?.progression?.wins?.includes("F86");
  return !allowed&&legacyResume?access(true,"",true):access(allowed,"Gagner une Survie de Hadley’s Hope pour débloquer l’expédition de survie.");
}
// Daily remains an actual Colonial Survie and can prove these milestones (22 §1 only
// removes its credits). Endless, Archives, exercises and place Dossiers prove no chapter.
// Called at 15 minutes by the application and again at settlement; bounded and idempotent.
export function recordProgress(profile,run){
  const result={changed:false,unlocked:[]},chapter=survivalChapterForMission(run?.missionId);
  if(!chapter||!validProgression(profile?.progression)||!Number.isSafeInteger(run.tick)||run.tick<0||!["run","upgrade","dead","won"].includes(run.state))return result;
  const add=key=>{if(!profile.progression[key].includes(chapter)){profile.progression[key].push(chapter);result.changed=true;}};
  if(run.tick>=OPERATION_UNLOCK_TICKS)add("survived15");
  const extractionTicks=(run.missionId==="mission_survival_apc"?2100:1500)*60;
  if(run.state==="won"&&run.tick>=extractionTicks){
    add("wins");
    if(["colonial","veteran","nightmare"].includes(run.difficulty??"colonial"))add("colonialWins");
  }
  if(chapterUnlocked(profile,"F24")&&Array.isArray(profile.unlocks)&&!profile.unlocks.includes("crew:rain_carradine")){
    profile.unlocks.push("crew:rain_carradine");result.unlocked.push("crew:rain_carradine");result.changed=true;
  }
  return result;
}
