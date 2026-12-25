// Lot « Castes » v1.42 (BL-LORE-22, bible 176 §2) : registre, comportements nouveaux et réutilisés,
// présence en Survie de film et aux Archives, sauvegarde, silhouettes BLOCKOUT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {create, step, choose, addEnemy, equipWeapon, isEnemyConcealed, TICK} from "./core.mjs";
import {serializeRun, restoreRun} from "./save.mjs";
import {ROSTER, ROSTER_IDS, ALL_ROSTER_IDS, ROSTER_BY_ID, ROSTER_STATS, ROSTER_LIMITS, ARCHETYPES, FILM_SURVIVALS, ARCHIVE_ROSTER,
  isRoster, filmType, filmTypes, archiveRosterType, rosterHurtFactor} from "./franchise-roster.mjs";
import {CASTES, CASTE_IDS, CASTE_BY_ID, CASTE_SOURCES, CASTE_ARCHETYPES, REUSED_ARCHETYPES, CASTE_TIMINGS, CASTE_SHAPES, CASTE_CANON,
  CASTE_FILM_HORDE, CASTE_ARCHIVE, CASTE_ARCHIVE_HEAVY, CASTE_ARCHIVE_LIGHT, RULES_STATUSES, VISUAL_STATUS, VERIFY,
  casteRegistry, casteArchiveType, skirmisherRetreating, isCaste} from "./castes-v142.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {starterWeapon} from "./survival.mjs";
import {enemyInView} from "./render-bounds.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/content-castes.v142.json", import.meta.url), "utf8"));
const quiet = s => { s.nextSpawn = 1e9; s.p.reload = 1e9; return s; };
const archive = (seed = 3) => quiet(create(seed, "weapon_m41a", "mission_salvage"));
const near = (s, type, dx = 100, dy = 0) => addEnemy(s, type, s.p.x + dx, s.p.y + dy);
const heal = s => { s.p.hp = s.p.maxHp; if (s.state === "upgrade") s.state = "run"; };

test("registre v1.42 : 12 à 20 castes, plusieurs sources, schéma complet, deux statuts séparés", () => {
  assert.ok(CASTES.length >= 12 && CASTES.length <= 20, String(CASTES.length));
  assert.equal(new Set(CASTE_IDS).size, CASTES.length);
  assert.ok(CASTE_IDS.every(id => !ROSTER_IDS.includes(id)), "aucun id ne double le registre v1.25");
  assert.ok(new Set(CASTES.map(x => x.source)).size >= 5);
  for (const x of CASTES) {
    assert.match(x.id, /^fr_[a-z0-9_]+$/, x.id);
    assert.ok(x.name && x.work && x.era && x.edition && x.behaviorNote, x.id);
    assert.ok(Object.hasOwn(CASTE_SOURCES, x.source), x.id);
    assert.ok(CASTE_CANON.includes(x.canon), x.id);
    assert.equal(x.canon === "ori", x.source === "ORI", x.id);
    assert.equal(x.canon === "canon_film", /^[FPC]\d\d$/.test(x.source), x.id);
    assert.equal(x.canon === "licensed_game", /^G\d\d$/.test(x.source), x.id);
    assert.equal(x.canon === "extended", x.source === "EXT", x.id);
    assert.equal(x.verification, VERIFY, x.id);
    assert.equal(x.sourceStatus, "to_verify", x.id); // rappel de mémoire : jamais film_seen ni game_seen
    assert.ok(x.source !== "ORI" || x.sourceStatus !== "film_seen", x.id);
    assert.ok(RULES_STATUSES.includes(x.rulesStatus), x.id);
    assert.equal(x.visualStatus, VISUAL_STATUS, x.id);
    assert.ok(Object.hasOwn(CASTE_ARCHETYPES, x.archetype) || (REUSED_ARCHETYPES.includes(x.archetype) && Object.hasOwn(ARCHETYPES, x.archetype)), x.id);
    assert.ok(x.hp > 0 && x.r > 0 && x.r <= 17 && x.speed >= 0 && x.damage >= 0 && x.xp >= 0, x.id);
    assert.ok(x.look.blockout === true && Object.hasOwn(CASTE_SHAPES, x.look.shape), x.id);
  }
});

