// « Expédition de survie » (v1.24, BL-COH-06a / BL-COH-03) : la boucle survivor-like dans le moteur
// d'expédition, sur la carte ouverte de Hadley's Hope. Vagues Aliens (1986), tir automatique, XP,
// montées de niveau à trois cartes, puis extraction à la plateforme coloniale à 15:00.
// Se termine sans touche de tir : le tir automatique vise le contact visible le plus proche.
// Unités : mètres et secondes (moteur d'expédition). Classement : mécanique ORIGINALE sur un lieu du film.
import {hadley} from "./world-hadley.mjs";
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";

export const HORDE = Object.freeze({
  duration: 900,          // 15:00, puis le dropship attend à la plateforme
  cap: 110,
  spawnMin: 16, spawnMax: 26,
  extractRadius: 5,
  eliteEvery: 180,
  baseDamage: 12, baseCooldown: .42, baseRange: 15
});
const KINDS = Object.freeze({
  warrior: {hp: 30, speed: 3.3, damage: 5, r: .45},
  hugger: {hp: 10, speed: 4.1, damage: 2, r: .3},
  elite: {hp: 320, speed: 2.7, damage: 10, r: .8}
});
export const HORDE_UPGRADES = Object.freeze({
  damage: {label: "Munitions perforantes", effect: "+25 % dégâts", max: 6},
  cadence: {label: "Culasse allégée", effect: "−12 % intervalle de tir", max: 5},
  range: {label: "Optique", effect: "+2 m de portée", max: 4},
  multishot: {label: "Second canon", effect: "+1 cible par rafale", max: 2},
  armor: {label: "Plastron M3", effect: "−1 dégât par coup", max: 4},
  regen: {label: "Stimulants", effect: "+0,5 PV/s", max: 4},
  heal: {label: "Trousse de soins", effect: "+35 PV", max: Infinity}
});
const UPGRADE_IDS = Object.keys(HORDE_UPGRADES);

// Monde dérivé : même carte, autre sauvegarde, règles de horde.
export const hadleyHorde = Object.freeze({...hadley, id: "hadley-horde", site: "hadley", horde: true,
  name: "Hadley’s Hope · Expédition de survie",
  description: "Mode horde dans le monde ouvert : tenez 15 minutes autour de la colonie, montez en niveau, puis rejoignez la plateforme coloniale. Tir automatique."});

export const hordeNeeded = level => 10 + 7 * level + Math.floor(level * level * .9);
export function hordeState() {
  return {elapsed: 0, level: 1, xp: 0, kills: 0, nextSpawn: 2, nextElite: HORDE.eliteEvery, cooldown: 0, nextId: 1, rng: 0x5eed,
    ranks: Object.fromEntries(UPGRADE_IDS.map(id => [id, 0])), offers: [], enemies: [], levelUps: 0};
}
function random(h) { let x = h.rng >>> 0 || 1; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; h.rng = x >>> 0; return h.rng / 4294967296; }

export const hordeReady = s => s.horde.elapsed >= HORDE.duration;
export const hordeCooldown = h => HORDE.baseCooldown * Math.pow(.88, h.ranks.cadence);
export const hordeRange = h => HORDE.baseRange + 2 * h.ranks.range;
export const hordeDamage = h => HORDE.baseDamage * (1 + .25 * h.ranks.damage);

function offer(h) {
  const pool = UPGRADE_IDS.filter(id => h.ranks[id] < HORDE_UPGRADES[id].max && id !== "heal");
  const out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(random(h) * pool.length), 1)[0]);
  if (out.length < 3) out.push("heal");
  return out;
}
export function chooseHorde(s, index) {
  const h = s.horde, id = h.offers[index];
  if (!id) return false;
  if (id === "heal") s.hp = Math.min(100, s.hp + 35);
  else h.ranks[id]++;
  h.offers = [];
  // Plusieurs niveaux d'un coup : on enchaîne les cartes.
  if (h.xp >= hordeNeeded(h.level)) levelUp(h);
  return true;
}
function levelUp(h) { h.xp -= hordeNeeded(h.level); h.level++; h.levelUps++; h.offers = offer(h); }

function spawn(h, zone, p, kind, blocked) {
  for (let i = 0; i < 10; i++) {
    const a = random(h) * Math.PI * 2, d = HORDE.spawnMin + random(h) * (HORDE.spawnMax - HORDE.spawnMin);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, k = KINDS[kind];
    if (blocked(zone, x, y, k.r)) continue;
    const scale = 1 + h.elapsed / 600;
    h.enemies.push({id: h.nextId++, kind, zone: zone.id, x, y, hp: Math.round(k.hp * (kind === "elite" ? 1 : scale)), heading: 0, moving: false, elite: kind === "elite"});
    return true;
  }
  return false;
}
const packSize = t => Math.min(6, 1 + Math.floor(t / 150));
const interval = t => Math.max(.55, 2.2 - t / 420);

