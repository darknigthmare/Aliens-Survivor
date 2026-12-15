// BL-LORE-23 — cartes sans fin (bible 176 §5) : une variante SANS FIN par Survie de film.
// Lieu, horde, héros et armes : ceux de la Survie de film réutilisée (classement du lieu : film).
// Scénario : création du jeu (ORI) ; une durée illimitée n'est pas la situation de l'œuvre, le
// cadre affiché est donc « Simulation ». Aucun visuel nouveau : statut visuel BLOCKOUT.
//
// Architecture : la partie reste une Survie de film ordinaire de core.mjs (même missionId). Ce
// module l'enrobe sans modifier le moteur : il neutralise le chef final et l'extraction (aucune
// victoire possible), reprend la cadence d'apparition, le plafond de contacts, les élites et la
// robustesse selon une règle de paliers en données, tient le score et le meilleur score par lieu.
// Registre miroir : data/content-cartes-sans-fin.v142.json (égalité vérifiée par test).
import {TICK, TILE, addEnemy, fits, sceneOf, center, eliteSkin} from "./core.mjs";
import {colonnesDe} from "./grille-v144.mjs";
import {SURVIVAL, SURVIVAL_ENEMY_CAP, ENRAGE, breathPhase, breathIntervalFactor, survivalEliteTimes, starterWeapon} from "./survival.mjs";
import {FILM_SURVIVALS} from "./franchise-roster.mjs";
import {moduleSpawnPoints} from "./survival-sector.mjs";
import {planOfSector} from "./film-sectors.mjs";
import {difficultyOf, difficultyEliteTimes} from "./difficulty.mjs";
import {spawnFactor} from "./rules.mjs";
import {FRAMES} from "./mission-frame.mjs";
import {quartiersSansFin} from "./quartiers-survies-v144.mjs"; // v1.44 : sur le plan en quartiers, ouverture par paliers

export const VERSION_SANS_FIN = "v1.42";
export const CLE_SANS_FIN = "aliens-survivor-cartes-sans-fin-v142";
export const PARAMETRE_SANS_FIN = "sansfin";

// Règle de montée, en données. Valeurs PROVISOIRES, à régler au playtest.
// Un palier dure `palierSecondes`. À chaque palier : `plafondPas` contacts de plus au plafond,
// jusqu'à `plafondMoteur` (plafond du moteur de Survie, vérifié par test) ; `cadencePas` de plus
// à la cadence d'apparition, jusqu'à `cadenceMax`, l'intervalle ne descendant jamais sous
// `intervalleMin` (plancher du moteur). Une fois plafond et cadence à leur borne (le « plateau »),
// les paliers alternent sans fin : rangs impairs au-delà du plateau, `robustessePas` de points de
// vie et de dégâts en plus pour tous les contacts ; rangs pairs, `elitePas` secondes de moins
// entre deux groupes d'élites, jusqu'à `eliteMin` ; ensuite ces rangs reviennent à la robustesse.
// Aucun horizon : la robustesse n'a pas de plafond.
export const REGLE_SANS_FIN = Object.freeze({
  palierSecondes: 120,
  plafondBase: 160, plafondPas: 10, plafondMoteur: 260,
  cadenceBase: 1, cadencePas: .05, cadenceMax: 2,
  rampeDepart: 100, rampeSecondesParTick: 18, rampeSocle: 14, intervalleMin: 8,
  robustessePas: .08,
  elitePremiere: 180, eliteBase: 120, elitePas: 10, eliteMin: 60,
  eliteGroupeMax: 3, eliteGroupePaliers: 5,
  elitePvBase: 100, elitePvPas: 40, elitePvMax: 900,
  chefTousLesPaliers: 12, chefPv: 900,
  pointsParSeconde: 10, pointsParElimination: 5
});

