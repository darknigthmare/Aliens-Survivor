import test from "node:test";
import assert from "node:assert/strict";
import {create, step, snapshot} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {newProfile, earnedUnlocks, settleRun, validProfile} from "./meta.mjs";
import {QUEEN_OPERATION, QUEEN_MISSION} from "./queen-site.mjs";
import {BETTY_MISSION, BETTY} from "./betty.mjs";

const awarded = s => earnedUnlocks(s).includes("crew:bishop");
const idle = s => step(s, {});

function finishBetty(s) {
  // Traverse les vraies transitions du contrat ; raccourcit seulement les maintiens.
  for (const o of BETTY.objectives) {
    Object.assign(s.p, {x: o.point.x, y: o.point.y + 20});
    step(s, {interact: true});
    s.betty.holdUntil = s.tick + 1;
    idle(s); idle(s);
    s.enemies.length = 0;
  }
  Object.assign(s.p, BETTY.exit);
  step(s, {interact: true});
  assert.equal(s.state, "won");
}

test("Bishop : la victoire d'une Opération sans PV acide débloque et persiste dans le profil", () => {
  const s = create(27, "weapon_m41a", BETTY_MISSION);
  assert.deepEqual(s.operationStats, {acid: 0, tracked: true});
  assert.ok(!awarded(s), "aucun succès avant extraction");
  finishBetty(s);
  const profile = newProfile();
  const result = settleRun(profile, s);
  assert.ok(result.unlocked.includes("crew:bishop"));
  assert.ok(profile.unlocks.includes("crew:bishop"));
  assert.ok(validProfile(profile));
  assert.equal(settleRun(profile, s), null, "fin de partie comptée une seule fois");
});

test("Bishop : flaque et projectile acide sont comptés, une balle ne l'est pas", () => {
  for (const mission of [QUEEN_OPERATION, BETTY_MISSION]) {
    const s = create(29, "weapon_m41a", mission);
    s.nextSpawn = 1e9;
    s.acid.push({x: s.p.x, y: s.p.y, r: 20, until: 200});
    for (let i = 0; i < 20; i++) idle(s);
    assert.ok(s.operationStats.acid > 0);
    s.acid.length = 0;
    s.p.invuln = 0;
    const before = s.operationStats.acid;
    s.enemyShots.push({x: s.p.x, y: s.p.y, vx: 0, vy: 0, life: 4, damage: 7});
    idle(s);
    assert.equal(s.operationStats.acid, before + 7);
    s.acid.length = 0; s.p.invuln = 0;
    s.enemyShots.push({x: s.p.x, y: s.p.y, vx: 0, vy: 0, life: 4, damage: 9, kind: "bullet"});
    idle(s);
    assert.equal(s.operationStats.acid, before + 7);
    s.p.hp = s.p.maxHp;
    s.state = "won";
    assert.ok(!awarded(s), "les soins n'annulent pas les blessures passées");
  }
});

test("Bishop : aucun dégât acide sous invulnérabilité, blessure de contact permise", () => {
  const s = create(31, "weapon_m41a", BETTY_MISSION);
  s.nextSpawn = 1e9;
  s.p.invuln = 100;
  s.acid.push({x: s.p.x, y: s.p.y, r: 20, until: 100});
  for (let i = 0; i < 20; i++) idle(s);
  assert.equal(s.operationStats.acid, 0);
  s.acid.length = 0; s.p.invuln = 0;
  s.enemyShots.push({x: s.p.x, y: s.p.y, vx: 0, vy: 0, life: 4, damage: 9, kind: "bullet"});
  idle(s);
  assert.ok(s.p.hp < s.p.maxHp);
  finishBetty(s);
  assert.ok(awarded(s));
});

test("Bishop : seule une victoire des deux Opérations admissibles avec historique connu compte", () => {
  for (const mission of [QUEEN_OPERATION, BETTY_MISSION]) {
    const s = create(33, "weapon_m41a", mission);
    s.state = "dead";
    assert.ok(!awarded(s));
    s.state = "won";
    assert.ok(awarded(s));
    s.operationStats.tracked = false;
    assert.ok(!awarded(s));
    delete s.operationStats;
    assert.ok(!awarded(s));
  }
  for (const mission of [QUEEN_MISSION, "mission_survival", "mission_extract"]) {
    const s = create(34, "weapon_m41a", mission);
    s.state = "won"; s.tick = 1200 * 60;
    s.supportWeapons = [{weaponId: "weapon_motion_tracker", rank: 1}];
    assert.ok(!awarded(s), "ni exercice ni ancienne condition détecteur : " + mission);
  }
});

test("Opérations : sauvegarde conserve les PV acide et reprend la même simulation", () => {
  for (const mission of [QUEEN_OPERATION, BETTY_MISSION]) {
    const s = create(35, "weapon_m41a", mission);
    s.acid.push({x: s.p.x, y: s.p.y, r: 20, until: 100});
    for (let i = 0; i < 20; i++) idle(s);
    const back = restoreRun(serializeRun(s));
    assert.deepEqual(back.operationStats, s.operationStats);
    for (let i = 0; i < 30; i++) { idle(s); idle(back); }
    assert.equal(snapshot(back), snapshot(s));
  }
});

test("Opérations anciennes : reprise sans historique reste inéligible après une sauvegarde neuve", () => {
  for (const mission of [QUEEN_OPERATION, BETTY_MISSION]) {
    const doc = JSON.parse(serializeRun(create(37, "weapon_m41a", mission)));
    delete doc.run.operationStats;
    const back = restoreRun(JSON.stringify(doc));
    assert.deepEqual(back.operationStats, {acid: 0, tracked: false});
    const again = restoreRun(serializeRun(back));
    again.state = "won";
    assert.ok(!awarded(again));
  }
});

test("Opérations : compteurs malformés et champ hors Opération sont refusés", () => {
  const raw = serializeRun(create(39, "weapon_m41a", BETTY_MISSION));
  for (const stats of [null, [], {acid: -1, tracked: true}, {acid: 0, tracked: 1}, {acid: 0, tracked: true, extra: 0}]) {
    const doc = JSON.parse(raw);
    doc.run.operationStats = stats;
    assert.throws(() => restoreRun(JSON.stringify(doc)), /statistiques d'Opération/);
  }
  const doc = JSON.parse(serializeRun(create(39)));
  doc.run.operationStats = {acid: 0, tracked: true};
  assert.throws(() => restoreRun(JSON.stringify(doc)), /champs/);
});

test("profil antérieur : Bishop déjà acquis reste débloqué", () => {
  const profile = newProfile();
  profile.unlocks.push("crew:bishop");
  assert.ok(validProfile(profile));
  const s = create(41, "weapon_m41a", BETTY_MISSION);
  s.operationStats = {acid: 12, tracked: true}; s.state = "dead";
  settleRun(profile, s);
  assert.ok(profile.unlocks.includes("crew:bishop"));
});
