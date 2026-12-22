// v1.44 — Survie sur le Derelict, en quartiers (bible 181, décisions 57 à 60 ; §3 pour la grammaire « épave »,
// §4 pour l'ouverture, §5 pour le terrain, §7 pour les contraintes).
//
// Le LIEU vient des films (F79 ; LV-426, la lune de F86). Le PLAN intérieur détaillé et la Survie elle-même sont
// des créations du jeu (ORI) : plans ORIGINAUX, qui suivent la fonction des lieux (on se pose, on approche, on
// entre, on trouve le poste de pilotage, on descend dans la soute), jamais un plan publié, un décor ou un site.
// Aucun dialogue n'est cité. Toute correspondance précise avec une œuvre reste « à vérifier ».
//
// Cinq quartiers sur la grille de 128 × 88 cases du plan en quartiers, dans l'ordre d'ouverture :
//   plateau rocheux et point de pose (noyau, extérieur, éclairé)
//   → abords de l'épave (extérieur)
//   → entrée et galeries (épave : salles ovales reliées par des boyaux courbes)
//   → salle du pilote (épave : couloir annulaire, et une grande salle à passage unique, bible 181 §7)
//   → soute aux œufs, sous la galerie (épave, avec des éléments de ruche : colonnes de résine, brèches nombreuses)
//
// Contrat : cette Survie n'est PAS un nouveau contrat. Elle habille le contrat « mission_survival » (la Survie de
// LV-426) d'un autre plan, comme une carte sans fin enrobe une Survie de film : même horde (œufs, parasites,
// guerriers et le reste de la horde de LV-426), même durée, mêmes vagues, même extraction. Aucun chiffre de règle
// n'est créé ici ; les seuls chiffres nouveaux sont des tailles et des positions de plan.
//
// Terrain utilisable (bible 181 §5), choix justifiés :
//   - aucune porte à sceller : ni l'extérieur ni une épave non humaine n'ont de portes de colonie ;
//   - aucun générateur : la bible l'interdit dans l'épave ; ses trois quartiers restent éteints toute la partie ;
//   - aucune conduite de vapeur : réservée au dédale industriel ;
//   - cuves inflammables : au point de pose seulement (matériel débarqué), aucune dans l'épave ni à ses abords ;
//   - point d'appui : le point de pose, avec un socle de sentinelle (matériel humain), aucun dans l'épave ;
//   - bouches : fissures du plateau et brèches de la coque ; elles suivent la règle commune des bouches ;
//   - flaques d'acide : règle commune de terrain-v144.mjs (laissées par certains ennemis tués), rien à poser.
//
// Ouverture : aux minutes de la Survie de Hadley (4:00, 10:00, 16:00, 22:00 ; moitié en Survie de quinze
// minutes), annoncée 30 s avant, ou plus tôt en restant 3 s près d'une commande de sas. Les deux puits de la
// soute partent de la galerie : la soute peut donc s'ouvrir avant la salle du pilote. Aucun quartier ne se referme.
//
// Déterminisme : générateur dérivé de la graine, propre au plan ; le générateur de la partie n'est ni lu ni
// modifié. Essais bornés, puis repli déterministe. Les ancres ne dépendent pas de la graine.
//
// Activation : option de création `quartiersDerelict` (la vue l'active par activerQuartiersDerelictVue quand
// l'adresse porte `&lieu=derelict`). Sans elle, rien ne change : parties de référence, Hadley, défi quotidien.
// L'état porte `lieu: "derelict"` : une sauvegarde de Hadley n'a pas ce champ et reste une sauvegarde de Hadley.
//
// TOUTES LES VALEURS SONT PROVISOIRES (jamais jouées, jamais mesurées). Visuel BLOCKOUT : aplats par grammaire,
// silhouettes simples ; le siège du pilote est un bloc plein, l'épave emprunte l'habillage « ruche ».
// Registre : data/level-quartiers-derelict.v144.json.
import {GRILLE_QUARTIERS} from "./grille-v144.mjs";
import {QUARTIERS, atelierDePlan, generateur, quartiersGraine, grilleDuPlan, validerPlan, sortiesDeSalle, etatsAtteignables, etendreQuartiers, ouvertureTick} from "./quartiers-v144.mjs";
import {FORMES} from "./quartiers-cartes-v144.mjs";
import {terrainOuvrirQuartier} from "./terrain-v144.mjs";
import {remanier, revisionPlan, revisionAdmise} from "./remaniement-v175.mjs"; // v1.75 : plans remaniés (révision 2)
import {FRAMES} from "./mission-frame.mjs";
import {habillageDuPilote, libelleMonde} from "./quartiers-art-v144.mjs";

