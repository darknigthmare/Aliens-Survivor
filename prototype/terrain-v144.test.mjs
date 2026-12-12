// v1.44 — Terrain utilisable (bible 181 §5, décision 59). Valeurs PROVISOIRES ; visuel BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, addEnemy, rebuildNav, restoreGrid, deploy, sceneOf, floor, TICK, TILE, COLS, ROWS} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {starterWeapon} from "./survival.mjs";
import {TERRAIN, TERRAIN_GRILLE, TERRAIN_BORNES, GRAMMAIRES, terrainAdmis, activerTerrain, terrainParDefaut, terrainGraine, parcours,
  terrainDescripteurRefus, terrainDepuisGrille, terrainCreer, boucheSoudee, terrainObscurite, terrainOuvrirQuartier, terrainApproche,
  scellementRefus, soudureRefus, terrainCible, terrainMort, terrainValide, activerTerrainVue, terrainEntree, dessinerTerrain, dessinerTerrainEcran} from "./terrain-v144.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/level-terrain.v144.json", import.meta.url), "utf8"));
const T = TERRAIN;
const milieu = (x, y) => ({x: (x + .5) * TILE, y: (y + .5) * TILE});
const idx = (x, y) => y * COLS + x;
const journal = s => s.events.map(e => e.text).join(" | ");
const toile = () => new Proxy({}, {get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; }});
const survie = (seed = 7, options = {terrain: true}, mission = "mission_survival") => create(seed, starterWeapon(mission), mission, undefined, options);
// Tient la partie en vie, sans tir du joueur ni horde, pour isoler le terrain.
const tenir = s => { s.nextSpawn = 1e9; s.p.hp = s.p.maxHp; s.p.invuln = 0; s.p.reload = 1e9; s.p.ammo = 0; if (s.state === "upgrade") { s.state = "run"; s.offers = []; } };
const avancer = (s, n, input = {}) => { for (let i = 0; i < n; i++) { tenir(s); step(s, input); } };
const geste = s => { tenir(s); step(s, {terrain: true}); };
const placer = (s, x, y) => { Object.assign(s.p, milieu(x, y)); rebuildNav(s); };
const ennemi = (s, x, y, hp = 1e6) => { const e = addEnemy(s, "warrior", milieu(x, y).x, milieu(x, y).y); assert.ok(e, "ennemi posé"); e.hp = hp; return e; };

// Arène de test, indépendante de tout plan : une salle (5..9, 5..9), deux portes, une boucle vers l'est.
//   porte A (10,7) -> couloir y=7 jusqu'à x=20 ; porte B (7,10) -> couloir x=7 jusqu'à y=15, puis y=15 et x=20.
// Quartiers : noyau (ouest, bloc), « usine » (est, dédale, éteint), « nid » (bas, ruche).
function descripteur(plus = {}) {
  return {
    quartiers: [
      {id: "noyau", grammaire: "bloc", cases: [0, 0, 14, 12], eteint: false, ouvert: true},
      {id: "usine", grammaire: "dedale", cases: [14, 0, 20, 12], eteint: true, ouvert: true},
      {id: "nid", grammaire: "ruche", cases: [0, 12, 34, 10], eteint: true, ouvert: false}
    ],
    portes: [{x: 10, y: 7, axe: "v", quartier: "noyau"}, {x: 7, y: 10, axe: "h", quartier: "noyau"}],
    bouches: [{x: 5, y: 5, quartier: "noyau"}, {x: 9, y: 5, quartier: "noyau"}, {x: 18, y: 7, quartier: "usine"}],
    cuves: [{x: 13, y: 7, quartier: "noyau"}],
    conduites: [{x: 16, y: 7, dx: 1, dy: 0, quartier: "usine"}],
    generateurs: [{x: 19, y: 7, quartier: "usine"}],
    appuis: [{id: "atelier", nom: "Atelier", x: 14, y: 5, w: 7, h: 5, socle: [15, 7], quartier: "usine"},
      {id: "armurerie", nom: "Armurerie", x: 5, y: 5, w: 5, h: 5, socle: [6, 6], quartier: "noyau"}],
    ...plus
  };
}
function arene(plus = {}, sortie = [20, 11]) {
  const s = create(7, "weapon_m41a", "mission_survival");
  const g = new Uint8Array(COLS * ROWS), creuser = (x, y, w, h) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[idx(i, j)] = 1; };
  creuser(5, 5, 5, 5); creuser(10, 7, 11, 1); creuser(7, 10, 1, 6); creuser(7, 15, 14, 1); creuser(20, 7, 1, 9);
  s.grid = g; s.exit = milieu(...sortie); s.terminal = {...milieu(5, 9), activated: false}; s.cacheTerminals = []; s.butin.casiers = []; s.crates = [];
  Object.assign(s.p, milieu(7, 7));
  s.terrain = terrainCreer(s, {terrain: descripteur(plus)});
  rebuildNav(s); tenir(s);
  return s;
}
const porteA = s => s.terrain.portes[0], porteB = s => s.terrain.portes[1];

