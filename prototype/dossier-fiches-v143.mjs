// Fiches de Dossier du contenu v1.42 et v1.43 (castes, armes, archétypes, factions, cartes, PNJ des lots 1
// à 4). Registre : data/dossier-fiches.v143.json (comparé par dossier-fiches-v143.test.mjs et contrôlé par
// scripts/validate_dossier_fiches_v143.py).
//
// Module SÉPARÉ de dossier-sheets.mjs : le décompte des Dossiers atteignables y est verrouillé par les
// registres v1.26 à v1.31 et n'est pas touché. Ces fiches n'entrent ni dans DOSSIER_SHEETS ni dans
// reachableDossiers ; elles s'affichent par deux crochets de meta-panel.mjs :
//   - ficheV143ParDossier(id) : fiche d'un Dossier déjà découvert (ennemi, arme, lieu) ;
//   - repertoireV143(el)      : répertoire des fiches sans Dossier à découvrir (archétypes, escouades,
//                               cartes sans fin, PNJ).
// Chaque fiche : nom, source, classement (film, jeu sous licence, étendu, ORI), statut BLOCKOUT, mention
// « à vérifier sur l'œuvre », et deux ou trois phrases ORIGINALES qui décrivent le RÔLE DE JEU. Aucune
// citation, aucun résumé de scène : le texte ne raconte jamais l'œuvre.
import {CASTES, CASTE_ARCHETYPES} from "./castes-v142.mjs";
import {ARMES_V142_DEFS} from "./armes-v142.mjs";
import {ARCHETYPE_HEROES, FACTION_ROSTER, FACTION_SQUADS} from "./archetypes-v142.mjs";
import {CLOSED_MAPS, CLOSED_MISSIONS_ALL} from "./cartes-fermees-v142.mjs";
import {CARTES_SANS_FIN} from "./cartes-sans-fin-v142.mjs";
import {LOT2_CASTES, LOT2_ARMES_DEFS} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTES, LOT3_ARMES_DEFS, LOT3_PNJ, LOT3_PNJ_FAMILIES, LOT3_PNJ_BEHAVIORS} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTES, LOT4_ARMES_DEFS, LOT4_PNJ, LOT4_PNJ_FAMILIES, LOT4_PNJ_BEHAVIORS, LOT4_TOOL_LABEL} from "./contenu-lot4-v143.mjs";

export const FICHES_V143_VERSION = "1.43";
export const FICHES_V143_STATUT = "BLOCKOUT";
export const FICHES_V143_VERIFY = "à vérifier sur l'œuvre";
export const FICHES_V143_CLASSEMENTS = Object.freeze({canon_film: "film", licensed_game: "jeu sous licence", extended: "étendu", ori: "ORI"});
export const FICHES_V143_SOURCES = Object.freeze({
  F79: "Alien (1979)", F86: "Aliens (1986)", F92: "Alien 3 (1992)", F97: "Alien Resurrection (1997)", P12: "Prometheus (2012)",
  C17: "Alien: Covenant (2017)", F24: "Alien: Romulus (2024)", G13: "Aliens: Colonial Marines (2013)", G14: "Alien: Isolation (2014)",
  G21: "Aliens: Fireteam Elite (2021)", G23: "Aliens: Dark Descent (2023)", EXT: "Univers étendu (à vérifier)", ORI: "Création originale du projet"
});
export const FICHES_V143_FAMILLES = Object.freeze({caste: "Castes", arme: "Armes", archetype: "Archétypes", faction: "Factions", carte: "Cartes", pnj: "PNJ"});
const canonOf = code => /^[FPC]\d\d$/.test(code) ? "canon_film" : /^G\d\d$/.test(code) ? "licensed_game" : code === "EXT" ? "extended" : "ori";
const STATUT = ` Statut : ${FICHES_V143_STATUT}, ${FICHES_V143_VERIFY}.`;
const ROLES = Object.freeze({
  chaser: "poursuit le joueur sans détour", swarm: "arrive en nuée rapide et fragile", leaper: "bondit après un signal lisible",
  stalker: "se dissimule puis frappe en embuscade", charger: "charge en ligne droite après un signal", brute: "avance en masse et repousse au contact",
  ranged: "tire de loin après une visée lisible", exploder: "éclate au contact", spawner: "fait naître d'autres créatures", pod: "reste fixe et libère des spores",
  layer: "dépose des œufs autour d'elle", skirmisher: "frappe puis recule hors de portée"
});
const MOTIFS = Object.freeze({
  spread: "tire une gerbe courte", pierce: "tire un coup qui peut traverser", burst: "tire par rafales", rocket: "lance une charge explosive",
  cone: "couvre un cône court devant le porteur", melee: "frappe au contact", zone: "laisse une zone dangereuse au sol"
});

