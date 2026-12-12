// Survie sector generator (bible 18_PROCEDURAL_LEVEL_DESIGN, mode HYBRID, v1.22).
// The debug outpost of core.layout() is the fixed block: rooms, corridors, relay, exit and vents
// never move. Seeded modules are added in the solid rock around it, and barricades are placed in
// the large rooms. Every candidate is checked by BFS; the bounded draw falls back to the authored
// layout. Revision 2 also checks large-body navigation. All modules are ORIGINAL level design.

// Hadley's current revision. Film arenas declare their independent revision in their plan.
export const SECTOR_VERSION = 2;
const COLS = 64, ROWS = 44, TILE = 32;

// carve: floor rectangles [x, y, w, h] in tiles. vent: an ambush socket in the module.
export const SECTOR_MODULES = Object.freeze({
  dortoirs: Object.freeze({label: "DORTOIRS", carve: [[9, 30, 3, 1], [3, 31, 15, 8]], room: [3, 31, 15, 8], vent: [15, 33], nest: true}),
  laboratoire: Object.freeze({label: "LABORATOIRE", carve: [[9, 11, 3, 2], [4, 3, 15, 8]], room: [4, 3, 15, 8], vent: [6, 5], nest: true}),
  station_radio: Object.freeze({label: "STATION RADIO", carve: [[40, 6, 3, 2], [43, 3, 16, 6], [50, 9, 2, 1]], room: [43, 3, 16, 6], vent: [57, 4], loop: true}),
  reservoirs: Object.freeze({label: "RÉSERVOIRS", carve: [[55, 29, 2, 3], [43, 32, 17, 8], [41, 37, 2, 2]], room: [43, 32, 17, 8], vent: [58, 38], loop: true}),
  galerie_service: Object.freeze({label: "GALERIE", carve: [[44, 14, 2, 5]], room: null, vent: null, loop: true}),
  coursive_ouest: Object.freeze({label: "COURSIVE", carve: [[20, 26, 4, 2]], room: null, vent: null, loop: true})
});
export const MODULE_IDS = Object.freeze(Object.keys(SECTOR_MODULES));

// 2×2 crate barricades, only in the large rooms; they shape lanes, never seal a room.
export const BARRICADE_SITES = Object.freeze([
  [10, 25], [15, 27], [4, 27], [27, 7], [35, 7], [36, 11], [56, 14], [57, 24], [45, 25], [27, 37], [36, 38], [16, 21]
]);

// Tiles that must stay reachable for a large (r = 17 px) elite from the Marine's start.
export const SECTOR_ANCHORS = Object.freeze([
  [7, 21], [31, 10], [57, 20], [17, 18], [30, 10], [45, 28], [28, 28], [45, 26], [30, 38]
]);

function rng(seed) {
  let x = (seed >>> 0) || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; };
}

const fitsTile = (grid, tx, ty, clearance) => {
  // A body of radius `clearance` tiles centred on the tile must stay on floor.
  for (let y = ty - clearance; y <= ty + clearance; y++)
    for (let x = tx - clearance; x <= tx + clearance; x++)
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || !grid[y * COLS + x]) return false;
  return true;
};

// Match core.fits at tile centres: centre and four corners, including the rare concave
// corner where a side neighbour is solid but both diagonal samples still lie on floor.
const largeFits = (grid, x, y) => x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1 &&
  grid[y * COLS + x] && grid[(y - 1) * COLS + x - 1] && grid[(y - 1) * COLS + x + 1] &&
  grid[(y + 1) * COLS + x - 1] && grid[(y + 1) * COLS + x + 1];

// Tile-centred navigation needs a 3×3 floor block for a radius of 17 px on 32 px tiles.
// Zero clearance is retained for legacy sectors; revision 2 validates the large-body graph too.
export function reachable(grid, from, clearance = 0) {
  const pass = (x, y) => clearance ? largeFits(grid, x, y) : fitsTile(grid, x, y, 0);
  const seen = new Uint8Array(COLS * ROWS), queue = [from[1] * COLS + from[0]];
  if (!pass(from[0], from[1])) return seen;
  seen[queue[0]] = 1;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head], x = i % COLS, y = (i / COLS) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = ny * COLS + nx;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || seen[j] || !pass(nx, ny)) continue;
      seen[j] = 1; queue.push(j);
    }
  }
  return seen;
}

// Plan de secteur : catalogue de modules, sites de barricades, ancres et piliers (`fill`) posés sur
// le bloc fixe. LEGACY_HADLEY_PLAN garde le secteur v1.22 ; les nouveaux plans élargissent les
// passages. Les plans par film réutilisent le même contrat.
export const makePlan = (id, def) => Object.freeze({id, revision: 1, modules: def.modules, barricades: def.barricades ?? BARRICADE_SITES, anchors: def.anchors ?? SECTOR_ANCHORS, fill: def.fill ?? []});
export const LEGACY_HADLEY_PLAN = makePlan("hadley", {modules: SECTOR_MODULES});

// Keep module IDs, rooms and art anchors stable. Only short/narrow connectors gain floor;
// old saves resolve to their unmodified revision-1 catalogues in planOfSector.
export function widenPlan(plan, connectors = {}) {
  const modules = Object.fromEntries(Object.entries(plan.modules).map(([id, m]) => [id, Object.freeze({
    ...m, carve: (connectors[id] ?? m.carve).map(([x, y, w, h]) => [x, y, Math.max(3, w), Math.max(3, h)])
  })]));
  return Object.freeze({...plan, revision: SECTOR_VERSION, modules: Object.freeze(modules)});
}
export const HADLEY_PLAN = widenPlan(LEGACY_HADLEY_PLAN);

