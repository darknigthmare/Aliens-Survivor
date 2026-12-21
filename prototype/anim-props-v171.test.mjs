import test from "node:test";
import assert from "node:assert/strict";
import {pasDeMarche, appliquerMarche} from "./marche-v171.mjs";
import {voyantsPorte, bullesAcide} from "./anim-props-v171.mjs";

const ctxEspion = () => { const appels = []; return {appels, ctx: new Proxy({}, {get: (o, k) => k in o ? o[k] : (...a) => appels.push([k, ...a]), set: (o, k, v) => (o[k] = v, true)})}; };

test("v1.71 marche : immobile, pas d'oscillation ; en marche, la phase avance ; saut ignoré", () => {
  const a = {};
  assert.equal(pasDeMarche(a, 0, 0, 10), null);
  let m;
  for (let i = 1; i <= 10; i++) m = pasDeMarche(a, i * 3, 0, 10);
  assert.ok(m && m.amp > .5 && m.phase > 0);
  for (let i = 0; i < 40; i++) m = pasDeMarche(a, 30, 0, 10);
  assert.equal(m, null, "l'amplitude retombe à l'arrêt");
  const b = {}; pasDeMarche(b, 0, 0, 10);
  assert.equal(pasDeMarche(b, 500, 0, 10), null, "une téléportation n'est pas un pas");
  const {ctx, appels} = ctxEspion(); appliquerMarche(ctx, null); assert.equal(appels.length, 0);
});

test("v1.71 voyants : vert ouverte, clignote fermée, ambre en mouvement ; bulles dessinées", () => {
  const couleur = (k, t) => { const {ctx, appels} = ctxEspion(); voyantsPorte(ctx, 64, k, t); return appels.some(c => c[0] === "arc") ? ctx.fillStyle : null; };
  assert.equal(couleur(1, 0), "#6fe08a");
  assert.equal(couleur(.5, 0), "#ffbf43");
  assert.equal(couleur(0, .1), "#ff4a3a");
  assert.equal(couleur(0, .3), null);
  const {ctx, appels} = ctxEspion(); bullesAcide(ctx, 0, 0, 15, 1.3, 4);
  assert.equal(appels.filter(c => c[0] === "arc").length, 4);
});

test("v1.71 interpolation : la pose suivante du cycle se fond selon l'avancée du pas", async () => {
  const {interPose} = await import("./film-creatures.mjs");
  const im = {complete: true, naturalWidth: 8}, frames = {stalk_a: im, passing: im, stalk_b: im, alert: im};
  assert.equal(interPose("runner", 0, "stalk_a", frames), null, "début de pas : pas de fondu");
  const mi = interPose("runner", 0.5, "stalk_a", frames);
  assert.equal(mi.pose, "passing"); assert.ok(Math.abs(mi.k - .5) < 1e-9);
  assert.equal(interPose("runner", 3.9, "passing", frames).pose, "stalk_a", "le cycle reboucle");
  assert.equal(interPose("runner", 0.5, "stalk_a", {stalk_a: im}), null, "image suivante pas prête : pas de fondu");
});
