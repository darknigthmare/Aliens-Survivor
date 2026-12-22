import test from "node:test";
import assert from "node:assert/strict";
import {imageLOD, NIVEAUX_LOD, statsLOD} from "./lod-v172.mjs";

// Toile factice : enregistre la taille de chaque niveau construit et sa source.
class Toile {
  constructor(w, h) { this.width = w; this.height = h; this.src = null; }
  getContext() { return {drawImage: (s) => { this.src = s; }}; }
}

test("LOD : plus petit niveau ≥ affichage, réductions par moitiés, cache", () => {
  globalThis.OffscreenCanvas = Toile;
  try {
    const image = {naturalWidth: 512, naturalHeight: 256, complete: true};
    const ctx = {getTransform: () => ({a: 2, b: 0})};
    const n50 = imageLOD(ctx, image, 25); // 50 px réels
    assert.equal(n50.width, 64); assert.equal(n50.height, 32);
    assert.equal(n50.src.width, 128, "construit depuis le niveau 128");
    assert.equal(n50.src.src.width, 256); assert.equal(n50.src.src.src, image);
    const avant = statsLOD.construits;
    assert.equal(imageLOD(ctx, image, 30), imageLOD(ctx, image, 20));
    assert.equal(statsLOD.construits, avant, "cache par image et niveau");
    assert.equal(imageLOD(ctx, image, 200), image, "au-delà de 256 px : original");
    assert.equal(imageLOD(null, {naturalWidth: 48}, 10).naturalWidth, 48);
    assert.deepEqual(NIVEAUX_LOD, [64, 128, 256]);
  } finally { delete globalThis.OffscreenCanvas; }
});

test("LOD : sans toile hors écran, l'original", () => {
  const image = {naturalWidth: 512, naturalHeight: 512};
  assert.equal(imageLOD({}, image, 10), image);
});