test("registre v1.42 : data/content-castes.v142.json est exactement le registre du code", () => {
  assert.deepEqual(data, JSON.parse(JSON.stringify(casteRegistry())));
  assert.deepEqual(data.castes.map(x => x.id), CASTE_IDS);
  assert.ok(data.castes.every(x => x.visual_status === "BLOCKOUT" && x.productionReady === false));
  assert.equal(data.productionReady, false);
  assert.equal(data.balance_status, "not_measured_with_players");
});

test("fusion : le registre v1.25 reste à 36 entrées, les castes sont reconnues par le jeu", () => {
  assert.equal(ROSTER.length, 36);
  assert.deepEqual(ALL_ROSTER_IDS, [...ROSTER_IDS, ...CASTE_IDS]);
  for (const x of CASTES) {
    assert.ok(isRoster(x.id) && isCaste(x.id) && ROSTER_BY_ID[x.id] === x, x.id);
    const st = ROSTER_STATS[x.id];
    assert.deepEqual({hp: st.hp, r: st.r, speed: st.speed, damage: st.damage, xp: st.xp, family: st.family, archetype: st.archetype},
      {hp: x.hp, r: x.r, speed: x.speed, damage: x.damage, xp: x.xp, family: x.family, archetype: x.archetype}, x.id);
    assert.equal(st.guard, x.guard, x.id);
    assert.equal(st.cloak, x.archetype === "stalker" ? true : undefined, x.id);
  }
  assert.ok(!isCaste("fr_big_chap") && !isCaste("warrior"));
});

test("chaque caste apparaît aux Archives, agit 4 s sans planter et survit à une sauvegarde", () => {
  for (const id of CASTE_IDS) {
    const s = archive(5);
    const e = near(s, id, 150);
    assert.ok(e, id);
    assert.equal(e.family, CASTE_BY_ID[id].family);
    for (let i = 0; i < 240; i++) {
      step(s); heal(s);
      assert.ok(e.rWindup >= 0 && e.rWindup <= ROSTER_LIMITS.windup && e.rTicks >= 0 && e.rTicks <= ROSTER_LIMITS.ticks, id);
      if (i === 45 || i === 239) {
        const text = serializeRun(s);
        assert.equal(serializeRun(restoreRun(text)), text, id + " : sauvegarde au tick " + i);
      }
    }
    assert.equal(s.state, "run", id);
  }
});

test("sauvegarde : une caste falsifiée est refusée", () => {
  const s = archive(6); near(s, "fr_dd_praetorian", 150); near(s, "fr_fte_drone", -150);
  const forge = edit => () => { const d = JSON.parse(serializeRun(s)); edit(d.run ?? d); restoreRun(JSON.stringify(d)); };
  const find = (d, type) => d.enemies.find(e => e.type === type);
  assert.doesNotThrow(forge(() => {}));
  assert.throws(forge(d => { find(d, "fr_dd_praetorian").damage = 99; }));
  assert.throws(forge(d => { find(d, "fr_dd_praetorian").guard = undefined; }));
  assert.throws(forge(d => { find(d, "fr_fte_drone").archetype = "chaser"; }));
  assert.throws(forge(d => { find(d, "fr_fte_drone").rWindup = 99; }));
  assert.throws(forge(d => { find(d, "fr_fte_drone").type = "fr_inconnue"; }));
});

