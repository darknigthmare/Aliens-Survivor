// A licensed collectible design, explicitly separate from the film/game caste registers.
// Photographs identify the NECA sculpt, not a biological caste or an official combat profile.
export const V155_MANTIS = "fr_mantis_neca_2016";
export const V155_ARCHIVE = Object.freeze({mission: "mission_salvage", from: 300, bandFrom: .36, bandTo: .38});
export const V155_REQUIRED_EXPORTS = Object.freeze(["topdown", "three-quarter"]);

export const V155_ENEMIES = Object.freeze([Object.freeze({
  id: V155_MANTIS, name: "Mantis Alien (NECA Kenner Tribute 2016)", family: "xeno",
  source: "EXT", work: "NECA Kenner Tribute Series 10 (2016)", canon: "licensed_collectible",
  sourceStatus: "manufacturer_photographs_inspected", identityKind: "licensed_collectible_design",
  sourceUrl: "https://store.necaonline.com/blogs/news/shipping-this-week-aliens-series-10-freddy-s-revenge-1-4-scale-freddy-and-foam-space-jockey",
  sourceIdentity: "Deux longs bras ravisseurs, deux jambes repliées, crâne incurvé à plaques ajourées, arceaux d'épaules ouverts, queue courte crochue ; vert translucide et gris os de la sculpture NECA.",
  identityBoundary: "Réinterprétation NECA Series 10 du Mantis Alien Kenner ; pas une apparition dans un film, pas une copie métrique du jouet Kenner original et pas une nouvelle caste biologique certifiée.",
  centralReference: Object.freeze({repository: "darknigthmare/alien_base", commit: "b7aad70211333c4d71859cd3adf5756eae706e8f",
    path: "data/research/aliens-survivor/2026-12-05/castes/mantis-alien/kenner-tribute-neca-series-10-2016/FIDELITE.v10.md"}),
  biologicalCasteClaim: false, filmAppearanceClaim: false, metricScaleCertified: false,
  officialCombatClaim: false, gameplayStatus: "ADAPTED_GAMEPLAY", balanceStatus: "not_measured_with_players",
  visualStatus: "GENERATED_REVIEW_PENDING", productionReady: false, art_ready: true,
  requiredExports: V155_REQUIRED_EXPORTS, availableExports: V155_REQUIRED_EXPORTS,
  exportProvenance: Object.freeze({topdown: "generated_v155", threeQuarter: "unchanged_alien_base_v10_reuse"}),
  // The existing ordinary chaser profile supplies these local prototype values.
  archetype: "chaser", hp: 36, r: 10, speed: 74, damage: 8, xp: 3,
  look: Object.freeze({shape: "blk_diamond", body: "#3e5a36", accent: "#a4aa91", blockout: true}),
  behaviorNote: "Poursuite et contact de mêlée de l'archétype chaser existant. Sang acide générique hérité de la famille xeno : adaptation de simulation, sans attaque propre à la figurine ni reproduction de son mécanisme de jouet. Archives seulement ; aucun changement de combat selon la caméra."
})]);
export const V155_IDS = Object.freeze(V155_ENEMIES.map(e => e.id));
export const V155_BY_ID = Object.freeze(Object.fromEntries(V155_ENEMIES.map(e => [e.id, e])));
export const isV155Enemy = type => Object.hasOwn(V155_BY_ID, type);
export const v155ArtReady = type => V155_BY_ID[type]?.art_ready === true &&
  V155_BY_ID[type].requiredExports.every(view => V155_BY_ID[type].availableExports.includes(view));
export const V155_ACTIVE_HORDE = Object.freeze(V155_IDS.filter(v155ArtReady));

// Reuse the two existing archive draws. This interval follows the V142 band
// ending at .36, and precedes V148 at .46; no historical interval is resized.
export function v155ArchiveType(missionId, roll, band, seconds) {
  if (missionId !== V155_ARCHIVE.mission || !(seconds >= V155_ARCHIVE.from) ||
      !(band >= V155_ARCHIVE.bandFrom && band < V155_ARCHIVE.bandTo) || !V155_ACTIVE_HORDE.length) return null;
  return V155_ACTIVE_HORDE[Math.min(V155_ACTIVE_HORDE.length-1, Math.max(0, Math.floor(roll*V155_ACTIVE_HORDE.length)))];
}
export function v155CanSpawn(s, type) {
  return !isV155Enemy(type) || (s.missionId === V155_ARCHIVE.mission && v155ArtReady(type));
}
// Called only after the save decoder has validated enemies and statistics.
export function v155StateValid(s) {
  // A film elite can carry a roster identity in skin while its combat type
  // stays "elite". Validate that visual identity as well as ordinary enemies.
  const named = [...s.enemies.flatMap(e => [e.type,e.skin].filter(isV155Enemy)),
    ...(s.stats?.kinds.filter(isV155Enemy) ?? [])];
  return !named.length || (s.missionId === V155_ARCHIVE.mission && named.every(v155ArtReady));
}
export function v155Registry() {
  return {
    version: "1.55", scope: "One NECA Kenner Tribute collector identity, Archives simulation only",
    gameplayStatus: "ADAPTED_GAMEPLAY", productionReady: false, cameraAffectsSpawns: false,
    minimumExportMeaning: "Two static poses are available; no animation, metric scale or certified 1:1 fidelity is implied",
    presence: {mission: V155_ARCHIVE.mission, filmSurvivals: [], hadley: false,
      horde: {...V155_ARCHIVE, configured: V155_IDS, active: V155_ACTIVE_HORDE,
        selection: "Existing two archive draws; local interval, no additional RNG"}},
    entries: V155_ENEMIES
  };
}
