import {drawIndividualWeapon,drawIndividualSprite,individualSpriteDefinition} from "./individual-sprites-v145.mjs";
import {contextProjection} from "./mission-projection.mjs";
import {npcObliqueArtwork,drawNpcObliqueBody,drawNpcReadout} from "./npc-art-v162.mjs";
// Quatrième lot de contenu, v1.43 (BL-LORE-22 et 23, suite de la bible 178 §10) : castes et armes encore
// absentes, et trois PNJ à poste fixe. Registre : data/content-lot4.v143.json (comparé par
// contenu-lot4-v143.test.mjs et contrôlé par scripts/validate_content_lot4_v143.py).
//
// MÊMES RÈGLES QUE LES TROIS PREMIERS LOTS :
//   - nom et source viennent de l'œuvre indiquée, rappelés de mémoire : `verification` vaut toujours
//     « à vérifier sur l'œuvre » et `sourceStatus` vaut « to_verify » ;
//   - comportement, motif de tir et statistiques sont une ADAPTATION DE JEU ;
//   - statut de règles « tested » seulement si un test Node exerce l'entrée ;
//   - statut visuel « BLOCKOUT » : formes géométriques originales tracées par code. Aucune apparence de
//     créature, de personnage, d'arme ou de décor n'est reproduite ; aucun dialogue n'est cité.
// Aucun comportement d'ennemi et aucun motif de tir nouveau. SEUL MÉCANISME NOUVEAU : le poste de service
// (partie C), qui code les trois rôles restés « specified » au troisième lot (réparer, ravitailler, rester
// neutre ou devenir hostile). Le registre daté du troisième lot n'est pas modifié : ses trois entrées y
// restent « specified », et ce lot en donne la version codée sous des identifiants neufs (`realise`).
// Ce module ne dépend d'aucun autre : la règle d'époque est dans contenu-lot4-v143-epoque.mjs.

export const LOT4_VERIFY = "à vérifier sur l'œuvre";
export const LOT4_VISUAL = "BLOCKOUT";
export const LOT4_SOURCES = Object.freeze({
  F86: "Aliens (1986)",
  F97: "Alien Resurrection (1997)",
  C17: "Alien: Covenant (2017)",
  G13: "Aliens: Colonial Marines (2013)",
  G14: "Alien: Isolation (2014)",
  G21: "Aliens: Fireteam Elite (2021)",
  ORI: "Création originale du projet"
});
const canonOf = source => /^[FPC]\d\d$/.test(source) ? "canon_film" : /^G\d\d$/.test(source) ? "licensed_game" : source === "EXT" ? "extended" : "ori";

// ---- A. Castes ----------------------------------------------------------------------------------------
// Même forme que LOT3_CASTES. Archétypes : tous existants (franchise-roster.mjs).
const c = (id, def) => Object.freeze({id: "fr_" + id, canon: canonOf(def.source), sourceStatus: "to_verify", verification: LOT4_VERIFY,
  rulesStatus: "tested", visualStatus: LOT4_VISUAL, ...def, look: Object.freeze({...def.look, blockout: true})});

