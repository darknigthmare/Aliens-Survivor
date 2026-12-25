// v1.44 — Habillage BLOCKOUT des plans en quartiers et libellés du monde (bible 181 §9).
// Dessin seul : ces tests prouvent qu'aucun état de jeu n'est touché. Valeurs PROVISOIRES.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, snapshot, TILE} from "./core.mjs";
import {survivalGuide} from "./survival-guide.mjs";
import {QUARTIER_DEFS, genererPlan, quartiersPlan, dessinerCaseQuartier, dessinerQuartiers} from "./quartiers-v144.mjs";
import {CARTES_QUARTIERS, cartePlan} from "./quartiers-cartes-v144.mjs";
import {CLOSED_MAPS} from "./cartes-fermees-v142.mjs";
import {TERRAIN, dessinerTerrain, dessinerTerrainEcran, terrainCible} from "./terrain-v144.mjs";
import {ART, GRAMMAIRES_ART, alea, decorDuPlan, dessinerCaseArt, dessinerAppuis, ecranDe, sousHud, libelleMonde, placerLibelleGeste, dessinerLibelleGeste,
  dessinerVoile, libelleSansItineraire} from "./quartiers-art-v144.mjs";

// Faux contexte : toute méthode existe ; les textes écrits et les appels sont comptés.
function toile(canvas = null) {
  const t = {textes: [], appels: {}, canvas};
  return new Proxy(t, {
    get: (o, k) => k in o ? o[k] : k === "fillText" ? (texte, x, y) => { o.textes.push({texte, x, y}); } : () => { o.appels[k] = (o.appels[k] ?? 0) + 1; },
    set: (o, k, v) => { o[k] = v; return true; }
  });
}
const hadley = (seed = 7, options = {quartiers: true, terrain: true}) => { const s = create(seed, "weapon_m41a", "mission_survival", undefined, options); s.nextSpawn = 1e9; return s; };
const carte = (m, seed = 7) => create(seed, CLOSED_MAPS[m].starter, m, undefined, {quartiersCartes: true, terrain: true});
const toutDessiner = (ctx, s, plan) => {
  for (let y = 0; y < plan.rows; y++) for (let x = 0; x < plan.cols; x++) dessinerCaseQuartier(ctx, s, x, y);
  dessinerTerrain(ctx, s); dessinerQuartiers(ctx, s); dessinerTerrainEcran(ctx, s, 0, 0, 1280, 800);
};