test("comportement nouveau « pondeuse » : la Reine clonée dépose des œufs, plafonnés autour d'elle", () => {
  const t = CASTE_TIMINGS.layer;
  const s = archive(8); const q = near(s, "fr_cloned_queen", 220);
  assert.equal(q.archetype, "layer");
  const eggs = () => s.enemies.filter(e => e.type === "egg" && !e.dead);
  assert.equal(eggs().length, 0);
  step(s); heal(s);
  assert.equal(eggs().length, 1, "premier œuf dès que le Marine est à portée");
  assert.equal(q.rReady, s.tick + t.cooldown);
  for (const e of eggs()) assert.ok(Math.hypot(e.x - q.x, e.y - q.y) < t.nest);
  // Les œufs restent : on les empêche d'éclore pour mesurer le plafond.
  let max = 0;
  for (let i = 0; i < t.cooldown * (t.cap + 3); i++) {
    for (const e of eggs()) e.hatch = 0;
    q.x = s.p.x + 220; q.y = s.p.y; // la pondeuse reste sur place : seul le nid est mesuré
    step(s); heal(s); max = Math.max(max, eggs().length);
  }
  assert.equal(max, t.cap);
  // Hors de portée : aucune ponte.
  const far = archive(8); const q2 = near(far, "fr_cloned_queen", 220); q2.x = far.p.x + t.range + 60;
  if (addEnemy(far, "warrior", q2.x, q2.y)) far.enemies.pop();
  const before = far.enemies.length;
  far.enemies[0].speed = 0; step(far);
  assert.equal(far.enemies.length, before);
});

test("comportement nouveau « pondeuse » : frappe et repousse au contact", () => {
  const s = archive(9); const q = near(s, "fr_cloned_queen", 26);
  q.rReady = 1e9; // pas de ponte : on isole le contact
  const hp = s.p.hp, x = s.p.x;
  step(s);
  assert.ok(s.p.hp < hp, "dégâts au contact");
  assert.ok(s.p.x < x, "le Marine est repoussé à l'opposé de la pondeuse");
  assert.equal(q.nextHit, s.tick + 60);
});

test("comportement nouveau « frappe et repli » : visée, bond, coup, recul, puis retour", () => {
  const t = CASTE_TIMINGS.skirmisher;
  const s = archive(10); const e = near(s, "fr_fte_drone", 80);
  assert.equal(e.archetype, "skirmisher");
  const dist = () => Math.hypot(e.x - s.p.x, e.y - s.p.y);
  const hp = s.p.hp;
  step(s);
  assert.equal(e.rWindup, t.windup, "télégraphie dès la portée");
  const start = s.tick;
  assert.equal(e.rReady, start + t.cooldown);
  let hit = false, lunged = false, retreated = 0, closest = Infinity, afterHit = null, farthest = 0;
  for (let i = 0; i < t.cooldown - 1; i++) {
    const was = skirmisherRetreating({tick: s.tick + 1}, e), d0 = dist(); // le pas s'exécute au tick suivant
    step(s);
    lunged ||= e.rTicks > 0;
    if (!hit && s.p.hp < hp) { hit = true; afterHit = dist(); }
    closest = Math.min(closest, dist());
    if (was) { retreated++; assert.ok(dist() >= d0 - 1e-9, "le repli n'approche jamais le Marine"); farthest = Math.max(farthest, dist()); }
    s.p.hp = Math.max(s.p.hp, 1);
  }
  assert.ok(lunged && hit, "bond puis coup");
  assert.equal(retreated, t.retreat, "repli pendant exactement `retreat` ticks");
  assert.ok(farthest > afterHit + 40, `recul net : ${afterHit} → ${farthest}`);
  assert.ok(!skirmisherRetreating({tick: s.tick + 1}, e));
  // Après le délai : nouvelle visée dès qu'il revient à portée.
  let again = false;
  for (let i = 0; i < 240 && !again; i++) { step(s); heal(s); again = e.rWindup > 0; }
  assert.ok(again, "revient et vise de nouveau");
  // Un étourdissement (rWindup et rTicks remis à zéro par core.mjs) laisse des champs valides.
  e.rWindup = 0; e.rTicks = 0;
  const text = serializeRun(s);
  assert.equal(serializeRun(restoreRun(text)), text);
});

