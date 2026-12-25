// v1.43 — casiers à butin, ramassages et passage de mitraillage (bible 179 §6). Valeurs PROVISOIRES.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, addEnemy, fits, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {runCredits} from "./meta.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";
import {BUTIN, BUTIN_GRILLE, BUTIN_KINDS, SIGNAL_ETATS, butinGraine, butinCreer, butinTirage, butinImpact, butinStep, butinContact,
  butinFrappe, butinCredits, butinLignes, butinValide, butinProtege, dessinerButin} from "./survie-butin-v143.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/gameplay-survie.v143.json", import.meta.url), "utf8"));
const quiet = s => { s.nextSpawn = 1e9; return s; };
const survie = (seed = 7, options = {}, mission = "mission_survival") => quiet(create(seed, starterWeapon(mission), mission, undefined, options));
const keep = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const api = log => ({event: (s, t) => log.push(t), heal: (s, n) => { s.p.hp = Math.min(s.p.maxHp, s.p.hp + n); }, hurt: (s, e, n) => { e.hp -= n; if (e.hp <= 0) e.dead = true; }, clearLine: () => true});
const balle = (c, n = 0) => ({x: c.x - 40 - n, y: c.y, vx: 480, vy: 0, damage: 1, life: 30, sourceWeapon: "weapon_m41a"});
const poser = (s, kind) => { const o = {x: s.p.x, y: s.p.y, kind}; s.butin.objets = [o]; s.butin.casiers.length = Math.min(s.butin.casiers.length, BUTIN.lockers - 1); return o; };

test("la grille du module est celle du moteur et le registre reprend les valeurs du code", () => {
  assert.deepEqual({...BUTIN_GRILLE}, {TICK, TILE, COLS, ROWS});
  assert.equal(BUTIN.status, "PROVISOIRE"); assert.equal(BUTIN.visual, "BLOCKOUT");
  for (const [k, v] of Object.entries(data.butin.values)) assert.deepEqual(JSON.parse(JSON.stringify(BUTIN[k])), v, k);
  assert.deepEqual(Object.keys(data.butin.values).sort(), Object.keys(BUTIN).filter(k => !["status", "visual"].includes(k)).sort());
  assert.deepEqual(data.butin.kinds.map(x => x.id), [...BUTIN_KINDS]);
});

test("casiers posés par la graine : déterministes, atteignables, espacés, sans tirage dans le générateur de la partie", () => {
  for (const mission of ["mission_survival", ...FILM_MISSIONS]) for (const seed of [1, 7, 12345]) {
    const s = survie(seed, {}, mission), t = survie(seed, {}, mission), rng = s.rng;
    assert.deepEqual(s.butin, t.butin, mission + " : même graine, mêmes casiers");
    const again = butinCreer(s, fits);
    assert.equal(s.rng, rng, "le générateur de la partie n'est pas consommé");
    assert.deepEqual(again, s.butin);
    assert.equal(s.butin.casiers.length, BUTIN.lockers, mission + " graine " + seed);
    assert.equal(s.butin.rng > 0 && s.butin.rng !== s.rng, true, "générateur dérivé distinct");
    s.butin.casiers.forEach((c, i) => {
      assert.equal(c.hp, BUTIN.lockerHits);
      assert.ok(fits(s.grid, c.x, c.y, BUTIN.lockerHalf + 2), "case dégagée");
      assert.ok(s.nav[Math.floor(c.y / TILE) * COLS + Math.floor(c.x / TILE)] >= BUTIN.nearCells, "atteignable, loin du départ");
      for (const r of [s.exit, s.terminal, ...s.cacheTerminals]) assert.ok(far(r, c) >= BUTIN.clearance);
      for (const o of s.butin.casiers.slice(i + 1)) assert.ok(far(o, c) >= BUTIN.spacing);
    });
  }
  assert.notDeepEqual(survie(1).butin.casiers, survie(2).butin.casiers, "la graine change la pose");
  assert.equal(butinGraine(0) > 0, true);
});