test("registre : statut PROVISOIRE, visuel BLOCKOUT, aucune image, aucun tirage de la partie", () => {
  assert.equal(ART.status, "PROVISOIRE"); assert.equal(ART.visual, "BLOCKOUT");
  const source = fs.readFileSync(new URL("./quartiers-art-v144.mjs", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(source, /\bs\.rng\b|Math\.random|Date\.now|drawImage|from "\.\/core\.mjs"/);
  assert.deepEqual([...GRAMMAIRES_ART], ["bloc", "exterieur", "dedale", "ruche", "hall", "roche", "coque", "ingenieur"]);
});

test("Hadley : chaque case se dessine, quartiers fermés puis ouverts, sans toucher la partie", () => {
  const s = hadley(), plan = quartiersPlan(s.seed), avant = snapshot(s), rng = s.rng;
  const ctx = toile();
  toutDessiner(ctx, s, plan);
  // Tous les quartiers ouverts : une copie de la partie, la partie elle-même n'est pas modifiée.
  const ouverte = {...s, grid: plan.base, quartiers: {...s.quartiers, ouverts: [true, true, true, true]}};
  toutDessiner(ctx, ouverte, plan);
  assert.ok(ctx.appels.fillRect > plan.cols * plan.rows, "des aplats par case");
  assert.equal(snapshot(s), avant); assert.equal(s.rng, rng);
  const t = decorDuPlan(plan, QUARTIER_DEFS, s.seed), vues = new Set(t.gram);
  for (const g of ["bloc", "exterieur", "dedale", "ruche"]) assert.ok(vues.has(GRAMMAIRES_ART.indexOf(g)), g);
  assert.ok(t.meuble.some(v => v === 1) && t.meuble.some(v => v === 2) && t.meuble.some(v => v === 3), "couchettes, tables, armoires");
  for (let i = 0; i < t.meuble.length; i++) if (t.meuble[i]) assert.ok(plan.base[i] === 1 && t.gram[i] === 0 && t.bords[i] > 0, "mobilier sur le sol d'un bloc de vie, contre un mur");
});

test("cartes fermées : chaque carte et chaque grammaire se dessinent, le grand hall compris", () => {
  const vues = new Set();
  for (const m of CARTES_QUARTIERS) {
    const s = carte(m), plan = cartePlan(m, s.seed), avant = snapshot(s);
    assert.ok(s.quartiers, m);
    const ctx = toile({width: 1280, height: 800});
    toutDessiner(ctx, s, plan);
    toutDessiner(ctx, {...s, grid: plan.base, quartiers: {...s.quartiers, ouverts: s.quartiers.ouverts.map(() => true)}}, plan);
    assert.equal(snapshot(s), avant, m);
    assert.equal(cartePlan(m, s.seed), plan, "le plan d'une graine est un seul objet : la table de décor sert de cache");
    for (const g of decorDuPlan(plan, plan.defs, s.seed).gram) vues.add(GRAMMAIRES_ART[g]);
    assert.ok(ctx.appels.fillRect > plan.cols * plan.rows, m);
  }
  assert.ok(vues.has("hall") && vues.has("bloc") && vues.has("dedale"), [...vues].join());
});

test("chaque grammaire se dessine sur un plan minimal, sols, murs et sas", () => {
  for (const [n, grammaire] of ["bloc", "exterieur", "dedale", "ruche", "exterieur", "epave"].entries()) {
    const C = 8, R = 6, base = new Uint8Array(C * R), zone = new Uint8Array(C * R), sasCases = new Uint8Array(C * R);
    for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) if (!(x === 4 && y === 3)) { base[y * C + x] = 1; zone[y * C + x] = 1; }
    sasCases[2 * C + 1] = 1;
    const plan = {cols: C, rows: R, base, zone, sasCases, salles: [{x: 1, y: 1, w: 6, h: 4, quartier: 0}], terrain: {}, ...(n === 4 ? {defs: []} : {})};
    const defs = [{id: "q", grammaire, cases: [0, 0, C, R]}], ctx = toile(), ferme = base.slice(); ferme[2 * C + 1] = 0;
    for (const grid of [base, ferme]) for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) dessinerCaseArt(ctx, {seed: 11 + n, grid}, plan, defs, x, y);
    assert.ok(ctx.appels.fillRect >= 2 * C * R, grammaire);
    assert.equal(GRAMMAIRES_ART[decorDuPlan(plan, defs, 11 + n).gram[C + 1]], n === 4 ? "hall" : grammaire === "epave" ? "dedale" : grammaire);
  }
});

test("décor déterministe par graine, calculé une fois par plan", () => {
  const a = genererPlan(7), b = genererPlan(7), c = genererPlan(8);
  const ta = decorDuPlan(a, QUARTIER_DEFS, 7), tb = decorDuPlan(b, QUARTIER_DEFS, 7);
  assert.equal(decorDuPlan(a, QUARTIER_DEFS, 7), ta, "table gardée");
  assert.deepEqual(ta.meuble, tb.meuble); assert.deepEqual(ta.bords, tb.bords); assert.deepEqual(ta.gram, tb.gram);
  assert.notDeepEqual(decorDuPlan(c, QUARTIER_DEFS, 8).meuble, ta.meuble);
  assert.equal(alea(7, 3, 4), alea(7, 3, 4)); assert.notEqual(alea(7, 3, 4), alea(8, 3, 4));
});

