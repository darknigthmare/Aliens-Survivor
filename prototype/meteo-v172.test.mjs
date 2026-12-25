import test from "node:test";
import assert from "node:assert/strict";
import {meteoMonde, eclair, fbm, climatDe, CLIMATS} from "./meteo-v172.mjs";

test("météo : un état cohérent par monde, dérive continue", () => {
  const w = {id: "planet4"};
  let prev = meteoMonde(w, 0);
  for (let t = .5; t < 900; t += .5) {
    const m = meteoMonde(w, t), d = Math.hypot(m.dx - prev.dx, m.dy - prev.dy);
    assert.ok(d > 0 && d <= m.vitesse * .5 * 1.25 + 1e-9, "le vent ne saute pas ni ne recule");
    assert.ok(m.couverture >= 0 && m.couverture <= 1 && m.pluie >= 0 && m.pluie <= 1);
    prev = m;
  }
  assert.equal(climatDe({id: "apres-2", site: "apres"}), CLIMATS.apres);
  assert.equal(climatDe({id: "inconnu"}), CLIMATS.defaut);
  assert.equal(meteoMonde({id: "lv223"}, 100).particule, "poussiere");
});

test("éclairs : bornés, rares, absents en mode réduit ou sans orage", () => {
  let actifs = 0, max = 0;
  for (let t = 0; t < 600; t += 1 / 30) { const e = eclair(t, .6, 3); max = Math.max(max, e); if (e > .05) actifs++; }
  assert.ok(max <= 1 && max > .5);
  assert.ok(actifs / (600 * 30) < .1, "moins de 10 % du temps");
  assert.equal(eclair(12, 0), 0);
  for (let t = 0; t < 300; t += 1) assert.equal(meteoMonde({id: "hadley"}, t, null, true).eclair, 0);
});

test("bruit fractal dans [0, 1] et continu", () => {
  for (let i = 0; i < 400; i++) {
    const x = i * .37, y = i * .11, v = fbm(x, y);
    assert.ok(v >= 0 && v <= 1);
    assert.ok(Math.abs(fbm(x + 1e-4, y) - v) < .01);
  }
});
