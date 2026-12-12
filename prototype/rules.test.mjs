// v1.24 (BL-COH-30) : directives, niveau d'alerte, défi quotidien, dossiers, migration du profil ; Marquage (BL-COH-29).
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, choose, upgradeOffers, trackerMark, MARK, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {validRules, rulesAllowKit, dailySeed, dailyDate, xpFactor, spawnFactor, enemyHpFactor, damageFactor, reloadFactor, eggCapFactor, emptyRules} from "./rules.mjs";
import {newProfile, migrateProfile, validProfile, settleRun, runCredits, runScore, runDossiers, earnedUnlocks, PROFILE_VERSION} from "./meta.mjs";

const rules = (directives = [], alert = 0, daily = "") => ({directives, alert, daily});

test("règles : validation stricte, missions autorisées, défi quotidien en Survie sans directive", () => {
  assert.ok(validRules(emptyRules(), "mission_queen_lv426"));
  assert.ok(validRules(rules(["silence", "panne"], 3), "mission_survival"));
  assert.ok(validRules(rules(["munitions"], 1), "mission_extract"));
  assert.ok(!validRules(rules(["munitions"]), "mission_queen_operation"));
  assert.ok(!validRules(rules([], 6), "mission_survival"));
  assert.ok(!validRules(rules(["silence", "silence"]), "mission_survival"));
  assert.ok(!validRules(rules(["silence", "panne", "flamme", "escouade"]), "mission_survival"));
  assert.ok(!validRules(rules(["inconnue"]), "mission_survival"));
  assert.ok(!validRules({...rules(), extra: 1}, "mission_survival"));
  assert.ok(validRules(rules([], 0, "2026-12-05"), "mission_survival"));
  assert.ok(!validRules(rules([], 1, "2026-12-05"), "mission_survival"));
  assert.ok(!validRules(rules([], 0, "2026-12-05"), "mission_extract"));
  assert.ok(!rulesAllowKit(rules(["silence"]), "weapon_motion_tracker", "marine"));
  assert.ok(!rulesAllowKit(rules(["silence"]), "weapon_m41a", "william_hudson"));
  assert.ok(rulesAllowKit(rules(["silence"]), "weapon_m41a", "marine"));
  assert.throws(() => create(1, "weapon_m41a", "mission_survival", "marine", {rules: rules(["inconnue"])}), /Règles de partie invalides/);
});

test("règles : multiplicateurs de l'alerte et des directives", () => {
  const s = {rules: rules(["silence", "munitions", "infestation"], 5)};
  assert.equal(xpFactor(s), 1 + .5 + .25);
  assert.equal(spawnFactor(s), 1.6);
  assert.equal(enemyHpFactor(s), 1.4);
  assert.equal(damageFactor(s), 1.3);
  assert.equal(reloadFactor(s), 2);
  assert.equal(eggCapFactor(s), 1.5);
  const none = {rules: emptyRules()};
  assert.deepEqual([xpFactor(none), spawnFactor(none), enemyHpFactor(none), damageFactor(none), reloadFactor(none), eggCapFactor(none)], [1, 1, 1, 1, 1, 1]);
});

test("directives : Escouade pose une sentinelle et retire 20 % des PV, Lance-flammes filtre les offres", () => {
  const base = create(7, "weapon_m41a", "mission_survival", "marine");
  const squad = create(7, "weapon_m41a", "mission_survival", "marine", {rules: rules(["escouade"])});
  assert.equal(squad.sentries.length, base.sentries.length + 1);
  assert.equal(squad.p.maxHp, Math.round(base.p.maxHp * .8));
  const flame = create(7, "weapon_m240", "mission_survival", "marine", {rules: rules(["flamme"])});
  for (let i = 0; i < 20; i++) {
    const offers = upgradeOffers(flame);
    assert.ok(offers.every(id => !(id.startsWith("equip:") || id.startsWith("rank:")) || id.endsWith("weapon_m240")), offers.join());
  }
});

test("alerte : plus d'apparitions qu'au niveau 0 sur la même seed", () => {
  const count = alert => {
    const s = create(11, "weapon_m41a", "mission_survival", "marine", {rules: rules([], alert)});
    s.terminal.activated = true;
    let spawned = 0, before = 0;
    for (let i = 0; i < 90 * TICK; i++) {
      if(s.state==="upgrade")assert.ok(choose(s,s.offers[0]));
      before = s.nextId; step(s, {x: 0, y: 0}); spawned += s.nextId - before; s.p.hp = s.p.maxHp;
    }
    assert.equal(s.tick,90*TICK,"les deux niveaux d’alerte doivent simuler les mêmes 90 secondes");
    return spawned;
  };
  assert.ok(count(5) > count(0));
});

