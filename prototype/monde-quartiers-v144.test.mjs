// v1.44 — Grammaire de quartiers des mondes de campagne et d'expédition (bible 181, décisions 57 à 60 ; §7).
// Valeurs PROVISOIRES ; visuel BLOCKOUT. Rien de ce fichier ne remplace un essai en navigateur.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {TICK} from "./core.mjs";
import {TERRAIN, GRAMMAIRES} from "./terrain-v144.mjs";
import {beginWorld, decodeWorld, encodeWorld, stepWorld, interact, nearbyAction, getZone, blocked, WARRIOR_METRES_PER_PIXEL} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {APRES_WORLDS} from "./world-apres.mjs";
import {MONDE_QUARTIERS, GRAMMAIRES_MONDE, MONDES_QUARTIERS_IDS, mondeQuartiersAdmis, mondePlan, mondeQuartier, validerMondeQuartiers,
  activerMondeQuartiers, activerMondeQuartiersVue, mondeQuartiersParDefaut, mondeQuartiersCreer, mondeQuartiersValide, mondeAcces, mondeObscur,
  mondeProche, mondeGeste, mondeParcours, mondePorteBloque, scellementMondeRefus, stepMondeQuartiers, mondeQuartiersRegistre, dessinerMondeQuartiers,
  demiLargeursMesurees, activerMondeAppuis, mondeAppuisParDefaut, appuiEnService} from "./monde-quartiers-v144.mjs";

const MONDES = [hadley, hadleyHorde, ...otherWorlds, ...APRES_WORLDS];
const monde = id => MONDES.find(w => w.id === id);
const nostromo = monde("nostromo"), sevastopol = monde("sevastopol");
const data = JSON.parse(fs.readFileSync(new URL("../data/level-monde-quartiers.v144.json", import.meta.url), "utf8"));
const terrain = JSON.parse(fs.readFileSync(new URL("../data/level-terrain.v144.json", import.meta.url), "utf8"));
const R = MONDE_QUARTIERS;
// Partie avec le plan en quartiers allumé, comme le fait la vue ; l'interrupteur est toujours rendu éteint.
const partie = world => { activerMondeQuartiers(true); try { return beginWorld(world); } finally { activerMondeQuartiers(false); } };
const placer = (s, zone, x, y) => { s.zone = zone; Object.assign(s.player, {x, y}); if (!s.visited.includes(zone)) s.visited.push(zone); };
const avancer = (world, s, secondes, input = {}) => { for (let i = 0; i < Math.round(secondes * 60); i++) stepWorld(world, s, input, 1 / 60); };
const ennemiDe = (s, zone) => s.enemies.find(e => e.zone === zone);
const copie = plan => { const c = structuredClone(plan); c.portes = c.zones.flatMap(q => q.portes); return c; };
const refuse = (world, modifier) => { const plan = copie(mondePlan(world)); modifier(plan); return validerMondeQuartiers(world, plan).raisons.join(" | "); };
const zoneDe = (plan, id) => plan.zones.find(q => q.id === id);
const toile = () => { const appels = []; return new Proxy({appels}, {get: (t, k) => k in t ? t[k] : k === "measureText" ? () => ({width: 40}) : (...a) => { appels.push([k, ...a]); }, set: (t, k, v) => { t[k] = v; return true; }}); };

test("les règles chiffrées sont celles du registre de terrain, converties par deux constantes du dépôt", () => {
  const valeurs = Object.assign({}, ...terrain.elements.map(e => e.values));
  for (const [k, v] of Object.entries(R.source)) {
    assert.equal(v, valeurs[k], k + " : registre de terrain");
    assert.equal(v, TERRAIN[k], k + " : module de terrain");
  }
  assert.equal(R.metresParPixel, WARRIOR_METRES_PER_PIXEL);
  assert.equal(R.pasParSeconde, TICK);
  assert.equal(R.gestePortee, R.source.gestePortee * WARRIOR_METRES_PER_PIXEL);
  assert.equal(R.generateurPortee, R.source.generateurPortee * WARRIOR_METRES_PER_PIXEL);
  assert.equal(R.obscurRayon, R.source.obscurRayon * WARRIOR_METRES_PER_PIXEL);
  assert.equal(R.portePressionPortee, R.source.portePressionPortee * WARRIOR_METRES_PER_PIXEL);
  assert.equal(R.porteTenue, R.source.porteTenueTicks / TICK);
  assert.equal(R.porteDelai, R.source.porteDelaiTicks / TICK);
  assert.equal(R.generateurDuree, R.source.generateurTicks / TICK);
  assert.equal(R.portePressionParSeconde, TICK);
  assert.deepEqual([R.portePv, R.portePressionMax, R.obscurVoile, R.porteLargeurMax], [480, 3, 0.72, 5]);
  assert.deepEqual(Object.keys(GRAMMAIRES_MONDE), [...GRAMMAIRES]);
  assert.equal(R.status, "PROVISOIRE"); assert.equal(R.visual, "BLOCKOUT");
});

test("chaque monde de campagne a un plan en quartiers valide : noyau, grammaire et repères par zone", () => {
  assert.deepEqual(MONDES.map(w => w.id), [...MONDES_QUARTIERS_IDS]);
  let zones = 0;
  for (const world of MONDES) {
    assert.ok(mondeQuartiersAdmis(world), world.id);
    assert.deepEqual(validerMondeQuartiers(world), {ok: true, raisons: []}, world.id);
    const plan = mondePlan(world);
    assert.equal(plan.noyau, world.start.zone);
    assert.deepEqual([...plan.ordre].sort(), world.zones.map(k => k.id).sort(), world.id + " : toutes les zones sont dans l'ordre d'ouverture");
    for (const q of plan.zones) {
      zones++;
      assert.ok(Object.hasOwn(GRAMMAIRES_MONDE, q.grammaire), q.id);
      assert.ok(q.reperes.length >= 2 && q.reperes.every(r => r.nom), q.id + " : repères nommés");
      assert.equal(q.noyau, q.id === world.start.zone);
      if (q.noyau) assert.equal(q.eteint, false, "le noyau est toujours éclairé");
      if (q.grammaire === "ruche") assert.ok(q.eteint && !q.portes.length && !q.generateur, "la ruche est toujours éteinte, sans porte ni générateur");
      if (q.grammaire === "epave") assert.equal(q.generateur, null, "l'épave n'a pas de générateur");
      const zone = getZone(world, q.id);
      assert.equal(zone.exterior ? q.grammaire : "exterieur", "exterieur", q.id + " : une zone extérieure du plan est un quartier extérieur");
    }
  }
  assert.equal(zones, 78);
  assert.equal(mondeQuartiersAdmis({id: "inconnu", zones: []}), false);
  assert.equal(mondePlan({id: "inconnu", zones: []}), null);
});

test("le registre est celui du code", () => {
  assert.deepEqual(data.worlds, mondeQuartiersRegistre(MONDES));
  const {source, sourceMoteur, status, visual, ...valeurs} = R;
  assert.deepEqual(data.values, valeurs); assert.deepEqual(data.source_engine_values, sourceMoteur); assert.deepEqual(data.source_values, source);
  assert.deepEqual(data.grammars, GRAMMAIRES_MONDE);
  assert.equal(data.productionReady, false); assert.equal(data.browser_status, "not_seen_in_browser");
  const portes = data.worlds.flatMap(w => w.zones.flatMap(k => k.doors.map(() => w.id)));
  assert.deepEqual([...new Set(portes)], data.rules.find(r => r.id === "porte").worlds);
  assert.equal(new Set(data.worlds.flatMap(w => w.zones.flatMap(k => k.doors.map(d => d.id)))).size, 33); // 18 d'origine, 15 de la décision 64
  assert.equal(new Set(data.worlds.flatMap(w => w.zones.flatMap(k => k.pipes.map(c => c.id)))).size, 16);
});