test("le registre reprend les valeurs du code ; statuts PROVISOIRE et BLOCKOUT ; grille du moteur", () => {
  assert.equal(T.status, "PROVISOIRE"); assert.equal(T.visual, "BLOCKOUT");
  const valeurs = Object.assign({}, ...data.elements.map(e => e.values), data.derive.values);
  assert.deepEqual(valeurs, Object.fromEntries(Object.entries(T).filter(([k]) => !["status", "visual"].includes(k))));
  assert.deepEqual({...TERRAIN_GRILLE}, {TICK, TILE, COLS, ROWS});
  assert.deepEqual(data.grammaires, [...GRAMMAIRES]);
  assert.deepEqual(data.bornes, {...TERRAIN_BORNES});
  assert.equal(data.elements.length, 8);
  for (const e of data.elements) { assert.equal(e.status, "PROVISOIRE"); assert.equal(e.visual_status, "BLOCKOUT"); }
});

test("activation explicite : sans l'option, aucune partie ne change (parties de référence)", () => {
  assert.equal(terrainParDefaut(), null);
  for (const seed of [7, 12345, 99]) {
    const a = survie(seed, {}), b = survie(seed, {terrain: false}), c = survie(seed);
    assert.equal(a.terrain, null); assert.equal(b.terrain, null); assert.ok(c.terrain);
    assert.equal(c.rng, a.rng, "la création du terrain ne tire pas dans le générateur de la partie");
    assert.equal(snapshot(c), snapshot(a));
    // Module actif mais non utilisé : 600 pas, horde et tirs compris, la partie reste identique.
    for (let i = 0; i < 600; i++) { step(a, {}); step(c, {}); }
    assert.equal(c.tick, 600);
    assert.equal(snapshot(c), snapshot(a), "graine " + seed);
    assert.equal(c.rng, a.rng);
    assert.deepEqual(c.grid, a.grid);
  }
  // Contrats exclus : convoi, Extraction, défi quotidien.
  for (const m of ["mission_survival_apc", "mission_extract"]) assert.equal(create(7, "weapon_m41a", m, undefined, {terrain: true}).terrain, null, m);
  assert.equal(survie(7, {terrain: true, rules: {directives: [], alert: 0, daily: "2026-12-12"}}).terrain, null);
  assert.ok(terrainAdmis("mission_survival") && FILM_MISSIONS.every(m => terrainAdmis(m)) && !terrainAdmis("mission_survival_endless"));
  for (const m of FILM_MISSIONS) assert.ok(survie(3, {terrain: true}, m).terrain, m);
  // Réglage posé par la vue : vrai, ou une fonction qui fournit le descripteur d'un plan.
  try {
    activerTerrain(true); assert.ok(survie(7, {}).terrain); assert.equal(survie(7, {terrain: false}).terrain, null);
    activerTerrain(s => terrainDepuisGrille(s)); assert.deepEqual(survie(7, {}).terrain.bouches, []);
    activerTerrain("oui"); assert.equal(terrainParDefaut(), null);
  } finally { activerTerrain(null); }
  assert.equal(survie(7, {}).terrain, null);
});

