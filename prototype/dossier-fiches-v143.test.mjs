// Fiches de Dossier du contenu v1.42 et v1.43 : registre, couverture des lots 1 à 4, textes, crochets
// d'affichage, et décompte verrouillé de dossier-sheets.mjs laissé tel quel.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {DOSSIER_SHEETS, reachableDossiers, dossierSheet, CANON_CLASSES} from "./dossier-sheets.mjs";
import {CASTES} from "./castes-v142.mjs";
import {ARMES_V142_IDS} from "./armes-v142.mjs";
import {ARCHETYPE_HERO_IDS, FACTION_IDS, FACTION_SQUAD_IDS} from "./archetypes-v142.mjs";
import {CLOSED_MISSIONS_ALL} from "./cartes-fermees-v142.mjs";
import {CARTES_SANS_FIN} from "./cartes-sans-fin-v142.mjs";
import {LOT2_CASTE_IDS, LOT2_ARMES_IDS} from "./contenu-lot2-v142.mjs";
import {LOT3_CASTE_IDS, LOT3_ARMES_IDS, LOT3_PNJ_IDS} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTE_IDS, LOT4_ARMES_IDS, LOT4_PNJ_IDS, LOT4_ARMES_DEFS, LOT4_TOOL_LABEL} from "./contenu-lot4-v143.mjs";
import {FICHES_V143, FICHES_V143_CLASSEMENTS, FICHES_V143_FAMILLES, FICHES_V143_SOURCES, FICHES_V143_STATUT, FICHES_V143_VERIFY,
  ficheV143, ficheV143ParDossier, fichesV143Repertoire, ficheV143Ligne, repertoireV143, fichesV143Registry} from "./dossier-fiches-v143.mjs";

const read = name => fs.readFileSync(new URL(name, import.meta.url), "utf8");
const data = JSON.parse(read("../data/dossier-fiches.v143.json"));
const canonOf = s => /^[FPC]\d\d$/.test(s) ? "canon_film" : /^G\d\d$/.test(s) ? "licensed_game" : s === "EXT" ? "extended" : "ori";
const STATUT = ` Statut : ${FICHES_V143_STATUT}, ${FICHES_V143_VERIFY}.`;

test("registre des fiches : identique au code, décompte par famille, rien de déclaré fidèle", () => {
  assert.deepEqual(data, JSON.parse(JSON.stringify(fichesV143Registry())));
  assert.equal(data.version, "1.43"); assert.equal(data.productionReady, false); assert.equal(data.lockedCountUntouched, true);
  assert.equal(data.total, data.fiches.length);
  assert.equal(Object.values(data.counts).reduce((a, b) => a + b, 0), data.total);
  assert.deepEqual(Object.keys(data.counts), Object.keys(FICHES_V143_FAMILLES));
  assert.ok(!/film_seen|game_seen/.test(JSON.stringify(data)));
});

test("couverture : une fiche par caste, arme, archétype, faction, carte et PNJ des lots 1 à 4", () => {
  const ids = new Set(FICHES_V143().map(f => f.id));
  assert.equal(ids.size, FICHES_V143().length, "identifiants uniques");
  const want = {
    caste: [...CASTES.map(x => x.id), ...LOT2_CASTE_IDS, ...LOT3_CASTE_IDS, ...LOT4_CASTE_IDS],
    arme: [...ARMES_V142_IDS, ...LOT2_ARMES_IDS, ...LOT3_ARMES_IDS, ...LOT4_ARMES_IDS],
    archetype: [...ARCHETYPE_HERO_IDS, "comportement_layer", "comportement_skirmisher"],
    faction: [...FACTION_SQUAD_IDS.map(id => "escouade_" + id), ...FACTION_IDS],
    carte: [...CLOSED_MISSIONS_ALL, ...CARTES_SANS_FIN.map(x => x.id)],
    pnj: [...LOT3_PNJ_IDS, ...LOT4_PNJ_IDS]
  };
  for (const [famille, keys] of Object.entries(want)) {
    assert.equal(data.counts[famille], keys.length, famille);
    for (const k of keys) assert.ok(ficheV143(`fiche:${famille}:${k}`), `fiche absente : ${famille} ${k}`);
  }
  assert.equal(FICHES_V143().length, Object.values(want).flat().length);
});