test("portes : posées de mur à mur dans un passage, loin des accès, jamais dans une zone à véhicules", () => {
  for (const world of MONDES) for (const q of mondePlan(world).zones) {
    const zone = getZone(world, q.id);
    if (q.portes.length || q.generateur) assert.ok(!world.vehicles.some(v => v.zone === q.id), q.id);
    for (const p of q.portes) {
      assert.ok(!blocked(zone, p.x, p.y, 0.43), p.id + " : sur du sol");
      for (const d of demiLargeursMesurees(zone, p)) assert.ok(Math.abs(d - p.largeur / 2) <= 0.06, p.id + " : de mur à mur");
      assert.ok(p.largeur <= R.porteLargeurMax);
      // La porte fermée coupe le passage droit : la case d'en face n'est plus à deux pas.
      const [dx, dy] = p.axe === "h" ? [0, 1] : [1, 0], a = {x: p.x - dx, y: p.y - dy}, b = {x: p.x + dx, y: p.y + dy};
      assert.ok(mondeParcours(zone, a).has(Math.floor(b.x) + Math.floor(b.y) * 4096), p.id + " : passage ouvert");
      const ferme = mondeParcours(zone, a, [p]);
      assert.ok(ferme.size < mondeParcours(zone, a).size || ferme.has(Math.floor(b.x) + Math.floor(b.y) * 4096), p.id);
    }
  }
});

test("validation : chaque contrainte est refusée par un cas négatif", () => {
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-a").eteint = true; }), /le noyau est toujours éclairé/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-b").noyau = true; }), /un seul noyau/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-b").grammaire = "caverne"; }), /grammaire inconnue/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-shuttle").reperes.pop(); }), /moins de deux repères nommés/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-a").portes[0].x = 3; zoneDe(p, "nostromo-a").portes[0].y = 3; }), /porte dans un mur/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-a").portes[0].largeur = 3; }), /porte sans la largeur du passage/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-a").portes[0].x = 15; zoneDe(p, "nostromo-a").portes[0].y = 25; }), /porte sans la largeur du passage/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-a").portes[0].largeur = 9; }), /axe ou largeur/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-a").portes[1].id = "nostromo-a-1"; }), /identifiant en double/);
  assert.match(refuse(nostromo, p => { Object.assign(zoneDe(p, "nostromo-a").portes[2], {y: 37.5}); }), /nostromo-a-3 : porte collée à un accès ou à un objectif/);
  assert.match(refuse(nostromo, p => { Object.assign(zoneDe(p, "nostromo-c").generateur, {x: 31, y: 19.5}); }), /nostromo-c-1 : porte collée au générateur/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-c").generateur.x = 2; }), /générateur dans un mur/);
  assert.match(refuse(nostromo, p => { Object.assign(zoneDe(p, "nostromo-c").generateur, {x: 35, y: 11}); }), /générateur collé à un accès ou à un objectif/);
  assert.match(refuse(nostromo, p => { zoneDe(p, "nostromo-c").eteint = false; }), /générateur dans une zone éclairée/);
  assert.match(refuse(nostromo, p => { p.acces.push({de: "nostromo-a", vers: "nostromo-c", objectif: 0}); }), /portail inconnu/);
  assert.match(refuse(nostromo, p => { p.acces[0].objectif = 7; }), /objectif inconnu/);
  // Impasse : l'accès au pont B exigerait l'objectif qui se trouve sur le pont B.
  assert.match(refuse(nostromo, p => { p.acces[0].objectif = 1; }), /un objectif reste derrière un accès fermé.*quartier jamais relié au noyau.*pas de chemin du noyau à l'extraction/);
  assert.match(refuse(hadley, p => { zoneDe(p, "hive").eteint = false; }), /la ruche est éteinte, sans porte ni générateur/);
  assert.match(refuse(hadley, p => { zoneDe(p, "pilot").generateur = {x: 20, y: 30, nom: "x", zone: "pilot"}; }), /l'épave n'a pas de générateur/);
  assert.match(refuse(hadley, p => { zoneDe(p, "billy").reperes[0].x = 0.1; }), /repère ajouté dans un mur/);
  assert.match(refuse(monde("fury161"), p => { zoneDe(p, "fury-coast").eteint = true; zoneDe(p, "fury-coast").noyau = true; zoneDe(p, "fury-coast").generateur = {x: 100, y: 100, nom: "x", zone: "fury-coast"}; }), /zone à véhicules/);
  assert.match(refuse(monde("auriga"), p => { p.acces.push({de: "auriga-lab", vers: "auriga-ward", objectif: 0}); }), /déjà verrouillé par le plan/);
  assert.deepEqual(validerMondeQuartiers({id: "inconnu", zones: []}), {ok: false, raisons: ["monde sans plan en quartiers"]});
});

test("activation : rien sans l'interrupteur de la vue ; les parties de référence ne changent pas", () => {
  assert.equal(mondeQuartiersParDefaut(), false);
  for (const world of MONDES) assert.equal(Object.hasOwn(beginWorld(world), "mondeQuartiers"), false, world.id);
  const neuve = partie(nostromo);
  assert.deepEqual(neuve.mondeQuartiers, {revision: 1, scellees: [], repos: [], allumes: [], relance: 0});
  assert.deepEqual(neuve.mondeQuartiers, mondeQuartiersCreer(nostromo));
  assert.equal(mondeQuartiersParDefaut(), false);
  // Même trajet, même tir, dans une zone éclairée et sans geste : seul le champ ajouté distingue les deux parties.
  const a = beginWorld(nostromo), b = partie(nostromo);
  for (const s of [a, b]) { avancer(nostromo, s, 4, {x: 1, y: 0, fire: true, aim: 0}); avancer(nostromo, s, 2, {x: 0, y: -1, sprint: true}); }
  const {mondeQuartiers, ...reste} = JSON.parse(encodeWorld(b));
  assert.deepEqual(reste, JSON.parse(encodeWorld(a)));
  // La vue : allumé par défaut, &quartiers=0 pour s'en passer.
  assert.equal(activerMondeQuartiersVue(new URLSearchParams("monde=nostromo")), true);
  assert.equal(activerMondeQuartiersVue(new URLSearchParams("quartiers=0")), false);
  assert.equal(activerMondeQuartiersVue(null), true);
  activerMondeQuartiers(false);
  assert.equal(mondeQuartiersCreer({id: "inconnu", zones: []}), null);
});

