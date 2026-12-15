// v1.43 — Ordres spéciaux de la Compagnie (bible 179 §3 « Modificateurs gagnés en partie »).
// Reçus par le relais pendant la Survie de 30 minutes ; ils S'AJOUTENT aux directives choisies avant le
// départ (rules.mjs) sans les remplacer. Création originale : noms et textes du projet.
// TOUTES LES VALEURS SONT PROVISOIRES (à mesurer en partie réelle). Registre : data/gameplay-evenements.v143.json.
// Aucun tirage dans le générateur du moteur : les offres dérivent de la graine par un générateur à part.
import {currentAlert} from "./dynamic-alert.mjs";
import {courteTick} from "./survie-courte-v143.mjs"; // v1.44 : moments lus à l'horloge de direction en Survie courte

const TICK = 60;

// PROVISOIRE : trois moments (6:30, 13:30, 20:30), deux ordres proposés, trois ordres acceptés au plus.
export const ORDRES_V143 = Object.freeze({
  moments: Object.freeze([390, 810, 1230]),
  choix: 2,
  // Régimes (décision du propriétaire) : libre, sanction au refus, imposé.
  alerteSanction: 2,     // alerte courante >= 2 : refuser coûte
  refusSanction: 1,      // dès un premier refus : refuser coûte
  alerteImpose: 4,       // alerte courante >= 4 : ordre imposé
  rangImpose: 2,         // troisième ordre (rang 2, 20:30) : toujours imposé
  sanctionCredits: .9    // chaque refus sanctionné : crédits de fin de partie x0,90
});
export const REGIMES_V143 = Object.freeze(["libre", "sanction", "impose"]);

// Effets : facteurs multiplicatifs (credits, apparitions, degats, recharge, soins, renfort) et valeurs
// additives (preavis en secondes, soinImmediat en PV). Chaque ordre porte un avantage ET un coût.
export const ORDRES_REGISTRE = Object.freeze([
  {id: "ordre_prime_risque", label: "Prime de risque", avantage: "Crédits de fin de partie +20 %", cout: "Apparitions +15 %",
    texte: "Le site reste classé prioritaire. La prime est versée aux effectifs présents à l'extraction.",
    effets: {credits: 1.2, apparitions: 1.15}},
  {id: "ordre_dotation_renforcee", label: "Dotation renforcée", avantage: "Dégâts +15 %", cout: "Rechargement 25 % plus long",
    texte: "Munitions à charge majorée débloquées. Les incidents d'alimentation sont à la charge de l'opérateur.",
    effets: {degats: 1.15, recharge: 1.25}},
  {id: "ordre_rendement_prioritaire", label: "Rendement prioritaire", avantage: "Dégâts +12 %", cout: "Soins reçus −30 %",
    texte: "Les consommables médicaux sont réaffectés au maintien de la cadence opérationnelle.",
    effets: {degats: 1.12, soins: .7}},
  {id: "ordre_ravitaillement_conditionnel", label: "Ravitaillement conditionnel", avantage: "Soin immédiat de 40 PV", cout: "Apparitions +10 %",
    texte: "Largage médical autorisé. Le bruit du largage est considéré comme un risque accepté.",
    effets: {soinImmediat: 40, apparitions: 1.1}},
  {id: "ordre_ecoute_prolongee", label: "Écoute prolongée", avantage: "Préavis des événements +15 s", cout: "Dégâts −8 %",
    texte: "Une part de l'alimentation des armes est dérivée vers les capteurs du secteur.",
    effets: {preavis: 15, degats: .92}},
  {id: "ordre_secteur_concede", label: "Secteur concédé", avantage: "Crédits de fin de partie +15 %", cout: "Événements de vague renforcés de 40 %",
    texte: "Les conduits du secteur ne seront pas scellés. La perte du secteur est provisionnée.",
    effets: {credits: 1.15, renfort: 1.4}}
].map(o => Object.freeze({...o, effets: Object.freeze(o.effets)})));
export const ORDRE_IDS = Object.freeze(ORDRES_REGISTRE.map(o => o.id));
export const ordreDef = id => ORDRES_REGISTRE.find(o => o.id === id) ?? null;
const ADDITIFS = new Set(["preavis", "soinImmediat"]);

