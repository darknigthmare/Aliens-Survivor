// v1.43, second lot — Survie de quinze minutes (bible 179 §3 « Partie accélérée », §4 point 9).
// Variante de la Survie de Hadley et des Survies de film : la chronologie de 30 minutes est jouée à une
// horloge de direction doublée. Élites, chef, extraction et purge tombent donc à la même proportion de la
// partie (chef à 12:00, extraction à 12:30, purge à 15:00), et la montée de la horde est comprimée de même.
// L'état vit dans s.genre2.courte (null pour une Survie de 30 minutes). Rien ici ne tire dans s.rng.
// TOUTES LES VALEURS SONT PROVISOIRES (jamais mesurées avec des joueurs). Visuel BLOCKOUT. Textes originaux.
// Registre : data/gameplay-genre2.v143.json.
import {SURVIVAL, SURVIVAL_ELITE_TIMES} from "./survival.mjs";
import {PURGE, survie30} from "./survie-purge-v143.mjs";

const TICK = 60; // identique à core.mjs (vérifié par le test du module)
const FACTEUR = 2; // PROVISOIRE : durée divisée par deux

export const COURTE = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  minutes: SURVIVAL.duration / FACTEUR / 60,
  facteur: FACTEUR,
  duration: SURVIVAL.duration / FACTEUR,
  bossAt: SURVIVAL.bossAt / FACTEUR,
  extractAt: SURVIVAL.extractAt / FACTEUR,
  eliteTimes: Object.freeze(SURVIVAL_ELITE_TIMES.map(t => t / FACTEUR)),
  purgeCountdown: PURGE.countdownSeconds // le compte à rebours n'est pas réduit : il doit couvrir la tenue du pad
});
export const DUREES = Object.freeze([30, COURTE.minutes]);
export const COURTE_PURGE_ETATS = Object.freeze(["veille", "compte", "faite"]);
const debut = COURTE.duration * TICK, fin = debut + COURTE.purgeCountdown * TICK;

export const courteCreer = () => ({purge: {etat: "veille", at: 0}});
export const courteActive = s => !!s?.genre2?.courte;

// Crochets du moteur. Sans variante courte, chacun rend exactement la valeur d'avant.
export const courteHorloge = (s, secondes) => courteActive(s) ? secondes * FACTEUR : secondes; // horloge du directeur
export const courteTick = (s, secondes) => courteActive(s) ? secondes * TICK / FACTEUR : secondes * TICK; // jalon réel
export const courteDuree = (s, secondes) => courteActive(s) ? secondes / FACTEUR : secondes;
// v1.44 (bible 180 §6 point 5) : jalon exprimé en ticks de la chronologie de 30 minutes -> tick réel.
export const courteLibelle = (s, label) => courteActive(s) ? label.replace("(30 min)", "(15 min)") : label; // titre de la partie en Survie courte
export const courteTickDe = (s, ticks) => courteActive(s) ? ticks / FACTEUR : ticks;
export function courteHeure(s, secondes) {
  if (!courteActive(s)) return String(secondes / 60).padStart(2, "0") + ":00";
  const t = Math.round(secondes / FACTEUR);
  return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
}

const letale = s => PURGE.difficulties.includes(s.difficulty);
export const courtePurgeRestant = s => s.genre2?.courte?.purge.etat === "compte" ? Math.max(0, Math.ceil((s.genre2.courte.purge.at - s.tick) / TICK)) : null;

// Purge de la variante courte : même règle que la purge de 30 minutes, recalée à 15:00. Vétéran et
// Cauchemar seulement. Renvoie true au tick où l'onde tue ; le moteur finit par son chemin de mort.
export function courteStep(s, api) {
  const k = s.genre2?.courte?.purge;
  if (!k || !letale(s) || s.state !== "run") return false;
  if (k.etat === "veille") {
    if (s.tick < debut) return false;
    k.etat = "compte"; k.at = fin;
    api.event(s, "Purge du secteur : onde dans " + COURTE.purgeCountdown + " s. Embarquez ou vous restez ici.");
    return false;
  }
  if (k.etat !== "compte") return false;
  if (s.tick < k.at) {
    const reste = (k.at - s.tick) / TICK;
    if (PURGE.reminders.includes(reste)) api.event(s, "Purge du secteur : onde dans " + reste + " s.");
    return false;
  }
  k.etat = "faite"; k.at = s.tick;
  s.p.hp = 0; s.state = "dead";
  api.event(s, "Onde de purge : signal perdu.");
  return true;
}

