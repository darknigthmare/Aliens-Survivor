// Cartes fermées v1.42 (BL-LORE-23, bible 176 §5) : un lieu borné, une partie, une extraction.
//
// CLASSEMENT. Le LIEU vient d'un film (canon_film) ; le PLAN de salles est un level design
// original écrit de mémoire, donc ADAPTED et non fidèle (« à vérifier sur l'œuvre ») ; le SCÉNARIO
// joué (horde, objectifs à tenir, extraction) est ORI. Aucun décor n'est reproduit, aucun dialogue cité.
// VISUEL. Tuiles et décors BLOCKOUT (cartes-fermees-v142-art.mjs), formes simples dessinées par code.
// CADRE. Aucune carte ne reproduit une situation d'une œuvre : toutes portent « Simulation »
// (mission-frame.mjs). L'arme de départ est celle de l'époque du lieu ; les offres de niveau
// restent celles du contrat de combat, ce que le bandeau « Simulation » admet (bible 176 §5).
//
// Même forme que la Route de la Betty (betty.mjs) : objectifs successifs, chacun lance un maintien
// sous la horde puis ouvre le sas suivant. Module pur : core.mjs lui passe ses outils (`api`).
// Registre : data/content-cartes-fermees.v142.json. Tous les nombres sont des réglages de prototype.

const COLS = 64, ROWS = 44, TILE = 32, TICK = 60;
const tile = (x, y) => Object.freeze({x: (x + .5) * TILE, y: (y + .5) * TILE});
const objective = (id, label, at, holdSeconds, done) => Object.freeze({id, label, point: tile(...at), hold: TICK * holdSeconds, done});
const zone = (label, rect) => Object.freeze({label, rect});
const deep = value => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.values(value).forEach(deep); Object.freeze(value); }
  return value;
};

// Réglages communs. Les deux élites intermédiaires tombent sur des jalons de ELITE_TIMES (core.mjs).
export const CLOSED = Object.freeze({
  enemyCap: 90, minDistance: 300, eliteSlots: Object.freeze([1, 3]), eliteHp: Object.freeze([150, 210]),
  packEvery: 150, packMax: 3, intervalHold: 80, intervalWalk: 100, intervalFloor: 50, reach: 48
});

