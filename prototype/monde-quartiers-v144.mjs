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
// Déterminisme : aucun tirage. Le module n'utilise ni générateur aléatoire ni horloge réelle.
import {blocked, clearSight, getZone} from "./world-engine.mjs";
import {signalField} from "./field-cues.mjs";

const fige = Object.freeze;

// ---- Règles chiffrées (source : data/level-terrain.v144.json) ------------------------------------------
export const MONDE_QUARTIERS = fige({
  revision: 1, status: "PROVISOIRE", visual: "BLOCKOUT",
  metresParPixel: 0.048, pasParSeconde: 60,
  // Recopie des valeurs sources, dans leurs unités d'origine (pixels, pas, points).
  source: fige({gestePortee: 56, portePv: 480, portePressionMax: 3, portePressionPortee: 14, porteTenueTicks: 1800, porteDelaiTicks: 600,
    porteLargeurMax: 5, obscurRayon: 150, obscurVoile: 0.72, generateurTicks: 180, generateurPortee: 56}),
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
  generateurPortee: 56 * 0.048      // 2,688 m
});
export const GRAMMAIRES_MONDE = fige({bloc: "Bloc de vie", exterieur: "Extérieur", dedale: "Dédale industriel", ruche: "Ruche", epave: "Épave"});
const RAYON_JOUEUR = 0.43, RAYON_ENNEMI = 0.32; // rayons de collision du moteur des mondes

