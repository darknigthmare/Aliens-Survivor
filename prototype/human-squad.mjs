// Escouades humaines (prototype v1.26, BL-COH-40) : commandos, mercenaires, soldats de l'UPP et
// marshals de Sévastopol (famille « human », archétype « ranged »).
// CLASSEMENT : comportement ORIGINAL (ORI) de jeu, pas une reconstitution de tactique d'un film.
// Aucun champ neuf n'est sauvegardé : le rôle se déduit à chaque pas (ordre des identifiants dans
// le groupe), le déplacement réutilise rTicks (≤ 24) et rAngle, l'ordre de salve réutilise rReady.
//   · couverture : pendant le rechargement, rejoindre un point proche hors de la ligne de tir ;
//   · contournement : les flanqueurs tournent autour du Marine avant d'ouvrir le feu ;
//   · ordre : quand le chef tire, il commande une salve (rechargement des autres ramené à 20 ticks).

export const SQUAD = Object.freeze({radius: 260, flankAngle: Math.PI / 3.2, coverStep: 56, coverTicks: 24, volley: 20, flankRing: 190, flankPatience: 90});
export const SQUAD_ROLES = Object.freeze(["leader", "flank_left", "flank_right", "suppress"]);

const cache = new WeakMap();
const squadMembers = s => {
  let c = cache.get(s);
  if (!c || c.tick !== s.tick || c.count !== s.enemies.length) {
    // IDs stay fixed during a tick. Sort the common list once; positions and deaths are
    // deliberately read by each query after earlier squadmates have moved or fired.
    c = {tick: s.tick, count: s.enemies.length, list: s.enemies.filter(x => !x.dead && x.family === "human" && x.archetype === "ranged").sort((a,b) => a.id-b.id)};
    cache.set(s, c);
  }
  return c.list;
};
const nearby = (x,e) => !x.dead && Math.abs(x.x-e.x) < SQUAD.radius && Math.abs(x.y-e.y) < SQUAD.radius
  && Math.hypot(x.x-e.x,x.y-e.y) < SQUAD.radius;
export function squadOf(s, e) { return squadMembers(s).filter(x => nearby(x,e)); }
export function squadRole(s, e) {
  let count=0,i=-1;
  for (const member of squadMembers(s)) if (nearby(member,e)) {
    if (member===e) i=count;
    count++;
  }
  if (count < 2) return "solo";
  return i === 0 ? "leader" : SQUAD_ROLES[1 + (i - 1) % 3];
}
const bearing = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function moveTo(e, angle, distance, ctx) {
  e.rAngle = angle;
  e.rTicks = Math.max(4, Math.min(SQUAD.coverTicks, Math.round(distance / Math.max(.5, e.speed / 60))));
  return true;
}

// Point de couverture : premier des 8 relevés à `coverStep` px, atteignable en ligne droite et hors
// de la ligne de tir du Marine. Ordre des relevés fixé par l'identifiant (déterministe).
export function coverPoint(e, p, ctx) {
  for (let k = 0; k < 8; k++) {
    const a = bearing(p, e) + ((k + e.id) % 8) * Math.PI / 4;
    const pt = {x: e.x + Math.cos(a) * SQUAD.coverStep, y: e.y + Math.sin(a) * SQUAD.coverStep};
    if (ctx.clearLine(e, pt) && !ctx.clearLine(pt, p)) return pt;
  }
  return null;
}

export function stepSquad(s, e, d, ctx, t, fire) {
  const p = s.p;
  if (e.rWindup > 0) {
    if (--e.rWindup === 0 && ctx.clearLine(e, p)) {
      fire();
      e.rReady = s.tick + t.cooldown;
      // Ordre du chef : salve coordonnée de l'escouade.
      if (squadRole(s, e) === "leader")
        for (const m of squadOf(s, e)) if (m !== e && m.rWindup === 0 && m.rReady > s.tick + SQUAD.volley) m.rReady = s.tick + SQUAD.volley;
    }
    return true;
  }
  if (e.rTicks > 0) {
    e.rTicks--;
    const ox = e.x, oy = e.y, step = e.speed / 60;
    ctx.move(e, Math.cos(e.rAngle) * step, Math.sin(e.rAngle) * step);
    if (Math.hypot(e.x - ox, e.y - oy) < step * .3) e.rTicks = 0;
    return true;
  }
  const visible = d < t.max && ctx.clearLine(e, p), role = squadRole(s, e);
  if (!visible) {
    // À couvert pendant le rechargement : tient la position au lieu de foncer.
    return d < t.max && s.tick < e.rReady && role !== "solo";
  }
  if (s.tick >= e.rReady && d > 70) {
    if (role === "flank_left" || role === "flank_right") {
      const leader = squadMembers(s).find(member => nearby(member,e)), side = role === "flank_left" ? -1 : 1;
      const spread = Math.abs(wrap(bearing(p, e) - bearing(p, leader)));
      // Contournement borné : passé 90 ticks d'attente, le flanqueur tire d'où il est.
      if (spread < SQUAD.flankAngle && s.tick - e.rReady < SQUAD.flankPatience) {
        const target = bearing(p, leader) + side * SQUAD.flankAngle * 1.2;
        const pt = {x: p.x + Math.cos(target) * SQUAD.flankRing, y: p.y + Math.sin(target) * SQUAD.flankRing};
        if (ctx.clearLine(e, pt)) return moveTo(e, bearing(e, pt), Math.hypot(pt.x - e.x, pt.y - e.y), ctx);
      }
    }
    e.rWindup = t.windup; e.rAngle = bearing(e, p);
    return true;
  }
  if (role !== "solo" && e.rReady - s.tick > 40) {
    const pt = coverPoint(e, p, ctx);
    if (pt) return moveTo(e, bearing(e, pt), SQUAD.coverStep, ctx);
  }
  return d > 70; // tient sa position à portée
}
