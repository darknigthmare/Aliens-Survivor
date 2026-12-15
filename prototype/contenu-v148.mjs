// Dark Descent model profiles, kept outside the historical caste registries.
// Identity follows Tamás Kerti's model presentations. Those renders and test animations
// are not retail screenshots or move sets. All combat values below are ADAPTED_GAMEPLAY.
export const V148_ARCHIVE = Object.freeze({mission: "mission_salvage", guardianFrom: 300, bandFrom: .46, bandTo: .5, titanAt: 300});
export const V148_GUARDIAN = "fr_dd_guardian";
export const V148_CHESTBURSTER = "fr_dd_chestburster";
export const V148_TITAN = "fr_dd_titan";
export const V148_REQUIRED_EXPORTS = Object.freeze(["topdown", "three-quarter"]);

const profile = (id, def) => Object.freeze({
  id, source: "G23", work: "Aliens: Dark Descent (2023)", canon: "licensed_game",
  sourceStatus: "creator_model_identified", gameplayStatus: "ADAPTED_GAMEPLAY",
  visualStatus: "source_identified_unapproved", productionReady: false,
  biologicalCasteClaim: false, retailMovesetCertified: false, metricScaleCertified: false,
  ...def, requiredExports: Object.freeze([...(def.requiredExports??V148_REQUIRED_EXPORTS)]),
  availableExports: Object.freeze([...def.availableExports]), look: Object.freeze({...def.look, blockout: true})
});

export const V148_ENEMIES = Object.freeze([
  profile(V148_GUARDIAN, {
    name: "Guardian (modèle Dark Descent)", identityKind: "named_model_profile", family: "human",
    art_ready: true, availableExports: ["topdown", "three-quarter"], visualStatus: "GENERATED_PENDING_VISUAL_QA",
    sourceClassification: "modified_human_melee_model",
    sourceUrl: "https://tomycurti.artstation.com/projects/PXvWG8",
    sourceIdentity: "Humanoïde chauve modifié, masque respiratoire, réservoirs cyan, fenêtre thoracique ronde et hache tenue aux deux mains.",
    identityBoundary: "Modèle précis présenté par Tamás Kerti ; aucun alias du synthétique Guardian de Fireteam Elite, du Guardian Genesis ou d'une catégorie générique de Darwin Era.",
    archetype: "brute", hp: 84, r: 11, speed: 55, damage: 14, xp: 7,
    look: {shape: "blk_square", body: "#64594c", accent: "#6cbfca"},
    behaviorNote: "Poursuite, contact de mêlée et repousse de l'archétype brute existant. Pas de sang acide ni d'éclosion inventée. Archives uniquement."
  }),
  profile(V148_CHESTBURSTER, {
    name: "Chestburster (Dark Descent)", identityKind: "life_stage_variant", family: "xeno",
    art_ready: true, requiredExports: ["three-quarter"], availableExports: ["three-quarter"],
    visualStatus: "THREE_QUARTER_READY_TOPDOWN_GENERATION_BLOCKED", projectionCoverage: "partial",
    generationStatus: "topdown_moderation_blocked", generationRequestId: "6e603577-bacb-4202-821e-12991113d77f",
    viewLimitation: "Export 3/4 réel disponible ; vue zénithale refusée et absente. La vue zénithale utilise le secours tactique procédural existant, sans faux export ni rotation de l'image oblique.",
    sourceClassification: "xenomorph_larval_model",
    sourceUrl: "https://tomycurti.artstation.com/projects/zPLvr6",
    sourceIdentity: "Corps larvaire serpentiforme annelé, crâne lisse allongé, mâchoire dentée et longue queue terminée en pointe.",
    identityBoundary: "Stade larvaire du modèle Dark Descent présenté par Tamás Kerti, distinct des Chestbursters du Nostromo, de l'Auriga, du Covenant et de Renaissance ; aucun alias ni nouvelle espèce biologique.",
    archetype: "swarm", hp: 10, r: 6, speed: 110, damage: 3, xp: 1,
    look: {shape: "blk_diamond", body: "#ad9878", accent: "#dfcfad"},
    behaviorNote: "Petit poursuivant rapide utilisant l'archétype swarm existant. Son attaque au contact est ADAPTED_GAMEPLAY, pas un comportement retail certifié. Aucun cycle d'éclosion ni métamorphose ajouté. Archives uniquement, avec les mêmes apparitions et statistiques quelle que soit la caméra."
  }),
  profile(V148_TITAN, {
    name: "Titan (Dark Descent)", identityKind: "named_boss_individual", family: "xeno",
    art_ready: false, availableExports: [], visualStatus: "REFERENCE_READY_GENERATION_BLOCKED",
    generationStatus: "moderation_blocked", generationRequestId: "741cd839-a557-49fd-b9d1-21661c2c62ba",
    sourceClassification: "named_biomechanical_boss_model",
    sourceUrl: "https://tomycurti.artstation.com/projects/BXPZEz",
    sourceIdentity: "Organisme biomécanique massif, manteau crânien allongé évasé à deux pointes arrière, deux bras massifs, petits membres postérieurs repliés presque vestigiaux sous le bassin et longue queue.",
    identityBoundary: "Individu boss nommé, pas une caste biologique supplémentaire. Aucun alias avec la Reine, l'Ultramorph, le concept initial ou le concept final du Titan.",
    archetype: "charger", hp: 320, r: 17, speed: 42, damage: 18, xp: 20,
    look: {shape: "blk_hex", body: "#29252b", accent: "#a59189"},
    behaviorNote: "Désactivé : génération 3/4 refusée, vue dorsale différée et aucun export disponible. Chemin préparé pour remplacer le chef des Archives à 5 minutes avec une charge télégraphiée existante et une seule apparition. Combat et rayon de collision restent une adaptation, pas le combat retail."
  })
]);
export const V148_IDS = Object.freeze(V148_ENEMIES.map(e => e.id));
export const V148_BY_ID = Object.freeze(Object.fromEntries(V148_ENEMIES.map(e => [e.id, e])));
export const isV148Enemy = type => Object.hasOwn(V148_BY_ID, type);
export const isV148Titan = type => type === V148_TITAN;
export const v148ArtReady = type => V148_BY_ID[type]?.art_ready === true &&
  V148_BY_ID[type].requiredExports.every(view => V148_BY_ID[type].availableExports.includes(view));