for (const f of FICHES_V143()) {
  test("fiche " + f.id + " : nom, source, classement, statut BLOCKOUT à vérifier, deux ou trois phrases originales", () => {
    assert.match(f.id, /^fiche:(caste|arme|archetype|faction|carte|pnj):[a-z0-9_]+$/);
    assert.ok(f.title && f.title.trim() === f.title);
    assert.ok(Object.hasOwn(FICHES_V143_SOURCES, f.source), "code d'œuvre inconnu : " + f.source);
    assert.equal(f.sourceLabel, FICHES_V143_SOURCES[f.source]);
    assert.ok(CANON_CLASSES.includes(f.canon)); assert.equal(f.classement, FICHES_V143_CLASSEMENTS[f.canon]);
    // Un rôle générique ou une copie ORI peut porter le code d'une œuvre pour son cadre : il reste classé ORI.
    assert.ok(f.canon === canonOf(f.source) || f.canon === "ori", "classement incohérent avec la source");
    assert.equal(f.statut, "BLOCKOUT"); assert.equal(f.verification, "à vérifier sur l'œuvre");
    assert.ok(f.text.endsWith(STATUT), "la fiche affiche son statut");
    const body = f.text.slice(0, -STATUT.length), phrases = body.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/);
    assert.ok(phrases.length >= 2 && phrases.length <= 3, phrases.length + " phrases");
    assert.ok(body.length >= 120 && body.length <= 520, body.length + " caractères");
    assert.ok(!/[«"“][^»"”]{60,}[»"”]/.test(body), "aucune citation longue");
    assert.ok(!/\b(undefined|null|NaN)\b/.test(f.text));
    assert.ok(f.dossierId === null || /^(enemy|weapon|place):[a-z0-9_]+$/.test(f.dossierId));
    assert.ok(ficheV143Ligne(f).startsWith(f.title + " — " + f.classement + " ("));
  });
}

test("outil détourné : la fiche d'un outil de l'œuvre le dit, celle d'une arme non", () => {
  for (const id of LOT4_ARMES_IDS) assert.equal(ficheV143("fiche:arme:" + id).text.includes(LOT4_TOOL_LABEL), Boolean(LOT4_ARMES_DEFS[id].tool), id);
});

test("décompte verrouillé : aucune fiche nouvelle dans dossier-sheets.mjs ni dans les Dossiers atteignables", () => {
  const sheets = DOSSIER_SHEETS(), reach = new Set(reachableDossiers());
  for (const f of FICHES_V143()) {
    assert.ok(!sheets.has(f.id), f.id);
    assert.ok(!reach.has(f.id), f.id);
    if (f.famille === "arme" || f.famille === "carte") assert.ok(!reach.has(f.dossierId), f.id + " : hors du décompte verrouillé");
    if (f.famille === "caste" || f.famille === "faction" || f.famille === "pnj") assert.equal(dossierSheet(f.dossierId ?? f.id), null, f.id + " : aucune fiche dans l'ancien module");
  }
  assert.ok(!/dossier-fiches-v143/.test(read("./dossier-sheets.mjs")), "l'ancien module ne dépend pas du nouveau");
});

test("affichage : fiche d'un Dossier découvert, répertoire des fiches sans Dossier, crochets posés dans le panneau", () => {
  assert.equal(ficheV143ParDossier("enemy:fr_c17_facehugger").id, "fiche:caste:fr_c17_facehugger");
  assert.equal(ficheV143ParDossier("weapon:weapon_power_loader").id, "fiche:arme:weapon_power_loader");
  assert.equal(ficheV143ParDossier("place:mission_carte_sulaco").id, "fiche:carte:mission_carte_sulaco");
  assert.equal(ficheV143ParDossier("enemy:warrior"), null, "les Dossiers antérieurs gardent leur fiche d'origine");
  assert.equal(ficheV143ParDossier("weapon:weapon_m41a"), null);
  const rep = fichesV143Repertoire();
  assert.ok(rep.length > 0 && rep.every(f => f.dossierId === null));
  assert.deepEqual([...new Set(rep.map(f => f.famille))].sort(), ["archetype", "carte", "faction", "pnj"]);
  assert.equal(rep.length + FICHES_V143().filter(f => f.dossierId).length, FICHES_V143().length);
  const el = (tag, text, attrs = {}) => ({tag, text, attrs, kids: [], append(...k) { this.kids.push(...k); }});
  const block = repertoireV143(el);
  assert.equal(block.tag, "details"); assert.match(block.kids[0].text, new RegExp("\\(" + rep.length + "\\)"));
  assert.equal(block.kids[1].kids.length, rep.length);
  assert.ok(block.kids[1].kids.every(li => li.tag === "li" && li.text.includes("BLOCKOUT") && CANON_CLASSES.includes(li.attrs["data-canon"])));
  const panel = read("./meta-panel.mjs");
  assert.ok(panel.includes("ficheV143ParDossier(id) ?? dossierSheet(id)") && panel.includes("repertoireV143(el)"));
});
