// v1.43 — Lisibilité (bible 178 §8, défauts 2, 3, 4 et 6). Textes et tracés d'aide, sans règle de jeu :
// avis d'un contrat verrouillé demandé par l'adresse, bandeau de lieu et flèche d'objectif des cartes
// fermées, titre des cartes sans fin, indication des opérateurs liés à une arme.
// Aucun état, aucun tirage, rien dans la sauvegarde. Visuel BLOCKOUT : formes géométriques originales.
// Textes originaux. Rien n'a été vu en navigateur.
import {closedMap, closedReady} from "./cartes-fermees-v142.mjs";
import {titreSansFin} from "./cartes-sans-fin-v142.mjs";
import {FRAMES} from "./mission-frame.mjs";
import {ecranDe, ramenerHorsHud} from "./quartiers-art-v144.mjs"; // v1.44 : la flèche reste hors des zones du HUD

export const LISIBILITE_V143 = Object.freeze({
  visual: "BLOCKOUT",
  arrowRadius: 58,     // distance de la flèche au joueur, en pixels
  arrowHide: 96,       // la flèche s'efface quand la cible est à portée de vue immédiate
  arrowSize: 11,
  metre: 32            // une case vaut un mètre affiché
});

// Défaut 2 : l'adresse demande un contrat que le profil n'a pas débloqué. Le verrou reste ; le message
// nomme le contrat demandé, la condition, et le contrat proposé à la place.
export function avisContratVerrouille(demande, condition, repli) {
  return "Contrat demandé : « " + demande + " ». Il est verrouillé sur ce profil. " +
    (condition ? "Condition : " + condition + " " : "") + "En attendant, le contrat « " + repli + " » est proposé.";
}

// Défaut 4 : bandeau du haut d'une carte fermée. Nomme le lieu et le cadre « Simulation ».
export function canalCarteFermee(missionId) {
  const def = closedMap(missionId);
  return def ? FRAMES.simulation.label + " · " + def.place.split("·").map(t => t.trim()).join(" / ") : null;
}

// Cible de la flèche : balise de l'objectif en cours, puis point d'extraction une fois le chef neutralisé.
// Pendant le combat contre le chef, aucune flèche (la cible est mobile et déjà signalée).
export function cibleCarteFermee(run) {
  const def = run?.closed ? closedMap(run.missionId) : null;
  if (!def) return null;
  if (closedReady(run)) return run.bossDefeated ? {x: run.exit.x, y: run.exit.y, label: "EXTRACTION · " + def.exitLabel} : null;
  const o = def.objectives[run.closed.step];
  return {x: o.point.x, y: o.point.y, label: "BALISE " + (run.closed.step + 1)};
}
export function flecheObjectif(run, regle = LISIBILITE_V143) {
  const cible = cibleCarteFermee(run);
  if (!cible || run.state !== "run") return null;
  const dx = cible.x - run.p.x, dy = cible.y - run.p.y, distance = Math.hypot(dx, dy);
  if (distance <= regle.arrowHide) return null;
  const angle = Math.atan2(dy, dx);
  return {angle, distance, metres: Math.round(distance / regle.metre), label: cible.label,
    x: run.p.x + Math.cos(angle) * regle.arrowRadius, y: run.p.y + Math.sin(angle) * regle.arrowRadius};
}
// Tracé en coordonnées du monde : triangle plein, liseré sombre, distance en mètres.
export function dessinerFlecheObjectif(ctx, run) {
  const f = flecheObjectif(run);
  if (!f) return false;
  const t = LISIBILITE_V143.arrowSize, o = ramenerHorsHud(ecranDe(ctx, run), f.x, f.y, t + 20); // marge : la flèche et sa distance
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.save();
  ctx.rotate(f.angle);
  ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(-t * .7, -t * .75); ctx.lineTo(-t * .3, 0); ctx.lineTo(-t * .7, t * .75); ctx.closePath();
  ctx.fillStyle = "#ffcf7a"; ctx.fill();
  ctx.strokeStyle = "#10161a"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
  ctx.lineWidth = 3; ctx.strokeStyle = "#10161a"; ctx.strokeText(f.label + " · " + f.metres + " m", 0, t + 14);
  ctx.fillStyle = "#ffe9bf"; ctx.fillText(f.label + " · " + f.metres + " m", 0, t + 14);
  ctx.restore();
  return true;
}

// Défaut 6 : titre du HUD. Une carte sans fin dit « Sans fin : <lieu> », non « Survie : … ».
export const titreContrat = (label, variante = null) => variante ? titreSansFin(variante) : label;

// Défaut 3 : la liste d'opérateurs dépend de l'arme (crewAllowed, règle inchangée). Cette ligne nomme
// les opérateurs que l'arme choisie écarte, avec l'arme qui les fait apparaître.
// `liens` : [[crewId, weaponId]] ; `nomOperateur`, `nomArme` : libellés ; `admis` : filtre de continuité.
export function indiceOperateurs(weaponId, liens, nomOperateur, nomArme, admis = () => true) {
  const autres = liens.filter(([crew, arme]) => arme !== weaponId && admis(crew, arme))
    .map(([crew, arme]) => nomOperateur(crew) + " (" + nomArme(arme) + ")");
  return autres.length ? "D’autres opérateurs sont liés à une arme : " + autres.join(", ") + "." : "";
}
// Pose la ligne sous la paire arme / opérateur du menu de déploiement (créée au premier appel).
export function afficherIndiceOperateurs(select, texte) {
  const doc = select.ownerDocument;
  let ligne = doc.getElementById("crew-hint");
  if (!ligne) {
    ligne = doc.createElement("p"); ligne.id = "crew-hint"; ligne.setAttribute("role", "note");
    (select.closest(".equipment-pair") ?? select).after(ligne);
  }
  ligne.hidden = !texte;
  if (ligne.textContent !== texte) ligne.textContent = texte;
  return ligne;
}