test("descripteur : forme stricte, éléments au sol, règles de grammaire", () => {
  const s = arene();
  assert.equal(terrainDescripteurRefus(descripteur(), s.grid), null);
  const refus = plus => terrainDescripteurRefus(descripteur(plus), s.grid);
  assert.ok(refus({quartiers: []}));
  assert.ok(refus({quartiers: [{id: "noyau", grammaire: "jardin", cases: [0, 0, 14, 12], eteint: false, ouvert: true}]}));
  assert.ok(refus({quartiers: [{id: "noyau", grammaire: "bloc", cases: [60, 0, 14, 12], eteint: false, ouvert: true}]}));
  assert.ok(refus({portes: [{x: 10, y: 7, axe: "d", quartier: "noyau"}]}));
  assert.ok(refus({portes: [{x: 10, y: 7, axe: "v", quartier: "ailleurs"}]}));
  assert.match(refus({cuves: [{x: 2, y: 2, quartier: "noyau"}]}), /hors sol/);
  assert.ok(refus({cuves: [{x: 13, y: 7, quartier: "noyau"}, {x: 13, y: 7, quartier: "noyau"}]}));
  assert.ok(refus({conduites: [{x: 16, y: 7, dx: 1, dy: 1, quartier: "usine"}]}));
  assert.match(refus({appuis: [{id: "a", nom: "A", x: 5, y: 5, w: 5, h: 5, socle: [1, 1], quartier: "noyau"}]}), /socle hors sol/);
  assert.ok(terrainDescripteurRefus({...descripteur(), extra: 1}));
  assert.throws(() => terrainCreer(s, {terrain: descripteur({cuves: [{x: 2, y: 2, quartier: "noyau"}]})}), /Descripteur de terrain invalide/);
  // Vapeur hors dédale et générateur de ruche : écartés à la création. Le noyau n'est jamais éteint.
  const d = descripteur({conduites: [{x: 16, y: 7, dx: 1, dy: 0, quartier: "usine"}, {x: 12, y: 7, dx: 1, dy: 0, quartier: "noyau"}],
    generateurs: [{x: 19, y: 7, quartier: "usine"}, {x: 7, y: 13, quartier: "nid"}]});
  d.quartiers[0].eteint = true;
  const k = terrainCreer(s, {terrain: d});
  assert.deepEqual(k.conduites.map(c => c.quartier), ["usine"]);
  assert.deepEqual(k.generateurs.map(g => g.quartier), ["usine"]);
  assert.equal(k.quartiers[0].eteint, false);
  assert.equal(d.quartiers[0].eteint, true, "le descripteur fourni n'est pas modifié");
});

test("terrainDepuisGrille : descripteur modeste, déterministe, sans tirage dans la partie", () => {
  for (const m of ["mission_survival", ...FILM_MISSIONS]) for (const seed of [1, 7, 12345]) {
    const s = survie(seed, {}, m), rng = s.rng, sources = {bouches: sceneOf(s).vents, sas: sceneOf(s).doors};
    const a = terrainDepuisGrille(s, sources), b = terrainDepuisGrille(s, sources);
    assert.deepEqual(a, b); assert.equal(s.rng, rng);
    assert.equal(terrainDescripteurRefus(a, s.grid), null, m + " " + seed);
    assert.deepEqual(a.quartiers.map(q => [q.grammaire, q.eteint, q.ouvert]), [["bloc", false, true], ["dedale", false, true], ["bloc", true, true]]);
    assert.ok(a.cuves.length >= 2 && a.cuves.length <= 3 && a.conduites.length >= 2 && a.conduites.length <= 3, "cuves et conduites");
    assert.ok(a.conduites.every(c => c.quartier === "coursives"));
    assert.equal(a.bouches.length, sceneOf(s).vents.length);
    assert.ok(a.portes.length >= 1 && a.portes.length <= T.derivePortes);
    // Une porte dérivée ferme un passage d'une case de large.
    for (const p of a.portes) {
      const mur = (x, y) => !floor(s.grid, milieu(x, y).x, milieu(x, y).y);
      assert.ok(p.axe === "h" ? mur(p.x - 1, p.y) && mur(p.x + 1, p.y) : mur(p.x, p.y - 1) && mur(p.x, p.y + 1));
    }
  }
  assert.notDeepEqual(terrainDepuisGrille(survie(1, {})).cuves, terrainDepuisGrille(survie(2, {})).cuves);
  assert.notEqual(terrainGraine(1), terrainGraine(2));
});

test("porte à sceller : mur pour la navigation, refus si le passage est occupé, réouverture par le joueur", () => {
  const s = arene();
  placer(s, 9, 7);
  assert.equal(terrainCible(s).objet, porteA(s));
  const grille = s.grid;
  geste(s);
  assert.ok(porteA(s).depuis > 0 && s.grid[idx(10, 7)] === 0, "la case de la porte est un mur");
  assert.notEqual(s.grid, grille, "la grille est remplacée : les champs dérivés du moteur se recalculent");
  assert.match(journal(s), /Porte scellée/);
  avancer(s, 1);
  assert.equal(s.nav[idx(12, 7)] >= 0, true, "le couloir reste atteignable par la boucle");
  assert.ok(s.nav[idx(12, 7)] > 20, "mais par le détour");
  // Le moteur reconstruit sa grille (sas, pression) : le mur est reposé.
  restoreGrid(s);
  assert.equal(s.grid[idx(10, 7)], 0);
  // Rouvrir : même geste ; puis délai avant de sceller à nouveau.
  s.grid = grille.slice(); s.grid[idx(10, 7)] = 0; rebuildNav(s);
  geste(s);
  assert.equal(porteA(s).depuis, 0); assert.equal(s.grid[idx(10, 7)], 1);
  assert.equal(porteA(s).pret, s.tick + T.porteDelaiTicks);
  geste(s);
  assert.equal(porteA(s).depuis, 0); assert.match(journal(s), /Scellement refusé : le mécanisme se réarme/);
  avancer(s, T.porteDelaiTicks);
  // Passage occupé par un ennemi : refus.
  const e = ennemi(s, 10, 7);
  assert.equal(scellementRefus(s, porteA(s)), "passage occupé");
  e.dead = true;
  assert.equal(scellementRefus(s, porteA(s)), null);
});

