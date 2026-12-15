// v1.43 — Événements de vague annoncés (bible 179 §3 « Événements de vague annoncés »).
// Survie de 30 minutes seulement (mission_survival et Survies de film). À des minutes fixes tirées de la
// graine, le détecteur annonce un événement trente secondes avant, puis il se produit :
//   encerclement : anneau de contacts tombés des conduits autour du Marine, avec une brèche ;
//   ruee         : nuée de parasites rapides venue d'un seul côté.
// TOUTES LES VALEURS SONT PROVISOIRES. Registre : data/gameplay-evenements.v143.json.
// Le programme dérive de la graine par un générateur À PART : s.rng n'est ni lu ni modifié, les tirages
// existants ne sont pas décalés. L'état n'existe que si la partie est créée avec l'option evenementsV143
// (activée par la vue) : les parties de référence anciennes restent sans.
import {isFilmSurvival, filmTypes, filmBase} from "./franchise-roster.mjs";
import {tirageDerive, ordresCreer, ordresStep, ordresValide, ordreSomme, ordreFacteur} from "./survie-ordres-v143.mjs";
// v1.44 (bible 180 §6 point 5) : en Survie de quinze minutes, le programme (en ticks de la chronologie de
// 30 minutes, inchangé et sauvegardé tel quel) est lu à l'horloge de direction : chaque événement tombe à
// la moitié de sa minute. Le préavis reste en secondes réelles. Sans variante courte, rien ne change.
import {courteHorloge, courteTickDe} from "./survie-courte-v143.mjs";

const TICK = 60;
export const SURVIE_V143_MISSION = "mission_survival";

export const VAGUES_V143 = Object.freeze({
  preavis: 30,                                   // secondes d'annonce avant l'événement
  // Une minute tirée par fenêtre. Minutes paires : les élites tombent aux minutes impaires, le chef à 24:00.
  fenetres: Object.freeze([[4, 6], [8, 10, 12], [14, 16, 18], [20, 22], [26, 28]].map(f => Object.freeze(f))),
  palier: 300,                                   // secondes : l'effectif croît tous les cinq minutes
  reserve: 1,                                    // places laissées sous le plafond (comme les meutes)
  encerclement: Object.freeze({base: 12, parPalier: 2, rayons: Object.freeze([260, 300, 220, 340, 180]), breche: 80}),
  ruee: Object.freeze({base: 10, parPalier: 1, distances: Object.freeze([320, 280, 360, 240, 400]), largeur: 320})
});
// v1.44 (défaut D1) : recherche de repli d'une case libre. PROVISOIRE, jamais joué. Hors du registre v1.43, verrouillé.
export const VAGUES_REPLI_V144 = Object.freeze({
  pas: 32,            // pixels entre deux anneaux (une case)
  anneaux: 6,         // anneaux essayés autour de chaque point nominal
  distanceMin: 170,   // jamais plus près du joueur que cela, en pixels
  sens: Object.freeze([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].map(v => Object.freeze(v)))
});
export const VAGUE_TYPES = Object.freeze(["encerclement", "ruee"]);
// Repère écran : y vers le bas, donc l'angle pi/2 pointe au sud.
export const CAPS_V143 = Object.freeze(["est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest", "nord", "nord-est"]);
export const capAngle = cap => cap * Math.PI / 4;

let parDefaut = false;
// La vue appelle activerEvenementsV143(true). Les tests et les preuves anciennes restent à false.
export const activerEvenementsV143 = actif => { parDefaut = !!actif; };

export const survieV143Admise = (missionId, rules) => (missionId === SURVIE_V143_MISSION || missionId === "mission_survival_derelict" || isFilmSurvival(missionId)) && !rules?.daily;

// Règle d'époque : seuls les types admis par le contrat.
export function typeEvenement(missionId, type) {
  if (!isFilmSurvival(missionId)) return type === "ruee" ? "hugger" : "warrior";
  return type === "ruee" && filmTypes(missionId).has("hugger") ? "hugger" : filmBase(missionId);
}

// Programme de la partie : fonction pure de la graine.
export function programmeV143(seed) {
  const rnd = tirageDerive(seed, "vagues");
  const premier = rnd() < .5 ? 0 : 1;
  return VAGUES_V143.fenetres.map((fenetre, i) => {
    const minute = fenetre[Math.floor(rnd() * fenetre.length)];
    // Les deux premiers événements couvrent les deux types ; les suivants sont tirés.
    const type = VAGUE_TYPES[i === 0 ? premier : i === 1 ? 1 - premier : Math.floor(rnd() * VAGUE_TYPES.length)];
    // Encerclement : cap de la brèche (8 caps). Ruée : côté d'arrivée (4 côtés).
    const cap = type === "ruee" ? 2 * Math.floor(rnd() * 4) : Math.floor(rnd() * 8);
    return {type, at: minute * 60 * TICK, cap};
  });
}

export function v143Creer(s, options = {}) {
  if (!(options.evenementsV143 ?? parDefaut) || !survieV143Admise(s.missionId, s.rules)) return null;
  return {vagues: {programme: programmeV143(s.seed), prochain: 0, annoncee: false}, ordres: ordresCreer()};
}

export const vagueAnnoncee = s => {
  const w = s.v143?.vagues;
  return w?.annoncee ? w.programme[w.prochain] : null;
};
export const preavisTicks = s => Math.round((VAGUES_V143.preavis + ordreSomme(s, "preavis")) * TICK);
export function effectifVague(s, type) {
  const d = VAGUES_V143[type], paliers = Math.floor(courteHorloge(s, s.tick / TICK) / VAGUES_V143.palier);
  return Math.round((d.base + d.parPalier * paliers) * ordreFacteur(s, "renfort"));
}

