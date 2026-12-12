// Secteurs de Survie par film (prototype v1.26, BL-COH-35). Même contrat HYBRID que le secteur de
// Hadley's Hope (bible 18) : le bloc fixe (relais, extraction, sas, conduits, caches) ne bouge pas ;
// chaque film change le nom des salles fixes, ajoute des piliers (`fill`) et tire 3 à 5 modules
// dans son propre catalogue de 6, validés par BFS.
//
// CLASSEMENT : agencements ORIGINAUX (ORI) inspirés des lieux des films ; aucun plan de décor n'est
// reproduit. Rendu Canvas procédural marqué « prototype » (palette, motif de sol, accessoires).
// Rectangles en tuiles [x, y, largeur, hauteur] sur la grille 64 × 44 de core.mjs.

import {HADLEY_PLAN, LEGACY_HADLEY_PLAN, makePlan, widenPlan} from "./survival-sector.mjs";
import {FILM_LAYOUTS,filmLayoutGrid} from "./film-layouts.mjs";

const m = (label, carve, room, vent, flags = {}, props = []) => Object.freeze({label, carve, room, vent, nest: Boolean(flags.nest), loop: Boolean(flags.loop), props});

export const FILM_SECTORS = Object.freeze({
  mission_survival_f79: Object.freeze({
    film: "F79", place: "USCSS Nostromo",
    labels: ["SOUTE B", "PASSERELLE", "INFIRMERIE", "SALLE DES MACHINES", "SAS DU NARCISSUS", "PONT C"],
    palette: {floor: "#2b2a22", floor2: "#33312a", wall: "#0f0f0c", edge: "#6d6440", accent: "#d9a441", label: "#c9b98a", pattern: "grating"},
    fill: [[26, 14, 2, 2], [12, 26, 2, 2]],
    props: [["console", 30, 6], ["console", 34, 6], ["pipes", 3, 14], ["pipes", 54, 12], ["light", 58, 27]],
    modules: Object.freeze({
      f79_cuisine: m("CUISINE", [[10, 11, 3, 2], [6, 4, 12, 7]], [6, 4, 12, 7], [8, 5], {nest: true}, [["table", 11, 7]]),
      f79_mother: m("MÈRE (MU-TH-UR)", [[40, 6, 3, 2], [43, 4, 10, 5]], [43, 4, 10, 5], [51, 5], {}, [["console", 47, 5], ["console", 49, 5]]),
      f79_conduits: m("CONDUITS", [[5, 30, 2, 1], [5, 31, 2, 8], [5, 37, 15, 2], [18, 31, 2, 6], [18, 30, 2, 1]], null, [6, 33], {loop: true}, [["pipes", 10, 37]]),
      f79_moteurs: m("RÉACTEURS", [[41, 37, 2, 2], [43, 33, 16, 8], [55, 29, 2, 4]], [43, 33, 16, 8], [57, 39], {nest: true, loop: true}, [["reactor", 48, 36], ["steam", 53, 35]]),
      f79_hypersommeil: m("HYPERSOMMEIL", [[44, 14, 6, 5]], [44, 14, 6, 5], null, {loop: true}, [["pod", 46, 16]]),
      f79_sas: m("SAS", [[20, 25, 4, 3]], null, null, {loop: true})
    })
  }),
  mission_survival_f92: Object.freeze({
    film: "F92", place: "Fiorina 161",
    labels: ["RÉFECTOIRE", "INFIRMERIE", "COULOIR DES CELLULES", "ENTREPÔT", "BAIE DE CHARGEMENT", "ABATTOIR"],
    palette: {floor: "#3a2a1e", floor2: "#433022", wall: "#120c08", edge: "#8a5a32", accent: "#ff8a3a", label: "#e0b48a", pattern: "plates"},
    fill: [[26, 8, 2, 2], [57, 13, 2, 2]],
    props: [["furnace", 6, 22], ["barrel", 44, 25], ["light", 33, 37]],
    modules: Object.freeze({
      f92_fonderie: m("FONDERIE", [[55, 29, 2, 3], [43, 32, 18, 9], [41, 37, 2, 2]], [43, 32, 18, 9], [59, 39], {nest: true, loop: true}, [["furnace", 48, 35], ["lead", 54, 37]]),
      f92_refectoire: m("CANTINE", [[3, 11, 3, 2], [3, 3, 16, 8]], [3, 3, 16, 8], [17, 4], {}, [["table", 9, 6], ["table", 13, 6]]),
      f92_cellules: m("CELLULES", [[14, 30, 3, 1], [4, 31, 14, 9]], [4, 31, 14, 9], [5, 38], {nest: true}, [["cell", 6, 33], ["cell", 10, 33], ["cell", 14, 33]]),
      f92_chapelle: m("CHAPELLE", [[47, 9, 3, 1], [44, 3, 12, 6]], [44, 3, 12, 6], [54, 4], {}, [["light", 49, 5]]),
      f92_tunnels: m("TUNNELS", [[42, 14, 2, 5], [50, 14, 2, 5]], null, null, {loop: true}),
      f92_conduit_plomb: m("CONDUIT", [[20, 27, 4, 2]], null, null, {loop: true})
    })
  }),
  mission_survival_f97: Object.freeze({
    film: "F97", place: "USM Auriga",
    labels: ["HANGAR DE LA BETTY", "PONT DE COMMANDE", "INFIRMERIE", "LABORATOIRE", "QUAI D'ÉVACUATION", "SOUTE"],
    palette: {floor: "#1f2a33", floor2: "#25323d", wall: "#0a0f13", edge: "#5d7f96", accent: "#7fd3ff", label: "#a9c9dc", pattern: "tiles"},
    fill: [[33, 7, 2, 2], [8, 24, 2, 2]],
    props: [["console", 27, 6], ["tank", 44, 24], ["light", 58, 14]],
    modules: Object.freeze({
      f97_clonage: m("SALLE DES CLONES", [[16, 11, 3, 2], [4, 4, 15, 7]], [4, 4, 15, 7], [5, 5], {nest: true}, [["tank", 8, 6], ["tank", 11, 6], ["tank", 14, 6]]),
      f97_cuisine: m("CUISINE INONDÉE", [[22, 37, 2, 2], [6, 33, 16, 7], [10, 30, 3, 3]], [6, 33, 16, 7], [7, 38], {loop: true}, [["water", 12, 36]]),
      f97_gymnase: m("GYMNASE", [[40, 7, 3, 2], [43, 3, 14, 7]], [43, 3, 14, 7], [55, 4], {loop: true}, [["hoop", 50, 4]]),
      f97_confinement: m("CONFINEMENT", [[41, 36, 2, 2], [43, 34, 9, 6]], [43, 34, 9, 6], [50, 38], {nest: true}, [["cell", 45, 36], ["cell", 48, 36]]),
      f97_puits: m("PUITS", [[47, 14, 3, 5]], null, null, {loop: true}),
      f97_quai_betty: m("QUAI DE LA BETTY", [[57, 29, 2, 3], [53, 32, 8, 5]], [53, 32, 8, 5], [59, 35], {}, [["light", 56, 33]])
    })
  }),
  mission_survival_p12: Object.freeze({
    film: "P12", place: "LV-223, installation des Ingénieurs",
    labels: ["RAMPE D'ACCÈS", "CHAMBRE DU DÔME", "LABORATOIRE MOBILE", "GALERIE", "PRAIRIE (PROMETHEUS)", "CRYPTE"],
    palette: {floor: "#1c1f1e", floor2: "#232826", wall: "#060707", edge: "#4f5f59", accent: "#68d3c0", label: "#9fc2b8", pattern: "organic"},
    fill: [[37, 6, 2, 2], [14, 24, 2, 2]],
    props: [["urn", 31, 7], ["urn", 28, 13], ["light", 57, 25]],
    modules: Object.freeze({
      p12_ampoules: m("CHAMBRE DES AMPOULES", [[20, 6, 4, 2], [5, 3, 15, 8]], [5, 3, 15, 8], [6, 4], {nest: true}, [["urn", 9, 6], ["urn", 12, 8], ["urn", 15, 6]]),
      p12_tete: m("SALLE DE LA TÊTE", [[51, 9, 3, 1], [45, 3, 12, 6]], [45, 3, 12, 6], [55, 4], {}, [["head", 50, 5]]),
      p12_galeries: m("GALERIES", [[3, 30, 2, 1], [3, 31, 2, 9], [3, 38, 19, 2], [22, 38, 2, 2]], null, [4, 35], {loop: true}),
      p12_cartographie: m("ORRERY", [[55, 29, 2, 4], [46, 33, 14, 7]], [46, 33, 14, 7], [58, 38], {nest: true}, [["orrery", 52, 36]]),
      p12_couloir: m("COULOIR DES PILOTES", [[43, 14, 9, 2], [43, 16, 2, 3]], null, null, {loop: true}),
      p12_puits: m("PUITS", [[20, 24, 4, 2]], null, null, {loop: true})
    })
  }),
  mission_survival_c17: Object.freeze({
    film: "C17", place: "Planète 4 (monde des Ingénieurs)",
    labels: ["ATTERRISSEUR", "CITADELLE", "PLACE", "ATELIER", "NAVETTE", "COUR"],
    palette: {floor: "#2a2c27", floor2: "#30332c", wall: "#0d0e0b", edge: "#6f7562", accent: "#c8c79a", label: "#c6c8b0", pattern: "stone"},
    fill: [[26, 13, 2, 2], [48, 23, 1, 2]],
    props: [["statue", 31, 13], ["wheat", 6, 26], ["light", 57, 24]],
    modules: Object.freeze({
      c17_champ: m("CHAMP DE BLÉ", [[8, 30, 4, 1], [3, 31, 19, 10], [22, 38, 2, 2]], [3, 31, 19, 10], [20, 39], {nest: true, loop: true}, [["wheat", 7, 34], ["wheat", 13, 36], ["wheat", 17, 33]]),
      c17_necropole: m("NÉCROPOLE", [[12, 11, 3, 2], [3, 2, 18, 9]], [3, 2, 18, 9], [4, 3], {nest: true}, [["statue", 11, 5], ["urn", 16, 7]]),
      c17_atelier_david: m("ATELIER DE DAVID", [[40, 5, 3, 2], [43, 3, 10, 6]], [43, 3, 10, 6], [51, 4], {}, [["table", 47, 5]]),
      c17_vaisseau: m("VAISSEAU DES INGÉNIEURS", [[41, 38, 2, 2], [43, 34, 17, 7]], [43, 34, 17, 7], [58, 35], {}, [["head", 50, 37]]),
      c17_place: m("PLACE DES MORTS", [[45, 14, 5, 5]], [45, 14, 5, 5], null, {loop: true}, [["statue", 47, 16]]),
      c17_sentier: m("SENTIER", [[20, 23, 4, 2]], null, null, {loop: true})
    })
  }),
  mission_survival_f24: Object.freeze({
    film: "F24", place: "Station Renaissance (Romulus et Remus)",
    labels: ["QUAI DU CORBELAN", "CONTRÔLE", "MÉDICAL", "LABORATOIRE", "ASCENSEUR", "MAINTENANCE"],
    palette: {floor: "#22282a", floor2: "#283033", wall: "#0b0e0f", edge: "#6b8790", accent: "#e9c46a", label: "#b8ccd1", pattern: "grating"},
    fill: [[33, 14, 2, 2], [9, 25, 1, 1]],
    props: [["console", 29, 6], ["pod", 44, 24], ["light", 57, 13]],
    modules: Object.freeze({
      f24_cryo: m("DÉPÔT CRYOGÉNIQUE", [[44, 9, 3, 1], [42, 3, 16, 6]], [42, 3, 16, 6], [56, 4], {nest: true}, [["pod", 46, 5], ["pod", 50, 5], ["pod", 54, 5]]),
      f24_gravite: m("SALLE DE GRAVITÉ", [[55, 29, 2, 3], [44, 32, 16, 8], [41, 38, 3, 2]], [44, 32, 16, 8], [58, 38], {loop: true}, [["light", 51, 35]]),
      f24_corbelan: m("SOUTE DU CORBELAN", [[15, 30, 3, 1], [4, 31, 16, 7]], [4, 31, 16, 7], [5, 36], {}, [["barrel", 8, 33], ["barrel", 12, 35]]),
      f24_romulus: m("LABORATOIRE ROMULUS", [[20, 8, 4, 2], [4, 4, 16, 6]], [4, 4, 16, 6], [5, 5], {nest: true}, [["tank", 10, 6], ["tank", 14, 6]]),
      f24_couloir_acide: m("COULOIR", [[42, 14, 2, 5], [42, 16, 10, 2]], null, null, {loop: true}),
      f24_conduit_remus: m("CONDUIT REMUS", [[20, 28, 4, 2]], null, null, {loop: true})
    })
  })
});