test("défi quotidien : seed stable par date, aucun crédit, meilleur score du jour conservé", () => {
  assert.equal(dailySeed("2026-12-05"), dailySeed("2026-12-05"));
  assert.notEqual(dailySeed("2026-12-05"), dailySeed("2026-12-06"));
  assert.match(dailyDate(new Date(2026, 11, 5)), /^2026-12-05$/);
  const s = create(dailySeed("2026-12-05"), "weapon_m41a", "mission_survival", "marine", {rules: rules([], 0, "2026-12-05")});
  assert.equal(s.meta.damage ?? 0, 0);
  s.tick = 300 * TICK; s.kills = 200; s.state = "dead";
  assert.equal(runCredits(s), 0);
  const profile = newProfile();
  const r = settleRun(profile, s);
  assert.equal(r.credits, 0);
  assert.equal(profile.daily.date, "2026-12-05");
  assert.equal(profile.daily.best, runScore(s));
  const best = profile.daily.best;
  s.tick = 60 * TICK; s.kills = 5;
  settleRun(profile, s);
  assert.equal(profile.daily.best, best);
});

test("alerte : crédits et score majorés", () => {
  const run = alert => { const s = create(3, "weapon_m41a", "mission_survival", "marine", {rules: rules([], alert)}); s.tick = 600 * TICK; s.kills = 500; s.state = "dead"; return s; };
  assert.ok(runCredits(run(3)) > runCredits(run(0)));
  assert.ok(runScore(run(3)) > runScore(run(0)));
});

test("dossiers : ennemis, armes, lieux et modules découverts une seule fois", () => {
  const s = create(5, "weapon_m41a", "mission_survival", "marine");
  s.stats.kinds.push("drone", "hugger");
  s.state = "dead"; s.tick = 120 * TICK;
  const ids = runDossiers(s);
  assert.ok(ids.includes("enemy:drone") && ids.includes("weapon:weapon_m41a") && ids.includes("place:mission_survival"));
  assert.ok(ids.some(id => id.startsWith("place:module:")));
  const profile = newProfile();
  const first = settleRun(profile, s);
  assert.deepEqual(first.dossiers, ids);
  s.tick += 60;
  assert.deepEqual(settleRun(profile, s).dossiers, []);
  assert.ok(validProfile(profile));
});

test("directives débloquées par succès et choix refusés tant qu'ils sont verrouillés", () => {
  const s = create(5, "weapon_m41a", "mission_survival", "marine");
  s.tick = 600 * TICK; s.kills = 1200; s.stats.eggs = 55; s.state = "won";
  const got = earnedUnlocks(s);
  for (const id of ["directive:silence", "directive:munitions", "directive:infestation", "directive:panne", "directive:escouade"]) assert.ok(got.includes(id), id);
  const p = newProfile();
  p.choices.directives = ["silence"];
  assert.ok(!validProfile(p));
  p.unlocks.push("directive:silence");
  assert.ok(validProfile(p));
});

test("profil v1 migré à la version courante sans perte", () => {
  const v2 = newProfile();
  v2.unlocks.push("crew:rain_carradine"); // Rain was an unconditional legacy start unlock.
  const {dossiers, daily, choices, progression, ...rest} = v2;
  const v1 = {...rest, version: 1, credits: 40, earned: 40};
  const m = migrateProfile(v1);
  assert.equal(m.version, PROFILE_VERSION);
  assert.equal(m.credits, 40);
  assert.deepEqual(m.dossiers, []);
  assert.ok(validProfile(m));
});

test("sauvegarde : règles restaurées, règles falsifiées refusées", () => {
  const s = create(9, "weapon_m41a", "mission_survival", "marine", {rules: rules(["panne", "munitions"], 2)});
  for (let i = 0; i < 120; i++) step(s, {x: 1, y: 0});
  const back = restoreRun(serializeRun(s));
  assert.deepEqual(back.rules, s.rules);
  const raw = JSON.parse(serializeRun(s));
  const run = raw.run ?? raw;
  run.rules = {directives: ["inconnue"], alert: 0, daily: ""};
  assert.throws(() => restoreRun(JSON.stringify(raw)));
  run.rules = {directives: [], alert: 0, daily: "2026-12-05"};
  run.meta = {...run.meta, damage: .1};
  assert.throws(() => restoreRun(JSON.stringify(raw)));
});

test("Marquage : une cible mobile devant le détecteur prend plus de dégâts", () => {
  const s = create(4, "weapon_motion_tracker", "mission_survival", "william_hudson");
  const e = {x: s.p.x + 100, y: s.p.y,sensorMotion:{tick:s.tick,vx:-1,vy:0}};
  assert.equal(trackerMark(s, e), 1);
  s.radarUntil = s.tick + 60; s.radarRange = 500;
  assert.equal(trackerMark(s, e), 1 + MARK.base);
  s.p.rank = 3;
  assert.equal(trackerMark(s, e), 1 + MARK.base + 2 * MARK.perRank);
  assert.equal(trackerMark(s, {x: s.p.x + 600, y: s.p.y}), 1);
  const rifle = create(4, "weapon_m41a", "mission_survival", "marine");
  rifle.radarUntil = rifle.tick + 60; rifle.radarRange = 500;
  assert.equal(trackerMark(rifle, e), 1);
});