test("garde-fou : jamais un scellement qui coupe le joueur de toute issue (parcours en largeur)", () => {
  const s = arene();
  placer(s, 9, 7); geste(s);
  assert.ok(porteA(s).depuis > 0);
  placer(s, 7, 9);
  assert.equal(scellementRefus(s, porteB(s)), "aucune issue ne resterait");
  geste(s);
  assert.equal(porteB(s).depuis, 0); assert.equal(s.grid[idx(7, 10)], 1);
  assert.match(journal(s), /Scellement refusé : aucune issue ne resterait/);
  const atteint = parcours(s.grid, [idx(7, 9)]);
  assert.ok(atteint[idx(20, 11)] >= 0, "l'extraction reste atteignable");
  // Extraction déjà hors d'atteinte (quartier fermé) : le joueur doit garder une poche assez grande.
  const t = arene({}, [40, 30]);
  placer(t, 12, 7);
  assert.equal(scellementRefus(t, porteA(t)), null, "poche de " + parcours(t.grid, [idx(12, 7)]).filter(v => v >= 0).length + " cases");
  placer(t, 7, 12);
  t.grid = t.grid.slice(); t.grid[idx(7, 15)] = 0; rebuildNav(t); // boyau de quatre cases sans autre sortie
  assert.equal(scellementRefus(t, porteB(t)), "aucune issue ne resterait");
});

test("porte scellée : les ennemis coupés s'y pressent, elle cède, puis reste ouverte un délai", () => {
  // L'extraction est dans la salle : on peut s'y enfermer derrière la porte A, la boucle étant murée.
  const s = arene({portes: [{x: 10, y: 7, axe: "v", quartier: "noyau"}]}, [6, 8]);
  s.grid = s.grid.slice(); s.grid[idx(7, 10)] = 0;
  placer(s, 9, 7);
  assert.equal(terrainApproche(s), null, "aucun champ d'approche sans porte scellée");
  const e = ennemi(s, 16, 7);
  geste(s);
  assert.ok(porteA(s).depuis > 0);
  avancer(s, 1);
  assert.equal(s.nav[idx(16, 7)], -1, "l'ennemi est coupé du joueur");
  assert.equal(terrainApproche(s)[idx(11, 7)], 0, "la face de la porte est le but");
  avancer(s, 150);
  assert.ok(e.x < milieu(12, 7).x, "l'ennemi a marché jusqu'à la porte : x = " + e.x.toFixed(1));
  assert.ok(porteA(s).pv < T.portePv, "la porte encaisse");
  const pv = porteA(s).pv;
  avancer(s, 10);
  assert.equal(porteA(s).pv, pv - 10, "un point par ennemi et par pas");
  // Trois ennemis au plus sont comptés.
  for (const y of [7, 7, 7, 7]) Object.assign(ennemi(s, 12, y), {x: e.x, y: e.y});
  const avant = porteA(s).pv;
  avancer(s, 1);
  assert.equal(porteA(s).pv, avant - T.portePressionMax);
  avancer(s, Math.ceil(porteA(s).pv / T.portePressionMax));
  assert.equal(porteA(s).depuis, 0, "la porte a cédé");
  assert.equal(s.grid[idx(10, 7)], 1);
  assert.match(journal(s), /Une porte scellée a cédé/);
  assert.equal(scellementRefus(s, porteA(s)).startsWith("le mécanisme se réarme"), true);
  avancer(s, 2);
  assert.ok(s.nav[idx(11, 7)] >= 0, "la navigation est rétablie");
});

test("porte scellée : sans coups, elle se déverrouille après la tenue maximale", () => {
  const s = arene();
  placer(s, 9, 7); geste(s);
  const depuis = porteA(s).depuis;
  avancer(s, T.porteTenueTicks - 1);
  assert.ok(porteA(s).depuis > 0 && porteA(s).pv === T.portePv);
  assert.equal(porteA(s).depuis, depuis);
  avancer(s, 1);
  assert.equal(porteA(s).depuis, 0); assert.match(journal(s), /déverrouillée/);
});