// Générateur dérivé : n'utilise ni ne modifie s.rng.
export function graineDerivee(seed, etiquette) {
  let h = 2166136261;
  for (const c of "survie-v143:" + etiquette + ":" + (seed >>> 0)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h || 1;
}
export function tirageDerive(seed, etiquette) {
  let x = graineDerivee(seed, etiquette);
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

const etat = s => s.v143?.ordres ?? null;
export const ordresAcceptes = s => etat(s)?.acceptes ?? [];
export const ordreEnAttente = s => !!etat(s)?.offre;

// Facteur multiplicatif cumulé des ordres acceptés ; 1 sans ordre ou hors Survie v1.43.
export function ordreFacteur(s, cle) {
  let f = 1;
  for (const id of ordresAcceptes(s)) f *= ordreDef(id)?.effets[cle] ?? 1;
  return f;
}
export function ordreSomme(s, cle) {
  let n = 0;
  for (const id of ordresAcceptes(s)) n += ordreDef(id)?.effets[cle] ?? 0;
  return n;
}
// Crédits de fin de partie : ordres acceptés et refus sanctionnés. Sans état v1.43 : montant inchangé.
export function ordresCredits(s, montant) {
  const o = etat(s);
  if (!o) return montant;
  return Math.floor(montant * ordreFacteur(s, "credits") * ORDRES_V143.sanctionCredits ** o.sanctions);
}

// Régime du prochain ordre : règle simple et déterministe (PROVISOIRE).
//  imposé   : alerte courante >= 4, ou troisième ordre de la partie ;
//  sanction : sinon, alerte courante >= 2 ou au moins un refus antérieur ;
//  libre    : sinon.
export function regimeOrdre(rang, alerte, refus) {
  if (alerte >= ORDRES_V143.alerteImpose || rang >= ORDRES_V143.rangImpose) return "impose";
  if (alerte >= ORDRES_V143.alerteSanction || refus >= ORDRES_V143.refusSanction) return "sanction";
  return "libre";
}
// Ordres proposés au rang donné : mélange dérivé de la graine, sans les ordres déjà en vigueur.
export function ordresOffre(seed, rang, acceptes = [], regime = "libre") {
  const rnd = tirageDerive(seed, "ordres:" + rang), ids = [...ORDRE_IDS];
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.filter(id => !acceptes.includes(id)).slice(0, regime === "impose" ? 1 : ORDRES_V143.choix);
}
const offreAttendue = (s, o) => {
  const rang = o.prochain - 1, regime = regimeOrdre(rang, currentAlert(s), o.refus);
  return {regime, ids: ordresOffre(s.seed, rang, o.acceptes, regime)};
};

export const ordresCreer = () => ({prochain: 0, offre: null, acceptes: [], refus: 0, sanctions: 0});

function journal(s, text) { s.events.push({tick: s.tick, text}); if (s.events.length > 8) s.events.shift(); }

// Appelé à chaque tick : ouvre une offre au moment prévu. Tant qu'elle est ouverte, le moteur attend.
export function ordresStep(s) {
  const o = etat(s);
  if (!o || o.offre || o.prochain >= ORDRES_V143.moments.length || s.tick < courteTick(s, ORDRES_V143.moments[o.prochain])) return false;
  o.prochain++;
  o.offre = offreAttendue(s, o);
  journal(s, o.offre.regime === "impose" ? "Relais : ordre de la Compagnie. Exécution sans délai."
    : o.offre.regime === "sanction" ? "Relais : ordre de la Compagnie. Tout refus sera consigné."
    : "Relais : ordre de la Compagnie en attente de réponse.");
  return true;
}

// id d'un ordre proposé pour l'accepter ; null pour refuser (impossible sous le régime imposé).
export function ordreChoisir(s, id) {
  const o = etat(s);
  if (!o?.offre) return false;
  const {regime, ids} = o.offre;
  if (id === null || id === undefined) {
    if (regime === "impose") return false;
    o.refus++;
    if (regime === "sanction") o.sanctions++;
    o.offre = null;
    journal(s, regime === "sanction" ? "Refus consigné. Retenue sur la solde : −" + Math.round((1 - ORDRES_V143.sanctionCredits) * 100) + " % de crédits."
      : "Refus transmis au relais.");
    return true;
  }
  if (!ids.includes(id)) return false;
  const def = ordreDef(id);
  // Soin immédiat : soumis aux réductions de soins des ordres déjà en vigueur.
  if (def.effets.soinImmediat && s.p.hp > 0) s.p.hp = Math.min(s.p.maxHp, s.p.hp + def.effets.soinImmediat * ordreFacteur(s, "soins"));
  o.acceptes.push(id);
  o.offre = null;
  journal(s, "Ordre en vigueur : " + def.label + ". " + def.avantage + " ; " + def.cout + ".");
  return true;
}

const entier = n => Number.isSafeInteger(n) && n >= 0;
export function ordresValide(s) {
  const o = etat(s);
  if (!o || typeof o !== "object" || Array.isArray(o) || Object.keys(o).sort().join() !== "acceptes,offre,prochain,refus,sanctions") return false;
  const m = ORDRES_V143.moments;
  if (!entier(o.prochain) || !entier(o.refus) || !entier(o.sanctions) || !entier(s.tick) || o.sanctions > o.refus) return false;
  if (!Array.isArray(o.acceptes) || new Set(o.acceptes).size !== o.acceptes.length || !o.acceptes.every(id => ORDRE_IDS.includes(id))) return false;
  const dus = m.filter(t => courteTick(s, t) <= s.tick).length;
  if (o.prochain !== dus || o.acceptes.length + o.refus !== o.prochain - (o.offre ? 1 : 0)) return false;
  if (o.offre === null) return true;
  if (typeof o.offre !== "object" || Array.isArray(o.offre) || Object.keys(o.offre).sort().join() !== "ids,regime" || !Array.isArray(o.offre.ids)) return false;
  // L'offre ouverte fige le moteur : elle se recalcule donc à l'identique.
  return s.tick === courteTick(s, m[o.prochain - 1]) && JSON.stringify(o.offre) === JSON.stringify(offreAttendue(s, o));
}
export {ADDITIFS as ORDRE_EFFETS_ADDITIFS};