// ---- Zones : grammaire, lumière, portes, repères ajoutés ------------------------------------------------
// porte : [id, nom, x, y, axe, largeur] ; axe "h" = battant horizontal (on traverse du nord au sud),
// axe "v" = battant vertical. La largeur est celle du passage, mesurée de mur à mur sur le plan.
// generateur : [x, y, nom]. repere : [x, y, nom] (ajout v1.44, dessiné en BLOCKOUT).
const z = (grammaire, extra = {}) => fige({grammaire, eteint: false, generateur: null, portes: fige([]), reperes: fige([]), ...extra});
const ZONES = fige({
  // Hadley's Hope (expédition, Survie d'expédition et campagne) : les portes y sont déjà celles du
  // module de défense (verrous posés sur les accès), le courant celui du réseau de la colonie.
  "lv426": z("exterieur"), "traffic": z("bloc"), "block-a": z("bloc"), "block-b": z("bloc"), "block-c": z("bloc"),
  "block-d": z("bloc"), "block-e": z("bloc"), "operations": z("bloc"), "post": z("bloc"), "casino": z("bloc"),
  "billy": z("bloc", {reperes: fige([fige([9.5, 5, "Comptoir"]), fige([9.5, 13, "Salle du fond"])])}),
  "service": z("dedale"), "processor": z("dedale"),
  "hive": z("ruche", {eteint: true}),
  "derelict-entry": z("epave", {eteint: true}), "pilot": z("epave", {eteint: true}), "eggs": z("epave", {eteint: true}),
  // Fiorina 161
  "fury-coast": z("exterieur"), "fury-yard": z("exterieur"), "fury-ward": z("bloc"),
  "fury-foundry": z("dedale", {eteint: true, generateur: fige([40, 25, "Tableau de la fonderie"])}),
  // Planète 4
  "p4-valley": z("exterieur"), "p4-city": z("exterieur"), "p4-wreck": z("epave", {eteint: true}), "p4-cathedral": z("bloc"),
  // USCSS Nostromo
  "nostromo-a": z("bloc", {portes: fige([
    fige(["nostromo-a-1", "Porte de l’hypersommeil", 16, 26, "v", 4]),
    fige(["nostromo-a-2", "Porte ouest de l’infirmerie", 33.5, 36, "h", 3]),
    fige(["nostromo-a-3", "Porte est de l’infirmerie", 48, 33, "h", 4])])}),
  "nostromo-b": z("dedale", {portes: fige([
    fige(["nostromo-b-1", "Porte de l’échelle", 10, 20, "h", 4]),
    fige(["nostromo-b-2", "Porte de l’atelier", 38.5, 28, "h", 5]),
    fige(["nostromo-b-3", "Porte de la réserve", 59, 20, "h", 4])])}),
  "nostromo-c": z("dedale", {eteint: true, generateur: fige([43, 11, "Tableau des machines"]), portes: fige([
    fige(["nostromo-c-1", "Porte des machines", 31, 21, "h", 4]),
    fige(["nostromo-c-2", "Porte du puits", 54.5, 35, "h", 5]),
    fige(["nostromo-c-3", "Porte du sas de la navette", 69.5, 36, "h", 5])])}),
  "nostromo-shuttle": z("bloc"),
  // Sévastopol
  "sev-transit": z("bloc", {portes: fige([
    fige(["sev-transit-1", "Porte ouest des quais", 15, 24, "h", 4]),
    fige(["sev-transit-2", "Porte nord de la salle d’attente", 41.5, 17, "h", 5]),
    fige(["sev-transit-3", "Porte sud de la salle d’attente", 41.5, 30, "h", 5])])}),
  "sev-med": z("bloc", {portes: fige([
    fige(["sev-med-1", "Porte nord des soins", 24, 18, "h", 4]),
    fige(["sev-med-2", "Porte sud des soins", 24, 33, "h", 4]),
    fige(["sev-med-3", "Porte de la morgue", 64, 40, "h", 4])])}),
  "sev-synth": z("dedale", {eteint: true, generateur: fige([72, 21, "Tableau de production"]), portes: fige([
    fige(["sev-synth-1", "Porte de l’accès de service", 18, 25.5, "v", 5]),
    fige(["sev-synth-2", "Porte nord de l’usine", 61.5, 14, "h", 5]),
    fige(["sev-synth-3", "Porte de l’administration", 72.5, 36, "h", 5])])}),
  // LV-223 : la chambre des ampoules reste éclairée (salle d'apparat du plan), à confirmer.
  "prom-airlock": z("bloc"), "prom-basin": z("exterieur"), "prom-gallery": z("epave", {eteint: true}), "prom-chamber": z("epave"),
  // USM Auriga et Betty : accès déjà verrouillés par objectif dans le plan d'origine.
  "auriga-lab": z("bloc"), "auriga-ward": z("bloc"), "auriga-galley": z("bloc"), "auriga-dock": z("dedale"),
  "betty-cargo": z("bloc"), "betty-cockpit": z("bloc"),
  // Station Renaissance : idem.
  "renaissance-cryo": z("dedale"), "renaissance-passage": z("bloc"), "renaissance-lift": z("dedale"),
  // Campagne « Après » : le pont du hangar emprunte la grammaire « extérieur », faute de grammaire de grand hall.
  "apres-hadley": z("exterieur"), "apres-derelict": z("epave", {eteint: true}), "apres-sulaco": z("exterieur"),
  "apres-cryo": z("bloc", {eteint: true, generateur: fige([30, 98, "Tableau de la baie"])})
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
        reperes: [...(zone.landmarks ?? []).map(l => ({x: l.x, y: l.y, nom: l.label, origine: "plan"})), ...d.reperes.map(([x, y, nom]) => ({x, y, nom, origine: "v1.44"}))]};
    })
  };
  plan.portes = plan.zones.flatMap(q => q.portes);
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
  for (const q of plan.zones) {
    const zone = getZone(world, q.id);
    if (!zone) { raisons.push(q.id + " : zone inconnue"); continue; }
    if (!Object.hasOwn(GRAMMAIRES_MONDE, q.grammaire)) raisons.push(q.id + " : grammaire inconnue");
    if (q.reperes.length < 2) raisons.push(q.id + " : moins de deux repères nommés");
    for (const r of q.reperes) if (!r.nom || !(r.x >= 0 && r.y >= 0 && r.x <= zone.w && r.y <= zone.h)) raisons.push(q.id + " : repère hors de la zone");
    for (const r of q.reperes) if (r.origine === "v1.44" && blocked(zone, r.x, r.y, RAYON_JOUEUR)) raisons.push(q.id + " : repère ajouté dans un mur");
    if (q.grammaire === "ruche" && (!q.eteint || q.portes.length || q.generateur)) raisons.push(q.id + " : la ruche est éteinte, sans porte ni générateur");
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
  if (plan.portes.length !== ids.size) raisons.push("portes : liste incohérente");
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
let actif = false;
const mondes = new WeakMap(); // état → monde
// La vue allume le plan en quartiers ; les simulations et les tests ne l'allument jamais par défaut.
export const activerMondeQuartiers = reglage => { actif = reglage === true; };
export const mondeQuartiersParDefaut = () => actif;
export function activerMondeQuartiersVue(query = null) {
  activerMondeQuartiers(query?.get?.("quartiers") !== "0");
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
  if (!plan || !propre(q, ["revision", "scellees", "repos", "allumes", "relance"]) || q.revision !== R.revision ||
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
      s.enemies.some(e => e.zone === s.zone && e.hp > 0 && distanceSegment(e, a, b) < RAYON_ENNEMI + 0.05)) return "Passage occupé : la porte ne peut pas se fermer.";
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
  const porte = mondePlan(world).portes.find(p => p.id === action.id && p.zone === s.zone);
  if (!porte) return "";
  if (q.scellees.some(e => e.id === porte.id)) { ouvrir(s, q, porte, true); return porte.nom + " rouverte."; }
  const refus = scellementMondeRefus(world, s, porte);
  if (refus) return refus;
  q.scellees.push({id: porte.id, pv: MONDE_QUARTIERS.portePv, reste: MONDE_QUARTIERS.porteTenue});
  signalField(s, "door", porte.x, porte.y);
  return porte.nom + " scellée. Elle tiendra " + MONDE_QUARTIERS.porteTenue + " s au plus.";
}

// Crochet de stepWorld : tenue et réarmement des portes, pression des ennemis, relance du courant.
export function stepMondeQuartiers(world, s, dt) {
  const q = s.mondeQuartiers, R = MONDE_QUARTIERS;
  if (!q) return;
  lier(world, s);
  if (q.repos.length) q.repos = q.repos.filter(e => (e.reste -= dt) > 0);
  if (q.scellees.length) {
    const plan = mondePlan(world);
    for (const e of [...q.scellees]) {
      const porte = plan.portes.find(p => p.id === e.id);
      e.reste -= dt;
      if (porte.zone === s.zone) {
        const [a, b] = extremites(porte);
        let n = 0;
        for (const k of s.enemies) if (k.zone === s.zone && k.hp > 0 && distanceSegment(k, a, b) <= RAYON_ENNEMI + R.portePressionPortee && ++n >= R.portePressionMax) break;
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
function dessinerPorte(ctx, ax, ay, bx, by, scellee, repos) {
  const L = Math.hypot(bx - ax, by - ay), couleur = scellee ? "#f0b040" : repos ? "#8a9391" : "#d8c460";
  ctx.save(); ctx.translate(ax, ay); ctx.rotate(Math.atan2(by - ay, bx - ax));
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
  const R = MONDE_QUARTIERS, e = camera.scale, X = x => (x - camera.x) * e, Y = y => (y - camera.y) * e;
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
    dessinerPorte(ctx, X(a.x), Y(a.y), X(b.x), Y(b.y), scellee, repos);
    if (scellee) {
      const l = 44, x = X(porte.x) - l / 2, y = Y(porte.y) + 9;
      ctx.fillStyle = "#101a1ce0"; ctx.fillRect(x - 1, y - 1, l + 2, 6);
      ctx.fillStyle = "#e0a03c"; ctx.fillRect(x, y, l * Math.max(0, scellee.pv) / R.portePv, 4);
      dessus.push(() => plaque("PORTE SCELLÉE · " + Math.ceil(scellee.reste) + " s", X(porte.x), Y(porte.y) - 14, "#f0c070"));
    } else if (repos) dessus.push(() => plaque("PORTE · RÉARMEMENT · " + Math.ceil(repos.reste) + " s", X(porte.x), Y(porte.y) - 14, "#c4ccc9"));
    else dessus.push(() => plaque("PORTE", X(porte.x), Y(porte.y) - 14, "#e8dc9c"));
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
  if (sombre) {
    // Zone éteinte : voile hors d'un disque autour du joueur. Effet de vue seulement.
    ctx.fillStyle = `rgba(2,6,8,${R.obscurVoile})`;
    ctx.beginPath(); ctx.rect(0, 0, largeur, hauteur);
    ctx.arc(X(s.player.x), Y(s.player.y), R.obscurRayon * e, 0, 2 * Math.PI, true);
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