test("hors Survie de 30 minutes : ni casier ni purge", () => {
  for (const mission of ["mission_extract", "mission_salvage", "mission_survival_apc", "mission_survival_endless"]) {
    const s = create(7, "weapon_m41a", mission);
    assert.equal(Object.hasOwn(s, "butin"), false, mission); assert.equal(Object.hasOwn(s, "purge"), false, mission);
  }
});

test("les tirs du joueur forcent un casier en plusieurs impacts, sans arrêter le projectile", () => {
  const s = survie(7), c = {...s.butin.casiers[0]}, n = s.butin.casiers.length, log = [];
  for (let i = 0; i < BUTIN.lockerHits; i++) {
    const b = balle(c), rng = s.rng;
    assert.equal(s.butin.objets.length, 0);
    for (let k = 0; k < 12; k++) { b.x += b.vx / TICK; b.life--; butinImpact(s, b, (_, t) => log.push(t)); }
    assert.equal(b.life > 0, true, "projectile non arrêté");
    assert.equal(s.rng, rng, "aucun tirage dans le générateur de la partie");
    if (i < BUTIN.lockerHits - 1) assert.equal(s.butin.casiers[0].hp, BUTIN.lockerHits - 1 - i, "un seul impact par traversée");
  }
  assert.equal(s.butin.casiers.length, n - 1);
  assert.deepEqual({x: s.butin.objets[0].x, y: s.butin.objets[0].y}, {x: c.x, y: c.y});
  assert.ok(BUTIN_KINDS.includes(s.butin.objets[0].kind));
  assert.match(log.at(-1), /^Casier forcé : /);
});

test("intégration : des projectiles dans la boucle du moteur forcent un casier et laissent un ramassage", () => {
  const s = survie(12345), c = {...s.butin.casiers[0]}, n = s.butin.casiers.length;
  for (let i = 0; i < BUTIN.lockerHits; i++) s.bullets.push(balle(c, i * 30));
  for (let i = 0; i < 40; i++) { keep(s); step(s, {}); }
  assert.equal(s.butin.casiers.length, n - 1);
  assert.equal(s.butin.objets.length, 1);
  assert.ok(s.events.some(e => e.text.startsWith("Casier forcé : ")));
  const back = restoreRun(serializeRun(s));
  assert.equal(serializeRun(back), serializeRun(s), "relecture à l'identique");
});

test("table de butin : quatre ramassages, signal rare et jamais deux fois par partie", () => {
  const vus = Object.fromEntries(BUTIN_KINDS.map(k => [k, 0]));
  let total = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const k = {rng: butinGraine(seed), signal: "aucun"};
    let signaux = 0;
    for (let i = 0; i < BUTIN.lockers; i++) { const kind = butinTirage(k); vus[kind]++; total++; if (kind === "signal") { signaux++; k.signal = "sol"; } }
    assert.ok(signaux <= 1, "graine " + seed + " : un signal au plus");
  }
  for (const k of BUTIN_KINDS) assert.ok(vus[k] > 0, k + " sort");
  assert.ok(vus.signal / total < .08, "le signal reste rare");
  assert.ok(vus.soin > vus.signal && vus.plaque > vus.signal && vus.balise > vus.signal);
  for (const etat of ["sol", "annonce", "fait"]) {
    const k = {rng: 99, signal: etat};
    for (let i = 0; i < 500; i++) assert.notEqual(butinTirage(k), "signal");
  }
});

test("trousse de soins : soigne un Marine blessé, reste au sol à pleine santé", () => {
  const s = survie(7), log = [];
  poser(s, "soin");
  butinStep(s, api(log));
  assert.equal(s.butin.objets.length, 1, "pleine santé : laissée");
  s.p.hp = 40; butinStep(s, api(log));
  assert.equal(s.p.hp, 40 + BUTIN.heal); assert.equal(s.butin.objets.length, 0);
  const t = survie(7); poser(t, "soin"); t.p.hp = 40; step(t, {});
  assert.ok(t.p.hp >= 40 + BUTIN.heal - 1 && t.butin.objets.length === 0, "soin par le moteur");
});