test("défaut 1 : un point d'appui n'a qu'un cadre, un nom et un socle", () => {
  const s = hadley(), plan = quartiersPlan(s.seed);
  for (const q of s.terrain.quartiers) q.ouvert = true; // partie du test : tous les points d'appui visibles
  s.quartiers.ouverts.fill(true);
  const ctx = toile();
  dessinerTerrain(ctx, s); dessinerQuartiers(ctx, s);
  const appuis = s.terrain.appuis;
  assert.ok(appuis.length > 0);
  for (const a of appuis) assert.equal(ctx.textes.filter(t => t.texte === a.nom.toUpperCase()).length, 1, a.nom);
  assert.equal(ctx.textes.filter(t => t.texte === "SOCLE").length, appuis.filter(a => a.socle).length);
  // Un cadre par salle et un par socle, rien d'autre en pointillés.
  const seul = toile(); dessinerAppuis(seul, s, appuis);
  assert.equal(seul.appels.strokeRect, appuis.length + appuis.filter(a => a.socle).length);
  // Le nom n'est pas répété quand un lieu nommé le porte déjà.
  const lieu = toile(); dessinerAppuis(lieu, {...s, genre2: {lieux: [{id: appuis[0].id}]}}, appuis);
  assert.equal(lieu.textes.filter(t => t.texte === appuis[0].nom.toUpperCase()).length, 0);
  // Sans terrain utilisable, le plan dessine les points d'appui lui-même, une seule fois.
  const sans = hadley(7, {quartiers: true}), plat = toile();
  sans.quartiers.ouverts.fill(true);
  dessinerTerrain(plat, sans); dessinerQuartiers(plat, sans);
  for (const a of plan.terrain.appuis) assert.equal(plat.textes.filter(t => t.texte === a.nom.toUpperCase()).length, 1, a.nom);
});

test("défaut 2 : le libellé du geste ne couvre ni le personnage ni la jauge de la porte", () => {
  const touche = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const largeur = 190; // un refus long
  for (const r of [{x: 320, y: 320, w: 96, h: 32}, {x: 320, y: 288, w: 32, h: 96}, {x: 320, y: 320, w: 32, h: 32}]) {
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, jauge = {x: cx - 14, y: cy - 16 - 7, w: 28, h: 4};
    for (let dx = -56; dx <= 56; dx += 8) for (let dy = -56; dy <= 56; dy += 8) {
      const p = {x: cx + dx, y: cy + dy};
      if (r.h > r.w ? Math.abs(dx) < 16 : Math.abs(dy) < 16) continue; // le joueur n'est pas dans le battant
      const o = placerLibelleGeste(r, p, largeur), boite = {x: o.x - largeur / 2, y: o.y - 11, w: largeur, h: 15};
      assert.ok(!touche(boite, {x: p.x - 14, y: p.y - 18, w: 28, h: 36}), "sur le personnage " + JSON.stringify({r, p}));
      assert.ok(!touche(boite, jauge), "sur la jauge " + JSON.stringify({r, p}));
    }
  }
  // Le libellé est écrit en entier, sur une plaque, borné à l'écran.
  const s = hadley(), ctx = toile({width: 1280, height: 800}), texte = "T · réarmement dans 10 s";
  dessinerLibelleGeste(ctx, s, {x: s.p.x - 16, y: s.p.y - 80, w: 96, h: 32}, texte, true);
  assert.deepEqual(ctx.textes.map(t => t.texte), [texte]);
  const e = ecranDe(ctx, s), x = ctx.textes[0].x - e.ox;
  assert.ok(x > 60 && x < 1220);
  // Près d'une porte, la vue écrit le libellé par ce chemin.
  const porte = s.terrain.portes.find(p => s.terrain.quartiers.find(q => q.id === p.quartier).ouvert);
  s.p.x = (porte.x + .5) * TILE + (porte.axe === "v" ? 30 : 0); s.p.y = (porte.y + .5) * TILE + (porte.axe === "h" ? 30 : 0);
  if (terrainCible(s)) { const vue = toile(); dessinerTerrain(vue, s); assert.ok(vue.textes.some(t => t.texte.startsWith("T · ")), vue.textes.map(t => t.texte).join()); }
});

test("défaut 3 : un libellé du monde n'est pas écrit sous le HUD", () => {
  assert.ok(sousHud(20, 20, 200, 16, 1280, 800), "haut gauche");
  assert.ok(sousHud(1180, 30, 80, 16, 1280, 800), "radar");
  assert.ok(sousHud(500, 730, 80, 16, 1280, 800), "bas");
  assert.ok(!sousHud(560, 300, 200, 16, 1280, 800), "milieu");
  const s = hadley(), ctx = toile({width: 1280, height: 800}), e = ecranDe(ctx, s);
  assert.equal(libelleMonde(ctx, s, "BLOC", e.ox + 30, e.oy + 40, 13), false);
  assert.equal(libelleMonde(ctx, s, "BLOC", e.ox + 600, e.oy + 400, 13), true);
  assert.deepEqual(ctx.textes.map(t => t.texte), ["BLOC"]);
  assert.equal(ecranDe(toile(), s), null);
  assert.equal(libelleMonde(toile(), s, "BLOC", 30, 40), true, "sans toile réelle, rien n'est masqué");
  // Les noms de quartier et les commandes de sas passent par ce filtre.
  const vue = toile({width: 1280, height: 800});
  dessinerQuartiers(vue, s);
  for (const t of vue.textes) if (t.texte !== "SAS") assert.ok(!sousHud(t.x - e.ox - (/^(RESTER|OUVERTURE)/.test(t.texte) ? t.texte.length * 3 : 0), t.y - 13 - e.oy, 4, 17, 1280, 800), t.texte);
});