export const LOT4_CASTES = Object.freeze([
  // ---- Films --------------------------------------------------------------------------------------------
  c("f97_facehugger", {name: "Facehugger de l'Auriga", family: "xeno", source: "F97", work: "Alien Resurrection", era: "2381", edition: "sortie cinéma",
    archetype: "swarm", hp: 8, r: 6, speed: 108, damage: 4, xp: 1, look: {shape: "blk_cluster", body: "#b09a84", accent: "#4a3a30"},
    behaviorNote: "Nuée au contact (archétype existant) ; la prise au visage n'est PAS codée pour cette entrée."}),
  c("f97_auriga_soldier", {name: "Soldat de l'Auriga", family: "human", source: "F97", work: "Alien Resurrection", era: "2381", edition: "sortie cinéma",
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 44, r: 10, speed: 66, damage: 6, xp: 4, look: {shape: "blk_square", body: "#4a5440", accent: "#d8d2b8"},
    behaviorNote: "Réutilise le tir d'escouade humaine existant. Son hostilité envers le joueur est une adaptation de jeu : Archives seulement."}),
  c("c17_facehugger", {name: "Facehugger du Covenant", family: "xeno", source: "C17", work: "Alien: Covenant", era: "2104", edition: "sortie cinéma",
    archetype: "swarm", hp: 8, r: 6, speed: 112, damage: 4, xp: 1, look: {shape: "blk_cluster", body: "#c8bca4", accent: "#5c5244"},
    behaviorNote: "Nuée au contact (archétype existant) ; la prise au visage n'est PAS codée pour cette entrée."}),
  // ---- Jeux sous licence -------------------------------------------------------------------------------
  c("acm_facehugger", {name: "Facehugger (Colonial Marines)", family: "xeno", source: "G13", work: "Aliens: Colonial Marines", era: "2179", edition: "jeu de base",
    archetype: "swarm", hp: 8, r: 6, speed: 110, damage: 4, xp: 1, look: {shape: "blk_cluster", body: "#bfae90", accent: "#54483a"},
    behaviorNote: "Nuée au contact (archétype existant) ; la prise au visage du jeu n'est PAS codée pour cette entrée."}),
  c("fte_synth_guardian", {name: "Garde synthétique de combat (Fireteam Elite)", family: "synthetic", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "ranged", shot: "kinetic", shotDamage: 7, hp: 48, r: 10, speed: 60, damage: 6, xp: 4, look: {shape: "blk_square", body: "#4c5660", accent: "#e8e2c8"},
    behaviorNote: "Réutilise le tir à distance existant."}),
  c("fte_synth_incinerator", {name: "Synthétique de combat Incinerator", family: "synthetic", source: "G21", work: "Aliens: Fireteam Elite", era: "2202", edition: "jeu de base",
    archetype: "brute", hp: 96, r: 13, speed: 50, damage: 13, xp: 7, look: {shape: "blk_hex", body: "#5a4a3c", accent: "#f0a040"},
    behaviorNote: "Réutilise la masse au contact existante ; le jet de flammes du jeu n'est PAS codé."})
]);
export const LOT4_CASTE_IDS = Object.freeze(LOT4_CASTES.map(x => x.id));
export const LOT4_CASTE_BY_ID = Object.freeze(Object.fromEntries(LOT4_CASTES.map(x => [x.id, x])));
export const isLot4Caste = type => Object.hasOwn(LOT4_CASTE_BY_ID, type);
export const LOT4_ARCHETYPES = Object.freeze(["swarm", "ranged", "brute"]);

// Archives (cadre « Simulation ») : toutes les castes du lot, à partir de `from` secondes, sur la bande du
// second tirage restée libre entre le troisième lot (0,62 à 0,72) et les escouades de faction (≥ 0,8).
// Aucun tirage ajouté : relit les deux nombres déjà tirés par core.mjs.
// Aucune caste de ce lot n'entre dans une Survie de film ni dans une carte fermée.
export const LOT4_ARCHIVE = Object.freeze({mission: "mission_salvage", from: 300, bandFrom: .72, bandTo: .8});
export function lot4ArchiveType(missionId, roll, band, seconds) {
  if (missionId !== LOT4_ARCHIVE.mission || !(seconds >= LOT4_ARCHIVE.from) || !(band >= LOT4_ARCHIVE.bandFrom && band < LOT4_ARCHIVE.bandTo)) return null;
  return LOT4_CASTE_IDS[Math.min(LOT4_CASTE_IDS.length - 1, Math.max(0, Math.floor(roll * LOT4_CASTE_IDS.length)))];
}

