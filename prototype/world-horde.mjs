// « Expédition de survie » (v1.24, BL-COH-06a / BL-COH-03) : la boucle survivor-like dans le moteur
// d'expédition, sur la carte ouverte de Hadley's Hope. Vagues Aliens (1986), tir automatique, XP,
// montées de niveau à trois cartes, puis appel à 15:00 et défense de la plateforme pendant 30 s.
// Se termine sans touche de tir : le tir automatique vise le contact visible le plus proche.
// Unités : mètres et secondes (moteur d'expédition). Classement : mécanique ORIGINALE sur un lieu du film.
import {hadley} from "./world-hadley.mjs";
import {damageVehicle} from "./world-maintenance.mjs";
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";
import {HORDE_UPGRADES,hordeBurst,newHordeRewards,validHordeRewards} from "./world-rewards.mjs";
import {hordePhase} from "./world-director.mjs";
import {fieldObserved,signalField} from "./field-cues.mjs";
import {packTarget,deferHunter,hordeArrival} from "./world-pack.mjs";
import {defenseBlocked,defenseShields} from "./world-defense.mjs";
import {campaignTuning} from "./world-progression.mjs";
import {stepLoaderStrike} from "./world-loader-combat.mjs";
import {generatorBlocked,generatorLure} from "./world-generator.mjs";
export {HORDE_UPGRADES};

export const HORDE = Object.freeze({
  duration: 900,          // 15:00, puis le dropship attend à la plateforme
  cap: 110,
  spawnMin: 16, spawnMax: 26,
  extractRadius: 5, holdDuration: 30,
  eliteEvery: 180,
  baseDamage: 12, baseCooldown: .42, baseRange: 15
});
const KINDS = Object.freeze({
  warrior: {hp: 30, speed: 3.3, damage: 5, r: .45},
  hugger: {hp: 10, speed: 4.1, damage: 2, r: .3},
  elite: {hp: 320, speed: 2.7, damage: 10, r: .8}
});
const UPGRADE_IDS = Object.keys(HORDE_UPGRADES);

// Monde dérivé : même carte, autre sauvegarde, règles de horde.
export const hadleyHorde = Object.freeze({...hadley, id: "hadley-horde", site: "hadley", horde: true,
  name: "Hadley’s Hope · Expédition de survie",
  description: "Survivez 15 minutes. Récupérez les coffres des élites pour faire évoluer votre équipement. À pied sur la plateforme, appelez le dropship et défendez la zone pendant 30 secondes."});

export const hordeNeeded = level => 10 + 7 * level + Math.floor(level * level * .9);
// BL-LORE-18 : la campagne de Hadley fournit son propre profil (plafond, cadence, conduits, courbe
// d'XP) ; l'Expédition de survie garde celui-ci, inchangé.
const PROFILE = Object.freeze({cap: HORDE.cap, rate: 1, vents: true, loaderStrike: false, needed: hordeNeeded});
const tune = s => campaignTuning(s) ?? PROFILE;
export const hordeNeed = s => tune(s).needed(s.horde.level);
export function hordeState() {
  return {elapsed: 0, level: 1, xp: 0, kills: 0, nextSpawn: 2, nextElite: HORDE.eliteEvery, cooldown: 0, nextId: 1, rng: 0x5eed,
    ranks: Object.fromEntries(UPGRADE_IDS.map(id => [id, 0])), offers: [], enemies: [], levelUps: 0,
    rewards:newHordeRewards(), hold:0, receipt:null};
}
function random(h) { let x = h.rng >>> 0 || 1; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; h.rng = x >>> 0; return h.rng / 4294967296; }

export const hordeReady = s => s.horde.elapsed >= HORDE.duration;
export const hordeChoosing = s => !!(s.horde?.offers.length || s.horde?.rewards.pending);
export function onHordePad(world,s) {
  const ex=world.extraction;
  return s.seat===-1 && s.zone===ex.zone && s.hp>0 && hordeReady(s) &&
    Math.hypot(s.player.x-ex.x,s.player.y-ex.y)<HORDE.extractRadius;
}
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
  if (!id || !Number.isInteger(index) || s.result!=="playing" || h.rewards.pending) return false;
  if (id === "heal") s.hp = Math.min(100, s.hp + 35);
  else h.ranks[id]++;
  h.offers = [];
  // Plusieurs niveaux d'un coup : on enchaîne les cartes.
  if (h.xp >= hordeNeed(s)) levelUp(s);
  return true;
}
function levelUp(s) { const h = s.horde; h.xp -= hordeNeed(s); h.level++; h.levelUps++; h.offers = offer(h); }

