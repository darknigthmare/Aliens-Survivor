// v1.44 — Grammaire de quartiers appliquée aux mondes de campagne et d'expédition (bible 181,
// décisions 57 à 60 ; §7 pour les contraintes). Moteur concerné : world-engine.mjs / world-view.mjs.
//
// Ce que ce module ajoute, sans modifier un seul plan existant :
//   (a) une grammaire déclarée par zone (bloc, exterieur, dedale, ruche, epave), un noyau par monde, un
//       ordre d'ouverture, et des repères nommés (ceux du plan, plus des ajouts v1.44 là où il en manquait) ;
//   (b) du terrain qui compte : portes à sceller posées dans des goulets des plans existants, zones
//       éteintes et tableaux électriques à relancer ;
//   (c) des accès qui s'ouvrent avec les objectifs : un portail reçoit un `requires` (mécanisme déjà
//       présent dans le moteur pour l'Auriga et la station Renaissance).
// Les positions sont des créations ORIGINALES du jeu, choisies d'après la fonction des lieux sur les
// plans du prototype : aucun plan publié n'est repris. Visuel BLOCKOUT : traits, cadres et libellés.
//
// Unités : le moteur des mondes travaille en MÈTRES et en SECONDES. Les règles chiffrées sont celles de
// data/level-terrain.v144.json (pixels et pas de 1/60 s), converties par deux constantes déjà présentes
// dans le dépôt : 0,048 m par pixel (WARRIOR_METRES_PER_PIXEL de world-engine.mjs) et 60 pas par seconde
// (TICK de core.mjs). Aucun autre chiffre de règle n'est introduit. Les valeurs sont recopiées ici pour
// ne pas charger le moteur des Survies dans la page des expéditions ; un test les compare à leur source.
// TOUTES LES VALEURS SONT PROVISOIRES : jamais mesurées avec des joueurs, jamais vues en navigateur.
//
// Activation : l'état `s.mondeQuartiers` n'existe que si la vue a appelé activerMondeQuartiersVue()
// avant la création de la partie (paramètre d'adresse &quartiers=0 pour s'en passer). Sans lui, aucun
// crochet n'agit : parties de référence et simulations ne changent pas. Une sauvegarde antérieure n'a
// pas le champ et reprend sans quartiers (ni porte, ni zone éteinte, ni accès verrouillé).
// Déterminisme : le module n'utilise ni le générateur de la partie ni l'horloge réelle. Le seul tirage (une
// flaque sur quatre morts) est un hachage de l'état : pas de la partie, éliminations, position de la mort.
//
// Décision 64 (terrain en campagne) : (d) une porte scellée retient aussi les corps qui ne passent pas par
// la collision du moteur (escouade, civils, nageur, parasites, meute) : ils sont remis à leur place du pas
// précédent, et un ennemi ne frappe plus à travers elle ; (e) flaques d'acide laissées par une part des
// créatures tuées, hors grammaire « extérieur » ; (f) conduites de vapeur des dédales industriels, qu'un
// tir perce. (g) Points d'appui : un socle de sentinelle posé sur un lieu nommé du plan ; le joueur l'active
// d'un geste (E) et il tire seul sur les créatures de sa zone pendant une durée. Mêmes chiffres que la
// sentinelle fixe des Survies en quartiers (terrain-v144.mjs, socle) et que le tir de sentinelle de
// core.mjs, convertis en mètres. Option propre (&appuis=0 pour s'en passer), allumée par la vue.
import {blocked, clearSight, getZone} from "./world-engine.mjs";
import {worldContacts, damageWorldContact} from "./world-contacts.mjs";
import {dessinerPorteV170, ouvertureV170} from "./props-v170.mjs";
import {voyantsPorte} from "./anim-props-v171.mjs";
import {dessinerNappe, fumerolles} from "./liquides-v173.mjs";
import {dessinerCarteLumiere, opaciteZone, sourcesDeZone} from "./lumiere-v172.mjs";
const OMBRE_INTERIEUR = 0.3; // v1.72, PROVISOIRE
// Lampe d'épaule : halo omnidirectionnel (600 lm : ≥ 60 % de l'ombre retirée à l'ancien rayon de 7,2 m) et faisceau avant.
const lampeJoueur = p => [{x: p.x, y: p.y, lumens: 600}, {x: p.x, y: p.y, lumens: 2400, couleur: "#8a7a5c", cone: {cap: p.heading ?? 0, demi: 0.5}}];
import {signalField} from "./field-cues.mjs";

const fige = Object.freeze;

// ---- Règles chiffrées (source : data/level-terrain.v144.json) ------------------------------------------
export const MONDE_QUARTIERS = fige({
  revision: 1, status: "PROVISOIRE", visual: "BLOCKOUT",
  metresParPixel: 0.048, pasParSeconde: 60,
  // Recopie des valeurs sources, dans leurs unités d'origine (pixels, pas, points).
  source: fige({gestePortee: 56, portePv: 480, portePressionMax: 3, portePressionPortee: 14, porteTenueTicks: 1800, porteDelaiTicks: 600,
    porteLargeurMax: 5, obscurRayon: 150, obscurVoile: 0.72, generateurTicks: 180, generateurPortee: 56,
    flaqueChance: 0.25, flaqueMax: 14, flaqueRayon: 26, flaqueTicks: 720, flaqueIntervalle: 20, flaqueDegatsJoueur: 3, flaqueDegatsEnnemi: 4, flaqueExclusion: 72,
    vapeurTicks: 240, vapeurDelaiTicks: 600, vapeurPortee: 112, vapeurDemiAngle: 0.5, vapeurIntervalle: 15, vapeurDegatsJoueur: 4, vapeurDegatsEnnemi: 6,
    vapeurPoussee: 14, conduiteDemi: 14,
    soclePortee: 420, sentinelleTicks: 3600, sentinelleMunitions: 45}),
  // Valeurs de tir de la sentinelle du moteur des Survies (core.mjs, trackAndFireSentry : dégâts et cadence
  // par défaut, rotation par pas), qui ne sont pas dans le registre de terrain.
  sourceMoteur: fige({sentinelleDegats: 7, sentinelleIntervalleTicks: 18, sentinelleRotationParPas: Math.PI / 30}),
  // Valeurs converties, utilisées par le moteur des mondes.
  gestePortee: 56 * 0.048,          // 2,688 m
  portePv: 480,
  portePressionMax: 3,              // ennemis comptés au plus
  portePressionParSeconde: 60,      // un point par pas et par ennemi
  portePressionPortee: 14 * 0.048,  // 0,672 m, ajoutés au rayon de l'ennemi
  porteTenue: 1800 / 60,            // 30 s
  porteDelai: 600 / 60,             // 10 s
  porteLargeurMax: 5,               // borne reprise telle quelle, lue en mètres (une case des Survies fait 32 px, soit 1,5 m)
  obscurRayon: 150 * 0.048,         // 7,2 m
  obscurVoile: 0.72,
  generateurDuree: 180 / 60,        // 3 s
  generateurPortee: 56 * 0.048,     // 2,688 m
  flaqueChance: 0.25,               // part des créatures tuées qui laissent une flaque
  flaqueMax: 14,
  flaqueRayon: 26 * 0.048,          // 1,248 m
  flaqueDuree: 720 / 60,            // 12 s
  flaqueIntervalle: 20 / 60,        // une blessure tous les tiers de seconde
  flaqueDegatsJoueur: 3,
  flaqueDegatsEnnemi: 4,
  flaqueExclusion: 72 * 0.048,      // 3,456 m autour de l'extraction
  vapeurDuree: 240 / 60,            // 4 s
  vapeurDelai: 600 / 60,            // 10 s avant de percer la même conduite
  vapeurPortee: 112 * 0.048,        // 5,376 m
  vapeurDemiAngle: 0.5,             // radians
  vapeurIntervalle: 15 / 60,        // une blessure tous les quarts de seconde
  vapeurDegatsJoueur: 4,
  vapeurDegatsEnnemi: 6,
  vapeurPoussee: 14 * 0.048,        // 0,672 m par blessure
  conduiteDemi: 14 * 0.048,         // 0,672 m
  // (g) Point d'appui : sentinelle fixe sur socle des Survies en quartiers.
  appuiPortee: 420 * 0.048,         // 20,16 m (soclePortee)
  appuiDuree: 3600 / 60,            // 60 s (sentinelleTicks)
  appuiMunitions: 45,               // tirs (sentinelleMunitions)
  appuiDegats: 7,                   // par tir (core.mjs, damage par défaut)
  appuiIntervalle: 18 / 60,         // 0,3 s entre deux tirs (core.mjs, interval par défaut)
  appuiRotation: Math.PI / 30 * 60  // 2π rad/s (core.mjs, π/30 par pas)
});
export const GRAMMAIRES_MONDE = fige({bloc: "Bloc de vie", exterieur: "Extérieur", dedale: "Dédale industriel", ruche: "Ruche", epave: "Épave"});
const RAYON_JOUEUR = 0.43, RAYON_ENNEMI = 0.32, RAYON_ALLIE = 0.34; // rayons de collision du moteur des mondes (escouade et civils : 0,34)