test("bouche à souder : plus d'embuscade tant que la soudure tient ; une bouche ouverte par quartier ouvert", () => {
  const s = arene();
  const [b1, b2, b3] = s.terrain.bouches;
  placer(s, 5, 6);
  assert.equal(terrainCible(s).objet, b1);
  geste(s);
  assert.equal(b1.jusqua, s.tick + T.soudureTicks);
  assert.ok(boucheSoudee(s, milieu(5, 5)) && !boucheSoudee(s, milieu(9, 5)));
  assert.match(journal(s), /Bouche soudée/);
  // Une embuscade annoncée sur une bouche soudée ne passe pas ; sur une bouche ouverte, elle passe.
  s.ventAlerts.push({...milieu(5, 5), at: s.tick + 1, count: 2}, {...milieu(9, 5), at: s.tick + 1, count: 2});
  avancer(s, 1);
  assert.equal(s.ventAlerts.length, 0);
  assert.match(journal(s), /Conduit soudé/);
  assert.ok(s.enemies.length >= 1 && s.enemies.every(e => Math.hypot(e.x - milieu(9, 5).x, e.y - milieu(9, 5).y) < 60), "seule la bouche ouverte a livré");
  s.enemies = [];
  // La seconde bouche du noyau ne peut pas être soudée ; l'unique bouche de l'usine non plus.
  placer(s, 9, 6);
  assert.equal(soudureRefus(s, b2), "une bouche doit rester ouverte dans ce quartier");
  geste(s);
  assert.equal(b2.jusqua, 0); assert.match(journal(s), /Soudure refusée/);
  assert.equal(soudureRefus(s, b3), "une bouche doit rester ouverte dans ce quartier");
  // Quartier pas encore ouvert : la limite ne s'applique pas ; le plan l'ouvre ensuite.
  s.terrain.bouches.push({x: 7, y: 13, quartier: "nid", jusqua: 0, pret: 0});
  assert.equal(soudureRefus(s, s.terrain.bouches[3]), null);
  assert.equal(terrainOuvrirQuartier(s, "nid"), true); assert.equal(terrainOuvrirQuartier(s, "nid"), false);
  assert.ok(soudureRefus(s, s.terrain.bouches[3]));
  s.terrain.bouches.pop();
  // La soudure lâche, puis un délai avant de souder à nouveau.
  avancer(s, T.soudureTicks);
  assert.ok(!boucheSoudee(s, milieu(5, 5)));
  assert.match(soudureRefus(s, b1), /encore chaud/);
  avancer(s, T.soudureDelaiTicks);
  assert.equal(soudureRefus(s, b1), null);
  // Sans terrain, la lecture est toujours fausse.
  assert.equal(boucheSoudee(survie(7, {}), milieu(5, 5)), false);
});

test("flaque d'acide : une part des xénomorphes tués, jamais sur un sas, une porte ou l'extraction, plafonnée", () => {
  const s = arene();
  const k = s.terrain, rng = s.rng;
  let posees = 0;
  for (let i = 0; i < 4000; i++) { k.flaques = []; if (terrainMort(s, milieu(6, 8))) posees++; }
  assert.ok(Math.abs(posees / 4000 - T.flaqueChance) < .03, "part observée : " + posees / 4000);
  assert.equal(s.rng, rng, "aucun tirage dans le générateur de la partie");
  k.flaques = [];
  for (let i = 0; i < 400; i++) { terrainMort(s, milieu(20, 11)); terrainMort(s, milieu(10, 7)); terrainMort(s, milieu(8, 8), [{x: 8, y: 8, w: 1, h: 1}]); }
  assert.equal(k.flaques.length, 0, "ni extraction, ni porte, ni sas");
  for (let i = 0; i < 400; i++) terrainMort(s, milieu(6, 8));
  assert.equal(k.flaques.length, T.flaqueMax);
  // Elle blesse qui s'y tient, joueur compris, puis s'évapore.
  k.flaques = [{...milieu(7, 7), until: s.tick + T.flaqueTicks}];
  const e = ennemi(s, 7, 8, 5000);
  e.speed = 0; s.p.armor = 99;
  const pv = s.p.hp;
  for (let i = 0; i < T.flaqueIntervalle; i++) step(s, {});
  assert.ok(s.p.hp < pv && s.p.hp >= pv - T.flaqueDegatsJoueur - 1, "le joueur est blessé par la flaque");
  assert.ok(e.hp < 5000, "l'ennemi aussi");
  s.enemies = [];
  avancer(s, T.flaqueTicks);
  assert.equal(k.flaques.length, 0);
  // Une mort causée par une flaque n'en laisse pas une autre.
  k.flaques = [{...milieu(7, 7), until: s.tick + T.flaqueTicks}];
  for (let i = 0; i < 12; i++) Object.assign(ennemi(s, 7, 8, 1), {speed: 0});
  avancer(s, T.flaqueIntervalle);
  assert.equal(s.enemies.length, 0); assert.equal(k.flaques.length, 1);
});