test("balise de collecte : aspire toute l'expérience au sol, même hors de vue", () => {
  const s = survie(7), log = [];
  poser(s, "balise");
  butinStep(s, api(log));
  assert.equal(s.butin.objets.length, 1, "rien au sol : la balise attend");
  s.drops.push({x: 40, y: 40, xp: 2}, {x: COLS * TILE - 40, y: ROWS * TILE - 40, xp: 3.5});
  const xp = s.p.xp; butinStep(s, api(log));
  assert.equal(s.p.xp, xp + 5.5); assert.equal(s.drops.length, 0); assert.equal(s.butin.objets.length, 0);
});

test("plaque d'identité : crédits ajoutés au bilan", () => {
  const s = survie(7), avant = runCredits(s);
  poser(s, "plaque"); step(s, {});
  assert.equal(s.butin.credits, BUTIN.tagCredits); assert.equal(butinCredits(s), BUTIN.tagCredits);
  assert.equal(runCredits(s), avant + BUTIN.tagCredits);
  s.state = "dead"; assert.equal(runCredits(s) >= BUTIN.tagCredits, true, "la mort conserve les crédits");
  assert.deepEqual(butinLignes(s)[0], ["Plaques d’identité", "1 (" + BUTIN.tagCredits + " crédits)"]);
  assert.equal(butinCredits(create(7, "weapon_m41a", "mission_extract")), 0);
});

test("signal de mitraillage : annoncé, élimine les ennemis ordinaires à l'écran, épargne élites et chefs, une fois par partie", () => {
  const s = survie(7), p = s.p;
  poser(s, "signal"); s.butin.signal = "sol";
  const pres = [];
  for (const [dx, dy] of [[60, 0], [-60, 0], [0, 60], [0, -60]]) if (fits(s.grid, p.x + dx, p.y + dy, 12)) { addEnemy(s, "warrior", p.x + dx, p.y + dy); pres.push(s.enemies.at(-1)); }
  assert.ok(pres.length >= 2);
  addEnemy(s, "elite", p.x, p.y); const elite = s.enemies.at(-1); elite.x = p.x + 100; elite.hp = 400; elite.finalElite = false;
  addEnemy(s, "elite", p.x, p.y); const chef = s.enemies.at(-1); chef.x = p.x + 120; chef.hp = 900;
  addEnemy(s, "warrior", p.x, p.y); const loin = s.enemies.at(-1); loin.x = p.x + BUTIN.strikeHalfWidth + 400;
  assert.equal(butinProtege(elite) && butinProtege(chef) && !butinProtege(loin), true);
  const log = [], a = api(log), kills = s.kills;
  butinStep(s, a);
  assert.equal(s.butin.signal, "annonce"); assert.equal(s.butin.frappeAt, s.tick + BUTIN.strikeDelayTicks);
  assert.match(log.at(-1), /^Signal de mitraillage transmis/);
  assert.ok(restoreRun(serializeRun(s)).butin.signal === "annonce", "annonce sauvegardée");
  s.tick += BUTIN.strikeDelayTicks - 1; butinStep(s, a);
  assert.equal(pres.every(e => !e.dead), true, "rien avant la fin de l'annonce");
  s.tick++; butinStep(s, a);
  assert.equal(pres.every(e => e.dead), true, "ordinaires éliminés"); assert.equal(s.enemies.some(e => e.dead), false);
  assert.equal(elite.hp, 200); assert.equal(chef.hp, 450); assert.equal(!elite.dead && !chef.dead, true);
  assert.equal(loin.dead, undefined, "hors écran : intact"); assert.ok(loin.hp > 0);
  assert.equal(s.butin.signal, "fait");
  assert.match(log.at(-1), /^Passage de mitraillage : \d+ contacts éliminés, 2 élite/);
  assert.equal(butinLignes(s)[1][1], "utilisé");
  // Une élite à 1 PV n'en meurt pas ; un second signal ne peut plus sortir ni s'activer.
  elite.hp = 1; butinFrappe(s, a); assert.equal(elite.hp, 1);
  for (let i = 0; i < 300; i++) assert.notEqual(butinTirage(s.butin), "signal");
  s.butin.objets = [{x: p.x, y: p.y, kind: "signal"}]; butinStep(s, a);
  assert.equal(s.butin.signal, "fait"); assert.equal(s.butin.objets.length, 1, "signal étranger ignoré");
  assert.equal(s.kills, kills, "interface factice : le moteur n'a pas compté");
});

