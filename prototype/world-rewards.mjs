// Protocoles ORI de l'expédition. Les rangs de ce mode sont distincts des
// six emplacements du moteur principal. Aucun achat ni gain de profil ici.
export const HORDE_UPGRADES = Object.freeze({
  damage: {label: "Munitions perforantes", effect: "+25 % dégâts", max: 6},
  cadence: {label: "Culasse allégée", effect: "−12 % intervalle de tir", max: 5},
  range: {label: "Optique", effect: "+2 m de portée", max: 4},
  multishot: {label: "Second canon", effect: "+1 cible par rafale", max: 2},
  armor: {label: "Plastron M3", effect: "−1 dégât par coup", max: 4},
  regen: {label: "Stimulants", effect: "+0,5 PV/s", max: 4},
  heal: {label: "Trousse de soins", effect: "+35 PV", max: Infinity}
});

function protocol(label, effect, requires) {
  const recipe = Object.entries(requires).map(([id, n]) => HORDE_UPGRADES[id].label + " " + n).join(" + ");
  return Object.freeze({label, effect, recipe, requires: Object.freeze(requires)});
}
export const HORDE_PROTOCOLS = Object.freeze({
  fan: protocol("Éventail", "Jusqu’à deux cibles proches supplémentaires à 60 % des dégâts.", {damage: 2, multishot: 1}),
  pursuit: protocol("Relais", "Frappe aussi le contact visible restant le plus éloigné à 75 % des dégâts.", {cadence: 2, range: 1}),
  renewal: protocol("Relève", "À pied, récupérez 5 PV à chaque dixième élimination.", {armor: 2, regen: 1})
});
const PROTOCOL_IDS = Object.keys(HORDE_PROTOCOLS);
const RANK_IDS = Object.keys(HORDE_UPGRADES).filter(id => id !== "heal");
export const CHEST_CAP = 16;
const REACH = 2.8;
export const newHordeRewards = () => ({chests: [], pending: null, evolutions: []});
export const evolved = (h, id) => h.rewards.evolutions.includes(id);
const eligible = (h, id) => Object.entries(HORDE_PROTOCOLS[id].requires).every(([key, n]) => h.ranks[key] >= n);

// Input has already passed the weapon's visibility, range and sector checks.
// The three portions never overlap, even in a sparse wave.
export function hordeBurst(h, sortedTargets) {
  const count = 1 + h.ranks.multishot;
  const end = count + (evolved(h, "fan") ? 2 : 0);
  const hits = sortedTargets.slice(0, end).map((target, i) => ({target, factor: i < count ? 1 : .6}));
  if (evolved(h, "pursuit") && sortedTargets.length > end) {
    hits.push({target: sortedTargets.at(-1), factor: .75});
  }
  return hits;
}

export function dropEliteChest(h, enemy) {
  const r = h.rewards;
  if (enemy.kind !== "elite" || enemy.hp > 0 || r.chests.some(c => c.id === enemy.id)) return;
  // An expedition can continue indefinitely after the ship arrives.
  if (r.chests.length === CHEST_CAP) r.chests.splice(r.chests.findIndex(c => c.id !== r.pending?.id), 1);
  r.chests.push({id: enemy.id, zone: enemy.zone, x: enemy.x, y: enemy.y});
}

// The choices are a pure function of recorded ranks and chest identity.
// Cancelling or reloading never spends a draw from the director's RNG.
function choices(h, chestId) {
  const upgrades = PROTOCOL_IDS.filter(id => !evolved(h, id) && eligible(h, id));
  if (upgrades.length) return upgrades;
  const start = chestId % RANK_IDS.length;
  const ranks = RANK_IDS.slice(start).concat(RANK_IDS.slice(0, start))
    .filter(id => h.ranks[id] < HORDE_UPGRADES[id].max);
  return ranks.length ? ranks.slice(0, 3) : ["heal"];
}