export function buildSector(base, modules, barricades, plan = HADLEY_PLAN) {
  const grid = Uint8Array.from(plan.base ?? base);
  for (const [x, y, w, h] of plan.fill)
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j * COLS + i] = 0;
  for (const id of modules)
    for (const [x, y, w, h] of plan.modules[id].carve)
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j * COLS + i] = 1;
  // An optional branch may overlap a fixed room. Its floor never removes a physical fixture.
  for(const {x,y,w,h} of plan.site?.freight??[])
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j*COLS+i]=0;
  for (const [x, y] of barricades)
    for (let j = y; j < y + 2; j++) for (let i = x; i < x + 2; i++) grid[j * COLS + i] = 0;
  return grid;
}

// Validation contract (18 §8): anchors and module rooms reachable, start and anchors clear,
// every barricade leaves a 2-tile lane, and the sector keeps at least one loop module.
export function validSector(base, modules, barricades, plan = HADLEY_PLAN) {
  const SECTOR_MODULES = plan.modules, SECTOR_ANCHORS = plan.anchors;
  if (!Array.isArray(modules) || !Array.isArray(barricades)) return false;
  if (new Set(modules).size !== modules.length || modules.some(id => !Object.hasOwn(SECTOR_MODULES, id))) return false;
  if (!modules.some(id => SECTOR_MODULES[id].loop)) return false;
  const keys = barricades.map(b => b.join(","));
  if (new Set(keys).size !== keys.length || barricades.some(b => !plan.barricades.some(s => s[0] === b[0] && s[1] === b[1]))) return false;
  const grid = buildSector(base, modules, barricades, plan);
  for (const [x, y] of SECTOR_ANCHORS) if (!fitsTile(grid, x, y, 0)) return false;
  // Barricades never sit within two tiles of an anchor.
  for (const [bx, by] of barricades)
    if (SECTOR_ANCHORS.some(([x, y]) => x >= bx - 2 && x <= bx + 3 && y >= by - 2 && y <= by + 3)) return false;
  const seen = reachable(grid, SECTOR_ANCHORS[0]);
  for (const [x, y] of SECTOR_ANCHORS) if (!seen[y * COLS + x]) return false;
  for (const id of modules) {
    const m = SECTOR_MODULES[id];
    if (m.room) { const [x, y, w, h] = m.room; if (!seen[(y + (h >> 1)) * COLS + x + (w >> 1)]) return false; }
    if (m.vent && !seen[m.vent[1] * COLS + m.vent[0]]) return false;
  }
  // Every floor tile must stay connected: barricades may not cut off a pocket.
  for (let i = 0; i < grid.length; i++) if (grid[i] && !seen[i]) return false;
  if (plan.revision >= 2) {
    const large = reachable(grid, SECTOR_ANCHORS[0], 1);
    for (const [x, y] of SECTOR_ANCHORS) if (!large[y * COLS + x]) return false;
    for (const id of modules) {
      const m = SECTOR_MODULES[id];
      if (m.room) { const [x, y, w, h] = m.room; if (!large[(y + (h >> 1)) * COLS + x + (w >> 1)]) return false; }
      if (m.vent && !large[m.vent[1] * COLS + m.vent[0]]) return false;
    }
    // A playable pocket with enough room for an elite must not form a separate component.
    for (let y = 1; y < ROWS - 1; y++) for (let x = 1; x < COLS - 1; x++)
      if (largeFits(grid, x, y) && !large[y * COLS + x]) return false;
  }
  // Each barricade keeps a lane: a 3×3 floor block exists on at least two sides.
  for (const [bx, by] of barricades) {
    const sides = [[bx - 2, by], [bx + 3, by], [bx, by - 2], [bx, by + 3]]
      .filter(([x, y]) => fitsTile(grid, x, y, 1)).length;
    if (sides < 2) return false;
  }
  return true;
}

// Deterministic draw: revision 1 keeps its exact 64-draw stream. The radius-aware validator of
// revision 2 rejects more crate combinations, so new sectors get a bounded 256-draw budget.
export function generateSector(base, seed, plan = HADLEY_PLAN) {
  const next = rng((seed ^ 0x5ec70e) >>> 0), ids = Object.keys(plan.modules);
  const limit = plan.revision >= 2 ? 256 : 64;
  for (let attempt = 0; attempt < limit; attempt++) {
    const pool = [...ids], modules = [];
    const count = 3 + Math.floor(next() * 3);
    while (modules.length < count) modules.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
    modules.sort((a, b) => ids.indexOf(a) - ids.indexOf(b));
    const sites = [...plan.barricades], barricades = [];
    const crates = 2 + Math.floor(next() * 3);
    while (barricades.length < crates) barricades.push(sites.splice(Math.floor(next() * sites.length), 1)[0]);
    barricades.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    if (validSector(base, modules, barricades, plan)) return {version: plan.revision, modules, barricades, attempts: attempt + 1};
  }
  return {version: plan.revision, modules: [], barricades: [], attempts: limit, fallback: true};
}

export const tileCenter = ([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});

// Spawn sockets of the module rooms (corners away from connectors).
export function moduleSpawnPoints(modules, plan = HADLEY_PLAN) {
  return modules.flatMap(id => {
    const room = plan.modules[id].room;
    if (!room) return [];
    const [x, y, w, h] = room;
    return [tileCenter([x + 2, y + 2]), tileCenter([x + w - 3, y + h - 3]), tileCenter([x + w - 3, y + 2])];
  });
}
export const moduleVents = (modules, plan = HADLEY_PLAN) => modules.map(id => plan.modules[id]).filter(m => m.vent).map(m => ({...tileCenter(m.vent), label: m.label}));
export const nestRooms = (modules, plan = HADLEY_PLAN) => modules.map(id => plan.modules[id]).filter(m => m.nest).map(m => m.room);
