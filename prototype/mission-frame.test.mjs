import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync, readdirSync} from "node:fs";
import {FRAMES, missionFrame, frameOfLink, frameBanner, placeLabel, citesFilmCharacter} from "./mission-frame.mjs";
import {MISSION_DEFS} from "./core.mjs";
import {FILM_MISSIONS} from "./franchise-roster.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {MISSIONS} from "./world-career.mjs";

const here = name => new URL(name, import.meta.url);

test("les missions de Hadley sont dans le cadre du film", () => {
  for (const mission of ["mission_survival", "mission_survival_endless", "mission_survival_apc", "mission_extract",
    "mission_hunt_lv426", "mission_queen_operation", "mission_queen_lv426", "mission_sentry_drill"])
    assert.equal(missionFrame({mission}), FRAMES.film, mission);
  assert.equal(missionFrame({world: "hadley"}), FRAMES.film);
  assert.equal(missionFrame({world: hadleyHorde.id}), FRAMES.film);
  assert.equal(frameBanner(FRAMES.film), "Le film");
});

test("la campagne de Hadley est avant le film, et elle seule", () => {
  assert.equal(missionFrame({world: hadley.id, campaign: true}), FRAMES.before);
  assert.equal(frameBanner(FRAMES.before), "Avant le film");
  assert.equal(missionFrame({world: hadleyHorde.id, campaign: true}), FRAMES.film);
  assert.equal(missionFrame({world: "nostromo", campaign: true}), FRAMES.simulation);
});

test("Survies de film, Route de la Betty et expéditions hors de Hadley sont des simulations", () => {
  assert.ok(FILM_MISSIONS.length >= 6);
  for (const mission of FILM_MISSIONS) {
    assert.equal(missionFrame({mission}), FRAMES.simulation, mission);
    assert.equal(frameBanner(FRAMES.simulation, mission), "Simulation de horde");
  }
  assert.equal(missionFrame({mission: "mission_betty_route"}), FRAMES.simulation);
  assert.equal(frameBanner(FRAMES.simulation, "mission_betty_route"), "Simulation");
  assert.ok(otherWorlds.length >= 4);
  for (const world of otherWorlds) assert.equal(missionFrame({world: world.id}), FRAMES.simulation, world.id);
});

test("tout contrat du moteur a un cadre, sauf le Transit de Sévastopol (non décidé)", () => {
  const none = Object.keys(MISSION_DEFS).filter(mission => !missionFrame({mission}));
  assert.deepEqual(none, ["mission_seegson_lockdown"]);
  assert.equal(missionFrame(), null);
  assert.equal(missionFrame({mission: "inconnu"}), null);
  assert.equal(frameBanner(null), "");
});

test("chaque lien de mission de l'accueil reçoit un cadre", () => {
  const html = readFileSync(here("./accueil.html"), "utf8");
  const links = [...html.matchAll(/href="\.\/(?:index|expedition)\.html\?([^"]+)"/g)].map(m => m[1].replaceAll("&amp;", "&"));
  assert.ok(links.length >= 20);
  for (const search of links) {
    if (search.includes("mission_seegson_lockdown")) continue;
    assert.ok(frameOfLink(search), search);
  }
  assert.equal(frameOfLink("monde=hadley&campagne=1"), FRAMES.before);
  assert.equal(frameOfLink("monde=hadley"), FRAMES.film);
  assert.equal(frameOfLink("contrat=mission_survival_f79"), FRAMES.simulation);
});

test("les écrans d'entrée branchent la fonction de cadre", () => {
  for (const file of ["accueil.mjs", "world-view.mjs", "view.mjs"])
    assert.match(readFileSync(here("./" + file), "utf8"), /frameBanner\(/, file);
});

test("en campagne, les lieux de Hadley ne portent pas le nom d'un personnage du film", () => {
  assert.equal(placeLabel("Laboratoire de Bishop", true), "Laboratoire du Medlab");
  assert.equal(placeLabel("Medlab · conduit de Bishop", true), "Conduit du Medlab");
  assert.equal(placeLabel("Laboratoire de Bishop", false), "Laboratoire de Bishop");
  let seen = 0;
  for (const zone of hadley.zones) {
    assert.equal(citesFilmCharacter(zone.name), null, zone.name);
    for (const item of [...zone.landmarks, ...zone.portals]) {
      if (typeof item.label !== "string") continue;
      seen++;
      assert.equal(citesFilmCharacter(placeLabel(item.label, true)), null, item.label);
    }
  }
  assert.ok(seen > 20);
  assert.equal(citesFilmCharacter("Laboratoire de Bishop"), "Bishop");
  assert.equal(citesFilmCharacter("bishopConduit"), null);
});

test("aucune chaîne affichée de la campagne ne cite un personnage du film", () => {
  for (const mission of MISSIONS)
    for (const value of Object.values(mission))
      if (typeof value === "string") assert.equal(citesFilmCharacter(value), null, value);
  // Chaînes littérales des modules de la campagne et de l'expédition (hors tests et hors commentaires).
  const files = readdirSync(here("./")).filter(f => /^(world|expedition)-.*\.mjs$/.test(f) && !f.endsWith(".test.mjs") &&
    !/^world-(hadley|auriga|renaissance|prometheus|sites|romulus-huggers|swimmer)\.mjs$/.test(f));
  assert.ok(files.length > 30);
  for (const file of files) {
    const source = readFileSync(here("./" + file), "utf8");
    for (const [literal] of source.matchAll(/"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g))
      assert.equal(citesFilmCharacter(literal), null, file + " : " + literal.slice(0, 80));
  }
  // world-hadley.mjs est partagé avec le cadre « Le film » : ses seuls noms de personnage passent par placeLabel.
  const hadleySource = readFileSync(here("./world-hadley.mjs"), "utf8");
  for (const [literal] of hadleySource.matchAll(/"(?:[^"\\\n]|\\.)*"/g))
    assert.equal(citesFilmCharacter(placeLabel(literal.slice(1, -1), true)), null, literal);
});

test("Survie du Derelict : le lien du menu porte le cadre « Création du jeu », non « Le film »", async () => {
  const {FRAMES, frameOfLink, frameBanner, missionFrame} = await import("./mission-frame.mjs");
  const lien = "?contrat=mission_survival&lieu=derelict";
  assert.equal(frameOfLink(lien), FRAMES.creation);
  assert.equal(frameBanner(frameOfLink(lien), "mission_survival"), "Création du jeu");
  assert.equal(frameOfLink("?contrat=mission_survival"), FRAMES.film, "Hadley garde « Le film »");
  assert.equal(frameOfLink(lien + "&plan=ancien"), FRAMES.film, "ancien plan : c'est Hadley");
  assert.equal(missionFrame({mission: "mission_survival"}), FRAMES.film);
});
