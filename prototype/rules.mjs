import {INCENDIARY_WEAPONS} from "./franchise-arsenal.mjs";
import {ALERT,MAX_ALERT,DYNAMIC_ALERT_MISSIONS,currentAlert,initialAlert} from "./dynamic-alert.mjs";
export {ALERT,MAX_ALERT} from "./dynamic-alert.mjs";
import {ordreFacteur} from "./survie-ordres-v143.mjs"; // v1.43 : les ordres de la Compagnie s'ajoutent aux directives
// Règles de partie choisies avant le départ (bible 22 §5–§6, prototype v1.24, BL-COH-30) :
// directives, niveau d'alerte, défi quotidien. Elles ne s'appliquent qu'en Survie et en Extraction.
// Aucune dépendance : core.mjs, save.mjs et meta.mjs les importent.

export const RULE_MISSIONS = new Set(DYNAMIC_ALERT_MISSIONS);
export const MAX_DIRECTIVES = 3;
// Défi quotidien : contrats admis. Hadley reste le premier et le défi par défaut ; le Derelict (v1.44,
// décision 70) est ajouté en fin de liste. Il n'y a pas de tirage du contrat : la seed du jour ne dépend
// que de la date, aucun jour passé ni aucune partie de référence ne change.
export const DAILY_MISSIONS = Object.freeze(["mission_survival", "mission_survival_derelict"]);

// Une directive change les règles. Chacune se débloque par un succès (22 §5 : « débloquées par succès »).
export const DIRECTIVES = Object.freeze([
  {id: "silence", label: "Silence radio", effect: "Pas de détecteur ; +25 % XP", unlock: "Survivre 10 min dans une partie"},
  {id: "munitions", label: "Munitions comptées", effect: "Recharge 2× plus longue ; +30 % dégâts", unlock: "Éliminer 1 000 ennemis en une partie"},
  {id: "flamme", label: "Lance-flammes seul", effect: "Seules les armes incendiaires sont proposées", unlock: "Débloquer le M240"},
  {id: "escouade", label: "Escouade", effect: "Démarrer avec une sentinelle ; −20 % PV", unlock: "Débloquer Hicks"},
  {id: "infestation", label: "Infestation", effect: "+50 % d'œufs ; facehuggers à 3 XP", unlock: "Détruire 50 œufs en une partie"},
  {id: "panne", label: "Panne générale", effect: "Carte en pénombre ; fusées 2× plus fréquentes", unlock: "Extraire d'une Survie"}
]);
export const DIRECTIVE_IDS = DIRECTIVES.map(d => d.id);
export const INCENDIARY = new Set(INCENDIARY_WEAPONS);
export const TRACKERS = new Set(["weapon_motion_tracker"]);

// Niveau d'alerte (22 §6), par niveau.

export const emptyRules = () => ({directives: [], alert: 0, daily: ""});
export const has = (s, id) => !!s.rules?.directives.includes(id);

export function validRules(r, missionId) {
  if (!r || typeof r !== "object" || Array.isArray(r)) return false;
  if (Object.keys(r).sort().join() !== "alert,daily,directives") return false;
  if (!Array.isArray(r.directives) || r.directives.length > MAX_DIRECTIVES || new Set(r.directives).size !== r.directives.length) return false;
  if (!r.directives.every(id => DIRECTIVE_IDS.includes(id))) return false;
  if (!Number.isSafeInteger(r.alert) || r.alert < 0 || r.alert > MAX_ALERT) return false;
  if (typeof r.daily !== "string" || (r.daily && !/^\d{4}-\d{2}-\d{2}$/.test(r.daily))) return false;
  if (!RULE_MISSIONS.has(missionId) && (r.directives.length || r.alert || r.daily)) return false;
  // Défi quotidien : Survie de Hadley ou du Derelict, sans directive ni alerte.
  if (r.daily && (!DAILY_MISSIONS.includes(missionId) || r.directives.length || r.alert)) return false;
  return true;
}
// Combinaisons refusées : un kit de détecteur sous Silence radio.
export function rulesAllowKit(r, weaponId, crewId) {
  if (r.directives.includes("silence") && (TRACKERS.has(weaponId) || crewId === "william_hudson")) return false;
  return true;
}

// Défi quotidien : seed partagée par la date locale (22 §1), Marine au M41A, sans réquisition.
export const dailyDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function dailySeed(date) {
  let h = 2166136261;
  for (const c of "aliens-survivor-defi:" + date) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h || 1;
}

// Multiplicateurs appliqués par le cœur.
export const xpFactor = s => 1 + currentAlert(s) * ALERT.xp + (has(s, "silence") ? .25 : 0);
export const initialXpFactor = s => 1 + initialAlert(s) * ALERT.xp + (has(s, "silence") ? .25 : 0);
export const newDropXpFactor = s => xpFactor(s)/initialXpFactor(s);
export const spawnFactor = s => (1 + currentAlert(s) * ALERT.spawn) * ordreFacteur(s, "apparitions");
export const enemyHpFactor = s => 1 + currentAlert(s) * ALERT.enemyHp;
export const damageFactor = s => (has(s, "munitions") ? 1.3 : 1) * ordreFacteur(s, "degats");
export const reloadFactor = s => (has(s, "munitions") ? 2 : 1) * ordreFacteur(s, "recharge");
export const eggCapFactor = s => has(s, "infestation") ? 1.5 : 1;