export const FILM_SECTOR_MISSIONS = Object.freeze(Object.keys(FILM_SECTORS));
export const isFilmSector = missionId => Object.hasOwn(FILM_SECTORS, missionId);

const LEGACY_PLANS = Object.fromEntries(Object.entries(FILM_SECTORS).map(([id, def]) => [id, makePlan(id, def)]));
// Some original connectors exit against the fixed freight stacks or meet on a two-tile corner.
// Shift their opening onto a clear lane instead of carving through a visible physical crate.
const CONNECTORS_V2 = {
  f79_cuisine: [[8, 11, 3, 2], [6, 4, 12, 7]],
  f79_conduits: [[5, 30, 2, 1], [5, 31, 2, 8], [5, 37, 15, 2], [17, 31, 3, 6], [17, 30, 3, 1]],
  f92_refectoire: [[8, 11, 3, 2], [3, 3, 16, 8]],
  c17_necropole: [[8, 11, 3, 2], [3, 2, 18, 9]],
  f24_romulus: [[20, 7, 4, 3], [4, 4, 16, 6]]
};
const PLANS = Object.fromEntries(Object.entries(LEGACY_PLANS).map(([id, plan]) => [id, widenPlan(plan, CONNECTORS_V2)]));
const DISTINCT_PLANS = Object.fromEntries(Object.entries(FILM_LAYOUTS).map(([id,site]) => [id,Object.freeze({
  ...makePlan(id,{modules:site.modules,barricades:site.barricades,anchors:site.anchors,fill:[]}),
  revision:3,site,base:filmLayoutGrid(site)
})]));
// Plan de secteur d'une mission : celui du film pour les Survies de film, Hadley's Hope sinon.
export const sectorPlanFor = (missionId,revision) => (revision===1?LEGACY_PLANS[missionId]:
  revision===2?PLANS[missionId]:DISTINCT_PLANS[missionId]??PLANS[missionId])??(revision===1?LEGACY_HADLEY_PLAN:HADLEY_PLAN);
// Old saves have no revision marker and keep the exact original grid. New runs explicitly
// store revision 2, including a possible empty fallback, so restoration picks the same plan.
export function planOfSector(missionId, sector) {
  if(sector?.revision===3 && DISTINCT_PLANS[missionId])return DISTINCT_PLANS[missionId];
  const modern = sector?.revision === 2;
  const hadley = modern ? HADLEY_PLAN : LEGACY_HADLEY_PLAN;
  const plan = modern ? PLANS[missionId] : LEGACY_PLANS[missionId];
  if (!plan) return hadley;
  if (!sector?.modules?.length) return modern ? plan : hadley;
  return sector.modules.every(id => Object.hasOwn(plan.modules, id)) ? plan : hadley;
}
