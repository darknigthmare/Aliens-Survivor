// v1.44 — décision 72 (docs/bible/181_LEVEL_DESIGN_QUARTIERS.md §23) : flèches de ruée ramenées au bord de la
// zone libre, plaque BRÈCHE écartée de la plaque de quartier, précision de l'accueil sous le titre, guide de
// Survie sur le Derelict. Dessin et libellés seuls.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {create, step} from "./core.mjs";
import {VAGUES_V143, vagueAnnoncee} from "./survie-evenements-v143.mjs";
import {dessinerVaguesEcranV143, placerPlaqueVague, placerFlecheVague, rectSousZones, rectsProches, ZONES_VAGUE, LIBELLE_VAGUE} from "./survie-v143-panel.mjs";
import {placerPlaqueQuartier} from "./quartiers-art-v144.mjs";
import {survivalGuide, repereDerelict} from "./survival-guide.mjs";

const lire = f => readFileSync(new URL(f, import.meta.url), "utf8");
const W = 1280, H = 800;
function ctxFactice() {
  const appels = [];
  return new Proxy({appels, measureText: t => ({width: t.length * 8})}, {
    get(o, k) { if (k in o) return o[k]; return (...a) => appels.push([k, ...a]); },
    set(o, k, v) { o[k] = v; return true; }
  });
}
function partieAnnoncee(type, cap) {
  const s = create(4242, "weapon_m41a", "mission_survival", undefined, {evenementsV143: true}), e = s.v143.vagues.programme[0];
  while (s.tick < e.at - VAGUES_V143.preavis * 60) { s.p.hp = s.p.maxHp; step(s, {x: 0, y: 0}); if (s.state === "upgrade") s.state = "run"; }
  const v = vagueAnnoncee(s); v.type = type; v.cap = cap;
  return s;
}
// Plaque de quartier type : deux lignes, largeur d'un nom moyen.
const plaqueQ = (() => { const w = 300, o = placerPlaqueQuartier(W, H, w); return {x: o.x, y: o.y, w, h: 34}; })();

test("décision 72 : une ruée venue du nord garde ses trois flèches, hors du HUD, du journal et de la plaque de quartier", () => {
  const s = partieAnnoncee("ruee", 6), ox = s.p.x - W / 2, oy = s.p.y - H / 2, ctx = ctxFactice();
  const d = dessinerVaguesEcranV143(ctx, s, ox, oy, W, H, plaqueQ), fleches = d.filter(r => r.fleche);
  assert.equal(fleches.length, 3);
  for (const r of d) {
    assert.equal(rectSousZones(r.x, r.y, r.w, r.h, W, H), false, JSON.stringify(r));
    assert.equal(rectsProches(r, plaqueQ), false, JSON.stringify(r));
  }
  assert.equal(ctx.appels.filter(a => a[0] === "fill").length, 3);
  // Elles restent distinctes et gardent leur orientation (pointe vers le joueur, donc vers le bas pour le nord).
  assert.equal(new Set(fleches.map(f => f.x)).size, 3);
  const pointes = ctx.appels.filter(a => a[0] === "moveTo"), bases = ctx.appels.filter(a => a[0] === "lineTo");
  pointes.forEach((p, i) => assert.ok(p[2] > bases[2 * i][2], "pointe sous la base"));
});

test("décision 72 : toute flèche est ramenée dans la zone libre, quel que soit le cap", () => {
  for (const [bx, by] of [[640, -200], [100, 50], [1250, 30], [640, 790], [-50, 400], [1400, 400], [640, 20]]) {
    const c = placerFlecheVague(bx, by, 48, W, H, [plaqueQ]), r = {x: c.x - 24, y: c.y - 24, w: 48, h: 48};
    assert.equal(rectSousZones(r.x, r.y, r.w, r.h, W, H), false, bx + "," + by + " → " + JSON.stringify(r));
    assert.equal(rectsProches(r, plaqueQ), false, bx + "," + by + " → " + JSON.stringify(r));
  }
  // Une flèche déjà en zone libre ne bouge pas.
  assert.deepEqual(placerFlecheVague(640, 400, 48, W, H, [plaqueQ]), {x: 640, y: 400});
});

test("décision 72 : la plaque BRÈCHE NORD s'écarte de la plaque de quartier d'au moins ZONES_VAGUE.ecart", () => {
  const w = 120, h = LIBELLE_VAGUE.hauteur;
  for (const cy of [plaqueQ.y, plaqueQ.y + 20, plaqueQ.y + plaqueQ.h + 2, 60]) {
    const r = placerPlaqueVague(640, cy, w, h, W, H, [plaqueQ]);
    assert.equal(rectsProches(r, plaqueQ, ZONES_VAGUE.ecart - 1), false, cy + " → " + JSON.stringify(r));
    assert.equal(rectSousZones(r.x, r.y, r.w, r.h, W, H), false);
  }
  const s = partieAnnoncee("encerclement", 6), ox = s.p.x - W / 2, oy = s.p.y - H / 2;
  for (const r of dessinerVaguesEcranV143(ctxFactice(), s, ox, oy, W, H, plaqueQ)) assert.equal(rectsProches(r, plaqueQ, ZONES_VAGUE.ecart - 1), false, JSON.stringify(r));
});

test("décision 72 : sur l'accueil, la précision d'une destination passe sous le titre (styles communs)", () => {
  const css = lire("./accueil.css"), fin = css.slice(css.lastIndexOf("décision 72"));
  assert.match(fin, /\.destinations a\{[^}]*flex-direction:column/);
  assert.match(fin, /\.destinations a>small\{[^}]*text-align:left/);
  assert.match(fin, /\.destinations a:has\(>\.access-reason:not\(\[hidden\]\)\)\{display:flex/);
});

test("décision 72 : sur le Derelict, le guide nomme le lieu réel de chaque étape guidée ; Hadley inchangé", () => {
  const s = create(4242, "weapon_m41a", "mission_survival_derelict"), g = survivalGuide(s);
  assert.equal(g.stage, "relay");
  assert.equal(g.objective, "Activer le relais · " + repereDerelict(s, s.terminal));
  assert.match(repereDerelict(s, s.terminal), /^Plateau/);
  assert.match(repereDerelict(s, s.exit), /^Plateau/);
  const h = create(4242, "weapon_m41a", "mission_survival");
  assert.equal(repereDerelict(h, h.terminal), null);
  assert.equal(survivalGuide(h).objective, "Activer le relais");
});