// BL-LORE-29 : `tough` (1 hors sortie libre au-delà du plafond) durcit tous les gabarits.
function arrive(h,zone,x,y,kind,tough=1){
  const scale=(1+Math.min(h.elapsed,HORDE.duration)/600)*tough;
  h.enemies.push({id:h.nextId++,kind,zone:zone.id,x,y,
    hp:Math.round(KINDS[kind].hp*(kind==="elite"?tough:scale)),heading:0,moving:false,elite:kind==="elite"});
}
function spawn(s, zone, p, kind, blocked, allowVent=false, tough=1) {
  const h=s.horde;
  // Le bar de Billy mesure 19 × 18 m. À son centre, aucun point ne se
  // trouve à 16 m. Après les dix essais classiques, balayer un anneau
  // intérieur de 8 m. Le tirage en extérieur reste inchangé.
  let start;
  for (let i = 0; i < (zone.exterior ? 10 : 26); i++) {
    if (i===10) start=random(h)*Math.PI*2;
    const a = i<10 ? random(h)*Math.PI*2 : start+(i-10)*Math.PI/8;
    const d = i<10 ? HORDE.spawnMin+random(h)*(HORDE.spawnMax-HORDE.spawnMin) : HORDE.spawnMin/2;
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, k = KINDS[kind];
    if (blocked(zone, x, y, k.r)) continue;
    if(allowVent&&kind==="warrior"&&deferHunter(s,zone,x,y))return true;
    arrive(h,zone,x,y,kind,tough);
    return true;
  }
  return false;
}