test("défaut 4 : le guide dit pourquoi il n'a plus d'itinéraire", () => {
  // Enfermé : la case du joueur est murée de tous côtés et une porte est scellée.
  const s = hadley(), C = 128, cx = Math.floor(s.p.x / TILE), cy = Math.floor(s.p.y / TILE), grille = s.grid.slice();
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 2; x <= cx + 2; x++) if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === 2) grille[y * C + x] = 0;
  s.grid = grille;
  assert.equal(survivalGuide(s).objective, "Itinéraire indisponible", "aucune porte scellée : libellé d'origine");
  s.terrain.portes[0].depuis = 1;
  assert.equal(survivalGuide(s).objective, "Itinéraire coupé par une porte scellée");
  // Extraction dans un quartier encore fermé.
  const t = hadley();
  t.terminal.activated = true; t.bossSpawned = true; t.bossDefeated = true;
  assert.equal(t.quartiers.ouverts[1], false);
  assert.equal(survivalGuide(t).objective, "Extraction derrière un sas fermé");
  assert.equal(libelleSansItineraire(t, t.exit), "Extraction derrière un sas fermé");
  const sansTerrain = hadley(7, {quartiers: true});
  assert.equal(libelleSansItineraire(sansTerrain, sansTerrain.exit), "Extraction derrière un sas fermé");
  // Partie de référence : libellé d'origine.
  const ref = hadley(7, {});
  assert.equal(libelleSansItineraire(ref, ref.exit), "Itinéraire indisponible");
});

test("défaut 5 : sous le voile d'un quartier éteint, le contour des murs est tracé", () => {
  assert.ok(TERRAIN.obscurVoile >= .5 && TERRAIN.obscurVoile <= .8);
  const registre = JSON.parse(fs.readFileSync(new URL("../data/level-terrain.v144.json", import.meta.url), "utf8"));
  assert.equal(registre.elements.find(e => e.id === "obscurite").values.obscurVoile, TERRAIN.obscurVoile);
  const s = hadley(), ctx = toile({width: 1280, height: 800}), e = ecranDe(ctx, s);
  dessinerVoile(ctx, s, TERRAIN.obscurRayon, TERRAIN.obscurVoile, e.ox, e.oy, e.W, e.H);
  assert.equal(ctx.appels.fill, 1, "un seul voile");
  assert.ok(ctx.appels.lineTo > 20, "contours de murs");
  assert.match(ctx.fillStyle, new RegExp("rgba\\(4,6,8," + TERRAIN.obscurVoile + "\\)"));
});

test("parties de référence : le dessin ne change aucune partie", () => {
  // Sans option : ni quartiers ni terrain, le dessin n'écrit rien.
  const ref = hadley(7, {}), avant = snapshot(ref), vide = toile();
  assert.equal(ref.quartiers, null); assert.equal(ref.terrain, null);
  dessinerQuartiers(vide, ref); dessinerTerrain(vide, ref); dessinerTerrainEcran(vide, ref, 0, 0, 1280, 800);
  assert.deepEqual(vide.appels, {}); assert.deepEqual(vide.textes, []);
  assert.equal(snapshot(ref), avant);
  // Avec quartiers et terrain : une partie dessinée à chaque pas reste identique à une partie non dessinée.
  const a = hadley(21), b = hadley(21), plan = quartiersPlan(21), ctx = toile({width: 1280, height: 800});
  for (let n = 0; n < 400; n++) {
    step(a, {x: n % 120 < 60 ? 1 : -1, y: 0}); step(b, {x: n % 120 < 60 ? 1 : -1, y: 0});
    if (n % 40 === 0) { toutDessiner(ctx, a, plan); survivalGuide(a); }
  }
  assert.equal(snapshot(a), snapshot(b)); assert.equal(a.rng, b.rng);
});