function journal(s, text) { s.events.push({tick: s.tick, text}); if (s.events.length > 8) s.events.shift(); }
const silence = s => !!s.rules?.directives?.includes("silence");

// api : {addEnemy(s,type,x,y), libre(x,y,type) -> case praticable, plafond}. Renvoie le nombre de contacts posés.
export function declencherVague(s, evenement, api) {
  const type = typeEvenement(s.missionId, evenement.type), n = effectifVague(s, evenement.type), p = s.p;
  const place = () => s.enemies.length < api.plafond - VAGUES_V143.reserve;
  // v1.44 (défaut D1) : si aucun point nominal n'est praticable, on cherche la case libre la plus proche autour
  // de chacun, par anneaux, sans tirage. `admis` garde la forme de la vague (brèche ouverte, un seul côté).
  const poser = (points, admis) => {
    for (const [x, y] of points) if (api.libre(x, y, type)) return !!api.addEnemy(s, type, x, y);
    const R = VAGUES_REPLI_V144;
    for (let r = 1; r <= R.anneaux; r++) for (const [x, y] of points) for (const [dx, dy] of R.sens) {
      const qx = x + dx * r * R.pas, qy = y + dy * r * R.pas;
      if (Math.hypot(qx - p.x, qy - p.y) >= R.distanceMin && admis(qx, qy) && api.libre(qx, qy, type)) return !!api.addEnemy(s, type, qx, qy);
    }
    return false;
  };
  let poses = 0;
  if (evenement.type === "encerclement") {
    const breche = VAGUES_V143.encerclement.breche * Math.PI / 180, arc = Math.PI * 2 - breche, debut = capAngle(evenement.cap) + breche / 2;
    const horsBreche = (x, y) => { const e = Math.atan2(y - p.y, x - p.x) - capAngle(evenement.cap); return Math.abs(Math.atan2(Math.sin(e), Math.cos(e))) > breche / 2; };
    for (let k = 0; k < n && place(); k++) {
      const a = debut + arc * (k + .5) / n;
      if (poser(VAGUES_V143.encerclement.rayons.map(r => [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r]), horsBreche)) poses++;
    }
  } else {
    const a = capAngle(evenement.cap), ux = Math.cos(a), uy = Math.sin(a), l = VAGUES_V143.ruee.largeur;
    for (let k = 0; k < n && place(); k++) {
      const t = n > 1 ? (k / (n - 1) - .5) * l : 0;
      if (poser(VAGUES_V143.ruee.distances.map(d => [p.x + ux * d - uy * t, p.y + uy * d + ux * t]), (x, y) => (x - p.x) * ux + (y - p.y) * uy >= VAGUES_REPLI_V144.distanceMin)) poses++;
    }
  }
  return poses;
}

// Appelé une fois par tick de jeu par le moteur.
export function v143Step(s, api) {
  const v = s.v143;
  if (!v) return;
  if (ordresStep(s)) return;
  const w = v.vagues, e = w.programme[w.prochain];
  if (!e) return;
  const cap = CAPS_V143[e.cap], at = courteTickDe(s, e.at);
  if (!w.annoncee && s.tick < at && s.tick >= at - preavisTicks(s)) {
    w.annoncee = true;
    const delai = Math.ceil((at - s.tick) / TICK);
    // v1.44 (défaut D5) : « Alerte », et non « Détecteur » : l'annonce ne dépend pas d'un détecteur porté.
    journal(s, silence(s) ? "Vibrations dans la structure. Origine non localisée."
      : e.type === "encerclement" ? "Alerte : mouvement dans les conduits, tous azimuts. Encerclement dans " + delai + " s. Brèche prévue : " + cap + "."
      : "Alerte : essaim rapide en approche, côté " + cap + ". Contact dans " + delai + " s.");
  }
  if (s.tick >= at) {
    const poses = declencherVague(s, e, api);
    w.prochain++; w.annoncee = false;
    journal(s, e.type === "encerclement" ? "Encerclement : " + poses + (poses > 1 ? " contacts" : " contact") + " par les conduits. Brèche : " + cap + "."
      : "Ruée : " + poses + (poses > 1 ? " parasites" : " parasite") + ", côté " + cap + ".");
  }
}

// Sauvegarde : null (partie sans événements, ou sauvegarde antérieure) ou état entièrement recalculable.
export function v143Valide(s) {
  const v = s.v143;
  if (v === null) return true;
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).sort().join() !== "ordres,vagues") return false;
  if (!survieV143Admise(s.missionId, s.rules) || !Number.isSafeInteger(s.tick) || s.tick < 0) return false;
  const w = v.vagues;
  if (!w || typeof w !== "object" || Array.isArray(w) || Object.keys(w).sort().join() !== "annoncee,prochain,programme") return false;
  const programme = programmeV143(s.seed);
  if (JSON.stringify(w.programme) !== JSON.stringify(programme) || typeof w.annoncee !== "boolean") return false;
  if (w.prochain !== programme.filter(e => courteTickDe(s, e.at) <= s.tick).length) return false;
  if (w.annoncee && !(w.prochain < programme.length && s.tick >= courteTickDe(s, programme[w.prochain].at) - preavisTicks(s))) return false;
  return ordresValide(s);
}