// Un pas de horde. Retourne les tirs automatiques (traceurs) pour l'affichage.
export function stepHorde(world, s, dt, {blocked:terrain, clearSight, fire=false}) {
  const h = s.horde, profile = tune(s);
  if (hordeChoosing(s) || s.result !== "playing") return [];
  const zone = world.zones.find(z => z.id === s.zone), p = s.vehicles[s.seat] ?? s.player;
  const walls=s.defense?.items.length?(z,x,y,r)=>terrain(z,x,y,r)||defenseBlocked(s,z,x,y,r):terrain;
  // BL-LORE-28 : le générateur principal de la campagne est un obstacle pour la horde.
  const blocked=s.career?(z,x,y,r)=>walls(z,x,y,r)||generatorBlocked(s,z,x,y,r):walls;
  const tough=profile.tough??1, eliteEvery=profile.eliteEvery??HORDE.eliteEvery;
  const previous = h.elapsed;
  const priorPhase = fieldObserved(s) ? hordePhase(h) : null;
  h.elapsed += dt;
  if (previous < HORDE.duration && h.elapsed >= HORDE.duration-1e-8) {
    h.elapsed=Math.max(h.elapsed,HORDE.duration);
    signalField(s,"radio",p.x,p.y);
  }
  if (h.hold && !onHordePad(world,s)) h.hold=0;
  // Les contacts perdent la piste quand le Marine change de secteur.
  if (h.enemies.some(e => e.zone !== zone.id)) h.enemies = h.enemies.filter(e => e.zone === zone.id);
  if (h.ranks.regen) s.hp = Math.min(100, s.hp + .5 * h.ranks.regen * dt);
  const vent=hordeArrival(s,zone,dt);
  if(vent&&h.enemies.length<profile.cap&&!blocked(zone,vent.x,vent.y,KINDS.warrior.r)){
    arrive(h,zone,vent.x,vent.y,"warrior",tough);
    signalField(s,"vent",vent.x,vent.y);
  }
  // Apparitions : paquets Aliens (1986) autour du Marine, élite toutes les 3 minutes.
  h.nextSpawn -= dt;
  if (h.nextSpawn <= 0) {
    const wave=hordePhase(h);
    h.nextSpawn += wave.interval / profile.rate;
    for (let k = 0; k < wave.packSize && h.enemies.length < profile.cap; k++)
      spawn(s, zone, p, random(h) < wave.huggerChance ? "hugger" : "warrior", blocked,profile.vents&&wave.id!=="lull",tough);
  }
  if (h.elapsed >= h.nextElite) {
    h.nextElite += eliteEvery;
    // v1.26 : l'élite garde son heure sans dépasser le plafond sauvegardé : au plafond, le contact
    // ordinaire le plus éloigné du Marine est retiré (sans élimination comptée).
    if (h.enemies.length >= profile.cap) {
      let far = -1, best = -1;
      h.enemies.forEach((e, i) => { const d = Math.hypot(e.x - p.x, e.y - p.y); if (e.kind !== "elite" && d > best) { best = d; far = i; } });
      if (far >= 0) h.enemies.splice(far, 1);
    }
    if (h.enemies.length < profile.cap && spawn(s, zone, p, "elite", blocked, false, tough)) signalField(s,"alarm",p.x,p.y);
  }
  // The open-frame industrial loader slows the horde's damage. It does not
  // provide the enclosed crew compartment of the expedition vehicles.
  const loader=p.kind==="loader";
  // Give a lone survivor a gentler opening. Fade the difference out by the
  // first elite. Recruiting anyone ends the grace period, even if they fall.
  const pace=h.elapsed<HORDE.eliteEvery&&!s.squad?.members.some(m=>m.recruited)?
    .88+.12*h.elapsed/HORDE.eliteEvery:1;
  for (let i=0;i<h.enemies.length;i++) {
    const e=h.enemies[i],k=KINDS[e.kind],range=Math.hypot(p.x-e.x,p.y-e.y);
    const goal=generatorLure(s,zone,e)??packTarget(zone,s,e,range,i,k.r);
    if(!goal){e.moving=false;continue;}
    const dx=goal.x-e.x,dy=goal.y-e.y,d=Math.hypot(dx,dy)||1;
    e.heading = Math.atan2(dy, dx);
    const step = k.speed * dt * (e.kind==="elite"?1:pace), nx = e.x + dx / d * step, ny = e.y + dy / d * step;
    const ox = e.x, oy = e.y;
    if (!blocked(zone, nx, e.y, k.r)) e.x = nx;
    if (!blocked(zone, e.x, ny, k.r)) e.y = ny;
    if (e.x === ox && e.y === oy&&!goal.radius) { // contourner un obstacle
      const side = (e.id & 1 ? 1 : -1), sx = e.x - dy / d * step * side, sy = e.y + dx / d * step * side;
      if (!blocked(zone, sx, sy, k.r)) { e.x = sx; e.y = sy; }
    }
    e.moving = e.x !== ox || e.y !== oy;
    if (range < k.r + (loader?1:.6) && !s.hurt && (s.seat<0 || loader) && clearSight(zone,p,e)&&
        !defenseShields(s,zone,p,e)) {
      const damage=Math.ceil(k.damage*tough*(loader?.6:1));
      if(loader)damageVehicle(p,e,3,s);
      s.hp = Math.max(0, s.hp - Math.max(1, damage - h.ranks.armor));
      s.hurt = .5;
      if (!s.hp) {s.result = "lost"; h.hold=0; return [];}
    }
  }
  // Tir automatique : les contacts visibles les plus proches, à portée.
  const tracers = [];
  h.cooldown -= dt;
  // BL-LORE-24 : aux commandes du Power Loader en campagne, l'engin frappe ; le pilote ne tire pas.
  if (profile.loaderStrike && loader) stepLoaderStrike(s, p, zone, clearSight, fire);
  else if (h.cooldown <= 0 && s.seat < 0) {
    const range = hordeRange(h);
    const targets = [...worldContacts(s)].filter(({enemy:e})=>e.hp>0&&e.zone===zone.id)
      .map(contact => [contact, Math.hypot(contact.enemy.x - p.x, contact.enemy.y - p.y)])
      .filter(([{enemy:e}, d]) => d <= range && clearSight(zone, p, e))
      .sort((a, b) => a[1] - b[1]);
    if (targets.length) {
      h.cooldown = hordeCooldown(h);
      s.shotAt = s.time; s.player.heading = Math.atan2(targets[0][0].enemy.y - p.y, targets[0][0].enemy.x - p.x);
      signalField(s,"pulse",p.x,p.y,s.player.heading);
      for (const {target:[contact],factor} of hordeBurst(h,targets)) {
        const e=contact.enemy;
        damageWorldContact(s,contact,hordeDamage(h)*factor);
        tracers.push({x1: p.x, y1: p.y, x2: e.x, y2: e.y});
      }
    }
  }
  if (h.hold) {
    h.hold+=dt;
    if (h.hold>=HORDE.holdDuration-1e-8) {
      h.hold=HORDE.holdDuration;
      s.result="complete";
      signalField(s,"extract",p.x,p.y);
    }
  }
  // Compare transitions, not the changing countdown text. Restoring a saved
  // warning or returning from a card cannot replay its sound.
  if (priorPhase && s.result==="playing") {
    const phase=hordePhase(h);
    if (phase.id==="finale" && priorPhase.id!=="finale") signalField(s,"hordeFinale",p.x,p.y);
    else if (phase.warningCue && phase.warningCue!==priorPhase.warningCue) signalField(s,phase.warningCue,p.x,p.y);
  }
  if (s.result==="playing" && h.xp >= hordeNeed(s)) {
    levelUp(s);
    signalField(s,"rankUp",p.x,p.y);
  }
  return tracers;
}