test("flaque d'acide : en partie réelle, les morts de la horde en laissent", () => {
  const s = survie(7);
  for (let i = 0; i < 3000 && s.state !== "dead"; i++) { if (s.state === "upgrade") { s.state = "run"; s.offers = []; } s.p.hp = s.p.maxHp; step(s, {}); }
  assert.ok(s.kills > 0);
  assert.notEqual(s.terrain.rng, terrainGraine(7), "le générateur dérivé a servi");
  assert.ok(restoreRun(serializeRun(s)).terrain);
});

test("jet de vapeur : une conduite percée par un tir blesse et repousse, ennemis et joueur, quelques secondes", () => {
  const s = arene();
  const c = s.terrain.conduites[0];
  placer(s, 12, 7);
  const tir = () => s.bullets.push({x: milieu(14, 7).x, y: milieu(16, 7).y, vx: 480, vy: 0, damage: 1, life: 30});
  const e = ennemi(s, 18, 7, 5000);
  e.speed = 0;
  const x = e.x;
  tir(); avancer(s, 10);
  assert.equal(c.jusqua > s.tick, true, "le jet est actif");
  assert.match(journal(s), /Conduite percée/);
  avancer(s, T.vapeurIntervalle);
  assert.ok(e.hp < 5000 - 1 && e.x > x, "ennemi blessé et repoussé : x " + x + " -> " + e.x);
  // Hors du cône (derrière la conduite), rien.
  const f = ennemi(s, 14, 7, 5000);
  f.speed = 0;
  avancer(s, T.vapeurIntervalle);
  assert.equal(f.hp, 5000);
  // Le joueur dans le cône est blessé et repoussé.
  s.enemies = [];
  placer(s, 17, 7);
  const px = s.p.x;
  let touche = false;
  for (let i = 0; i < T.vapeurIntervalle; i++) { s.p.invuln = 0; s.nextSpawn = 1e9; const pv = s.p.hp; step(s, {}); if (s.p.hp < pv) touche = true; }
  assert.ok(touche && s.p.x > px);
  // Le jet s'arrête ; la conduite ne se perce pas à nouveau avant le délai.
  avancer(s, T.vapeurTicks);
  assert.ok(c.jusqua <= s.tick);
  const fin = c.jusqua;
  tir(); avancer(s, 10);
  assert.equal(c.jusqua, fin);
  avancer(s, T.vapeurDelaiTicks);
  tir(); avancer(s, 10);
  assert.ok(c.jusqua > s.tick);
});

test("cuve inflammable : une seule explosion sous le feu, souffle sur tout le monde dans le rayon", () => {
  const s = arene();
  const cuve = s.terrain.cuves[0];
  placer(s, 11, 7);
  const pres = ennemi(s, 15, 7, 5000), loin = ennemi(s, 20, 12, 5000), cache = ennemi(s, 13, 15, 5000);
  for (const e of [pres, loin, cache]) e.speed = 0;
  const pv = s.p.hp;
  s.nextSpawn = 1e9; s.p.invuln = 0;
  s.bullets.push({x: milieu(12, 7).x - 8, y: milieu(13, 7).y, vx: 480, vy: 0, damage: 1, life: 30});
  for (let i = 0; i < 6; i++) step(s, {});
  assert.ok(cuve.at > 0); assert.match(journal(s), /Une cuve explose/);
  assert.ok(pres.hp <= 5000 - T.cuveDegatsEnnemi, "dans le rayon");
  assert.equal(loin.hp, 5000, "hors du rayon");
  assert.equal(cache.hp, 5000, "derrière un mur");
  assert.ok(s.p.hp < pv, "le joueur prend le souffle");
  // Une seule explosion.
  const reste = pres.hp, at = cuve.at;
  tenir(s);
  s.bullets.push({x: milieu(12, 7).x - 8, y: milieu(13, 7).y, vx: 480, vy: 0, damage: 1, life: 30});
  avancer(s, 6);
  assert.equal(cuve.at, at); assert.ok(pres.hp >= reste - 1);
  // Une zone de feu allume aussi une cuve.
  const t = arene();
  t.zones.push({x: milieu(13, 7).x, y: milieu(13, 7).y, r: 30, kind: "fire", until: t.tick + 60, nextTick: t.tick + 600, damage: 1});
  avancer(t, 1);
  assert.equal(t.terrain.cuves[0].at, t.tick);
});

