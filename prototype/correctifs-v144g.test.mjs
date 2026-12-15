// v1.44 — Correctifs des défauts relevés en navigateur (bible 180 §7, bible 181 §9 et §11) : élites des cartes
// sans fin sur un plan non 64, conduite de vapeur percée par un tir réel, effectif des vagues (D1), libellés (D5, D9).
import test from "node:test";
import assert from "node:assert/strict";
import {create, step, addEnemy, enemyCap, rebuildNav, restoreGrid, TILE, TICK} from "./core.mjs";
import {starterWeapon} from "./survival.mjs";
import {colonnesDe, GRILLES_SURVIES} from "./grille-v144.mjs";
import {caseDe, carteDeMission, ouvrirSansFin, avancerSansFin} from "./cartes-sans-fin-v142.mjs";
import {TERRAIN, traveeDe} from "./terrain-v144.mjs";
import {VAGUES_REPLI_V144, declencherVague, effectifVague} from "./survie-evenements-v143.mjs";
import {RANG_REFUS, toucheOrdre, libelleBouton} from "./survie-v143-panel.mjs";

const milieu = (x, y) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const tenir = s => { s.p.hp = s.p.maxHp; s.p.invuln = 10; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };

test("A — élites des cartes sans fin : la navigation est lue à la largeur réelle du plan (LV-223, 112 colonnes)", () => {
  const m = "mission_survival_p12", C = GRILLES_SURVIES[m].COLS;
  assert.notEqual(C, 64);
  const champ = new Int16Array(C * GRILLES_SURVIES[m].ROWS);
  assert.equal(caseDe(milieu(70, 3), champ), 3 * C + 70, "indice à 112 colonnes, et non à 64");
  let poses = 0;
  for (const seed of [3, 7, 11, 19]) {
    const s = create(seed, starterWeapon(m), m, undefined, {quartiersSurvies: true});
    const seance = ouvrirSansFin(s, carteDeMission(m));
    assert.equal(colonnesDe(s.grid), C);
    // Quartiers ouverts : au départ, aucun point de pose n'est à plus de 330 px dans le seul premier quartier.
    s.quartiers.ouverts = s.quartiers.ouverts.map(() => true); restoreGrid(s);
    seance.prochaineElite = 0;
    for (let i = 0; i < 120 && !s.enemies.some(e => e.type === "elite"); i++) { tenir(s); avancerSansFin(seance, {}, step); }
    for (const e of s.enemies.filter(e => e.type === "elite")) {
      poses++;
      assert.ok(s.navLarge[Math.floor(e.y / TILE) * C + Math.floor(e.x / TILE)] >= 0, "élite posée sur une case joignable, graine " + seed);
    }
  }
  assert.ok(poses > 0, "au moins une élite posée");
});

test("B — conduite de vapeur de Hadley : un tir réel qui longe la coursive la perce, sur chacune des trois rangées", () => {
  let essais = 0;
  for (const seed of [12345, 7]) {
    const modele = create(seed, starterWeapon("mission_survival"), "mission_survival", undefined, {terrain: true, quartiers: true});
    assert.equal(colonnesDe(modele.grid), 128);
    assert.ok(modele.terrain.conduites.length > 0, "conduites posées");
    modele.terrain.conduites.forEach((c, n) => {
      for (const rang of [0, 1, 2]) {
        const s = create(seed, starterWeapon("mission_survival"), "mission_survival", undefined, {terrain: true, quartiers: true});
        for (const q of s.terrain.quartiers) q.ouvert = true;
        s.quartiers.ouverts = s.quartiers.ouverts.map(() => true); restoreGrid(s);
        assert.equal(traveeDe(s.grid, c), TERRAIN.conduiteTravee, "la conduite traverse la coursive");
        // Joueur et cible aux deux bouts de la coursive, sur la rangée voulue ; l'arme de départ tire seule.
        const ax = c.dy ? 1 : 0, ay = c.dx ? 1 : 0, bx = c.x + c.dx * rang, by = c.y + c.dy * rang;
        const pj = milieu(bx - ax * 3, by - ay * 3), pe = milieu(bx + ax * 3, by + ay * 3);
        s.enemies.length = 0; Object.assign(s.p, pj); rebuildNav(s);
        const e = addEnemy(s, "warrior", pe.x, pe.y);
        assert.ok(e, "cible posée");
        e.hp = 1e7; e.speed = 0;
        const k = s.terrain.conduites[n];
        for (let i = 0; i < 300 && !k.jusqua; i++) { tenir(s); s.nextSpawn = 1e9; Object.assign(s.p, pj); e.x = pe.x; e.y = pe.y; step(s, {}); }
        essais++;
        assert.ok(k.jusqua > 0, "conduite (" + c.x + "," + c.y + ") percée, rangée " + rang + ", graine " + seed);
        assert.ok(s.events.some(v => /Conduite percée/.test(v.text)) || k.jusqua > 0);
      }
    });
  }
  assert.ok(essais >= 6);
});