const TILE = 32, TICK = 60, {COLS, ROWS} = GRILLE_QUARTIERS;
const centre = ([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const geler = v => { if (v && typeof v === "object" && !Object.isFrozen(v) && !ArrayBuffer.isView(v)) { Object.values(v).forEach(geler); Object.freeze(v); } return v; };

export const DERELICT_MISSION = "mission_survival"; // contrat habillé : la Survie de LV-426
export const DERELICT_LIEU = "derelict";
export const DERELICT_CONTRAT_ID = "mission_survival_derelict"; // contrat distinct (derelict-formes-v144.mjs) : enrobe DERELICT_MISSION
export const DERELICT_CANAL = "LV-426 / Derelict · Survie"; // bandeau du HUD : nomme le lieu
// Bandeau du canal en partie (#field-channel) : le lieu, puis le cadre « Création du jeu » (mission-frame.mjs).
// Seul affichage du cadre pendant la partie ; le résumé #assignment-summary n'est visible qu'au briefing.
export const DERELICT_CANAL_CADRE = DERELICT_CANAL + " · " + FRAMES.creation.label;

export const QUARTIERS_DERELICT = Object.freeze({
  status: "PROVISOIRE",
  visual: "BLOCKOUT",
  revision: 1,
  cols: COLS, rows: ROWS, tile: TILE,               // grille du plan en quartiers (grille-v144.mjs)
  minutes: QUARTIERS.minutes,                       // minutes de Hadley, dans l'ordre des quartiers
  annonceSecondes: QUARTIERS.annonceSecondes,
  commandeSecondes: QUARTIERS.commandeSecondes,
  commandePortee: QUARTIERS.commandePortee,
  essais: QUARTIERS.essais,
  casiers: QUARTIERS.casiers,                       // casiers à butin par quartier : ceux de Hadley
  largeurPorte: QUARTIERS.largeurPorte
});

// ---- Le plan, en données (tailles et positions : seuls chiffres nouveaux) --------------------------------
// `art` : habillage propre au lieu (quartiers-art-v144.mjs) : roche à nu dehors, coque de l'épave dedans.
const DEFS = geler([
  {id: "plateau", nom: "Plateau rocheux et point de pose", grammaire: "exterieur", art: "roche", cases: [3, 3, 26, 82], obstacles: [7, 4], bouches: 3, cuves: 2},
  {id: "abords", nom: "Abords de l’épave", grammaire: "exterieur", art: "roche", cases: [32, 3, 30, 82], obstacles: [8, 4], bouches: 3, cuves: 0},
  {id: "galeries", nom: "Entrée et galeries", grammaire: "epave", art: "coque", cases: [65, 3, 34, 46], bouches: 3},
  {id: "pilote", nom: "Salle du pilote", grammaire: "epave", art: "coque", cases: [102, 3, 23, 46], bouches: 2},
  {id: "soute", nom: "Soute aux œufs", grammaire: "epave", art: "coque", cases: [65, 52, 60, 33], bouches: 4, colonnes: [5, 4], oeufs: 15} // oeufs : chiffre de plan, provisoire, jamais joué (décision 66)
]);
// Sas : trois cases, dans la bande de mur de trois cases entre deux quartiers ; commande du côté déjà ouvert,
// deux cases avant le sas. À l'extérieur, un « sas » est un passage entre deux crêtes ; dans la coque, une brèche.
const SAS = geler([
  {quartier: 1, cases: [29, 20, 3, 3], commande: [27, 21]},
  {quartier: 1, cases: [29, 62, 3, 3], commande: [27, 63]},
  {quartier: 2, cases: [62, 12, 3, 3], commande: [60, 13]},
  {quartier: 2, cases: [62, 36, 3, 3], commande: [60, 37]},
  {quartier: 3, cases: [99, 10, 3, 3], commande: [97, 11]},
  {quartier: 3, cases: [99, 38, 3, 3], commande: [97, 39]},
  {quartier: 4, cases: [72, 49, 3, 3], commande: [73, 47]},   // puits ouest, depuis la galerie
  {quartier: 4, cases: [90, 49, 3, 3], commande: [91, 47]}    // puits est, depuis la galerie
]);
// Ancres. Relais : hors du HUD à l'écran de départ (bible 181 §19, défaut 4), à 14 cases de marche du départ
// (15 avant, en [9, 34]). Extraction : dans le rectangle du point de pose, comme le registre l'annonce (§23).
const DEPART = [15, 43], RELAIS = [26, 46], SORTIE = [17, 45];
const APPUI = geler({id: "point_de_pose", nom: "Point de pose", x: 12, y: 40, w: 7, h: 7, socle: [13, 43], quartier: "plateau"});
// Salles ovales [cx, cy, rx, ry] ; la graine élargit certaines d'une case.
const GALERIES = geler({entreeNord: [72, 13, 5, 4], entreeSud: [72, 37, 5, 4], grande: [84, 25, 7, 6], nord: [92, 11, 4, 3], sud: [92, 39, 4, 3]});
const PILOTE = geler({salle: [114, 25, 6, 8], siege: [113, 24, 3, 3], seuil: [105, 24, 3, 3],
  anneau: [[103, 11], [107, 5], [119, 5], [123, 11], [123, 39], [119, 45], [107, 45], [103, 39], [103, 11]]});
const SOUTE = geler({palierOuest: [73, 58, 5, 4], palierEst: [91, 58, 5, 4], grande: [102, 72, 15, 9], couvoir: [74, 75, 6, 6], alcove: [119, 58, 4, 4]});

// Décision 65 : le contrat propre (DERELICT_CONTRAT_ID) porte toujours ce plan ; l'habillage de mission_survival le
// porte seulement avec l'option de création (adresse &lieu=derelict).
export const derelictMissionAdmise = missionId => missionId === DERELICT_MISSION || missionId === DERELICT_CONTRAT_ID;
// Décision 70 : le défi quotidien du contrat propre porte ce plan ; l'habillage de mission_survival, jamais.
export const quartiersDerelictAdmis = (missionId, rules) => missionId === DERELICT_CONTRAT_ID || (derelictMissionAdmise(missionId) && !rules?.daily);

// Fiche du lieu pour le registre et les tests.
export function derelictFiche() {
  return {id: DERELICT_LIEU, lieu: "Derelict", film: "F79", contrat: DERELICT_MISSION, cols: COLS, rows: ROWS,
    depart: [...DEPART], relais: [...RELAIS], sortie: [...SORTIE], sortieQuartier: DEFS[0].id,
    quartiers: DEFS.map(q => ({id: q.id, nom: q.nom, grammaire: q.grammaire, art: q.art, cases: [...q.cases], eteint: q.grammaire === "epave"})),
    sas: SAS.map(a => ({ouvre: DEFS[a.quartier].id, cases: [...a.cases], commande: [...a.commande]})),
    appui: {...APPUI, socle: [...APPUI.socle]},
    formes: {galeries: GALERIES, pilote: PILOTE, soute: SOUTE},
    oeufs: {quartier: DEFS[4].id, type: "egg", nombre: DEFS[4].oeufs, salles: ["couvoir", "grande"], loinDesPuits: OEUFS_LOIN_DES_PUITS, arriveesPuits: DERELICT_ARRIVEES_PUITS.map(a => [...a])},
    ouvertures: {survieMinutes: [...QUARTIERS_DERELICT.minutes]}};
}

// ---- Construction ----------------------------------------------------------------------------------------
function construire(tirer) {
  const prises = [DEPART, RELAIS, SORTIE, APPUI.socle, [PILOTE.seuil[0] + 1, PILOTE.seuil[1] + 1],
    ...SAS.flatMap(a => { const [x, y] = a.cases; return [a.commande, ...(a.quartier === 4 ? [[x + 1, y - 1], [x + 1, y + 3]] : [[x - 1, y + 1], [x + 3, y + 1]])]; })].map(t => [...t]);
  const A = atelierDePlan(tirer, COLS, ROWS, DEFS, prises), {G, ent} = A;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  // Outils de l'épave. Tout reste dans le rectangle du quartier `k`.
  const tampon = (k, x, y) => { const [rx, ry, rw, rh] = DEFS[k].cases; A.creuser(k, borne(x, rx + 1, rx + rw - 2) - 1, borne(y, ry + 1, ry + rh - 2) - 1, 3, 3); };
  const ovale = (k, [cx, cy, rx, ry], salle = true) => {
    for (let j = -ry; j <= ry; j++) { const d = Math.max(1, Math.round(rx * Math.sqrt(1 - j * j / (ry * ry)))); A.creuser(k, cx - d, cy + j, 2 * d + 1, 1); }
    const boite = {quartier: k, x: cx - rx, y: cy - ry, w: 2 * rx + 1, h: 2 * ry + 1};
    if (salle) A.salles.push(boite);
    return boite;
  };
  // Boyau courbe de trois cases : arc de Bézier entre deux points, bombé de `fleche` cases sur le côté.
  const boyau = (k, [ax, ay], [bx, by], fleche = 0) => {
    const l = Math.hypot(bx - ax, by - ay) || 1, mx = (ax + bx) / 2 - (by - ay) / l * fleche, my = (ay + by) / 2 + (bx - ax) / l * fleche, n = 2 * (Math.abs(bx - ax) + Math.abs(by - ay)) + 2;
    let x = ax, y = ay, pas = 0;
    tampon(k, x, y);
    for (let e = 1; e <= n; e++) {
      const t = e / n, u = 1 - t, tx = Math.round(u * u * ax + 2 * u * t * mx + t * t * bx), ty = Math.round(u * u * ay + 2 * u * t * my + t * t * by);
      while (x !== tx || y !== ty) {
        if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y);
        tampon(k, x, y);
        if (++pas % 6 === 3) A.semis.push([k, x, y]);
      }
    }
  };
  const milieu = o => [o[0], o[1]], large = o => [o[0], o[1], o[2] + ent(2), o[3]], signe = () => ent(2) ? 1 : -1;

  // 0 et 1. Extérieur : plateau et abords, rochers posés par la graine. Le point de pose est un point d'appui.
  FORMES.ouvert(A, 0, DEFS[0]);
  FORMES.ouvert(A, 1, DEFS[1]);
  A.appuis.push({id: APPUI.id, nom: APPUI.nom, x: APPUI.x, y: APPUI.y, w: APPUI.w, h: APPUI.h, socle: [...APPUI.socle], quartier: APPUI.quartier});

  // 2. Entrée et galeries : cinq salles ovales, boyaux courbes, deux puits vers la soute.
  {
    const g = GALERIES, en = large(g.entreeNord), es = large(g.entreeSud), gr = large(g.grande);
    for (const o of [en, es, gr, g.nord, g.sud]) ovale(2, o);
    A.creuser(2, 65, 12, 3, 3); A.creuser(2, 65, 36, 3, 3);     // seuils des deux entrées
    A.creuser(2, 96, 10, 3, 3); A.creuser(2, 96, 38, 3, 3);     // seuils vers la salle du pilote
    boyau(2, milieu(en), milieu(gr), signe() * (2 + ent(3)));
    boyau(2, milieu(es), milieu(gr), signe() * (2 + ent(3)));
    boyau(2, milieu(gr), milieu(g.nord), signe() * (1 + ent(3)));
    boyau(2, milieu(gr), milieu(g.sud), signe() * (1 + ent(3)));
    boyau(2, milieu(en), milieu(g.nord), -(3 + ent(3)));         // arc nord
    boyau(2, milieu(es), milieu(g.sud), 3 + ent(3));             // arc sud
    boyau(2, milieu(en), milieu(es), 2 + ent(3));                // arc ouest
    boyau(2, milieu(es), [73, 45], signe() * ent(2)); A.creuser(2, 72, 44, 3, 5);   // puits ouest
    boyau(2, milieu(g.sud), [91, 45], signe() * ent(2)); A.creuser(2, 90, 44, 3, 5); // puits est
  }
  // 3. Salle du pilote : couloir annulaire entre les deux sas ; grande salle à passage unique ; siège au centre.
  const p = PILOTE, salle = [p.salle[0], p.salle[1], p.salle[2], p.salle[3] + ent(2)];
  {
    for (let n = 0; n + 1 < p.anneau.length; n++) boyau(3, p.anneau[n], p.anneau[n + 1], 0);
    ovale(3, salle, false);
    A.creuser(3, ...p.seuil);
    A.semis.push([3, salle[0], salle[1] - 5], [3, salle[0], salle[1] + 5], [3, salle[0] - 4, salle[1]]);
  }
  const pilote = {quartier: 3, x: salle[0] - salle[2], y: salle[1] - salle[3], w: 2 * salle[2] + 1, h: 2 * salle[3] + 1};
  // 4. Soute aux œufs : deux paliers sous les puits, une grande salle, un couvoir, une alcôve.
  {
    const o = SOUTE, gr = large(o.grande), co = large(o.couvoir);
    for (const v of [o.palierOuest, o.palierEst, gr, co, o.alcove]) ovale(4, v);
    A.creuser(4, 72, 52, 3, 3); A.creuser(4, 90, 52, 3, 3);     // pieds des deux puits
    boyau(4, milieu(o.palierOuest), milieu(co), signe() * (1 + ent(3)));
    boyau(4, milieu(co), [gr[0] - 10, gr[1] + 1], signe() * (1 + ent(2)));
    boyau(4, milieu(o.palierOuest), [gr[0] - 9, gr[1] - 4], signe() * (1 + ent(3)));
    boyau(4, milieu(o.palierEst), [gr[0] - 2, gr[1] - 4], signe() * (1 + ent(3)));
    boyau(4, milieu(o.palierEst), milieu(o.alcove), 2 + ent(2));
    boyau(4, milieu(o.alcove), [gr[0] + 13, gr[1] - 1], signe() * ent(2)); // sort par le sud de l'alcôve, loin de l'arrivée ouest
  }
  // Lissage de l'épave : une case de sol dont les quatre diagonales sont du sol ne garde pas de mur sur un
  // côté (sinon un grand corps y tiendrait sans pouvoir en sortir). Même règle que la ruche de Hadley.
  for (const k of [2, 3, 4]) {
    const [rx, ry, rw, rh] = DEFS[k].cases;
    for (let tour = 0, change = true; change && tour < 12; tour++) {
      change = false;
      for (let y = ry + 1; y < ry + rh - 1; y++) for (let x = rx + 1; x < rx + rw - 1; x++) {
        if (!G[y * COLS + x] || !G[(y - 1) * COLS + x - 1] || !G[(y - 1) * COLS + x + 1] || !G[(y + 1) * COLS + x - 1] || !G[(y + 1) * COLS + x + 1]) continue;
        for (const [i, j] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) if (!G[j * COLS + i]) { A.creuser(k, i, j, 1, 1); change = true; }
      }
    }
  }
  A.murer(...p.siege); // siège du pilote : bloc plein au centre de la salle (silhouette BLOCKOUT)
  // Éléments de ruche dans la soute : colonnes de résine. Puis brèches de la coque (bouches) dans l'épave.
  for (const t of A.sites(DEFS[4].cases, 3, DEFS[4].colonnes[0] + ent(DEFS[4].colonnes[1]), 5)) A.murer(t[0], t[1], 1, 1);
  const poser = (k, c, n, ecart) => { // sites tirés par la graine, complétés par un balayage régulier (repli sans tirage)
    const [rx, ry, rw, rh] = DEFS[k].cases, pris = A.sites(DEFS[k].cases, c, n, ecart);
    for (let y = ry; y < ry + rh && pris.length < n; y++) for (let x = rx; x < rx + rw && pris.length < n; x++)
      if (A.degage(x, y, c) && A.occupe.every(v => Math.max(Math.abs(v[0] - x), Math.abs(v[1] - y)) >= ecart)) { pris.push([x, y]); A.occupe.push([x, y]); }
    return pris;
  };
  for (const k of [2, 3, 4]) for (const t of poser(k, 1, DEFS[k].bouches, 6)) A.bouches.push({x: t[0], y: t[1], quartier: DEFS[k].id});

  const sasCases = new Uint8Array(COLS * ROWS);
  SAS.forEach((a, n) => {
    A.creuser(a.quartier, ...a.cases);
    const [x, y, w, h] = a.cases;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) sasCases[j * COLS + i] = n + 1;
  });
  // Casiers à butin, par quartier (nombres de Hadley).
  QUARTIERS_DERELICT.casiers.forEach((n, k) => { for (const t of poser(k, 1, n, 6)) A.casiers.push([k, t[0], t[1]]); });
  // Points d'apparition : salles, semis de l'extérieur et des boyaux. Un grand corps doit y tenir.
  for (const s of A.salles) A.semis.push([s.quartier, s.x + (s.w >> 1), s.y + (s.h >> 1)], [s.quartier, s.x + (s.w >> 1) - 2, s.y + (s.h >> 1)], [s.quartier, s.x + (s.w >> 1) + 2, s.y + (s.h >> 1)]);
  const points = A.semis.filter(([, x, y]) => A.degage(x, y, 1)).map(([q, x, y]) => Object.freeze({q, ...centre([x, y])}));
  const terrain = {quartiers: DEFS.map((q, k) => ({id: q.id, grammaire: q.grammaire, cases: [...q.cases], eteint: q.grammaire === "epave", ouvert: k === 0})),
    portes: A.portes, bouches: A.bouches, cuves: A.cuves, conduites: A.conduites, generateurs: A.generateurs, appuis: A.appuis};
  const noeud = (nom, t) => Object.freeze({id: nom, ...centre(t)});
  const scene = Object.freeze({
    rooms: A.salles.map(s => [s.x, s.y, s.w, s.h]), doors: Object.freeze([]),
    vents: A.bouches.map((b, n) => noeud("bouche_" + n, [b.x, b.y])),
    tunnels: [noeud("tunnel_noyau", DEPART)], scaffolds: [noeud("scaffold_noyau", DEPART)],
    rails: [Object.freeze({id: "rail_noyau", from: centre(DEPART), to: centre(DEPART)})],
    hatch: noeud("hull_service_hatch", DEPART), caches: Object.freeze([]), flood: [], coolant: [], heat: [], freight: []
  });
  return {revision: QUARTIERS_DERELICT.revision, lieu: DERELICT_LIEU, cols: COLS, rows: ROWS, defs: DEFS, sortieQuartier: 0, base: A.G, zone: A.Z, sasCases, salles: A.salles, pilote,
    sas: SAS.map(a => geler({quartier: a.quartier, cases: [...a.cases], commande: [...a.commande], point: centre(a.commande)})), points, casiers: A.casiers, terrain, scene,
    depart: [...DEPART], relais: [...RELAIS], sortie: [...SORTIE],
    site: Object.freeze({start: centre(DEPART), exit: centre(SORTIE), terminal: centre(RELAIS), doors: scene.doors, caches: scene.caches})};
}

