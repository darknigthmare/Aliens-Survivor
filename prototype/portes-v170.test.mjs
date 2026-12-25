import test from "node:test";
import assert from "node:assert/strict";
import {ouverturePorte, dessinerBattants, PORTE_ANIM} from "./portes-v170.mjs";
import {readFileSync} from "node:fs";

test("portes v1.70 : l'ouverture glisse vers l'état du moteur en PORTE_ANIM.duree, sans saut", () => {
  const etats = new Map();
  assert.equal(ouverturePorte(etats, "a", false, 0), 0, "première vue : état direct");
  let prec = 0, t = 0;
  while (t < PORTE_ANIM.duree + 0.05) {
    t += 1 / 60;
    const k = ouverturePorte(etats, "a", true, t);
    assert.ok(k >= prec && k - prec < 0.12, "monotone et lissée");
    prec = k;
  }
  assert.equal(prec, 1);
  assert.ok(ouverturePorte(etats, "a", false, t + 1 / 60) < 1, "la fermeture repart de l'état courant");
  assert.equal(ouverturePorte(new Map(), "b", true, 5), 1);
});

test("portes v1.70 : battants entiers fermée, rien ouverte, deux moitiés coupées entre les deux", () => {
  const appels = [], ctx = new Proxy({}, {get: (_, m) => (...a) => appels.push([m, ...a])});
  const img = {naturalWidth: 200, naturalHeight: 40};
  dessinerBattants(ctx, img, 100, 20, 0, 90);
  assert.deepEqual(appels.map(a => a[0]), ["drawImage"]);
  appels.length = 0; dessinerBattants(ctx, img, 100, 20, 1, 90);
  assert.equal(appels.length, 0);
  appels.length = 0; dessinerBattants(ctx, img, 100, 20, 0.5, 90);
  const dessins = appels.filter(a => a[0] === "drawImage");
  assert.equal(dessins.length, 2);
  assert.ok(appels.some(a => a[0] === "clip"));
  assert.equal(dessins[0][6], -50 - 25); // moitié gauche poussée de k × largeur / 2
  assert.equal(dessins[1][6], 25);
});

test("portes v1.70 : la vue dessine les portes hors du cache de terrain, avec l'ouverture lissée", () => {
  const vue = readFileSync(new URL("./view.mjs", import.meta.url), "utf8");
  assert.match(vue, /drawBulkhead\(ctx,def,ouverturePorte\(portesVue,def\.id,s\.doors\[def\.id\]/);
  assert.doesNotMatch(vue, /drawBulkhead\(target/);
});
