// v1.43, second lot de mécaniques de genre (bible 179 §3) : Survie de quinze minutes, objets posés dans
// des lieux nommés, largage de réquisition payant. Ce module réunit les trois pour le moteur, la
// sauvegarde et la vue : un seul état, s.genre2 = {courte, lieux, largage}, ou null.
// Activation : s.genre2 n'existe que si la partie est créée avec l'option `genre2` (la vue l'active par
// activerGenre2). Sans elle, s.genre2 vaut null et aucun crochet n'agit : les parties de référence ne
// changent pas. Le placement des lieux vient d'un générateur dérivé de la graine ; s.rng n'est pas touché
// à la création.
// TOUTES LES VALEURS SONT PROVISOIRES. Visuel BLOCKOUT. Textes originaux.
// Registre : data/gameplay-genre2.v143.json.
import {survie30} from "./survie-purge-v143.mjs";
import {COURTE, DUREES, courteCreer, courteActive, courteStep, courteValide, courteMeilleurs, courteEnregistrer, dessinerCourte} from "./survie-courte-v143.mjs";
import {lieuxCreer, lieuxStep, lieuxValide, lieuxLigne, dessinerLieux} from "./survie-lieux-v143.mjs";
import {LARGAGE, largageCreer, largageStep, largageChoix, largageValide, largageLigne, largageRefus, largageAppeler, presDuRelais, creditsPartie, dessinerLargage} from "./survie-largage-v143.mjs";

const TICK = 60;
export const GENRE2_DUREE_CLE = "aliens-survivor-duree-survie-v143";
export const genre2Admis = (missionId, rules) => survie30(missionId) && !rules?.daily;
export const dureeValide = v => DUREES.includes(Number(v)) ? Number(v) : 30;

let parDefaut = null, stockage = null;
// La vue appelle activerGenre2({duree}). Les tests et les preuves anciennes restent sans (null).
export const activerGenre2 = reglage => { parDefaut = reglage ? {duree: dureeValide(reglage.duree)} : null; };
export const genre2ParDefaut = () => parDefaut && {...parDefaut};

// Crochet de création du moteur, après la navigation et les casiers. options.genre2 : false, true ou {duree}.
export function genre2Creer(s, options = {}, fits) {
  const reglage = options.genre2 ?? parDefaut;
  if (!reglage || !genre2Admis(s.missionId, s.rules)) return null;
  return {courte: dureeValide(reglage.duree) === COURTE.minutes ? courteCreer() : null, lieux: lieuxCreer(s, fits), largage: largageCreer()};
}

// Crochet du pas du moteur. api = {event, clearLine, passif, passifs}. La purge courte peut tuer : le
// moteur finit alors son pas par le chemin de mort.
export function genre2Step(s, api) {
  if (!s.genre2 || s.state !== "run") return;
  lieuxStep(s, api);
  largageStep(s, api);
  courteStep(s, api);
}
export const genre2Choix = (s, offres, event) => largageChoix(s, offres, event);

// Sauvegarde : null (partie sans le lot, ou sauvegarde antérieure) ou forme stricte.
export function genre2Valide(d) {
  const g = d.genre2;
  if (g === null) return true;
  if (!g || typeof g !== "object" || Array.isArray(g) || Object.keys(g).sort().join() !== "courte,largage,lieux") return false;
  if (!genre2Admis(d.missionId, d.rules) || !Number.isSafeInteger(d.tick) || d.tick < 0) return false;
  return courteValide(d) && lieuxValide(d) && largageValide(d);
}

// Lignes de bilan pour la vue.
export function genre2Lignes(s, storage = stockage) {
  if (!s.genre2) return [];
  const lignes = [["Format", courteActive(s) ? "Survie de " + COURTE.minutes + " minutes (bilan et meilleurs résultats à part)" : "Survie de 30 minutes"]];
  if (courteActive(s)) {
    const m = courteMeilleurs(storage)[s.missionId];
    lignes.push(["Meilleur score en " + COURTE.minutes + " minutes", m ? m.score.toLocaleString("fr-FR") + (m.issue === "won" ? " (extrait)" : " (tombé)") : "aucun"]);
  }
  return [...lignes, ...lieuxLigne(s), ...largageLigne(s)];
}

// ---- Vue ---------------------------------------------------------------------------------------------
export function dessinerGenre2(ctx, s) { if (s.genre2) { dessinerLieux(ctx, s); dessinerLargage(ctx, s); } }
export function dessinerGenre2Ecran(ctx, s, W) { if (s.genre2) dessinerCourte(ctx, s, W); }

// Activation par la vue : réglage du menu de déploiement, ou paramètre d'adresse &duree=15.
export function activerGenre2Vue(doc = globalThis.document, loc = globalThis.location, storage = (() => { try { return globalThis.localStorage; } catch { return null; } })()) {
  stockage = storage ?? null;
  let duree = 30;
  try { duree = dureeValide(stockage?.getItem(GENRE2_DUREE_CLE)); } catch { /* stockage indisponible */ }
  const adresse = new URLSearchParams(loc?.search ?? "").get("duree");
  if (adresse !== null) duree = dureeValide(adresse);
  activerGenre2({duree});
  const select = doc?.getElementById?.("duree-survie");
  if (select) {
    select.value = String(duree);
    select.onchange = () => {
      activerGenre2({duree: select.value});
      try { stockage?.setItem(GENRE2_DUREE_CLE, String(parDefaut.duree)); } catch { /* réglage gardé pour la session seulement */ }
    };
  }
  return duree;
}

let panneau = null, bouton = null, courante = null, soldes = new WeakSet();
// Appelé à chaque image : bouton d'appel du largage près du relais, et meilleur résultat de la Survie courte.
export function panneauGenre2(s, score, doc = globalThis.document) {
  courante = s;
  if (courteActive(s) && (s.state === "won" || s.state === "dead") && !soldes.has(s)) { soldes.add(s); if (typeof score === "function") courteEnregistrer(stockage, s, score(s)); }
  if (!doc?.createElement) return;
  const k = s.genre2?.largage;
  const visible = !!k && s.state === "run" && ((k.etat === "pret" && presDuRelais(s)) || k.etat === "appel");
  if (!panneau) {
    if (!visible) return;
    panneau = doc.createElement("div");
    panneau.id = "largage-v143"; panneau.setAttribute("role", "status");
    panneau.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:20;padding:8px 10px;background:#10161ae0;border:1px solid #ffbf43;color:#fff0c8;font:12px monospace;max-width:320px";
    bouton = doc.createElement("button"); bouton.type = "button";
    bouton.onclick = () => { if (courante) largageAppeler(courante); };
    panneau.append(doc.createElement("p"), bouton);
    doc.body.append(panneau);
    doc.addEventListener("keydown", e => { if (e.key?.toLowerCase() === LARGAGE.key && !e.repeat && !e.ctrlKey && !e.metaKey && courante) largageAppeler(courante); });
  }
  panneau.hidden = !visible;
  if (!visible) return;
  const texte = k.etat === "appel" ? "Largage de réquisition en route : " + Math.max(0, Math.ceil((k.at - s.tick) / TICK)) + " s."
    : largageRefus(s) ?? "Largage de réquisition : une fois par partie, trois améliorations au choix. Crédits de la partie : " + creditsPartie(s) + ".";
  if (panneau.firstChild.textContent !== texte) panneau.firstChild.textContent = texte;
  bouton.hidden = k.etat !== "pret";
  bouton.disabled = !!largageRefus(s);
  bouton.textContent = "Appeler le largage (" + LARGAGE.key.toUpperCase() + ") · " + LARGAGE.cost + " crédits";
}