// ---- B. Armes -----------------------------------------------------------------------------------------
// Même forme que LOT3_ARMES_DEFS. Motifs existants seulement : melee, cone, burst.
// `tool: true` = outil montré par l'œuvre, employé comme arme sous la mention « outil détourné »
// (bible 25 §1, décision 38) : son efficacité au combat est une adaptation de jeu.
export const LOT4_TOOL_LABEL = "outil détourné";
const w = def => Object.freeze({canon: canonOf(def.source), sourceStatus: "to_verify", visual: LOT4_VISUAL, ...def});
export const LOT4_ARMES_DEFS = Object.freeze({
  weapon_power_loader: w({label: "Exosquelette de manutention P-5000", source: "F86", pattern: "melee", mag: 1, interval: 58, reload: 1, range: 56, damage: 20, bonus: 5, half: 0.7, stun: 20, passive: "passive_circuits", passiveLabel: "Circuits", evolution: "Pince de quai", era: 2179, tool: true}),
  weapon_ion_torch: w({label: "Chalumeau ionique de Sévastopol", source: "G14", pattern: "cone", mag: 30, interval: 7, reload: 100, range: 62, damage: 3, bonus: 1, half: 0.3, passive: "passive_fuel", passiveLabel: "Réservoir", evolution: "Découpe de cloison", era: 2137, tool: true}),
  weapon_l33_pike: w({label: "Fusil L33 Pike", source: "G21", pattern: "burst", mag: 30, interval: 24, reload: 96, range: 390, damage: 7, bonus: 2, burst: 3, passive: "passive_stabilizer", passiveLabel: "Stabilisateur", evolution: "Salve de pique", era: 2202})
});
export const LOT4_ARMES_BLOCKOUT = Object.freeze({
  weapon_power_loader: {forme: "bloc", longueur: 14, epaisseur: 9, teinte: "#d0a430"},
  weapon_ion_torch: {forme: "bloc", longueur: 9, epaisseur: 4, teinte: "#7c8894"},
  weapon_l33_pike: {forme: "bloc", longueur: 19, epaisseur: 4, teinte: "#5c6a62"}
});
export const LOT4_ARMES_IDS = Object.freeze(Object.keys(LOT4_ARMES_DEFS));
export const LOT4_ARMES_SOURCES = Object.freeze(Object.fromEntries(LOT4_ARMES_IDS.map(id => [id, Object.freeze([LOT4_ARMES_DEFS[id].source])])));
// Règle d'époque : voir contenu-lot4-v143-epoque.mjs (la MÊME que celle des trois premiers lots).
export const LOT4_ERA_RULE = Object.freeze({year: 2179, hadleySources: Object.freeze(["F86", "G13"])});
export const lot4MenuOptions = () => LOT4_ARMES_IDS.map(id => ({id, label: `${LOT4_ARMES_DEFS[id].label} · ${LOT4_ARMES_DEFS[id].source}${LOT4_ARMES_DEFS[id].tool ? " · " + LOT4_TOOL_LABEL : ""} · BLOCKOUT`}));

// Tracé BLOCKOUT : un rectangle plein devant le porteur.
export function drawLot4Arme(ctx, run) {
  const forme = LOT4_ARMES_BLOCKOUT[run?.weaponId], p = run?.p;
  if (!forme || !p) return false;
  const cap = Number.isFinite(p.marineHeading) ? p.marineHeading : Number.isFinite(p.angle) ? p.angle : 0;
  const depart = (p.r ?? 8) * .6, {longueur, epaisseur, teinte} = forme;
  if (drawIndividualWeapon(ctx,run)) return true;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(cap);
  ctx.fillStyle = teinte;
  ctx.fillRect(depart, -epaisseur / 2, longueur, epaisseur);
  ctx.strokeStyle = "#101418";
  ctx.lineWidth = 1;
  ctx.strokeRect(depart, -epaisseur / 2, longueur, epaisseur);
  ctx.restore();
  return true;
}

// ---- C. PNJ à poste fixe ------------------------------------------------------------------------------
// Archétypes génériques sans nom propre : aucun personnage nommé d'un film n'est repris.
// Mécanisme ORI, distinct du PNJ à secourir du troisième lot (s.pnj) : UN poste par partie des Archives
// (s.poste), placé par la graine sans tirage aléatoire. Le PNJ ne bouge pas, ne suit pas, n'est ni visé ni
// blessé et ne rapporte aucune prime d'extraction.
//   repare     : remet à plein les munitions des sentinelles posées près du poste, un nombre limité de fois ;
//   ravitaille : recharge l'arme principale et les armes d'appui du joueur, un nombre limité de fois ;
//   ambigu     : reste neutre si le joueur le rejoint sans avoir tiré depuis `calm` pas ; devient hostile
//                (remplacé par l'ennemi existant `hostileType`) si le joueur entre dans sa zone de guet
//                « arme sortie », c'est-à-dire en ayant tiré ou frappé depuis moins de `calm` pas, ou s'il
//                y tire.
export const LOT4_PNJ_FAMILIES = Object.freeze({service: "Personnel de service", neutre: "Humains neutres ou ambigus"});
export const LOT4_PNJ_BEHAVIORS = Object.freeze({
  repare: "À poste fixe : remet à plein les munitions des sentinelles posées près de lui",
  ravitaille: "À poste fixe : recharge l'arme principale et les armes d'appui du joueur",
  ambigu: "À poste fixe : neutre si le joueur approche sans avoir tiré, hostile s'il approche arme sortie"
});
export const LOT4_PNJ_CODED = Object.freeze(["repare", "ravitaille", "ambigu"]);
const n = (id, def) => Object.freeze({id: "pnj_" + id, canon: canonOf(def.source), individual: "ori", sourceStatus: "to_verify", verification: LOT4_VERIFY,
  hostile: false, coded: true, rulesStatus: "tested", visualStatus: LOT4_VISUAL, ...def, contracts: Object.freeze([...def.contracts]), look: Object.freeze({...def.look, blockout: true})});