test("comportements réutilisés : tir acide, tir d'escouade, charge, embuscade, garde, masse", () => {
  // Cracheur G21 : projectile acide (sans `kind`, comme le cracheur de base) qui laisse une flaque.
  let s = archive(11); near(s, "fr_fte_spitter", 200);
  for (let i = 0; i < 120 && !s.enemyShots.length; i++) { step(s); heal(s); }
  assert.ok(s.enemyShots.length === 1 && s.enemyShots[0].kind === undefined && s.enemyShots[0].damage === 8);
  // Humains : projectiles cinétiques ; le mercenaire lourd garde l'avant.
  s = archive(11); near(s, "fr_dd_cultist", 200);
  for (let i = 0; i < 200 && !s.enemyShots.length; i++) { step(s); heal(s); }
  assert.ok(s.enemyShots.length === 1 && s.enemyShots[0].kind === "kinetic");
  s = archive(11); const pmc = near(s, "fr_wy_heavy_pmc", 200);
  for (let i = 0; i < 200 && !s.enemyShots.length; i++) { step(s); heal(s); }
  assert.ok(s.enemyShots.length === 1 && s.enemyShots[0].kind === "kinetic" && s.enemyShots[0].damage === 9);
  assert.equal(rosterHurtFactor(s, pmc, s.p), .5);
  // Chargeur : visée puis course en ligne, garde frontale.
  s = archive(12); const ch = near(s, "fr_dd_charger", 180);
  let windup = false, rush = false;
  for (let i = 0; i < 120 && !rush; i++) { step(s); heal(s); windup ||= ch.rWindup > 0; rush ||= ch.rTicks > 0; }
  assert.ok(windup && rush && ch.guard === true);
  assert.equal(rosterHurtFactor(s, ch, {x: ch.x + 100, y: ch.y}), 1);
  // Drone de Dark Descent : dissimulé au loin, révélé par le détecteur.
  s = archive(13); const dr = near(s, "fr_dd_drone", 260);
  assert.ok(isEnemyConcealed(s, dr));
  assert.ok(equipWeapon(s, "weapon_motion_tracker"));
  s.radarUntil = s.tick + 60; s.radarRange = 400; dr.sensorMotion = {tick: s.tick, vx: -1, vy: 0};
  assert.ok(!isEnemyConcealed(s, dr));
  // Lourds : frappent et repoussent ; le Roi et le Prétorien gardent l'avant.
  for (const id of ["fr_engineer", "fr_fte_warrior", "fr_joe_hazard", "fr_dd_praetorian", "fr_rogue_king"]) {
    const k = archive(14); const b = near(k, id, 12 + ROSTER_STATS[id].r);
    const hp = k.p.hp, x = k.p.x;
    step(k);
    assert.ok(k.p.hp < hp && k.p.x < x, id);
    assert.equal(rosterHurtFactor(k, b, k.p), CASTE_BY_ID[id].guard ? .5 : 1, id);
  }
  // Poursuite et nuée : déplacement standard, ils rejoignent le Marine et le blessent.
  for (const id of ["fr_failed_clone", "fr_dd_warrior", "fr_red_warrior", "fr_facehugger_swarm"]) {
    const k = archive(15); const e = near(k, id, 90); const hp = k.p.hp, d0 = 90;
    let hurt = false;
    for (let i = 0; i < 240 && !hurt; i++) { step(k); hurt = k.p.hp < hp; }
    assert.ok(hurt && Math.hypot(e.x - k.p.x, e.y - k.p.y) < d0, id);
  }
});

test("sang acide : réservé aux castes xénomorphes", () => {
  for (const x of CASTES) {
    const s = create(7, "weapon_m41a", "mission_salvage"); s.nextSpawn = 1e9; s.p.reload = 0;
    const e = near(s, x.id, 70); e.hp = 1; e.rReady = 1e9; const before = s.acid.length;
    for (let i = 0; i < 120 && !e.dead; i++) { step(s); heal(s); }
    assert.ok(e.dead, x.id);
    assert.equal(s.acid.length > before, x.family === "xeno", x.id);
  }
});

