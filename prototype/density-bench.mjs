// Density benchmark helper (BL-COH-04, BL-COH-22). Shared by scripts/bench_density.mjs (simulation)
// and the ?densite=N page mode (simulation + Canvas rendering). Never used by a normal run.
import {create, addEnemy, enemyCap} from "./core.mjs";
import {ROSTER} from "./franchise-roster.mjs";

// v1.26 (BL-COH-37) : mélange « franchise » = tous les ennemis fr_ mobiles (hors nacelles fixes),
// tirés à tour de rôle, pour mesurer les comportements d'archétype (bonds, tirs, escouades, invocations).
export const FRANCHISE_MIX = Object.freeze(ROSTER.filter(r => r.archetype !== "pod").map(r => r.id));

// Fills a run with `count` Warriors on valid floor within `radius` px of the Marine. Above the cap,
// a fresh run validates the position and the contact is moved over with a new id.
export function populate(s, count, {seed = 99, radius = 900, minDistance = 120, types = ["warrior"]} = {}) {
  let tries = 0, roll = seed;
  const rand = () => (roll = (roll * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  while (s.enemies.length < count && tries++ < count * 400) {
    const a = rand() * Math.PI * 2, d = minDistance + rand() * (radius - minDistance);
    const x = s.p.x + Math.cos(a) * d, y = s.p.y + Math.sin(a) * d;
    const host = s.enemies.length < enemyCap(s.missionId) ? s : create(1, "weapon_m41a", "mission_extract");
    host.grid = s.grid;
    const e = addEnemy(host, types[s.enemies.length % types.length], x, y);
    if (!e) continue;
    if (host !== s) { e.id = s.nextId++; s.enemies.push(e); }
  }
  immortal(s);
  return s.enemies.length;
}
export function immortal(s) {
  s.p.hp = s.p.maxHp;
  for (const e of s.enemies) e.hp = 10 ** 9;
}
export function benchRun(count, {franchise = false} = {}) {
  const s = create(4242, "weapon_m41a", "mission_extract", "dwayne_hicks");
  s.nextSpawn = 10 ** 9;
  populate(s, count, franchise ? {types: FRANCHISE_MIX} : {});
  return s;
}
