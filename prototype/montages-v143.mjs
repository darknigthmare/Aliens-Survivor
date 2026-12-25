// Montages de terrain v1.43 (bible 179 §3 et §6 : union de deux armes en une, qui libère un emplacement).
// Registre : data/gameplay-montages.v143.json (comparé par montages-v143.test.mjs), validateur :
// scripts/validate_gameplay_montages_v143.py.
//
// RÈGLE : les deux armes d'une recette sont tenues, toutes deux au rang maximum, et un coffre est ouvert
// (comme une évolution ; une évolution admissible passe AVANT un montage). L'arme « montée » quitte les
// emplacements d'arme et continue de tirer, avec son état propre, depuis s.montages ; l'arme « hôte »
// garde sa place. Gain : un emplacement d'arme libéré. Aucun bonus de statistique.
// STATUT : chaque montage est une CRÉATION ORIGINALE DE JEU (ORI), un bricolage de terrain sans
// désignation militaire. Les deux armes réunies sont de la même époque et de la même sphère.
// Aucun tirage aléatoire ; s.montages n'existe qu'après un premier montage (rien ne change avant).
// VALEURS PROVISOIRES, non équilibrées, non mesurées avec des joueurs. Aucun visuel propre (BLOCKOUT).
export const MONTAGE_RANK = 8; // rang maximum d'une arme dans core.mjs. PROVISOIRE comme condition.
const m = (id, def) => Object.freeze({id: "montage_" + id, status: "ORI_GAMEPLAY", canon: "ori", provisional: true, ...def, parts: Object.freeze([...def.parts])});
export const MONTAGES = Object.freeze([
  m("impulsion_lance_grenades", {name: "Montage de terrain : fusil à impulsion et lance-grenades à pompe", parts: ["weapon_m41a", "weapon_u1_launcher"],
    sphere: "Marines coloniaux", era: "2179", source: "F86",
    note: "Le lance-grenades est sanglé sous le fusil : les deux tirent, un seul emplacement est occupé."}),
  m("incinerateur_fusil_pompe", {name: "Montage de terrain : incinérateur et fusil à pompe", parts: ["weapon_m240", "weapon_ithaca37"],
    sphere: "Marines coloniaux", era: "2179", source: "F86",
    note: "Le fusil à pompe est fixé le long du réservoir : flamme de près, chevrotine en appoint."}),
  m("pistolet_couteau", {name: "Montage de terrain : pistolet d'appoint et couteau de combat", parts: ["weapon_backup_pistol", "weapon_combat_knife"],
    sphere: "Marines coloniaux", era: "2179", source: "F86",
    note: "Le couteau est ligaturé sous le canon du pistolet d'appoint, à la manière d'une baïonnette de fortune."})
]);
export const MONTAGE_IDS = Object.freeze(MONTAGES.map(x => x.id));
export const MONTAGE_BY_ID = Object.freeze(Object.fromEntries(MONTAGES.map(x => [x.id, x])));
const KEYS = "ammo,angle,cooldown,evolved,mag,montage,rank,reload,weaponId";

export const montagesTenus = s => Array.isArray(s?.montages) ? s.montages : [];
// Vrai si cette arme est déjà montée sur une autre : elle ne peut plus être équipée ni proposée.
export const montageTient = (s, id) => montagesTenus(s).some(x => x.weaponId === id);

// Hôte et arme montée d'une recette pour cette partie, ou null. L'arme principale est toujours l'hôte ;
// entre deux armes secondaires, la première de la recette est l'hôte.
function roles(s, recipe) {
  const [a, b] = recipe.parts, slot = id => id === s.weaponId ? s.p : s.supportWeapons.find(w => w.weaponId === id);
  const sa = slot(a), sb = slot(b);
  if (!sa || !sb || sa.rank !== MONTAGE_RANK || sb.rank !== MONTAGE_RANK) return null;
  return b === s.weaponId ? {host: b, mounted: sa} : {host: a, mounted: sb};
}
export const montagesAdmissibles = s => Array.isArray(s?.supportWeapons)
  ? MONTAGES.filter(r => !montagesTenus(s).some(x => x.montage === r.id) && roles(s, r)).map(r => r.id) : [];