// ---- Zones : grammaire, lumière, portes, repères ajoutés ------------------------------------------------
// porte : [id, nom, x, y, axe, largeur] ; axe "h" = battant horizontal (on traverse du nord au sud),
// axe "v" = battant vertical. La largeur est celle du passage, mesurée de mur à mur sur le plan.
// conduite : [id, x, y, dx, dy], (dx, dy) = sens du jet, un seul des deux vaut ±1 ; dédale industriel seulement.
// generateur : [x, y, nom]. repere : [x, y, nom] (ajout v1.44, dessiné en BLOCKOUT).
// v1.75 : sept lieux de plus (bible 212), mêmes règles, mêmes chiffres.
// appui : nom d'un lieu nommé du plan, qui devient point d'appui (position lue sur le plan, aucune inventée).
const z = (grammaire, extra = {}) => fige({grammaire, eteint: false, generateur: null, portes: fige([]), conduites: fige([]), reperes: fige([]), appui: null, ...extra});
const ZONES = fige({
  // Hadley's Hope (expédition, Survie d'expédition et campagne) : les portes y sont déjà celles du
  // module de défense (verrous posés sur les accès), le courant celui du réseau de la colonie.
  "lv426": z("exterieur"), "traffic": z("bloc"), "block-a": z("bloc", {portes: fige([fige(["block-a-1", "Porte nord de la coursive A", 29.35, 21, "h", 4.9]), fige(["block-a-2", "Porte sud de la coursive A", 29.35, 50, "h", 4.9])])}), "block-b": z("bloc", {portes: fige([fige(["block-b-1", "Porte nord de la coursive B", 29.35, 21, "h", 4.9]), fige(["block-b-2", "Porte sud de la coursive B", 29.35, 50, "h", 4.9])])}), "block-c": z("bloc"),
  "block-d": z("bloc", {appui: "Réfectoire"}), "block-e": z("bloc", {portes: fige([fige(["block-e-1", "Porte nord de la coursive E", 35.35, 20, "h", 4.9]), fige(["block-e-2", "Porte sud de la coursive E", 35.35, 60, "h", 4.9])])}), "operations": z("bloc", {appui: "Opérations", portes: fige([fige(["operations-1", "Porte nord de la coursive des opérations", 35.35, 20, "h", 4.9]), fige(["operations-2", "Porte sud de la coursive des opérations", 35.35, 60, "h", 4.9])])}), "post": z("bloc"), "casino": z("bloc"),
  "billy": z("bloc", {reperes: fige([fige([9.5, 5, "Comptoir"]), fige([9.5, 13, "Salle du fond"])])}),
  "service": z("dedale", {conduites: fige([fige(["service-c1", 11, 1.5, 0, 1]), fige(["service-c2", 1.5, 8.5, 1, 0])])}),
  "processor": z("dedale", {appui: "Passerelle inférieure", conduites: fige([fige(["processor-c1", 70, 1.5, 0, 1]), fige(["processor-c2", 144.5, 98, -1, 0])])}),
  "hive": z("ruche", {eteint: true}),
  "derelict-entry": z("epave", {eteint: true}), "pilot": z("epave", {eteint: true}), "eggs": z("epave", {eteint: true}),
  // Fiorina 161
  "fury-coast": z("exterieur"), "fury-yard": z("exterieur"),
  "fury-ward": z("bloc", {appui: "Réfectoire", portes: fige([
    fige(["fury-ward-1", "Porte du réfectoire", 18.5, 23, "h", 3]),
    fige(["fury-ward-2", "Porte des communications", 43.5, 23, "h", 3])])}),
  "fury-foundry": z("dedale", {appui: "Moule à plomb", eteint: true, generateur: fige([40, 25, "Tableau de la fonderie"]),
    portes: fige([fige(["fury-foundry-1", "Porte des galeries", 19, 22.5, "v", 5])]),
    conduites: fige([fige(["fury-foundry-c1", 20.5, 36, 1, 0]), fige(["fury-foundry-c2", 62.5, 14, 1, 0])])}),
  // Planète 4
  "p4-valley": z("exterieur"), "p4-city": z("exterieur"), "p4-wreck": z("epave", {eteint: true}), "p4-cathedral": z("bloc"),
  // USCSS Nostromo
  "nostromo-a": z("bloc", {portes: fige([
    fige(["nostromo-a-1", "Porte de l’hypersommeil", 16, 26, "v", 4]),
    fige(["nostromo-a-2", "Porte ouest de l’infirmerie", 33.5, 36, "h", 3]),
    fige(["nostromo-a-3", "Porte est de l’infirmerie", 48, 33, "h", 4])])}),
  "nostromo-b": z("dedale", {appui: "Atelier", portes: fige([
    fige(["nostromo-b-1", "Porte de l’échelle", 10, 20, "h", 4]),
    fige(["nostromo-b-2", "Porte de l’atelier", 38.5, 28, "h", 5]),
    fige(["nostromo-b-3", "Porte de la réserve", 59, 20, "h", 4])]),
    conduites: fige([fige(["nostromo-b-c1", 7.5, 10.5, 0, -1]), fige(["nostromo-b-c2", 27.5, 25, 1, 0])])}),
  "nostromo-c": z("dedale", {appui: "Puits du train", eteint: true, generateur: fige([43, 11, "Tableau des machines"]), portes: fige([
    fige(["nostromo-c-1", "Porte des machines", 31, 21, "h", 4]),
    fige(["nostromo-c-2", "Porte du puits", 54.5, 35, "h", 5]),
    fige(["nostromo-c-3", "Porte du sas de la navette", 69.5, 36, "h", 5])]),
    conduites: fige([fige(["nostromo-c-c1", 3.5, 10, 1, 0]), fige(["nostromo-c-c2", 61.5, 42, 1, 0])])}),
  "nostromo-shuttle": z("bloc"),
  // Sévastopol
  "sev-transit": z("bloc", {portes: fige([
    fige(["sev-transit-1", "Porte ouest des quais", 15, 24, "h", 4]),
    fige(["sev-transit-2", "Porte nord de la salle d’attente", 41.5, 17, "h", 5]),
    fige(["sev-transit-3", "Porte sud de la salle d’attente", 41.5, 30, "h", 5])])}),
  "sev-med": z("bloc", {appui: "Soins", portes: fige([
    fige(["sev-med-1", "Porte nord des soins", 24, 18, "h", 4]),
    fige(["sev-med-2", "Porte sud des soins", 24, 33, "h", 4]),
    fige(["sev-med-3", "Porte de la morgue", 64, 40, "h", 4])])}),
  "sev-synth": z("dedale", {appui: "Usine de fluide synthétique", eteint: true, generateur: fige([72, 21, "Tableau de production"]), portes: fige([
    fige(["sev-synth-1", "Porte de l’accès de service", 18, 25.5, "v", 5]),
    fige(["sev-synth-2", "Porte nord de l’usine", 61.5, 14, "h", 5]),
    fige(["sev-synth-3", "Porte de l’administration", 72.5, 36, "h", 5])]),
    conduites: fige([fige(["sev-synth-c1", 10.5, 20.5, 0, 1]), fige(["sev-synth-c2", 63.5, 43, 1, 0])])}),
  // LV-223 : la chambre des ampoules reste éclairée (salle d'apparat du plan), à confirmer.
  "prom-airlock": z("bloc"), "prom-basin": z("exterieur"), "prom-gallery": z("epave", {eteint: true}), "prom-chamber": z("epave"),
  // USM Auriga et Betty : accès déjà verrouillés par objectif dans le plan d'origine.
  "auriga-lab": z("bloc"), "auriga-ward": z("bloc", {appui: "Cellules d’observation"}), 
  "auriga-galley": z("bloc", {appui: "Poche d’air de service", portes: fige([fige(["auriga-galley-1", "Porte du puits de l’ascenseur", 42, 16.5, "v", 5])])}),
  "auriga-dock": z("dedale", {conduites: fige([fige(["auriga-dock-c1", 9.5, 13.5, 0, 1]), fige(["auriga-dock-c2", 32.5, 21, 1, 0])])}),
  "betty-cargo": z("bloc"), "betty-cockpit": z("bloc"),
  // Station Renaissance : idem.
  "renaissance-cryo": z("dedale", {portes: fige([fige(["renaissance-cryo-1", "Porte des cadres cryogéniques", 14, 7.35, "v", 4.9])]), conduites: fige([fige(["renaissance-cryo-c1", 8, 9, 1, 0]), fige(["renaissance-cryo-c2", 18, 5.5, 1, 0])])}), "renaissance-passage": z("bloc", {portes: fige([fige(["renaissance-passage-1", "Porte de la coursive de Romulus", 17, 7.23, "v", 3.55])])}), "renaissance-lift": z("dedale", {portes: fige([fige(["renaissance-lift-1", "Porte du monte-charge", 16, 7.2, "v", 3.3])])}),
  // Campagne « Après » : le pont du hangar emprunte la grammaire « extérieur », faute de grammaire de grand hall.
  "apres-hadley": z("exterieur"), "apres-derelict": z("epave", {eteint: true}), "apres-sulaco": z("exterieur"),
  "apres-cryo": z("bloc", {appui: "Poste de veille", eteint: true, generateur: fige([30, 98, "Tableau de la baie"])})
});

