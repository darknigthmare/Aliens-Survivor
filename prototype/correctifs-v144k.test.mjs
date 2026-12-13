// v1.44 — défauts D3, D4, D8 relevés en navigateur (docs/bible/180_V143_MECANIQUES_GENRE.md §7). Dessin seul.
// D7 est couvert par campagne-apres-panel.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create, step} from "./core.mjs";
import {VAGUES_V143, vagueAnnoncee} from "./survie-evenements-v143.mjs";
import {dessinerVaguesV143, dessinerVaguesEcranV143, placerPlaqueVague, rectSousZones, ZONES_VAGUE, LIBELLE_VAGUE} from "./survie-v143-panel.mjs";
import {jaugePnj, LOT3_PNJ_JAUGE} from "./contenu-lot3-v142.mjs";

const lire = f => readFileSync(new URL(f, import.meta.url), "utf8");
function ctxFactice() {
  const appels = [];
  const ctx = new Proxy({appels, measureText: t => ({width: t.length * 8})}, {
    get(o, k) { if (k in o) return o[k]; return (...a) => appels.push([k, ...a]); },
    set(o, k, v) { o[k] = v; return true; }
  });
  return ctx;
}
function partieAnnoncee() {
  const s = create(4242, "weapon_m41a", "mission_survival", undefined, {evenementsV143: true}), e = s.v143.vagues.programme[0];
  while (s.tick < e.at - VAGUES_V143.preavis * 60) { s.p.hp = s.p.maxHp; step(s, {x: 0, y: 0}); if (s.state === "upgrade") s.state = "run"; }
  assert.ok(vagueAnnoncee(s));
  return s;
}

test("D3 : la passe du monde reste sans texte ; les deux projections gardent le libellé d'écran hors du HUD", () => {
  const s = partieAnnoncee(), monde = ctxFactice();
  dessinerVaguesV143(monde, s);
  assert.equal(monde.appels.filter(a => a[0] === "fillText").length, 0);
  const W = 1280, H = 800, ox = s.p.x - W / 2;
  for (const verticalScale of [1, Math.sin(35 * Math.PI / 180)]) {
    const oy = s.p.y - H / (2 * verticalScale), ecran = ctxFactice();
    const plaques = dessinerVaguesEcranV143(ecran, s, ox, oy, W, H, null, verticalScale);
    const textes = ecran.appels.filter(a => a[0] === "fillText").map(a => a[1]);
    assert.ok(textes.some(t => /^(RUÉE|ENCERCLEMENT) /.test(t)), textes.join("|"));
    for (const r of plaques) assert.equal(rectSousZones(r.x, r.y, r.w, r.h, W, H), false, JSON.stringify(r));
    assert.equal(ecran.appels.some(a => a[0] === "scale"), false, "le texte et les zones du HUD restent en pixels d'écran");
    assert.equal(ecran.font, "bold 13px monospace");
  }
});

test("D3 : la plaque est ramenée hors du HUD et du journal, où que soit le joueur", () => {
  const W = 1280, H = 800, w = 180, h = LIBELLE_VAGUE.hauteur;
  for (const [cx, cy] of [[640, 342], [40, 20], [1270, 10], [640, 790], [10, 790], [1275, 795], [300, 100]]) {
    const r = placerPlaqueVague(cx, cy, w, h, W, H);
    assert.equal(rectSousZones(r.x, r.y, r.w, r.h, W, H), false, cx + "," + cy + " → " + JSON.stringify(r));
  }
  // Joueur au centre : la plaque reste au-dessus de lui, non déplacée.
  const r = placerPlaqueVague(640, 400 - LIBELLE_VAGUE.haut, w, h, W, H);
  assert.equal(r.y, Math.round(400 - LIBELLE_VAGUE.haut - h / 2));
  assert.ok(ZONES_VAGUE.bas > 0);
});

test("D3 : la passe d'écran reçoit la projection après les acteurs, sans projeter le texte ni contourner la plaque du quartier", () => {
  assert.match(lire("./terrain-v144.mjs"), /const plaque = dessinerPlaqueQuartier\(ctx, s, W, H\);[^\n]*\n  dessinerVaguesEcranV143\(ctx, s, ox, oy, W, H, plaque, verticalScale\);/);
  const vue = lire("./view.mjs"), ennemis = vue.indexOf("for(const actor of sy===1?actors:depthSorted(actors))actor.draw();"), ecran = vue.indexOf("dessinerTerrainEcran(ctx,s,ox,oy,W,H,sy)");
  assert.ok(ennemis > 0 && ecran > ennemis);
  assert.match(vue, /drawDarkness\(ctx,s,ox,oy,W,worldHeight,[^\n]+\n  ctx\.restore\(\);\n  dessinerTerrainEcran\(ctx,s,ox,oy,W,H,sy\);/, "le contexte projeté du voile est restauré avant les libellés du HUD");
  assert.doesNotMatch(vue, /dessinerVaguesEcranV143/);
});

test("D4 : jauge du PNJ plus large que la silhouette, trois couleurs selon la vie restante", () => {
  assert.ok(LOT3_PNJ_JAUGE.largeur >= 30 && LOT3_PNJ_JAUGE.hauteur >= 4);
  const c = LOT3_PNJ_JAUGE.couleurs;
  assert.equal(jaugePnj(90, 90).couleur, c.haut); assert.equal(jaugePnj(90, 90).ratio, 1);
  assert.equal(jaugePnj(45, 90).couleur, c.moyen);
  assert.equal(jaugePnj(10, 90).couleur, c.bas);
  assert.equal(jaugePnj(-5, 90).ratio, 0); assert.equal(jaugePnj(500, 90).ratio, 1); assert.equal(jaugePnj(NaN, 90).ratio, 0);
  assert.equal(new Set(Object.values(c)).size, 3);
});

test("D8 : dans l'accueil, la précision d'une destination passe sous le titre au lieu de l'écraser", () => {
  const css = lire("./accueil.css");
  assert.match(css, /\.destinations a\{flex-wrap:wrap/);
  assert.match(css, /\.destinations a>span\{flex:1 1 22ch;min-width:0\}/);
});