test("B — un tir qui passe hors de la travée de la conduite ne la perce pas", () => {
  const s = create(12345, starterWeapon("mission_survival"), "mission_survival", undefined, {terrain: true, quartiers: true});
  for (const q of s.terrain.quartiers) q.ouvert = true;
  s.quartiers.ouverts = s.quartiers.ouverts.map(() => true); restoreGrid(s);
  const c = s.terrain.conduites[0], ax = c.dy ? 1 : 0, ay = c.dx ? 1 : 0, loin = milieu(c.x + ax * 2, c.y + ay * 2);
  s.enemies.length = 0; s.p.reload = 1e9; s.p.ammo = 0;
  // Tir parallèle au jet, deux cases plus loin le long de la coursive : il ne croise pas la conduite.
  s.bullets.push({x: loin.x, y: loin.y, vx: c.dx * 480, vy: c.dy * 480, damage: 1, life: 20});
  for (let i = 0; i < 20; i++) { tenir(s); s.nextSpawn = 1e9; s.p.reload = 1e9; step(s, {}); }
  assert.equal(c.jusqua, 0);
});

test("C (D1) — vagues : effectif posé sur carte vide, plan ancien et plan en quartiers, à 22:00", () => {
  const mesure = options => {
    let poses = 0, voulus = 0;
    for (let seed = 1; seed <= 6; seed++) for (const type of ["encerclement", "ruee"]) for (const cap of [0, 2, 4, 6]) {
      const s = create(seed, starterWeapon("mission_survival"), "mission_survival", undefined, options);
      if (s.quartiers) { s.quartiers.ouverts = s.quartiers.ouverts.map(() => true); for (const q of s.terrain.quartiers) q.ouvert = true; restoreGrid(s); }
      const C = colonnesDe(s.grid), libres = [];
      for (let i = 0; i < s.grid.length; i++) if (s.nav[i] >= 0) libres.push(i);
      const i = libres[(seed * 7919 + cap * 131) % libres.length];
      s.p.x = (i % C + .5) * TILE; s.p.y = (Math.floor(i / C) + .5) * TILE; rebuildNav(s);
      s.enemies.length = 0; s.tick = 22 * 60 * TICK;
      const libre = (x, y, t) => { const e = addEnemy(s, t, x, y); if (!e) return false; s.enemies.pop(); s.nextId--; return s.nav[Math.floor(y / TILE) * C + Math.floor(x / TILE)] >= 0; };
      poses += declencherVague(s, {type, at: 0, cap}, {addEnemy, plafond: enemyCap(s.missionId), libre});
      voulus += effectifVague(s, type);
      for (const e of s.enemies) assert.ok(Math.hypot(e.x - s.p.x, e.y - s.p.y) >= VAGUES_REPLI_V144.distanceMin, "jamais au contact du joueur");
    }
    return poses / voulus;
  };
  // Avant le correctif (mesure sur 20 graines) : 66 % sur l'ancien plan, 84 % sur le plan en quartiers.
  const ancien = mesure({evenementsV143: true}), quartiers = mesure({evenementsV143: true, quartiers: true, terrain: true});
  assert.ok(ancien >= .8, "ancien plan : " + ancien.toFixed(2));
  assert.ok(quartiers >= .9, "plan en quartiers : " + quartiers.toFixed(2));
});

test("C (D1) — le plafond d'ennemis reste la borne : à une place du plafond, la vague ne pose rien", () => {
  const s = {missionId: "mission_survival", tick: 28 * 60 * TICK, seed: 7, p: {x: 1000, y: 1000}, events: [], v143: null,
    enemies: Array.from({length: 259}, () => ({type: "warrior", x: 0, y: 0}))};
  const api = {plafond: 260, libre: () => true, addEnemy: (p, type, x, y) => { const e = {type, x, y}; p.enemies.push(e); return e; }};
  assert.equal(declencherVague(s, {type: "ruee", at: 0, cap: 0}, api), 0);
  assert.equal(s.enemies.length, 259);
});

test("D9 — ordres : le refus porte la touche X, aucun chiffre ne le choisit", () => {
  assert.equal(RANG_REFUS, "X");
  assert.equal(libelleBouton(RANG_REFUS, "Refuser"), "X · Refuser");
  assert.equal(libelleBouton(1, "Ordre"), "1 · Ordre");
  assert.ok(toucheOrdre("1") && toucheOrdre("2") && !toucheOrdre("x"));
});
