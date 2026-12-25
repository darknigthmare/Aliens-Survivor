// v1.44 — Carte retournée (bible 179, ligne « Carte retournée » ; bible 180 §6 point 4 et §9).
// « Le même lieu après la purge : pénombre, ennemis plus résistants. » Forme la plus simple : après une
// victoire de Survie, le joueur relance le même contrat, avec la même graine et le même équipement, mais :
//  - pénombre : la directive existante « panne » (rules.mjs, sensing.mjs : obscurité et portée réduite) ;
//  - ennemis plus résistants : le niveau d'alerte de départ est relevé (dynamic-alert.mjs : chaque niveau
//    donne ALERT.enemyHp de PV aux nouveaux contacts, et aussi ses autres effets existants).
// Le seul chiffre nouveau est le relèvement d'alerte : PROVISOIRE, jamais joué.
// Bilan à part, comme la Survie de 15 minutes : crédits versés, ni meilleur score, ni déblocage, ni progression.
// Activation par option de création seulement (`retournee`), posée par la vue (bouton du bilan ou &retournee=1).
// Sans elle, s.retournee vaut null : aucune partie de référence ne change. Rien ici ne tire dans s.rng.
// Registre : data/gameplay-retournee.v144.json.
import {MAX_ALERT, MAX_DIRECTIVES, RULE_MISSIONS, validRules} from "./rules.mjs";
import {survie30} from "./survie-purge-v143.mjs";

export const RETOURNEE = Object.freeze({
  status: "PROVISOIRE",
  directive: "panne",     // directive existante reprise telle quelle
  alerteEnPlus: 1,        // NOUVEAU, PROVISOIRE, jamais joué : niveaux d'alerte ajoutés au départ (plafond MAX_ALERT)
  param: "retournee"      // paramètre d'adresse : &retournee=1
});

// Contrats admis : Survies à extraction qui acceptent directives et alerte (Hadley, Derelict), hors défi quotidien.
export const retourneeAdmise = (missionId, rules) => survie30(missionId) && RULE_MISSIONS.has(missionId) && !rules?.daily;

// Règles de la carte retournée, tirées des règles d'origine. Si trois directives sont déjà choisies sans la
// panne, la dernière cède sa place (MAX_DIRECTIVES).
export function retourneeRegles(r) {
  const autres = r.directives.filter(id => id !== RETOURNEE.directive).slice(0, MAX_DIRECTIVES - 1);
  return {directives: [...autres, RETOURNEE.directive], alert: Math.min(MAX_ALERT, r.alert + RETOURNEE.alerteEnPlus), daily: ""};
}

// Crochet de création du moteur : options.retournee = {regles: règles d'origine}. Les règles de la partie
// (options.rules) doivent déjà être retourneeRegles(regles) : la vue passe par retourneeOptions.
export function retourneeCreer(s, options = {}) {
  const r = options.retournee;
  if (!r?.regles || !retourneeAdmise(s.missionId, s.rules) || !validRules(r.regles, s.missionId)) return null;
  const attendu = retourneeRegles(r.regles);
  if (JSON.stringify(attendu) !== JSON.stringify(s.rules)) return null;
  return {regles: {directives: [...r.regles.directives], alert: r.regles.alert, daily: r.regles.daily}};
}
export const retourneeActive = s => !!s?.retournee;

// Sauvegarde : null (partie ordinaire ou sauvegarde antérieure) ou forme stricte cohérente avec les règles.
export function retourneeValide(d) {
  const r = d.retournee;
  if (r === null) return true;
  if (!r || typeof r !== "object" || Array.isArray(r) || Object.keys(r).join() !== "regles") return false;
  if (!retourneeAdmise(d.missionId, d.rules) || !validRules(r.regles, d.missionId)) return false;
  return JSON.stringify(retourneeRegles(r.regles)) === JSON.stringify(d.rules);
}

// Bilan à part (meta.mjs) : le profil reçoit les crédits et compte la partie, rien d'autre.
export function retourneeSolde(profile, s, signature, credits, score) {
  profile.credits += credits; profile.earned += credits; profile.runs++; profile.lastRun = signature;
  return {credits, score, unlocked: [], dossiers: [], daily: null, retournee: true};
}
export const retourneeLignes = s => s?.retournee
  ? [["Carte", "retournée : pénombre (Panne générale), alerte de départ " + s.rules.alert + "/" + MAX_ALERT + " ; bilan à part, ni meilleur score ni déblocage"]]
  : [];

// Proposée au bilan d'une victoire de Survie ordinaire (pas d'une carte déjà retournée).
export const retourneeProposee = s => s?.state === "won" && !s.retournee && retourneeAdmise(s.missionId, s.rules);

// ---- Vue ---------------------------------------------------------------------------------------------
// armee : null, true (adresse &retournee=1 : toute création admise est retournée) ou des règles d'origine
// (bouton du bilan, une seule fois).
let parAdresse = false, unique = null;
export const activerRetourneeVue = (loc = globalThis.location) => {
  parAdresse = new URLSearchParams(loc?.search ?? "").get(RETOURNEE.param) === "1";
  return parAdresse;
};
export const armerRetournee = regles => { unique = regles ? {directives: [...regles.directives], alert: regles.alert, daily: regles.daily} : null; };
// Transforme les options de création de la vue. Sans armement, les options sont rendues telles quelles.
export function retourneeOptions(missionId, options = {}) {
  const base = unique ?? (parAdresse ? options.rules : null);
  unique = null;
  if (!base || !retourneeAdmise(missionId, base) || !validRules(base, missionId)) return options;
  return {...options, rules: retourneeRegles(base), retournee: {regles: base}};
}
