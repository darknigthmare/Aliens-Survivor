// v1.43 — Purge létale à 30:00 selon la difficulté (bible 179 §3, §4 point 2, §6 décision « Purge à 30:00 »).
// Vétéran et Cauchemar : compte à rebours annoncé, puis onde létale (mort certaine si non extrait, score
// conservé, bilan « purge »). Recrue et Colonial Marine : comportement antérieur inchangé (message et
// apparitions accélérées seulement).
// TOUTES LES VALEURS SONT PROVISOIRES (jamais mesurées avec des joueurs). Visuel BLOCKOUT : formes
// géométriques originales. Textes originaux. Registre : data/gameplay-survie.v143.json.
import {SURVIVAL_MISSION, SURVIVAL, DERELICT_SURVIVAL_MISSION} from "./survival.mjs";
import {isFilmSurvival} from "./franchise-roster.mjs";

const TICK = 60; // identique à core.mjs (non importé : ce module ne dépend pas du moteur)

// PROVISOIRE. Le compte à rebours dépasse les 30 s de tenue du pad : une extraction engagée à
// l'annonce aboutit encore.
export const PURGE = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  difficulties: Object.freeze(["veteran", "nightmare"]),
  countdownSeconds: 45,
  reminders: Object.freeze([30, 10, 5]),
  waveTicks: 90 // durée du seul effet visuel de l'onde
});
// « sans » : partie reprise d'une sauvegarde antérieure à la v1.43 ; elle garde le comportement d'avant.
export const PURGE_ETATS = Object.freeze(["veille", "compte", "faite", "sans"]);
export const purgeAncienne = () => ({etat: "sans", at: 0});

// Survie de 30 minutes : le contrat de référence et les Survies de film. Ni convoi APC, ni Infini.
export const survie30 = missionId => missionId === SURVIVAL_MISSION || missionId === DERELICT_SURVIVAL_MISSION || isFilmSurvival(missionId);
export const purgeLetale = s => survie30(s.missionId) && PURGE.difficulties.includes(s.difficulty);
const debut = SURVIVAL.duration * TICK, fin = debut + PURGE.countdownSeconds * TICK;

export const purgeCreer = () => ({etat: "veille", at: 0});

// Secondes restantes avant l'onde, ou null hors compte à rebours.
export const purgeRestant = s => s.purge?.etat === "compte" ? Math.max(0, Math.ceil((s.purge.at - s.tick) / TICK)) : null;

// Un pas. `api` = {event} de core.mjs. Renvoie true au tick où l'onde tue : le moteur termine alors
// son pas par le chemin de mort habituel. Aucun nombre aléatoire n'est tiré.
export function purgeStep(s, api) {
  const k = s.purge;
  if (!k || !purgeLetale(s) || s.state !== "run") return false;
  if (k.etat === "veille") {
    if (s.tick < debut) return false; // « >= » : un pas interrompu (coffre, montée de niveau) ne fait pas manquer l'annonce
    k.etat = "compte"; k.at = fin;
    api.event(s, "Purge du secteur : onde dans " + PURGE.countdownSeconds + " s. Embarquez ou vous restez ici.");
    return false;
  }
  if (k.etat !== "compte") return false;
  if (s.tick < k.at) {
    const reste = (k.at - s.tick) / TICK;
    if (PURGE.reminders.includes(reste)) api.event(s, "Purge du secteur : onde dans " + reste + " s.");
    return false;
  }
  // Mort certaine : ni second souffle ni invulnérabilité ne s'appliquent. Le score n'est pas touché.
  k.etat = "faite"; k.at = s.tick;
  s.p.hp = 0; s.state = "dead";
  api.event(s, "Onde de purge : signal perdu.");
  return true;
}

// Bilan : cause et conseil quand l'onde a mis fin à la partie, sinon null.
export const purgeBilan = s => s.purge?.etat === "faite" && s.state === "dead"
  ? ["Purge du secteur", "L’onde a balayé le secteur " + PURGE.countdownSeconds + " s après 30:00. En Vétéran et en Cauchemar, embarquez avant la fin du compte à rebours. Votre score est conservé."]
  : null;

// Sauvegarde : forme stricte. Une ancienne sauvegarde reçoit l'état « sans » (aucune purge létale).
export function purgeValide(d) {
  if (!survie30(d.missionId)) return !Object.hasOwn(d, "purge");
  const k = d.purge;
  if (!k || typeof k !== "object" || Array.isArray(k) || Object.keys(k).sort().join() !== "at,etat") return false;
  if (!PURGE_ETATS.includes(k.etat) || !Number.isSafeInteger(k.at) || k.at < 0) return false;
  if (k.etat === "sans") return k.at === 0;
  if (k.etat === "veille") return k.at === 0 && (!purgeLetale(d) || d.tick <= debut);
  if (!purgeLetale(d)) return false;
  if (k.etat === "compte") return k.at === fin && d.tick >= debut && d.tick <= fin;
  return k.at >= fin && d.tick === k.at && d.state === "dead" && d.p?.hp === 0 && d.fatalHit === null;
}

// Vue (BLOCKOUT), en coordonnées d'écran : bandeau du compte à rebours, puis voile de l'onde.
export function dessinerPurge(ctx, s, W, H) {
  const k = s.purge;
  if (!k || k.etat === "veille") return;
  ctx.save();
  if (k.etat === "compte") {
    const reste = purgeRestant(s), vif = reste <= 10 && s.tick % 30 < 15;
    ctx.fillStyle = vif ? "#7a1c12d0" : "#2a1410c0";
    ctx.fillRect(W / 2 - 150, 54, 300, 34);
    ctx.strokeStyle = "#ff9a6a"; ctx.lineWidth = 2; ctx.strokeRect(W / 2 - 150, 54, 300, 34);
    ctx.fillStyle = "#ffd9c4"; ctx.font = "bold 16px monospace"; ctx.textAlign = "center";
    ctx.fillText("PURGE DU SECTEUR · " + reste + " s", W / 2, 77);
  } else {
    const age = s.tick - k.at, ratio = Math.min(1, Math.max(0, age) / PURGE.waveTicks);
    ctx.fillStyle = "rgba(255,214,170," + (.75 * (1 - ratio)).toFixed(3) + ")";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#ffe9cf"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 40 + ratio * Math.hypot(W, H) / 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