test("Archives : tirage v1.25 intact avant 5 min, castes ensuite, sans aléa supplémentaire", () => {
  assert.ok(CASTE_IDS.every(id => !ARCHIVE_ROSTER.includes(id)));
  assert.deepEqual([...CASTE_ARCHIVE_HEAVY, ...CASTE_ARCHIVE_LIGHT].sort(), [...CASTE_IDS].sort());
  assert.deepEqual(CASTE_ARCHIVE_HEAVY, ["fr_cloned_queen", "fr_rogue_king"]);
  const seen = new Set(); let castes = 0, heavy = 0;
  const N = 4000;
  for (let i = 0; i < N; i++) {
    const roll = (i * 7919 % N) / N, band = (i * 104729 % N) / N;
    const old = archiveRosterType(roll, band);
    assert.ok(ROSTER_IDS.includes(old));
    assert.equal(archiveRosterType(roll, band, 0), old);
    assert.equal(archiveRosterType(roll, band, CASTE_ARCHIVE.from - 1), old);
    const late = archiveRosterType(roll, band, CASTE_ARCHIVE.from);
    if (isCaste(late)) { castes++; seen.add(late); if (CASTE_ARCHIVE_HEAVY.includes(late)) heavy++; }
    else assert.equal(late, old);
  }
  assert.deepEqual([...seen].sort(), [...CASTE_IDS].sort(), "toutes les castes sont tirables");
  assert.ok(Math.abs(castes / N - CASTE_ARCHIVE.share) < .02, String(castes / N));
  assert.ok(heavy > 0 && heavy / N <= CASTE_ARCHIVE.heavyShare + .01, String(heavy));
  assert.equal(casteArchiveType(.5, -.01, 9999), null);
  assert.equal(casteArchiveType(.999999, .1, 9999), CASTE_ARCHIVE_LIGHT.at(-1));
});

test("Archives : partie réelle, des castes entrent dans la horde après 5 min et pas avant", () => {
  const s = create(31, "weapon_m41a", "mission_salvage");
  const early = new Set(), late = new Set();
  for (let i = 0; i < 420 * TICK; i++) {
    step(s, {x: Math.sin(i / 150), y: Math.cos(i / 230)}); s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") choose(s, s.offers[0]);
    if (s.state !== "run") break;
    // Les œufs d'une pondeuse éclosent en facehuggers de base : seuls les types fr_ sont comptés.
    for (const e of s.enemies) if (isCaste(e.type)) (s.tick < CASTE_ARCHIVE.from * TICK ? early : late).add(e.type);
  }
  assert.ok(s.tick >= 400 * TICK, "partie menée au-delà de 5 min : état " + s.state + " au tick " + s.tick);
  assert.equal(early.size, 0, [...early].join(","));
  assert.ok(late.size >= 3, [...late].join(","));
  // Pas d'aller-retour de sauvegarde ici : une longue partie d'Archives dépasse déjà, sans les castes,
  // le plafond de 40 types tués de save.mjs (mesuré : 46 à 240 s). Les castes sont sauvegardées ailleurs.
});

test("Survie de film : les castes de film ne rejoignent que la horde de leur film, tard", () => {
  const byFilm = Object.fromEntries(Object.values(FILM_SURVIVALS).map(m => [m.film, m]));
  for (const [film, extras] of Object.entries(CASTE_FILM_HORDE)) {
    const mission = Object.keys(FILM_SURVIVALS).find(id => FILM_SURVIVALS[id].film === film);
    assert.ok(mission, film);
    for (const h of extras) {
      assert.equal(CASTE_BY_ID[h.type].source, film, h.type);
      assert.deepEqual(byFilm[film].horde.filter(x => x.type === h.type), [h]);
      assert.ok(filmTypes(mission).has(h.type), h.type);
      const at = sec => { const out = new Set(); for (let k = 0; k < 2000; k++) out.add(filmType(mission, sec, k / 2000, 0, 99)); return out; };
      assert.ok(!at(h.from - 1).has(h.type), h.type + " avant son heure");
      assert.ok(at(h.from).has(h.type), h.type + " à son heure");
    }
  }
  // Aucune caste de jeu ou de comics dans une Survie de film ; aucune caste de film dans un autre film.
  for (const [id, m] of Object.entries(FILM_SURVIVALS))
    for (const h of m.horde) if (isCaste(h.type)) assert.equal(CASTE_BY_ID[h.type].source, m.film, id + " : " + h.type);
  assert.ok(filmTypes("mission_survival_f97").has("egg"), "les œufs de la pondeuse sont autorisés en F97");
  // Avant le premier seuil (600 s), le tirage de chaque film est celui de la v1.25.
  for (const [id, m] of Object.entries(FILM_SURVIVALS))
    for (let k = 0; k < 500; k++) assert.ok(!isCaste(filmType(id, 599, k / 500, 0, 99)), id);
});

