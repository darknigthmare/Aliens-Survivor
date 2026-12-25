import test from "node:test";
import assert from "node:assert/strict";
import {tuilesLiquide, champRivage, ombrerEau, ombrerNappe, EAUX, NAPPES, eauDeZone, dessinerNappe, dessinerEau} from "./liquides-v173.mjs";
import {otherWorlds} from "./world-sites.mjs";

test("tuiles périodiques : aucune couture au raccord", () => {
  const T = tuilesLiquide(), N = 256;
  for (const k of ["h", "nx", "ny", "caustique"]) {
    let couture = 0, interne = 0;
    for (let y = 0; y < N; y++) { couture = Math.max(couture, Math.abs(T[k][y * N] - T[k][y * N + 255])); for (let x = 1; x < N; x++) interne = Math.max(interne, Math.abs(T[k][y * N + x] - T[k][y * N + x - 1])); }
    assert.ok(couture <= interne + 1e-6, k);
  }
});

test("rivage : distance signée, le bord de zone n'est pas une rive", () => {
  const d = champRivage(100, 60, x => x < 40);
  assert.ok(Math.abs(d(30, 30) - 10) < .8 && Math.abs(d(45, 30) + 5) < .8);
  assert.ok(d(1, 1) > 35, "l'eau continue hors de la zone");
});

test("eau étendue : opaque au large, transparente au bord, animée, muette à terre", () => {
  const rive = champRivage(100, 60, x => x < 50), rendu = (type, t, extra = {}) => { const d = new Uint8ClampedArray(100 * 60 * 4); ombrerEau(d, 100, 60, {x0: 0, y0: 0, qx: 1, qy: 1, t, type, rive, ...extra}); return d; };
  const moyenne = (d, x0, x1, c) => { let s = 0; for (let y = 0; y < 60; y++) for (let x = x0; x < x1; x++) s += d[(y * 100 + x) * 4 + c]; return s / 60 / (x1 - x0); };
  for (const type of Object.keys(EAUX)) {
    const a = rendu(type, 3);
    assert.ok(moyenne(a, 0, 20, 3) > moyenne(a, 46, 49, 3) - 1, type);
    assert.equal(moyenne(a, 60, 100, 3), 0, "rien sur la terre");
    assert.notDeepEqual(a, rendu(type, 3.5)); assert.deepEqual(a, rendu(type, 3), "déterministe");
  }
  assert.ok(moyenne(rendu("mer", 3, {eclair: 1}), 0, 40, 1) > moyenne(rendu("mer", 3), 0, 40, 1) + 40, "l'éclair se reflète");
});

test("nappes : inscrites dans le rayon de danger, boucle refermée", () => {
  const c = 64;
  for (const type of Object.keys(NAPPES)) for (let v = 0; v < 3; v++) {
    const [a, b, z, n] = [0, 1, 31 / 32, 1 / 32].map(p => { const d = new Uint8ClampedArray(c * c * 4); ombrerNappe(d, c, type, v, p); return d; });
    let ecart = 0, pas = 0, plein = 0;
    for (let i = 0; i < c * c; i++) {
      const x = (i % c + .5) / c * 2 - 1, y = (Math.floor(i / c) + .5) / c * 2 - 1;
      if (Math.hypot(x, y) > 1) assert.equal(a[i * 4 + 3], 0);
      if (a[i * 4 + 3]) plein++;
      ecart += Math.abs(a[i * 4 + 1] - z[i * 4 + 1]); pas += Math.abs(a[i * 4 + 1] - n[i * 4 + 1]);
    }
    assert.ok(plein > c * c * .3, type + v + " couvre le sol"); assert.ok(ecart < pas * 1.8 + c * c, "pas de saut de la dernière image à la première");
    assert.deepEqual(a, b);
  }
});

test("campagne : chaque prop water a un mur de collision, qui ne cache plus l'eau", () => {
  for (const w of otherWorlds) for (const z of w.zones) {
    const e = eauDeZone(w, z), n = (z.props ?? []).filter(p => p.kind === "water").length;
    if (n) { assert.ok(e.murs.size >= n, z.id + " " + e.murs.size + "/" + n); assert.ok(z.walls.length > e.murs.size); }
    else assert.equal(e?.type, z.airWells ? "inondation" : undefined);
  }
});

test("sans toile hors écran : false, l'appelant garde son dessin", () => {
  assert.equal(dessinerNappe({}, "acide", 0, 0, 10, 0), false);
  assert.equal(dessinerEau({}, {x: 0, y: 0, w: 10, h: 10, scale: 10}, [0, 0, 10, 10], {t: 0, type: "lac", rive: () => 5}), false);
});