const fiche = (famille, key, title, source, canon, text, dossierId = null, lot = "v1.42") => Object.freeze({
  id: `fiche:${famille}:${key}`, famille, lot, dossierId, title, source, sourceLabel: FICHES_V143_SOURCES[source] ?? source, canon,
  classement: FICHES_V143_CLASSEMENTS[canon], statut: FICHES_V143_STATUT, verification: FICHES_V143_VERIFY, text: text + STATUT});

function build() {
  const out = [];
  const caste = (x, lot) => out.push(fiche("caste", x.id, x.name, x.source, x.canon,
    `En jeu, cette entrée ${ROLES[x.archetype] ?? "suit un comportement déjà codé"} : ${x.hp} points de vie, ${x.damage} de dégâts au contact. Elle sort sous le cadre « Simulation » des Archives ; son rôle hostile et ses chiffres sont une adaptation de jeu.`,
    "enemy:" + x.id, lot));
  for (const x of CASTES) caste(x, "v1.42 lot 1");
  for (const x of LOT2_CASTES) caste(x, "v1.42 lot 2");
  for (const x of LOT3_CASTES) caste(x, "v1.42 lot 3");
  for (const x of LOT4_CASTES) caste(x, "v1.43 lot 4");
  const armes = (defs, lot) => { for (const [id, d] of Object.entries(defs)) out.push(fiche("arme", id, d.label, d.source, canonOf(d.source),
    `En jeu, cette arme ${MOTIFS[d.pattern] ?? "reprend un motif déjà codé"}, avec ${d.damage} de dégâts de base et une portée de ${d.range} pixels.${d.tool ? ` C'est un outil de l'œuvre, employé ici comme arme sous la mention « ${LOT4_TOOL_LABEL} ».` : ""} Cadence, dégâts et évolution « ${d.evolution} » sont une adaptation de jeu.`,
    "weapon:" + id, lot)); };
  armes(ARMES_V142_DEFS, "v1.42 lot 1"); armes(LOT2_ARMES_DEFS, "v1.42 lot 2"); armes(LOT3_ARMES_DEFS, "v1.42 lot 3"); armes(LOT4_ARMES_DEFS, "v1.43 lot 4");
  for (const [id, text] of Object.entries(CASTE_ARCHETYPES)) out.push(fiche("archetype", "comportement_" + id, "Comportement : " + text.split(" : ")[0], "ORI", "ori",
    `Comportement d'ennemi créé pour le projet : ${ROLES[id] ?? id}. Il sert plusieurs castes du registre et ne décrit aucune créature en particulier.`, null, "v1.42 lot 1"));
  for (const [id, h] of Object.entries(ARCHETYPE_HEROES)) out.push(fiche("archetype", id, h.name, h.source, h.canon,
    `Rôle jouable générique, sans nom propre, rattaché à ${h.faction}. L'individu, son atout et sa capacité sont des créations du projet ; seul le métier s'inspire du cadre de ${FICHES_V143_SOURCES[h.source] ?? h.source}. Il se débloque ainsi : ${h.unlock?.label ?? "condition non inscrite"}.`,
    null, "v1.42 lot 1"));
  const byId = Object.fromEntries(FACTION_ROSTER.map(x => [x.id, x]));
  for (const [id, sq] of Object.entries(FACTION_SQUADS)) {
    const lead = sq.members.map(m => byId[m]).find(Boolean), source = lead?.source ?? "ORI";
    out.push(fiche("faction", "escouade_" + id, sq.label, source, lead?.canon ?? "ori",
      `Escouade humaine de ${sq.members.length} membres, rencontrée dans les Archives seulement. Sa composition et son hostilité sont un choix de jeu sous le cadre « Simulation » : aucune rencontre de ce genre n'est tirée d'une œuvre.`, null, "v1.42 lot 1"));
  }
  for (const x of FACTION_ROSTER) out.push(fiche("faction", x.id, x.name, x.source, x.canon,
    `Membre d'escouade humaine, dans le rôle de ${x.role} : ${ROLES[x.archetype] ?? "comportement déjà codé"}, ${x.hp} points de vie. Il n'apparaît que dans les Archives ; son hostilité envers le joueur est une adaptation de jeu.`,
    "enemy:" + x.id, "v1.42 lot 1"));
  for (const id of CLOSED_MISSIONS_ALL) { const m = CLOSED_MAPS[id]; out.push(fiche("carte", id, m.label, m.source, canonOf(m.source),
    `Carte fermée à objectifs, située à ${m.place}. Le lieu vient de l'œuvre indiquée ; le plan, les objectifs et le scénario sont originaux et ne reproduisent aucun décor. Elle se joue sous le cadre « Simulation ».`,
    "place:" + id, id === "mission_carte_navette" ? "v1.42 lot 2" : "v1.42 lot 1")); }
  for (const x of CARTES_SANS_FIN) out.push(fiche("carte", x.id, "Carte sans fin : " + x.lieu, x.source, canonOf(x.source),
    `Version sans fin d'une carte de Survie, située à ${x.lieu} : la pression monte par paliers jusqu'à la chute du joueur. Le lieu vient de l'œuvre indiquée ; la règle des paliers et le score sont des créations du projet.`,
    null, "v1.42 lot 1"));
  const pnj = (x, families, behaviors, lot) => out.push(fiche("pnj", x.id, x.name, x.source, x.canon,
    `Personnage non hostile de la famille « ${families[x.family]} », sans nom propre : l'individu est une création du projet. En jeu : ${behaviors[x.behavior].replace(/\s*\((non codé)\)$/, "").replace(/^./, c => c.toLowerCase())}. ${x.coded ? "Ce comportement est codé et testé." : "Ce comportement est seulement inscrit : il n'est pas dans le jeu sous cet identifiant."}`,
    null, lot));
  for (const x of LOT3_PNJ) pnj(x, LOT3_PNJ_FAMILIES, LOT3_PNJ_BEHAVIORS, "v1.42 lot 3");
  for (const x of LOT4_PNJ) pnj(x, LOT4_PNJ_FAMILIES, LOT4_PNJ_BEHAVIORS, "v1.43 lot 4");
  return Object.freeze(out);
}

