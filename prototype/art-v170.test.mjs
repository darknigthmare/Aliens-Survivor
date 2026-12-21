import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {TEXTURES_QUARTIER, TEXTURES_FILM, textureDeCase, styleDePorte, texturesDuFilm, dessinerTexture} from "./textures-v170.mjs";
import {PORTES_V170, dessinerPorteV170, dessinerPropV170} from "./props-v170.mjs";
import {FILM_SECTORS} from "./film-sectors.mjs";

const lot = JSON.parse(readFileSync(new URL("../data/art-v170.json", import.meta.url), "utf8"));
const lot171 = JSON.parse(readFileSync(new URL("../data/art-v171.json", import.meta.url), "utf8"));
const ids = new Set([...lot.entries, ...lot171.entries].map(e => e.id)); // v1.71 : la ruche prend ses textures dans le lot suivant

test("art v1.70 : chaque texture et porte nommée par le code existe dans le lot, ouvertures mesurées", () => {
  for (const t of [...Object.values(TEXTURES_QUARTIER), ...Object.values(TEXTURES_FILM)]) for (const n of [t.sol, t.mur].filter(Boolean)) assert.ok(ids.has(n), n);
  for (const [style, p] of Object.entries(PORTES_V170)) {
    assert.ok(ids.has(p.cadre) && ids.has(p.battant), style);
    assert.equal(p.ouverture, lot.entries.find(e => e.id === p.cadre).ouverture);
  }
});

test("art v1.70 : textures par lieu et style de porte par Survie", () => {
  assert.equal(textureDeCase({missionId: "mission_survival_f79"}, 2).sol, "tex_nostromo_sol");
  assert.equal(textureDeCase({missionId: "mission_survival_f92"}, 0).sol, "tex_fiorina_sol");
  assert.equal(textureDeCase({missionId: "mission_survival_f92"}, 5).sol, "tex_derelict_sol", "la roche reste la roche");
  assert.equal(textureDeCase({missionId: "mission_survival"}, 0).sol, "tex_quartier_sol");
  assert.equal(textureDeCase({missionId: "mission_survival"}, 3).sol, "tex_ruche_sol", "v1.71 : la ruche a son sol de résine");
  assert.equal(textureDeCase({missionId: "mission_survival"}, 6).sol, undefined, "le sol de coque v1.45 est gardé");
  assert.equal(styleDePorte({missionId: "mission_survival_derelict"}), "derelict");
  assert.equal(styleDePorte({missionId: "mission_survival_f79"}), "nostromo");
  assert.equal(styleDePorte({missionId: "mission_survival"}), "quartier");
  assert.equal(texturesDuFilm({palette: FILM_SECTORS.mission_survival_f92.palette}).porte, "fiorina");
  assert.equal(texturesDuFilm({palette: {}}), null);
});

test("art v1.70 : sans image chargée (Node), chaque dessin rend false et laisse le procédural", () => {
  const ctx = new Proxy({}, {get: () => () => assert.fail("rien ne doit être dessiné")});
  assert.equal(dessinerTexture(ctx, "tex_quartier_sol", 0, 0), false);
  assert.equal(dessinerPropV170(ctx, "prop_cuve", 0, 0, 20), false);
  assert.equal(dessinerPorteV170(ctx, "quartier", 96, 0.5), false);
});

test("art v1.70 : la tourelle refusée par le filtre du service n'est ni dans le lot ni dans le code", () => {
  assert.ok(![...ids].some(id => id.includes("tourelle")));
  for (const f of ["props-v170.mjs", "textures-v170.mjs", "quartiers-art-v144.mjs"]) assert.doesNotMatch(readFileSync(new URL("./" + f, import.meta.url), "utf8"), /prop_tourelle/);
});