const variante = (id, mission, lieu, source) => Object.freeze({
  id, mission, lieu, source,
  classement: Object.freeze({lieu: "film", scenario: "ORI"}),
  cadre: "simulation",
  regle: REGLE_SANS_FIN,
  statutRegles: "tested",
  statutVisuel: "BLOCKOUT",
  valeurs: "PROVISOIRES"
});

export const CARTES_SANS_FIN = Object.freeze([
  variante("sans_fin_f79", "mission_survival_f79", "Nostromo", "F79"),
  variante("sans_fin_f92", "mission_survival_f92", "Fiorina 161", "F92"),
  variante("sans_fin_f97", "mission_survival_f97", "Auriga", "F97"),
  variante("sans_fin_p12", "mission_survival_p12", "LV-223", "P12"),
  variante("sans_fin_c17", "mission_survival_c17", "Planète 4", "C17"),
  variante("sans_fin_f24", "mission_survival_f24", "Renaissance", "F24")
]);
const PAR_ID = new Map(CARTES_SANS_FIN.map(v => [v.id, v]));
const PAR_MISSION = new Map(CARTES_SANS_FIN.map(v => [v.mission, v]));
export const carteSansFin = id => PAR_ID.get(id) ?? null;
export const carteDeMission = mission => PAR_MISSION.get(mission) ?? null;
export const lienSansFin = v => "./index.html?contrat=" + v.mission + "&" + PARAMETRE_SANS_FIN + "=1";
// Variante demandée par l'adresse (« ?contrat=…&sansfin=1 »), ou null.
export function carteDuLien(search) {
  const q = search instanceof URLSearchParams ? search : new URLSearchParams(search);
  return q.get(PARAMETRE_SANS_FIN) === "1" ? carteDeMission(q.get("contrat")) : null;
}
export const cadreSansFin = () => FRAMES.simulation;
export const titreSansFin = v => "Sans fin : " + v.lieu;

// ---- Règle de paliers (fonctions pures) -------------------------------------------------------
const entier = n => Number.isSafeInteger(n) && n >= 0;
export const palierDe = (secondes, regle = REGLE_SANS_FIN) => Math.floor(Math.max(0, secondes) / regle.palierSecondes);
// Palier où plafond et cadence atteignent tous deux leur borne.
export const plateauSansFin = (regle = REGLE_SANS_FIN) => Math.max(0,
  Math.ceil((regle.plafondMoteur - regle.plafondBase) / regle.plafondPas),
  Math.ceil((regle.cadenceMax - regle.cadenceBase) / regle.cadencePas - 1e-9));
export function profilPalier(n, regle = REGLE_SANS_FIN) {
  if (!entier(n)) throw new RangeError("Carte sans fin : palier entier positif requis");
  const r = regle, au = Math.max(0, n - plateauSansFin(r)), pair = Math.floor(au / 2);
  const crans = Math.ceil((r.eliteBase - r.eliteMin) / r.elitePas);
  return Object.freeze({
    palier: n,
    plafond: Math.min(r.plafondMoteur, r.plafondBase + r.plafondPas * n),
    cadence: Math.min(r.cadenceMax, Math.round((r.cadenceBase + r.cadencePas * n) * 100) / 100),
    robustesse: Math.round((1 + r.robustessePas * (Math.ceil(au / 2) + Math.max(0, pair - crans))) * 100) / 100,
    eliteToutesLes: Math.max(r.eliteMin, r.eliteBase - r.elitePas * pair),
    eliteGroupe: Math.min(r.eliteGroupeMax, 1 + Math.floor(n / r.eliteGroupePaliers)),
    elitePv: Math.min(r.elitePvMax, r.elitePvBase + r.elitePvPas * n)
  });
}
// Indice de pression d'un palier : somme de termes tous croissants. Sert aux comparaisons.
export function pressionPalier(n, regle = REGLE_SANS_FIN) {
  const p = profilPalier(n, regle);
  return p.plafond / regle.plafondMoteur + p.cadence + p.robustesse + regle.eliteBase / p.eliteToutesLes +
    p.eliteGroupe + p.elitePv / regle.elitePvMax;
}
// Intervalle d'apparition (ticks) : rampe du film, respiration de trois minutes, cadence du palier.
export function intervalleSansFin(secondes, regle = REGLE_SANS_FIN, facteur = 1) {
  const base = Math.max(regle.rampeSocle, regle.rampeDepart - Math.floor(secondes / regle.rampeSecondesParTick));
  const souffle = breathIntervalFactor(secondes % SURVIVAL.cycle, SURVIVAL);
  return Math.max(regle.intervalleMin, Math.round(base * souffle / (profilPalier(palierDe(secondes, regle), regle).cadence * facteur)));
}
export const scoreSansFin = (secondes, eliminations, regle = REGLE_SANS_FIN) =>
  Math.floor(secondes) * regle.pointsParSeconde + eliminations * regle.pointsParElimination;

