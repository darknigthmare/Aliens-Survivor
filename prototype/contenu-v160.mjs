// Licensed collector editions, kept separate from film/game biological castes.
// Manufacturer photographs identify the sculpt, not official size or combat values.
export const V160_RHINO="fr_rhino_neca_2020";
export const V160_REQUIRED_EXPORTS=Object.freeze(["topdown","three-quarter"]);
export const V160_BANDS=Object.freeze([
  Object.freeze({id:V160_RHINO,bandFrom:.40,bandTo:.42})
]);
export const V160_ARCHIVE=Object.freeze({mission:"mission_salvage",from:300,bands:V160_BANDS});
const common=Object.freeze({
  family:"xeno",source:"EXT",canon:"licensed_collectible",identityKind:"licensed_collectible_design",
  sourceStatus:"manufacturer_photographs_inspected",centralReference:null,centralMatchStatus:"not_matched",
  biologicalCasteClaim:false,filmAppearanceClaim:false,metricScaleCertified:false,officialCombatClaim:false,
  gameplayStatus:"ADAPTED_GAMEPLAY",balanceStatus:"not_measured_with_players",visualStatus:"GENERATED_REVIEW_PENDING",productionReady:false,
  requiredExports:V160_REQUIRED_EXPORTS
});
export const V160_ENEMIES=Object.freeze([
  Object.freeze({
    ...common,id:V160_RHINO,name:"Rhino Alien (NECA Kenner Tribute 2020)",work:"NECA Kenner Tribute Rhino Alien, original amber release (2020)",
    manufacturerItem:"51692",manufacturerRelease:"2020-04",
    sourceUrl:"https://necaonline.com/2019/10/aliens-7-scale-action-figure-rhino-alien-kenner-tribute/",
    sourceIdentity:"Voûte crânienne arquée très haute, grosse corne nasale sombre, trois paires de tubes dorsaux, longs bras, cuisses massives et queue courte à crochet sombre ; matière ambre-orange translucide à reliefs brun-noir.",
    identityBoundary:"Édition NECA originale ambre-orange de 2020, distincte de la variante grise et du jouet Kenner. Aucune apparition de ce design dans un film, aucune nouvelle caste biologique certifiée, aucune taille diégétique déduite du jouet.",
    art_ready:true,availableExports:V160_REQUIRED_EXPORTS,exportProvenance:Object.freeze({topdown:"generated_v160",threeQuarter:"generated_v160"}),
    exportSha256:Object.freeze({
      topdown:"39a07cfc05ec54945b9dc5a1ee5d0029fca1b2596beccb424a0d8e6b3e277dc5",
      threeQuarter:"fa9e12ca885c0ac6999e00b6212b83e0d76a3c63d4a3df28144daca3bd586698"
    }),
    // Reuse the existing local heavy contact profile; a horn does not establish a canonical charge attack.
    archetype:"brute",hp:160,r:15,speed:50,damage:16,xp:12,
    look:Object.freeze({shape:"quadruped",body:"#a05a23",accent:"#c29b61",plate:true,blockout:true}),
    balanceReference:"Existing local brute profile (same hp/radius/speed/contact/xp numbers as fr_newborn); no canonical equivalence implied.",
    behaviorNote:"Poursuite lourde et recul du Marine au contact de l'archétype brute existant ; vitesse inférieure et rayon supérieur aux chasseurs ordinaires. Sang acide générique de la famille xeno. Archives seulement ; aucune charge spécifique, cuirasse invulnérable ou attaque officielle de jouet inventée."
  })
]);
export const V160_IDS=Object.freeze(V160_ENEMIES.map(entry=>entry.id));
export const V160_BY_ID=Object.freeze(Object.fromEntries(V160_ENEMIES.map(entry=>[entry.id,entry])));
export const isV160Enemy=type=>Object.hasOwn(V160_BY_ID,type);
export const v160ArtReady=type=>V160_BY_ID[type]?.art_ready===true&&
  V160_BY_ID[type].requiredExports.every(view=>V160_BY_ID[type].availableExports.includes(view));
export const V160_ACTIVE_HORDE=Object.freeze(V160_IDS.filter(v160ArtReady));

// The same two existing archive draws reach this additional band. No old band
// is resized, and no new RNG call or projection-dependent choice is introduced.
export function v160ArchiveType(missionId,roll,band,seconds){
  if(missionId!==V160_ARCHIVE.mission||!(seconds>=V160_ARCHIVE.from)||!Number.isFinite(roll))return null;
  const selected=V160_BANDS.find(row=>band>=row.bandFrom&&band<row.bandTo);
  return selected&&v160ArtReady(selected.id)?selected.id:null;
}
export function v160CanSpawn(state,type){
  return !isV160Enemy(type)||(state.missionId===V160_ARCHIVE.mission&&v160ArtReady(type));
}
// Called only after the save decoder has validated enemies and statistics.
export function v160StateValid(state){
  const named=[...state.enemies.flatMap(enemy=>[enemy.type,enemy.skin].filter(isV160Enemy)),...(state.stats?.kinds.filter(isV160Enemy)??[])];
  return !named.length||(state.missionId===V160_ARCHIVE.mission&&named.every(v160ArtReady));
}
export function v160Registry(){
  return {version:"1.60",scope:"One NECA Kenner Tribute Rhino edition, Archives simulation only; Panther remains outside the combat roster",
    gameplayStatus:"ADAPTED_GAMEPLAY",productionReady:false,cameraAffectsSpawns:false,
    minimumExportMeaning:"Both static projections must be delivered before activation; no complete animation, measured camera, canonical scale or certified1:1 fidelity is implied",
    presence:{mission:V160_ARCHIVE.mission,filmSurvivals:[],hadley:false,horde:{...V160_ARCHIVE,configured:V160_IDS,active:V160_ACTIVE_HORDE,selection:"Existing two archive draws, one disjoint local band, no extra RNG"}},
    entries:V160_ENEMIES};
}