// ---- Constat en navigateur v1.44 : habillage du Derelict, plaque de quartier, flèche hors du HUD ----------
test("roche et coque : habillages propres, distincts de l'extérieur de colonie et de la ruche, en aplats seulement", async () => {
  const {grammaireArt} = await import("./quartiers-art-v144.mjs");
  assert.equal(grammaireArt({grammaire: "exterieur", art: "roche"}, true), "roche");
  assert.equal(grammaireArt({grammaire: "epave", art: "coque"}, true), "coque");
  const teintes = art => {
    const C = 8, R = 6, base = new Uint8Array(C * R), zone = new Uint8Array(C * R), vues = new Set();
    for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) { base[y * C + x] = 1; zone[y * C + x] = 1; }
    const plan = {cols: C, rows: R, base, zone, terrain: {}}, defs = [{id: "q", grammaire: "exterieur", art, cases: [0, 0, C, R]}];
    const ctx = {fillStyle: "", fillRect() { vues.add(this.fillStyle); }};
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) dessinerCaseArt(ctx, {seed: 5, grid: base}, plan, defs, x, y);
    return vues;
  };
  const [exterieur, ruche, roche, coque] = ["exterieur", "ruche", "roche", "coque"].map(teintes);
  for (const c of roche) assert.ok(!exterieur.has(c), "roche : teinte partagée avec la colonie " + c);
  for (const c of coque) assert.ok(!ruche.has(c) && !roche.has(c), "coque : teinte partagée " + c);
});

test("structures des Ingénieurs (LV-223, Planète 4) : habillage « ingenieur », sans mobilier de colonie, teintes propres", async () => {
  const {surviePlan} = await import("./quartiers-survies-v144.mjs");
  const attendus = {mission_survival_p12: ["rampe:exterieur", "galeries:ingenieur", "dome:ingenieur", "crypte:ingenieur"],
    mission_survival_c17: ["atterrissage:exterieur", "citadelle:ingenieur", "atelier:ingenieur"]};
  for (const [m, a] of Object.entries(attendus)) {
    const plan = surviePlan(m, 7), t = decorDuPlan(plan, plan.defs, 7), ing = GRAMMAIRES_ART.indexOf("ingenieur");
    assert.deepEqual(plan.defs.map(q => q.id + ":" + (q.art ?? q.grammaire)), a, m);
    for (let i = 0; i < t.gram.length; i++) if (t.gram[i] === ing) assert.equal(t.meuble[i], 0, m + " : meuble dans une structure des Ingénieurs");
    assert.ok(t.gram.includes(ing), m);
  }
  const teintes = (grammaire, art) => {
    const C = 8, R = 8, base = new Uint8Array(C * R), zone = new Uint8Array(C * R), vues = new Set();
    for (let y = 1; y < R - 1; y++) for (let x = 1; x < C - 1; x++) { base[y * C + x] = 1; zone[y * C + x] = 1; }
    const plan = {cols: C, rows: R, base, zone, terrain: {}, salles: [{x: 1, y: 1, w: C - 2, h: R - 2}]}, defs = [{id: "q", grammaire, art, cases: [0, 0, C, R]}];
    const ctx = {fillStyle: "", fillRect() { vues.add(this.fillStyle); }};
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) dessinerCaseArt(ctx, {seed: 5, grid: base}, plan, defs, x, y);
    return vues;
  };
  const ing = teintes("bloc", "ingenieur"), bloc = teintes("bloc");
  for (const c of ing) assert.ok(!bloc.has(c), "ingenieur : teinte partagée avec le bloc de vie " + c);
  for (const c of ["#3e4c57", "#4b4a40", "#4c5a52"]) assert.ok(!ing.has(c), "ingenieur : mobilier de colonie dessiné " + c);
});

