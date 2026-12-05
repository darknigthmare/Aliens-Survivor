// Chambre de la Reine générée par seed (BL-COH-28, prototype v1.24), Opération seulement.
// Le scénario court (mission_queen_lv426) garde sa chambre fixe. Le bloc fixe est broodGrid() :
// plateforme, approche, chambre et piliers ne bougent pas. Les modules creusent des galeries de
// résine dans la roche autour de la chambre ; les barricades sont des colonnes de résine 2×2.
// Même contrat de validation que le secteur de Survie (bible 18 §8) : BFS, 64 tirages, repli
// sur la chambre fixe. Tout ce niveau est un DESIGN ORIGINAL, pas un plan de décor du film.
import {NEST, OPERATION, broodGrid} from "./queen-site.mjs";

export const CHAMBER_VERSION = 1;
const COLS = 64, ROWS = 44, TILE = 32;

// carve: rectangles de sol [x, y, w, h] en cases. mouth: bouche d'apparition ajoutée par le module.
export const CHAMBER_MODULES = Object.freeze({
  galerie_nord: Object.freeze({label: "GALERIE NORD", carve: [[30, 6, 7, 4]], mouth: [33, 7]}),
  galerie_est: Object.freeze({label: "GALERIE EST", carve: [[43, 14, 4, 9]], mouth: [45, 18]}),
  fosse_sud: Object.freeze({label: "FOSSE SUD", carve: [[29, 30, 9, 3]], mouth: [33, 31]}),
  niche_ouest: Object.freeze({label: "NICHE OUEST", carve: [[19, 17, 5, 3]], mouth: [20, 18]}),
  boyau_est: Object.freeze({label: "BOYAU", carve: [[43, 24, 3, 5], [43, 27, 1, 2]], mouth: [44, 25]})
});
export const CHAMBER_MODULE_IDS = Object.freeze(Object.keys(CHAMBER_MODULES));

// Colonnes de résine 2×2, seulement dans la grande chambre ; le validateur écarte celles qui gênent.
export const COLUMN_SITES = Object.freeze([[32, 11], [37, 12], [31, 27], [40, 15], [33, 22], [26, 17]]);

const tileOf = p => [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];
// Points qui doivent rester atteignables et dégagés : départ, ascenseur, appel, disjoncteur,
// siège, brèche, œufs et bouches fixes.
export const CHAMBER_ANCHORS = Object.freeze([NEST.start, NEST.lift, NEST.call, NEST.breaker, NEST.seat, NEST.breach,
  ...NEST.eggs, ...OPERATION.mouths].map(tileOf));
// Piliers fixes de broodGrid (la Reine les contourne).
const PILLARS = [[28, 23], [36, 17]];
// Zone de la chambre où la Reine doit pouvoir circuler (corps de 3×3 cases).
const CHAMBER = [24, 10, 19, 20];

function rng(seed) {
  let x = (seed >>> 0) || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; };
}
const at = (grid, x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && grid[y * COLS + x];
const fits = (grid, tx, ty, c) => {
  for (let y = ty - c; y <= ty + c; y++) for (let x = tx - c; x <= tx + c; x++) if (!at(grid, x, y)) return false;
  return true;
};
function flood(grid, from, clearance) {
  const seen = new Uint8Array(COLS * ROWS);
  if (!fits(grid, from[0], from[1], clearance)) return seen;
  const queue = [from[1] * COLS + from[0]]; seen[queue[0]] = 1;
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head], x = i % COLS, y = (i / COLS) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = ny * COLS + nx;
      if (seen[j] || !fits(grid, nx, ny, clearance)) continue;
      seen[j] = 1; queue.push(j);
    }
  }
  return seen;
}

export function buildChamber(base, modules, columns) {
  const grid = Uint8Array.from(base);
  for (const id of modules)
    for (const [x, y, w, h] of CHAMBER_MODULES[id].carve)
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j * COLS + i] = 1;
  for (const [x, y] of columns)
    for (let j = y; j < y + 2; j++) for (let i = x; i < x + 2; i++) grid[j * COLS + i] = 0;
  return grid;
}
export const chamberGrid = (chamber, breached) => buildChamber(broodGrid(COLS, ROWS, breached), chamber.modules, chamber.columns);
export const chamberMouths = chamber => chamber.modules.map(id => CHAMBER_MODULES[id].mouth).map(([x, y]) => ({x: (x + .5) * TILE, y: (y + .5) * TILE}));

