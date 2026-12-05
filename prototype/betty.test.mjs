// v1.24 « Opération : Route de la Betty » : carte originale, objectifs successifs, horde, sauvegarde.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, canExtract, floor, toggleDoor, longCurve, enemyCap, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {BETTY_MISSION, BETTY, bettyGrid, bettyReady, bettyObjective, bettyInstruction} from "./betty.mjs";
import {F86_TYPES} from "./survival.mjs";

const COLS = 64;
function reachable(grid, from) {
  const seen = new Uint8Array(grid.length), q = [Math.floor(from.y / 32) * COLS + Math.floor(from.x / 32)];
  seen[q[0]] = 1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % COLS, y = (i / COLS) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = (y + dy) * COLS + x + dx;
      if (grid[j] && !seen[j]) { seen[j] = 1; q.push(j); }
    }
  }
  return p => !!seen[Math.floor(p.y / 32) * COLS + Math.floor(p.x / 32)];
}
const at = (s, point) => Object.assign(s.p, {x: point.x, y: point.y + 20});

test("Betty : les sas découpent la route ; chaque étape n'atteint que sa zone", () => {
  const [o1, o2, o3] = BETTY.objectives.map(o => o.point);
  const g0 = reachable(bettyGrid(0), BETTY.start), g1 = reachable(bettyGrid(1), BETTY.start), g2 = reachable(bettyGrid(2), BETTY.start);
  assert.ok(g0(o1) && !g0(o2) && !g0(o3));
  assert.ok(g1(o2) && !g1(o3));
  assert.ok(g2(o3) && g2(BETTY.exit));
  const open = bettyGrid(3);
  for (const m of BETTY.mouths) assert.ok(open[Math.floor(m.y / 32) * COLS + Math.floor(m.x / 32)], "bouche " + m.x);
  for (let i = 0; i < open.length; i++) if (open[i]) assert.ok(reachable(open, BETTY.start)({x: (i % COLS + .5) * 32, y: ((i / COLS | 0) + .5) * 32}));
});

test("Betty : contrat créé sur la carte de la Betty, courbe longue, plafond 140, pas de sas d'avant-poste", () => {
  const s = create(5, "weapon_m41a", BETTY_MISSION, "marine");
  assert.deepEqual([...s.grid], [...bettyGrid(0)]);
  assert.ok(longCurve(BETTY_MISSION));
  assert.equal(enemyCap(BETTY_MISSION), 140);
  assert.equal(s.p.x, BETTY.start.x);
  assert.ok(!canExtract(s));
  assert.equal(toggleDoor(s, "hangar"), false);
  assert.match(bettyObjective(s), /Console du hangar/);
  assert.match(bettyInstruction(s), /interagissez/);
});

test("Betty : trois maintiens successifs ouvrent les sas puis la rampe ; le décollage gagne", () => {
  const s = create(6, "weapon_m41a", BETTY_MISSION, "marine");
  for (let k = 0; k < 3; k++) {
    const o = BETTY.objectives[k];
    at(s, o.point);
    step(s, {interact: true});
    assert.ok(s.betty.holdUntil > s.tick, "maintien " + k);
    assert.ok(s.terminal.activated);
    s.betty.holdUntil = s.tick + 1;
    step(s, {});
    step(s, {});
    assert.equal(s.betty.step, k + 1);
    s.enemies.length = 0;
  }
  assert.ok(bettyReady(s) && canExtract(s));
  at(s, BETTY.exit); s.p.y = BETTY.exit.y;
  step(s, {interact: true});
  assert.equal(s.state, "won");
});

test("Betty : interagir loin de l'objectif ne lance rien", () => {
  const s = create(7, "weapon_m41a", BETTY_MISSION, "marine");
  step(s, {interact: true});
  assert.equal(s.betty.holdUntil, 0);
  assert.ok(!s.terminal.activated);
});

test("Betty : la horde est Aliens (1986), sort des bouches ouvertes et lance les élites prévues", () => {
  const s = create(8, "weapon_m41a", BETTY_MISSION, "marine");
  s.p.invuln = 1e9;
  for (let i = 0; i < 320 * TICK; i++) { step(s, {}); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; }
  assert.ok(s.enemies.length > 0);
  assert.ok(s.enemies.every(e => F86_TYPES.has(e.type) && e.type !== "queen" && e.type !== "chestburster"), [...new Set(s.enemies.map(e => e.type))].join());
  assert.ok(s.eliteMilestones.includes(300));
  const reach = reachable(bettyGrid(0), BETTY.start);
  assert.ok(s.enemies.every(e => reach(e)));
});

test("Betty : sauvegarde restaurée, état de route falsifié refusé", () => {
  const s = create(9, "weapon_m41a", BETTY_MISSION, "marine");
  at(s, BETTY.objectives[0].point);
  step(s, {interact: true});
  for (let i = 0; i < 30; i++) step(s, {});
  const back = restoreRun(serializeRun(s));
  assert.deepEqual(back.betty, s.betty);
  const raw = JSON.parse(serializeRun(s)), run = raw.run ?? raw;
  run.betty = {step: 3, holdUntil: 0};
  run.terminal.activated = true;
  const back3 = restoreRun(JSON.stringify(raw));
  assert.equal(back3.betty.step, 3);
  run.betty = {step: 1, holdUntil: s.tick + 60 * 999};
  assert.throws(() => restoreRun(JSON.stringify(raw)));
  run.betty = {step: 0, holdUntil: 0};
  assert.throws(() => restoreRun(JSON.stringify(raw)), /route de la Betty/);
  const other = JSON.parse(serializeRun(create(1, "weapon_m41a", "mission_survival", "marine")));
  (other.run ?? other).betty = {step: 0, holdUntil: 0};
  assert.throws(() => restoreRun(JSON.stringify(other)));
});
