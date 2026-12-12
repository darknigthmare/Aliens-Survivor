import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {ERA_LABELS, FILM_HEROES, filmHero, eraLabel, crewDisplayName, orderCrew} from "./era-labels.mjs";
import {FILM_MISSIONS, filmOf} from "./franchise-roster.mjs";
import {CREW_SOURCES} from "./franchise-arsenal.mjs";
import {crewAllowedIn} from "./survival.mjs";
import {COLONIAL_CREW} from "./smartgun-crew.mjs";
import {HERO_DEFS} from "./heroes.mjs";
import {create} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";

test("BL-LORE-04 : chaque Survie de film a un libellé d'époque pour le héros par défaut", () => {
  const expected = {mission_survival_f79: "Membre d’équipage", mission_survival_f92: "Détenu", mission_survival_f97: "Mercenaire",
    mission_survival_p12: "Membre de l’expédition", mission_survival_c17: "Colon", mission_survival_f24: "Récupérateur"};
  assert.deepEqual([...FILM_MISSIONS].sort(), Object.keys(expected).sort());
  for (const [mission, label] of Object.entries(expected)) {
    assert.equal(eraLabel(mission), label);
    assert.equal(crewDisplayName(mission, "marine"), label);
    assert.equal(crewDisplayName(mission, undefined), label);
    assert.ok(ERA_LABELS[filmOf(mission)]);
  }
  for (const mission of ["mission_survival", "mission_survival_apc", "mission_extract", "mission_salvage"])
    assert.equal(crewDisplayName(mission, "marine"), "Marine colonial");
  assert.equal(crewDisplayName("mission_survival_f97", "annalee_call"), COLONIAL_CREW.annalee_call);
});

test("BL-LORE-04 : le héros du film est proposé en premier quand le chapitre en a un", () => {
  assert.equal(filmHero("mission_survival_f97"), "annalee_call");
  assert.equal(filmHero("mission_survival_c17"), "walter");
  assert.equal(filmHero("mission_survival_f24"), "rain_carradine");
  for (const mission of ["mission_survival_f79", "mission_survival_f92", "mission_survival_p12", "mission_survival"])
    assert.equal(filmHero(mission), null, mission);
  for (const [film, hero] of Object.entries(FILM_HEROES)) {
    assert.equal(CREW_SOURCES[hero], film, hero);
    assert.ok(crewAllowedIn("mission_survival_" + film.toLowerCase(), hero), hero);
  }
  assert.deepEqual(orderCrew("mission_survival_c17", ["marine", "walter"]), ["walter", "marine"]);
  assert.deepEqual(orderCrew("mission_survival_c17", ["marine"]), ["marine"]);
  assert.deepEqual(orderCrew("mission_survival", ["marine", "dwayne_hicks"]), ["marine", "dwayne_hicks"]);
});

test("BL-LORE-04 : statistiques, identifiant et sauvegardes du héros par défaut sont inchangés", () => {
  assert.equal(HERO_DEFS.marine.name, "Marine colonial");
  assert.equal(COLONIAL_CREW.marine, "Marine colonial");
  const film = create(4, "weapon_nostromo_incinerator", "mission_survival_f79");
  assert.equal(film.crewId, "marine");
  const text = serializeRun(film);
  assert.doesNotMatch(text, /Membre d/);
  assert.equal(serializeRun(restoreRun(text)), text);
  const view = readFileSync(new URL("./view.mjs", import.meta.url), "utf8");
  assert.match(view, /crewDisplayName\(/);
  assert.match(view, /filmHero\(/);
});