// Contrat de validation : modules connus et uniques ; colonnes sur des sites connus, à 3 cases au
// moins de tout point clé et des piliers ; tout le sol connecté depuis le départ (avant et après la
// brèche) ; la Reine (3×3) circule entre siège, brèche, appel, disjoncteur et chaque bouche de module.
export function validChamber(modules, columns) {
  if (!Array.isArray(modules) || !Array.isArray(columns)) return false;
  if (new Set(modules).size !== modules.length || modules.some(id => !Object.hasOwn(CHAMBER_MODULES, id))) return false;
  const keys = columns.map(c => Array.isArray(c) ? c.join(",") : "");
  if (new Set(keys).size !== keys.length || columns.some(c => !COLUMN_SITES.some(s => s[0] === c[0] && s[1] === c[1]))) return false;
  for (const [cx, cy] of columns) {
    for (const [x, y] of [...CHAMBER_ANCHORS, ...PILLARS])
      if (Math.max(Math.max(cx - x, x - cx - 1, 0), Math.max(cy - y, y - cy - 1, 0)) < 3) return false;
  }
  // Avant la brèche, la plateforme de l'ascenseur est séparée par la grille (chambre fixe) :
  // tout ce que le départ atteint dans la chambre fixe doit rester atteint. Après la brèche,
  // tout le sol est connecté.
  for (const breached of [false, true]) {
    const base = broodGrid(COLS, ROWS, breached), grid = buildChamber(base, modules, columns);
    const ref = flood(base, CHAMBER_ANCHORS[0], 0), seen = flood(grid, CHAMBER_ANCHORS[0], 0);
    for (let i = 0; i < grid.length; i++) if (grid[i] && (breached || ref[i] || !base[i]) && !seen[i]) return false;
  }
  const open = buildChamber(broodGrid(COLS, ROWS, true), modules, columns);
  const big = flood(open, tileOf(NEST.seat), 1);
  const queenPoints = [NEST.seat, NEST.call, NEST.breaker].map(tileOf);
  for (const id of modules) queenPoints.push(CHAMBER_MODULES[id].mouth);
  const near = ([x, y]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => big[(y + dy) * COLS + x + dx]);
  if (!queenPoints.every(near)) return false;
  // Chaque colonne laisse une voie de 3×3 sur au moins deux côtés.
  for (const [bx, by] of columns) {
    const sides = [[bx - 2, by], [bx + 3, by], [bx, by - 2], [bx, by + 3]].filter(([x, y]) => fits(open, x, y, 1)).length;
    if (sides < 2) return false;
  }
  const [x0, y0, w, h] = CHAMBER;
  let free = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (big[y * COLS + x]) free++;
  return free >= w * h * .4;
}

// Tirage déterministe : 2 à 4 modules, 1 à 3 colonnes, 64 essais, puis repli sur la chambre fixe.
export function generateChamber(seed) {
  const next = rng((seed ^ 0xc4a3b) >>> 0);
  for (let attempt = 0; attempt < 64; attempt++) {
    const pool = [...CHAMBER_MODULE_IDS], modules = [];
    const count = 2 + Math.floor(next() * 3);
    while (modules.length < count) modules.push(pool.splice(Math.floor(next() * pool.length), 1)[0]);
    modules.sort((a, b) => CHAMBER_MODULE_IDS.indexOf(a) - CHAMBER_MODULE_IDS.indexOf(b));
    const sites = [...COLUMN_SITES], columns = [];
    const n = 1 + Math.floor(next() * 3);
    while (columns.length < n) columns.push(sites.splice(Math.floor(next() * sites.length), 1)[0]);
    columns.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    if (validChamber(modules, columns)) return {version: CHAMBER_VERSION, modules, columns, attempts: attempt + 1};
  }
  return {version: CHAMBER_VERSION, modules: [], columns: [], attempts: 64, fallback: true};
}