test("mitraillage par le moteur : les éliminations passent par les règles de mort habituelles", () => {
  const s = survie(7), p = s.p;
  poser(s, "signal"); s.butin.signal = "sol";
  step(s, {});
  assert.equal(s.butin.signal, "annonce");
  for (let i = 0; i < BUTIN.strikeDelayTicks - 2; i++) { keep(s); step(s, {}); }
  s.enemies.length = 0;
  const libres = [];
  for (let dx = -300; dx <= 300 && libres.length < 2; dx += 40) for (const dy of [-80, 0, 80]) if (libres.length < 2 && Math.hypot(dx, dy) > 70 && fits(s.grid, p.x + dx, p.y + dy, 18)) libres.push({x: p.x + dx, y: p.y + dy});
  assert.equal(libres.length, 2);
  addEnemy(s, "warrior", libres[0].x, libres[0].y); const w = s.enemies.at(-1);
  addEnemy(s, "elite", libres[1].x, libres[1].y); const e = s.enemies.at(-1); e.hp = 600; e.finalElite = false;
  const kills = s.kills;
  for (let i = 0; i < 4 && s.butin.signal !== "fait"; i++) { keep(s); step(s, {}); }
  assert.equal(s.butin.signal, "fait");
  assert.equal(s.kills, kills + 1); assert.equal(w.dead, true); assert.equal(s.enemies.some(x => x.dead), false, "aucun mort laissé dans la liste");
  assert.ok(e.hp > 0 && e.hp <= 300 && !e.dead);
  keep(s);
  const back = restoreRun(serializeRun(s));
  assert.equal(serializeRun(back), serializeRun(s));
});

test("sauvegarde : état sérialisé et validé ; ancienne sauvegarde sans cet état lisible ; états incohérents refusés", () => {
  const s = survie(7);
  for (let i = 0; i < 5; i++) step(s, {});
  const raw = serializeRun(s), back = restoreRun(raw);
  assert.deepEqual(back.butin, s.butin); assert.deepEqual(back.purge, s.purge);
  const doc = JSON.parse(raw); delete doc.run.butin; delete doc.run.purge;
  const ancien = restoreRun(JSON.stringify(doc));
  assert.deepEqual(ancien.butin, {rng: butinGraine(7), casiers: [], objets: [], credits: 0, signal: "aucun", frappeAt: 0}, "état vide");
  assert.deepEqual(ancien.purge, {etat: "sans", at: 0});
  assert.equal(serializeRun(restoreRun(serializeRun(ancien))), serializeRun(ancien), "réenregistrement stable");
  for (let i = 0; i < 30; i++) { keep(ancien); step(ancien, {}); }
  assert.equal(ancien.tick, s.tick + 30, "l'ancienne partie continue");
  const refuse = change => { const d = JSON.parse(raw); change(d.run.butin, d.run); assert.throws(() => restoreRun(JSON.stringify(d)), /butin ou purge/); };
  refuse(k => { k.credits = 5; });
  refuse(k => { k.credits = BUTIN.tagCredits; });
  refuse(k => { k.objets = [{x: 100, y: 100, kind: "signal"}]; k.casiers.pop(); });
  refuse(k => { k.objets = [{x: 100, y: 100, kind: "or"}]; k.casiers.pop(); });
  refuse(k => { k.casiers[0].hp = 0; });
  refuse(k => { k.casiers.push({x: 100, y: 100, hp: 1}); });
  refuse(k => { k.signal = "fait"; });
  refuse(k => { k.signal = "annonce"; k.frappeAt = 1e7; });
  refuse(k => { k.rng = 0; });
  refuse(k => { k.extra = 1; });
  refuse((k, run) => { run.butin = null; });
  { const d = JSON.parse(serializeRun(create(7, "weapon_m41a", "mission_extract"))); d.run.butin = s.butin; assert.throws(() => restoreRun(JSON.stringify(d)), /butin ou purge/); }
  assert.equal(butinValide({missionId: "mission_extract", butin: s.butin, tick: 0}), false, "hors Survie de 30 minutes");
  assert.equal(butinValide({missionId: "mission_extract"}), true); assert.equal(butinValide({missionId: "mission_survival"}), false);
  assert.deepEqual([...SIGNAL_ETATS], ["aucun", "sol", "annonce", "fait"]);
});