test("zone éteinte et générateur : vue réduite, relance en restant à côté, sentinelles fixes réveillées", () => {
  const s = arene();
  const k = s.terrain, g = k.generateurs[0];
  assert.equal(terrainObscurite(s), null, "le noyau est éclairé");
  placer(s, 17, 7);
  assert.equal(terrainObscurite(s), T.obscurRayon);
  // Quitter le générateur remet la relance à zéro.
  placer(s, 20, 8);
  avancer(s, T.generateurTicks - 1);
  assert.equal(g.charge, T.generateurTicks - 1); assert.equal(g.relance, false);
  placer(s, 15, 7); avancer(s, 1);
  assert.equal(g.charge, 0);
  placer(s, 20, 8);
  avancer(s, T.generateurTicks);
  assert.equal(g.relance, true);
  assert.equal(k.quartiers[1].eteint, false);
  assert.equal(terrainObscurite(s), null, "le quartier est rallumé");
  assert.match(journal(s), /Générateur relancé/);
  // La sentinelle fixe du quartier est sur le socle de son point d'appui (pas celle du noyau) et tire.
  assert.equal(k.sentinelles.length, 1);
  assert.deepEqual([k.sentinelles[0].x, k.sentinelles[0].y, k.sentinelles[0].range], [milieu(15, 7).x, milieu(15, 7).y, T.soclePortee]);
  assert.equal(s.sentries.length, 0, "elle ne prend pas un canal du joueur");
  placer(s, 7, 7);
  const e = ennemi(s, 19, 7, 5000);
  e.speed = 0;
  avancer(s, 90);
  assert.ok(k.sentinelles[0].ammo < T.sentinelleMunitions && e.hp < 5000, "la sentinelle fixe a tiré et touché");
  s.enemies = [];
  avancer(s, T.sentinelleTicks);
  assert.equal(k.sentinelles.length, 0, "elle s'éteint à la fin de sa durée");
});

test("point d'appui : une sentinelle posée sur un socle tire plus loin", () => {
  const s = arene();
  placer(s, 6, 6);
  assert.ok(deploy(s));
  avancer(s, 1);
  assert.equal(s.sentries[0].range, T.soclePortee);
  assert.match(journal(s), /Sentinelle sur socle/);
  const t = arene();
  placer(t, 8, 8);
  assert.ok(deploy(t)); avancer(t, 1);
  assert.equal(t.sentries[0].range, undefined, "hors socle : portée ordinaire");
  assert.ok(restoreRun(serializeRun(survie(7))).terrain);
});