// ---- Validation : bible 181 §7 (validateur de plan de quartiers-v144.mjs) et règles propres à l'épave -----
export function validerDerelict(plan) {
  const v = validerPlan(plan), raisons = [...v.raisons], dire = t => { if (!raisons.includes(t)) raisons.push(t); };
  if (!v.ok && v.raisons[0] === "taille de grille") return v;
  const {base, zone, cols: C, rows: R} = plan, T = plan.terrain, n = plan.defs.length;
  if (n !== 5 || plan.defs.map(q => q.grammaire).join() !== "exterieur,exterieur,epave,epave,epave") dire("cinq quartiers attendus : deux à l'extérieur, trois dans l'épave");
  const pris = new Set([...T.bouches, ...T.cuves].map(e => e.y * C + e.x));
  for (let k = 1; k < n; k++) {
    const a = plan.sas.filter(s => s.quartier === k);
    if (a.length < 2) dire("moins de deux sas pour un quartier");
    // La commande est sur le sol d'un quartier qui s'ouvre avant, hors de tout élément de terrain.
    for (const s of a) { const i = s.commande[1] * C + s.commande[0]; if (!base[i] || !zone[i] || zone[i] > k || pris.has(i)) dire("commande de sas hors d'un quartier précédent"); }
  }
  // Ni l'extérieur ni une épave non humaine n'ont de porte de colonie, de générateur ou de conduite de vapeur.
  if (T.portes.length || T.generateurs.length || T.conduites.length) dire("ni porte, ni générateur, ni conduite sur le Derelict");
  const epave = new Set(plan.defs.filter(q => q.grammaire === "epave").map(q => q.id));
  if (T.quartiers.some(q => epave.has(q.id) !== q.eteint)) dire("l'épave est éteinte, l'extérieur éclairé");
  if (T.cuves.some(c => c.quartier !== plan.defs[0].id)) dire("cuve hors du point de pose");
  if (T.appuis.length !== 1 || T.appuis[0].quartier !== plan.defs[0].id) dire("un seul point d'appui : le point de pose");
  // Bible 181 §7 : la salle du pilote est la seule grande salle à passage unique.
  if (!plan.pilote || sortiesDeSalle(base, plan.pilote, C, R) !== 1) dire("la salle du pilote garde un passage unique");
  if (plan.casiers.length !== QUARTIERS_DERELICT.casiers.reduce((a, b) => a + b, 0)) dire("casiers manquants");
  for (const [k, x, y] of plan.casiers) if (!base[y * C + x] || zone[y * C + x] !== k + 1 || pris.has(y * C + x)) dire("casier hors du sol de son quartier");
  for (let k = 0; k < n; k++) if (plan.points.filter(p => p.q === k).length < 3) dire("trop peu de points d'apparition dans un quartier");
  return {ok: raisons.length === 0, raisons};
}