// ---- Mondes : accès qui s'ouvrent avec les objectifs ----------------------------------------------------
// acces : [zone de départ, zone d'arrivée, indice de l'objectif requis]. Sens unique : le retour vers
// une zone déjà ouverte n'est jamais verrouillé. `natif` : le plan d'origine porte déjà ses verrous.
const m = (acces = [], note = "") => fige({acces: fige(acces.map(a => fige(a))), note});
const HADLEY = m([], "Monde ouvert de 4 000 × 3 100 m : campagne, Survie d'expédition, convois et secours y circulent librement ; aucun accès verrouillé.");
const MONDES = fige({
  "hadley": HADLEY, "hadley-horde": HADLEY,
  "fury161": m([["fury-coast", "fury-yard", 0], ["fury-yard", "fury-foundry", 1], ["fury-ward", "fury-foundry", 1]]),
  "planet4": m([["p4-valley", "p4-wreck", 0], ["p4-valley", "p4-city", 1]]),
  "nostromo": m([["nostromo-a", "nostromo-b", 0], ["nostromo-b", "nostromo-c", 1], ["nostromo-c", "nostromo-shuttle", 2]]),
  "sevastopol": m([], "Les deux ailes se visitent dans l'ordre voulu (choix du plan d'origine) : aucun accès verrouillé."),
  "lv223": m([["prom-basin", "prom-gallery", 0], ["prom-gallery", "prom-chamber", 1]]),
  "auriga": m([], "natif"), "renaissance": m([], "natif"),
  "apres-1": m([], "Les quatre objectifs sont dans le noyau : aucun accès verrouillé."),
  "apres-2": m([["apres-hadley", "apres-derelict", 0]]),
  "apres-3": m([["apres-hadley", "apres-sulaco", 0]]),
  "apres-4": m([["apres-sulaco", "apres-cryo", 0]])
});

export const mondeQuartiersAdmis = world => Object.hasOwn(MONDES, world?.id) && world.zones.every(zone => Object.hasOwn(ZONES, zone.id));
export const MONDES_QUARTIERS_IDS = fige(Object.keys(MONDES));

const porteObjet = ([id, nom, x, y, axe, largeur], zone) => ({id, nom, x, y, axe, largeur, zone});
const extremites = p => p.axe === "h" ? [{x: p.x - p.largeur / 2, y: p.y}, {x: p.x + p.largeur / 2, y: p.y}] : [{x: p.x, y: p.y - p.largeur / 2}, {x: p.x, y: p.y + p.largeur / 2}];

// Plan d'un monde : ce que le module déclare, en clair. C'est aussi ce que relit le validateur du registre.
const plans = new WeakMap();
export function mondePlan(world) {
  if (!mondeQuartiersAdmis(world)) return null;
  let plan = plans.get(world);
  if (plan) return plan;
  const def = MONDES[world.id];
  const ordre = [world.start.zone];
  // Ordre d'ouverture : parcours en largeur des portails depuis le noyau.
  for (let i = 0; i < ordre.length; i++) for (const p of getZone(world, ordre[i]).portals) if (!ordre.includes(p.to)) ordre.push(p.to);
  plan = {
    monde: world.id, noyau: world.start.zone, ordre, note: def.note,
    natif: world.zones.flatMap(zone => zone.portals.filter(p => p.requires !== undefined).map(p => [zone.id, p.to, p.requires])),
    acces: def.acces.map(([de, vers, objectif]) => ({de, vers, objectif})),
    zones: world.zones.map(zone => {
      const d = ZONES[zone.id];
      return {id: zone.id, nom: zone.name, grammaire: d.grammaire, noyau: zone.id === world.start.zone, eteint: d.eteint,
        generateur: d.generateur ? {x: d.generateur[0], y: d.generateur[1], nom: d.generateur[2], zone: zone.id} : null,
        portes: d.portes.map(p => porteObjet(p, zone.id)),
        conduites: d.conduites.map(([id, x, y, dx, dy]) => ({id, x, y, dx, dy, zone: zone.id})),
        appui: d.appui ? (l => l ? {id: zone.id + "-appui", nom: d.appui, x: l.x, y: l.y, zone: zone.id} : {id: zone.id + "-appui", nom: d.appui, x: NaN, y: NaN, zone: zone.id})((zone.landmarks ?? []).find(l => l.label === d.appui)) : null,
        reperes: [...(zone.landmarks ?? []).map(l => ({x: l.x, y: l.y, nom: l.label, origine: "plan"})), ...d.reperes.map(([x, y, nom]) => ({x, y, nom, origine: "v1.44"}))]};
    })
  };
  plan.portes = plan.zones.flatMap(q => q.portes);
  plan.conduites = plan.zones.flatMap(q => q.conduites);
  plan.appuis = plan.zones.flatMap(q => q.appui ? [q.appui] : []);
  plans.set(world, plan);
  return plan;
}
export const mondeQuartier = (world, zoneId) => mondePlan(world)?.zones.find(q => q.id === zoneId) ?? null;

// ---- Géométrie ------------------------------------------------------------------------------------------
function distanceSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}
const cote = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
function croise(a, b, c, d) {
  const d1 = cote(c, d, a), d2 = cote(c, d, b), d3 = cote(a, b, c), d4 = cote(a, b, d);
  return (d1 > 0 && d2 < 0 || d1 < 0 && d2 > 0) && (d3 > 0 && d4 < 0 || d3 < 0 && d4 > 0) ||
    distanceSegment(a, c, d) < 1e-9 || distanceSegment(b, c, d) < 1e-9;
}
// Passage mesuré du centre de la porte jusqu'au mur, de chaque côté, le long de son axe (pas de 5 cm).
export function demiLargeursMesurees(zone, porte) {
  const dx = porte.axe === "h" ? 1 : 0, dy = 1 - dx, pas = 0.05;
  return [1, -1].map(sens => {
    let total = 0;
    for (let d = pas / 2; d < 40; d += pas) {
      if (blocked(zone, porte.x + sens * d * dx, porte.y + sens * d * dy, 0.001)) break;
      total += pas;
    }
    return Math.round(total * 100) / 100;
  });
}
// Parcours en largeur sur une trame d'un mètre, corps du joueur, portes fermées données.
// Renvoie l'ensemble des cases atteintes (clé x + y * 4096).
export function mondeParcours(zone, depart, fermees = []) {
  const segs = fermees.map(extremites), libre = (x, y) => !blocked(zone, x + 0.5, y + 0.5, RAYON_JOUEUR);
  const passe = (ax, ay, bx, by) => !segs.some(([c, d]) => croise({x: ax + 0.5, y: ay + 0.5}, {x: bx + 0.5, y: by + 0.5}, c, d));
  let x0 = Math.floor(depart.x), y0 = Math.floor(depart.y);
  if (!libre(x0, y0)) {
    const voisin = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(([i, j]) => [x0 + i, y0 + j])
      .find(([x, y]) => libre(x, y) && !segs.some(([c, d]) => croise(depart, {x: x + 0.5, y: y + 0.5}, c, d)));
    if (!voisin) return new Set();
    [x0, y0] = voisin;
  }
  const vus = new Set([x0 + y0 * 4096]), file = [[x0, y0]];
  for (let i = 0; i < file.length; i++) {
    const [x, y] = file[i];
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      const k = nx + ny * 4096;
      if (nx < 0 || ny < 0 || nx >= zone.w || ny >= zone.h || vus.has(k) || !libre(nx, ny) || !passe(x, y, nx, ny)) continue;
      vus.add(k); file.push([nx, ny]);
    }
  }
  return vus;
}
const atteint = (cases, point, marge = 2) => {
  for (let y = Math.floor(point.y - marge); y <= Math.floor(point.y + marge); y++)
    for (let x = Math.floor(point.x - marge); x <= Math.floor(point.x + marge); x++)
      if (cases.has(x + y * 4096) && Math.hypot(x + 0.5 - point.x, y + 0.5 - point.y) <= marge) return true;
  return false;
};