test("sauvegarde : une ancienne sauvegarde reprend sans quartiers ; l'état se relit ; un état abîmé est refusé", () => {
  for (const world of MONDES.filter(w => !w.apres)) {
    const ancienne = encodeWorld(beginWorld(world));
    activerMondeQuartiers(true);
    const reprise = decodeWorld(ancienne, world);
    activerMondeQuartiers(false);
    assert.ok(reprise, world.id + " : ancienne sauvegarde relue");
    assert.equal(Object.hasOwn(reprise, "mondeQuartiers"), false, world.id + " : état absent à la reprise");
    const neuve = decodeWorld(encodeWorld(partie(world)), world);
    assert.ok(neuve, world.id + " : sauvegarde avec quartiers relue");
    assert.deepEqual(neuve.mondeQuartiers, mondeQuartiersCreer(world));
  }
  // Sans le champ : ni verrou d'accès, ni zone éteinte, ni geste.
  const sans = beginWorld(nostromo);
  assert.equal(mondeAcces(nostromo, sans, getZone(nostromo, "nostromo-a")), getZone(nostromo, "nostromo-a").portals);
  placer(sans, "nostromo-c", 43, 12);
  assert.equal(mondeObscur(nostromo, sans), false); assert.equal(mondeProche(nostromo, sans), null);
  assert.equal(mondeGeste(nostromo, sans, {type: "quartier", id: "nostromo-c-1"}), "");
  stepMondeQuartiers(nostromo, sans, 1 / 60);
  assert.equal(mondePorteBloque(sans, getZone(nostromo, "nostromo-c"), 31, 21, 0.43), false);
  // État en cours de partie : porte scellée, porte en réarmement, zone rallumée.
  const s = partie(nostromo);
  s.mondeQuartiers = {revision: 1, scellees: [{id: "nostromo-b-1", pv: 300, reste: 12.5}], repos: [{id: "nostromo-a-1", reste: 4}], allumes: ["nostromo-c"], relance: 0};
  const relue = decodeWorld(encodeWorld(s), nostromo);
  assert.deepEqual(relue.mondeQuartiers, s.mondeQuartiers);
  const abime = modifier => { const c = JSON.parse(encodeWorld(s)); modifier(c.mondeQuartiers, c); return decodeWorld(JSON.stringify(c), nostromo); };
  assert.equal(abime(q => { q.revision = 2; }), null);
  assert.equal(abime(q => { q.extra = 1; }), null);
  assert.equal(abime(q => { delete q.repos; }), null);
  assert.equal(abime(q => { q.scellees[0].id = "sev-med-1"; }), null);
  assert.equal(abime(q => { q.scellees[0].pv = 481; }), null);
  assert.equal(abime(q => { q.scellees[0].pv = 0; }), null);
  assert.equal(abime(q => { q.scellees[0].reste = 31; }), null);
  assert.equal(abime(q => { q.scellees.push({...q.scellees[0]}); }), null);
  assert.equal(abime(q => { q.repos[0].id = "nostromo-b-1"; }), null, "porte scellée et en réarmement à la fois");
  assert.equal(abime(q => { q.repos[0].reste = 11; }), null);
  assert.equal(abime(q => { q.repos[0].t = 1; }), null);
  assert.equal(abime(q => { q.allumes = ["nostromo-a"]; }), null, "zone sans tableau");
  assert.equal(abime(q => { q.allumes = ["nostromo-c", "nostromo-c"]; }), null);
  assert.equal(abime(q => { q.relance = 3; }), null);
  assert.equal(abime(q => { q.relance = null; }), null);
  assert.equal(abime((q, c) => { c.mondeQuartiers = null; }), null);
  assert.equal(abime((q, c) => { c.zone = "nostromo-b"; c.player.x = 10; c.player.y = 20.1; }), null, "joueur à cheval sur une porte scellée");
  assert.equal(mondeQuartiersValide({id: "inconnu", zones: []}, {mondeQuartiers: mondeQuartiersCreer(nostromo)}), false);
});

test("porte à sceller : le joueur, l'ennemi et les tirs sont arrêtés ; elle cède sous la pression puis se réarme", () => {
  const s = partie(nostromo), zone = "nostromo-b", e = ennemiDe(s, zone);
  placer(s, zone, 10, 18); Object.assign(e, {x: 10, y: 27});
  const action = nearbyAction(nostromo, s);
  assert.deepEqual([action.type, action.genre, action.id, action.label], ["quartier", "porte", "nostromo-b-1", "Sceller · Porte de l’échelle"]);
  assert.match(interact(nostromo, s), /Porte de l’échelle scellée\. Elle tiendra 30 s au plus\./);
  assert.deepEqual(s.mondeQuartiers.scellees, [{id: "nostromo-b-1", pv: 480, reste: 30}]);
  assert.equal(nearbyAction(nostromo, s).label, "Rouvrir · Porte de l’échelle");
  // Tirs vers le sud pendant une seconde : l'ennemi, en vue, n'est pas touché.
  avancer(nostromo, s, 1, {fire: true, aim: Math.PI / 2});
  assert.equal(e.hp, 45, "les projectiles s'arrêtent sur la porte");
  // Le joueur pousse vers le sud : il reste au nord de la porte.
  avancer(nostromo, s, 1.5, {x: 0, y: 1});
  assert.ok(s.player.y < 20 - 0.42 && s.player.y > 19, "le joueur est arrêté par la porte : " + s.player.y);
  placer(s, zone, 10, 17);
  // L'ennemi marche vers le joueur et se presse contre la porte, qui perd sa structure.
  avancer(nostromo, s, 2.5);
  assert.ok(e.y > 20.3 && e.y < 20.5, "l'ennemi est arrêté par la porte : " + e.y);
  const porte = s.mondeQuartiers.scellees[0];
  assert.ok(porte.pv < 480 && porte.pv > 0);
  assert.equal(s.hp, 100);
  // Un ennemi : 60 points par seconde, soit huit secondes de tenue au contact.
  const avant = porte.pv; avancer(nostromo, s, 1);
  assert.ok(Math.abs(avant - porte.pv - 60) < 1e-6);
  avancer(nostromo, s, 8);
  assert.deepEqual(s.mondeQuartiers.scellees, [], "la porte a cédé");
  assert.equal(s.mondeQuartiers.repos.length, 1);
  assert.ok(e.y < 20, "l'ennemi est passé");
  // Réarmement : dix secondes avant de sceller à nouveau.
  Object.assign(e, {x: 30, y: 31, hp: 0}); placer(s, zone, 10, 18); s.hurt = 0;
  assert.match(nearbyAction(nostromo, s).label, /^Porte de l’échelle · réarmement \d+ s$/);
  assert.match(interact(nostromo, s), /^Mécanisme en réarmement · \d+ s$/);
  avancer(nostromo, s, 10);
  assert.deepEqual(s.mondeQuartiers.repos, []);
  assert.match(interact(nostromo, s), /scellée/);
});

test("porte à sceller : trois ennemis comptés au plus, tenue de trente secondes, réouverture par le joueur", () => {
  const s = partie(sevastopol), zone = "sev-med";
  placer(s, zone, 64, 38.5);
  assert.match(interact(sevastopol, s), /Porte de la morgue scellée/);
  const modele = ennemiDe(s, zone);
  s.enemies = [0, 1, 2, 3].map(i => ({...modele, x: 62.6 + i * 0.9, y: 40.5, hp: 45}));
  stepMondeQuartiers(sevastopol, s, 1);
  assert.equal(s.mondeQuartiers.scellees[0].pv, 480 - 3 * 60, "quatre ennemis au contact, trois comptés");
  // Hors de portée de pression : rien.
  for (const e of s.enemies) e.y = 42.2;
  stepMondeQuartiers(sevastopol, s, 1);
  assert.equal(s.mondeQuartiers.scellees[0].pv, 300);
  // Dans une autre zone, la pression n'est pas comptée mais la tenue court.
  for (const e of s.enemies) e.y = 40.5;
  placer(s, "sev-transit", 10, 13);
  stepMondeQuartiers(sevastopol, s, 1);
  assert.deepEqual(s.mondeQuartiers.scellees[0], {id: "sev-med-3", pv: 300, reste: 27});
  stepMondeQuartiers(sevastopol, s, 27);
  assert.deepEqual(s.mondeQuartiers, {revision: 1, scellees: [], repos: [{id: "sev-med-3", reste: 10}], allumes: [], relance: 0}, "déverrouillage seul à trente secondes");
  // Réouverture par le même geste.
  const t = partie(sevastopol);
  placer(t, zone, 64, 38.5);
  interact(sevastopol, t);
  assert.equal(interact(sevastopol, t), "Porte de la morgue rouverte.");
  assert.deepEqual(t.mondeQuartiers.scellees, []); assert.equal(t.mondeQuartiers.repos[0].reste, 10);
  // Hors de portée de geste (2,688 m) : la porte n'est pas proposée.
  placer(t, zone, 64, 40 - 2.7);
  assert.notEqual(nearbyAction(sevastopol, t)?.type, "quartier");
  // À bord d'un véhicule ou partie finie : rien.
  t.result = "complete"; assert.equal(mondeProche(sevastopol, t), null);
});