// ---- Séance : enrobage d'une Survie de film ---------------------------------------------------
const tirage = seance => { let x = seance.alea >>> 0; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; seance.alea = x >>> 0; return seance.alea / 4294967296; };
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// v1.44 : la largeur est celle du champ lu (plans en quartiers : 88 à 128 colonnes, et non 64).
export const caseDe = (p, champ) => Math.floor(p.y / TILE) * colonnesDe(champ) + Math.floor(p.x / TILE);

// Enrobe une partie neuve créée par core.create(…, variante.mission, …). Le chef final est
// marqué « déjà apparu » et les jalons d'élites du film « déjà faits » : le moteur ne les lance
// plus, et sans chef vaincu l'extraction (seule victoire) ne peut pas s'ouvrir.
export function ouvrirSansFin(run, v) {
  if (!v || !PAR_ID.has(v.id) || run?.missionId !== v.mission) throw new Error("Carte sans fin : variante ou partie incompatible");
  if (run.tick !== 0) throw new Error("Carte sans fin : partie neuve requise");
  run.bossSpawned = true; run.bossDefeated = false; quartiersSansFin(run); // v1.44 : sans effet sans plan en quartiers
  run.eliteMilestones = [...difficultyEliteTimes(run, survivalEliteTimes(run.missionId))];
  return {variante: v, run, alea: (run.seed ^ 0x5a17f142) >>> 0 || 1, dernierId: run.nextId - 1,
    prochaineElite: v.regle.elitePremiere, elitesEnAttente: 0, chefEnAttente: 0, dernierChef: 0, fin: null};
}
const actif = seance => seance.run.state === "run" || seance.run.state === "upgrade";
export const palierSeance = seance => palierDe(seance.run.tick / TICK, seance.variante.regle);

function poserElite(seance, pv, chef) {
  const run = seance.run, scene = sceneOf(run);
  const points = [...scene.rooms.flatMap(([x, y, w, h]) => [center(x + 2, y + 2), center(x + w - 3, y + h - 3), center(x + w - 3, y + 2)]),
    ...(run.sector ? moduleSpawnPoints(run.sector.modules, planOfSector(run.missionId, run.sector)) : [])];
  const loin = points.filter(c => distance(c, run.p) > 330 && fits(run.grid, c.x, c.y, 18));
  const joignables = loin.filter(c => run.navLarge?.[caseDe(c, run.navLarge)] >= 0);
  const choix = joignables.length ? joignables : loin;
  if (!choix.length) return false;
  const c = choix[Math.floor(tirage(seance) * choix.length)], e = addEnemy(run, "elite", c.x, c.y);
  if (!e) return false;
  const peau = eliteSkin(run.missionId, chef);
  Object.assign(e, {finalElite: false, hp: pv, enrageAt: Math.round(pv * ENRAGE.ratio), enraged: false, ...(peau ? {skin: peau} : {})});
  return true;
}
const annoncer = (run, text) => { run.events.push({tick: run.tick, text}); if (run.events.length > 8) run.events.shift(); };