export const LOT4_PNJ = Object.freeze([
  n("technicien_poste", {name: "Technicien de maintenance à son poste", role: "Technicien de maintenance à poste fixe", family: "service", source: "ORI", work: "Création originale", era: "2179",
    behavior: "repare", realise: "pnj_technicien_colonie", bonusScore: 0, contracts: ["mission_salvage"], look: {shape: "carre", body: "#d0a040", accent: "#30281a"},
    note: "Rôle original. Version codée du technicien inscrit au troisième lot ; la réparation d'une porte n'est PAS codée."}),
  n("armurier_comptoir", {name: "Armurier à son comptoir", role: "Armurier à poste fixe", family: "service", source: "ORI", work: "Création originale", era: "2179",
    behavior: "ravitaille", realise: "pnj_armurier_poste", bonusScore: 0, contracts: ["mission_salvage"], look: {shape: "croix", body: "#707a84", accent: "#e0c060"},
    note: "Rôle original. Version codée de l'armurier inscrit au troisième lot."}),
  n("pillard_guetteur", {name: "Pillard de station aux aguets", role: "Pillard neutre tant qu'il n'est pas menacé", family: "neutre", source: "G14", work: "Alien: Isolation", era: "2137",
    behavior: "ambigu", realise: "pnj_pillard_neutre", bonusScore: 200, contracts: ["mission_salvage"], look: {shape: "cercle", body: "#5c5048", accent: "#c0a078"},
    note: "Rôle de jeu (groupes armés de la station) ; individu original. Version codée du pillard inscrit au troisième lot ; hostile, il devient le survivant hostile du registre v1.25."})
]);
export const LOT4_PNJ_IDS = Object.freeze(LOT4_PNJ.map(x => x.id));
export const LOT4_PNJ_BY_ID = Object.freeze(Object.fromEntries(LOT4_PNJ.map(x => [x.id, x])));
// Valeurs de prototype, non équilibrées. Distances en pixels, durées en pas (60 par seconde).
// reach = distance de service ; bench = rayon autour du poste où une sentinelle est remise en état ;
// sentryAmmo = munitions d'une sentinelle neuve (core.mjs) ; period = pas entre deux services ;
// uses = nombre de services par partie ; watch = zone de guet du pillard ; calm = pas sans tirer pour que
// l'arme compte comme rangée ; hostileType = ennemi existant qui remplace le pillard devenu hostile.
export const LOT4_PNJ_RULES = Object.freeze({radius: 9, reach: 44, bench: 96, sentryAmmo: 45, period: 600, uses: 3, watch: 130, calm: 120,
  nearCells: 8, farCells: 30, hostileType: "fr_sevastopol_survivor"});
export const LOT4_POSTE_STATES = Object.freeze(["attente", "service", "epuise", "neutre", "hostile", "absent"]);
import {grilleDe} from "./grille-v144.mjs"; // v1.44 : la grille fait 128 × 88 cases avec le plan en quartiers
const TILE = 32, COLS = 64, ROWS = 44;

export const lot4PosteFor = missionId => LOT4_PNJ.filter(x => x.contracts.includes(missionId));
export const lot4PosteContract = missionId => lot4PosteFor(missionId).length > 0;
export const lot4PosteAbsent = () => ({type: null, x: 0, y: 0, state: "absent", next: 0, uses: 0, shot: 0, armed: 0});