import {LOT2_CARTES} from "./contenu-lot2-v142.mjs";
const CARTES_LOT1 = deep({
  // ---- Aliens (1986) : un pont de l'USS Sulaco -------------------------------------------------
  mission_carte_sulaco: {
    id: "mission_carte_sulaco", cardId: "carte_fermee_sulaco_hangar", label: "Carte fermée : Sulaco, pont du hangar",
    place: "USS Sulaco · pont du hangar", source: "F86", starter: "weapon_m41a", palette: "navire",
    start: tile(6, 21), exit: tile(59, 28), exitLabel: "NAVETTE",
    zones: [zone("HYPERSOMMEIL", [2, 16, 10, 10]), zone("ARMURERIE", [18, 12, 12, 16]), zone("PONT DU HANGAR", [36, 6, 18, 30]),
      zone("BAIE DE LARGAGE", [57, 10, 5, 24]), zone("RÉSERVE", [22, 31, 10, 8])],
    corridors: [[12, 19, 6, 4], [30, 19, 6, 4], [54, 19, 3, 4], [24, 28, 3, 3]],
    seals: [[30, 19, 2, 4], [54, 19, 2, 4]],
    cargo: [[21, 21, 2, 3], [40, 12, 3, 3], [47, 16, 3, 2], [41, 24, 2, 4], [48, 28, 3, 3]],
    mouths: [tile(3, 17), tile(10, 25), tile(19, 13), tile(28, 26), tile(23, 37), tile(30, 32), tile(37, 7), tile(52, 7),
      tile(37, 34), tile(52, 34), tile(45, 20), tile(58, 11), tile(60, 32)],
    objectives: [
      objective("ratelier", "Râtelier de l’armurerie", [24, 15], 40, "Armurerie tenue : sas du hangar ouvert."),
      objective("elevateur", "Pupitre de l’élévateur", [45, 9], 50, "Élévateur verrouillé : sas de la baie ouvert."),
      objective("largage", "Console de largage", [59, 13], 60, "Navette armée : embarquez dans la baie.")
    ],
    horde: [{type: "warrior", from: 0, weight: 1}, {type: "hugger", from: 90, weight: .15}]
  },
  // ---- Alien 3 (1992) : la fonderie de la prison ------------------------------------------------
  mission_carte_fonderie: {
    id: "mission_carte_fonderie", cardId: "carte_fermee_fiorina_fonderie", label: "Carte fermée : Fiorina 161, fonderie",
    place: "Fiorina 161 · fonderie de plomb", source: "F92", starter: "weapon_fiorina_lead", palette: "fonderie",
    start: tile(8, 35), exit: tile(54, 19), exitLabel: "MONTE-CHARGE",
    zones: [zone("ENTRÉE DES TUNNELS", [4, 30, 10, 10]), zone("GALERIE DES MOULES", [22, 26, 14, 14]),
      zone("HALLE DE LA FONDERIE", [16, 4, 26, 16]), zone("PUITS DE COULÉE", [48, 4, 12, 18]), zone("POSTE DE VEILLE", [44, 26, 10, 10])],
    corridors: [[14, 34, 8, 3], [27, 20, 4, 6], [42, 10, 6, 4], [36, 31, 8, 3]],
    seals: [[27, 22, 4, 2], [42, 10, 2, 4]],
    cargo: [[27, 9, 4, 4], [19, 14, 3, 2], [36, 6, 2, 3], [25, 34, 2, 3], [32, 30, 2, 2], [52, 11, 3, 2]],
    mouths: [tile(5, 31), tile(12, 39), tile(23, 38), tile(34, 38), tile(34, 27), tile(45, 27), tile(52, 34), tile(17, 5),
      tile(40, 5), tile(17, 18), tile(40, 18), tile(49, 5), tile(58, 5), tile(58, 20)],
    objectives: [
      objective("piston", "Vanne du piston", [28, 29], 40, "Piston sous pression : galerie de la halle ouverte."),
      objective("coulee", "Commande de coulée", [21, 7], 50, "Plomb en chauffe : passage du puits ouvert."),
      objective("moule", "Levier du moule", [54, 7], 60, "Moule verrouillé : rejoignez le monte-charge.")
    ],
    horde: [{type: "fr_runner", from: 0, weight: 1}]
  },
  // ---- Alien Resurrection (1997) : le navire des mercenaires ------------------------------------
  mission_carte_betty: {
    id: "mission_carte_betty", cardId: "carte_fermee_betty_ponts", label: "Carte fermée : Betty, ponts du navire",
    place: "Betty · ponts du navire des mercenaires", source: "F97", starter: "weapon_johner_gun", palette: "cargo",
    start: tile(32, 39), exit: tile(36, 5), exitLabel: "DÉPART",
    zones: [zone("SAS D’AMARRAGE", [28, 36, 8, 6]), zone("SOUTE", [20, 18, 24, 12]), zone("SALLE DES MACHINES", [3, 14, 10, 18]),
      zone("QUARTIERS", [48, 18, 10, 12]), zone("COQUERIE", [38, 8, 9, 8]), zone("POSTE DE PILOTAGE", [24, 2, 16, 6])],
    corridors: [[30, 30, 4, 6], [13, 22, 7, 4], [44, 22, 4, 4], [30, 8, 4, 10], [34, 11, 4, 3]],
    seals: [[18, 22, 2, 4], [30, 14, 4, 2]],
    cargo: [[24, 24, 3, 3], [36, 20, 3, 2], [39, 26, 2, 3], [6, 22, 3, 4], [52, 23, 2, 3], [42, 12, 2, 2]],
    mouths: [tile(29, 41), tile(35, 41), tile(21, 19), tile(42, 19), tile(21, 28), tile(42, 28), tile(4, 15), tile(11, 30),
      tile(4, 30), tile(49, 19), tile(56, 28), tile(45, 9), tile(45, 14), tile(25, 3), tile(38, 3)],
    objectives: [
      objective("treuil", "Treuil des attaches", [23, 20], 40, "Attaches rétractées : coursive des machines ouverte."),
      objective("derivation", "Dérivation des moteurs", [7, 17], 50, "Moteurs alimentés : coursive du poste ouverte."),
      objective("separation", "Pupitre de séparation", [27, 4], 60, "Séparation prête : prenez place au poste de pilotage.")
    ],
    horde: [{type: "fr_resurrection_warrior", from: 0, weight: 1}, {type: "hugger", from: 120, weight: .1}]
  }
});

