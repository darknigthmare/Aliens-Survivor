import {crewLocked,weaponLocked,runMeta} from "./meta.mjs";
import {profileAccessReason} from "./progression.mjs";
import {dailyDate,dailySeed} from "./rules.mjs";
import {isSurvival} from "./survival.mjs";
import {isEndless} from "./endless.mjs";
import {purgeBilan} from "./survie-purge-v143.mjs";

// Only a confirmed lethal hit receives a category. Old saves have no record
// of that hit. Do not guess its source from enemies left on the map.
const feedback=Object.freeze({
  acid:["Flaque d’acide","Contournez les flaques. Les échantillons ambrés proches viennent à vous en terrain dégagé."],
  acidShot:["Projection d’acide","Décalez-vous dès la préparation du tir et évitez la flaque laissée à l’impact."],
  shot:["Projectile","Changez de direction au départ du tir ou mettez un mur entre vous et le tireur."],
  hugger:["Facehugger","Esquivez le bond de côté. En cas de prise, déclenchez votre capacité si elle est prête."],
  warrior:["Griffes du Guerrier","Sortez du secteur ambré avant la frappe. Gardez une issue derrière vous."],
  elite:["Contact avec une élite","Gardez vos distances quand l’élite accélère. Contournez les groupes pour retrouver de l’espace."],
  contact:["Contact rapproché","Gardez un couloir libre et profitez de l’accalmie pour récupérer les échantillons."],
});
export function contactKind(enemy) {
  switch(enemy?.type) {
    case "warrior":case "hugger":case "elite":return enemy.type;
    default:return "contact";
  }
}
export function validFatalHit(s){
  return s.fatalHit===null || (s.state==="dead" && s.p?.hp===0 &&
    typeof s.fatalHit==="string" && Object.hasOwn(feedback,s.fatalHit));
}
export function survivalReport(s){
  if(!isSurvival(s.missionId) || !["dead","won"].includes(s.state))return null;
  const won=s.state==="won";
  const [cause,tip]=won
    ? (isEndless(s.missionId)?["Retrait réussi","Votre score est enregistré localement."]:["Plateforme tenue","Votre équipe a défendu la plateforme jusqu’au départ."])
    : purgeBilan(s)??feedback[s.fatalHit]??["Origine du dernier coup inconnue","Récupérez les échantillons ambrés pendant les accalmies pour progresser plus vite."];
  const evolutions=Number(s.evolved)+s.supportWeapons.filter(w=>w.evolved).length;
  return {cause,tip,evolutions,elites:s.stats.elites,sector:s.seed,won};
}

// A replay is a fresh deployment. Check current permissions rather than
// granting the compatibility exemptions reserved for continuing a save.
export function retrySettings(profile,s,today=dailyDate()){
  if(!isSurvival(s.missionId) || !["dead","won"].includes(s.state))return null;
  const {missionId,weaponId,crewId,difficulty,rules}=s;
  if(profileAccessReason(profile,missionId,{weaponId,crewId}) ||
      weaponLocked(profile,missionId,weaponId) || crewLocked(profile,missionId,crewId) ||
      rules.directives.some(id=>!profile.unlocks.includes("directive:"+id)))return null;
  if(rules.daily && (rules.daily!==today || s.seed!==dailySeed(today) ||
      weaponId!=="weapon_m41a" || crewId!=="marine"))return null;
  return {difficulty,rules,meta:runMeta(profile,missionId),sectorRevision:s.sector.revision??1};
}