export function courteValide(d) {
  const c = d.genre2.courte;
  if (c === null) return true;
  if (!c || typeof c !== "object" || Array.isArray(c) || Object.keys(c).join() !== "purge" || !survie30(d.missionId)) return false;
  const k = c.purge;
  if (!k || typeof k !== "object" || Array.isArray(k) || Object.keys(k).sort().join() !== "at,etat") return false;
  if (!COURTE_PURGE_ETATS.includes(k.etat) || !Number.isSafeInteger(k.at) || k.at < 0) return false;
  if (k.etat === "veille") return k.at === 0 && (!letale(d) || d.tick <= debut);
  if (!letale(d)) return false;
  if (k.etat === "compte") return k.at === fin && d.tick >= debut && d.tick <= fin;
  return k.at >= fin && d.tick === k.at && d.state === "dead" && d.p?.hp === 0;
}

// Fin de partie (crochet de meta.mjs) : la variante courte crédite le profil mais ne touche ni au
// meilleur score du profil, ni aux déblocages, ni à la progression, qui restent ceux de la Survie de
// 30 minutes. Son meilleur résultat est tenu à part (courteEnregistrer). PROVISOIRE.
export function courteSolde(profile, s, signature, credits, score) {
  profile.credits += credits; profile.earned += credits; profile.runs++; profile.lastRun = signature;
  return {credits, score, unlocked: [], dossiers: [], daily: null, courte: true};
}

// Meilleurs résultats de la Survie de quinze minutes : clé de stockage propre, un résultat par contrat.
export const COURTE_CLE = "aliens-survivor-survie15-v143";
const entier = v => Number.isSafeInteger(v) && v >= 0;
const resultatValide = r => r && typeof r === "object" && !Array.isArray(r) && Object.keys(r).sort().join() === "difficulte,issue,score,temps" &&
  entier(r.score) && entier(r.temps) && ["won", "dead"].includes(r.issue) && typeof r.difficulte === "string" && r.difficulte.length <= 32;
export function courteMeilleurs(storage) {
  try {
    const d = JSON.parse(storage?.getItem(COURTE_CLE) ?? "null");
    if (!d || d.version !== 1 || !d.meilleurs || typeof d.meilleurs !== "object" || Array.isArray(d.meilleurs)) return {};
    return Object.fromEntries(Object.entries(d.meilleurs).filter(([id, r]) => survie30(id) && resultatValide(r)));
  } catch { return {}; }
}
// Enregistre le résultat s'il bat le précédent du même contrat. Renvoie le meilleur résultat du contrat.
export function courteEnregistrer(storage, s, score) {
  if (!courteActive(s) || (s.state !== "won" && s.state !== "dead") || !entier(score)) return null;
  const tous = courteMeilleurs(storage), ancien = tous[s.missionId];
  const resultat = {score, temps: Math.floor(s.tick / TICK), issue: s.state, difficulte: String(s.difficulty ?? "")};
  if (ancien && ancien.score >= score) return ancien;
  tous[s.missionId] = resultat;
  try { storage?.setItem(COURTE_CLE, JSON.stringify({version: 1, meilleurs: tous})); } catch { /* stockage indisponible : le bilan reste affiché */ }
  return resultat;
}

// Vue (BLOCKOUT), en coordonnées d'écran : bandeau du compte à rebours de la purge courte.
export function dessinerCourte(ctx, s, W) {
  const reste = courtePurgeRestant(s);
  if (reste === null) return;
  ctx.save();
  ctx.fillStyle = reste <= 10 && s.tick % 30 < 15 ? "#7a1c12d0" : "#2a1410c0";
  ctx.fillRect(W / 2 - 150, 54, 300, 34);
  ctx.strokeStyle = "#ff9a6a"; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 150, 54, 300, 34);
  ctx.fillStyle = "#ffd9c4"; ctx.font = "bold 16px monospace"; ctx.textAlign = "center";
  ctx.fillText("PURGE DU SECTEUR · " + reste + " s", W / 2, 77);
  ctx.restore();
}
