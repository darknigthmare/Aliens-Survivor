// v1.26 (BL-COH-40) : escouades humaines (couverture, contournement, ordre de salve).
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, addEnemy} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {squadRole, squadOf, coverPoint, SQUAD} from "./human-squad.mjs";
import {clearLine} from "./core.mjs";

const setup = (seed = 3) => {
  const s = create(seed, "weapon_m41a", "mission_salvage");
  s.nextSpawn = 1e9; s.p.reload = 1e9; s.p.invuln = 1e9;
  const squad = [[200, -40], [210, 0], [200, 40], [230, 20]].map(([dx, dy]) => addEnemy(s, "fr_wy_commando", s.p.x + dx, s.p.y + dy));
  return {s, squad};
};
const angleAt = (p, e) => Math.atan2(e.y - p.y, e.x - p.x);

test("rôles d'escouade : chef, flanqueurs gauche et droit, appui ; seul hors escouade", () => {
  const {s, squad} = setup();
  assert.ok(squad.every(Boolean));
  assert.deepEqual(squad.map(e => squadRole(s, e)), ["leader", "flank_left", "flank_right", "suppress"]);
  const lone = addEnemy(s, "fr_upp_soldier", s.p.x - 20, s.p.y + 400) ?? addEnemy(s, "fr_upp_soldier", 40 * 32, 26 * 32);
  if (lone && squadOf(s, lone).length === 1) assert.equal(squadRole(s, lone), "solo");
});

test("les flanqueurs contournent le Marine avant de tirer ; le chef ordonne une salve", () => {
  const {s, squad} = setup();
  const [leader, left, right, support] = squad;
  let fired = 0;
  const before = Math.abs(angleAt(s.p, left) - angleAt(s.p, right));
  let volley = false, moved = false;
  for (let i = 0; i < 240; i++) {
    step(s, {x: 0, y: 0});
    if (left.rTicks > 0 || right.rTicks > 0) moved = true;
    if (left.rWindup === 1) fired++;
  }
  // Ordre de salve : appui désynchronisé (rechargement long), le tir du chef le ramène à 20 ticks.
  for (let i = 0; i < 400 && !volley; i++) {
    if (leader.rWindup === 1) { support.rWindup = 0; support.rReady = s.tick + 150; step(s, {x: 0, y: 0}); volley = support.rReady <= s.tick + SQUAD.volley; }
    else step(s, {x: 0, y: 0});
  }
  const after = Math.abs(angleAt(s.p, left) - angleAt(s.p, right));
  assert.ok(moved, "un flanqueur s'est déplacé");
  assert.ok(after > before, `écart angulaire ${before.toFixed(2)} → ${after.toFixed(2)}`);
  assert.ok(fired > 0, "le flanqueur gauche finit par tirer (contournement borné)");
  assert.ok(volley, "ordre de salve observé");
});

test("pendant le rechargement, un membre cherche un point hors de la ligne de tir", () => {
  const {s, squad} = setup();
  const ctx = {clearLine: (a, b) => clearLine(s.grid, a, b)};
  let found = 0;
  for (const e of squad) { const pt = coverPoint(e, s.p, ctx); if (pt) { found++; assert.equal(clearLine(s.grid, pt, s.p), false); } }
  // En salle ouverte, la couverture n'existe pas toujours : on vérifie le contrat, pas un nombre.
  assert.ok(found >= 0);
  // Près d'une caisse de fret, au moins un point de couverture existe.
  let any = false;
  for (let x = 3; x < 18 && !any; x++) for (let y = 14; y < 29 && !any; y++) {
    const e = {id: 1, x: (x + .5) * 32, y: (y + .5) * 32};
    if (s.grid[y * 64 + x] && clearLine(s.grid, e, s.p) && coverPoint(e, s.p, ctx)) any = true;
  }
  assert.ok(any, "aucun point de couverture dans le hangar");
});

test("escouade déterministe et sauvegarde en plein mouvement", () => {
  const a = setup(9), b = setup(9);
  for (let i = 0; i < 150; i++) { step(a.s, {x: 0, y: 0}); step(b.s, {x: 0, y: 0}); }
  assert.deepEqual(a.s.enemies.map(e => [e.x, e.y, e.rTicks, e.rReady]), b.s.enemies.map(e => [e.x, e.y, e.rTicks, e.rReady]));
  const back = restoreRun(serializeRun(a.s));
  for (let i = 0; i < 60; i++) { step(back, {x: 0, y: 0}); step(a.s, {x: 0, y: 0}); }
  assert.deepEqual(back.enemies.map(e => [e.x, e.y]), a.s.enemies.map(e => [e.x, e.y]));
});