export const V148_HORDE_IDS = Object.freeze([V148_GUARDIAN, V148_CHESTBURSTER]);
export const V148_ACTIVE_HORDE = Object.freeze(V148_HORDE_IDS.filter(v148ArtReady));

// Reuse the two existing archive draws. The interval lies after the V142 caste band
// (ending at .36) and before lot 2 (starting at .5); no extra RNG is consumed.
// Titan never enters a recurring horde pool.
export function v148ArchiveType(missionId, roll, band, seconds) {
  if (missionId !== V148_ARCHIVE.mission || !(seconds >= V148_ARCHIVE.guardianFrom) ||
      !(band >= V148_ARCHIVE.bandFrom && band < V148_ARCHIVE.bandTo) || !V148_ACTIVE_HORDE.length) return null;
  // Only ready profiles occupy the interval; an unavailable larva cannot steal
  // the Guardian's chance. The already supplied roll selects between ready models.
  return V148_ACTIVE_HORDE[Math.min(V148_ACTIVE_HORDE.length-1,Math.max(0,Math.floor(roll*V148_ACTIVE_HORDE.length)))];
}
export const v148BossType = missionId => missionId === V148_ARCHIVE.mission && v148ArtReady(V148_TITAN) ? V148_TITAN : "elite";

// Existing bossSpawned is the persistent, monotonic once-per-run gate. Keeping it
// also preserves an already spawned/dead generic leader in pre-V148 saves.
export function v148TitanOncePerRun(s) {
  return s.missionId === V148_ARCHIVE.mission && !s.bossSpawned && !s.bossDefeated &&
    !s.enemies.some(e => isV148Titan(e.type) || (e.type === "elite" && e.finalElite !== false));
}
export function v148CanSpawn(s, type) {
  if (!isV148Enemy(type)) return true;
  if (s.missionId !== V148_ARCHIVE.mission || !v148ArtReady(type)) return false;
  return !isV148Titan(type) || v148TitanOncePerRun(s);
}
// Pure consistency helper for the prepared boss path; it cannot activate or spawn it.
export function v148TitanStateValid(s) {
  const titans = s.enemies.filter(e => isV148Titan(e.type));
  const defeatedTitan = s.stats?.kinds.includes(V148_TITAN) ?? false;
  if (s.missionId !== V148_ARCHIVE.mission) return titans.length === 0 && !defeatedTitan;
  if (titans.length > 1 || (defeatedTitan && (!s.bossSpawned || !s.bossDefeated))) return false;
  return titans.length === 0 || (s.bossSpawned && !s.bossDefeated && titans[0].finalElite === true &&
    !s.enemies.some(e => e.type === "elite" && e.finalElite !== false));
}
// Production saves reject unavailable profiles even if their prepared state is coherent.
// Called only after the save decoder has validated the enemy/stat arrays.
export function v148StateValid(s) {
  const named = [...s.enemies.filter(e => isV148Enemy(e.type)).map(e => e.type),
    ...(s.stats?.kinds.filter(isV148Enemy) ?? [])];
  if (named.length && s.missionId !== V148_ARCHIVE.mission) return false;
  return named.every(v148ArtReady) && v148TitanStateValid(s);
}

export function v148Registry() {
  return {
    version: "1.48", scope: "Source-specific Dark Descent profiles enabled by their own minimum export requirements, independent of mission camera",
    gameplayStatus: "ADAPTED_GAMEPLAY", productionReady: false,
    balanceStatus: "not_measured_with_players", sourceFramesCertified: false,
    artAvailabilityMeaning: "The profile's minimum required exports are available and presence-checked; not full camera coverage or certified visual fidelity",
    defaultRequiredExports: V148_REQUIRED_EXPORTS,
    cameraAffectsSpawns: false,
    presence: {mission: V148_ARCHIVE.mission, filmSurvivals: [], hadley: false,
      horde: {from: V148_ARCHIVE.guardianFrom, bandFrom: V148_ARCHIVE.bandFrom, bandTo: V148_ARCHIVE.bandTo,
        configured: V148_HORDE_IDS, active: V148_ACTIVE_HORDE, selection: "Existing roll shared equally between art-ready profiles; no additional RNG"},
      guardian: {active: v148ArtReady(V148_GUARDIAN), from: V148_ARCHIVE.guardianFrom, bandFrom: V148_ARCHIVE.bandFrom, bandTo: V148_ARCHIVE.bandTo},
      chestburster: {active: v148ArtReady(V148_CHESTBURSTER), from: V148_ARCHIVE.guardianFrom, sharesGuardianInterval: true},
      titan: {active: v148ArtReady(V148_TITAN), configuredAt: V148_ARCHIVE.titanAt, maximumPerRun: 1, replacesWhenEnabled: "generic_final_elite", savedGate: "bossSpawned", recurringHorde: false},
      currentFinalBoss: v148BossType(V148_ARCHIVE.mission)},
    entries: V148_ENEMIES
  };
}
