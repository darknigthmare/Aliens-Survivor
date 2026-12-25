import test from "node:test";
import assert from "node:assert/strict";
import {aretesExposees, cartesRelief, massif, megaTuile, mursHabilles, ombreContact, ombrePortee, ombrerMassif, reliefLampe, solVarie, volumeGrille} from "./relief-v174.mjs";
import {ombrerFin} from "./liquides-v173.mjs";

test("cartes de relief : une bosse s'éclaire du côté de la lampe, le vide reste noir", () => {
  const c = 32, d = new Uint8ClampedArray(c * c * 4);
  for (let j = 0; j < c; j++) for (let i = 0; i < c; i++) if (Math.hypot(i - 15.5, j - 15.5) < 10) d.set([200, 200, 200, 255], (j * c + i) * 4);
  const [e, s, o, n] = cartesRelief(d, c, c), v = (a, i, j) => a[j * c + i];
  assert.ok(v(e, 24, 16) > 60 && v(e, 7, 16) === 0);
  assert.ok(v(o, 7, 16) > 60 && v(o, 24, 16) === 0);
  assert.ok(v(s, 16, 24) > 60 && v(n, 16, 7) > 60);
  assert.equal(v(e, 1, 1), 0);
});

test("murs : aucune arête entre deux murs accolés, tout le reste est exposé", () => {
  const a = [0, 0, 10, 2], b = [4, 2, 2, 6], m = aretesExposees([a, b]);
  assert.deepEqual(m.get(a).s, [[0, 4], [6, 10]]);
  assert.deepEqual(m.get(b).n, []);
  assert.deepEqual(m.get(b).s, [[4, 6]]);
  assert.deepEqual(m.get(b).e, [[2, 8]]);
});

test("massif : reste dans le mur, le remplit presque et ne dépend que de ses paramètres", () => {
  const w = 120, h = 80, a = new Uint8ClampedArray(w * h * 4), b = new Uint8ClampedArray(w * h * 4);
  for (const g of [0, 7, 42]) {
    ombrerMassif(a, w, h, 24, 16, [120, 118, 112], g); ombrerMassif(b, w, h, 24, 16, [120, 118, 112], g);
    assert.deepEqual(a, b);
    let plein = 0; for (let k = 3; k < a.length; k += 4) plein += a[k] > 0;
    assert.ok(plein / (w * h) > .8, `rempli à ${plein / (w * h)}`); // sinon le joueur buterait sur du vide
  }
});

test("modèle posé sur un mur extérieur : le mur est dit habillé, pas les autres", () => {
  const roc = [10, 10, 20, 10], nu = [60, 10, 20, 10], z = {exterior: true, walls: [roc, nu], props: [{kind: "rock", x: 20, y: 15, w: 20, h: 10}, {kind: "road", x: 70, y: 15, w: 20, h: 10}]};
  assert.deepEqual([...mursHabilles(z)], [roc]);
});

test("détail de l'eau : écume minoritaire, ridules des deux signes", () => {
  const d = new Uint8ClampedArray(512 * 512 * 4); ombrerFin(d, 1);
  let e = 0; for (let k = 3; k < d.length; k += 4) e += d[k] > 60;
  assert.ok(e / 512 ** 2 > .02 && e / 512 ** 2 < .3, String(e / 512 ** 2));
  ombrerFin(d, 0); let clair = 0, sombre = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 20) d[k] > 100 ? clair++ : sombre++;
  assert.ok(clair > 5000 && sombre > 5000);
});

test("sans toile hors écran : chaque fonction refuse et l'appelant garde son dessin", () => {
  const im = {complete: true, naturalWidth: 8, naturalHeight: 8, src: "x"}, ctx = {globalAlpha: 1};
  assert.equal(ombrePortee(ctx, im, 0, 0, 1, 1, .2), false);
  assert.equal(ombreContact(ctx, 0, 0, 1), false);
  assert.equal(reliefLampe(ctx, im, 0, 0, 1, 1, {x: 1, y: 0, cap: Math.PI, t: 1}), false);
  assert.equal(massif(ctx, [0, 0, 5, 5], [1, 1, 1]), false);
  assert.equal(megaTuile(im), null);
  assert.equal(solVarie(im), im);
  assert.equal(volumeGrille(ctx, [0, 1], 2, 1, 0, 0, 2, 1, 32, v => !v), false);
});
