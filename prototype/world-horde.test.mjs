// v1.24 (BL-COH-06a / BL-COH-03) : Expédition de survie dans le moteur de monde ouvert.
import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld, stepWorld, decodeWorld, encodeWorld, interact} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde, chooseHorde, hordeNeeded, HORDE, HORDE_UPGRADES, hordeCooldown, hordeDamage, validHorde} from "./world-horde.mjs";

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

test("horde : à 15:00 la plateforme demande l’appel puis 30 secondes de défense à pied", () => {
  const s = beginWorld(hadleyHorde), ex = hadleyHorde.extraction;
  Object.assign(s.player, {x: ex.x, y: ex.y});
  s.zone = ex.zone;
  stepWorld(hadleyHorde, s, {}, 1 / 60);
  assert.equal(s.result, "playing");
  interact(hadleyHorde, s);
  assert.equal(s.result, "playing", "la touche E ne termine pas une horde");
  s.horde.elapsed = HORDE.duration;
  s.horde.enemies = [];
  s.horde.nextSpawn=s.horde.nextElite=1e6;
  stepWorld(hadleyHorde, s, {}, 1 / 60);
  assert.equal(s.result, "playing");
  assert.equal(s.horde.hold,0);
  interact(hadleyHorde,s);
  for(let n=0;n<1799;n++)stepWorld(hadleyHorde,s,{},1/60);
  assert.equal(s.result,"playing");
  assert.ok(s.horde.hold>29.98);
  stepWorld(hadleyHorde,s,{},1/60);
  assert.equal(s.result, "complete");
  assert.equal(s.horde.hold,30);
  assert.ok(decodeWorld(encodeWorld(s),hadleyHorde));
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

test("v1.32 : une horde franchit deux heures, se reprend et continue exactement au-delà de 7 300 secondes", () => {
  const s=beginWorld(hadleyHorde),ex=hadleyHorde.extraction,v=s.vehicles[0];
  // The APC is a legitimate invulnerable-to-contact fixture: real spawning, movement and
  // elite schedules keep running, without a healing loop or an accidental pad extraction.
  for(const e of s.enemies)e.hp=0;
  s.seat=0;
  Object.assign(v,{zone:ex.zone,x:ex.x+100,y:ex.y,speed:0});
  s.zone=ex.zone;
  Object.assign(s.player,{x:v.x,y:v.y});
  s.time=s.horde.elapsed=7199.9;
  s.tick=431994;
  s.horde.nextSpawn=.05;
  s.horde.nextElite=7200.2;
  for(let i=0;i<30;i++)stepWorld(hadleyHorde,s,{},1/60);
  assert.ok(s.horde.elapsed>7200);
  assert.equal(s.result,"playing");
  const restored=decodeWorld(encodeWorld(s),hadleyHorde);
  assert.ok(restored,"a finite clock above the old two-hour ceiling reloads");
  // Replay the next 101 seconds at the engine's supported 20 Hz maximum step.
  for(let i=0;i<2020;i++){
    stepWorld(hadleyHorde,s,{},.05);
    stepWorld(hadleyHorde,restored,{},.05);
  }
  assert.ok(s.horde.elapsed>7300);
  assert.equal(s.result,"playing");
  assert.ok(s.horde.enemies.length>0&&s.horde.enemies.length<=HORDE.cap,"the real director stays active and bounded");
  assert.ok(s.horde.enemies.some(e=>e.kind==="elite"),"the scheduled elite also survives the clock boundary");
  assert.equal(encodeWorld(restored),encodeWorld(s),"resumed simulation retains the RNG stream, enemies, timers and actor state");
  const again=decodeWorld(encodeWorld(restored),hadleyHorde);
  assert.ok(again,"the later clock remains reloadable too");
  stepWorld(hadleyHorde,restored,{},1/60);
  stepWorld(hadleyHorde,again,{},1/60);
  assert.equal(encodeWorld(again),encodeWorld(restored));
});

test("v1.32 : horloges non finies ou négatives refusées ; anciennes Explorations sans horde préservées", () => {
  const zones=hadleyHorde.zones.map(z=>z.id),h=beginWorld(hadleyHorde).horde;
  for(const elapsed of [-.01,NaN,Infinity,-Infinity]){
    assert.equal(validHorde({...h,elapsed},zones),false,"elapsed="+elapsed);
    const saved=JSON.parse(encodeWorld(beginWorld(hadleyHorde)));
    saved.horde.elapsed=elapsed;
    assert.equal(decodeWorld(JSON.stringify(saved),hadleyHorde),null);
  }
  const overflow=encodeWorld(beginWorld(hadleyHorde)).replace('"horde":{"elapsed":0','"horde":{"elapsed":1e309');
  assert.equal(decodeWorld(overflow,hadleyHorde),null,"valid JSON with numeric overflow is rejected");
  const classic=beginWorld(hadley);
  const legacy=JSON.parse(encodeWorld(classic));
  delete legacy.trackerOn;
  const restored=decodeWorld(JSON.stringify(legacy),hadley);
  assert.ok(restored);
  assert.equal(restored.trackerOn,false);
  assert.equal(Object.hasOwn(restored,"horde"),false);
  assert.deepEqual(restored.enemies,classic.enemies,"authored exploration contacts retain their old array identities");
  const injected=JSON.parse(JSON.stringify(legacy));
  injected.horde=h;
  assert.equal(decodeWorld(JSON.stringify(injected),hadley),null,"an Exploration save cannot acquire horde rules");
});