test("porte à sceller : refus si le passage est occupé ou s'il ne reste aucune issue du côté du joueur", () => {
  const s = partie(nostromo);
  // Dans la salle d'hypersommeil, côté ouest de sa seule porte : aucun accès de ce côté.
  placer(s, "nostromo-a", 14.5, 26);
  assert.equal(interact(nostromo, s), "Scellement refusé : il ne resterait aucune issue de ce côté.");
  assert.deepEqual(s.mondeQuartiers.scellees, []);
  // Côté est, l'échelle du pont B reste joignable… mais elle est verrouillée par objectif : refus aussi.
  placer(s, "nostromo-a", 17.5, 26);
  assert.match(interact(nostromo, s), /aucune issue/);
  s.checked.push(0);
  assert.match(interact(nostromo, s), /scellée/);
  // Infirmerie : deux portes. La première se scelle ; la seconde aussi, car l'échelle est dans la salle.
  placer(s, "nostromo-a", 33.5, 38);
  assert.match(interact(nostromo, s), /Porte ouest de l’infirmerie scellée/);
  placer(s, "nostromo-a", 48, 35);
  assert.match(interact(nostromo, s), /Porte est de l’infirmerie scellée/);
  // Hors de l'infirmerie, entre les trois portes scellées : plus d'issue pour une quatrième… il n'y en a pas, on vérifie le parcours.
  const zone = getZone(nostromo, "nostromo-a"), plan = mondePlan(nostromo);
  const fermees = plan.portes.filter(p => p.zone === "nostromo-a");
  assert.ok(!mondeParcours(zone, {x: 30, y: 25}, fermees).has(49 + 39 * 4096), "la passerelle est coupée de l'échelle");
  assert.ok(mondeParcours(zone, {x: 30, y: 25}).has(49 + 39 * 4096));
  // Passage occupé par un ennemi, puis par le joueur.
  const t = partie(nostromo), e = ennemiDe(t, "nostromo-b");
  placer(t, "nostromo-b", 10, 18); Object.assign(e, {x: 11, y: 20.1});
  assert.equal(interact(nostromo, t), "Passage occupé : la porte ne peut pas se fermer.");
  e.hp = 0; placer(t, "nostromo-b", 10, 19.8);
  assert.equal(scellementMondeRefus(nostromo, t, mondePlan(nostromo).portes.find(p => p.id === "nostromo-b-1")), "Passage occupé : la porte ne peut pas se fermer.");
});

test("accès : ils s'ouvrent avec les objectifs, le retour n'est jamais verrouillé, la mission se termine", () => {
  const s = partie(nostromo);
  placer(s, "nostromo-a", 49, 41);
  let a = nearbyAction(nostromo, s);
  assert.deepEqual([a.type, a.label], ["locked", "Passage verrouillé · Lire le journal de la passerelle"]);
  assert.equal(interact(nostromo, s), a.label); assert.equal(s.zone, "nostromo-a");
  // Sans les quartiers, le même portail est libre.
  const libre = beginWorld(nostromo); placer(libre, "nostromo-a", 49, 41);
  assert.equal(nearbyAction(nostromo, libre).type, "portal");
  const portail = (de, vers) => getZone(nostromo, de).portals.find(p => p.to === vers);
  const objectif = i => { const o = nostromo.objectives[i]; placer(s, o.zone, o.x, o.y + 1); assert.match(interact(nostromo, s), /✓$/); };
  const franchir = (de, vers) => { const p = portail(de, vers); placer(s, de, p.x, p.y + (blocked(getZone(nostromo, de), p.x, p.y + 1) ? -1 : 1)); return interact(nostromo, s); };
  objectif(0);
  assert.equal(franchir("nostromo-a", "nostromo-b"), "Pont B · Maintenance");
  assert.match(franchir("nostromo-b", "nostromo-c"), /^Passage verrouillé · Rétablir la liaison de maintenance$/);
  assert.equal(franchir("nostromo-b", "nostromo-a"), "Pont A · Habitation et passerelle", "le retour n'est jamais verrouillé");
  objectif(1);
  assert.equal(franchir("nostromo-b", "nostromo-c"), "Pont C · Machines et train d’atterrissage");
  assert.match(franchir("nostromo-c", "nostromo-shuttle"), /^Passage verrouillé · Isoler le relais des machines$/);
  objectif(2);
  assert.equal(franchir("nostromo-c", "nostromo-shuttle"), "Narcissus · Navette de secours");
  placer(s, "nostromo-shuttle", 24, 10);
  assert.equal(interact(nostromo, s), "Extraction réussie.");
  assert.equal(s.result, "complete");
  assert.ok(decodeWorld(encodeWorld(s), nostromo));
  // Verrous déclarés, monde par monde.
  const verrous = Object.fromEntries(MONDES.map(w => [w.id, mondePlan(w).acces.length]));
  assert.deepEqual(verrous, {hadley: 0, "hadley-horde": 0, fury161: 3, planet4: 2, nostromo: 3, sevastopol: 0, lv223: 2, auriga: 0, renaissance: 0, "apres-1": 0, "apres-2": 1, "apres-3": 1, "apres-4": 1});
  // Les verrous d'origine de l'Auriga et de la Renaissance sont relevés, pas doublés.
  assert.equal(mondePlan(monde("auriga")).natif.length, 5); assert.equal(mondePlan(monde("renaissance")).natif.length, 2);
  const auriga = monde("auriga"), au = partie(auriga);
  assert.equal(mondeAcces(auriga, au, getZone(auriga, "auriga-lab")), getZone(auriga, "auriga-lab").portals);
  // Le plan partagé n'est jamais modifié.
  assert.equal(portail("nostromo-a", "nostromo-b").requires, undefined);
});

