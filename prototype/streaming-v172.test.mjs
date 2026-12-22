import test from "node:test";
import assert from "node:assert/strict";
import {zonesParDistance, creerStreamer} from "./streaming-v172.mjs";

const monde = {zones: [
  {id: "a", portals: [{to: "b"}], im: ["A"]},
  {id: "b", portals: [{to: "a"}, {to: "c"}], im: ["B", "commun"]},
  {id: "c", portals: [{to: "b"}, {to: "d"}], im: ["C", "commun"]},
  {id: "d", portals: [{to: "c"}], im: ["D"]}
]};

test("streaming : distances par portails", () => {
  assert.deepEqual([...zonesParDistance(monde, "a")], [["a", 0], ["b", 1], ["c", 2], ["d", 3]]);
});

test("streaming : décode zone + voisines, libère les lointaines, rien si la zone ne change pas", async () => {
  const decodes = [], liberes = [];
  const maj = creerStreamer({images: z => z.im, decoder: im => decodes.push(im), liberer: im => liberes.push(im)});
  assert.deepEqual(maj(monde, "a"), {decodees: 3, liberees: 0, zones: 2});
  assert.equal(maj(monde, "a"), null);
  await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(decodes.sort(), ["A", "B", "commun"]);
  const s = maj(monde, "c");
  assert.equal(s.zones, 3);
  assert.deepEqual(liberes, ["A"], "A ne sert qu'à la zone a, à deux portails");
  assert.equal(s.decodees, 2, "C et D seulement : B et commun déjà décodées");
});

test("streaming : un décodage en échec sera retenté", async () => {
  let n = 0;
  const maj = creerStreamer({images: z => z.im, decoder: () => { n++; throw new Error("absente"); }, liberer: () => {}});
  maj(monde, "d"); await new Promise(r => setTimeout(r, 0));
  maj(monde, "c"); await new Promise(r => setTimeout(r, 0));
  assert.ok(n >= 5, "les images en échec sont redemandées");
});