// ---- Plan d'une graine : essais bornés, puis repli déterministe ----------------------------------------
const figer = (plan, graine, essais, repli) => Object.freeze({...plan, graine, essais, repli});
// Un essai précis d'une graine (tests et sonde) : le plan tel que construit, validé ou non.
export const essaiDeDerelict = (seed, essai) => construire(generateur(quartiersGraine(((seed >>> 0) ^ 0xde7e11c7) >>> 0, essai)));
export const derelictDeRepli = () => construire(() => .5);
export function genererDerelict(seed) {
  const graine = seed >>> 0;
  for (let essai = 0; essai < QUARTIERS_DERELICT.essais; essai++) {
    const plan = essaiDeDerelict(graine, essai);
    if (validerDerelict(plan).ok) return figer(plan, graine, essai + 1, false);
  }
  return figer(derelictDeRepli(), graine, QUARTIERS_DERELICT.essais, true);
}
const plans = new Map();
export function derelictPlan(seed) {
  const graine = seed >>> 0;
  let plan = plans.get(graine);
  if (!plan) {
    plan = genererDerelict(graine);
    if (plans.size >= 12) plans.delete(plans.keys().next().value);
    plans.set(graine, plan);
  }
  return plan;
}

// ---- Œufs de la soute (décision 64) -----------------------------------------------------------------------
// Posés à l'ouverture de la soute, dans le couvoir et la grande salle. Type d'ennemi « egg » du moteur, avec ses
// chiffres (points de vie, éclosion à l'approche) : rien n'est créé ici, sauf leur nombre (DEFS[4].oeufs,
// provisoire, jamais joué). Positions tirées d'un générateur dérivé de la graine, propre aux œufs : ni le
// générateur du plan ni celui de la partie ne sont lus. Une case d'œuf est du sol de la soute entouré de sol,
// à deux cases au moins d'une bouche, d'un casier et d'un autre œuf, et à OEUFS_LOIN_DES_PUITS cases au moins
// (distance euclidienne, de centre à centre) de l'arrivée de chaque puits (décision 66).
// Arrivée d'un puits : la première case de sol de la soute sous le sas, au milieu de sa largeur.
export const OEUFS_LOIN_DES_PUITS = 12; // chiffre de pose, provisoire, jamais joué
export const DERELICT_ARRIVEES_PUITS = Object.freeze(SAS.filter(a => a.quartier === 4).map(a => Object.freeze([a.cases[0] + 1, a.cases[1] + a.cases[3]])));
export const loinDesPuits = ([x, y]) => DERELICT_ARRIVEES_PUITS.every(([px, py]) => Math.hypot(x - px, y - py) >= OEUFS_LOIN_DES_PUITS);
const oeufsDesPlans = new WeakMap();
export function derelictOeufs(plan) {
  let pris = oeufsDesPlans.get(plan);
  if (pris) return pris;
  const {base, zone, cols: C} = plan, k = DEFS.length - 1, loin = (a, b, n) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) >= n;
  const occupe = [...plan.terrain.bouches.map(b => [b.x, b.y]), ...plan.casiers.map(c => [c[1], c[2]])];
  const libre = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const n = (y + j) * C + x + i; if (!base[n] || zone[n] !== k + 1) return false; } return true; };
  const candidats = [];
  for (const [cx, cy, rx, ry] of [SOUTE.couvoir, SOUTE.grande])
    for (let y = cy - ry + 1; y < cy + ry; y++) for (let x = cx - rx + 1; x < cx + rx; x++)
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 && libre(x, y) && loinDesPuits([x, y]) && occupe.every(o => loin(o, [x, y], 2))) candidats.push([x, y]);
  const tirer = generateur(quartiersGraine(((plan.graine ?? 0) ^ 0x0e0f50de) >>> 0, 0));
  for (let n = candidats.length - 1; n > 0; n--) { const m = Math.floor(tirer() * (n + 1)); [candidats[n], candidats[m]] = [candidats[m], candidats[n]]; }
  const cases = [];
  for (const t of candidats) { if (cases.length >= DEFS[k].oeufs) break; if (cases.every(o => loin(o, t, 2))) cases.push(t); }
  pris = Object.freeze(cases.map(t => Object.freeze(centre(t))));
  oeufsDesPlans.set(plan, pris);
  return pris;
}

