// v1.24 (BL-COH-06a / BL-COH-03) : Expédition de survie dans le moteur de monde ouvert.
import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld, stepWorld, decodeWorld, encodeWorld, interact} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde, chooseHorde, hordeNeeded, HORDE, HORDE_UPGRADES, hordeCooldown, hordeDamage} from "./world-horde.mjs";

const run = (seconds, s = beginWorld(hadleyHorde), input = {}) => {
  for (let i = 0; i < seconds * 60; i++) { if (s.horde.offers.length) chooseHorde(s, 0); s.hp = 100; stepWorld(hadleyHorde, s, input, 1 / 60); }
  return s;
};

test("horde : seule la variante en a une ; Hadley classique inchangée", () => {
  assert.ok(beginWorld(hadleyHorde).horde);
  assert.equal(beginWorld(hadley).horde, undefined);
  assert.equal(hadleyHorde.site, "hadley");
  assert.notEqual(hadleyHorde.id, hadley.id);
});

test("horde : vagues, tir automatique sans touche de tir, XP et montée de niveau", () => {
  const s = run(90);
  assert.ok(s.horde.kills > 0, "le tir automatique tue");
  assert.ok(s.horde.levelUps >= 1);
  assert.ok(s.horde.enemies.every(e => ["warrior", "hugger", "elite"].includes(e.kind) && e.zone === s.zone));
});

test("horde : une carte de niveau suspend le monde jusqu'au choix", () => {
  const s = beginWorld(hadleyHorde);
  s.horde.xp = hordeNeeded(1);
  stepWorld(hadleyHorde, s, {}, 1 / 60);
  assert.equal(s.horde.offers.length, 3);
  const t = s.time;
  stepWorld(hadleyHorde, s, {x: 1}, 1 / 60);
  assert.equal(s.time, t);
  const id = s.horde.offers[0];
  assert.ok(chooseHorde(s, 0));
  if (id !== "heal") assert.equal(s.horde.ranks[id], 1);
  assert.equal(s.horde.level, 2);
});

test("horde : les cartes améliorent dégâts et cadence, plafonnées", () => {
  const h = beginWorld(hadleyHorde).horde;
  const d0 = hordeDamage(h), c0 = hordeCooldown(h);
  h.ranks.damage = 2; h.ranks.cadence = 2;
  assert.ok(hordeDamage(h) > d0 && hordeCooldown(h) < c0);
  for (const [id, u] of Object.entries(HORDE_UPGRADES)) assert.ok(u.max >= 1, id);
});

test("horde : l'extraction n'ouvre qu'à 15:00, sur la plateforme, sans touche", () => {
  const s = beginWorld(hadleyHorde), ex = hadleyHorde.extraction;
  Object.assign(s.player, {x: ex.x, y: ex.y});
  s.zone = ex.zone;
  stepWorld(hadleyHorde, s, {}, 1 / 60);
  assert.equal(s.result, "playing");
  interact(hadleyHorde, s);
  assert.equal(s.result, "playing", "la touche E ne termine pas une horde");
  s.horde.elapsed = HORDE.duration;
  s.horde.enemies = [];
  stepWorld(hadleyHorde, s, {}, 1 / 60);
  assert.equal(s.result, "complete");
});

test("horde : la sauvegarde se recharge, une horde falsifiée est refusée", () => {
  const s = run(40);
  const back = decodeWorld(encodeWorld(s), hadleyHorde);
  assert.ok(back);
  assert.deepEqual(back.horde, JSON.parse(JSON.stringify(s.horde)));
  const bad = JSON.parse(encodeWorld(s));
  bad.horde.ranks.damage = 99;
  assert.equal(decodeWorld(JSON.stringify(bad), hadleyHorde), null);
  const forged = JSON.parse(encodeWorld(s));
  forged.horde.levelUps = 40;
  assert.equal(decodeWorld(JSON.stringify(forged), hadleyHorde), null);
  const classic = JSON.parse(encodeWorld(beginWorld(hadley)));
  classic.horde = s.horde;
  assert.equal(decodeWorld(JSON.stringify(classic), hadley), null);
});

test("v1.26 : l'élite programmée respecte le plafond de la horde (sauvegarde rechargeable)", () => {
  const s = run(20);
  const h = s.horde, model = h.enemies.find(e => e.kind === "warrior") ?? h.enemies[0];
  assert.ok(model, "au moins un contact");
  let id = Math.max(...h.enemies.map(e => e.id)) + 1;
  while (h.enemies.length < HORDE.cap) h.enemies.push({...model, id: id++, kind: "warrior"});
  if (h.nextId !== undefined) h.nextId = id;
  h.elapsed = h.nextElite - 1 / 120;
  h.nextSpawn = 10 ** 6;
  stepWorld(hadleyHorde, s, {}, 1 / 60);
  assert.ok(h.enemies.length <= HORDE.cap, "plafond dépassé : " + h.enemies.length);
  assert.ok(h.enemies.some(e => e.kind === "elite"), "élite apparue au plafond");
  assert.ok(decodeWorld(encodeWorld(s), hadleyHorde), "sauvegarde rechargeable");
});
