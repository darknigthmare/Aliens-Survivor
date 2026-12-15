// v1.43, second lot — Largage de réquisition payant (bible 179 §3 « Marchand en partie », adapté autrement).
// Une fois par partie, au relais, le joueur peut appeler un largage. Il coûte des crédits de la partie
// (plaques d'identité et crédits de coffre), est annoncé, arrive après un délai à l'endroit de l'appel,
// puis ouvre un choix de trois améliorations (celui d'une montée de niveau).
// Ce module ne tire jamais dans s.rng ; le choix final passe par le tirage d'offres du moteur, dans une
// partie où le lot est actif seulement.
// TOUTES LES VALEURS SONT PROVISOIRES (jamais mesurées avec des joueurs). Visuel BLOCKOUT. Textes originaux.
// Registre : data/gameplay-genre2.v143.json.
import {butinCredits} from "./survie-butin-v143.mjs";

import {grilleDe} from "./grille-v144.mjs"; // v1.44 : la grille fait 128 × 88 cases avec le plan en quartiers
const TICK = 60, TILE = 32, COLS = 64, ROWS = 44; // identiques à core.mjs (vérifié par le test du module)

export const LARGAGE = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  cost: 40,              // crédits de la partie
  delaySeconds: 20,      // délai entre l'appel et l'arrivée
  reminders: Object.freeze([10, 5]),
  callRange: 48,         // distance au relais pour appeler (celle de l'activation du relais)
  reach: 26,             // portée de prise de la caisse
  choices: 3,
  key: "l"
});
export const LARGAGE_ETATS = Object.freeze(["pret", "appel", "sol", "choix", "fait"]);

export const largageCreer = () => ({etat: "pret", at: 0, x: 0, y: 0, paye: 0});
export const largagePaye = s => s.genre2?.largage?.paye ?? 0;
// Crédits de la partie encore disponibles : plaques d'identité et crédits de coffre, moins le largage payé.
export const creditsPartie = s => butinCredits(s) + (s.chestRewards?.credits ?? 0) - largagePaye(s);
const ecart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const presDuRelais = s => !!s.terminal && ecart(s.p, s.terminal) <= LARGAGE.callRange;

// Raison qui empêche l'appel, ou null s'il est possible.
export function largageRefus(s) {
  const k = s.genre2?.largage;
  if (!k) return "Aucun largage sur ce contrat.";
  if (k.etat !== "pret") return "Le largage de cette partie a déjà été appelé.";
  if (s.state !== "run") return "Appel impossible pour l’instant.";
  if (!presDuRelais(s)) return "Rejoignez le relais pour appeler le largage.";
  if (creditsPartie(s) < LARGAGE.cost) return "Crédits de la partie insuffisants : " + creditsPartie(s) + "/" + LARGAGE.cost + ".";
  return null;
}

// Action du joueur (vue : touche ou bouton). Renvoie true si l'appel est passé.
export function largageAppeler(s) {
  if (largageRefus(s)) return false;
  const k = s.genre2.largage;
  Object.assign(k, {etat: "appel", at: s.tick + LARGAGE.delaySeconds * TICK, x: s.p.x, y: s.p.y, paye: LARGAGE.cost});
  s.events.push({tick: s.tick, text: "Largage de réquisition confirmé (−" + LARGAGE.cost + " crédits) : arrivée dans " + LARGAGE.delaySeconds + " s, au point d’appel."});
  if (s.events.length > 8) s.events.shift();
  return true;
}

// Un pas. api = {event, clearLine}.
export function largageStep(s, api) {
  const k = s.genre2?.largage;
  if (!k) return;
  if (k.etat === "appel") {
    if (s.tick < k.at) {
      const reste = (k.at - s.tick) / TICK;
      if (LARGAGE.reminders.includes(reste)) api.event(s, "Largage de réquisition : arrivée dans " + reste + " s.");
      return;
    }
    k.etat = "sol"; k.at = s.tick;
    api.event(s, "Largage de réquisition au sol : récupérez la caisse au point d’appel.");
  }
  if (k.etat === "sol" && ecart(k, s.p) <= LARGAGE.reach + s.p.r && api.clearLine(s.grid, s.p, k)) k.etat = "choix";
}