// ---- Validation d'un plan (bible 181 §7, transposée au moteur des mondes) -------------------------------
export function validerMondeQuartiers(world, plan = mondePlan(world)) {
  const raisons = [];
  if (!plan) return {ok: false, raisons: ["monde sans plan en quartiers"]};
  const R = MONDE_QUARTIERS, noyau = plan.zones.filter(q => q.noyau);
  if (noyau.length !== 1 || noyau[0].id !== world.start.zone) raisons.push("un seul noyau, la zone de départ");
  if (noyau[0]?.eteint) raisons.push("le noyau est toujours éclairé");
  const ids = new Set();
  let conduites = 0;
  for (const q of plan.zones) {
    const zone = getZone(world, q.id);
    if (!zone) { raisons.push(q.id + " : zone inconnue"); continue; }
    if (!Object.hasOwn(GRAMMAIRES_MONDE, q.grammaire)) raisons.push(q.id + " : grammaire inconnue");
    if (q.reperes.length < 2) raisons.push(q.id + " : moins de deux repères nommés");
    for (const r of q.reperes) if (!r.nom || !(r.x >= 0 && r.y >= 0 && r.x <= zone.w && r.y <= zone.h)) raisons.push(q.id + " : repère hors de la zone");
    for (const r of q.reperes) if (r.origine === "v1.44" && blocked(zone, r.x, r.y, RAYON_JOUEUR)) raisons.push(q.id + " : repère ajouté dans un mur");
    if (q.grammaire === "ruche" && (!q.eteint || q.portes.length || q.generateur)) raisons.push(q.id + " : la ruche est éteinte, sans porte ni générateur");
    if (q.grammaire === "epave" && q.portes.length) raisons.push(q.id + " : pas de porte dans une épave");
    if (q.grammaire === "epave" && q.generateur) raisons.push(q.id + " : l'épave n'a pas de générateur");
    if (q.generateur && !q.eteint) raisons.push(q.id + " : générateur dans une zone éclairée");
    if ((q.portes.length || q.generateur) && world.vehicles.some(v => v.zone === q.id)) raisons.push(q.id + " : porte ou générateur dans une zone à véhicules");
    const points = [...zone.portals,
      ...world.objectives.filter(o => o.zone === q.id), ...(world.extraction.zone === q.id ? [world.extraction] : []), ...(world.start.zone === q.id ? [world.start] : []),
      ...(world.operations?.breaker?.zone === q.id ? [world.operations.breaker] : [])];
    // Points d'arrivée dans cette zone (sorties des portails des zones voisines).
    for (const autre of world.zones) for (const p of autre.portals) if (p.to === q.id) points.push({x: p.exitX, y: p.exitY});
    if (q.generateur) {
      const g = q.generateur;
      if (blocked(zone, g.x, g.y, RAYON_JOUEUR)) raisons.push(q.id + " : générateur dans un mur");
      if (points.some(p => Math.hypot(p.x - g.x, p.y - g.y) < 3)) raisons.push(q.id + " : générateur collé à un accès ou à un objectif");
    }
    if (q.appui) {
      const a = q.appui;
      if (!Number.isFinite(a.x)) raisons.push(a.id + " : point d'appui sur un lieu nommé absent du plan");
      else {
        if (!["bloc", "dedale"].includes(q.grammaire) || q.noyau) raisons.push(a.id + " : point d'appui hors d'un bloc ou d'un dédale, ou dans le noyau");
        if (blocked(zone, a.x, a.y, RAYON_JOUEUR)) raisons.push(a.id + " : point d'appui dans un mur");
        if (points.some(p => Math.hypot(p.x - a.x, p.y - a.y) < 3) || q.portes.some(p => distanceSegment(a, ...extremites(p)) < 3)) raisons.push(a.id + " : point d'appui collé à un accès, un objectif ou une porte");
      }
    }
    for (const c of q.conduites ?? []) {
      if (ids.has(c.id)) raisons.push(c.id + " : identifiant en double");
      ids.add(c.id); conduites++;
      if (q.grammaire !== "dedale") raisons.push(c.id + " : conduite hors d'un dédale industriel");
      if (Math.abs(c.dx) + Math.abs(c.dy) !== 1 || c.dx * c.dy !== 0) { raisons.push(c.id + " : sens du jet"); continue; }
      if (blocked(zone, c.x, c.y, RAYON_JOUEUR)) raisons.push(c.id + " : conduite dans un mur");
      else if (!clearSight(zone, c, {x: c.x + c.dx * R.vapeurPortee, y: c.y + c.dy * R.vapeurPortee})) raisons.push(c.id + " : jet coupé par un mur");
      if (points.some(p => Math.hypot(p.x - c.x, p.y - c.y) < 3)) raisons.push(c.id + " : conduite collée à un accès ou à un objectif");
    }
    for (const p of q.portes) {
      if (ids.has(p.id)) raisons.push(p.id + " : identifiant en double");
      ids.add(p.id);
      if (!["h", "v"].includes(p.axe) || !(p.largeur > 0 && p.largeur <= R.porteLargeurMax)) { raisons.push(p.id + " : axe ou largeur"); continue; }
      if (blocked(zone, p.x, p.y, 0.001)) { raisons.push(p.id + " : porte dans un mur"); continue; }
      if (demiLargeursMesurees(zone, p).some(d => Math.abs(d - p.largeur / 2) > 0.06)) raisons.push(p.id + " : porte sans la largeur du passage");
      const [a, b] = extremites(p);
      if (points.some(pt => distanceSegment(pt, a, b) < 2)) raisons.push(p.id + " : porte collée à un accès ou à un objectif");
      if (q.generateur && distanceSegment(q.generateur, a, b) < 2) raisons.push(p.id + " : porte collée au générateur");
    }
  }
  if (plan.portes.length + conduites !== ids.size) raisons.push("portes : liste incohérente");
  // Accès : chaque verrou porte sur un portail existant, sans doubler un verrou d'origine.
  for (const a of plan.acces) {
    const portail = getZone(world, a.de)?.portals.find(p => p.to === a.vers);
    if (!portail) raisons.push(`accès ${a.de} → ${a.vers} : portail inconnu`);
    else if (portail.requires !== undefined) raisons.push(`accès ${a.de} → ${a.vers} : déjà verrouillé par le plan`);
    if (!world.objectives[a.objectif]) raisons.push(`accès ${a.de} → ${a.vers} : objectif inconnu`);
  }
  // Chaque quartier est relié au noyau une fois ses accès ouverts ; les objectifs s'enchaînent sans
  // impasse ; l'extraction est joignable une fois tous les objectifs faits.
  const requis = (de, portail) => portail.requires ?? plan.acces.find(a => a.de === de && a.vers === portail.to)?.objectif;
  const faits = new Set(), ouvertes = new Set([plan.noyau]);
  for (let change = true; change;) {
    change = false;
    for (const id of [...ouvertes]) for (const p of getZone(world, id)?.portals ?? []) {
      const r = requis(id, p);
      if (!ouvertes.has(p.to) && (r === undefined || faits.has(r))) { ouvertes.add(p.to); change = true; }
    }
    for (const [i, o] of world.objectives.entries()) {
      const ordonne = world.orderedObjectives || world.survey || world.id === "auriga";
      if (!faits.has(i) && ouvertes.has(o.zone) && (!ordonne || i === faits.size)) { faits.add(i); change = true; }
    }
  }
  if (faits.size !== world.objectives.length) raisons.push("un objectif reste derrière un accès fermé");
  for (const q of plan.zones) if (!ouvertes.has(q.id)) raisons.push(q.id + " : quartier jamais relié au noyau");
  if (!ouvertes.has(world.extraction.zone)) raisons.push("pas de chemin du noyau à l'extraction");
  return {ok: !raisons.length, raisons};
}

// ---- État -----------------------------------------------------------------------------------------------
let actif = false, appuisActifs = false;
const mondes = new WeakMap(); // état → monde
// La vue allume le plan en quartiers ; les simulations et les tests ne l'allument jamais par défaut.
export const activerMondeQuartiers = reglage => { actif = reglage === true; if (!actif) appuisActifs = false; };
export const mondeQuartiersParDefaut = () => actif;
// (g) Points d'appui : option distincte, éteinte par défaut, que la vue allume avec le plan (&appuis=0 pour
// s'en passer). Éteinte, aucun point d'appui n'est proposé : les parties en quartiers déjà jouées en tests
// ne changent pas.
export const activerMondeAppuis = reglage => { appuisActifs = reglage === true; };
export const mondeAppuisParDefaut = () => appuisActifs;
export function activerMondeQuartiersVue(query = null) {
  activerMondeQuartiers(query?.get?.("quartiers") !== "0");
  activerMondeAppuis(actif && query?.get?.("appuis") !== "0");
  return actif;
}
export const mondeQuartiersCreer = world => mondeQuartiersAdmis(world) ? {revision: MONDE_QUARTIERS.revision, scellees: [], repos: [], allumes: [], relance: 0} : null;
// Crochet de beginWorld : rien tant que la vue n'a pas allumé le plan.
export function mondeQuartiersNouveau(world) {
  const etat = actif ? mondeQuartiersCreer(world) : null;
  if (etat) mondes.set(etat, world);
  return etat ? {mondeQuartiers: etat} : {};
}