let cache, parDossier;
export const FICHES_V143 = () => (cache ??= build());
export const ficheV143 = id => FICHES_V143().find(f => f.id === id) ?? null;
// Fiche d'un Dossier déjà découvert (identifiant du profil : enemy:…, weapon:…, place:…), ou null.
export const ficheV143ParDossier = dossierId => (parDossier ??= new Map(FICHES_V143().filter(f => f.dossierId).map(f => [f.dossierId, f]))).get(dossierId) ?? null;
// Fiches sans Dossier à découvrir : toujours lisibles dans le répertoire.
export const fichesV143Repertoire = () => FICHES_V143().filter(f => !f.dossierId);
export const ficheV143Ligne = f => `${f.title} — ${f.classement} (${f.sourceLabel}). ${f.text}`;

// Crochet d'affichage : bloc repliable du répertoire. `el(tag, texte, attributs)` est l'assistant de meta-panel.mjs.
export function repertoireV143(el) {
  const list = fichesV143Repertoire(), details = el("details", undefined, {class: "meta-sheets"});
  details.append(el("summary", `Répertoire v1.42 et v1.43 (${list.length}) · archétypes, escouades, cartes sans fin, PNJ · tout en ${FICHES_V143_STATUT}`));
  const ul = el("ul", undefined, {class: "meta-unlocks"});
  for (const f of list) ul.append(el("li", ficheV143Ligne(f), {"data-canon": f.canon}));
  details.append(ul);
  return details;
}

// ---- Registre : forme exacte de data/dossier-fiches.v143.json -----------------------------------------
export function fichesV143Registry() {
  const fiches = FICHES_V143();
  return {
    version: FICHES_V143_VERSION, ticket: "BL-COH-34",
    notes: "Fiches de Dossier du contenu v1.42 et v1.43. Textes originaux décrivant le rôle de jeu ; aucune citation, aucun résumé de scène. Noms et sources rappelés de mémoire : à vérifier sur l'œuvre. Ces fiches n'entrent pas dans le décompte verrouillé de dossier-sheets.mjs.",
    lockedCountUntouched: true, productionReady: false, statut: FICHES_V143_STATUT, verification: FICHES_V143_VERIFY,
    classements: FICHES_V143_CLASSEMENTS, sources: FICHES_V143_SOURCES, familles: FICHES_V143_FAMILLES,
    counts: Object.fromEntries(Object.keys(FICHES_V143_FAMILLES).map(k => [k, fiches.filter(f => f.famille === k).length])),
    total: fiches.length,
    fiches: fiches.map(f => ({...f}))
  };
}
