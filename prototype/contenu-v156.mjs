// This licensed collector design is distinct from film/game biological castes.
// Source photographs establish the NECA sculpt, not official size or combat values.
export const V156_SNAKE = "fr_snake_neca_2019";
export const V156_ARCHIVE = Object.freeze({mission: "mission_salvage", from: 300, bandFrom: .38, bandTo: .40});
export const V156_REQUIRED_EXPORTS = Object.freeze(["topdown", "three-quarter"]);

export const V156_ENEMIES = Object.freeze([Object.freeze({
  id: V156_SNAKE, name: "Snake Alien (NECA Kenner Tribute 2019)", family: "xeno",
  source: "EXT", work: "NECA Kenner Tribute Series 13 (2019)", canon: "licensed_collectible",
  sourceStatus: "manufacturer_photographs_inspected", identityKind: "licensed_collectible_design",
  sourceUrl: "https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-13-godzilla-1963",
  sourceIdentity: "Corps serpentiforme sans jambes ni bras humanoïdes, crâne allongé à crête cuivrée ajourée, deux défenses claires, éventail costal à projections crochues et longue queue segmentée à pointe sombre ; face vert charbon et dos cuivré de la sculpture NECA.",
  identityBoundary: "Réinterprétation NECA Series 13 du Snake Alien Kenner ; identité distincte du Scorpion de la même série. Aucune apparition de ce design dans un film, aucune nouvelle caste biologique certifiée, aucune taille diégétique déduite des dimensions du jouet.",
  centralReference: Object.freeze({repository: "darknigthmare/alien_base", commit: "b7aad70211333c4d71859cd3adf5756eae706e8f",
    path: "data/entities.v1.json", blobSha: "393e88526dd16cd67c730761f23f68c4d8b97145", entityId: "profile.whw.extended.kenner-snake"}),
  biologicalCasteClaim: false, filmAppearanceClaim: false, metricScaleCertified: false,
  officialCombatClaim: false, gameplayStatus: "ADAPTED_GAMEPLAY", balanceStatus: "not_measured_with_players",
  visualStatus: "GENERATED_REVIEW_PENDING", productionReady: false, art_ready: true,
  requiredExports: V156_REQUIRED_EXPORTS, availableExports: V156_REQUIRED_EXPORTS,
  exportProvenance: Object.freeze({topdown: "generated_v156", threeQuarter: "generated_v156"}),
  // Existing ordinary-chaser values are local prototype balance, not imported lore.
  archetype: "chaser", hp: 36, r: 10, speed: 74, damage: 8, xp: 3,
  look: Object.freeze({shape: "blk_diamond", body: "#242b23", accent: "#8c604b", blockout: true}),
  behaviorNote: "Poursuite et contact de mêlée de l'archétype chaser existant. Sang acide générique hérité de la famille xeno : adaptation de simulation, sans venin ni attaque inventée et sans importer les statistiques des jeux sources. Archives seulement ; aucun changement de combat selon la caméra."
})]);
export const V156_IDS = Object.freeze(V156_ENEMIES.map(e => e.id));
export const V156_BY_ID = Object.freeze(Object.fromEntries(V156_ENEMIES.map(e => [e.id, e])));
export const isV156Enemy = type => Object.hasOwn(V156_BY_ID, type);
export const v156ArtReady = type => V156_BY_ID[type]?.art_ready === true &&
  V156_BY_ID[type].requiredExports.every(view => V156_BY_ID[type].availableExports.includes(view));
export const V156_ACTIVE_HORDE = Object.freeze(V156_IDS.filter(v156ArtReady));

// Reuse the existing archive draws. The V155 band ends at .38; V148 starts at .46.
// Historical intervals are not resized and the camera does not affect selection.
export function v156ArchiveType(missionId, roll, band, seconds) {
  if (missionId !== V156_ARCHIVE.mission || !(seconds >= V156_ARCHIVE.from) ||
      !(band >= V156_ARCHIVE.bandFrom && band < V156_ARCHIVE.bandTo) || !V156_ACTIVE_HORDE.length) return null;
  return V156_ACTIVE_HORDE[Math.min(V156_ACTIVE_HORDE.length-1, Math.max(0, Math.floor(roll*V156_ACTIVE_HORDE.length)))];
}
export function v156CanSpawn(s, type) {
  return !isV156Enemy(type) || (s.missionId === V156_ARCHIVE.mission && v156ArtReady(type));
}
// The save decoder has already validated the shape of enemies and statistics.
export function v156StateValid(s) {
  const named = [...s.enemies.flatMap(e => [e.type,e.skin].filter(isV156Enemy)),
    ...(s.stats?.kinds.filter(isV156Enemy) ?? [])];
  return !named.length || (s.missionId === V156_ARCHIVE.mission && named.every(v156ArtReady));
}
export function v156Registry() {
  return {
    version: "1.56", scope: "One NECA Kenner Tribute collector identity, Archives simulation only",
    gameplayStatus: "ADAPTED_GAMEPLAY", productionReady: false, cameraAffectsSpawns: false,
    minimumExportMeaning: "Two static poses are available; no animation, metric scale or certified 1:1 fidelity is implied",
    presence: {mission: V156_ARCHIVE.mission, filmSurvivals: [], hadley: false,
      horde: {...V156_ARCHIVE, configured: V156_IDS, active: V156_ACTIVE_HORDE,
        selection: "Existing two archive draws; local interval, no additional RNG"}},
    entries: V156_ENEMIES
  };
}