// ---- État d'une partie : {revision, ouverts, tenue, lieu: "derelict"} ------------------------------------
let parDefaut = false;
// La vue appelle activerQuartiersDerelict(true) quand l'adresse le demande. Les tests et les preuves restent sans.
export const activerQuartiersDerelict = v => { parDefaut = !!v; };
export const quartiersDerelictParDefaut = () => parDefaut;
const porte = s => s?.quartiers?.lieu === DERELICT_LIEU && derelictMissionAdmise(s.missionId);
// Plan de la partie : `d` porte la graine et la révision (1 : v1.44, 2 : remanié).
const planDe = d => d.quartiers.revision === 1 ? derelictPlan(d.seed) : remanier(derelictPlan(d.seed), validerDerelict);
const NOMBRE = DEFS.length - 1;

// Création (appelée par quartiersCreer, avant le plan de Hadley) : null ou {etat, grille, site}.
function creer(seed, missionId, options = {}) {
  const voulu = missionId === DERELICT_CONTRAT_ID ? options.quartiersDerelict !== false : (options.quartiersDerelict ?? parDefaut);
  if (!voulu || !quartiersDerelictAdmis(missionId, options.rules)) return null;
  const etat = {revision: revisionPlan(options), ouverts: Array(NOMBRE).fill(false), tenue: Array(NOMBRE).fill(0), lieu: DERELICT_LIEU}, plan = planDe({seed, quartiers: etat});
  return {etat, grille: grilleDuPlan(plan, etat.ouverts), site: plan.site};
}

