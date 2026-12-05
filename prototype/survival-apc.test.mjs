// v1.24 « Survie : convoi APC » : 40 min, APC équipé au départ, extraction à 35:00, crédits ×1,2.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, canExtract, MISSION_DEFS, enemyCap, longCurve, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {SURVIVAL_APC_MISSION, SURVIVAL_APC, SURVIVAL, survivalTimeline, survivalEliteTimes, isSurvival, breathPhase, RUN_MISSIONS} from "./survival.mjs";
import {runCredits, META_MISSIONS} from "./meta.mjs";
import {RULE_MISSIONS, validRules} from "./rules.mjs";

test("convoi APC : contrat Survie de 40 min, mêmes règles de secteur et de horde", () => {
  assert.ok(Object.hasOwn(MISSION_DEFS, SURVIVAL_APC_MISSION));
  assert.ok(isSurvival(SURVIVAL_APC_MISSION) && RUN_MISSIONS.has(SURVIVAL_APC_MISSION) && longCurve(SURVIVAL_APC_MISSION));
  assert.equal(enemyCap(SURVIVAL_APC_MISSION), enemyCap("mission_survival"));
  assert.deepEqual([SURVIVAL_APC.duration, SURVIVAL_APC.bossAt, SURVIVAL_APC.extractAt], [2400, 2040, 2100]);
  assert.equal(survivalTimeline("mission_survival"), SURVIVAL);
  assert.ok(survivalEliteTimes(SURVIVAL_APC_MISSION).every(t => t < SURVIVAL_APC.bossAt));
  // La respiration ne reste pas en pic dès 23:00 : elle suit la chronologie de 40 min.
  assert.notEqual(breathPhase(1560 + 165, SURVIVAL_APC), "pic");
  const s = create(31, "weapon_m41a", SURVIVAL_APC_MISSION, "marine");
  assert.ok(s.sector && s.sector.modules.length >= 3);
  assert.ok(s.fieldCase);
});

test("convoi APC : l'APC est en soutien dès le départ et tire", () => {
  const s = create(32, "weapon_m41a", SURVIVAL_APC_MISSION, "marine");
  assert.ok(s.supportWeapons.some(w => w.weaponId === "weapon_apc_support" && w.rank === 1));
  const plain = create(32, "weapon_m41a", "mission_survival", "marine");
  assert.ok(!plain.supportWeapons.some(w => w.weaponId === "weapon_apc_support"));
});

test("convoi APC : extraction à bord à 35:00 seulement, élite finale abattue et relais actif", () => {
  const s = create(33, "weapon_m41a", SURVIVAL_APC_MISSION, "marine");
  s.terminal.activated = true; s.bossDefeated = true;
  s.tick = SURVIVAL.extractAt * TICK;
  assert.ok(!canExtract(s), "25:00 ne suffit pas");
  s.tick = SURVIVAL_APC.extractAt * TICK;
  assert.ok(canExtract(s));
});

test("convoi APC : crédits ×1,2, directives et alerte autorisées, défi quotidien non", () => {
  const run = id => { const s = create(34, "weapon_m41a", id, "marine"); s.tick = 1200 * TICK; s.kills = 900; s.state = "dead"; return s; };
  assert.equal(runCredits(run(SURVIVAL_APC_MISSION)), Math.floor(runCredits(run("mission_survival")) * 1.2));
  assert.ok(META_MISSIONS.has(SURVIVAL_APC_MISSION) && RULE_MISSIONS.has(SURVIVAL_APC_MISSION));
  assert.ok(validRules({directives: ["panne"], alert: 2, daily: ""}, SURVIVAL_APC_MISSION));
  assert.ok(!validRules({directives: [], alert: 0, daily: "2026-12-05"}, SURVIVAL_APC_MISSION));
});

test("convoi APC : sauvegarde restaurée avec secteur et élites de 40 min", () => {
  const s = create(35, "weapon_m41a", SURVIVAL_APC_MISSION, "marine");
  s.terminal.activated = true;
  for (let i = 0; i < 200; i++) { step(s, {x: 1, y: 0}); s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; }
  s.eliteMilestones.push(1980);
  const back = restoreRun(serializeRun(s));
  assert.equal(back.missionId, SURVIVAL_APC_MISSION);
  assert.deepEqual(back.sector, s.sector);
  assert.ok(back.eliteMilestones.includes(1980));
});
