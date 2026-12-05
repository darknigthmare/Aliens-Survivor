// v1.26 (BL-COH-39) : repères sonores et visuels synthétisés par motif de tir.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, addEnemy} from "./core.mjs";
import {observeField, consumeField} from "./field-cues.mjs";
import {NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {PATTERN_CUES, PATTERN_RECIPES, PATTERN_TICKS, patternCue, drawPatternCue} from "./pattern-audio.mjs";

test("chaque motif d'arme de la franchise a une recette sonore et un effet", () => {
  for (const [id, w] of Object.entries(NEW_WEAPON_DEFS)) {
    assert.ok(PATTERN_CUES.includes(w.pattern), id);
    assert.ok(PATTERN_RECIPES[w.pattern] && PATTERN_TICKS[w.pattern] > 0, id);
  }
  assert.equal(patternCue("inconnu"), null);
});

test("tirer avec une arme de la franchise émet le repère de son motif", () => {
  for (const [id, w] of Object.entries(NEW_WEAPON_DEFS)) {
    const s = create(3, id, "mission_salvage");
    s.nextSpawn = 1e9; observeField(s); consumeField(s);
    addEnemy(s, "fr_xeno_drone", s.p.x + 60, s.p.y) ?? addEnemy(s, "warrior", s.p.x + 60, s.p.y);
    let cues = [];
    for (let i = 0; i < 90 && !cues.some(c => c.id === "pat_" + w.pattern); i++) { step(s, {x: 0, y: 0}); cues.push(...consumeField(s)); }
    assert.ok(cues.some(c => c.id === "pat_" + w.pattern), id + " → " + w.pattern);
  }
});

test("les effets Canvas se dessinent sans erreur pour chaque motif", () => {
  const calls = [];
  const ctx = new Proxy({}, {get: (o, k) => k in o ? o[k] : (typeof k === "string" ? (...a) => { calls.push(k); return {addColorStop() {}}; } : undefined), set: (o, k, v) => (o[k] = v, true)});
  for (const p of PATTERN_CUES) for (const t of [0, .5, 1]) drawPatternCue(ctx, p, t, false, 7);
  assert.ok(calls.length > 20);
});