// Second lot (contenu-lot2-v142.mjs) : CLOSED_MAPS répond aussi pour ses cartes (propriétés non énumérables),
// mais son énumération et CLOSED_MISSIONS restent celles du premier lot, que contrôlent le registre
// content-cartes-fermees.v142.json et son validateur. CLOSED_MISSIONS_ALL ajoute les cartes du second lot.
export const CLOSED_MAPS = Object.freeze(Object.defineProperties({...CARTES_LOT1},
  Object.fromEntries(Object.entries(LOT2_CARTES).map(([id, value]) => [id, {value, enumerable: false}]))));
export const CLOSED_MISSIONS = Object.freeze(Object.keys(CARTES_LOT1));
export const CLOSED_MISSIONS_ALL = Object.freeze([...CLOSED_MISSIONS, ...Object.keys(LOT2_CARTES)]);
export const isClosedMap = missionId => typeof missionId === "string" && Object.hasOwn(CLOSED_MAPS, missionId);
export const closedMap = missionId => isClosedMap(missionId) ? CLOSED_MAPS[missionId] : null;
// v1.44 (bible 181) : une partie créée sur le plan en quartiers lit sa carte (ancres, balises, bouches) et sa
// grille dans quartiers-cartes-v144.mjs, qui s'inscrit ici. Sans inscription ou sans l'option, rien ne change.
let planSource = null;
export const closedPlanSource = source => { planSource = source; };
export const closedDef = run => planSource?.def(run) ?? CLOSED_MAPS[run.missionId];
// Entrées de MISSION_DEFS (core.mjs) : arme de départ imposée, celle de l'époque du lieu.
export const CLOSED_MISSION_DEFS = Object.freeze(Object.fromEntries(CLOSED_MISSIONS_ALL.map(id =>
  [id, Object.freeze({label: CLOSED_MAPS[id].label, requiredCaches: 0, starter: CLOSED_MAPS[id].starter})])));

// Grille 64 × 44 : 1 = sol. Les sas d'indice ≥ step restent pleins.
export function closedGrid(missionId, step = 0, run = null) {
  const plan = run && planSource?.grid(run);
  if (plan) return plan; // v1.44 : grille du plan en quartiers
  const def = CLOSED_MAPS[missionId], map = new Uint8Array(COLS * ROWS);
  const rect = ([x, y, w, h], v = 1) => { for (let r = y; r < y + h; r++) map.fill(v, r * COLS + x, r * COLS + x + w); };
  for (const z of def.zones) rect(z.rect);
  for (const c of def.corridors) rect(c);
  for (const c of def.cargo) rect(c, 0);
  def.seals.forEach((seal, i) => { if (step <= i) rect(seal, 0); });
  return map;
}

export const closedState = () => ({step: 0, holdUntil: 0});
export const closedReady = run => run.closed.step >= closedDef(run).objectives.length;
// Extraction : tous les objectifs tenus et le chef de la carte neutralisé.
export const closedCanExtract = run => closedReady(run) && run.bossDefeated;
export const closedHoldPoint = run => run.closed?.holdUntil > run.tick ? closedDef(run).objectives[run.closed.step].point : null;

const left = (run, o) => Math.max(0, Math.ceil((run.closed.holdUntil - run.tick) / TICK));
export function closedObjective(run) {
  const def = closedDef(run), c = run.closed;
  if (closedReady(run)) return run.bossDefeated ? "Extraction : " + def.exitLabel : "Neutraliser le chef";
  const o = def.objectives[c.step];
  return c.holdUntil ? o.label + " · " + left(run, o) + " s" : o.label;
}
export function closedInstruction(run) {
  const def = closedDef(run), c = run.closed;
  if (closedReady(run)) return run.bossDefeated
    ? "Voie libre : rejoignez le point d’extraction (" + def.exitLabel + ") et interagissez (E)."
    : "Dernier objectif tenu. Neutralisez le chef pour ouvrir l’extraction.";
  const o = def.objectives[c.step], n = (c.step + 1) + "/" + def.objectives.length;
  if (c.holdUntil) return `Objectif ${n} · tenez la position (${o.label}) : ${left(run, o)} s. La horde converge.`;
  return `Objectif ${n} : ${o.label}. Rejoignez la balise et interagissez (E).`;
}

