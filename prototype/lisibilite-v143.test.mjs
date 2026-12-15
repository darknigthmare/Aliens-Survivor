// v1.43 — lisibilité (bible 178 §8) : avis de contrat verrouillé, cartes fermées, sans fin, opérateurs, ordres, couteau.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, MISSION_DEFS} from "./core.mjs";
import {LISIBILITE_V143, avisContratVerrouille, canalCarteFermee, cibleCarteFermee, flecheObjectif, dessinerFlecheObjectif,
  titreContrat, indiceOperateurs} from "./lisibilite-v143.mjs";
import {CLOSED_MISSIONS_ALL, CLOSED_MAPS} from "./cartes-fermees-v142.mjs";
import {CARTES_SANS_FIN} from "./cartes-sans-fin-v142.mjs";
import {missionAccess, newProgression} from "./progression.mjs";
import {ARCHETYPE_EQUIPMENT, ARCHETYPE_HERO_IDS} from "./archetypes-v142.mjs";
import {COLONIAL_CREW, crewAllowed, fillCrewSelect} from "./smartgun-crew.mjs";
import {drawArmeBlockout, LAME_ARC} from "./armes-v142.mjs";
import {lignesOrdresEnVigueur, ORDRES_HUD_MAX} from "./survie-v143-panel.mjs";
import {ORDRE_IDS, ordreDef} from "./survie-ordres-v143.mjs";
import {apresReglages, beginApres} from "./campagne-apres-v142.mjs";
import {CRATE} from "./survival.mjs";

const lire = f => fs.readFileSync(new URL(f, import.meta.url), "utf8");
const toile = () => { const appels = []; return new Proxy({appels}, {get: (o, k) => k in o ? o[k] : (...a) => { appels.push([k, ...a]); }, set: (o, k, v) => { o[k] = v; return true; }}); };