// Création : UN poste par partie, dans les contrats de son registre, hors défi quotidien. Aucun nombre
// aléatoire n'est tiré : le type et la case viennent de la graine. La case diffère de celle du PNJ à secourir.
export function lot4PosteCreate(s, fits, type) {
  const list = lot4PosteFor(s.missionId);
  if (!list.length || s.rules?.daily) return null;
  const seed = Number.isFinite(s.seed) ? Math.abs(Math.trunc(s.seed)) : 0, R = LOT4_PNJ_RULES, {COLS, ROWS} = grilleDe(s);
  const def = type ? list.find(x => x.id === type) : list[(seed + 1) % list.length];
  if (!def) return null;
  const cells = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    const d = s.nav?.[i] ?? -1, x = (i % COLS + .5) * TILE, y = (Math.floor(i / COLS) + .5) * TILE;
    if (d >= R.nearCells && d <= R.farCells && fits(s.grid, x, y, R.radius + 3) && !(s.pnj && Math.hypot(s.pnj.x - x, s.pnj.y - y) < TILE * 4)) cells.push(i);
  }
  if (!cells.length) return s.poste = lot4PosteAbsent();
  const i = cells[(seed * 11 + 5) % cells.length];
  return s.poste = {type: def.id, x: (i % COLS + .5) * TILE, y: (Math.floor(i / COLS) + .5) * TILE, state: "attente", next: 0, uses: def.behavior === "ambigu" ? 0 : R.uses, shot: s.shot ?? 0, armed: 0};
}

// Un pas. `api` = {event, spawn} de core.mjs (spawn = addEnemy).
export function lot4PosteStep(s, api) {
  const k = s.poste, def = LOT4_PNJ_BY_ID[k?.type];
  if (!def || (k.state !== "attente" && k.state !== "service")) return;
  const R = LOT4_PNJ_RULES, p = s.p, d = Math.hypot(p.x - k.x, p.y - k.y), shot = s.shot ?? 0;
  // Arme sortie : le joueur vient de tirer (compteur de tirs) ou de frapper (délai de son arme principale en cours).
  if (shot !== k.shot || p.cooldown > 0) { k.shot = shot; k.armed = s.tick + R.calm; }
  if (def.behavior === "ambigu") {
    if (d < R.watch && s.tick < k.armed) {
      if (!api.spawn?.(s, R.hostileType, k.x, k.y)) return; // plafond d'ennemis atteint : il attend encore
      k.state = "hostile";
      api.event?.(s, def.name + " vous a vu approcher arme sortie : il se jette sur vous.");
    } else if (d < R.reach) {
      k.state = "neutre";
      if (s.chestRewards && Number.isSafeInteger(s.chestRewards.score)) s.chestRewards.score += def.bonusScore;
      api.event?.(s, def.name + " vous laisse passer : " + def.bonusScore + " points pour un passage sans coup de feu.");
    }
    return;
  }
  if (d >= R.reach || s.tick < k.next) return;
  let done = false;
  if (def.behavior === "repare") {
    for (const t of s.sentries ?? []) if (t.ammo < R.sentryAmmo && Math.hypot(t.x - k.x, t.y - k.y) < R.bench) { t.ammo = R.sentryAmmo; done = true; }
  } else {
    for (const slot of [p, ...(s.supportWeapons ?? [])]) if (slot.ammo < slot.mag || slot.reload > 0) { slot.ammo = slot.mag; slot.reload = 0; done = true; }
  }
  if (k.state === "attente") { k.state = "service"; if (!done) api.event?.(s, def.name + (def.behavior === "repare" ? " : posez une sentinelle près du poste pour la faire remettre en état." : " : revenez ici pour être ravitaillé.")); }
  if (!done) return;
  k.uses--; k.next = s.tick + R.period;
  api.event?.(s, def.name + (def.behavior === "repare" ? " : sentinelle remise en état" : " : munitions rendues") + " (" + k.uses + " service" + (k.uses > 1 ? "s" : "") + " restant" + (k.uses > 1 ? "s" : "") + ").");
  if (k.uses === 0) k.state = "epuise";
}

// Ligne du bilan de fin de partie : [libellé, valeur], ou null sans poste dans la partie.
export function lot4PosteBilan(s) {
  const k = s?.poste, def = LOT4_PNJ_BY_ID[k?.type];
  if (!def) return null;
  const used = LOT4_PNJ_RULES.uses - k.uses;
  return ["Poste de service", def.name + " : " + (k.state === "hostile" ? "devenu hostile à votre approche, arme sortie"
    : k.state === "neutre" ? "resté neutre, passage sans coup de feu, " + def.bonusScore + " points"
    : def.behavior === "ambigu" ? "jamais approché"
    : k.state === "attente" ? "jamais rejoint" : used + " service" + (used > 1 ? "s" : "") + " sur " + LOT4_PNJ_RULES.uses)];
}