const OLD_FIELDS="cooldown,elapsed,enemies,kills,level,levelUps,nextElite,nextId,nextSpawn,offers,ranks,rng,xp";
export function migrateHorde(s) {
  const h=s.horde;
  // Only the complete old shape qualifies. A partially missing modern state is corrupt.
  if (h && Object.keys(h).sort().join()===OLD_FIELDS) {
    h.rewards=newHordeRewards(); h.hold=0;
    h.receipt=s.result==="playing"?null:0;
    if (s.result!=="playing") h.offers=[];
  }
}
export function validHorde(h, worldZones, result="playing", needed=hordeNeeded) {
  const num = Number.isFinite, int = Number.isSafeInteger;
  if (!h || typeof h !== "object") return false;
  if (Object.keys(h).sort().join() !== "cooldown,elapsed,enemies,hold,kills,level,levelUps,nextElite,nextId,nextSpawn,offers,ranks,receipt,rewards,rng,xp") return false;
  if (!num(h.hold) || h.hold<0 || h.hold>HORDE.holdDuration || (h.hold>0 && h.elapsed+1e-6<HORDE.duration+h.hold)) return false;
  if (h.receipt!==null && (result==="playing" || !int(h.receipt) || h.receipt<0)) return false;
  // The expedition remains playable after its 15-minute extraction opens. Its
  // valid finite clock must remain reloadable beyond the old two-hour ceiling.
  if (![h.elapsed, h.cooldown, h.nextSpawn, h.nextElite].every(num) || h.elapsed < 0) return false;
  if (![h.level, h.xp, h.kills, h.nextId, h.rng, h.levelUps].every(v => int(v) && v >= 0) || h.level < 1 || h.levelUps !== h.level - 1) return false;
  if (result==="playing" && h.xp >= needed(h.level) && !h.offers?.length) return false;
  if (!h.ranks || Object.keys(h.ranks).sort().join() !== [...UPGRADE_IDS].sort().join()) return false;
  if (!UPGRADE_IDS.every(id => int(h.ranks[id]) && h.ranks[id] >= 0 && h.ranks[id] <= HORDE_UPGRADES[id].max)) return false;
  if (!Array.isArray(h.offers) || h.offers.length > 3 || new Set(h.offers).size!==h.offers.length ||
    !h.offers.every(id => UPGRADE_IDS.includes(id) && h.ranks[id]<HORDE_UPGRADES[id].max)) return false;
  if (result!=="playing" && h.offers.length) return false;
  if (!Array.isArray(h.enemies) || h.enemies.length > HORDE.cap) return false;
  return h.enemies.every(e => e && Object.hasOwn(KINDS, e.kind) && worldZones.includes(e.zone) && num(e.x) && num(e.y) && num(e.hp) && e.hp > 0 &&
    int(e.id) && e.id>0 && e.id < h.nextId && e.elite === (e.kind === "elite")) &&
    new Set(h.enemies.map(e=>e.id)).size===h.enemies.length && validHordeRewards(h,worldZones);
}