test("contrat verrouillé demandé par l'adresse : le message nomme le contrat, la condition et le repli ; le verrou reste", () => {
  const profil = {unlocks: [], progression: newProgression()}, id = "mission_salvage", acces = missionAccess(profil, id);
  assert.equal(acces.allowed, false, "le verrou lui-même reste");
  const texte = avisContratVerrouille(MISSION_DEFS[id].label, acces.reason, MISSION_DEFS.mission_extract.label);
  assert.ok(texte.includes("« " + MISSION_DEFS[id].label + " »") && texte.includes(acces.reason) && texte.includes(MISSION_DEFS.mission_extract.label));
  assert.match(texte, /verrouillé/);
  const vue = lire("./view.mjs");
  assert.match(vue, /entryAccessNotice=avisContratVerrouille\(MISSION_DEFS\[rawContract\]\.label,missionAccess\(profile,rawContract\)\.reason/);
  assert.match(vue, /const requestedContract=entryRun\?rawContract:modeLocked\(rawContract\)\?null:rawContract;/, "repli inchangé");
});

test("cartes fermées : le bandeau nomme le lieu et le cadre Simulation, jamais « Avant-poste »", () => {
  const vus = new Set();
  for (const id of CLOSED_MISSIONS_ALL) {
    const canal = canalCarteFermee(id);
    assert.match(canal, /^Simulation · /, id);
    assert.ok(canal.includes(CLOSED_MAPS[id].place.split("·")[0].trim()), id);
    assert.doesNotMatch(canal, /Avant-poste/);
    vus.add(canal);
  }
  assert.equal(vus.size, CLOSED_MISSIONS_ALL.length, "un bandeau par lieu");
  assert.equal(canalCarteFermee("mission_survival"), null);
  assert.match(lire("./view.mjs"), /ferme=canalCarteFermee\(mission\);\s*if\(ferme\)return ferme;/);
});

test("cartes fermées : la flèche vise la balise en cours, puis l'extraction ; elle s'efface près de la cible", () => {
  for (const id of CLOSED_MISSIONS_ALL) {
    const s = create(7, MISSION_DEFS[id].starter, id), def = CLOSED_MAPS[id];
    def.objectives.forEach((o, i) => {
      s.closed.step = i;
      const c = cibleCarteFermee(s), f = flecheObjectif(s);
      assert.deepEqual({x: c.x, y: c.y}, {x: o.point.x, y: o.point.y}, id + " objectif " + i);
      assert.equal(c.label, "BALISE " + (i + 1));
      if (!f) { assert.ok(Math.hypot(o.point.x - s.p.x, o.point.y - s.p.y) <= LISIBILITE_V143.arrowHide); return; }
      assert.ok(Math.abs(Math.atan2(o.point.y - s.p.y, o.point.x - s.p.x) - f.angle) < 1e-9);
      assert.ok(Math.abs(Math.hypot(f.x - s.p.x, f.y - s.p.y) - LISIBILITE_V143.arrowRadius) < 1e-6);
      assert.equal(f.metres, Math.round(f.distance / LISIBILITE_V143.metre));
    });
    s.closed.step = 0; s.p.x = def.objectives[0].point.x + 10; s.p.y = def.objectives[0].point.y;
    assert.equal(flecheObjectif(s), null, "à portée : pas de flèche");
    s.closed.step = def.objectives.length; s.bossDefeated = false;
    assert.equal(cibleCarteFermee(s), null, "pendant le chef : pas de flèche");
    s.bossDefeated = true; s.p.x = def.start.x; s.p.y = def.start.y;
    assert.deepEqual({x: cibleCarteFermee(s).x, y: cibleCarteFermee(s).y}, {x: s.exit.x, y: s.exit.y});
    assert.match(cibleCarteFermee(s).label, /^EXTRACTION · /);
    const ctx = toile();
    assert.equal(dessinerFlecheObjectif(ctx, s), true);
    assert.ok(ctx.appels.some(a => a[0] === "fillText" && /^EXTRACTION · .* m$/.test(a[1])));
    assert.ok(!ctx.appels.some(a => a[0] === "drawImage"), "formes simples seulement (BLOCKOUT)");
    s.state = "dead"; assert.equal(dessinerFlecheObjectif(toile(), s), false);
  }
  assert.equal(cibleCarteFermee(create(7, "weapon_m41a", "mission_extract")), null, "hors carte fermée : rien");
  assert.match(lire("./view.mjs"), /if\(s\.closed\)dessinerFlecheObjectif\(ctx,s\);/);
});

test("carte sans fin : le titre du HUD dit « Sans fin : <lieu> »", () => {
  for (const v of CARTES_SANS_FIN) {
    const titre = titreContrat(MISSION_DEFS[v.mission].label, v);
    assert.equal(titre, "Sans fin : " + v.lieu);
    assert.doesNotMatch(titre, /Survie/);
    assert.equal(titreContrat(MISSION_DEFS[v.mission].label), MISSION_DEFS[v.mission].label, "hors séance sans fin : titre du contrat");
  }
  assert.match(lire("./view.mjs"), /titreContrat\(MISSION_DEFS\[s\.missionId\]\.label,enSansFin\(\)\?sansFin\.variante:null\)/);
});

test("archétypes : la ligne nomme les opérateurs liés à une autre arme ; la règle crewAllowed ne change pas", () => {
  const liens = Object.entries(ARCHETYPE_EQUIPMENT), nom = id => COLONIAL_CREW[id], arme = id => id;
  assert.equal(liens.length, ARCHETYPE_HERO_IDS.length);
  const texte = indiceOperateurs("weapon_m41a", liens, nom, arme);
  assert.match(texte, /^D’autres opérateurs sont liés à une arme : /);
  for (const [crew, w] of liens) {
    assert.equal(typeof COLONIAL_CREW[crew], "string", crew);
    assert.equal(crewAllowed(crew, w), true); 
    assert.equal(texte.includes(nom(crew) + " (" + w + ")"), w !== "weapon_m41a", crew);
    assert.equal(indiceOperateurs(w, liens, nom, arme).includes(nom(crew) + " ("), false, "l'opérateur de l'arme choisie est déjà dans la liste");
  }
  assert.equal(indiceOperateurs("weapon_m41a", liens, nom, arme, () => false), "", "rien d'admis : ligne vide");
  // Règle inchangée : la liste ne contient toujours que les opérateurs de l'arme.
  const options = [], select = {value: "", options, replaceChildren() { options.length = 0; }, add(o) { options.push(o); }};
  globalThis.Option ??= function (text, value) { this.text = text; this.value = value; };
  fillCrewSelect(select, "weapon_m41a", "marine");
  assert.deepEqual(options.map(o => o.value).filter(id => ARCHETYPE_EQUIPMENT[id] && ARCHETYPE_EQUIPMENT[id] !== "weapon_m41a"), []);
  assert.match(lire("./view.mjs"), /afficherIndiceOperateurs\(crewSelect,indiceOperateurs\(loadoutSelect\.value/);
});

test("ordres en vigueur : liste courte pour le HUD, vide sans ordre", () => {
  assert.deepEqual(lignesOrdresEnVigueur({}), []);
  assert.deepEqual(lignesOrdresEnVigueur({v143: {ordres: {acceptes: []}}}), []);
  const deux = lignesOrdresEnVigueur({v143: {ordres: {acceptes: ORDRE_IDS.slice(0, 2)}}});
  assert.equal(deux.length, 2);
  deux.forEach((l, i) => { const d = ordreDef(ORDRE_IDS[i]); assert.equal(l, d.label + " · " + d.avantage + " · " + d.cout); });
  if (ORDRE_IDS.length > ORDRES_HUD_MAX) {
    const tous = lignesOrdresEnVigueur({v143: {ordres: {acceptes: [...ORDRE_IDS]}}});
    assert.equal(tous.length, ORDRES_HUD_MAX + 1); assert.match(tous.at(-1), /^\+ \d+ autre/);
  }
  assert.match(lire("./survie-v143-panel.mjs"), /export function panneauOrdresV143\(s\) \{\n  bandeauOrdres\(s\);/);
});

test("couteau : arc de coup bref pendant l'effet de mêlée, rien de plus au repos", () => {
  const run = {weaponId: "weapon_combat_knife", tick: 100, p: {x: 50, y: 50, r: 8, angle: 0}, effects: []};
  const repos = toile(); assert.equal(drawArmeBlockout(repos, run), true);
  assert.equal(repos.appels.filter(a => a[0] === "arc").length, 0);
  run.effects.push({x: 50, y: 50, angle: .3, range: 46, half: .9, until: 100 + LAME_ARC.ticks, kind: "prod"});
  const coup = toile(); drawArmeBlockout(coup, run);
  const arcs = coup.appels.filter(a => a[0] === "arc");
  assert.equal(arcs.length, 2, "liseré sombre et arc clair");
  assert.ok(arcs.every(a => Math.abs(a[3] - 46 * LAME_ARC.radius) < 1e-9 && a[5] > a[4]));
  run.tick = 100 + LAME_ARC.ticks;
  const fini = toile(); drawArmeBlockout(fini, run);
  assert.equal(fini.appels.filter(a => a[0] === "arc").length, 0, "l'arc ne dure que le temps du coup");
  const autre = toile(); drawArmeBlockout(autre, {...run, tick: 100, weaponId: "weapon_fiorina_axe"});
  assert.ok(!coup.appels.some(a => a[0] === "drawImage"));
});

test("campagne « Après » : mort définitive et difficulté dans le bandeau ; note de l'expédition de survie retirée", () => {
  const dure = beginApres({death: "permanent", difficulty: "nightmare"});
  assert.equal(apresReglages(dure), "Mort définitive · Difficulté Cauchemar");
  assert.match(apresReglages(beginApres({})), /^Mort non définitive · Difficulté /);
  assert.equal(apresReglages({}), "");
  const vue = lire("./world-view.mjs");
  assert.match(vue, /apresCard\(s\)\.title\+" · "\+apresReglages\(s\)/);
  assert.match(vue, /if\(apresMode\)\{\$\("world-access-note"\)\.textContent=accessNotice;/);
});

test("le commentaire des caisses communes annonce la valeur du code", () => {
  assert.equal(CRATE.chance, .0016, "valeur inchangée");
  const source = lire("./survival.mjs");
  assert.ok(source.includes("0.16 % of kills") && !source.includes("0.5 % of kills"));
});