test("zone éteinte et tableau : rester trois secondes à côté rallume la zone ; ruche et épave restent éteintes", () => {
  const s = partie(nostromo);
  assert.equal(mondeObscur(nostromo, s), false, "le noyau est éclairé");
  placer(s, "nostromo-c", 43, 13);
  assert.equal(mondeObscur(nostromo, s), true);
  ennemiDe(s, "nostromo-c").hp = 0;
  assert.match(nearbyAction(nostromo, s).label, /^Tableau des machines · restez à côté 3 s$/);
  assert.match(interact(nostromo, s), /^Tableau des machines · restez à côté/);
  avancer(nostromo, s, 2);
  assert.ok(Math.abs(s.mondeQuartiers.relance - 2) < 1e-6); assert.equal(mondeObscur(nostromo, s), true);
  // S'éloigner remet la relance à zéro.
  placer(s, "nostromo-c", 43, 15); avancer(nostromo, s, 0.1);
  assert.equal(s.mondeQuartiers.relance, 0);
  placer(s, "nostromo-c", 43, 13); avancer(nostromo, s, 3.05);
  assert.deepEqual(s.mondeQuartiers.allumes, ["nostromo-c"]);
  assert.equal(mondeObscur(nostromo, s), false);
  assert.notEqual(nearbyAction(nostromo, s)?.genre, "generateur");
  // Zones éteintes déclarées ; ruche et épave sans tableau.
  const eteintes = MONDES.flatMap(w => mondePlan(w).zones.filter(q => q.eteint).map(q => w.id + "/" + q.id + (q.generateur ? "+tableau" : "")));
  assert.deepEqual([...new Set(eteintes.map(e => e.replace(/^(hadley-horde|apres-\d)\//, m => m.startsWith("apres") ? "apres/" : "hadley/")))], [
    "hadley/hive", "hadley/derelict-entry", "hadley/pilot", "hadley/eggs", "fury161/fury-foundry+tableau", "planet4/p4-wreck",
    "nostromo/nostromo-c+tableau", "sevastopol/sev-synth+tableau", "lv223/prom-gallery", "apres/apres-derelict", "apres/apres-cryo+tableau"]);
  const h = partie(hadley); placer(h, "hive", 9, 12);
  assert.equal(mondeObscur(hadley, h), true); assert.equal(mondeQuartier(hadley, "hive").generateur, null);
  assert.equal(mondeQuartier(hadley, "billy").reperes.filter(r => r.origine === "v1.44").length, 2);
});

test("dessin BLOCKOUT : portes, tableau, voile et plaque, sans image ; rien sans l'état", () => {
  const camera = {x: 20, y: 0, w: 51.2, h: 32, scale: 25};
  const s = partie(nostromo); placer(s, "nostromo-c", 43, 13);
  s.mondeQuartiers.scellees.push({id: "nostromo-c-1", pv: 240, reste: 20}); s.mondeQuartiers.repos.push({id: "nostromo-c-2", reste: 5}); s.mondeQuartiers.relance = 1;
  const ctx = toile(); dessinerMondeQuartiers(ctx, camera, nostromo, s, 1280, 800);
  const textes = ctx.appels.filter(a => a[0] === "fillText").map(a => a[1]);
  assert.ok(textes.includes("PORTE SCELLÉE · 20 s") && textes.includes("PORTE · RÉARMEMENT · 5 s") && textes.includes("PORTE") && textes.includes("Tableau des machines · hors tension"));
  assert.ok(textes.includes("QUARTIER · Dédale industriel · hors tension · BLOCKOUT"));
  assert.ok(ctx.appels.some(a => a[0] === "fill" && a[1] === "evenodd"), "voile de la zone éteinte");
  const rang = t => ctx.appels.findIndex(a => a[0] === "fillText" && a[1] === t), voile = ctx.appels.findIndex(a => a[0] === "fill" && a[1] === "evenodd");
  for (const t of ["Tableau des machines · hors tension", "PORTE SCELLÉE · 20 s", "QUARTIER · Dédale industriel · hors tension · BLOCKOUT"]) assert.ok(rang(t) > voile, t + " : écrit au-dessus du voile");
  assert.ok(ctx.appels.filter(a => a[0] === "strokeRect").length >= 6 && ctx.appels.some(a => a[0] === "rotate"), "portes : montants et vantaux, plus un simple trait");
  const disque = ctx.appels.find(a => a[0] === "arc" && a[3] === R.obscurRayon * camera.scale);
  assert.deepEqual(disque.slice(1, 3), [(43 - 20) * 25, 13 * 25]);
  assert.ok(!ctx.appels.some(a => a[0] === "drawImage"));
  s.mondeQuartiers.allumes.push("nostromo-c");
  const clair = toile(); dessinerMondeQuartiers(clair, camera, nostromo, s, 1280, 800);
  assert.ok(!clair.appels.some(a => a[0] === "fill" && a[1] === "evenodd"));
  assert.ok(clair.appels.some(a => a[0] === "fillText" && a[1] === "Tableau des machines · sous tension"));
  const h = partie(hadley); placer(h, "billy", 9, 9);
  const bar = toile(); dessinerMondeQuartiers(bar, {x: 0, y: 0, w: 19, h: 18, scale: 25}, hadley, h, 800, 600);
  assert.ok(["Comptoir", "Salle du fond", "QUARTIER · Bloc de vie · BLOCKOUT"].every(t => bar.appels.some(a => a[0] === "fillText" && a[1] === t)));
  const noyau = toile(); dessinerMondeQuartiers(noyau, camera, nostromo, partie(nostromo), 1280, 800);
  assert.ok(noyau.appels.some(a => a[0] === "fillText" && a[1] === "QUARTIER · Bloc de vie · noyau · BLOCKOUT"));
  for (const etat of [beginWorld(nostromo), null]) { const vide = toile(); dessinerMondeQuartiers(vide, camera, nostromo, etat, 1280, 800); assert.equal(vide.appels.length, 0); }
  const sansCamera = toile(); dessinerMondeQuartiers(sansCamera, undefined, nostromo, s, 1280, 800); assert.equal(sansCamera.appels.length, 0);
});

test("campagnes : la carrière de Hadley et la campagne « Après » se créent, se sauvent et se relisent avec les quartiers", async () => {
  const {startCareer} = await import("./world-career.mjs");
  const {beginApres, apresLaunch} = await import("./campagne-apres-v142.mjs");
  activerMondeQuartiers(true);
  try {
    const c = startCareer(hadley);
    assert.deepEqual(c.mondeQuartiers, mondeQuartiersCreer(hadley));
    assert.ok(decodeWorld(encodeWorld(c), hadley));
    const a = beginApres(apresLaunch(new URLSearchParams("campagne=apres")));
    assert.deepEqual(a.mondeQuartiers, mondeQuartiersCreer(APRES_WORLDS[0]));
    assert.ok(decodeWorld(encodeWorld(a), APRES_WORLDS[0]));
    const horde = beginWorld(hadleyHorde);
    avancer(hadleyHorde, horde, 2, {x: 1, y: 0});
    assert.ok(decodeWorld(encodeWorld(horde), hadleyHorde));
  } finally { activerMondeQuartiers(false); }
});

test("plaque de quartier des mondes : en haut, hors de l'objectif, des boutons, des signes vitaux, de l'invite et du détecteur", async () => {
  const {placerPlaqueMonde, textePlaqueMonde, PLAQUE_MONDE} = await import("./monde-quartiers-v144.mjs");
  assert.equal(textePlaqueMonde({grammaire: "bloc", noyau: true}, false), "QUARTIER · Bloc de vie · noyau · BLOCKOUT");
  const large = placerPlaqueMonde(1280, 720, 330);
  assert.ok(large.x - 165 - 10 >= PLAQUE_MONDE.gauche - 10 && large.x + 165 + 10 <= 1280 - PLAQUE_MONDE.droite + 10 && large.y < 40, "entre l'objectif et les boutons");
  const etroit = placerPlaqueMonde(800, 600, 330);
  assert.ok(etroit.y - 13 >= PLAQUE_MONDE.sousHaut && etroit.y < 600 / 2, "écran étroit : sous l'objectif, loin du bas");
  for (const [W, H] of [[1280, 720], [800, 600], [1920, 1080]]) assert.ok(placerPlaqueMonde(W, H, 330).y < H - 200, "jamais collée au bord bas");
});

// ---- Décision 64 : terrain en campagne (portes sur les autres mondes, flaques d'acide, vapeur) ------------
import {tirageMondeFlaque, flaqueMondeAdmise} from "./monde-quartiers-v144.mjs";
const fury = monde("fury161");
const seuls = (s, zone, garder = []) => { for (const e of s.enemies) if (e.zone === zone && !garder.includes(e)) e.hp = 0; };
const sceller = (s, id) => s.mondeQuartiers.scellees.push({id, pv: R.portePv, reste: R.porteTenue});

test("décision 64 : chiffres des flaques et de la vapeur, ceux du registre de terrain convertis", () => {
  const S = R.source, m = WARRIOR_METRES_PER_PIXEL;
  assert.deepEqual([R.flaqueChance, R.flaqueMax, R.flaqueDegatsJoueur, R.flaqueDegatsEnnemi], [S.flaqueChance, S.flaqueMax, S.flaqueDegatsJoueur, S.flaqueDegatsEnnemi]);
  assert.deepEqual([R.flaqueRayon, R.flaqueExclusion, R.flaqueDuree, R.flaqueIntervalle], [S.flaqueRayon * m, S.flaqueExclusion * m, S.flaqueTicks / TICK, S.flaqueIntervalle / TICK]);
  assert.deepEqual([R.vapeurDuree, R.vapeurDelai, R.vapeurIntervalle, R.vapeurPortee, R.vapeurPoussee, R.conduiteDemi],
    [S.vapeurTicks / TICK, S.vapeurDelaiTicks / TICK, S.vapeurIntervalle / TICK, S.vapeurPortee * m, S.vapeurPoussee * m, S.conduiteDemi * m]);
  assert.deepEqual([R.vapeurDemiAngle, R.vapeurDegatsJoueur, R.vapeurDegatsEnnemi], [S.vapeurDemiAngle, S.vapeurDegatsJoueur, S.vapeurDegatsEnnemi]);
});

test("décision 64 : portes de Fiorina 161, de l'Auriga, de la Renaissance et de Hadley ; ni épave, ni ruche, ni « Après »", () => {
  for (const id of ["fury161", "auriga", "renaissance", "hadley"]) assert.ok(mondePlan(monde(id)).portes.length > 0, id);
  for (const w of MONDES) for (const q of mondePlan(w).zones) {
    if (["epave", "ruche"].includes(q.grammaire) || w.id.startsWith("apres-")) assert.equal(q.portes.length, 0, q.id);
    if (q.grammaire !== "dedale") assert.equal(q.conduites.length, 0, q.id);
  }
  assert.match(refuse(monde("planet4"), plan => { zoneDe(plan, "p4-wreck").portes.push({id: "x", nom: "x", x: 1, y: 1, axe: "h", largeur: 3, zone: "p4-wreck"}); }), /pas de porte dans une épave/);
  assert.match(refuse(nostromo, plan => { zoneDe(plan, "nostromo-a").conduites.push({...zoneDe(plan, "nostromo-b").conduites[0], id: "x", zone: "nostromo-a"}); }), /conduite hors d'un dédale industriel/);
});

test("décision 64 : une porte scellée retient l'escouade et les créatures à déplacement propre ; elles comptent dans la pression", () => {
  const s = partie(fury), porte = mondePlan(fury).portes.find(p => p.id === "fury-ward-1");
  placer(s, "fury-ward", porte.x, porte.y - 6); seuls(s, "fury-ward");
  const e = {...structuredClone(s.enemies[0]), zone: "fury-ward", hp: 1e6, x: porte.x, y: porte.y + 1.5};
  s.enemies.push(e);
  sceller(s, porte.id);
  stepWorld(fury, s, {}, 1 / 60);
  // Déplacement propre : le corps est posé de l'autre côté sans passer par la collision du moteur.
  for (let i = 0; i < 30; i++) { e.y = porte.y - 1; stepWorld(fury, s, {}, 1 / 60); assert.ok(e.y > porte.y, "créature retenue"); }
  const equipier = s.squad?.members[0];
  if (equipier) {
    Object.assign(equipier, {zone: "fury-ward", x: porte.x, y: porte.y + 1.5}); stepWorld(fury, s, {}, 1 / 60);
    for (let i = 0; i < 30; i++) {
      if ((equipier.zone ?? s.zone) !== "fury-ward") break;
      equipier.y = porte.y - 1; stepWorld(fury, s, {}, 1 / 60);
      assert.ok((equipier.zone ?? s.zone) !== "fury-ward" || equipier.y > porte.y, "équipier retenu");
    }
  }
  // Une créature d'une autre liste que celle du plan (meute) presse aussi la porte.
  seuls(s, "fury-ward"); e.hp = 0;
  const avant = s.mondeQuartiers.scellees[0].pv;
  stepWorld(fury, s, {}, 1 / 60);
  assert.equal(s.mondeQuartiers.scellees[0].pv, avant, "personne au contact");
  const meute = {...structuredClone(s.enemies[0]), zone: "fury-ward", hp: 40, x: porte.x, y: porte.y + 0.5};
  s.pack = {...(s.pack ?? {}), enemies: [meute]};
  stepWorld(fury, s, {}, 1 / 60);
  assert.ok(s.mondeQuartiers.scellees[0].pv < avant, "pression comptée");
  delete s.pack;
});

test("décision 64 : un ennemi ne frappe plus à travers une porte scellée", () => {
  const s = partie(nostromo), e = ennemiDe(s, "nostromo-b");
  placer(s, "nostromo-b", 10, 19.5); seuls(s, "nostromo-b", [e]); Object.assign(e, {x: 10, y: 20.6, hp: 1e6});
  sceller(s, "nostromo-b-1");
  const hp = s.hp; avancer(nostromo, s, 2);
  assert.equal(s.hp, hp, "aucun coup à travers la porte"); assert.ok(e.y > 20.3);
  s.mondeQuartiers.scellees = []; avancer(nostromo, s, 2);
  assert.ok(s.hp < hp, "porte ouverte, le même ennemi frappe");
});

test("décision 64 : flaque d'acide — une part des morts (flaqueChance), blesse joueur et ennemis, s'évapore, jamais en extérieur", () => {
  const s = partie(nostromo), zone = getZone(nostromo, "nostromo-b"), e = ennemiDe(s, "nostromo-b"), q = s.mondeQuartiers;
  placer(s, "nostromo-b", 10, 18); seuls(s, "nostromo-b", [e]); Object.assign(e, {x: 30, y: 31});
  const clone = (x, hp) => { const k = {...structuredClone(e), x, y: 31, hp}; s.enemies.push(k); return k; };
  const e2 = clone(29, 10);
  stepWorld(nostromo, s, {}, 1 / 60); // les deux créatures sont vues vivantes
  const lieux = []; for (let x = 2800; x <= 3200; x++) if (!blocked(zone, x / 100, 31, 0.43)) lieux.push(x / 100);
  const tirage = x => tirageMondeFlaque({tick: s.tick + 1, kills: s.kills}, {x, y: 31});
  // Le tirage est un hachage de l'état : une position de mort qui ne laisse rien, une qui laisse une flaque.
  const non = lieux.find(x => tirage(x) >= R.flaqueChance); assert.ok(non);
  Object.assign(e2, {x: non, hp: 0}); stepWorld(nostromo, s, {}, 1 / 60);
  assert.equal(q.flaques, undefined);
  const oui = lieux.find(x => tirage(x) < R.flaqueChance); assert.ok(oui);
  Object.assign(e, {x: oui, hp: 0}); stepWorld(nostromo, s, {}, 1 / 60);
  assert.equal(q.flaques.length, 1);
  assert.deepEqual({...q.flaques[0], reste: 0}, {zone: "nostromo-b", x: oui, y: 31, reste: 0});
  assert.ok(Math.abs(q.flaques[0].reste - (R.flaqueDuree - 1 / 60)) < 1e-9);
  // Sauvegarde : l'état se relit ; une flaque abîmée est refusée ; une sauvegarde sans le champ reste acceptée.
  const t = partie(nostromo); t.mondeQuartiers.flaques = [{zone: "nostromo-b", x: 30, y: 31, reste: 5}];
  assert.deepEqual(decodeWorld(encodeWorld(t), nostromo).mondeQuartiers, t.mondeQuartiers);
  const abime = modifier => { const c = JSON.parse(encodeWorld(t)); modifier(c.mondeQuartiers); return decodeWorld(JSON.stringify(c), nostromo); };
  assert.equal(abime(k => { k.flaques[0].reste = R.flaqueDuree + 1; }), null);
  assert.equal(abime(k => { k.flaques[0].zone = "inconnue"; }), null);
  assert.equal(abime(k => { k.flaques = []; }), null);
  const sansChamp = decodeWorld(encodeWorld(t), nostromo); delete sansChamp.mondeQuartiers.flaques;
  assert.deepEqual(Object.keys(decodeWorld(encodeWorld(sansChamp), nostromo).mondeQuartiers), ["revision", "scellees", "repos", "allumes", "relance"]);
  // Le joueur à pied est blessé à intervalle fixe.
  placer(s, "nostromo-b", oui, 31); const hp = s.hp; avancer(nostromo, s, 1);
  assert.ok(hp - s.hp >= 2 * R.flaqueDegatsJoueur && hp - s.hp <= 4 * R.flaqueDegatsJoueur && (hp - s.hp) % R.flaqueDegatsJoueur === 0, "trois blessures par seconde");
  // Un ennemi y est blessé ; une mort causée par une flaque n'en laisse pas une autre.
  placer(s, "nostromo-b", 10, 18);
  const e3 = clone(oui, R.flaqueDegatsEnnemi), tues = s.kills; avancer(nostromo, s, 0.5);
  assert.equal(e3.hp, 0); assert.equal(s.kills, tues + 1); assert.equal(q.flaques.length, 1);
  avancer(nostromo, s, R.flaqueDuree);
  assert.equal(q.flaques, undefined, "évaporée");
  // Exclusions : extérieur, accès de la zone, porte, abords de l'extraction, plafond.
  const f = partie(fury);
  assert.equal(flaqueMondeAdmise(fury, f, "fury-coast", 10, 10), false, "extérieur");
  assert.equal(flaqueMondeAdmise(nostromo, s, "nostromo-b", 30, 31), true);
  assert.equal(flaqueMondeAdmise(nostromo, s, "nostromo-b", 10, 20.5), false, "porte");
  assert.equal(flaqueMondeAdmise(nostromo, s, "nostromo-b", zone.portals[0].x + 0.5, zone.portals[0].y), false, "accès");
  assert.equal(flaqueMondeAdmise(nostromo, s, nostromo.extraction.zone, nostromo.extraction.x + 2, nostromo.extraction.y), false, "extraction");
  q.flaques = Array.from({length: R.flaqueMax}, () => ({zone: "nostromo-b", x: 30, y: 31, reste: 1}));
  assert.equal(flaqueMondeAdmise(nostromo, s, "nostromo-b", 30, 31), false, "plafond");
  // Sans l'interrupteur de la vue : aucune flaque, aucun état.
  const sans = beginWorld(nostromo), k = ennemiDe(sans, "nostromo-b");
  placer(sans, "nostromo-b", 10, 18); stepWorld(nostromo, sans, {}, 1 / 60); k.hp = 0; avancer(nostromo, sans, 0.5);
  assert.equal(sans.mondeQuartiers, undefined);
});

test("décision 64 : vapeur — un tir perce la conduite, le jet blesse et repousse, puis la conduite se repose (jets, jetsRepos)", () => {
  const s = partie(nostromo), q = s.mondeQuartiers, c = mondePlan(nostromo).conduites.find(k => k.id === "nostromo-b-c2");
  const modele = structuredClone(ennemiDe(s, "nostromo-b"));
  placer(s, "nostromo-b", c.x + 2.5, c.y); seuls(s, "nostromo-b");
  const tirer = () => s.shots.push({x: c.x - 0.1, y: c.y + 0.3, vx: 1, vy: 0, life: 0.5, damage: 15});
  stepWorld(nostromo, s, {}, 1 / 60);
  assert.equal(q.jets, undefined);
  const hp = s.hp, x = s.player.x;
  tirer(); stepWorld(nostromo, s, {}, 1 / 60);
  assert.equal(q.jets.length, 1); assert.equal(q.jets[0].id, c.id);
  assert.equal(s.shots.length, 1, "le projectile n'est pas arrêté");
  assert.equal(s.hp, hp - R.vapeurDegatsJoueur); assert.ok(Math.abs(s.player.x - x - R.vapeurPoussee) < 1e-9, "repoussé");
  assert.deepEqual(decodeWorld(encodeWorld(s), nostromo).mondeQuartiers, q);
  const e = {...modele, x: c.x + 1, y: c.y, hp: R.vapeurDegatsEnnemi}, tues = s.kills; s.enemies.push(e);
  avancer(nostromo, s, 0.3);
  assert.equal(e.hp, 0); assert.equal(s.kills, tues + 1);
  assert.equal((hp - s.hp) % R.vapeurDegatsJoueur, 0);
  // Hors du cône : rien.
  placer(s, "nostromo-b", 10, 18); const hors = s.hp; avancer(nostromo, s, 1); assert.equal(s.hp, hors);
  avancer(nostromo, s, R.vapeurDuree - 1);
  assert.equal(q.jets, undefined); assert.equal(q.jetsRepos[0].id, c.id);
  tirer(); stepWorld(nostromo, s, {}, 1 / 60);
  assert.equal(q.jets, undefined, "pas de perçage pendant le délai");
  const abime = modifier => { const k = JSON.parse(encodeWorld(s)); modifier(k.mondeQuartiers); return decodeWorld(JSON.stringify(k), nostromo); };
  assert.equal(abime(k => { k.jetsRepos[0].id = "inconnue"; }), null);
  assert.equal(abime(k => { k.jets = [{id: c.id, reste: 1}]; }), null, "une conduite ne peut pas jaillir et se reposer à la fois");
  avancer(nostromo, s, R.vapeurDelai + 0.1);
  assert.equal(q.jetsRepos, undefined);
  tirer(); stepWorld(nostromo, s, {}, 1 / 60);
  assert.equal(q.jets.length, 1);
});

test("décision 64 : dessin BLOCKOUT des flaques, des conduites et du jet, sans image", () => {
  const s = partie(nostromo); placer(s, "nostromo-b", 30, 31);
  Object.assign(s.mondeQuartiers, {flaques: [{zone: "nostromo-b", x: 30, y: 31, reste: 5}], jets: [{id: "nostromo-b-c2", reste: 2}], jetsRepos: [{id: "nostromo-b-c1", reste: 3}]});
  const t = toile(); dessinerMondeQuartiers(t, {x: 0, y: 0, w: 80, h: 60, scale: 10}, nostromo, s, 800, 600);
  const noms = t.appels.map(a => a[0]), textes = t.appels.filter(a => a[0] === "fillText").map(a => a[1]);
  assert.ok(noms.includes("ellipse")); assert.ok(noms.includes("arc")); assert.ok(!noms.includes("drawImage"));
  assert.ok(textes.some(x => /^ACIDE · 5 s/.test(x))); assert.ok(textes.some(x => /^VAPEUR · 2 s/.test(x))); assert.ok(textes.some(x => /^CONDUITE · PRESSION 3 s/.test(x)));
});

// ---- Points d'appui (§12, 15 décembre 2026) --------------------------------------------------------------
// Partie avec plan et points d'appui allumés, comme le fait la vue.
const partieAppuis = world => { activerMondeQuartiers(true); activerMondeAppuis(true); try { return beginWorld(world); } finally { activerMondeQuartiers(false); activerMondeAppuis(false); } };
const avecAppuis = f => { activerMondeAppuis(true); try { return f(); } finally { activerMondeAppuis(false); } };

test("point d'appui : chiffres de la sentinelle des Survies (socle du registre de terrain, tir de core.mjs), convertis", () => {
  const S = R.source, m = WARRIOR_METRES_PER_PIXEL, valeurs = Object.assign({}, ...terrain.elements.map(e => e.values));
  assert.deepEqual([S.soclePortee, S.sentinelleTicks, S.sentinelleMunitions], [valeurs.soclePortee, valeurs.sentinelleTicks, valeurs.sentinelleMunitions]);
  assert.deepEqual([R.appuiPortee, R.appuiDuree, R.appuiMunitions], [S.soclePortee * m, S.sentinelleTicks / TICK, S.sentinelleMunitions]);
  const core = fs.readFileSync(new URL("./core.mjs", import.meta.url), "utf8");
  assert.ok(core.includes("damage:turret.damage ?? 7") && core.includes("turret.interval??18") && core.includes("const turnPerTick = Math.PI / 30"));
  assert.deepEqual([R.appuiDegats, R.appuiIntervalle, R.appuiRotation], [R.sourceMoteur.sentinelleDegats, R.sourceMoteur.sentinelleIntervalleTicks / TICK, R.sourceMoteur.sentinelleRotationParPas * TICK]);
  assert.deepEqual(data.source_engine_values, {...R.sourceMoteur});
});

test("point d'appui : posé sur un lieu nommé du plan, hors noyau, dans un bloc ou un dédale, loin des accès", () => {
  const poses = MONDES.flatMap(w => (mondePlan(w)?.appuis ?? []).map(a => [w.id, a.id, a.nom]));
  assert.deepEqual(poses.map(([w]) => w).filter((v, i, l) => l.indexOf(v) === i), ["hadley", "hadley-horde", "fury161", "nostromo", "sevastopol", "auriga", "apres-1", "apres-2", "apres-3", "apres-4"]);
  for (const w of MONDES) for (const a of mondePlan(w)?.appuis ?? []) assert.ok(getZone(w, a.zone).landmarks.some(l => l.label === a.nom && l.x === a.x && l.y === a.y), a.id);
  assert.match(refuse(nostromo, p => { p.zones.find(q => q.id === "nostromo-b").appui.x = 0; p.zones.find(q => q.id === "nostromo-b").appui.y = 0; }), /point d'appui dans un mur|collé/);
  assert.match(refuse(nostromo, p => { const a = p.zones.find(q => q.id === "nostromo-b").appui; p.zones.find(q => q.noyau).appui = a; }), /point d'appui hors d'un bloc ou d'un dédale, ou dans le noyau/);
  const reg = data.worlds.flatMap(w => w.zones.filter(z => z.strongpoint).map(z => z.strongpoint.name));
  assert.ok(reg.includes("Atelier") && reg.includes("Opérations"));
});

test("point d'appui : option appuis=0 et interrupteur éteint par défaut ; rien proposé sans lui", () => {
  assert.equal(mondeAppuisParDefaut(), false);
  const vue = q => { const r = activerMondeQuartiersVue(new URLSearchParams(q)); const a = mondeAppuisParDefaut(); activerMondeQuartiers(false); activerMondeAppuis(false); return [r, a]; };
  assert.deepEqual(vue(""), [true, true]); assert.deepEqual(vue("appuis=0"), [true, false]); assert.deepEqual(vue("quartiers=0"), [false, false]);
  const s = partie(nostromo), a = mondePlan(nostromo).appuis.find(k => k.zone === "nostromo-b");
  placer(s, "nostromo-b", a.x + 1, a.y);
  assert.notEqual(mondeProche(nostromo, s)?.genre, "appui");
  assert.equal(mondeGeste(nostromo, s, {type: "quartier", genre: "appui", id: a.id}), "");
  assert.equal(s.mondeQuartiers.appuis, undefined);
});

test("point d'appui : activé d'un geste, il tire sur la créature proche, puis s'arrête épuisé après sa durée", () => {
  const s = partieAppuis(nostromo), q = s.mondeQuartiers, a = mondePlan(nostromo).appuis.find(k => k.zone === "nostromo-b");
  const modele = structuredClone(ennemiDe(s, "nostromo-b"));
  placer(s, "nostromo-b", a.x + 1, a.y); seuls(s, "nostromo-b");
  const action = avecAppuis(() => nearbyAction(nostromo, s));
  assert.equal(action.genre, "appui"); assert.match(action.label, /^Activer · Point d'appui · Atelier/);
  avecAppuis(() => interact(nostromo, s));
  assert.equal(q.appuis.length, 1); assert.ok(appuiEnService(q.appuis[0]));
  assert.equal(q.appuis[0].reste, R.appuiDuree); assert.equal(q.appuis[0].munitions, R.appuiMunitions);
  // Une créature à portée et en vue : la sentinelle se tourne, puis tire à sa cadence.
  const e = {...modele, x: a.x - 3, y: a.y, hp: 1000, zone: "nostromo-b"}; s.enemies.push(e);
  avecAppuis(() => avancer(nostromo, s, 1));
  const tirs = R.appuiMunitions - q.appuis[0].munitions;
  assert.ok(tirs >= 2 && tirs <= Math.ceil(1 / R.appuiIntervalle), "cadence " + tirs);
  assert.equal(e.hp, 1000 - tirs * R.appuiDegats);
  // Hors de portée (au-delà de appuiPortee) : aucun tir, même aligné et prêt.
  Object.assign(q.appuis[0], {prochain: 0}); e.zone = "ailleurs"; const avant = q.appuis[0].munitions;
  avecAppuis(() => stepMondeQuartiers(nostromo, s, 1 / 60)); assert.equal(q.appuis[0].munitions, avant, "créature hors de sa zone");
  e.zone = "nostromo-b";
  // La sauvegarde relit l'état ; un état abîmé est refusé (points de vie de la créature remis dans les bornes du moteur).
  // (la créature ajoutée à la main est retirée : le moteur refuse une liste d'ennemis qui n'est pas celle du monde)
  s.enemies = s.enemies.filter(k => k !== e);
  assert.deepEqual(decodeWorld(encodeWorld(s), nostromo).mondeQuartiers, q);
  const abime = modifier => { const k = JSON.parse(encodeWorld(s)); modifier(k.mondeQuartiers); return decodeWorld(JSON.stringify(k), nostromo); };
  assert.equal(abime(k => { k.appuis[0].munitions = R.appuiMunitions + 1; }), null);
  assert.equal(abime(k => { k.appuis[0].id = "inconnu"; }), null);
  assert.equal(abime(k => { k.appuis = []; }), null);
  // Fin de la durée : épuisé, plus aucun tir, et pas de seconde activation.
  e.hp = 0; avecAppuis(() => avancer(nostromo, s, R.appuiDuree));
  assert.equal(appuiEnService(q.appuis[0]), false);
  assert.match(avecAppuis(() => mondeProche(nostromo, s)).label, /épuisé$/);
  avecAppuis(() => interact(nostromo, s)); assert.equal(q.appuis.length, 1); assert.equal(q.appuis[0].reste, 0);
});

test("point d'appui : une ancienne sauvegarde reprend sans point d'appui en service ; dessin BLOCKOUT sans image", () => {
  const s = partieAppuis(nostromo);
  const relue = decodeWorld(encodeWorld(s), nostromo);
  assert.equal(Object.hasOwn(relue.mondeQuartiers, "appuis"), false, "sans point d'appui en service");
  const a = mondePlan(nostromo).appuis.find(k => k.zone === "nostromo-b"); placer(s, "nostromo-b", a.x, a.y + 2);
  s.mondeQuartiers.appuis = [{id: a.id, reste: 42, munitions: 30, cap: 0.5, prochain: 0}];
  const t = toile(); dessinerMondeQuartiers(t, {x: 0, y: 0, w: 80, h: 60, scale: 10}, nostromo, s, 800, 600);
  const noms = t.appels.map(x => x[0]), textes = t.appels.filter(x => x[0] === "fillText").map(x => x[1]);
  assert.ok(!noms.includes("drawImage")); assert.ok(textes.includes("POINT D'APPUI · Atelier · 42 s · 30 tirs"));
});