// Sauvegarde : forme stricte, type admis par le contrat, position dans la carte.
export function lot4PosteValid(k, missionId, etat) {
  const {COLS, ROWS} = grilleDe(etat);
  const keys = k && typeof k === "object" && !Array.isArray(k) ? Object.keys(k).sort().join() : "";
  if (keys !== "armed,next,shot,state,type,uses,x,y") return false;
  const int = v => Number.isSafeInteger(v) && v >= 0;
  if (!LOT4_POSTE_STATES.includes(k.state) || !int(k.next) || !int(k.uses) || !int(k.shot) || !int(k.armed) || k.uses > LOT4_PNJ_RULES.uses || !Number.isFinite(k.x) || !Number.isFinite(k.y)) return false;
  if (k.state === "absent") return k.type === null && k.x === 0 && k.y === 0 && k.next === 0 && k.uses === 0 && k.shot === 0 && k.armed === 0;
  const def = lot4PosteFor(missionId).find(x => x.id === k.type);
  if (!def || !(k.x > 0 && k.y > 0 && k.x < COLS * TILE && k.y < ROWS * TILE)) return false;
  if (def.behavior === "ambigu") return k.uses === 0 && ["attente", "neutre", "hostile"].includes(k.state);
  return ["attente", "service", "epuise"].includes(k.state) && (k.uses === 0) === (k.state === "epuise") && (k.state !== "attente" || k.uses === LOT4_PNJ_RULES.uses);
}