// Ouverture du choix, en fin de pas, juste avant la montée de niveau (qui attend alors le pas suivant).
// `offres` est le tirage d'offres du moteur. Renvoie true si le choix s'ouvre.
export function largageChoix(s, offres, event) {
  const k = s.genre2?.largage;
  if (!k || k.etat !== "choix" || s.state !== "run") return false;
  const liste = offres(s).slice(0, LARGAGE.choices);
  k.etat = "fait";
  if (!liste.length) return false;
  s.offers = liste; s.state = "upgrade"; ouverts.add(s); // v1.44 : la vue montre le panneau propre du largage
  event(s, "Caisse de réquisition ouverte : choisissez une amélioration.");
  return true;
}

// v1.44 : choix du largage ouvert (vue seulement, hors sauvegarde : une partie reprise montre le panneau ordinaire).
const ouverts = new WeakSet();
export const largageOuvert = s => s?.state === "upgrade" && ouverts.has(s);
export const largageFermer = s => { ouverts.delete(s); };

export function largageValide(d) {
  const k = d.genre2.largage, {COLS, ROWS} = grilleDe(d);
  if (!k || typeof k !== "object" || Array.isArray(k) || Object.keys(k).sort().join() !== "at,etat,paye,x,y") return false;
  if (!LARGAGE_ETATS.includes(k.etat) || ![k.at, k.paye].every(v => Number.isSafeInteger(v) && v >= 0) || !Number.isFinite(k.x) || !Number.isFinite(k.y)) return false;
  if (k.etat === "pret") return k.at === 0 && k.x === 0 && k.y === 0 && k.paye === 0;
  if (k.paye !== LARGAGE.cost || creditsPartie(d) < 0) return false;
  if (k.x < 0 || k.x >= COLS * TILE || k.y < 0 || k.y >= ROWS * TILE || k.at < 1) return false;
  return k.etat === "appel" ? k.at <= d.tick + LARGAGE.delaySeconds * TICK : k.at <= d.tick;
}

export const largageLigne = s => s.genre2?.largage
  ? [["Largage de réquisition", s.genre2.largage.etat === "pret" ? "non appelé" : s.genre2.largage.etat === "fait" ? "utilisé (−" + LARGAGE.cost + " crédits)" : "appelé, non récupéré (−" + LARGAGE.cost + " crédits)"]]
  : [];

// Vue (BLOCKOUT), en coordonnées du monde : zone d'arrivée et compte à rebours, puis caisse.
export function dessinerLargage(ctx, s) {
  const k = s.genre2?.largage;
  if (!k || k.etat === "fait" || k.etat === "choix") return;
  ctx.save();
  if (k.etat === "pret") {
    if (s.terminal && creditsPartie(s) >= LARGAGE.cost) {
      ctx.strokeStyle = "#ffbf43"; ctx.lineWidth = 1; ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.arc(s.terminal.x, s.terminal.y, LARGAGE.callRange, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (k.etat === "appel") {
    ctx.strokeStyle = s.tick % 30 < 15 ? "#ffbf43" : "#fff0c8"; ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(k.x, k.y, 30, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#fff0c8"; ctx.font = "bold 12px monospace"; ctx.textAlign = "center";
    ctx.fillText("LARGAGE · " + Math.max(0, Math.ceil((k.at - s.tick) / TICK)) + " s", k.x, k.y - 38);
  } else {
    ctx.fillStyle = "#1a2126"; ctx.fillRect(k.x - 15, k.y - 15, 30, 30);
    ctx.fillStyle = "#8a7a3c"; ctx.fillRect(k.x - 13, k.y - 13, 26, 26);
    ctx.fillStyle = "#ffbf43"; ctx.fillRect(k.x - 13, k.y - 2, 26, 4); ctx.fillRect(k.x - 2, k.y - 13, 4, 26);
  }
  ctx.restore();
}