// Un pas de simulation. `step` est core.step, passé par l'appelant (aucun état global).
export function avancerSansFin(seance, input, step) {
  const run = seance.run, r = seance.variante.regle;
  if (run.state !== "run" || run.paused) { step(run, input); return seance; }
  const du = run.tick + 1 >= run.nextSpawn;
  step(run, input);
  // Garde : aucune victoire. L'extraction exige un chef vaincu, qui n'existe pas ici.
  run.bossSpawned = true; run.bossDefeated = false;
  if (run.state === "won") throw new Error("Carte sans fin : victoire impossible atteinte");
  // Les annonces de la chronologie de 30 min (extraction, purge) ne s'appliquent pas.
  if (run.tick === SURVIVAL.extractAt * TICK || run.tick === SURVIVAL.duration * TICK)
    run.events = run.events.filter(e => !(e.tick === run.tick && /PURGE|extraction/.test(e.text)));
  if (!actif(seance)) return seance;
  const secondes = run.tick / TICK, n = palierDe(secondes, r), profil = profilPalier(n, r);
  if (run.tick % (r.palierSecondes * TICK) === 0) annoncer(run, "Palier " + n + " : la pression monte.");
  // Cadence : le moteur vient de programmer sa prochaine apparition, la règle la reprogramme.
  if (du && run.nextSpawn > run.tick)
    run.nextSpawn = run.tick + intervalleSansFin(secondes, r, spawnFactor(run) * difficultyOf(run).spawn);
  // Plafond de contacts du palier (le moteur garde son propre plafond au-dessus).
  if (run.enemies.length >= profil.plafond - 1 && run.nextSpawn <= run.tick + 1) run.nextSpawn = run.tick + 2;
  // Élites et chef récurrent, propres à la règle.
  if (secondes >= seance.prochaineElite) {
    seance.elitesEnAttente = Math.min(r.eliteGroupeMax, seance.elitesEnAttente + profil.eliteGroupe);
    seance.prochaineElite += profil.eliteToutesLes;
    annoncer(run, "ALERTE : élites en approche — palier " + n + ".");
  }
  if (n > 0 && n % r.chefTousLesPaliers === 0 && seance.dernierChef !== n) {
    seance.dernierChef = n; seance.chefEnAttente = 1;
    annoncer(run, "ALERTE : chef de vague — palier " + n + ".");
  }
  if (seance.chefEnAttente && poserElite(seance, r.chefPv, true)) seance.chefEnAttente = 0;
  while (seance.elitesEnAttente && poserElite(seance, profil.elitePv, false)) seance.elitesEnAttente--;
  // Robustesse : points de vie et dégâts des contacts apparus pendant ce pas.
  if (run.nextId - 1 > seance.dernierId) {
    if (profil.robustesse !== 1) for (const e of run.enemies) if (e.id > seance.dernierId) {
      e.hp = Math.round(e.hp * profil.robustesse); e.damage = Math.round(e.damage * profil.robustesse);
      if (e.enrageAt) e.enrageAt = Math.round(e.hp * ENRAGE.ratio);
    }
    seance.dernierId = run.nextId - 1;
  }
  return seance;
}

// Abandon volontaire : fin de partie sans victoire. Sans effet sur une partie déjà terminée.
export function abandonnerSansFin(seance) {
  if (!actif(seance)) return false;
  seance.fin = "abandon"; seance.run.state = "dead"; seance.run.paused = false; seance.run.offers = [];
  return true;
}
export const finSansFin = seance => seance.run.state === "dead" ? (seance.fin ?? "mort") : null;

// ---- Meilleur score par lieu, stockage local --------------------------------------------------
const vide = () => ({version: 1, meilleurs: {}});
const resultatValide = r => !!r && typeof r === "object" && !Array.isArray(r) &&
  Object.keys(r).sort().join() === "eliminations,palier,score,secondes" && Object.values(r).every(entier);