// Un pas (appelé par quartiersStep). Un quartier s'ouvre à son heure, ou plus tôt près de l'une de ses commandes.
function pas(s, api) {
  if (!porte(s)) return false;
  const q = s.quartiers, plan = planDe(s), seuil = QUARTIERS_DERELICT.commandeSecondes * TICK;
  let change = false, soute = false;
  for (let k = 0; k < NOMBRE; k++) {
    if (q.ouverts[k]) continue;
    const at = ouvertureTick(s, k), nom = DEFS[k + 1].nom;
    if (s.tick === at - QUARTIERS_DERELICT.annonceSecondes * TICK) api.event(s, nom + " : ouverture des sas dans " + QUARTIERS_DERELICT.annonceSecondes + " s.");
    const pres = plan.sas.some(a => a.quartier === k + 1 && Math.hypot(a.point.x - s.p.x, a.point.y - s.p.y) <= QUARTIERS_DERELICT.commandePortee && api.clearLine(s.grid, s.p, a.point));
    q.tenue[k] = pres ? q.tenue[k] + 1 : 0;
    if (s.tick < at && q.tenue[k] < seuil) continue;
    q.ouverts[k] = true; q.tenue[k] = 0; change = true;
    terrainOuvrirQuartier(s, DEFS[k + 1].id); // sans effet si la partie n'a pas le terrain utilisable
    api.event(s, "Sas ouverts : " + nom + ". Nouvelles brèches actives.");
    if (k + 1 === DEFS.length - 1) soute = true;
  }
  if (change) api.restoreGrid(s);
  if (soute && api.addEnemy) { // la soute vient de s'ouvrir, sa grille est rétablie : ses œufs sont déjà là (décision 64)
    let poses = 0;
    for (const o of derelictOeufs(plan)) if (api.addEnemy(s, "egg", o.x, o.y)) poses++;
    if (poses) api.event(s, "Soute : " + poses + " œufs repérés.");
  }
  return true;
}