test("plaque de quartier : nom et grammaire du quartier du pilote, hors des zones du HUD à toutes les tailles", async () => {
  const {quartierDuPilote, textePlaqueQuartier, placerPlaqueQuartier, dessinerPlaqueQuartier, noterQuartiers} = await import("./quartiers-art-v144.mjs");
  const defs = [{id: "a", nom: "Plateau rocheux", grammaire: "exterieur", cases: [3, 3, 26, 82]}, {id: "b", nom: "Salle du pilote", grammaire: "epave", cases: [102, 3, 23, 46]}];
  assert.equal(quartierDuPilote(defs, {x: 15.5 * 32, y: 43.5 * 32}).id, "a");
  assert.equal(quartierDuPilote(defs, {x: 114.5 * 32, y: 25.5 * 32}).id, "b");
  assert.equal(quartierDuPilote(defs, {x: 30.5 * 32, y: 21.5 * 32}).id, "a", "dans un sas : le quartier le plus proche");
  assert.equal(quartierDuPilote([], {x: 0, y: 0}), null); assert.equal(textePlaqueQuartier(null), null);
  assert.deepEqual(textePlaqueQuartier(defs[1]), ["SALLE DU PILOTE", "QUARTIER · Épave · BLOCKOUT"]);
  assert.deepEqual(textePlaqueQuartier(defs[0]), ["PLATEAU ROCHEUX", "QUARTIER · Extérieur · BLOCKOUT"]);
  // Décision 67 : l'habillage, quand il existe, nomme le lieu à la place de la grammaire.
  const {survieFiche} = await import("./quartiers-survies-v144.mjs");
  const crypte = survieFiche("mission_survival_p12").quartiers.find(q => q.id === "crypte");
  assert.equal(crypte.art, "ingenieur");
  assert.deepEqual(textePlaqueQuartier(crypte), ["CRYPTE", "QUARTIER · Structure des Ingénieurs · BLOCKOUT"]);
  assert.equal(textePlaqueQuartier({...defs[1], art: "coque"})[1], "QUARTIER · Épave · BLOCKOUT");
  assert.equal(textePlaqueQuartier({...defs[0], art: "roche"})[1], "QUARTIER · Extérieur rocheux · BLOCKOUT");
  assert.equal(textePlaqueQuartier({...defs[0], art: "inconnu"})[1], "QUARTIER · Extérieur · BLOCKOUT", "habillage sans nom : la grammaire");
  for (const [W, H] of [[1280, 720], [960, 540], [1920, 1080], [640, 480]]) for (const l of [120, 260, 420]) {
    const o = placerPlaqueQuartier(W, H, l);
    assert.equal(sousHud(o.x, o.y, Math.min(l, W), ART.plaqueHauteur, W, H), false, W + "×" + H + " largeur " + l);
    assert.ok(o.x >= 0 && o.y >= 0);
  }
  const textes = [], ctx = {save() {}, restore() {}, fillRect() {}, fillText(t) { textes.push(t); }, measureText: t => ({width: t.length * 7})};
  const s = {quartiers: {}, p: {x: 114.5 * 32, y: 25.5 * 32}};
  assert.equal(dessinerPlaqueQuartier(ctx, s, 1280, 720), null, "rien tant que la vue n'a pas noté les quartiers");
  noterQuartiers(s, defs);
  const r = dessinerPlaqueQuartier(ctx, s, 1280, 720);
  assert.deepEqual(textes, ["SALLE DU PILOTE", "QUARTIER · Épave · BLOCKOUT"]);
  assert.equal(sousHud(r.x, r.y, r.w, r.h, 1280, 720), false);
  assert.equal(dessinerPlaqueQuartier(ctx, {p: s.p}, 1280, 720), null, "rien sans plan en quartiers");
});

test("ramenerHorsHud : un repère du monde sort du bas et des coins hauts du HUD, et ne bouge pas ailleurs", async () => {
  const {ramenerHorsHud} = await import("./quartiers-art-v144.mjs");
  const e = {W: 1280, H: 720, ox: 100, oy: 50}, m = 34;
  assert.deepEqual(ramenerHorsHud(e, 740, 410, m), {x: 740, y: 410});
  assert.deepEqual(ramenerHorsHud(null, 5, 5, m), {x: 5, y: 5});
  for (const [x, y] of [[720, 758], [130, 80], [1350, 70], [90, 400], [1500, 400]]) { // bas (flèche vue sur la barre d'XP), coins, bords
    const o = ramenerHorsHud(e, x, y, m);
    assert.equal(sousHud(o.x - e.ox - m, o.y - e.oy - m, 2 * m, 2 * m, e.W, e.H), false, x + "," + y);
    assert.ok(o.x - e.ox >= m && o.x - e.ox <= e.W - m);
  }
});