// Tracé BLOCKOUT : forme pleine simple, anneau de service (ou de guet pour le pillard), étiquette de rôle.
// Un pillard devenu hostile n'est plus tracé ici : l'ennemi qui le remplace a son propre tracé.
export function drawLot4Poste(ctx, s, paintOverlay) {
  const k = s?.poste, def = LOT4_PNJ_BY_ID[k?.type];
  if (!def || k.state === "hostile" || k.state === "absent") return false;
  const R = LOT4_PNJ_RULES, r = R.radius, L = def.look;
  ctx.save();
  ctx.translate(k.x, k.y);
  const heading = Math.atan2(s.p.y-k.y,s.p.x-k.x);
  const art=npcObliqueArtwork(ctx,k.type,heading);
  if(art){
    if(k.state==="attente"||k.state==="service"){
      ctx.beginPath();ctx.arc(0,0,def.behavior==="ambigu"?R.watch:R.reach,0,Math.PI*2);ctx.strokeStyle=L.accent;ctx.lineWidth=2;ctx.stroke();
    }
    drawNpcObliqueBody(ctx,art);
    const label=def.behavior==="repare"?"ATELIER"+(k.uses?" ×"+k.uses:" FERMÉ"):
      def.behavior==="ravitaille"?"ARMURIER"+(k.uses?" ×"+k.uses:" FERMÉ"):k.state==="neutre"?"NEUTRE":"SUR SES GARDES";
    ctx.restore();
    const readout=()=>drawNpcReadout(ctx,art,k.x,k.y,label);
    if(paintOverlay)paintOverlay(readout);else readout();
    return true;
  }
  if (contextProjection(ctx)==="three-quarter"||!drawIndividualSprite(ctx,k.type,{x:0,y:0,heading,width:individualSpriteDefinition(k.type)?.drawWidth ?? 48})) {
  ctx.beginPath();
  if (L.shape === "cercle") ctx.arc(0, 0, r, 0, Math.PI * 2);
  else if (L.shape === "croix") { ctx.rect(-r, -r / 3, r * 2, r * 2 / 3); ctx.rect(-r / 3, -r, r * 2 / 3, r * 2); }
  else ctx.rect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = L.body; ctx.fill();
  ctx.strokeStyle = k.state === "epuise" ? "#8a9096" : L.accent; ctx.lineWidth = 2; ctx.stroke();
  }
  const uiRadius = individualSpriteDefinition(k.type) ? Math.max(r,(individualSpriteDefinition(k.type).drawWidth ?? 48) * .5) : r;
  if (k.state === "attente" || k.state === "service") { ctx.beginPath(); ctx.arc(0, 0, def.behavior === "ambigu" ? R.watch : R.reach, 0, Math.PI * 2); ctx.strokeStyle = k.state === "epuise" ? "#8a9096" : L.accent; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.fillStyle = "#e8eef2"; ctx.font = "9px monospace"; ctx.textAlign = "center";
  ctx.fillText(def.behavior === "repare" ? "ATELIER" + (k.uses ? " ×" + k.uses : " FERMÉ") : def.behavior === "ravitaille" ? "ARMURIER" + (k.uses ? " ×" + k.uses : " FERMÉ") : k.state === "neutre" ? "NEUTRE" : "SUR SES GARDES", 0, -uiRadius - 6);
  ctx.restore();
  return true;
}

// ---- Registre : forme exacte de data/content-lot4.v143.json -------------------------------------------
export function lot4Registry() {
  return {
    version: "1.43", tickets: ["BL-LORE-22", "BL-LORE-23"], lot: "quatrième lot de contenu",
    notes: "Castes et armes encore absentes, trois PNJ à poste fixe. Noms, sources et époques rappelés de mémoire : à vérifier sur l'œuvre. Statistiques, comportements et motifs = adaptation de jeu. Visuel = formes géométriques originales BLOCKOUT ; aucune fidélité visuelle n'est déclarée.",
    balance_status: "not_measured_with_players", productionReady: false,
    sources: LOT4_SOURCES,
    castes: {
      newArchetypes: {}, reusedArchetypes: LOT4_ARCHETYPES,
      presence: {filmSurvivals: {}, archives: LOT4_ARCHIVE},
      entries: LOT4_CASTES.map(x => ({
        id: x.id, name: x.name, family: x.family, source: x.source, work: x.work, era: x.era, edition: x.edition,
        canon: x.canon, sourceStatus: x.sourceStatus, verification: x.verification,
        behavior: {archetype: x.archetype, new: false, status: "ADAPTED_GAMEPLAY", note: x.behaviorNote},
        stats: {hp: x.hp, r: x.r, speed: x.speed, damage: x.damage, xp: x.xp},
        rules_status: x.rulesStatus, visual_status: x.visualStatus, look: x.look, productionReady: false
      }))
    },
    armes: {
      newPatterns: [], eraRule: LOT4_ERA_RULE, toolLabel: LOT4_TOOL_LABEL,
      entries: LOT4_ARMES_IDS.map(id => {
        const {label, source, canon, sourceStatus, pattern, era, visual, passive, passiveLabel, evolution, tool, ...stats} = LOT4_ARMES_DEFS[id];
        return {id, name: label, source, work: LOT4_SOURCES[source], era, canon, sourceStatus, verification: LOT4_VERIFY,
          pattern: {id: pattern, new: false, status: "ADAPTED_GAMEPLAY"}, stats, passive, passiveLabel,
          evolution: {weaponId: id, passiveId: passive, name: evolution},
          ...(tool ? {tool: true, adaptation: "OUTIL de l'œuvre : son emploi comme arme est une ADAPTATION (« " + LOT4_TOOL_LABEL + " », bible 25 §1)."} : {}),
          rules_status: "tested", visual_status: visual, blockout: LOT4_ARMES_BLOCKOUT[id], productionReady: false};
      })
    },
    pnj: {
      mechanism: {new: true, module: "prototype/contenu-lot4-v143.mjs", status: "ORI_GAMEPLAY",
        note: "Un poste de service par partie des Archives, placé par la graine sans tirage aléatoire. Le PNJ ne bouge pas, n'est ni visé ni blessé. Réparation des sentinelles proches, ravitaillement du joueur (nombre de services limité), ou pillard neutre qui devient le survivant hostile du registre v1.25 si le joueur approche en ayant tiré récemment. Valeurs provisoires."},
      families: LOT4_PNJ_FAMILIES, behaviors: LOT4_PNJ_BEHAVIORS, codedBehaviors: LOT4_PNJ_CODED, rules: LOT4_PNJ_RULES, states: LOT4_POSTE_STATES,
      entries: LOT4_PNJ.map(x => ({
        id: x.id, name: x.name, role: x.role, family: x.family, hostile: x.hostile, source: x.source, work: x.work, era: x.era,
        canon: x.canon, individual: x.individual, sourceStatus: x.sourceStatus, verification: x.verification,
        behavior: {id: x.behavior, coded: x.coded, status: "ORI_GAMEPLAY"}, realise: x.realise, contracts: x.contracts, bonusScore: x.bonusScore, note: x.note,
        rules_status: x.rulesStatus, visual_status: x.visualStatus, look: x.look, productionReady: false
      }))
    }
  };
}