const propre = (o, cles) => !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).length === cles.length && cles.every(k => Object.hasOwn(o, k));
// Crochet de decodeWorld. Champ absent : sauvegarde antérieure ou partie sans quartiers, acceptée telle quelle.
export function mondeQuartiersValide(world, s) {
  if (!Object.hasOwn(s, "mondeQuartiers")) return true;
  const q = s.mondeQuartiers, plan = mondePlan(world), R = MONDE_QUARTIERS, fini = Number.isFinite;
  const base = ["revision", "scellees", "repos", "allumes", "relance"], facultatifs = ["flaques", "jets", "jetsRepos", "appuis"];
  if (!plan || !q || typeof q !== "object" || Array.isArray(q) || !base.every(k => Object.hasOwn(q, k)) ||
      Object.keys(q).some(k => !base.includes(k) && !facultatifs.includes(k)) || q.revision !== R.revision ||
      !Array.isArray(q.scellees) || !Array.isArray(q.repos) || !Array.isArray(q.allumes) ||
      !fini(q.relance) || q.relance < 0 || q.relance >= R.generateurDuree) return false;
  const vues = new Set();
  for (const e of q.scellees) {
    if (!propre(e, ["id", "pv", "reste"]) || vues.has(e.id) || !plan.portes.some(p => p.id === e.id) ||
        !fini(e.pv) || e.pv <= 0 || e.pv > R.portePv || !fini(e.reste) || e.reste <= 0 || e.reste > R.porteTenue) return false;
    vues.add(e.id);
  }
  for (const e of q.repos) {
    if (!propre(e, ["id", "reste"]) || vues.has(e.id) || !plan.portes.some(p => p.id === e.id) ||
        !fini(e.reste) || e.reste <= 0 || e.reste > R.porteDelai) return false;
    vues.add(e.id);
  }
  if (new Set(q.allumes).size !== q.allumes.length || !q.allumes.every(id => plan.zones.some(k => k.id === id && k.generateur))) return false;
  // Terrain de la décision 64 : champs absents d'une sauvegarde antérieure (ni flaque, ni jet).
  if (Object.hasOwn(q, "flaques")) {
    if (!Array.isArray(q.flaques) || !q.flaques.length || q.flaques.length > R.flaqueMax) return false;
    for (const f of q.flaques) {
      const fiche = propre(f, ["zone", "x", "y", "reste"]) && plan.zones.find(k => k.id === f.zone), zone = fiche && getZone(world, f.zone);
      if (!zone || fiche.grammaire === "exterieur" || !fini(f.x) || !fini(f.y) || f.x < 0 || f.y < 0 || f.x > zone.w || f.y > zone.h ||
          !fini(f.reste) || f.reste <= 0 || f.reste > R.flaqueDuree) return false;
    }
  }
  const percees = new Set();
  for (const [champ, borne] of [["jets", R.vapeurDuree], ["jetsRepos", R.vapeurDelai]]) {
    if (!Object.hasOwn(q, champ)) continue;
    if (!Array.isArray(q[champ]) || !q[champ].length) return false;
    for (const j of q[champ]) {
      if (!propre(j, ["id", "reste"]) || percees.has(j.id) || !plan.conduites.some(c => c.id === j.id) || !fini(j.reste) || j.reste <= 0 || j.reste > borne) return false;
      percees.add(j.id);
    }
  }
  // (g) Points d'appui : champ absent d'une sauvegarde antérieure ; sinon une fiche par point déjà activé.
  if (Object.hasOwn(q, "appuis")) {
    if (!Array.isArray(q.appuis) || !q.appuis.length) return false;
    const vus = new Set();
    for (const a of q.appuis) {
      if (!propre(a, ["id", "reste", "munitions", "cap", "prochain"]) || vus.has(a.id) || !plan.appuis.some(k => k.id === a.id) ||
          !fini(a.reste) || a.reste < 0 || a.reste > R.appuiDuree || !Number.isSafeInteger(a.munitions) || a.munitions < 0 || a.munitions > R.appuiMunitions ||
          !fini(a.cap) || Math.abs(a.cap) > Math.PI || !fini(a.prochain) || a.prochain < 0 || a.prochain > R.appuiIntervalle) return false;
      vus.add(a.id);
    }
  }
  // Le joueur ne reprend jamais à cheval sur une porte scellée.
  const ici = plan.portes.filter(p => p.zone === s.zone && q.scellees.some(e => e.id === p.id));
  mondes.set(q, world);
  return !ici.some(p => distanceSegment(s.player, ...extremites(p)) < RAYON_JOUEUR);
}

// ---- Lecture pour le moteur -----------------------------------------------------------------------------
const scelleesDe = (world, s, zoneId) => {
  const q = s.mondeQuartiers;
  return q?.scellees.length ? mondePlan(world).portes.filter(p => p.zone === zoneId && q.scellees.some(e => e.id === p.id)) : [];
};
// Le plan est retrouvé par l'état : le moteur ne passe que la zone à ses fonctions de collision.
const lier = (world, s) => { if (s.mondeQuartiers && mondes.get(s.mondeQuartiers) !== world) mondes.set(s.mondeQuartiers, world); };
const mondeDe = s => mondes.get(s.mondeQuartiers);

// Crochet de slide : une porte scellée arrête tout corps qui passe par la collision du moteur.
export function mondePorteBloque(s, zone, x, y, r) {
  const q = s.mondeQuartiers;
  if (!q?.scellees.length) return false;
  const world = mondeDe(s);
  return !!world && scelleesDe(world, s, zone.id).some(p => distanceSegment({x, y}, ...extremites(p)) < r);
}
// Crochet des tirs : un projectile s'arrête sur une porte scellée, comme sur un mur.
export function mondePorteCoupe(s, zone, a, b) {
  const q = s.mondeQuartiers;
  if (!q?.scellees.length) return false;
  const world = mondeDe(s);
  return !!world && scelleesDe(world, s, zone.id).some(p => croise(a, b, ...extremites(p)));
}
// Crochet de nearbyAction : les portails de la zone, avec les verrous d'objectif du plan en quartiers.
export function mondeAcces(world, s, zone) {
  if (!s.mondeQuartiers) return zone.portals;
  lier(world, s);
  const acces = MONDES[world.id]?.acces.filter(a => a[0] === zone.id) ?? [];
  if (!acces.length) return zone.portals;
  return zone.portals.map(p => {
    const a = p.requires === undefined && acces.find(k => k[1] === p.to);
    return a ? {...p, requires: a[2]} : p;
  });
}
export function mondeObscur(world, s) {
  const q = s.mondeQuartiers;
  return !!q && !!mondeQuartier(world, s.zone)?.eteint && !q.allumes.includes(s.zone);
}

// Refus de scellement : passage occupé, mécanisme en réarmement, ou plus aucune issue du côté du joueur.
export function scellementMondeRefus(world, s, porte) {
  const q = s.mondeQuartiers, zone = getZone(world, s.zone), [a, b] = extremites(porte);
  const repos = q.repos.find(e => e.id === porte.id);
  if (repos) return "Mécanisme en réarmement · " + Math.ceil(repos.reste) + " s";
  if (distanceSegment(s.player, a, b) < RAYON_JOUEUR + 0.05 ||
      [...corps(s)].some(([c, r]) => (c.zone ?? s.zone) === s.zone && distanceSegment(c, a, b) < r + 0.05)) return "Passage occupé : la porte ne peut pas se fermer.";
  const cases = mondeParcours(zone, s.player, [...scelleesDe(world, s, s.zone), porte]);
  const issues = [...mondeAcces(world, s, zone).filter(p => p.requires === undefined || s.checked.includes(p.requires)),
    ...(world.extraction.zone === s.zone ? [world.extraction] : [])];
  if (!issues.some(p => atteint(cases, p))) return "Scellement refusé : il ne resterait aucune issue de ce côté.";
  return "";
}

// Crochet de nearbyAction : porte ou tableau à portée de geste, à pied, en vue directe.
export function mondeProche(world, s) {
  const q = s.mondeQuartiers;
  if (!q || s.seat >= 0 || s.result !== "playing") return null;
  lier(world, s);
  const fiche = mondeQuartier(world, s.zone), zone = getZone(world, s.zone), R = MONDE_QUARTIERS, p = s.player;
  if (!fiche) return null;
  let choix = null;
  for (const porte of fiche.portes) {
    const d = Math.hypot(porte.x - p.x, porte.y - p.y);
    if (d > R.gestePortee || (choix && d >= choix.d)) continue;
    const scellee = q.scellees.find(e => e.id === porte.id), repos = q.repos.find(e => e.id === porte.id);
    choix = {type: "quartier", genre: "porte", id: porte.id, x: porte.x, y: porte.y, d,
      label: scellee ? "Rouvrir · " + porte.nom : repos ? porte.nom + " · réarmement " + Math.ceil(repos.reste) + " s" : "Sceller · " + porte.nom};
  }
  const a = appuisActifs && fiche.appui;
  if (a) {
    const d = Math.hypot(a.x - p.x, a.y - p.y), etat = q.appuis?.find(k => k.id === a.id);
    if (d <= R.gestePortee && (!choix || d < choix.d) && clearSight(zone, p, a))
      choix = {type: "quartier", genre: "appui", id: a.id, x: a.x, y: a.y, d,
        label: !etat ? "Activer · Point d'appui · " + a.nom : appuiEnService(etat) ? "Point d'appui · " + a.nom + " · en service " + Math.ceil(etat.reste) + " s" : "Point d'appui · " + a.nom + " · épuisé"};
  }
  const g = fiche.generateur;
  if (g && !q.allumes.includes(s.zone)) {
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (d <= R.generateurPortee && (!choix || d < choix.d) && clearSight(zone, p, g))
      choix = {type: "quartier", genre: "generateur", id: s.zone, x: g.x, y: g.y, d,
        label: g.nom + " · restez à côté " + Math.ceil(R.generateurDuree - q.relance) + " s"};
  }
  return choix;
}

function ouvrir(s, q, porte, delai) {
  q.scellees = q.scellees.filter(e => e.id !== porte.id);
  if (delai) q.repos.push({id: porte.id, reste: MONDE_QUARTIERS.porteDelai});
  signalField(s, "door", porte.x, porte.y);
}
// Crochet de interact : geste sur l'élément proposé par mondeProche.
export function mondeGeste(world, s, action) {
  const q = s.mondeQuartiers;
  if (!q || action?.type !== "quartier") return "";
  if (action.genre === "generateur") return action.label;
  if (action.genre === "appui") {
    const a = appuisActifs && mondeQuartier(world, s.zone)?.appui;
    if (!a || a.id !== action.id || q.appuis?.some(k => k.id === a.id)) return a ? action.label : "";
    // Une seule mise en service par point d'appui et par partie, comme la sentinelle fixe des Survies.
    (q.appuis ??= []).push({id: a.id, reste: MONDE_QUARTIERS.appuiDuree, munitions: MONDE_QUARTIERS.appuiMunitions, cap: 0, prochain: 0});
    signalField(s, "power", a.x, a.y);
    return "Point d'appui · " + a.nom + " en service : " + MONDE_QUARTIERS.appuiDuree + " s, " + MONDE_QUARTIERS.appuiMunitions + " tirs au plus.";
  }
  const porte = mondePlan(world).portes.find(p => p.id === action.id && p.zone === s.zone);
  if (!porte) return "";
  if (q.scellees.some(e => e.id === porte.id)) { ouvrir(s, q, porte, true); return porte.nom + " rouverte."; }
  const refus = scellementMondeRefus(world, s, porte);
  if (refus) return refus;
  q.scellees.push({id: porte.id, pv: MONDE_QUARTIERS.portePv, reste: MONDE_QUARTIERS.porteTenue});
  signalField(s, "door", porte.x, porte.y);
  return porte.nom + " scellée. Elle tiendra " + MONDE_QUARTIERS.porteTenue + " s au plus.";
}