function inReach(s, c, visible) {
  return c.zone === s.zone && Math.hypot(s.player.x - c.x, s.player.y - c.y) <= REACH && (!visible || visible(c));
}
const canCollect = s => s.horde && s.result === "playing" && s.hp > 0 && s.seat === -1 && !s.horde.offers.length;
export function nearbyChest(s, visible) {
  if (!canCollect(s) || s.horde.rewards.pending) return null;
  // A full-health Marine with every upgrade must still be able to use a
  // doorway under an unclaimed healing chest.
  if (s.hp >= 100 && s.horde.rewards.evolutions.length === PROTOCOL_IDS.length &&
      RANK_IDS.every(id => s.horde.ranks[id] === HORDE_UPGRADES[id].max)) return null;
  let best = null, distance = Infinity;
  for (const c of s.horde.rewards.chests) {
    if (!inReach(s, c, visible)) continue;
    const d = Math.hypot(s.player.x - c.x, s.player.y - c.y);
    if (d < distance) { best = c; distance = d; }
  }
  return best;
}
export function openChest(s, visible) {
  const chest = nearbyChest(s, visible);
  if (!chest) return false;
  const offers = choices(s.horde, chest.id);
  s.horde.rewards.pending = {id: chest.id, offers};
  return true;
}
export function cancelChest(s) {
  if (!s.horde?.rewards.pending) return false;
  s.horde.rewards.pending = null;
  return true;
}
export function rewardCards(s) {
  const ids = s.horde?.rewards.pending?.offers ?? [];
  return ids.map(id => {
    const {label, effect} = HORDE_PROTOCOLS[id] ?? HORDE_UPGRADES[id];
    return {id, label: RANK_IDS.includes(id) ? label + " · rang " + (s.horde.ranks[id] + 1) : label, effect};
  });
}
export function chooseChest(s, index) {
  const h = s.horde, r = h?.rewards;
  if (!r?.pending || !Number.isInteger(index) || !validChestContext(s)) return false;
  const id = r.pending.offers[index];
  if (!id || id !== choices(h, r.pending.id)[index]) return false;
  if (PROTOCOL_IDS.includes(id)) r.evolutions.push(id);
  else if (id === "heal") s.hp = Math.min(100, s.hp + 35);
  else h.ranks[id]++;
  r.chests.splice(r.chests.findIndex(c => c.id === r.pending.id), 1);
  r.pending = null;
  return true;
}

// Called after the engine has validated the player, ranks, enemies and sector.
export function validChestContext(s, visible) {
  const r = s.horde.rewards;
  if (!r.pending) return true;
  const chest = r.chests.find(c => c.id === r.pending.id);
  return !!chest && canCollect(s) && inReach(s, chest, visible) && (r.pending.offers[0] !== "heal" || s.hp < 100);
}
const shape = (obj, keys) => !!obj && typeof obj === "object" && !Array.isArray(obj) && Object.keys(obj).sort().join() === keys;
export function validHordeRewards(h, zoneIds) {
  const r = h.rewards;
  if (!shape(r, "chests,evolutions,pending") || !Array.isArray(r.chests) || r.chests.length > CHEST_CAP ||
      !Array.isArray(r.evolutions) || r.evolutions.length > PROTOCOL_IDS.length ||
      r.chests.length + r.evolutions.length > h.kills ||
      new Set(r.evolutions).size !== r.evolutions.length ||
      !r.evolutions.every(id => PROTOCOL_IDS.includes(id) && eligible(h, id))) return false;
  const ids = new Set(h.enemies.map(e => e.id));
  for (const c of r.chests) {
    if (!shape(c, "id,x,y,zone") || !Number.isSafeInteger(c.id) || c.id < 1 || c.id >= h.nextId || ids.has(c.id) ||
        !zoneIds.includes(c.zone) || !Number.isFinite(c.x) || !Number.isFinite(c.y) || c.x < 0 || c.y < 0) return false;
    ids.add(c.id);
  }
  if (r.pending === null) return true;
  const p = r.pending;
  if (h.offers.length || !shape(p, "id,offers") || !r.chests.some(c => c.id === p.id) || !Array.isArray(p.offers)) return false;
  const expected = choices(h, p.id);
  return p.offers.length === expected.length && expected.every((id, i) => p.offers[i] === id);
}