// Sauvegarde (appelée par quartiersValide quand l'état porte le lieu) : forme stricte.
function valide(d) {
  const q = d.quartiers;
  if (!q || typeof q !== "object" || Array.isArray(q) || Object.keys(q).sort().join() !== "lieu,ouverts,revision,tenue") return false;
  if (q.lieu !== DERELICT_LIEU || !revisionAdmise(q.revision) || !quartiersDerelictAdmis(d.missionId, d.rules)) return false;
  if (!Number.isSafeInteger(d.tick) || d.tick < 0 || !Number.isSafeInteger(d.seed)) return false;
  if (!Array.isArray(q.ouverts) || q.ouverts.length !== NOMBRE || !q.ouverts.every(v => typeof v === "boolean")) return false;
  if (!Array.isArray(q.tenue) || q.tenue.length !== NOMBRE) return false;
  const seuil = QUARTIERS_DERELICT.commandeSecondes * TICK;
  let masque = 0;
  for (let k = 0; k < NOMBRE; k++) {
    const t = q.tenue[k];
    if (!Number.isSafeInteger(t) || t < 0 || t >= seuil || (q.ouverts[k] && t !== 0)) return false;
    if (!q.ouverts[k] && d.tick > ouvertureTick(d, k)) return false; // l'heure est passée : le quartier est ouvert
    if (q.ouverts[k]) masque |= 1 << k;
  }
  // Terrain utilisable présent : ses quartiers portent la même ouverture que la partie.
  const ids = DEFS.map(v => v.id);
  if (d.terrain && Array.isArray(d.terrain.quartiers) && d.terrain.quartiers.some(t => { const k = ids.indexOf(t?.id); return k >= 0 && t.ouvert !== (k === 0 || q.ouverts[k - 1]); })) return false;
  return etatsAtteignables(planDe(d)).has(masque); // la soute ne s'ouvre pas avant la galerie qui porte ses commandes
}