export function lireScoresSansFin(storage) {
  try {
    const d = JSON.parse(storage?.getItem(CLE_SANS_FIN) ?? "null");
    if (!d || d.version !== 1 || !d.meilleurs || typeof d.meilleurs !== "object" || Array.isArray(d.meilleurs)) return vide();
    return {version: 1, meilleurs: Object.fromEntries(Object.entries(d.meilleurs).filter(([id, r]) => PAR_ID.has(id) && resultatValide(r)))};
  } catch { return vide(); }
}
export const meilleurSansFin = (storage, id) => lireScoresSansFin(storage).meilleurs[id] ?? null;
export function resultatSansFin(seance) {
  const secondes = Math.floor(seance.run.tick / TICK), eliminations = seance.run.kills;
  return {score: scoreSansFin(secondes, eliminations, seance.variante.regle), secondes, eliminations, palier: palierSeance(seance)};
}
// Clôt une partie terminée : enregistre le meilleur score du lieu s'il est battu. Idempotent.
export function cloreSansFin(seance, storage) {
  const fin = finSansFin(seance);
  if (!fin) throw new Error("Carte sans fin : la partie n’est pas terminée");
  const resultat = resultatSansFin(seance), scores = lireScoresSansFin(storage), ancien = scores.meilleurs[seance.variante.id] ?? null;
  const record = !ancien || resultat.score > ancien.score;
  let enregistre = !record;
  if (record) {
    scores.meilleurs[seance.variante.id] = resultat;
    try { storage.setItem(CLE_SANS_FIN, JSON.stringify(scores)); enregistre = true; } catch { enregistre = false; }
  }
  return {fin, resultat, meilleur: record ? resultat : ancien, record, enregistre};
}

// ---- Textes de l'interface, sans accès au DOM -------------------------------------------------
const duree = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
export const etiquetteSansFin = seance => "SANS FIN · palier " + palierSeance(seance) + " · " +
  breathPhase((seance.run.tick / TICK) % SURVIVAL.cycle, SURVIVAL).toUpperCase();
export function guideSansFin(seance) {
  if (!actif(seance)) return null;
  const n = palierSeance(seance), r = seance.variante.regle, secondes = seance.run.tick / TICK;
  return {stage: "survive", phase: breathPhase(secondes % SURVIVAL.cycle, SURVIVAL),
    signal: "[" + FRAMES.simulation.label + "] " + titreSansFin(seance.variante),
    objective: "Tenir · palier " + (n + 1) + " dans " + Math.ceil((n + 1) * r.palierSecondes - secondes) + " s · score " +
      resultatSansFin(seance).score.toLocaleString("fr-FR")};
}
export function bilanSansFin(cloture, v) {
  const {fin, resultat: r, meilleur, record, enregistre} = cloture;
  return {
    titre: fin === "abandon" ? "Abandon · bilan" : "Signal perdu · bilan",
    entete: "[" + FRAMES.simulation.label + "] " + titreSansFin(v),
    cause: fin === "abandon" ? "Partie abandonnée" : "Mort au palier " + r.palier,
    conseil: record ? (enregistre ? "Nouveau meilleur score pour ce lieu, enregistré sur cet appareil." : "Nouveau meilleur score, mais l’enregistrement local a échoué.")
      : "Meilleur score du lieu inchangé.",
    lignes: [["Score", r.score.toLocaleString("fr-FR")], ["Temps tenu", duree(r.secondes)], ["Éliminations", r.eliminations],
      ["Palier atteint", r.palier], ["Meilleur score du lieu", meilleur.score.toLocaleString("fr-FR") + " (" + duree(meilleur.secondes) + ")"]],
    resume: titreSansFin(v) + " · score " + r.score.toLocaleString("fr-FR") + " · score uniquement, aucun crédit."
  };
}