test("sauvegarde : état restauré à l'identique, ancienne sauvegarde sans terrain, formes invalides refusées", () => {
  const s = survie(7);
  const k = s.terrain, porte = k.portes[0];
  // État actif : porte scellée, bouche soudée, flaque, cuve éclatée, conduite percée, générateur relancé.
  avancer(s, 30);
  porte.depuis = s.tick - 5; porte.pv = 100;
  k.bouches[0].jusqua = s.tick + 100; k.bouches[0].pret = k.bouches[0].jusqua + T.soudureDelaiTicks;
  k.flaques.push({x: s.p.x + 40, y: s.p.y, until: s.tick + 50});
  k.cuves[0].at = s.tick;
  k.conduites[0].jusqua = s.tick + 10; k.conduites[0].pret = k.conduites[0].jusqua + T.vapeurDelaiTicks;
  k.generateurs[0].charge = T.generateurTicks; k.generateurs[0].relance = true; k.quartiers[2].eteint = false;
  k.sentinelles.push({x: s.p.x, y: s.p.y, heading: 1, ammo: 12, nextShot: s.tick + 3, lastShot: s.tick - 2, range: T.soclePortee, expires: s.tick + 900});
  rebuildNav(s);
  const brut = serializeRun(s), r = restoreRun(brut);
  assert.deepEqual(r.terrain, JSON.parse(JSON.stringify(k)));
  assert.equal(r.grid[idx(porte.x, porte.y)], 0, "la porte scellée est un mur dès la reprise");
  assert.equal(serializeRun(r), brut);
  for (let i = 0; i < 120; i++) { tenir(s); tenir(r); step(s, {}); step(r, {}); }
  assert.equal(snapshot(r), snapshot(s)); assert.deepEqual(r.terrain, s.terrain);
  // Ancienne sauvegarde (champ absent) : reprise sans terrain.
  const doc = JSON.parse(serializeRun(survie(7, {})));
  delete doc.run.terrain;
  assert.equal(restoreRun(JSON.stringify(doc)).terrain, null);
  // Une partie sans terrain garde terrain = null.
  assert.equal(restoreRun(serializeRun(survie(7, {}))).terrain, null);
  // Formes invalides.
  const casse = f => { const d = JSON.parse(brut); f(d.run.terrain, d.run); return JSON.stringify(d); };
  for (const [nom, f] of [
    ["champ en trop", t => { t.extra = 1; }], ["générateur dérivé nul", t => { t.rng = 0; }], ["porte hors carte", t => { t.portes[0].x = 99; }],
    ["structure hors borne", t => { t.portes[0].pv = T.portePv + 1; }], ["porte ouverte entamée", t => { t.portes[0].depuis = 0; }],
    ["scellement dans le futur", (t, d) => { t.portes[0].depuis = d.tick + 1; }], ["soudure trop longue", (t, d) => { t.bouches[0].jusqua = d.tick + T.soudureTicks + 1; }],
    ["trop de flaques", t => { for (let i = 0; i < 20; i++) t.flaques.push({...t.flaques[0]}); }], ["flaque hors carte", t => { t.flaques[0].x = -4; }],
    ["cuve du futur", (t, d) => { t.cuves[0].at = d.tick + 1; }], ["noyau éteint", t => { t.quartiers[0].eteint = true; }],
    ["générateur relancé, quartier éteint", t => { t.quartiers[2].eteint = true; }], ["grammaire inconnue", t => { t.quartiers[1].grammaire = "jardin"; }],
    ["conduite hors dédale", t => { t.conduites[0].quartier = "noyau"; }], ["sentinelle étrangère", t => { t.sentinelles.push({x: 10, y: 10}); }], ["sentinelle à portée libre", t => { t.sentinelles[0].range = 9000; }],
    ["terrain sur un contrat exclu", (t, d) => { d.rules.daily = "2026-12-12"; }], ["terrain non objet", (t, d) => { d.terrain = []; }]
  ]) assert.throws(() => restoreRun(casse(f)), undefined, nom);
  assert.equal(terrainValide({terrain: null}), true);
});

test("vue BLOCKOUT : dessin sans erreur, voile du quartier éteint, touche du geste", () => {
  const s = arene();
  const k = s.terrain;
  placer(s, 9, 7); geste(s);
  k.bouches[0].jusqua = s.tick + 100; k.flaques.push({...milieu(6, 6), until: s.tick + 100});
  k.conduites[0].jusqua = s.tick + 100; k.cuves[0].at = s.tick; k.generateurs[0].charge = 10;
  k.sentinelles.push({x: 500, y: 240, heading: 0, ammo: 1, nextShot: 0, lastShot: -1, range: T.soclePortee, expires: s.tick + 10});
  const ctx = toile();
  assert.doesNotThrow(() => { dessinerTerrain(ctx, s); dessinerTerrainEcran(ctx, s, 0, 0, 960, 540); });
  let voile = 0;
  const compte = new Proxy({}, {get: (t, n) => n === "fill" ? () => { voile++; } : () => {}, set: () => true});
  dessinerTerrainEcran(compte, s, 0, 0, 960, 540);
  assert.equal(voile, 0, "aucun voile dans le noyau");
  placer(s, 17, 7);
  dessinerTerrainEcran(compte, s, 0, 0, 960, 540);
  assert.equal(voile, 1, "voile dans le quartier éteint");
  assert.doesNotThrow(() => { dessinerTerrain(ctx, survie(7, {})); dessinerTerrainEcran(ctx, survie(7, {}), 0, 0, 960, 540); });
  // Activation par la vue et touche T.
  const ecoutes = [], doc = {addEventListener: (n, f) => ecoutes.push(f)};
  try {
    assert.equal(activerTerrainVue(doc, {search: "?terrain=0"}), false); assert.equal(terrainParDefaut(), null);
    assert.equal(activerTerrainVue(doc, {search: ""}), true); assert.equal(terrainParDefaut(), true);
  } finally { activerTerrain(null); }
  dessinerTerrain(ctx, s);
  ecoutes[1]({key: "T"});
  assert.equal(terrainEntree(), true); assert.equal(terrainEntree(), false, "le geste est consommé");
  ecoutes[1]({key: "g"}); assert.equal(terrainEntree(), false);
  s.paused = true; ecoutes[1]({key: "t"}); assert.equal(terrainEntree(), false, "pas de geste en pause");
  s.paused = false;
  dessinerTerrain(ctx, survie(7, {})); ecoutes[1]({key: "t"}); assert.equal(terrainEntree(), false, "pas de geste sans terrain");
  assert.equal(T.key, "t");
});