// ---- Décision 64 : corps retenus, flaques d'acide, vapeur -------------------------------------------------
// Tout corps qui se déplace sans passer par la collision du moteur : ennemis (plan, meute, horde), escouade, civils.
function* corps(s) {
  for (const {enemy} of worldContacts(s)) if (enemy.hp > 0) yield [enemy, RAYON_ENNEMI];
  for (const m of s.squad?.members ?? []) yield [m, RAYON_ALLIE];
  for (const c of s.civilians ?? []) yield [c, RAYON_ALLIE];
}
const traces = new WeakMap(); // corps → position à la fin du pas précédent (jamais sauvegardée)
// Une porte scellée arrête un corps : s'il l'a franchie ou s'en est approché à moins de son rayon pendant
// le pas, il retrouve sa place du pas précédent. S'en éloigner reste permis.
function retenir(world, s) {
  const q = s.mondeQuartiers, plan = q.scellees.length ? mondePlan(world) : null;
  for (const [b, r] of corps(s)) {
    const zone = b.zone ?? s.zone, t = traces.get(b);
    if (plan && t && t.zone === zone && (t.x !== b.x || t.y !== b.y)) {
      for (const p of plan.portes) {
        if (p.zone !== zone || !q.scellees.some(e => e.id === p.id)) continue;
        const [a, c] = extremites(p), d = distanceSegment(b, a, c);
        if (croise(t, b, a, c) || d < r && d < distanceSegment(t, a, c)) { b.x = t.x; b.y = t.y; break; }
      }
    }
    if (t) { t.x = b.x; t.y = b.y; t.zone = zone; } else traces.set(b, {x: b.x, y: b.y, zone});
  }
}
// Tirage d'une flaque : hachage de l'état (pas, éliminations, position), dans [0, 1). Aucun générateur.
export function tirageMondeFlaque(s, e) {
  let h = Math.imul((s.tick | 0) ^ Math.imul(Math.round(e.x * 100), 73856093) ^ Math.imul(Math.round(e.y * 100), 19349663) ^ Math.imul(s.kills | 0, 83492791), 2654435761);
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
// Une flaque ne se pose ni en extérieur, ni sur un accès de la zone, ni sur une porte, ni près de l'extraction.
export function flaqueMondeAdmise(world, s, zoneId, x, y) {
  const R = MONDE_QUARTIERS, fiche = mondeQuartier(world, zoneId), zone = getZone(world, zoneId), ici = {x, y};
  if (!fiche || fiche.grammaire === "exterieur" || (s.mondeQuartiers.flaques?.length ?? 0) >= R.flaqueMax) return false;
  if (zone.portals.some(p => Math.hypot(p.x - x, p.y - y) < R.flaqueRayon) || fiche.portes.some(p => distanceSegment(ici, ...extremites(p)) < R.flaqueRayon)) return false;
  return !(world.extraction.zone === zoneId && Math.hypot(world.extraction.x - x, world.extraction.y - y) < R.flaqueExclusion);
}
const vivants = new WeakSet(), sansFlaque = new WeakSet(); // jamais sauvegardés : à la reprise, seuls les vivants comptent
function morts(world, s) {
  const q = s.mondeQuartiers, R = MONDE_QUARTIERS;
  for (const {enemy: e} of worldContacts(s)) {
    if (e.hp > 0) { vivants.add(e); continue; }
    if (!vivants.has(e)) continue;
    vivants.delete(e);
    if (sansFlaque.has(e) || tirageMondeFlaque(s, e) >= R.flaqueChance || !flaqueMondeAdmise(world, s, e.zone, e.x, e.y)) continue;
    (q.flaques ??= []).push({zone: e.zone, x: e.x, y: e.y, reste: R.flaqueDuree});
    if (e.zone === s.zone) signalField(s, "acid", e.x, e.y);
  }
}
// (g) Point d'appui en service : tant qu'il lui reste du temps et des tirs. La fiche reste ensuite (épuisé).
export const appuiEnService = a => a.reste > 0 && a.munitions > 0;
const tirsAppui = new WeakMap(); // fiche → dernier tir {x, y, age} pour le trait du dessin (jamais sauvegardé)
// Règles de tir de la sentinelle des Survies (core.mjs, trackAndFireSentry) : créature vivante la plus
// proche à portée et en vue directe (une porte scellée coupe la vue), rotation bornée, un tir quand le
// canon est aligné et la cadence le permet. Le tir porte à l'instant (pas de projectile : écart déclaré).
// Le temps court partout ; le tir n'a lieu que dans la zone du joueur, comme les flaques et la vapeur.
function stepAppuis(world, s, dt) {
  const q = s.mondeQuartiers, R = MONDE_QUARTIERS;
  if (!q.appuis) return;
  const plan = mondePlan(world), zone = getZone(world, s.zone);
  for (const etat of q.appuis) {
    const trace = tirsAppui.get(etat);
    if (trace) trace.age += dt;
    if (!appuiEnService(etat)) continue;
    etat.reste = Math.max(0, etat.reste - dt);
    etat.prochain = Math.max(0, etat.prochain - dt);
    const a = plan.appuis.find(k => k.id === etat.id);
    if (a.zone !== s.zone || !etat.reste) continue;
    let cible = null, proche = R.appuiPortee;
    for (const contact of worldContacts(s)) {
      const e = contact.enemy, d = Math.hypot(e.x - a.x, e.y - a.y);
      if (e.zone !== a.zone || e.hp <= 0 || d >= proche || !clearSight(zone, a, e) || mondePorteCoupe(s, zone, a, e)) continue;
      cible = contact; proche = d;
    }
    if (!cible) continue;
    const e = cible.enemy, voulu = Math.atan2(e.y - a.y, e.x - a.x), arc = Math.atan2(Math.sin(voulu - etat.cap), Math.cos(voulu - etat.cap)), pas = R.appuiRotation * dt;
    if (Math.abs(arc) > pas) { const c = etat.cap + Math.sign(arc) * pas; etat.cap = Math.atan2(Math.sin(c), Math.cos(c)); continue; }
    etat.cap = voulu;
    if (etat.prochain > 0) continue;
    damageWorldContact(s, cible, R.appuiDegats);
    etat.munitions--; etat.prochain = R.appuiIntervalle;
    tirsAppui.set(etat, {x: e.x, y: e.y, age: 0});
    signalField(s, "sentry", a.x, a.y, voulu);
  }
}
const battement = (avant, apres, intervalle) => Math.floor(avant / intervalle + 1e-9) !== Math.floor(apres / intervalle + 1e-9);
function blesser(s, points, x, y) {
  s.hp = Math.max(0, s.hp - points);
  signalField(s, "acid", x, y);
  if (!s.hp) s.result = "lost";
}
function stepFlaques(world, s, dt) {
  const q = s.mondeQuartiers, R = MONDE_QUARTIERS;
  if (!q.flaques) return;
  const ici = [...worldContacts(s)].filter(({enemy: e}) => e.zone === s.zone && e.hp > 0);
  for (const f of q.flaques) {
    const avant = f.reste;
    f.reste -= dt;
    if (f.zone !== s.zone || !battement(avant, f.reste, R.flaqueIntervalle)) continue;
    if (s.seat < 0 && s.hp > 0 && Math.hypot(s.player.x - f.x, s.player.y - f.y) < R.flaqueRayon) blesser(s, R.flaqueDegatsJoueur, f.x, f.y);
    // Une mort causée par une flaque n'en laisse pas une autre.
    for (const c of ici) if (c.enemy.hp > 0 && Math.hypot(c.enemy.x - f.x, c.enemy.y - f.y) < R.flaqueRayon && damageWorldContact(s, c, R.flaqueDegatsEnnemi)) sansFlaque.add(c.enemy);
  }
  q.flaques = q.flaques.filter(f => f.reste > 0);
  if (!q.flaques.length) delete q.flaques;
}
export const jetMondeTouche = (zone, c, b) => {
  const R = MONDE_QUARTIERS, d = Math.hypot(b.x - c.x, b.y - c.y);
  return d <= R.vapeurPortee && (d < 1e-6 || Math.acos(Math.max(-1, Math.min(1, ((b.x - c.x) * c.dx + (b.y - c.y) * c.dy) / d))) <= R.vapeurDemiAngle) && clearSight(zone, c, b);
};
function stepVapeur(world, s, dt) {
  const q = s.mondeQuartiers, R = MONDE_QUARTIERS, zone = getZone(world, s.zone);
  // Un tir du joueur qui traverse une conduite la perce ; le projectile n'est pas arrêté.
  for (const c of mondeQuartier(world, s.zone)?.conduites ?? []) {
    if (q.jets?.some(j => j.id === c.id) || q.jetsRepos?.some(j => j.id === c.id)) continue;
    if (s.shots.some(b => b.life > 0 && distanceSegment(c, {x: b.x - b.vx * dt, y: b.y - b.vy * dt}, b) < R.conduiteDemi)) {
      (q.jets ??= []).push({id: c.id, reste: R.vapeurDuree});
      signalField(s, "metal", c.x, c.y);
    }
  }
  if (q.jetsRepos) { q.jetsRepos = q.jetsRepos.filter(j => (j.reste -= dt) > 0); if (!q.jetsRepos.length) delete q.jetsRepos; }
  if (!q.jets) return;
  const plan = mondePlan(world);
  for (const j of q.jets) {
    const avant = j.reste, c = plan.conduites.find(k => k.id === j.id);
    j.reste -= dt;
    if (c.zone !== s.zone || !battement(avant, j.reste, R.vapeurIntervalle)) continue;
    const pousser = (b, r) => {
      const d = Math.hypot(b.x - c.x, b.y - c.y), ux = d > 1e-6 ? (b.x - c.x) / d : c.dx, uy = d > 1e-6 ? (b.y - c.y) / d : c.dy;
      const vers = {x: b.x + ux * R.vapeurPoussee, y: b.y + uy * R.vapeurPoussee};
      if (!blocked(zone, vers.x, vers.y, r) && !mondePorteBloque(s, zone, vers.x, vers.y, r) && !mondePorteCoupe(s, zone, b, vers)) Object.assign(b, vers);
    };
    if (s.seat < 0 && s.hp > 0 && jetMondeTouche(zone, c, s.player)) { blesser(s, R.vapeurDegatsJoueur, s.player.x, s.player.y); pousser(s.player, RAYON_JOUEUR); }
    for (const k of [...worldContacts(s)]) {
      const e = k.enemy;
      if (e.zone !== s.zone || e.hp <= 0 || !jetMondeTouche(zone, c, e)) continue;
      if (!damageWorldContact(s, k, R.vapeurDegatsEnnemi)) pousser(e, RAYON_ENNEMI);
    }
  }
  for (const j of q.jets) if (j.reste <= 0) (q.jetsRepos ??= []).push({id: j.id, reste: R.vapeurDelai});
  q.jets = q.jets.filter(j => j.reste > 0);
  if (!q.jets.length) delete q.jets;
}

// Crochet de stepWorld : tenue et réarmement des portes, pression des ennemis, relance du courant.
export function stepMondeQuartiers(world, s, dt) {
  const q = s.mondeQuartiers, R = MONDE_QUARTIERS;
  if (!q) return;
  lier(world, s);
  retenir(world, s);
  morts(world, s);
  if (q.repos.length) q.repos = q.repos.filter(e => (e.reste -= dt) > 0);
  if (q.scellees.length) {
    const plan = mondePlan(world);
    for (const e of [...q.scellees]) {
      const porte = plan.portes.find(p => p.id === e.id);
      e.reste -= dt;
      if (porte.zone === s.zone) {
        const [a, b] = extremites(porte);
        let n = 0;
        for (const {enemy: k} of worldContacts(s)) if (k.zone === s.zone && k.hp > 0 && distanceSegment(k, a, b) <= RAYON_ENNEMI + R.portePressionPortee && ++n >= R.portePressionMax) break;
        if (n) { e.pv -= n * R.portePressionParSeconde * dt; signalField(s, "metal", porte.x, porte.y); }
      }
      if (e.pv <= 0 || e.reste <= 0) ouvrir(s, q, porte, true);
    }
  }
  const g = mondeQuartier(world, s.zone)?.generateur;
  if (g && !q.allumes.includes(s.zone) && s.seat < 0 && Math.hypot(g.x - s.player.x, g.y - s.player.y) <= R.generateurPortee &&
      clearSight(getZone(world, s.zone), s.player, g)) {
    q.relance += dt;
    if (q.relance >= R.generateurDuree) { q.allumes.push(s.zone); q.relance = 0; signalField(s, "power", g.x, g.y); }
  } else q.relance = 0;
  stepFlaques(world, s, dt);
  stepVapeur(world, s, dt);
  stepAppuis(world, s, dt);
}

// ---- Registre ---------------------------------------------------------------------------------------------
// Ce que le registre data/level-monde-quartiers.v144.json doit contenir, lu sur les mondes du jeu.
export function mondeQuartiersRegistre(worlds) {
  return worlds.filter(mondeQuartiersAdmis).map(world => {
    const plan = mondePlan(world);
    return {id: world.id, name: world.name, core: plan.noyau, order: plan.ordre, note: plan.note,
      native_locks: plan.natif.map(([from, to, objective]) => ({from, to, objective})),
      locks: plan.acces.map(a => ({from: a.de, to: a.vers, objective: a.objectif, label: world.objectives[a.objectif].label})),
      zones: plan.zones.map(k => ({id: k.id, name: k.nom, grammar: k.grammaire, core: k.noyau, dark: k.eteint,
        generator: k.generateur ? {name: k.generateur.nom, x: k.generateur.x, y: k.generateur.y} : null,
        doors: k.portes.map(p => ({id: p.id, name: p.nom, x: p.x, y: p.y, axis: p.axe, width: p.largeur})),
        pipes: k.conduites.map(c => ({id: c.id, x: c.x, y: c.y, dx: c.dx, dy: c.dy})),
        strongpoint: k.appui ? {id: k.appui.id, name: k.appui.nom, x: k.appui.x, y: k.appui.y} : null,
        landmarks: k.reperes.map(r => r.nom), added_landmarks: k.reperes.filter(r => r.origine === "v1.44").map(r => ({name: r.nom, x: r.x, y: r.y}))}))};
  });
}

// ---- Dessin BLOCKOUT (vue seulement) ----------------------------------------------------------------------
// `camera` est celle que renvoie drawScene : {x, y, w, h, scale}, en mètres et en pixels par mètre.
// Plaque de quartier, en pixels d'écran : zones du HUD des mondes à éviter (objectif en haut à gauche,
// boutons en haut à droite ; signes vitaux, invite d'action et détecteur occupent le bas).
export const PLAQUE_MONDE = fige({haut: 12, hauteur: 18, gauche: 490, droite: 120, sousHaut: 160});
// Centre et ligne de base de la plaque : en haut, entre l'objectif et les boutons ; si la bande est trop
// étroite pour le texte, centrée sous l'objectif.
export function placerPlaqueMonde(largeur, hauteur, l) {
  const P = PLAQUE_MONDE, g = P.gauche, d = largeur - P.droite;
  return d - g >= l + 16 ? {x: Math.round((g + d) / 2), y: P.haut + 13} : {x: Math.round(largeur / 2), y: P.sousHaut + 13};
}
export const textePlaqueMonde = (fiche, sombre) => "QUARTIER · " + GRAMMAIRES_MONDE[fiche.grammaire] + (fiche.noyau ? " · noyau" : "") + (sombre ? " · hors tension" : "") + " · BLOCKOUT";
// Porte à sceller (BLOCKOUT) : deux montants ; vantaux rentrés et seuil pointillé si elle est ouverte, vantail
// plein à traverses si elle est scellée, vantaux gris pendant le réarmement.
function dessinerPorte(ctx, ax, ay, bx, by, scellee, repos, style, cle) {
  const L = Math.hypot(bx - ax, by - ay), couleur = scellee ? "#f0b040" : repos ? "#8a9391" : "#d8c460";
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax));
  // v1.70 : cadre et battants générés, ouverture lissée ; un battant en réarmement reste grisé.
  ctx.save(); ctx.translate(L / 2, 0); const k = ouvertureV170(cle, !scellee), image = dessinerPorteV170(ctx, style, L, k, 16); if (image) voyantsPorte(ctx, L, k, (globalThis.performance?.now?.() ?? 0) / 1000); ctx.restore();
  if (image) { if (repos && !scellee) { ctx.fillStyle = "#8a939155"; ctx.fillRect(0, -4, L, 8); } ctx.restore(); return; }
  ctx.fillStyle = "#101a1caa"; ctx.fillRect(0, -3, L, 6);
  ctx.strokeStyle = couleur;
  if (scellee) {
    ctx.fillStyle = "#7a5520"; ctx.fillRect(0, -6, L, 12);
    ctx.lineWidth = 2; ctx.strokeRect(0, -6, L, 12);
    ctx.fillStyle = couleur; for (let n = 1; n < 4; n++) ctx.fillRect(L * n / 4 - 1, -6, 2, 12);
  } else {
    const v = Math.min(L * .2, 22);
    ctx.fillStyle = repos ? "#4a5352" : "#7d6f34"; ctx.fillRect(0, -4, v, 8); ctx.fillRect(L - v, -4, v, 8);
    ctx.lineWidth = 1; ctx.strokeRect(0, -4, v, 8); ctx.strokeRect(L - v, -4, v, 8);
    ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(v, 0); ctx.lineTo(L - v, 0); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.fillStyle = "#1a2426"; ctx.lineWidth = 2;
  for (const m of [0, L]) { ctx.fillRect(m - 5, -9, 10, 18); ctx.strokeRect(m - 5, -9, 10, 18); }
  ctx.restore();
}
export function dessinerMondeQuartiers(ctx, camera, world, s, largeur, hauteur) {
  const q = s?.mondeQuartiers, fiche = q && camera && mondeQuartier(world, s.zone);
  if (!fiche) return;
  const R = MONDE_QUARTIERS, e = camera.scale, sy = camera.verticalScale??1, X = x => (x - camera.x) * e, Y = y => (y - camera.y) * e*sy;
  ctx.save();
  ctx.font = "11px monospace"; ctx.textBaseline = "alphabetic";
  const plaque = (texte, x, y, couleur = "#e8e2c4") => {
    const l = ctx.measureText(texte).width;
    ctx.fillStyle = "#101a1ce0"; ctx.fillRect(x - l / 2 - 3, y - 10, l + 6, 14);
    ctx.fillStyle = couleur; ctx.fillText(texte, x - l / 2, y);
  };
  const dessus = []; // états des portes et du tableau : écrits après le voile d'une zone éteinte, donc lisibles
  for (const r of fiche.reperes) if (r.origine === "v1.44") {
    ctx.strokeStyle = "#c9b458"; ctx.lineWidth = 1; ctx.strokeRect(X(r.x) - 4, Y(r.y) - 4, 8, 8);
    plaque(r.nom, X(r.x), Y(r.y) - 9);
  }
  for (const porte of fiche.portes) {
    const [a, b] = extremites(porte), scellee = q.scellees.find(k => k.id === porte.id), repos = q.repos.find(k => k.id === porte.id);
    dessinerPorte(ctx, X(a.x), Y(a.y), X(b.x), Y(b.y), scellee, repos, /^nostromo/.test(s.zone) ? "nostromo" : /^fury/.test(s.zone) ? "fiorina" : "quartier", "m" + porte.id);
    if (scellee) {
      const l = 44, x = X(porte.x) - l / 2, y = Y(porte.y) + 9;
      ctx.fillStyle = "#101a1ce0"; ctx.fillRect(x - 1, y - 1, l + 2, 6);
      ctx.fillStyle = "#e0a03c"; ctx.fillRect(x, y, l * Math.max(0, scellee.pv) / R.portePv, 4);
      dessus.push(() => plaque("PORTE SCELLÉE · " + Math.ceil(scellee.reste) + " s", X(porte.x), Y(porte.y) - 14, "#f0c070"));
    } else if (repos) dessus.push(() => plaque("PORTE · RÉARMEMENT · " + Math.ceil(repos.reste) + " s", X(porte.x), Y(porte.y) - 14, "#c4ccc9"));
    else dessus.push(() => plaque("PORTE", X(porte.x), Y(porte.y) - 14, "#e8dc9c"));
  }
  // Flaques d'acide (BLOCKOUT) : disque aplati vert, bord clair. Conduites : boîtier contre le mur ; jet : cône pâle
  // qui cache ce qu'il recouvre.
  for (const f of q.flaques ?? []) if (f.zone === s.zone) {
    // v1.73 : nappe ombrée et fumerolles ; l'ellipse garde la limite de la zone de danger.
    const r = R.flaqueRayon * e, g = f.x * 7 + f.y, fin = Math.min(1, f.reste / 2), nappe = dessinerNappe(ctx, "acide", X(f.x), Y(f.y), r * Math.min(1, .45 + (R.flaqueDuree - f.reste) * 1.4), s.time ?? 0, g, .25 + .75 * fin, .8 * sy);
    if (nappe) fumerolles(ctx, X(f.x), Y(f.y), r, s.time ?? 0, g, fin);
    ctx.fillStyle = nappe ? "rgba(150,210,60,0.12)" : "rgba(150,210,60,0.5)"; ctx.strokeStyle = "#d6f08a"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(X(f.x), Y(f.y), R.flaqueRayon * e, R.flaqueRayon * e * 0.8*sy, 0, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
    dessus.push(() => plaque("ACIDE · " + Math.ceil(f.reste) + " s", X(f.x), Y(f.y) + 4, "#d6f08a"));
  }
  for (const c of fiche.conduites) {
    const jet = q.jets?.find(k => k.id === c.id), repos = q.jetsRepos?.find(k => k.id === c.id), x = X(c.x), y = Y(c.y), l = c.dx ? 8 : 20, h = c.dx ? 20 : 8;
    ctx.fillStyle = "#2a3336"; ctx.fillRect(x - l / 2, y - h / 2, l, h);
    ctx.strokeStyle = jet ? "#f4f8fa" : repos ? "#8a9391" : "#9fd0dc"; ctx.lineWidth = 2; ctx.strokeRect(x - l / 2, y - h / 2, l, h);
    if (jet) {
      const angle = Math.atan2(c.dy, c.dx);
      ctx.fillStyle = "rgba(226,234,238,0.8)";
      if(sy===1){ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,R.vapeurPortee*e,angle-R.vapeurDemiAngle,angle+R.vapeurDemiAngle);ctx.closePath();ctx.fill();}
      else {ctx.save();ctx.translate(x,y);ctx.scale(1,sy);
        ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R.vapeurPortee*e,angle-R.vapeurDemiAngle,angle+R.vapeurDemiAngle);ctx.closePath();ctx.fill();ctx.restore();}
    }
    dessus.push(() => plaque(jet ? "VAPEUR · " + Math.ceil(jet.reste) + " s" : repos ? "CONDUITE · PRESSION " + Math.ceil(repos.reste) + " s" : "CONDUITE", x, y - 14, jet ? "#f4f8fa" : "#bfe2ea"));
  }
  // (g) Point d'appui (BLOCKOUT) : salle cadrée autour du lieu nommé, socle carré, canon orienté, trait du
  // dernier tir ; libellé écrit après le voile.
  const a = fiche.appui;
  if (a && Number.isFinite(a.x)) {
    const etat = q.appuis?.find(k => k.id === a.id), sert = etat && appuiEnService(etat), x = X(a.x), y = Y(a.y), c = sert ? "#7fe0ff" : etat ? "#8a9391" : "#c9b458";
    if (sert) {
      ctx.strokeStyle = "rgba(127,224,255,0.25)"; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.ellipse(x, y, R.appuiPortee * e, R.appuiPortee * e * sy, 0, 0, 2 * Math.PI); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.strokeRect(x - 26, y - 20, 52, 40);
    ctx.fillStyle = "#1d2a30"; ctx.fillRect(x - 7, y - 7, 14, 14);
    ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.strokeRect(x - 7, y - 7, 14, 14);
    const cap = etat?.cap ?? 0;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(cap) * 13, y + Math.sin(cap) * 13 * sy); ctx.stroke();
    const tir = etat && tirsAppui.get(etat);
    if (sert && tir && tir.age < 0.12) { ctx.strokeStyle = "#fff2a8"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X(tir.x), Y(tir.y)); ctx.stroke(); }
    dessus.push(() => plaque(sert ? "POINT D'APPUI · " + a.nom + " · " + Math.ceil(etat.reste) + " s · " + etat.munitions + " tirs"
      : etat ? "POINT D'APPUI · " + a.nom + " · épuisé" : "POINT D'APPUI · " + a.nom + (appuisActifs ? " · E pour activer" : ""), x, y - 24, c));
  }
  const g = fiche.generateur;
  if (g) {
    const allume = q.allumes.includes(s.zone), x = X(g.x), y = Y(g.y);
    ctx.fillStyle = allume ? "#2f5d3a" : "#3a3320"; ctx.fillRect(x - 9, y - 9, 18, 18);
    ctx.strokeStyle = allume ? "#8fe0a0" : "#e0c060"; ctx.lineWidth = 2; ctx.strokeRect(x - 9, y - 9, 18, 18);
    if (!allume && q.relance > 0) { ctx.beginPath(); ctx.arc(x, y, 14, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * q.relance / R.generateurDuree); ctx.stroke(); }
    dessus.push(() => plaque(allume ? g.nom + " · sous tension" : g.nom + " · hors tension", x, y - 15, allume ? "#a8e8b4" : "#f4e6a0"));
  }
  const sombre = mondeObscur(world, s);
  // v1.72 : carte de lumière en lumens (lumiere-v172.mjs). Zone éteinte : même voile qu'avant (obscurVoile) ;
  // intérieur sous tension : pénombre légère. La lampe du joueur garde au moins l'ancien disque lisible.
  const zoneVue = getZone(world, s.zone);
  const ombre = sombre ? R.obscurVoile : zoneVue && !zoneVue.exterior ? OMBRE_INTERIEUR : 0;
  if (ombre && !dessinerCarteLumiere(ctx, largeur, hauteur, {X, Y, e, sy}, ombre,
    [...lampeJoueur(s.player), ...sourcesDeZone(zoneVue), ...(g && q.allumes.includes(s.zone) ? [{x: g.x, y: g.y, lumens: 500, couleur: "#9dffb0"}] : [])],
    opaciteZone(zoneVue)) && sombre) {
    // Secours sans toile hors écran : voile hors d'un disque autour du joueur, comme avant v1.72.
    ctx.fillStyle = `rgba(2,6,8,${R.obscurVoile})`;
    ctx.beginPath(); ctx.rect(0, 0, largeur, hauteur);
    if(sy===1)ctx.arc(X(s.player.x), Y(s.player.y), R.obscurRayon * e, 0, 2 * Math.PI, true);
    else ctx.ellipse(X(s.player.x), Y(s.player.y), R.obscurRayon * e, R.obscurRayon * e*sy, 0, 0, 2 * Math.PI, true);
    ctx.fill("evenodd");
  }
  for (const ecrire of dessus) ecrire();
  ctx.font = "bold 12px monospace";
  const texte = textePlaqueMonde(fiche, sombre), l = ctx.measureText(texte).width, o = placerPlaqueMonde(largeur, hauteur, l);
  ctx.fillStyle = "#080d10eb"; ctx.fillRect(o.x - l / 2 - 10, o.y - 13, l + 20, PLAQUE_MONDE.hauteur);
  ctx.fillStyle = "#ffcf7a"; ctx.fillRect(o.x - l / 2 - 10, o.y - 13, 3, PLAQUE_MONDE.hauteur);
  ctx.fillStyle = "#f4efd8"; ctx.fillText(texte, o.x - l / 2, o.y);
  ctx.restore();
}