// ---- Bot scripté (tests et mesures) -----------------------------------------------------------
// Vulnérable, jamais soigné : s'écarte des contacts proches, ramasse coffres et caisses quand la
// voie est libre, déclenche sa capacité toutes les 50 s, classe les offres vers l'évolution.
// Il fait un pas de côté quand un contact télégraphie une attaque. `soutienJusqua` (secondes) :
// phase scriptée pendant laquelle le script lui rend ses points de vie avant chaque pas ; ensuite
// il est livré à lui-même. Il abandonne à `abandonA` secondes s'il est encore en vie.
// Sonde de tenue, pas un joueur : ses résultats ne mesurent aucun équilibrage.
const rang = id => id.startsWith("evolve:") ? 0 : id === "damage" ? 1 : id === "cadence" || id === "specialization" ? 2 :
  id.startsWith("rank:") ? 3 : id === "passive:armor" || id === "passive:hp" ? 3.5 : id.startsWith("passive:") ? 4 : id.startsWith("equip:") ? 5 : 6;
export function botSansFin(v, seed, {create, step, choose, abandonA = 600, soutienJusqua = 0, storage = null, crewId, weaponId, options = {}} = {}) {
  const run = create(seed, weaponId ?? starterWeapon(v.mission), v.mission, crewId, options), seance = ouvrirSansFin(run, v);
  let pic = 0, victoire = false;
  while (actif(seance)) {
    if (run.state === "upgrade") { choose(run, [...run.offers].sort((a, b) => rang(a) - rang(b))[0]); continue; }
    if (run.tick >= abandonA * TICK) { abandonnerSansFin(seance); break; }
    let rx = 0, ry = 0, menace = 0;
    for (const e of run.enemies) {
      if (e.dead || e.type === "egg") continue;
      const d = distance(e, run.p);
      if (d < 220 && d > 0) { const w = (220 - d) / 220; rx += (run.p.x - e.x) / d * w; ry += (run.p.y - e.y) / d * w; menace += w; }
      if (((e.rWindup ?? 0) > 0 || (e.windup ?? 0) > 0) && d < 320) {
        const q = e.rWindup > 0 ? e.rAngle : Math.atan2(run.p.y - e.y, run.p.x - e.x), cote = (e.id & 1) ? 1 : -1;
        rx += -Math.sin(q) * cote * 2.5; ry += Math.cos(q) * cote * 2.5; menace += 1;
      }
    }
    if (run.tick < soutienJusqua * TICK) run.p.hp = run.p.maxHp;
    const butin = [...run.chests, ...run.crates].sort((a, b) => distance(a, run.p) - distance(b, run.p))[0];
    const a = run.tick / 900;
    let x = Math.cos(a) * .4 + rx, y = Math.sin(a * 1.3) * .4 + ry;
    if (menace < .6 && butin && distance(butin, run.p) < 700) { const d = distance(butin, run.p) || 1; x += (butin.x - run.p.x) / d; y += (butin.y - run.p.y) / d; }
    const norme = Math.hypot(x, y) || 1, bx = run.p.x, by = run.p.y;
    // « interact » à chaque pas : si une extraction s'ouvrait, le bot la prendrait.
    avancerSansFin(seance, {x: x / norme, y: y / norme, interact: true, ability: run.tick % (50 * TICK) === 0}, step);
    if (actif(seance) && run.state === "run" && Math.hypot(run.p.x - bx, run.p.y - by) < .5)
      avancerSansFin(seance, {x: (run.tick >> 7) & 1 ? 1 : -1, y: (run.tick >> 8) & 1 ? 1 : -1}, step);
    pic = Math.max(pic, run.enemies.length);
    victoire ||= run.state === "won";
  }
  const cloture = cloreSansFin(seance, storage ?? {getItem: () => null, setItem() {}});
  return {id: v.id, seed, fin: cloture.fin, victoire, niveau: run.p.level, pic, ...cloture.resultat, record: cloture.record, enregistre: cloture.enregistre};
}