test("vue BLOCKOUT : le tracé n'utilise que des formes simples et ne lève pas d'erreur", () => {
  const appels = [], ctx = new Proxy({}, {get: (o, k) => k in o ? o[k] : (...a) => { appels.push(k); }, set: (o, k, v) => { o[k] = v; return true; }});
  const s = survie(7);
  s.butin.objets = BUTIN_KINDS.map((kind, i) => ({x: 100 + i * 30, y: 100, kind}));
  s.butin.casiers.length = 4; s.butin.casiers[0].hp = 1;
  for (const [signal, at] of [["sol", 0], ["annonce", s.tick + 60], ["fait", s.tick]]) { s.butin.signal = signal; s.butin.frappeAt = at; dessinerButin(ctx, s); }
  assert.ok(appels.includes("fillRect") && appels.includes("arc") && appels.includes("strokeRect"));
  assert.equal(appels.includes("drawImage"), false, "aucune image");
  dessinerButin(ctx, create(7, "weapon_m41a", "mission_extract"));
});

test("ouverture au contact : le joueur qui passe sur un casier l'ouvre, comme une caisse ; un mur l'en empêche", () => {
  assert.equal(BUTIN.contactOpen, true); assert.equal(data.butin.values.contactOpen, true);
  const s = survie(7), c = {...s.butin.casiers[0]}, n = s.butin.casiers.length, log = [], rng = s.rng;
  butinContact(s, api(log));
  assert.equal(s.butin.casiers.length, n, "hors de portée : rien ne s'ouvre");
  s.p.x = c.x + BUTIN.reach + s.p.r - 1; s.p.y = c.y;
  butinContact(s, {...api(log), clearLine: () => false});
  assert.equal(s.butin.casiers.length, n, "un mur entre le joueur et le casier bloque l'ouverture");
  butinContact(s, api(log));
  assert.equal(s.butin.casiers.length, n - 1);
  assert.deepEqual({x: s.butin.objets[0].x, y: s.butin.objets[0].y}, {x: c.x, y: c.y});
  assert.match(log.at(-1), /^Casier ouvert : /);
  assert.equal(s.rng, rng, "aucun tirage dans le générateur de la partie");
  assert.ok(butinValide(JSON.parse(JSON.stringify(s))), "état valide après ouverture");
});

test("intégration : marcher sur un casier dans la boucle du moteur l'ouvre, et les tirs l'entament toujours", () => {
  const s = survie(12345), c = {...s.butin.casiers[0]}, n = s.butin.casiers.length;
  s.bullets.push(balle(c));
  for (let i = 0; i < 20; i++) { keep(s); step(s, {}); }
  assert.equal(s.butin.casiers[0].hp, BUTIN.lockerHits - 1, "ouverture par projectiles conservée");
  s.p.x = c.x; s.p.y = c.y; s.p.hp = s.p.maxHp;
  step(s, {});
  assert.equal(s.butin.casiers.length, n - 1);
  assert.ok(s.events.some(e => e.text.startsWith("Casier ouvert : ")));
  const back = restoreRun(serializeRun(s));
  assert.equal(serializeRun(back), serializeRun(s), "relecture à l'identique");
});
