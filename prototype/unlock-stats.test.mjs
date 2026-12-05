// v1.26 (BL-COH-41) : compteurs de partie des conditions de déblocage (22 §4) et migration de sauvegarde.
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, addEnemy, useHeroAbility} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";

const idle = s => step(s, {x: 0, y: 0});

test("une kill à l'explosion, une caisse ouverte, des soins à la trousse et l'acide sont comptés", () => {
  const s = create(3, "weapon_grenades", "mission_survival");
  s.nextSpawn = 1e9;
  let e = null;
  for (const [dx, dy] of [[90, 0], [0, 90], [0, -90], [-90, 0], [70, 70], [70, -70]]) if (!e) e = addEnemy(s, "warrior", s.p.x + dx, s.p.y + dy);
  e.hp = 1;
  for (let i = 0; i < 240 && s.stats.explosive === 0; i++) idle(s);
  assert.equal(s.stats.explosive, 1);
  s.crates.push({x: s.p.x, y: s.p.y, kind: "magnet"}); idle(s);
  assert.equal(s.stats.crates, 1);
  const d = create(4, "weapon_m41a", "mission_survival", "cpl_dietrich");
  d.nextSpawn = 1e9; d.p.hp = 30; useHeroAbility(d);
  assert.equal(d.stats.healed, 40);
  d.acid.push({x: d.p.x, y: d.p.y, r: 20, until: d.tick + 200});
  for (let i = 0; i < 25; i++) idle(d);
  assert.ok(d.stats.acid > 0);
  const back = restoreRun(serializeRun(d));
  assert.deepEqual(back.stats, d.stats);
});

test("une Survie sauvegardée avant v1.26 (sans compteurs) se restaure à zéro ; un compteur incohérent est refusé", () => {
  const s = create(5, "weapon_m41a", "mission_survival");
  for (let i = 0; i < 30; i++) idle(s);
  const doc = JSON.parse(serializeRun(s));
  for (const k of ["explosive", "healed", "crates", "acid"]) delete doc.run.stats[k];
  const back = restoreRun(JSON.stringify(doc));
  assert.deepEqual([back.stats.explosive, back.stats.healed, back.stats.crates, back.stats.acid], [0, 0, 0, 0]);
  doc.run.stats.explosive = doc.run.kills + 1;
  assert.throws(() => restoreRun(JSON.stringify(doc)), /statistiques/);
});