// Un pas de horde. Retourne les tirs automatiques (traceurs) pour l'affichage.
export function stepHorde(world, s, dt, {blocked, clearSight}) {
  const h = s.horde;
  if (h.offers.length || s.result !== "playing") return [];
  const zone = world.zones.find(z => z.id === s.zone), p = s.vehicles[s.seat] ?? s.player;
  h.elapsed += dt;
  // Les contacts perdent la piste quand le Marine change de secteur.
  if (h.enemies.some(e => e.zone !== zone.id)) h.enemies = h.enemies.filter(e => e.zone === zone.id);
  if (h.ranks.regen) s.hp = Math.min(100, s.hp + .5 * h.ranks.regen * dt);
  // Apparitions : paquets Aliens (1986) autour du Marine, élite toutes les 3 minutes.
  h.nextSpawn -= dt;
  if (h.nextSpawn <= 0) {
    h.nextSpawn = interval(h.elapsed);
    const n = packSize(h.elapsed);
    for (let k = 0; k < n && h.enemies.length < HORDE.cap; k++) spawn(h, zone, p, random(h) < (h.elapsed > 120 ? .3 : .15) ? "hugger" : "warrior", blocked);
  }
  if (h.elapsed >= h.nextElite) {
    h.nextElite += HORDE.eliteEvery;
    // v1.26 : l'élite garde son heure sans dépasser le plafond sauvegardé : au plafond, le contact
    // ordinaire le plus éloigné du Marine est retiré (sans élimination comptée).
    if (h.enemies.length >= HORDE.cap) {
      let far = -1, best = -1;
      h.enemies.forEach((e, i) => { const d = Math.hypot(e.x - p.x, e.y - p.y); if (e.kind !== "elite" && d > best) { best = d; far = i; } });
      if (far >= 0) h.enemies.splice(far, 1);
    }
    if (h.enemies.length < HORDE.cap) spawn(h, zone, p, "elite", blocked);
  }
  // Poursuite et contact.
  for (const e of h.enemies) {
    const k = KINDS[e.kind], dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
    e.heading = Math.atan2(dy, dx);
    const step = k.speed * dt, nx = e.x + dx / d * step, ny = e.y + dy / d * step;
    const ox = e.x, oy = e.y;
    if (!blocked(zone, nx, e.y, k.r)) e.x = nx;
    if (!blocked(zone, e.x, ny, k.r)) e.y = ny;
    if (e.x === ox && e.y === oy) { // contourner un obstacle
      const side = (e.id & 1 ? 1 : -1), sx = e.x - dy / d * step * side, sy = e.y + dx / d * step * side;
      if (!blocked(zone, sx, sy, k.r)) { e.x = sx; e.y = sy; }
    }
    e.moving = e.x !== ox || e.y !== oy;
    if (d < k.r + .6 && !s.hurt && s.seat < 0) {
      s.hp = Math.max(0, s.hp - Math.max(1, k.damage - h.ranks.armor));
      s.hurt = .5;
      if (!s.hp) s.result = "lost";
    }
  }
  // Tir automatique : les contacts visibles les plus proches, à portée.
  const tracers = [];
  h.cooldown -= dt;
  if (h.cooldown <= 0 && s.seat < 0) {
    const range = hordeRange(h);
    const targets = [...worldContacts(s)].filter(({enemy:e})=>e.hp>0&&e.zone===zone.id)
      .map(contact => [contact, Math.hypot(contact.enemy.x - p.x, contact.enemy.y - p.y)])
      .filter(([{enemy:e}, d]) => d <= range && clearSight(zone, p, e))
      .sort((a, b) => a[1] - b[1]).slice(0, 1 + h.ranks.multishot);
    if (targets.length) {
      h.cooldown = hordeCooldown(h);
      s.shotAt = s.time; s.player.heading = Math.atan2(targets[0][0].enemy.y - p.y, targets[0][0].enemy.x - p.x);
      for (const [contact] of targets) {
        const e=contact.enemy;
        damageWorldContact(s,contact,hordeDamage(h));
        tracers.push({x1: p.x, y1: p.y, x2: e.x, y2: e.y});
      }
      h.enemies = h.enemies.filter(e => e.hp > 0);
    }
  }
  if (!h.offers.length && h.xp >= hordeNeeded(h.level)) levelUp(h);
  // Extraction : après 15:00, rejoindre la plateforme coloniale suffit (aucune touche requise).
  const ex = world.extraction;
  if (hordeReady(s) && s.zone === ex.zone && Math.hypot(p.x - ex.x, p.y - ex.y) < HORDE.extractRadius) s.result = "complete";
  return tracers;
}

export function validHorde(h, worldZones) {
  const num = Number.isFinite, int = Number.isSafeInteger;
  if (!h || typeof h !== "object") return false;
  if (Object.keys(h).sort().join() !== "cooldown,elapsed,enemies,kills,level,levelUps,nextElite,nextId,nextSpawn,offers,ranks,rng,xp") return false;
  // The expedition remains playable after its 15-minute extraction opens. Its
  // valid finite clock must remain reloadable beyond the old two-hour ceiling.
  if (![h.elapsed, h.cooldown, h.nextSpawn, h.nextElite].every(num) || h.elapsed < 0) return false;
  if (![h.level, h.xp, h.kills, h.nextId, h.rng, h.levelUps].every(v => int(v) && v >= 0) || h.level < 1 || h.levelUps !== h.level - 1) return false;
  if (h.xp >= hordeNeeded(h.level) && !h.offers.length) return false;
  if (!h.ranks || Object.keys(h.ranks).sort().join() !== [...UPGRADE_IDS].sort().join()) return false;
  if (!UPGRADE_IDS.every(id => int(h.ranks[id]) && h.ranks[id] >= 0 && h.ranks[id] <= HORDE_UPGRADES[id].max)) return false;
  if (!Array.isArray(h.offers) || h.offers.length > 3 || !h.offers.every(id => UPGRADE_IDS.includes(id))) return false;
  if (!Array.isArray(h.enemies) || h.enemies.length > HORDE.cap) return false;
  return h.enemies.every(e => e && Object.hasOwn(KINDS, e.kind) && worldZones.includes(e.zone) && num(e.x) && num(e.y) && num(e.hp) && e.hp > 0 &&
    int(e.id) && e.id < h.nextId && e.elite === (e.kind === "elite"));
}