// ---- Silhouette extérieure de l'épave (dessin seulement, BLOCKOUT, forme ORIGINALE) ------------------------
// Vue du dehors (pilote dans un quartier d'habillage « roche »), l'épave se lit comme une coque sombre ovale
// et nervurée posée au bout des abords, au lieu d'un aplat noir. Formes géométriques simples, choisies pour ce
// plan : un ovale, des nervures concentriques, des membrures courbes. Ni mur, ni grille, ni règle ne changent.
// Position et tailles en cases : chiffres de dessin, provisoires.
export const DERELICT_SILHOUETTE = Object.freeze({status: "PROVISOIRE", visual: "BLOCKOUT", centre: [95, 44], rayons: [33, 43], bord: 62,
  coque: "#1b1824", nervure: "rgba(126,116,156,.24)", trait: "rgba(176,166,206,.5)", libelle: "ÉPAVE · SILHOUETTE EXTÉRIEURE · BLOCKOUT"});
const EPAVE = DEFS.map((q, k) => q.grammaire === "epave" ? k : -1).filter(k => k >= 0);
const DERNIER_DEHORS = Math.min(...EPAVE) - 1;
export const silhouetteVisible = s => porte(s) && habillageDuPilote(s) === "roche";
function dessinerSilhouette(ctx) {
  const S = DERELICT_SILHOUETTE, cx = (S.centre[0] + .5) * TILE, cy = (S.centre[1] + .5) * TILE, rx = S.rayons[0] * TILE, ry = S.rayons[1] * TILE;
  ctx.fillStyle = S.coque; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = S.nervure; ctx.lineWidth = 4;
  for (let i = 1; i <= 4; i++) { ctx.beginPath(); ctx.ellipse(cx, cy, rx * (1 - i * .18), ry * (1 - i * .14), 0, 0, Math.PI * 2); ctx.stroke(); }
  for (let j = -3; j <= 3; j++) { // membrures : courbes d'un bord à l'autre, bombées vers l'ouest
    const y = cy + j * ry / 4, d = rx * Math.sqrt(1 - (j / 4) ** 2);
    ctx.beginPath(); ctx.moveTo(cx - d, y); ctx.quadraticCurveTo(cx - d * .2, y - ry * .06, cx + d, y); ctx.stroke();
  }
  ctx.strokeStyle = S.trait; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
}
// Appelée par dessinerQuartiers après l'aplat de chaque quartier, avant son libellé. Au dernier quartier du dehors :
// toute la silhouette, sauf sur les quartiers de l'épave déjà ouverts ; puis, sur chaque quartier de l'épave fermé,
// de nouveau, par-dessus son aplat.
function dessus(ctx, s, plan, k, ouvert) {
  if (!silhouetteVisible(s) || (k !== DERNIER_DEHORS && (!EPAVE.includes(k) || ouvert))) return;
  ctx.save(); ctx.beginPath();
  if (k === DERNIER_DEHORS) {
    ctx.rect(DERELICT_SILHOUETTE.bord * TILE, 0, (COLS - DERELICT_SILHOUETTE.bord) * TILE, ROWS * TILE);
    for (const e of EPAVE) if (quartierOuvertDerelict(s, e)) { const [x, y, w, h] = DEFS[e].cases; ctx.rect(x * TILE, y * TILE, w * TILE, h * TILE); }
    ctx.clip("evenodd");
  } else { const [x, y, w, h] = DEFS[k].cases; ctx.rect(x * TILE, y * TILE, w * TILE, h * TILE); ctx.clip(); }
  dessinerSilhouette(ctx);
  ctx.restore();
  if (k === DERNIER_DEHORS) { ctx.save(); ctx.fillStyle = DERELICT_SILHOUETTE.trait; libelleMonde(ctx, s, DERELICT_SILHOUETTE.libelle, (DERELICT_SILHOUETTE.bord - 12) * TILE, s.p.y - 70, 11, "center"); ctx.restore(); }
}
const quartierOuvertDerelict = (s, k) => k === 0 || !!s.quartiers?.ouverts?.[k - 1];

// L'inscription n'admet le contrat que pour un état qui porte le lieu : Hadley garde son propre contrôle.
etendreQuartiers({admet: (m, d) => derelictMissionAdmise(m) && d?.quartiers?.lieu === DERELICT_LIEU, creer, plan: s => porte(s) ? planDe(s) : null, pas, valide, libelle: () => undefined, dessus, canal: s => porte(s) ? DERELICT_CANAL_CADRE : null});

// Activation par la vue : seulement avec &lieu=derelict dans l'adresse, et jamais avec &plan=ancien.
export function activerQuartiersDerelictVue(loc = globalThis.location) {
  const p = new URLSearchParams(loc?.search ?? ""), actif = (p.get("lieu") === DERELICT_LIEU || p.get("contrat") === DERELICT_CONTRAT_ID) && p.get("plan") !== "ancien"; // habillage, sans fin, ou contrat distinct
  activerQuartiersDerelict(actif);
  return actif;
}