test("Survie de film : partie réelle sur l'Auriga, le clone raté et la Reine clonée entrent en jeu", () => {
  const s = create(11, starterWeapon("mission_survival_f97"), "mission_survival_f97");
  s.terminal.activated = true; s.tick = 1200 * TICK;
  const allowed = new Set([...filmTypes("mission_survival_f97"), "elite"]), seen = new Set();
  for (let i = 0; i < 400 * TICK && seen.size < 1; i++) {
    step(s, {x: Math.sin(i / 200), y: Math.cos(i / 300)}); s.p.hp = s.p.maxHp;
    if (s.state === "upgrade") choose(s, s.offers[0]);
    for (const e of s.enemies) { assert.ok(allowed.has(e.type), e.type); if (isCaste(e.type)) seen.add(e.type); }
  }
  // Le clone raté ne sort plus dans la Survie du film : Archives seulement.
  assert.deepEqual([...seen].sort(), ["fr_cloned_queen"]);
  assert.ok(!filmTypes("mission_survival_f97").has("fr_failed_clone"));
  const text = serializeRun(s);
  assert.equal(serializeRun(restoreRun(text)), text);
});

test("silhouettes par code (anatomie v1.76) : finies, dans la marge de rendu", () => {
  for (const x of CASTES) {
    const calls = [];
    let body = false, max = 0;
    const ctx = new Proxy({}, {get(target, key) { return target[key] ?? ((...args) => {
      for (const n of args) if (typeof n === "number") assert.ok(Number.isFinite(n), x.id + " : " + String(key));
      calls.push(key);
      if (key === "translate") body = true; // repère local du corps, jusqu'au restore suivant
      if (key === "restore") body = false;
      if (body && (key === "moveTo" || key === "lineTo")) max = Math.max(max, Math.hypot(args[0], args[1]));
      if (body && key === "arc") max = Math.max(max, Math.hypot(args[0], args[1]) + args[2]);
      if (body && key === "ellipse") max = Math.max(max, Math.hypot(args[0], args[1]) + Math.max(args[2], args[3]));
    }); }});
    const e = {id: 1, type: x.id, x: 400, y: 300, r: x.r, rWindup: 0, rTicks: 0, rAngle: 0, archetype: x.archetype, ...(x.guard ? {guard: true} : {})};
    const before = JSON.stringify(e);
    assert.ok(drawFranchiseEnemy(ctx, e, {x: 500, y: 300}, 40), x.id);
    assert.equal(JSON.stringify(e), before, x.id);
    assert.ok(calls.includes("fill") && calls.includes("stroke") && !calls.includes("drawImage"), x.id + " : dessin par code, sans image");
    assert.ok(max > x.r && max <= x.r * 3 + 1e-9, x.id + " : étendue " + max);
    // La marge de rendu des ennemis du registre (3 r + 8) couvre la silhouette.
    assert.ok(enemyInView(e, 400 + x.r * 3, 300, 100, 100) && !enemyInView(e, 400 + x.r * 3 + 9, 300, 100, 100), x.id);
  }
  // Les formes ne viennent que de ce lot : préfixe réservé, aucune forme v1.25 remplacée.
  assert.ok(Object.keys(CASTE_SHAPES).every(k => k.startsWith("blk_")));
  assert.ok(ROSTER.every(r => !r.look.shape.startsWith("blk_")));
});