// Composition de la horde : types de l'époque du lieu, tirés selon leur poids une fois ouverts.
export function closedType(missionId, seconds, roll) {
  const open = CLOSED_MAPS[missionId].horde.filter(h => seconds >= h.from);
  let total = 0; for (const h of open) total += h.weight;
  let at = roll * total;
  for (const h of open) { at -= h.weight; if (at < 0) return h.type; }
  return open[0].type;
}
export const closedPack = seconds => Math.min(CLOSED.packMax, 1 + Math.floor(seconds / CLOSED.packEvery));
export const closedInterval = (seconds, holding) => Math.max(CLOSED.intervalFloor, (holding ? CLOSED.intervalHold : CLOSED.intervalWalk) - Math.floor(seconds / 10));

function mouth(s, api) {
  const options = closedDef(s).mouths.filter(m => api.floor(s.grid, m.x, m.y) && api.dist(m, s.p) >= CLOSED.minDistance && api.reachable(s, m));
  return options.length ? options[Math.floor(api.random(s) * options.length)] : null;
}

// Un pas de la carte. `api` : outils de core.mjs (aléa de la partie, apparition, événements, grille).
export function stepClosedMap(s, interact, api) {
  const def = closedDef(s), c = s.closed;
  let o = def.objectives[c.step];
  if (interact) {
    if (o && !c.holdUntil && api.dist(s.p, o.point) < CLOSED.reach && api.clearLine(s.grid, s.p, o.point)) {
      c.holdUntil = s.tick + o.hold;
      if (c.step === 0) s.terminal.activated = true;
      api.signal(s, "radio", o.point.x, o.point.y);
      api.event(s, o.label + " : maintien lancé.");
    } else api.evolve(s);
    if (s.state !== "run") return;
  }
  if (o && c.holdUntil && s.tick >= c.holdUntil) {
    c.holdUntil = 0; c.step++;
    api.event(s, o.done);
    api.restoreGrid(s);
    o = def.objectives[c.step];
  }
  const seconds = s.tick / TICK;
  // Élites intermédiaires sur deux jalons du contrat de combat.
  const times = CLOSED.eliteSlots.map(i => api.eliteTimes(s)[i]);
  const due = times.findIndex(t => seconds >= t && !s.eliteMilestones.includes(t));
  if (due >= 0) {
    const m = mouth(s, api), e = m && api.addEnemy(s, "elite", m.x, m.y);
    if (e) {
      e.finalElite = false; e.hp = CLOSED.eliteHp[due];
      s.eliteMilestones.push(times[due]);
      api.event(s, "ALERTE : élite sur la carte.");
    }
  }
  // Chef : il arrive quand le dernier maintien commence ; sa mort ouvre l'extraction.
  const last = c.step === def.objectives.length - 1 && c.holdUntil > 0;
  if ((last || closedReady(s)) && !s.bossSpawned) {
    const m = mouth(s, api), e = m && api.addEnemy(s, "elite", m.x, m.y);
    if (e) { e.finalElite = true; s.bossSpawned = true; api.event(s, "ALERTE : chef détecté."); }
  }
  if (s.tick < s.nextSpawn) return;
  s.nextSpawn = s.tick + Math.max(1, Math.round(closedInterval(seconds, c.holdUntil > 0) / api.spawnFactor(s)));
  const m = mouth(s, api);
  if (!m) return;
  for (let k = 0; k < closedPack(seconds); k++) {
    if (s.enemies.length >= CLOSED.enemyCap) break;
    const type = closedType(s.missionId, seconds, api.roll(s));
    const a = api.random(s) * Math.PI * 2, r = k ? 14 + api.random(s) * 26 : 0;
    api.addEnemy(s, type, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r);
  }
}

// Contrôle de sauvegarde (save.mjs) : forme et bornes de l'état propre à la carte.
export function validClosedState(d) {
  const def = closedMap(d?.missionId), c = d?.closed;
  if (!def) return c === null || c === undefined;
  const int = v => Number.isInteger(v) && v >= 0;
  if (!c || typeof c !== "object" || Array.isArray(c) || Object.keys(c).sort().join() !== "holdUntil,step") return false;
  if (!int(c.step) || c.step > def.objectives.length || !int(c.holdUntil)) return false;
  if (c.holdUntil && (c.step >= def.objectives.length || c.holdUntil < d.tick || c.holdUntil > d.tick + def.objectives[c.step].hold)) return false;
  if (d.terminal?.activated !== (c.step > 0 || c.holdUntil > 0)) return false;
  if (d.bossDefeated && !d.bossSpawned) return false;
  return d.state !== "won" || (c.step === def.objectives.length && d.bossDefeated === true);
}
