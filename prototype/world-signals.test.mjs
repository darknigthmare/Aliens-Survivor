import {test} from "node:test";
import assert from "node:assert/strict";
import {drawHordeSignals} from "./world-signals.mjs";
import {drawChart} from "./world-render.mjs";
import {beginWorld, encodeWorld, getZone} from "./world-engine.mjs";
import {hadleyHorde, HORDE} from "./world-horde.mjs";

const pad = hadleyHorde.extraction;
const camera = {x:pad.x-15, y:pad.y-10, w:30, h:20, scale:14};

// Inspect the draw commands in a headless Node run. No raster or FPS assertion.
function paint(render) {
  const calls = [];
  let depth = 0;
  const ctx = new Proxy({
    measureText: text => ({width:text.length*7}),
    createRadialGradient: () => ({addColorStop(){}})
  }, {
    get(target, key) {
      return target[key] ?? ((...args) => {
        if (key === "save") depth++;
        if (key === "restore") assert.ok(--depth >= 0);
        for (const arg of args) if (typeof arg === "number") assert.ok(Number.isFinite(arg), key);
        calls.push([key, ...args]);
      });
    }
  });
  render(ctx);
  assert.equal(depth, 0);
  return calls;
}

const signals = (s, reduced = true, view = camera) => paint(ctx => drawHordeSignals(ctx, s, pad, view, reduced));

test("expédition : la balise distingue attente, évacuation et sortie imminente sans altérer la partie", () => {
  const s = beginWorld(hadleyHorde);
  Object.assign(s.player, {x:pad.x, y:pad.y});
  const text = calls => calls.find(([op]) => op === "fillText")[1];
  assert.match(text(signals(s)), /FERMÉE/);
  s.horde.elapsed = HORDE.duration;
  assert.match(text(signals(s)), /PRÊTE/);
  s.horde.hold = HORDE.holdDuration / 2;
  s.horde.elapsed += s.horde.hold;
  const before = encodeWorld(s);
  const calls = signals(s);
  assert.equal(encodeWorld(s), before);
  assert.match(text(calls), /15 s$/);
  assert.ok(calls.some(([op,,,r]) => op === "arc" && r === HORDE.extractRadius * camera.scale));
  assert.ok(calls.some(([op,,,,a,b]) => op === "arc" && b-a === Math.PI));
  s.player.x += HORDE.extractRadius - .2;
  assert.match(text(signals(s)), /RECENTREZ-VOUS.*15 s$/);
  s.horde.hold = HORDE.holdDuration;
  s.result = "complete";
  assert.match(text(signals(s)), /RÉUSSIE/);
});

test("expédition : une caisse apparaît dans son secteur, hors champ seulement sur le plan, puis disparaît après collecte", () => {
  const s = beginWorld(hadleyHorde), zone = getZone(hadleyHorde, s.zone);
  const chart = () => paint(ctx => drawChart(ctx, 420, 270, hadleyHorde, s, zone, null, {x:pad.x, y:pad.y, zoom:20}));
  const emptyMap = chart(), emptyScene = signals(s);
  const chest = {id:1, x:pad.x+8, y:pad.y, zone:"ailleurs"};
  s.horde.rewards.chests.push(chest);
  assert.deepEqual(chart(), emptyMap);
  assert.deepEqual(signals(s), emptyScene);
  chest.zone = s.zone;
  assert.notDeepEqual(chart(), emptyMap);
  assert.notDeepEqual(signals(s), emptyScene);
  assert.deepEqual(signals(s,true,{...camera,x:pad.x+50}), []);
  const still = signals(s), moving = signals(s,false);
  s.horde.elapsed += .5;
  assert.deepEqual(signals(s), still, "l’animation décorative est désactivée");
  assert.notDeepEqual(signals(s,false), moving);
  s.horde.rewards.chests.length = 0;
  assert.deepEqual(chart(), emptyMap);
  assert.deepEqual(signals(s), emptyScene);
});