// Réalise le premier montage admissible, dans l'ordre du registre. Renvoie son id, ou null.
export function appliquerMontage(s, event) {
  const id = montagesAdmissibles(s)[0];
  if (!id) return null;
  const recipe = MONTAGE_BY_ID[id], {mounted} = roles(s, recipe);
  s.supportWeapons.splice(s.supportWeapons.indexOf(mounted), 1);
  const {weaponId, rank, mag, ammo, reload, cooldown, angle, evolved} = mounted;
  (s.montages ??= []).push({weaponId, rank, mag, ammo, reload, cooldown, angle, evolved, montage: id});
  event?.(s, recipe.name + ". Un emplacement d'arme est libéré.");
  return id;
}

// Libellés pour l'affichage : un texte par montage réalisé.
export const etiquettesMontages = s => montagesTenus(s).map(x => MONTAGE_BY_ID[x.montage]?.name).filter(Boolean);

// Sauvegarde : forme stricte. `magazine(d, id)` est weaponMagazine de core.mjs.
export function montagesValides(d, magazine) {
  const list = d?.montages;
  if (!Array.isArray(list) || !list.length || list.length > MONTAGES.length || !Array.isArray(d.supportWeapons) || !d.p) return false;
  const seen = new Set(), int = v => Number.isSafeInteger(v) && v >= 0;
  for (const x of list) {
    // `aimLock` (cible tactique posée par le tir) est le seul champ facultatif d'une arme montée.
    if (!x || typeof x !== "object" || Array.isArray(x) || Object.keys(x).filter(k => k !== "aimLock").sort().join() !== KEYS) return false;
    if (Object.hasOwn(x, "aimLock")) {
      const a = x.aimLock;
      if (!a || typeof a !== "object" || Array.isArray(a) || Object.keys(a).sort().join() !== "id,until" || !int(a.id) || a.id >= d.nextId || !int(a.until)) return false;
    }
    const recipe = MONTAGE_BY_ID[x.montage];
    if (!recipe || seen.has(x.montage) || !recipe.parts.includes(x.weaponId)) return false;
    seen.add(x.montage);
    const host = recipe.parts.find(id => id !== x.weaponId);
    // L'arme montée n'occupe plus d'emplacement ; l'hôte est toujours tenue, au rang maximum.
    if (x.weaponId === d.weaponId || d.supportWeapons.some(w => w?.weaponId === x.weaponId)) return false;
    const hostSlot = host === d.weaponId ? d.p : d.supportWeapons.find(w => w?.weaponId === host);
    if (!hostSlot || hostSlot.rank !== MONTAGE_RANK || x.rank !== MONTAGE_RANK) return false;
    if (!int(x.mag) || x.mag < 1 || x.mag !== magazine(d, x.weaponId) || !int(x.ammo) || x.ammo > x.mag || !int(x.reload) || !int(x.cooldown)) return false;
    if (typeof x.angle !== "number" || !Number.isFinite(x.angle) || typeof x.evolved !== "boolean") return false;
  }
  return true;
}

// ---- Registre : forme exacte de data/gameplay-montages.v143.json --------------------------------------
export function montagesRegistry() {
  return {
    version: "1.43", feature: "montages de terrain", module: "prototype/montages-v143.mjs",
    notes: "Union de deux armes déjà présentes en une, qui libère un emplacement d'arme. Chaque montage est une création originale de jeu, un bricolage de terrain sans désignation militaire ; les armes réunies sont de la même époque et de la même sphère. Valeurs provisoires, non équilibrées. Aucun visuel propre.",
    balance_status: "not_measured_with_players", productionReady: false, provisional: true,
    rule: {rank: MONTAGE_RANK, trigger: "coffre ouvert, les deux armes tenues au rang maximum", priority: "une évolution admissible passe avant un montage",
      effect: "l'arme montée quitte les emplacements et continue de tirer ; un emplacement d'arme est libéré", statBonus: false, random: false},
    entries: MONTAGES.map(x => ({id: x.id, name: x.name, parts: x.parts, sphere: x.sphere, era: x.era, source: x.source, canon: x.canon, status: x.status,
      provisional: x.provisional, note: x.note, rules_status: "tested", visual_status: "none_blockout", productionReady: false}))
  };
}
