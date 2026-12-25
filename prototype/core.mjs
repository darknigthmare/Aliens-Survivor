import {selectTacticalTarget,rememberTacticalTarget,threatTier,smartgunTargetCount} from "./tactical-targeting.mjs";
import {SAMPLE,collectSamples} from "./survival-samples.mjs";
import {contactKind} from "./survival-report.mjs";
import {CHEST_REWARDS,newChestRewards,completeBuildRewards,chestChoicePage} from "./chest-choice.mjs";
import {newAlertState,recordNoisyObjective,supportsDynamicAlert,enemyBirthAlert,enemyBirthHpFactor} from "./dynamic-alert.mjs";
import {DEPLOYMENTS,sentryCapacity,circuitLifetime,circuitInterval,freeSentryChannel,sentryNetwork,canSeedMine,barrageLine,corrodeSentries} from "./deployment-evolutions.mjs";
import {HUNT,HUNT_MISSION,isHunt} from "./hunt.mjs";
import {isIncendiarySource,newSasDefense,stepSasDefense,resetSasDefense,SAS_DEFENSE} from "./success-stats.mjs";
import {HUGGER_GRAB,attachedHugger,attachHugger,releaseHugger} from "./hugger-grab.mjs";
import {queueCounterfire,pruneCounterfire,counterfireTarget,consumeCounterfire} from "./counterfire.mjs";
import {EVOLUTION_LIMITS,nextSmartgunTarget,layFireWall,launchFlareOrbit,syncFlareOrbits,releaseFragments,ballisticSlots} from "./weapon-evolutions.mjs";
import {ENDLESS_MISSION,ENDLESS,isEndless,endlessDue,advanceEndlessCycle,boundEndlessLoot} from "./endless.mjs";
import {usesExtractionHold,stepExtractionHold,insideExtractionPad} from "./extraction-hold.mjs";
import {usesDoorPressure,newDoorPressure,pressingDoor,stepDoorPressure,doorApproachField} from "./door-pressure.mjs";
import {BETTY_MISSION,BETTY,bettyGrid,bettyState,bettyPack,bettyInterval,bettyReady} from "./betty.mjs";
import {CLOSED_MISSION_DEFS,isClosedMap,closedMap,closedDef,closedGrid,closedState,closedCanExtract,closedHoldPoint,stepClosedMap} from "./cartes-fermees-v142.mjs";
import {generateChamber,chamberGrid,chamberMouths} from "./queen-chamber.mjs";
import {QUEEN_MISSION,QUEEN_OPERATION,isQueenSite,OPERATION,queenDefenseTicks,operationPack,operationInterval,NEST,queenEscapeTicks,broodGrid,broodState,queenBody} from "./queen-site.mjs";
import {SEEGSON_MISSION, BATON, SEEGSON_UPGRADES, STATION, stationGrid, stationInitial,
  stationStep, stationDeploy, joeBlocksMovement} from "./seegson-contract.mjs";
import {crewAllowed,defaultCrew} from "./smartgun-crew.mjs";
import {carriesFieldCase,newFieldCase,useFieldCase,treatAtCase,fieldCaseOffer,replenishFieldCase} from "./field-case.mjs";
import {carriesNoisemaker,noisemakerKit,lureFlight,lureDuration,reinforcedDuration,lurePulse,lureCapacity,investigatesLure} from "./noisemaker.mjs";
import {signalField,rememberPrimaryMeleeEffect} from "./field-cues.mjs";
import {UTILITY_EVOLUTIONS,isEmpTarget,isAcidShot,acidShieldActive,expireUtilityState,empChain,addUtilityEffect} from "./utility-evolutions.mjs";
import {GENERAL_PASSIVES,GENERAL_PASSIVE_IDS,generalRank,generalDamageFactor,mentorshipFactor,pickupFactor,awarenessTicks,composureFactor,mobilityFactor,generalIntervalFactor,healingAmount,tacticalCharges,logisticsReloadFactor,logisticsCrateFactor,ricochetChance,initialPassiveState,recoveryPerTick,defensiveTerrainFactor,precisionRangeFactor,precisionPierce,stabilizerSpreadFactor} from "./passives.mjs";
import {SENSING,sensorDetects,sensingRange,beginSensorTick,finishSensorTick} from "./sensing.mjs";
import {META_MISSIONS,emptyMeta,validRunMeta,REVIVE_RATIO} from "./meta.mjs";
import {ACCESS_VERSION} from "./progression.mjs";
import {DEFAULT_DIFFICULTY,difficultyDefinition,difficultyOf,difficultySupported,difficultyRoll,difficultyEliteTimes,permanentBonus,permanentCount} from "./difficulty.mjs";
import {isOperation,newOperationStats} from "./operation-stats.mjs";
import {emptyRules,validRules,rulesAllowKit,has as hasDirective,initialXpFactor,newDropXpFactor,spawnFactor,damageFactor,reloadFactor,eggCapFactor,INCENDIARY,TRACKERS} from "./rules.mjs";
import {heroState,heroDefinition,triggerHero,heroDamageFactor,heroIntervalFactor,heroSpeedFactor,heroEnemySpeedFactor,heroRadar,heroDamageTakenFactor,heroAcidImmune,heroBlastFactor,heroRangeFactor,heroReloadFactor,heroXpFactor,heroRegen,heroActive} from "./heroes.mjs";
import {SURVIVAL_APC_MISSION,isSurvival,survivalTimeline,survivalEliteTimes} from "./survival.mjs";
import {v143Creer,v143Step} from "./survie-evenements-v143.mjs";import {ordreEnAttente,ordreFacteur} from "./survie-ordres-v143.mjs"; // v1.43 : événements annoncés, ordres de la Compagnie
import {survivalOffers} from "./survival-offers.mjs";
import {SURVIVAL_MISSION,SURVIVAL,SURVIVAL_ELITE_TIMES,RUN_MISSIONS,singleContinuity,survivalNeeded,survivalSpawnInterval,survivalDropXp,f86Type,survivalPackSize,survivalEliteCount,AMBUSH,NEST_FROM,ENRAGE,CRATE,SURVIVAL_ENEMY_CAP,eggCap} from "./survival.mjs";
import {generateSector,buildSector,moduleSpawnPoints,moduleVents,nestRooms} from "./survival-sector.mjs";
import {sectorPlanFor,planOfSector} from "./film-sectors.mjs";
import {filmLayoutFor,filmLayoutGrid} from "./film-layouts.mjs";
import {ROSTER_STATS,isRoster,rosterRuntime,rosterConcealed,rosterHurtFactor,stepRoster,FILM_SURVIVALS,isFilmSurvival,filmType,filmBase,archiveRosterType,ROSTER_PREFIX} from "./franchise-roster.mjs";
import {NEW_WEAPON_DEFS} from "./franchise-arsenal.mjs";
import {ARMES_V142_DEFS} from "./armes-v142.mjs";
import {LOT2_ARMES_DEFS,lot2ArchiveType} from "./contenu-lot2-v142.mjs";
import {montageTient,montagesTenus,appliquerMontage} from "./montages-v143.mjs"; // montages de terrain v1.43
import {LOT3_ARMES_DEFS,lot3ArchiveType,lot3PnjCreate,lot3PnjStep,lot3PnjExtract,lot3PnjLure} from "./contenu-lot3-v142.mjs";
import {LOT4_ARMES_DEFS,lot4ArchiveType,lot4PosteCreate,lot4PosteStep} from "./contenu-lot4-v143.mjs";
import {isV148Titan,v148ArchiveType,v148BossType,v148CanSpawn} from "./contenu-v148.mjs";
import {v155ArchiveType,v155CanSpawn} from "./contenu-v155.mjs";
import {v156ArchiveType,v156CanSpawn} from "./contenu-v156.mjs";
import {v160ArchiveType,v160CanSpawn} from "./contenu-v160.mjs";
import {survieV143Creer,butinImpact,survieV143Step} from "./survie-butin-v143.mjs"; // v1.43 : casiers à butin, purge létale, mitraillage
import {genre2Creer,genre2Step,genre2Choix} from "./survie-genre2-v143.mjs";import {courteHorloge,courteTick,courteHeure} from "./survie-courte-v143.mjs"; import {retourneeCreer} from "./carte-retournee-v144.mjs"; // v1.43, second lot : Survie de 15 minutes, lieux nommés, largage payant ; v1.44 : carte retournée
import {terrainCreer,terrainMurs,terrainApproche,terrainMort,terrainImpact,terrainStep,boucheSoudee} from "./terrain-v144.mjs"; // v1.44 : terrain utilisable (bible 181 §5)
import {factionSquadFor,spawnFactionSquad} from "./archetypes-v142.mjs";
import {crewAllowedIn,weaponAllowedIn,starterWeapon} from "./survival.mjs";
import {colonnesDe} from "./grille-v144.mjs";import {quartiersCreer,quartiersGrille,quartiersScene,quartiersApparitions,quartiersInstaller,quartiersStep,quartiersTerrain} from "./quartiers-v144.mjs";import "./quartiers-cartes-v144.mjs";import "./quartiers-survies-v144.mjs";import "./quartiers-derelict-v144.mjs"; // v1.44 : plan de Hadley en quartiers (bible 181) ; grille de 128 × 88 cases
export const EGG_HATCH_TICKS = 75;
export const HUGGER_MOTION = Object.freeze({
  coil: 30, leap: 14, recover: 30, attached:HUGGER_GRAB.ticks, leapStep: 6, readyDistance: 82, strideTicks: 16
});

export const WARRIOR = Object.freeze({
  strideLength: 28, triggerDistance: 52, reach: 62, halfAngle: Math.PI / 4,
  windupTicks: 30, impactTicks: 6, recoverTicks: 36
});

export const WARRIOR_DIRECTIONS = Object.freeze([
  "east","southeast","south","southwest","west","northwest","north","northeast"
]);

export function warriorDirection(heading) {
  const octant = Math.round(heading / (Math.PI / 4));
  return WARRIOR_DIRECTIONS[(octant + 8) % 8];
}

export function initialWarriorMotion(enemy, marine) {
  const heading = Math.atan2(marine.y-enemy.y,marine.x-enemy.x);
  return {facing:warriorDirection(heading), stride:0, phase:"prowl", remaining:0, heading};
}

export function initialHuggerMotion(tick) {
  return {phase:"alert", remaining:0, heading:-Math.PI/2, stride:0, readyAt:tick+18};
}

// Technical spike only. Original debug primitives, no film assets. Values are unbalanced test hypotheses.
export const TICK = 60, TILE = 32, COLS = 64, ROWS = 44, DURATION = 360;
export const IDS = Object.freeze({hero:"colonial_marine_original",weapon:"weapon_m41a",stage:"original_outpost",warrior:"xeno_warrior_1986",hugger:"xeno_facehugger",egg:"xeno_ovomorph",chestburster:"xeno_chestburster",passive:"passive_cadence"});
// Weapon profiles are fictional balancing values, not real firearm specifications.
export const WEAPON_DEFS=Object.freeze({
  weapon_m41a:{label:"M41A",mag:99,interval:14,reload:150,range:380,damage:8,bonus:3,passive:"passive_cadence",passiveLabel:"Cadence",evolution:"Salve de suppression"},
  weapon_m56:{label:"M56",mag:60,interval:10,reload:135,range:410,damage:6,bonus:2,passive:"passive_stabilizer",passiveLabel:"Stabilisateur",evolution:"Tissage balistique"},
  weapon_m240:{label:"M240",mag:24,interval:18,reload:120,range:150,damage:10,bonus:3,passive:"passive_fuel",passiveLabel:"Réservoir",evolution:"Rideau incendiaire"},
  weapon_pistol:{label:"Pistolet de service",mag:12,interval:24,reload:60,range:310,damage:14,bonus:4,passive:"passive_precision",passiveLabel:"Précision",evolution:"Tir de couverture"},
  weapon_grenades:{label:"Grenades",mag:3,interval:105,reload:150,range:270,damage:22,bonus:5,passive:"passive_magazine",passiveLabel:"Chargeur tactique",evolution:"Salve de fragmentation"},
  weapon_flare:{label:"Fusée éclairante",mag:4,interval:150,reload:120,range:240,damage:5,bonus:2,passive:"passive_phosphor",passiveLabel:"Phosphore",evolution:"Halo défensif"},
  weapon_sentry:{label:"Sentinelle automatique",mag:1,interval:600,reload:900,range:300,damage:7,bonus:2,passive:"passive_circuits",passiveLabel:"Circuits",evolution:"Réseau de sentinelles"},
  weapon_motion_tracker:{label:"Motion Tracker",mag:1,interval:300,reload:180,range:500,damage:0,bonus:0,passive:"passive_processor",passiveLabel:"Analyseur",evolution:"Cartographie active"},
  weapon_mines:{label:"Mines",mag:2,interval:180,reload:240,range:200,damage:26,bonus:4,passive:"passive_magazine",passiveLabel:"Chargeur tactique",evolution:"Maillage de mines"},
  weapon_apc_support:{label:"Soutien APC (simulé)",mag:1,interval:420,reload:480,range:340,damage:35,bonus:6,passive:"passive_logistics",passiveLabel:"Logistique",evolution:"Tir de barrage"},
  weapon_em_pulse:{label:"Impulsion EMP",mag:2,interval:180,reload:240,range:250,damage:0,bonus:0,passive:"passive_processor",passiveLabel:"Analyseur",evolution:"Réseau perturbateur"},
  weapon_acid_neutralizer:{label:"Neutralisant acide",mag:2,interval:180,reload:240,range:100,damage:0,bonus:0,passive:"passive_filter",passiveLabel:"Filtre anticorrosion",evolution:"Voile anti-corrosion"},
  weapon_f44aa:{label:"F44AA",mag:40,interval:12,reload:105,range:360,damage:7,bonus:3,passive:"passive_acquisition",passiveLabel:"Optique de poursuite",evolution:"Poursuite continue"},
  // v1.25 : armes manquantes des films et des jeux licenciés (franchise-arsenal.mjs).
  ...NEW_WEAPON_DEFS,
  // v1.42 : lot « Armes » (BL-LORE-22, armes-v142.mjs). Visuel BLOCKOUT.
  ...ARMES_V142_DEFS,
  ...LOT2_ARMES_DEFS, // second lot (contenu-lot2-v142.mjs). Visuel BLOCKOUT.
  ...LOT3_ARMES_DEFS, // troisième lot (contenu-lot3-v142.mjs). Visuel BLOCKOUT.
  ...LOT4_ARMES_DEFS // quatrième lot (contenu-lot4-v143.mjs). Visuel BLOCKOUT.
});
const batonDefinition=Object.freeze({label:"Matraque électrique",mag:0});
export const weaponDefinition=id=>id===BATON ? batonDefinition : WEAPON_DEFS[id];
export const ENEMY_CAP=180, SLOT_CAP=6;
// Survie raises the cap after the v1.22 render benchmark (bible 155 §5); other contracts keep 180.
export const enemyCap=missionId=>isHunt(missionId)?HUNT.enemyCap:isSurvival(missionId)?SURVIVAL_ENEMY_CAP:missionId===QUEEN_OPERATION?OPERATION.enemyCap:missionId===BETTY_MISSION?BETTY.enemyCap:ENEMY_CAP;
export const ELITE_TIMES=Object.freeze([75,120,165,210,255]);
export const MISSION_DEFS=Object.freeze({
  [SEEGSON_MISSION]:{label:"Transit de maintenance",requiredCaches:0,starter:BATON},
  [QUEEN_MISSION]:{label:"Chambre de la Reine",requiredCaches:0,starter:"weapon_m41a"},
  [QUEEN_OPERATION]:{label:"Opération : Chambre de la Reine",requiredCaches:0,starter:"weapon_m41a"},
  [HUNT_MISSION]:{label:"Chasse : Reine de LV-426",requiredCaches:0,starter:"weapon_m41a"},
  [BETTY_MISSION]:{label:"Opération : Route de la Betty",requiredCaches:0,starter:"weapon_m41a"},
  [SURVIVAL_MISSION]:{label:"Survie (30 min)",requiredCaches:0},
  mission_survival_derelict:{label:"Survie du Derelict (30 min)",requiredCaches:0}, // v1.44, décision 65 : Survie de LV-426 sur le plan du Derelict
  [SURVIVAL_APC_MISSION]:{label:"Survie : convoi APC (40 min)",requiredCaches:0},
  [ENDLESS_MISSION]:{label:"Infini : Hadley’s Hope",requiredCaches:0},
  ...Object.fromEntries(Object.entries(FILM_SURVIVALS).map(([id,f])=>[id,{label:f.label,requiredCaches:0}])),
  mission_extract:{label:"Extraction",requiredCaches:0},
  mission_salvage:{label:"Récupération des archives",requiredCaches:2},
  mission_hangar_patrol:{label:"Patrouille du hangar",requiredCaches:0,starter:"weapon_m41a"},
  mission_egg_drill:{label:"Exercice d’éclosion",requiredCaches:0,starter:"weapon_motion_tracker"},
  mission_sentry_drill:{label:"Défense du hangar",requiredCaches:0,starter:"weapon_motion_tracker"},
  mission_warrior_drill:{label:"Esquive du Guerrier",requiredCaches:0,starter:"weapon_motion_tracker"},
  mission_containment:{label:"Confinement du Chestburster",requiredCaches:0,starter:"weapon_motion_tracker"},
  ...CLOSED_MISSION_DEFS // v1.42 (BL-LORE-23) : cartes fermées, cartes-fermees-v142.mjs.
});
export const PASSIVE_IDS=Object.freeze([...new Set([...Object.values(WEAPON_DEFS).map(w=>w.passive),"passive_armor",...GENERAL_PASSIVE_IDS])]);
export const PASSIVE_LABELS=Object.freeze({...Object.fromEntries(Object.values(WEAPON_DEFS).map(w=>[w.passive,w.passiveLabel])),passive_armor:"Blindage",...Object.fromEntries(GENERAL_PASSIVES.map(d=>[d.id,d.label]))});
export const ROOMS = [[2,13,18,17],[24,5,16,12],[24,23,11,10],[40,22,10,9],[53,11,8,18],[24,36,17,5]];
// Static industrial ecology; game-original layout metadata, not imported film set geometry.
export const FLOODED_ZONES = Object.freeze([
  Object.freeze({id:"runoff_hangar",x:9,y:23,w:9,h:4}),
  Object.freeze({id:"pump_gallery",x:25,y:26,w:9,h:5})
]);
export const COOLANT_BANKS = Object.freeze([
  Object.freeze({id:"compressor_hangar",x:13,y:18,w:6,h:6}),
  Object.freeze({id:"coolant_operations",x:30,y:7,w:7,h:6})
]);
export const HEAT_ZONES = Object.freeze([
  Object.freeze({id:"workshop_foundry",x:42,y:24,w:6,h:4}),
  Object.freeze({id:"technical_heatline",x:26,y:37,w:12,h:3})
]);
// Physical static crates; their tiles are blocked in layout, never a cosmetic-only obstacle.
export const FREIGHT_STACKS = Object.freeze([
  Object.freeze({id:"dock_west",x:4,y:15,w:3,h:3}),
  Object.freeze({id:"dock_east",x:12,y:14,w:3,h:3})
]);
const insideArea=(a,x,y)=>x>=a.x*TILE&&y>=a.y*TILE&&x<(a.x+a.w)*TILE&&y<(a.y+a.h)*TILE;
export const inFloodZone=(x,y,s)=>sceneOf(s).flood.some(z=>insideArea(z,x,y));
export const inCoolantBank=(x,y,s)=>sceneOf(s).coolant.some(z=>insideArea(z,x,y));
export const inHeatZone=(x,y,s)=>sceneOf(s).heat.some(z=>insideArea(z,x,y));
export const nearFreight=(x,y,limit=115,s)=>sceneOf(s).freight.some(z=>{
  const nearestX=Math.max(z.x*TILE,Math.min(x,(z.x+z.w)*TILE));
  const nearestY=Math.max(z.y*TILE,Math.min(y,(z.y+z.h)*TILE));
  return Math.hypot(x-nearestX,y-nearestY)<limit;
});
const freightApproach=z=>({x:(z.x+z.w+.5)*TILE,y:(z.y+z.h/2)*TILE});
const centerArea=a=>({x:(a.x+a.w/2)*TILE,y:(a.y+a.h/2)*TILE});
export function isEnemyConcealed(s,e,observer=s.p){
  if(isRoster(e.type))return rosterConcealed(s,e,observer,(a,b)=>clearLine(s.grid,a,b));
  return e.type==="ori_coolant_stalker"&&inCoolantBank(e.x,e.y,s)&&
    dist(e,observer)>sensingRange(s,90,e,(a,b)=>clearLine(s.grid,a,b)) && !sensorDetects(s,e,(a,b)=>clearLine(s.grid,a,b));
}
export function layout(){
  const grid = new Uint8Array(COLS*ROWS);
  const carve = (x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j*COLS+i]=1;};
  ROOMS.forEach(r=>carve(...r));
  [[18,19,37,4],[29,16,4,21],[38,10,17,4],[35,25,6,4]].forEach(r=>carve(...r));
  for(const z of FREIGHT_STACKS)for(let y=z.y;y<z.y+z.h;y++)
    for(let x=z.x;x<z.x+z.w;x++)grid[y*COLS+x]=0;
  return grid;
}
export const center=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
// Physical, traversable anchor sites in the ORIGINAL debug outpost, not cinematic assets.
export const VENT_NODES=Object.freeze([
  Object.freeze({id:"vent_hangar",...center(17,18)}),
  Object.freeze({id:"vent_operations",...center(30,10)}),
  Object.freeze({id:"vent_workshop",...center(45,28)})
]);
export const CONTAINMENT = Object.freeze({
  tray: Object.freeze(center(11,21)),
  corner: Object.freeze(center(19,21)),
  vent: VENT_NODES[0],
  interactionRadius: 42,
  strideLength: 22
});
export const TUNNEL_NODES=Object.freeze([
  Object.freeze({id:"tunnel_cargo",...center(11,28)}),
  Object.freeze({id:"tunnel_infirmary",...center(28,30)}),
  Object.freeze({id:"tunnel_workshop",...center(47,29)})
]);
export const SCAFFOLD_POSTS=Object.freeze([
  Object.freeze({id:"scaffold_hangar",...center(6,27)}),
  Object.freeze({id:"scaffold_operations",...center(35,12)}),
  Object.freeze({id:"scaffold_workshop",...center(45,25)})
]);
export const RAIL_TRACKS=Object.freeze([
  Object.freeze({id:"rail_hangar",from:center(4,20),to:center(18,20)}),
  Object.freeze({id:"rail_operations",from:center(26,7),to:center(37,7)})
]);
export const HULL_HATCH=Object.freeze({id:"hull_service_hatch",...center(56,16)});
const nearAnchors=(e,anchors,radius)=>anchors.some(a=>dist(e,a)<=radius);
const nearestOpenAnchor=(s,e,anchors)=>anchors
  .filter(a=>pathClear(s.grid,e,a,e.r))
  .sort((a,b)=>dist(e,a)-dist(e,b))[0]??null;
const distanceToRail=(p,t)=>{
  const dx=t.to.x-t.from.x,dy=t.to.y-t.from.y,len2=dx*dx+dy*dy;
  const u=Math.max(0,Math.min(1,((p.x-t.from.x)*dx+(p.y-t.from.y)*dy)/len2));
  return Math.hypot(p.x-(t.from.x+u*dx),p.y-(t.from.y+u*dy));
};
export const CACHE_DEFS=Object.freeze([
  Object.freeze({id:"cache_infirmary",...center(28,28)}),
  Object.freeze({id:"cache_workshop",...center(45,26)}),
  Object.freeze({id:"cache_technical",...center(30,38)})
]);
export const DOOR_DEFS=Object.freeze([
  {id:"hangar_bulkhead",x:22,y:19,w:1,h:4},
  {id:"operations_bulkhead",x:29,y:17,w:4,h:1}
]);
const OUTPOST_SCENE=Object.freeze({rooms:ROOMS,doors:DOOR_DEFS,vents:VENT_NODES,tunnels:TUNNEL_NODES,
  scaffolds:SCAFFOLD_POSTS,rails:RAIL_TRACKS,hatch:HULL_HATCH,caches:CACHE_DEFS,
  flood:FLOODED_ZONES,coolant:COOLANT_BANKS,heat:HEAT_ZONES,freight:FREIGHT_STACKS});
// Derived from the saved sector revision; no duplicated mutable geometry is stored in a run.
export const sceneOf=s=>quartiersScene(s)??filmLayoutFor(s?.missionId,s?.sector)??OUTPOST_SCENE;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// v1.44 : la largeur vient de la grille (64 colonnes, ou 128 pour le plan en quartiers).
const cell=(x,y,grid)=>Math.floor(y/TILE)*(grid?colonnesDe(grid):COLS)+Math.floor(x/TILE);
export function floor(grid,x,y){
  const cols=colonnesDe(grid);
  return x>=0&&y>=0&&x<cols*TILE&&y<grid.length/cols*TILE&&grid[Math.floor(y/TILE)*cols+Math.floor(x/TILE)]===1;
}
export function fits(grid,x,y,r=9){
  if(!floor(grid,x,y))return false;
  const left=x-r,right=x+r,top=y-r,bottom=y+r;
  const cols=colonnesDe(grid),width=cols*TILE,height=grid.length/cols*TILE;
  if(!(left>=0&&right>=0&&top>=0&&bottom>=0&&left<width&&right<width&&top<height&&bottom<height))return false;
  // Four corners share two columns and two rows. Preserve the same cell tests while
  // avoiding duplicate floor/index calculations in pathClear's hottest inner loop.
  const a=Math.floor(left/TILE),b=Math.floor(right/TILE),c=Math.floor(top/TILE)*cols,d=Math.floor(bottom/TILE)*cols;
  return grid[c+a]===1&&grid[c+b]===1&&grid[d+a]===1&&grid[d+b]===1;
}
export function move(grid,e,dx,dy){
  if(fits(grid,e.x+dx,e.y,e.r))e.x+=dx;
  if(fits(grid,e.x,e.y+dy,e.r))e.y+=dy;
}
export function clearLine(grid,a,b){
  const n=Math.max(1,Math.ceil(dist(a,b)/8));
  for(let i=0;i<=n;i++)if(!floor(grid,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
  return true;
}
const adjacent=(i,cols=COLS,size=COLS*ROWS)=>[i%cols>0?i-1:-1,i%cols<cols-1?i+1:-1,i>=cols?i-cols:-1,i<size-cols?i+cols:-1];
export function field(grid,origin,radius=0){
  const d=new Int16Array(grid.length).fill(-1),q=[origin],cols=colonnesDe(grid);
  const pass=i=>{if(!grid[i])return false;if(!radius)return true;const c=center(i%cols,Math.floor(i/cols));return fits(grid,c.x,c.y,radius);};
  if(!pass(origin))return d;
  d[origin]=0;
  for(let head=0;head<q.length;head++)for(const n of adjacent(q[head],cols,grid.length))if(n>=0&&d[n]<0&&pass(n)){d[n]=d[q[head]]+1;q.push(n);}
  return d;
}
export function pathClear(grid,a,b,radius){
  const steps=Math.max(1,Math.ceil(dist(a,b)/8));
  for(let i=0;i<=steps;i++){const t=i/steps;if(!fits(grid,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,radius))return false;}
  return true;
}
function doorTiles(def){const cells=[];for(let y=def.y;y<def.y+def.h;y++)for(let x=def.x;x<def.x+def.w;x++)cells.push(y*COLS+x);return cells;}
export function doorCenter(def){return {x:(def.x+def.w/2)*TILE,y:(def.y+def.h/2)*TILE};}
export function restoreGrid(s){
  if (s.missionId===SEEGSON_MISSION) {
    s.grid=stationGrid(COLS,ROWS,s.terminal.activated);
    rebuildNav(s);
    return;
  }
  if (s.missionId===BETTY_MISSION) {
    s.grid=bettyGrid(s.betty.step);
    rebuildNav(s);
    return;
  }
  if (isClosedMap(s.missionId)) {
    s.grid=closedGrid(s.missionId,s.closed.step,s);
    rebuildNav(s);
    return;
  }
  if (isQueenSite(s.missionId)) {
    s.grid=s.chamber ? chamberGrid(s.chamber,s.queen.phase==="escape") : broodGrid(COLS,ROWS,s.queen.phase==="escape");
    rebuildNav(s);
    return;
  }
  s.grid=s.quartiers ? quartiersGrille(s) : s.sector ? buildSector(layout(),s.sector.modules,s.sector.barricades,planOfSector(s.missionId,s.sector)) : layout();
  for(const def of sceneOf(s).doors)if(!s.doors[def.id])for(const i of doorTiles(def))s.grid[i]=0;
  rebuildNav(s);
}
export function rebuildNav(s){
  if(s.terrain)terrainMurs(s); // v1.44 : une porte scellée est un mur
  const origin=cell(s.p.x,s.p.y,s.grid),COLS=colonnesDe(s.grid);
  s.nav=field(s.grid,origin);
  // The elite is wider than a tile. Find its nearest traversable goal in the player's connected component.
  const largeRadius = isQueenSite(s.missionId) ? NEST.queenRadius : 17;
  let goal=-1,best=Infinity;
  for(let i=0;i<s.grid.length;i++){if(s.nav[i]<0)continue;const c=center(i%COLS,Math.floor(i/COLS));if(!fits(s.grid,c.x,c.y,largeRadius))continue;const score=dist(c,center(origin%COLS,Math.floor(origin/COLS)));if(score<best){best=score;goal=i;}}
  s.navLarge=field(s.grid,goal,largeRadius);
  s.navOrigin=origin;
}
function overlapsDoor(e,def){
  const r=e.r??12;return e.x+r>def.x*TILE&&e.x-r<(def.x+def.w)*TILE&&e.y+r>def.y*TILE&&e.y-r<(def.y+def.h)*TILE;
}
export function toggleDoor(s,id){
  if (isQueenSite(s.missionId) || s.missionId===SEEGSON_MISSION || s.missionId===BETTY_MISSION || isClosedMap(s.missionId)) return false;
  const def=sceneOf(s).doors.find(d=>d.id===id);
  if(!def||s.state!=="run"||s.paused||dist(s.p,doorCenter(def))>88)return false;
  // A closed bulkhead always remains locally reopenable from either side.
  if(s.doors[id]&&[s.p,...s.enemies,...s.sentries,...(s.fieldCase?.site?[s.fieldCase.site]:[]),...(s.noisemaker?.device?[s.noisemaker.device]:[])].some(e=>!e.dead&&overlapsDoor(e,def)))return false;
  s.doors[id]=!s.doors[id];
  if(s.doorPressure)s.doorPressure[id]=0;
  restoreGrid(s);
  const socket=doorCenter(def);
  signalField(s,"door",socket.x,socket.y);
  event(s,s.doors[id]?"Sas ouvert.":"Sas fermé.");
  return true;
}
export function interactDoor(s){
  const nearby=sceneOf(s).doors.map(d=>({id:d.id,d:dist(s.p,doorCenter(d))})).filter(v=>v.d<=88).sort((a,b)=>a.d-b.d);
  return nearby.length>0&&toggleDoor(s,nearby[0].id);
}
export const cacheCount=s=>s.cacheTerminals.filter(c=>c.claimed).length;
export function canExtract(s){
  if (s.missionId===SEEGSON_MISSION) return s.terminal.activated;
  if (s.missionId===BETTY_MISSION) return bettyReady(s);
  if (isClosedMap(s.missionId)) return closedCanExtract(s);
  if (isQueenSite(s.missionId)) return s.queen.phase==="escape" && s.queen.freed && s.tick<s.queen.deadline && (!isHunt(s.missionId)||s.bossDefeated);
  if (s.missionId === "mission_hangar_patrol") return s.terminal.activated && s.enemies.length === 0;
  if (s.missionId === "mission_warrior_drill") return s.warriorDrill !== "engaged";
  if (s.missionId === "mission_containment") return s.containment.phase === "secured";
  if (s.missionId === "mission_sentry_drill") return s.drillWave === 2 && s.enemies.length === 0;
  if (s.missionId === "mission_egg_drill") return !s.enemies.some(enemy => enemy.type === "egg");
  if (isSurvival(s.missionId)) return s.tick>=courteTick(s,survivalTimeline(s.missionId).extractAt)&&s.bossDefeated&&s.terminal.activated;
  return s.tick>=DURATION*TICK&&s.bossDefeated&&s.terminal.activated&&
    cacheCount(s)>=MISSION_DEFS[s.missionId].requiredCaches;
}
export function interactCache(s){
  if(s.missionId===SEEGSON_MISSION || s.state!=="run"||s.paused)return false;
  const c=s.cacheTerminals.find(c=>!c.claimed&&dist(s.p,c)<48&&clearLine(s.grid,s.p,c));
  if(!c)return false;
  c.claimed=true;s.p.xp+=6;
  recordNoisyObjective(s,'cache:'+c.id);
  // The optional salvage contract calls the horde, not a new canonical creature.
  signalField(s,"alarm",c.x,c.y);
  s.alarmUntil=Math.max(s.alarmUntil,s.tick+600);
  s.nextSpawn=Math.min(s.nextSpawn,s.tick+10);
  event(s,"Archive sécurisée. Activité hostile en hausse.");
  return true;
}
function random(s){let x=s.rng>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
export function create(seed=12345,weaponId="weapon_m41a",missionId="mission_extract",crewId,options={}){
  if(!Object.hasOwn(WEAPON_DEFS,weaponId) && !(missionId===SEEGSON_MISSION && weaponId===BATON))throw new Error("Unknown prototype weapon");
  if(!Object.hasOwn(MISSION_DEFS,missionId))throw new Error("Unknown prototype mission");
  weaponId = MISSION_DEFS[missionId].starter ?? weaponId;
  crewId ??= defaultCrew(weaponId);
  if (!crewAllowed(crewId,weaponId)) throw new Error("Opérateur incompatible avec cette arme");
  if (!crewAllowedIn(missionId,crewId) || !weaponAllowedIn(missionId,weaponId)) throw new Error("Héros ou arme hors de la continuité du contrat");
  const selectedDifficulty=options.difficulty??DEFAULT_DIFFICULTY;
  if(!difficultyDefinition(selectedDifficulty))throw new Error("Difficulté invalide");
  const difficulty=difficultySupported(missionId)&&!options.rules?.daily?selectedDifficulty:DEFAULT_DIFFICULTY;
  const w=weaponDefinition(weaponId),plan=isSurvival(missionId)?sectorPlanFor(missionId,options.sectorRevision):null;
  const qz=quartiersCreer(seed,missionId,options),site=qz?.site??plan?.site; // v1.44 : null sans l'option `quartiers`
  const grid=qz?qz.grille:site?filmLayoutGrid(site):layout(),p={...(site?.start??center(7,21)),r:10,hp:100,maxHp:100,ammo:w.mag,mag:w.mag,reload:0,cooldown:0,invuln:0,rank:1,cadence:0,armor:0,level:1,xp:0,angle:0,slow:0,marineHeading:0,marineTravelHeading:0,marineStride:0,marineLastStep:-1,marineLastShot:-1};
  const s={grid,p,crewId,seed:seed>>>0,rng:(seed>>>0)||1,tick:0,nextId:1,enemies:[],bullets:[],drops:[],acid:[],state:"run",paused:false,offers:[],kills:0,bossSpawned:false,bossDefeated:false,exit:center(57,20),nextSpawn:60,events:[],shot:0,sentries:[],deployReady:0,chests:[],evolved:false,terminal:{...center(31,10),activated:false},doors:Object.fromEntries(DOOR_DEFS.map(d=>[d.id,true])),weaponId,specialization:0,enemyShots:[],effects:[],supportWeapons:[],extraPassives:{},zones:[],mines:[],strikes:[],radarUntil:0,radarRange:0,eliteMilestones:[],missionId,difficulty,cacheTerminals:CACHE_DEFS.map(c=>({...c,claimed:false})),alarmUntil:0};
  s.accessVersion=ACCESS_VERSION;s.quartiers=qz?.etat??null;
  s.chestRewards=newChestRewards();s.pendingChest=null;
  s.acidShieldUntil=0;
  if(site){s.exit={...site.exit};s.terminal={...site.terminal,activated:false};s.doors=Object.fromEntries(site.doors.map(d=>[d.id,true]));s.cacheTerminals=site.caches.map(c=>({...c,claimed:false}));}
  if(usesExtractionHold(missionId))s.extractionHold=-1;
  if(usesDoorPressure(missionId)){s.doorPressure=newDoorPressure(site?.doors??DOOR_DEFS);s.sasDefense=newSasDefense();}
  if (isOperation(missionId)) s.operationStats=newOperationStats();
  if (carriesFieldCase(missionId)) {
    s.fieldCase=newFieldCase();
    s.requisitionRefresh=true;
    // v1.23: permanent requisitions (bible 22 §3) apply to Survie and Extraction only; zero elsewhere.
    // v1.24 (BL-COH-30): directives, alert level and daily challenge (bible 22 §5–6).
    const rules=options.rules ? {directives:[...options.rules.directives],alert:options.rules.alert,daily:options.rules.daily} : emptyRules();
    if (!validRules(rules,missionId) || !rulesAllowKit(rules,weaponId,crewId)) throw new Error("Règles de partie invalides");
    s.rules=rules;
    const meta=META_MISSIONS.has(missionId) && options.meta && !rules.daily ? {...options.meta} : emptyMeta();
    if (!validRunMeta(meta)) throw new Error("Réquisitions permanentes invalides");
    s.meta=meta;
    p.maxHp+=permanentBonus(s,"hp");
    if (rules.directives.includes("escouade")) p.maxHp=Math.round(p.maxHp*.8);
    p.hp=p.maxHp;
    // v1.23 (BL-COH-25): « Écarter » removes a card for the rest of the run; extra refreshes come from meta.
    s.levelTools=levelTools(meta,difficulty);
    // v1.26 (BL-COH-41) : compteurs des conditions de déblocage de 22 §4.
    s.stats={tier:0,elites:0,eggs:0,burnedEggs:0,kinds:[],explosive:0,healed:0,crates:0,acid:0};
  }
  s.alertState=newAlertState(s);
  if (weaponId==="weapon_f44aa") p.lockId=0;
  if (missionId==="mission_salvage") s.archiveRemains=[];
  s.warriorRemains=[];
  s.passiveState=initialPassiveState();
  if (carriesNoisemaker(missionId)) s.noisemaker=noisemakerKit();
  if (missionId===SEEGSON_MISSION) {
    s.station=stationInitial();
    s.grid=stationGrid(COLS,ROWS,false);
    s.exit={...STATION.exit};
    Object.assign(s.terminal,STATION.terminal);
    Object.assign(p,STATION.start);
    s.cacheTerminals=[];
    for (const post of STATION.sentries) addEnemy(s,"working_joe",post.x,post.y);
  }
  if (isQueenSite(missionId)) {
    s.queen=broodState();
    s.grid=broodGrid(COLS,ROWS,false);
    s.exit={...NEST.lift};
    Object.assign(s.terminal,NEST.call);
    Object.assign(p,NEST.start);
    for (const egg of NEST.eggs) addEnemy(s,"egg",egg.x,egg.y);
  }
  if (missionId===BETTY_MISSION) {
    s.betty=bettyState();
    s.grid=bettyGrid(0);
    s.exit={...BETTY.exit};
    Object.assign(s.terminal,BETTY.objectives[0].point);
    Object.assign(p,BETTY.start);
    s.cacheTerminals=[];
  }
  if (isClosedMap(missionId)) {
    // v1.42 (BL-LORE-23) : carte fermée ; l'état propre n'existe que sur ces contrats.
    const card=closedDef(s); // v1.44 : la carte du plan en quartiers si la partie le porte
    s.closed=closedState();
    if(!qz)s.grid=closedGrid(missionId,0);
    s.exit={...card.exit};
    Object.assign(s.terminal,card.objectives[0].point);
    Object.assign(p,card.start);
    s.cacheTerminals=[];
  }
  if (missionId === "mission_hangar_patrol") {
    Object.assign(s.terminal, center(15,21));
    s.exit = center(5,21);
  }
  if (missionId === "mission_egg_drill") {
    s.exit = center(5,21);
    const egg = center(12,21);
    addEnemy(s, "egg", egg.x, egg.y);
    event(s, "Approchez de l’œuf à l’est. Après l’éclosion ou la neutralisation, évacuez par le cercle à l’ouest.");
  }
  if (missionId === "mission_warrior_drill") {
    Object.assign(p, center(10,22));
    s.exit = center(5,21);
    s.warriorDrill = "engaged";
    const entry = center(15,22);
    addEnemy(s,"warrior",entry.x,entry.y);
  }
  if (missionId === "mission_containment") {
    Object.assign(p, center(10,21));
    s.exit = center(5,21);
    s.containment = {phase:"ready", shutterClosed:false};
    addEnemy(s, "chestburster", CONTAINMENT.tray.x, CONTAINMENT.tray.y);
  }
  if (missionId === "mission_sentry_drill") {
    Object.assign(p, center(10,21));
    s.exit = center(5,21);
    s.drillWave = 0;
    s.nextSpawn = 0;
    event(s, "Déployez la sentinelle dans le hangar pour lancer l’exercice.");
  }
  s.hero=heroState();
  // v1.22: Survie draws a seeded sector around the fixed outpost (bible 18, HYBRID).
  s.sector=null;s.ventAlerts=[];s.crates=[];s.magnetUntil=0;
  if (isSurvival(missionId)) {
    s.fatalHit=null;
    // v1.26 (BL-COH-35) : une Survie de film tire ses modules dans le catalogue de son film.
    const {version,modules,barricades}=qz?{version:2,modules:[],barricades:[]}:generateSector(s.grid,s.seed,plan); // quartiers : ni module ni barricade
    s.sector={revision:version,modules,barricades};
    if(!qz)s.grid=buildSector(s.grid,modules,barricades,plan);
  }
  // v1.24: the APC convoy starts with the APC support already on the field (rank 1).
  if (missionId===SURVIVAL_APC_MISSION) equipWeapon(s,"weapon_apc_support");
  // v1.24 (BL-COH-28): the Operation draws seeded chamber galleries and resin columns; the short
  // Queen scenario keeps its fixed chamber.
  s.chamber=null;
  s.betty??=null;
  if (missionId===QUEEN_OPERATION) {
    const {modules,columns}=generateChamber(s.seed);
    s.chamber={modules,columns};
    s.grid=chamberGrid(s.chamber,false);
  }
  // A starting kit that cannot kill gets a backup rifle in build-loop missions (bible 07 §1).
  // Hudson always carries it; in Survie every non-lethal kit does. The menu hides the others.
  if (RUN_MISSIONS.has(missionId) && WEAPON_DEFS[weaponId]?.damage===0 &&
    (crewId==="william_hudson" || crewId==="bishop" || isSurvival(missionId))) {
    // v1.24 (BL-COH-29): the backup starts at rank 3. At rank 1 Hudson took 5–10× the damage of the other heroes.
    // v1.26 : dans une Survie de film, l'arme de secours est l'arme de départ du film (continuité, AGENTS.md).
    // BL-LORE-17 (bible 175, LORE-10) : le film ne montre jamais Bishop armé ; son soutien de départ est la
    // sentinelle automatique. Hudson garde le M41A. Une partie sauvegardée avant ce changement garde son équipement.
    const wanted=crewId==="bishop"?BISHOP_BACKUP:"weapon_m41a";
    const backup=weaponAllowedIn(missionId,wanted)?wanted:starterWeapon(missionId);
    if(backup!==weaponId && equipWeapon(s,backup)) s.supportWeapons.find(w=>w.weaponId===backup).rank=BACKUP_RANK;
  }
  if (s.rules?.directives.includes("escouade")) placeSentry(s,0);
  s.v143=v143Creer(s,options); // v1.43 : null sans l'option evenementsV143
  rebuildNav(s);lot3PnjCreate(s,fits);lot4PosteCreate(s,fits);survieV143Creer(s,fits);s.genre2=genre2Creer(s,options,fits);s.retournee=retourneeCreer(s,options);quartiersInstaller(s);
  // v1.44 : null sans l'option terrain. Sur le plan en quartiers, le descripteur est celui du plan ; ailleurs, il est dérivé de la carte.
  s.terrain=terrainCreer(s,options,()=>({bouches:[...sceneOf(s).vents,...(s.sector?moduleVents(s.sector.modules,planOfSector(s.missionId,s.sector)):[])],sas:sceneOf(s).doors}),s.quartiers?quartiersTerrain:null);
  return s; // troisième lot : PNJ à secourir, placé sans tirage aléatoire
}
export const BACKUP_RANK=3;
export const BISHOP_BACKUP="weapon_sentry";
// v1.26 : bornes des projectiles en cloche (grenades, roquettes de la franchise), partagées avec la sauvegarde.
// SADAR : portée 420 px à 260 px/s = 97 ticks ; souffle 78 + 8×3 + 24 = 126.
export const ARC_FLIGHT_MAX=120, ARC_BLAST_MAX=130;
export const ARCHIVE_REMAINS = Object.freeze({collapse:24,lifetime:360,cap:24});
export const WARRIOR_REMAINS = Object.freeze({fall:12,collapse:26,lifetime:420,cap:24});
const adultClawStats={hp:34,r:10,speed:70,damage:8,xp:3};
const stats={drone:adultClawStats,working_joe:{hp:60,r:11,speed:57,damage:22,xp:0},queen:{hp:NEST.queenHp,r:NEST.queenRadius,speed:84,damage:19,xp:8},chestburster:{hp:10,r:6,speed:102,damage:0,xp:0},warrior:adultClawStats,hugger:{hp:10,r:6,speed:118,damage:4,xp:2},egg:{hp:18,r:12,speed:0,damage:0,xp:2},spitter:{hp:28,r:10,speed:55,damage:5,xp:4},security_synth:{hp:50,r:11,speed:45,damage:7,xp:5},ori_hatchling_cluster:{hp:9,r:5,speed:105,damage:3,xp:1},ori_pressure_hunter:{hp:45,r:11,speed:65,damage:12,xp:5},ori_hive_sentinel:{hp:80,r:14,speed:42,damage:10,xp:8},ori_resin_worker:{hp:38,r:10,speed:46,damage:5,xp:4},ori_acid_ambusher:{hp:32,r:10,speed:48,damage:6,xp:4},ori_brine_runner:{hp:29,r:9,speed:55,damage:7,xp:4},ori_slag_bulwark:{hp:105,r:16,speed:32,damage:14,xp:10},ori_coolant_stalker:{hp:32,r:10,speed:62,damage:8,xp:5},ori_chamber_guardian:{hp:83,r:15,speed:42,damage:11,xp:9},ori_ash_guard:{hp:64,r:12,speed:43,damage:10,xp:6},ori_flood_warrior:{hp:72,r:15,speed:47,damage:11,xp:7},ori_drain_skimmer:{hp:27,r:9,speed:72,damage:7,xp:4},ori_thermal_scout:{hp:26,r:9,speed:68,damage:5,xp:4},ori_freight_runner:{hp:35,r:10,speed:91,damage:9,xp:5},ori_duct_stalker:{hp:34,r:9,speed:65,damage:7,xp:5},ori_conduit_lurker:{hp:31,r:9,speed:48,damage:8,xp:5},ori_tunnel_burster:{hp:17,r:7,speed:75,damage:5,xp:3},ori_scaffold_crawler:{hp:37,r:10,speed:62,damage:9,xp:5},ori_rail_climber:{hp:37,r:10,speed:61,damage:9,xp:5},ori_vacuum_stowaway:{hp:44,r:10,speed:52,damage:10,xp:6},elite:{hp:220,r:17,speed:55,damage:16,xp:15},...ROSTER_STATS};
// Four drawn footfalls make up a 32-unit pursuit cycle.
export const SPITTER_STRIDE = 32;
export const RANGED_SHOT_COOLDOWN = 150;
export function initialSpitterMotion(enemy,player) {
  return {heading:Math.atan2(player.y-enemy.y,player.x-enemy.x),stride:0,lastStep:-1};
}
export function addEnemy(s,type,x,y){
  if (!v148CanSpawn(s,type)) return null;
  if (!v155CanSpawn(s,type)) return null;
  if (!v156CanSpawn(s,type)) return null;
  if (!v160CanSpawn(s,type)) return null;
  if (type==="drone" && s.missionId!=="mission_salvage") return null;
  if ((type==="working_joe") !== (s.missionId===SEEGSON_MISSION)) return null;
  if (type==="queen" && (!isQueenSite(s.missionId) || s.bossSpawned)) return null;
  if (type === "chestburster" && (s.missionId !== "mission_containment" || s.enemies.some(e => e.type === type))) return null;
  if(!Object.hasOwn(stats,type)||!fits(s.grid,x,y,stats[type].r)||s.enemies.length>=enemyCap(s.missionId))return null;
  const e={...stats[type],id:s.nextId++,type,x,y,nextHit:0,hatch:0,...(isRoster(type)?rosterRuntime():{}),...(["spitter","security_synth","ori_acid_ambusher"].includes(type)?{windup:0,spitReady:0,aimAngle:0}:{}),
    ...(type==="ori_pressure_hunter"?{chargeWindup:0,chargeTicks:0,chargeAngle:0,chargeReady:0,staggerUntil:0}:{}),
    ...(type==="ori_hatchling_cluster"?{groupId:0}:{}),
    ...(type==="ori_resin_worker"?{resinWindup:0,resinReady:0}:{}),
    ...(type==="ori_slag_bulwark"?{facingAngle:Math.atan2(s.p.y-y,s.p.x-x),guardBrokenUntil:0,debrisWindup:0,debrisReady:0,debrisAngle:0}:{}),
    ...(type==="ori_coolant_stalker"?{ambushWindup:0,ambushTicks:0,ambushAngle:0,ambushReady:0}:{}),
    ...(type==="ori_chamber_guardian"?{tailWindup:0,tailReady:0,tailAngle:0}:{}),
    ...(type==="ori_ash_guard"?{ashWindup:0,ashReady:0,ashAngle:0}:{}),
    ...(type==="ori_flood_warrior"?{floodWindup:0,floodReady:0,floodAngle:0}:{}),
    ...(type==="ori_drain_skimmer"?{shoreWindup:0,shoreTicks:0,shoreAngle:0,shoreReady:0}:{}),
    ...(type==="ori_thermal_scout"?{thermalMarkUntil:0,thermalAlertReady:0}:{}),
    ...(type==="ori_freight_runner"?{freightWindup:0,freightTicks:0,freightAngle:0,freightReady:0}:{}),
    ...(type==="ori_duct_stalker"?{ventWindup:0,ventTicks:0,ventAngle:0,ventReady:0}:{}),
    ...(type==="ori_conduit_lurker"?{foldWindup:0,foldTicks:0,foldAngle:0,foldReady:0}:{}),
    ...(type==="ori_tunnel_burster"?{tremorWindup:0,tremorTicks:0,tremorAngle:0,tremorReady:0}:{}),
    ...(type==="ori_scaffold_crawler"?{scaffoldWindup:0,scaffoldTicks:0,scaffoldAngle:0,scaffoldReady:0}:{}),
    ...(type==="ori_rail_climber"?{railIndex:0,railTarget:0,railWindup:0,railTicks:0,railAngle:0,railReady:0}:{}),
    ...(type==="ori_vacuum_stowaway"?{hatchWindup:0,hatchTicks:0,hatchAngle:0,hatchReady:0}:{})};
  if (type==="working_joe") e.motion={phase:"idle",awake:false,until:0,heading:Math.atan2(s.p.y-y,s.p.x-x),stride:0};
  if (type==="spitter" || type==="security_synth") e.motion = initialSpitterMotion(e,s.p);
  if (type==="warrior" || type==="drone") e.motion = initialWarriorMotion(e,s.p);
  if (type === "chestburster") Object.assign(e, {leg:0, stride:0});
  if(type==="hugger") e.motion = initialHuggerMotion(s.tick);
  if(type==="ori_hatchling_cluster")e.groupId=e.id;
  if(type==="ori_rail_climber"){
    const RAIL_TRACKS=sceneOf(s).rails;
    const proximity=RAIL_TRACKS.map((t,i)=>({i,d:distanceToRail(e,t)})).sort((a,b)=>a.d-b.d);
    e.railIndex=proximity[0].i;
    e.railTarget=dist(e,RAIL_TRACKS[e.railIndex].from)<dist(e,RAIL_TRACKS[e.railIndex].to)?0:1;
  }
  if (type==="queen" || isV148Titan(type)) s.bossSpawned=true;
  if (isV148Titan(type)) e.finalElite=true;
  if(supportsDynamicAlert(s))e.alertAtBirth=enemyBirthAlert(s);
  s.enemies.push(e);return e;
}
// A cluster is a group of individually collidable juveniles, NOT a single new caste.
export function addHatchlingCluster(s,x,y){
  const offsets=[[-17,0],[17,0],[0,17]];
  if(s.enemies.length+offsets.length>enemyCap(s.missionId)||
     !offsets.every(([dx,dy])=>fits(s.grid,x+dx,y+dy,stats.ori_hatchling_cluster.r)))return [];
  const members=offsets.map(([dx,dy])=>addEnemy(s,"ori_hatchling_cluster",x+dx,y+dy));
  if(members.some(e=>!e))throw new Error("Cluster transaction broken");
  for(const member of members)member.groupId=members[0].id;
  return members;
}
function event(s,text){s.events.push({tick:s.tick,text});if(s.events.length>8)s.events.shift();}
function spawnCandidates(s){
  if(s.quartiers)return quartiersApparitions(s); // v1.44 : points des quartiers ouverts
  const rooms=sceneOf(s).rooms.flatMap(([x,y,w,h])=>[center(x+2,y+2),center(x+w-3,y+h-3),center(x+w-3,y+2)]);
  return s.sector ? [...rooms,...moduleSpawnPoints(s.sector.modules,planOfSector(s.missionId,s.sector))] : rooms;
}
// Places up to `count` contacts around one socket, so a pack arrives together (bible 09).
function spawnPack(s,type,count,origin=null,extra={}){
  let v=origin;
  if(!v){
    const safe=spawnCandidates(s).filter(c=>dist(c,s.p)>330&&fits(s.grid,c.x,c.y,stats[type].r)&&s.nav[cell(c.x,c.y,s.grid)]>=0);
    if(!safe.length)return 0;
    v=safe[Math.floor(random(s)*safe.length)];
  }
  let placed=0;
  for(let k=0;k<count*3&&placed<count&&s.enemies.length<enemyCap(s.missionId)-1;k++){
    const a=k*2.399,r=k?14+7*Math.sqrt(k):0,x=v.x+Math.cos(a)*r,y=v.y+Math.sin(a)*r;
    if(!fits(s.grid,x,y,stats[type].r)||s.nav[cell(x,y,s.grid)]<0)continue;
    const e=addEnemy(s,type,x,y);if(!e)continue;Object.assign(e,extra);placed++;
  }
  return placed;
}
function freeSlotForBoss(s){
  let far=-1,best=-1;
  for(let i=0;i<s.enemies.length;i++){const e=s.enemies[i];if(e.type==="elite"||e.type==="egg"||e.type==="queen"||isV148Titan(e.type))continue;const d=dist(e,s.p);if(d>best){best=d;far=i;}}
  if(far>=0)s.enemies.splice(far,1);
}
function spawn(s,type,extra={}){
  const candidates=spawnCandidates(s);
  let safe=candidates.filter(v=>dist(v,s.p)>330&&fits(s.grid,v.x,v.y,stats[type].r)&&(type==="elite"||stats[type].r>16?s.navLarge:s.nav)[cell(v.x,v.y,s.grid)]>=0);
  // v1.26 : Marine dans une poche que les grands contacts ne peuvent pas rejoindre (passage de 2 cases) :
  // l'élite apparaît quand même à son heure, sur un point valide hors de vue, et attend à l'entrée de la poche.
  if(!safe.length&&(type==="elite"||isV148Titan(type)))safe=candidates.filter(v=>dist(v,s.p)>330&&fits(s.grid,v.x,v.y,stats[type].r));
  if(!safe.length)return false;
  const v=safe[Math.floor(random(s)*safe.length)];
  if(type==="ori_hatchling_cluster")return addHatchlingCluster(s,v.x,v.y).length===3;
  const e=addEnemy(s,type,v.x,v.y);if(!e)return false;Object.assign(e,extra);return true;
}
// BL-LORE-22 : le chef naît sur un point de horde, ses équipiers à 30 px de lui, en vue directe.
function spawnSquad(s,squadId){
  return spawnFactionSquad(squadId,
    type=>spawn(s,type)&&s.enemies.at(-1)?.type===type?s.enemies.at(-1):null,
    (type,leader,k)=>{
      for(let j=0;j<8;j++){
        const q=(k*3+j)*Math.PI/4,x=leader.x+Math.cos(q)*30,y=leader.y+Math.sin(q)*30;
        if(s.enemies.length<enemyCap(s.missionId)-1&&fits(s.grid,x,y,stats[type].r)&&clearLine(s.grid,leader,{x,y}))return !!addEnemy(s,type,x,y);
      }
      return false;
    });
}
export const needed=p=>8+6*(p.level-1)+Math.max(0,p.level-3)*4;
export const longCurve=missionId=>isHunt(missionId)||isSurvival(missionId)||missionId===QUEEN_OPERATION||missionId===BETTY_MISSION;
export const xpNeeded=s=>Math.ceil((longCurve(s.missionId)?survivalNeeded(s.p.level):needed(s.p))/(1+permanentBonus(s,"xp"))/initialXpFactor(s)/heroXpFactor(s)/mentorshipFactor(s));
export function passiveRank(s,id){
  if(id==="passive_armor")return s.p.armor;
  if(id===weaponDefinition(s.weaponId).passive)return s.weaponId==="weapon_m41a"?s.p.cadence:s.specialization;
  return s.extraPassives[id]??0;
}
export function passiveSlots(s){return PASSIVE_IDS.filter(id=>passiveRank(s,id)>0).length;}
export const weaponMagazine=(s,id)=>{
  const base=weaponDefinition(id)?.mag??0;
  return base>0?base+tacticalCharges(passiveRank(s,"passive_magazine")):base;
};
export function syncWeaponMagazines(s){
  s.p.mag=weaponMagazine(s,s.weaponId);s.p.ammo=Math.min(s.p.ammo,s.p.mag);
  for(const item of [...s.supportWeapons,...montagesTenus(s)]){item.mag=weaponMagazine(s,item.weaponId);item.ammo=Math.min(item.ammo,item.mag);}
}
export function healPlayer(s,amount,record=false){
  if(s.p.hp<=0||!Number.isFinite(amount)||amount<=0)return 0;
  const before=s.p.hp;
  s.p.hp=Math.min(s.p.maxHp,s.p.hp+healingAmount(s,amount)*ordreFacteur(s,"soins"));
  const received=s.p.hp-before;
  if(record&&s.stats)s.stats.healed+=received;
  return received;
}
export function slowFor(s,ticks){
  s.p.slow=Math.max(s.p.slow,Math.max(0,Math.round(ticks*composureFactor(s))));
  return s.p.slow;
}
function moveEnemy(s,e,dx,dy){
  const factor=defensiveTerrainFactor(s,e);
  move(s.grid,e,dx*factor,dy*factor);
}
// Balancing interpretation: a ballistic round can rebound off one wall. Fragmentation
// children and explosive arcs are excluded, so the perk never creates recursive projectiles.
export function tryRicochet(s,b,previousX,previousY){
  const chance=ricochetChance(s);
  if(!chance||b.ricocheted||b.kind==="grenade"||b.kind==="fragment"||b.life<=0||!floor(s.grid,previousX,previousY))return false;
  if(random(s)>=chance)return false;
  const hitX=!floor(s.grid,b.x,previousY),hitY=!floor(s.grid,previousX,b.y);
  if(hitX||!hitY)b.vx=-b.vx;
  if(hitY||!hitX)b.vy=-b.vy;
  b.x=previousX;b.y=previousY;b.ricocheted=true;
  return true;
}
export function equipWeapon(s,id){
  if (s.missionId===SEEGSON_MISSION) return false;
  if(s.state!=="run"&&s.state!=="upgrade")return false;
  if(!Object.hasOwn(WEAPON_DEFS,id)||id===s.weaponId||s.supportWeapons.some(w=>w.weaponId===id)||montageTient(s,id)||1+s.supportWeapons.length>=SLOT_CAP)return false;
  const mag=weaponMagazine(s,id);s.supportWeapons.push({weaponId:id,rank:1,mag,ammo:mag,reload:0,cooldown:0,angle:0,evolved:false,...(id==="weapon_f44aa" ? {lockId:0} : {})});return true;
}
export function raisePassive(s,id){
  if (s.missionId===SEEGSON_MISSION) return false;
  if(!PASSIVE_IDS.includes(id))return false;
  const old=passiveRank(s,id);if(old>=5||(old===0&&passiveSlots(s)>=SLOT_CAP))return false;
  if(id==="passive_armor")s.p.armor++;
  else if(id===WEAPON_DEFS[s.weaponId].passive){if(s.weaponId==="weapon_m41a")s.p.cadence++;else s.specialization++;}
  else s.extraPassives[id]=old+1;
  if(id==="passive_endurance"){s.p.maxHp+=10;s.p.hp=Math.min(s.p.maxHp,s.p.hp+10);}
  if(id==="passive_magazine")syncWeaponMagazines(s);
  return true;
}
export const SKIP_XP_RATIO=.1;
export const levelTools=(meta={},difficulty=DEFAULT_DIFFICULTY)=>({banish:1+permanentCount(meta,"banish",difficulty),banished:[],refresh:permanentCount(meta,"refresh",difficulty)});
export const banishable=id=>["cadence","specialization","armor"].includes(id)||["equip:","rank:","passive:"].some(prefix=>id.startsWith(prefix));
const banishKey=id=>id.startsWith("rank:")?"equip:"+id.slice(5):id;
export function upgradeOffers(s,previous=[]){
  if (s.missionId===SEEGSON_MISSION) return Object.keys(SEEGSON_UPGRADES);
  if(buildAtMaximum(s))return chestRewardOptions(s);
  const primary=WEAPON_DEFS[s.weaponId].passive,others=[];
  for(const id of Object.keys(WEAPON_DEFS))if(id!==s.weaponId&&!montageTient(s,id)&&weaponAllowedIn(s.missionId,id)){
    const item=s.supportWeapons.find(w=>w.weaponId===id);
    if(item){if(item.rank<8)others.push("rank:"+id);}
    else if(s.supportWeapons.length+1<SLOT_CAP)others.push("equip:"+id);
  }
  for(const id of PASSIVE_IDS)if(id!==primary&&id!=="passive_armor"&&passiveRank(s,id)<5&&(passiveRank(s,id)>0||passiveSlots(s)<SLOT_CAP))others.push("passive:"+id);
  if(passiveRank(s,primary)<5&&(passiveRank(s,primary)>0||passiveSlots(s)<SLOT_CAP))others.push(s.weaponId==="weapon_m41a"?"cadence":"specialization");
  if(s.p.armor<5&&(s.p.armor>0||passiveSlots(s)<SLOT_CAP))others.push("armor");
  others.push("heal");
  const first=s.p.rank<8?["damage"]:[];
  // Directives (22 §5): « Lance-flammes seul » keeps only incendiary weapons; « Silence radio » drops the tracker.
  if (s.rules) for (const list of [first,others]) for (let i=list.length-1;i>=0;i--) {
    const [kind,key]=list[i].split(":");
    if ((kind==="equip"||kind==="rank") && ((hasDirective(s,"flamme")&&!INCENDIARY.has(key)) || (hasDirective(s,"silence")&&TRACKERS.has(key)))) list.splice(i,1);
  }
  const banished=s.levelTools?.banished??[];
  if (banished.length) {
    for (const list of [first,others]) for (let i=list.length-1;i>=0;i--) if (banished.includes(banishKey(list[i]))) list.splice(i,1);
  }
  if (s.noisemaker?.charges===0) first.push("noise:reserve");
  const medical=fieldCaseOffer(s.fieldCase,s.p.level);
  if (medical) first.push(medical);
  if(isSurvival(s.missionId)) return survivalOffers(s,[...first,...others],previous,WEAPON_DEFS,passiveRank);
  const offset=(s.p.level-2+others.length)%others.length;
  const pool=[...first,...others.slice(offset),...others.slice(0,offset)];
  if (!previous.length) return pool.slice(0,3);
  return [...pool.filter(id=>!previous.includes(id)),...pool.filter(id=>previous.includes(id))].slice(0,3);
}

export const refreshesLeft=s=>s.pendingChest?0:(s.requisitionRefresh?1:0)+(s.levelTools?.refresh??0);
export function refreshedOffers(s) {
  if (!refreshesLeft(s) || s.paused || s.state!=="upgrade" || s.offers.some(id=>id.startsWith("evolve:"))) return [];
  const offers=upgradeOffers(s,s.offers);
  return offers.some(id=>!s.offers.includes(id)) ? offers : [];
}

export function refreshRequisitions(s) {
  const offers=refreshedOffers(s);
  if (!offers.length) return false;
  s.offers=offers;
  if (s.requisitionRefresh) s.requisitionRefresh=false;
  else s.levelTools.refresh--;
  return true;
}
// « Écarter » (bible 01 §Renouvellement, 22 §3): the card leaves the pool for the rest of the run.
export function canBanish(s,id){
  return !s.pendingChest && !!s.levelTools && s.levelTools.banish>0 && !s.paused && s.state==="upgrade" && s.offers.includes(id) && banishable(id);
}
export function banishOffer(s,id){
  if (!canBanish(s,id)) return false;
  s.levelTools.banished.push(banishKey(id));
  s.levelTools.banish--;
  s.offers=upgradeOffers(s);
  event(s,"Écarté : "+offerLabel(s,id)+".");
  return true;
}
// « Passer » : no card, 10 % of the current level requirement as samples. Never on a chest choice.
export function canSkip(s){
  return !s.pendingChest && !!s.levelTools && !s.paused && s.state==="upgrade" && !s.offers.some(id=>id.startsWith("evolve:"));
}
export function skipLevel(s){
  if (!canSkip(s)) return false;
  s.p.xp+=Math.max(1,Math.ceil(xpNeeded(s)*SKIP_XP_RATIO));
  s.state="run";s.offers=[];
  return true;
}
export function offerLabel(s,id){
  if(id.startsWith("reward:"))return {heal:"Soins de terrain",credits:"Crédits de réquisition",score:"Données de score",damage:"Surcroît de puissance",ammo:"Ravitaillement"}[id.slice(7)]??id;
  if (Object.hasOwn(SEEGSON_UPGRADES,id)) return SEEGSON_UPGRADES[id];
  if(id==="medical:capacity")return "Agrandir la mallette de soins";
  if(id==="medical:refill")return "Ravitailler la mallette de soins";
  if(id==="noise:reserve")return "Reconstituer les bruiteurs";
  if(id==="damage")return "Améliorer "+WEAPON_DEFS[s.weaponId].label;
  if(id==="cadence"||id==="specialization")return WEAPON_DEFS[s.weaponId].passiveLabel;
  if(id==="armor")return "Blindage";
  if(id==="heal")return "Soins de terrain";
  const [kind,key]=id.split(":");
  if(kind==="equip")return "Équiper "+WEAPON_DEFS[key].label;
  if(kind==="evolve")return "Évolution : "+WEAPON_DEFS[key].evolution;
  if(kind==="rank")return "Améliorer "+WEAPON_DEFS[key].label;
  return PASSIVE_LABELS[key]??id;
}
export function choose(s,id){
  if(s.state!=="upgrade"||!s.offers.includes(id))return false;
  let ok=true;
  if (s.missionId===SEEGSON_MISSION) {
    if (s.station.upgrade || !Object.hasOwn(SEEGSON_UPGRADES,id)) return false;
    s.station.upgrade=id;
  }
  else if(id==="medical:capacity" || id==="medical:refill") ok=replenishFieldCase(s.fieldCase,id);
  else if(id==="noise:reserve" && s.noisemaker?.charges===0) s.noisemaker.charges=lureCapacity;
  else if(id==="damage"){if(s.p.rank>=8)return false;s.p.rank++;}
  else if(id==="cadence"||id==="specialization")ok=raisePassive(s,WEAPON_DEFS[s.weaponId].passive);
  else if(id==="armor")ok=raisePassive(s,"passive_armor");
  else if(id==="heal")healPlayer(s,25);
  else if(id.startsWith("reward:")){
    if(!chestRewardOptions(s).includes(id)||(!s.pendingChest&&!buildAtMaximum(s)))return false;
    const kind=id.slice(7);
    if(kind==="heal")healPlayer(s,CHEST_REWARDS.heal);
    else if(kind==="credits")s.chestRewards.credits+=CHEST_REWARDS.credits;
    else if(kind==="score")s.chestRewards.score+=CHEST_REWARDS.score;
    else if(kind==="damage")s.chestRewards.damage++;
    else if(kind==="ammo")for(const slot of [s.p,...s.supportWeapons]){slot.ammo=slot.mag;slot.reload=0;}
  }
  else if(id.startsWith("equip:"))ok=equipWeapon(s,id.slice(6));
  else if(id.startsWith("passive:"))ok=raisePassive(s,id.slice(8));
  else if(id.startsWith("evolve:")){if(!eligibleEvolutions(s).includes(id.slice(7)))return false;ok=applyEvolution(s,id.slice(7));}
  else if(id.startsWith("rank:")){const w=s.supportWeapons.find(w=>w.weaponId===id.slice(5));if(!w||w.rank>=8)return false;w.rank++;}
  else return false;
  if(!ok)return false;
  if(s.pendingChest){finishChest(s,s.pendingChest);s.pendingChest=null;}
  signalField(s,"rankChoose",s.p.x,s.p.y);
  s.state="run";s.offers=[];return true;
}
function placeSentry(s, heading, details = {}) {
  const channel=freeSentryChannel(s.sentries);
  if(!channel||s.sentries.length>=sentryCapacity(passiveRank(s,"passive_circuits")))return false;
  const expires=s.tick+circuitLifetime((details.expires??s.tick+1800)-s.tick,passiveRank(s,"passive_circuits"));
  s.sentries.push({
    x:s.p.x, y:s.p.y, channel, heading:Math.atan2(Math.sin(heading),Math.cos(heading)),
    ammo:45, nextShot:s.tick, lastShot:-1, corrosionTicks:0, ...details, expires
  });
  return true;
}

export function deploy(s){
  if (s.missionId===SEEGSON_MISSION) return stationDeploy(s);
  if(s.state!=="run"||s.paused||s.tick<s.deployReady||s.sentries.length>=sentryCapacity(passiveRank(s,"passive_circuits"))||!fits(s.grid,s.p.x,s.p.y,12))return false;
  placeSentry(s,s.p.angle);
  s.deployReady=s.tick+2400;
  event(s,"Sentinelle déployée.");
  return true;
}
// This fixed target has its own navigation field. Recompute only when a bulkhead or device changes.
const acousticFields=new WeakMap();
function acousticNavigation(s,device) {
  const cached=acousticFields.get(s);
  if (cached?.grid===s.grid && cached.device===device) return cached.nav;
  const nav=field(s.grid,cell(device.x,device.y,s.grid));
  acousticFields.set(s,{grid:s.grid,device,nav});
  return nav;
}
export function throwNoisemaker(s) {
  const kit=s.noisemaker;
  if (s.state!=="run" || s.paused || !kit?.charges || kit.device) return false;
  const p=s.p, heading=p.marineTravelHeading;
  let x=p.x,y=p.y;
  for (let distance=6;distance<=144;distance+=6) {
    const tx=p.x+Math.cos(heading)*distance, ty=p.y+Math.sin(heading)*distance;
    if (!fits(s.grid,tx,ty,4)) break;
    x=tx;y=ty;
  }
  const duration=s.station?.upgrade==="seegson:capacitor"?reinforcedDuration:lureDuration;
  kit.device={x,y,fromX:p.x,fromY:p.y,at:s.tick,until:s.tick+lureFlight+duration};
  kit.charges--;
  return true;
}
function stepNoisemaker(s) {
  const device=s.noisemaker?.device;
  if (!device) return null;
  const age=s.tick-device.at-lureFlight;
  if (s.tick>=device.until) {s.noisemaker.device=null;return null;}
  if (age<0) return null;
  if (age%lurePulse===0) signalField(s,"noisemaker",device.x,device.y);
  return acousticNavigation(s,device);
}

export function evolve(s){
  if(s.missionId===SEEGSON_MISSION || s.state!=="run"||s.paused)return false;
  const i=s.chests.findIndex(c=>dist(s.p,c)<48&&clearLine(s.grid,s.p,c));
  return i>=0?openSurvivalChest(s,i):false;
}
// A cancelled choice belongs to that chest only. Re-arm it on leaving the
// contact radius, including forced movement, independently of doors opening.
export function automaticChestContact(s,c){
  return (isSurvival(s.missionId)||s.missionId===QUEEN_OPERATION||isHunt(s.missionId)||s.missionId===BETTY_MISSION)
    &&dist(c,s.p)<28+s.p.r;
}
export function deferredChest(s){
  if(s.state!=="run"||s.paused)return null;
  return s.chests.find(c=>c.deferred&&automaticChestContact(s,c)&&clearLine(s.grid,s.p,c))??null;
}
function rearmChests(s){
  for(const c of s.chests)if(c.deferred&&!automaticChestContact(s,c))delete c.deferred;
}
function openContactChest(s){
  const i=s.chests.findIndex(c=>!c.deferred&&automaticChestContact(s,c)&&clearLine(s.grid,s.p,c));
  if(i>=0)openSurvivalChest(s,i);
}
// Survie spawn: packs at a room or module socket, conduit ambushes, egg clusters in nests.
// Type des embuscades par conduit : Guerrier en Aliens (1986), base de la horde du film sinon.
export const ambushType=s=>isFilmSurvival(s.missionId)?filmBase(s.missionId):"warrior";
// Apparence de l'élite dans une Survie de film : le boss du film, ou la base de la horde pour les intermédiaires.
export const eliteSkin=(missionId,final)=>isFilmSurvival(missionId)?(final?ROSTER_PREFIX+FILM_SURVIVALS[missionId].boss.look:filmBase(missionId)):null;
function survivalSpawn(s,kind,seconds){
  if(kind==="egg"&&seconds>=NEST_FROM&&s.sector){
    const rooms=nestRooms(s.sector.modules,planOfSector(s.missionId,s.sector)).map(([x,y,w,h])=>center(x+(w>>1),y+(h>>1))).filter(c=>dist(c,s.p)>330);
    if(rooms.length){spawnPack(s,"egg",3,rooms[Math.floor(random(s)*rooms.length)]);return;}
  }
  const size=kind==="egg"?1:survivalPackSize(seconds,survivalTimeline(s.missionId));
  if(seconds>=AMBUSH.from&&kind===ambushType(s)&&s.ventAlerts.length<AMBUSH.pending&&random(s)<AMBUSH.chance*difficultyOf(s).ambush){
    const vents=[...sceneOf(s).vents,...(s.sector?moduleVents(s.sector.modules,planOfSector(s.missionId,s.sector)):[])].filter(v=>{
      const d=dist(v,s.p);return d>=AMBUSH.minDistance&&d<=AMBUSH.maxDistance&&s.nav[cell(v.x,v.y,s.grid)]>=0&&!s.ventAlerts.some(a=>a.x===v.x&&a.y===v.y)&&!(s.terrain&&boucheSoudee(s,v));});
    if(vents.length){
      const v=vents[Math.floor(random(s)*vents.length)];
      s.ventAlerts.push({x:v.x,y:v.y,at:s.tick+AMBUSH.warning+awarenessTicks(s),count:Math.max(2,size)});
      signalField(s,"vent",v.x,v.y);
      return;
    }
  }
  spawnPack(s,kind,size);
}
// Ambush drops, frenzied elites, common crates and elite chests (Survie only).
function stepSurvivalSector(s){
  const p=s.p;
  s.ventAlerts=s.ventAlerts.filter(a=>{
    if(s.tick<a.at)return true;
    if(s.terrain&&boucheSoudee(s,a)){event(s,"Conduit soudé : l’embuscade ne passe pas.");return false;} // v1.44
    if(spawnPack(s,ambushType(s),a.count,a))event(s,"Conduit : "+a.count+" contacts au plafond.");
    return false;
  });
  for(const e of s.enemies)if(e.type==="elite"&&e.enrageAt&&!e.enraged&&e.hp<=e.enrageAt&&!e.dead){
    e.enraged=true;e.speed=Math.round(e.speed*ENRAGE.speed);e.damage+=ENRAGE.damage;
    event(s,"L’élite entre en frénésie.");signalField(s,"elite",e.x,e.y);
  }
  s.crates=s.crates.filter(c=>{
    if(dist(c,p)>CRATE.reach+p.r||!clearLine(s.grid,p,c))return true;
    if(c.kind==="heal"?p.hp>=p.maxHp:s.tick<s.magnetUntil)return true;
    if(s.stats)s.stats.crates++;
    if(c.kind==="heal")healPlayer(s,CRATE.heal);else s.magnetUntil=s.tick+CRATE.magnetTicks;
    event(s,c.kind==="heal"?"Caisse : soins de terrain.":"Caisse : aimant d’échantillons.");
    return false;
  });
  if(s.state==="run")openContactChest(s);
}
const evolutionReady=(s,id,w)=>!w.evolved&&w.rank>=8&&passiveRank(s,WEAPON_DEFS[id].passive)>=3;
export function eligibleEvolutions(s){
  const ids=[];
  if(!s.evolved&&s.p.rank>=8&&passiveRank(s,WEAPON_DEFS[s.weaponId].passive)>=3)ids.push(s.weaponId);
  for(const w of s.supportWeapons)if(evolutionReady(s,w.weaponId,w))ids.push(w.weaponId);
  return ids;
}
function applyEvolution(s,id){
  if(id===s.weaponId){if(s.evolved)return false;s.evolved=true;}
  else{const w=s.supportWeapons.find(w=>w.weaponId===id);if(!w||w.evolved)return false;w.evolved=true;}
  event(s,"Évolution : "+WEAPON_DEFS[id].evolution);return true;
}
// Bible 11 §5: an elite chest grants an eligible evolution, a choice when several qualify
// (BL-COH-19), otherwise one to three weapon ranks.
export const canUseChestCredits=s=>!isEndless(s.missionId)&&!s.rules?.daily&&(META_MISSIONS.has(s.missionId)||isHunt(s.missionId));
export const chestRewardOptions=s=>completeBuildRewards(s.chestRewards,canUseChestCredits(s),isEndless(s.missionId));
export const buildAtMaximum=s=>s.p.rank===8&&s.supportWeapons.length===SLOT_CAP-1&&s.supportWeapons.every(w=>w.rank===8)&&
  passiveSlots(s)===SLOT_CAP&&PASSIVE_IDS.filter(id=>passiveRank(s,id)>0).every(id=>passiveRank(s,id)===5);
export function chestChoiceOptions(s){
  const pending=s.pendingChest;if(!pending)return [];
  return pending.type==="evolution"?chestChoicePage(eligibleEvolutions(s),pending.page):chestRewardOptions(s);
}
export function nextChestPage(s){
  if(s.state!=="upgrade"||s.paused||s.pendingChest?.type!=="evolution")return false;
  const pages=Math.ceil(eligibleEvolutions(s).length/3);if(pages<2)return false;
  s.pendingChest.page=(s.pendingChest.page+1)%pages;s.offers=chestChoiceOptions(s);return true;
}
export function cancelChestChoice(s){
  if(s.state!=="upgrade"||s.paused||!s.pendingChest)return false;
  const {x,y,kind}=s.pendingChest,box={x,y,kind};
  if(automaticChestContact(s,box)){
    box.deferred=true;
    event(s,"Coffre laissé sur place. Utilisez Interagir pour le rouvrir ou éloignez-vous puis revenez.");
  }
  s.chests.push(box);s.pendingChest=null;s.offers=[];s.state="run";return true;
}
function finishChest(s,chest){
  if(chest.kind!=="boss")return;
  s.chestRewards.bosses++;
  if(canUseChestCredits(s))s.chestRewards.credits+=CHEST_REWARDS.bossCredits;
  event(s,"Coffre de boss : réquisition prioritaire."+(canUseChestCredits(s)?" +50 crédits à la fin de partie.":""));
}
export function openSurvivalChest(s,i){
  const chest=s.chests[i];if(!chest||s.state!=="run"||s.paused||s.pendingChest)return false;
  if(!Number.isInteger(i)||dist(s.p,chest)>=48||!clearLine(s.grid,s.p,chest))return false;
  const ids=eligibleEvolutions(s),box={x:chest.x,y:chest.y,kind:chest.kind??"elite"};
  s.chests.splice(i,1);
  if(!ids.length&&appliquerMontage(s,event)){finishChest(s,box);return true;} // montage de terrain : après les évolutions, avant les rangs
  if(ids.length===1){const evolved=applyEvolution(s,ids[0]);if(evolved)finishChest(s,box);return evolved;}
  if(ids.length>1){s.pendingChest={...box,type:"evolution",page:0};s.state="upgrade";s.offers=chestChoiceOptions(s);event(s,"Coffre : choisissez une évolution.");return true;}
  const hasRoom=s.p.rank<8||s.supportWeapons.some(w=>w.rank<8);
  const ranks=!hasRoom?0:box.kind==="boss"?3:1+Math.floor(random(s)*3);let given=0;
  for(let k=0;k<ranks;k++){
    const slots=[...(s.p.rank<8?[s.p]:[]),...s.supportWeapons.filter(w=>w.rank<8)];
    if(!slots.length)break;slots[Math.floor(random(s)*slots.length)].rank++;given++;
  }
  if(given){finishChest(s,box);event(s,"Coffre : +"+given+" rang(s) d’arme.");return true;}
  s.pendingChest={...box,type:"complete",page:0};s.state="upgrade";s.offers=chestChoiceOptions(s);
  event(s,"Coffre : choisissez une récompense de terrain.");return true;
}
function kill(s,e,sourceWeapon=null){
  if(e.dead)return;e.dead=true;s.kills++;
  if (e.type==="warrior") {
    if (s.warriorRemains.length>=WARRIOR_REMAINS.cap) s.warriorRemains.shift();
    s.warriorRemains.push({id:e.id,x:e.x,y:e.y,heading:e.motion.heading,at:s.tick});
  }
  if (s.stats) {s.stats.tier+=e.xp;if(e.type==="elite"||isV148Titan(e.type))s.stats.elites++;if(e.type==="egg"){s.stats.eggs++;if(isIncendiarySource(sourceWeapon))s.stats.burnedEggs++;}if(!s.stats.kinds.includes(e.type))s.stats.kinds.push(e.type);}
  if (e.type==="drone" && s.archiveRemains) {
    if (s.archiveRemains.length>=ARCHIVE_REMAINS.cap) s.archiveRemains.shift();
    s.archiveRemains.push({id:e.id,x:e.x,y:e.y,heading:e.motion.heading,at:s.tick});
  }
  if (e.type==="queen") {
    s.bossDefeated=true;
    s.chests.push({x:e.x,y:e.y,kind:"boss"});
    s.queen.action="down";
    signalField(s,"queenFall",e.x,e.y,s.queen.heading);
    event(s,"Reine neutralisée. Le monte-charge poursuit son cycle.");
  }
  if (e.type === "chestburster") {
    s.containment.phase = "destroyed";
    s.state = "dead";
    return;
  }
  if (s.missionId === "mission_warrior_drill" && e.type === "warrior") s.warriorDrill = "neutralized";
  boundEndlessLoot(s,e.type==="elite");
  const baseXp=e.type==="hugger"&&hasDirective(s,"infestation")?3:e.xp;
  s.drops.push({x:e.x,y:e.y,xp:(longCurve(s.missionId)?survivalDropXp(baseXp):baseXp)*newDropXpFactor(s)});
  if(isSurvival(s.missionId)&&e.type!=="egg"&&s.crates.length<CRATE.cap&&random(s)<CRATE.chance*logisticsCrateFactor(passiveRank(s,"passive_logistics")))
    s.crates.push({x:e.x,y:e.y,kind:random(s)<.5?"magnet":"heal"});
  // v1.25 : seuls les xénomorphes ont le sang acide ; synthétiques, humains et pathogène n'en laissent pas.
  if(e.type!=="egg"&&e.type!=="hugger"&&e.type!=="security_synth"&&(!isRoster(e.type)||e.family==="xeno")){s.acid.push({x:e.x,y:e.y,r:e.type==="elite"||isV148Titan(e.type)?35:23,until:s.tick+240});if(s.terrain)terrainMort(s,e,sceneOf(s).doors);} // v1.44 : flaque durable
  if(e.type==="elite"||isV148Titan(e.type)){if(e.finalElite!==false)s.bossDefeated=true;s.chests.push({x:e.x,y:e.y,kind:e.finalElite===false?"elite":"boss"});event(s,isV148Titan(e.type)?"Titan neutralisé. Coffre disponible.":e.finalElite===false?"Élite intermédiaire neutralisée. Coffre disponible.":"Chef neutralisé. Coffre disponible.");}
}
// The acid-gland reaction is triggered by DAMAGE DURING WINDUP, never by mere proximity.
// v1.24 (BL-COH-29) « Marquage » : une cible révélée par le balayage du détecteur prend plus de dégâts.
// Le détecteur ne tue pas ; ses rangs renforcent le marquage. Mécanique originale.
export const MARK=Object.freeze({base:.5,perRank:.1,evolved:.2});
export function trackerMark(s,e){
  if(s.tick>=s.radarUntil||!sensorDetects(s,e,(a,b)=>clearLine(s.grid,a,b)))return 1;
  const t=s.weaponId==="weapon_motion_tracker"?{rank:s.p.rank,evolved:s.evolved}:s.supportWeapons.find(w=>w.weaponId==="weapon_motion_tracker");
  if(!t)return 1;
  return 1+MARK.base+MARK.perRank*((t.rank??1)-1)+(t.evolved?MARK.evolved:0);
}
function hurtEnemy(s,e,amount,source=null,sourceWeapon=null){
  if(e.dead||amount<=0)return;
  if(e.type==="hugger"&&e.motion.phase==="attached")releaseHuggerGrab(s,e,"impact");
  const heroFactor=(1+.01*(s.chestRewards?.damage??0))*generalDamageFactor(s)*heroDamageFactor(s,e,s.p)*(1+permanentBonus(s,"damage"))*damageFactor(s)*trackerMark(s,e)/enemyBirthHpFactor(s,e);
  if (heroFactor!==1) amount=Math.max(1,Math.round(amount*heroFactor));
  if (e.type==="queen" && s.queen.action==="stagger") amount=Math.ceil(amount*1.5);
  if (e.guard) amount=Math.max(1,Math.ceil(amount*rosterHurtFactor(s,e,source)));
  if(e.type==="ori_acid_ambusher"&&e.windup>0){
    e.windup=0;e.spitReady=s.tick+120;
    if(s.acid.length<12000)s.acid.push({x:e.x,y:e.y,r:30,until:s.tick+150});
    event(s,"Glande acide perforée.");
  }
  if(e.type==="ori_slag_bulwark"&&source){
    const from=Math.atan2(source.y-e.y,source.x-e.x);
    const delta=Math.atan2(Math.sin(from-e.facingAngle),Math.cos(from-e.facingAngle));
    if(Math.abs(delta)<1.15&&s.tick>=e.guardBrokenUntil){
      amount=Math.max(1,Math.ceil(amount*.4));
    }else if(Math.abs(delta)>1.9){
      e.guardBrokenUntil=s.tick+90;
    }
  }
  e.hp-=amount;if(e.hp<=0)kill(s,e,sourceWeapon);
}
function clearCounterfire(s){
  delete s.p.counterfire;
  for(const slot of s.supportWeapons)delete slot.counterfire;
}
function syncCounterfireSlot(s,id,slot,evolved){
  if(!slot.counterfire)return;
  if(id!=="weapon_pistol" || !evolved || s.state==="dead" || s.p.hp<=0){delete slot.counterfire;return;}
  slot.counterfire=pruneCounterfire(slot.counterfire,s.tick,enemyId=>s.enemies.some(e=>e.id===enemyId&&!e.dead));
  if(!slot.counterfire.length)delete slot.counterfire;
}
function syncCounterfire(s){
  syncCounterfireSlot(s,s.weaponId,s.p,s.evolved);
  for(const slot of s.supportWeapons)syncCounterfireSlot(s,slot.weaponId,slot,slot.evolved);
}
function contactDamage(s,source,amount){
  if(s.state==="run" && s.p.hp>0 && source && !source.dead && Number.isSafeInteger(source.id)){
    if(s.weaponId==="weapon_pistol" && s.evolved)s.p.counterfire=queueCounterfire(s.p.counterfire,source.id,s.tick);
    for(const slot of s.supportWeapons)if(slot.weaponId==="weapon_pistol" && slot.evolved)
      slot.counterfire=queueCounterfire(slot.counterfire,source.id,s.tick);
  }
  return damage(s,amount,contactKind(source));
}
function damage(s,amount,source){
  if(s.p.invuln>0)return 0;
  const taken=heroDamageTakenFactor(s);
  if(taken!==1)amount=Math.max(1,Math.round(amount*taken));
  if (s.meta?.armor) amount=Math.max(1,amount-permanentBonus(s,"armor"));
  const before=s.p.hp;
  s.p.hp=Math.max(0,s.p.hp-amount);s.p.invuln=36;
  const lost=before-s.p.hp;
  if(lost>0)s.passiveState.lastDamageAt=s.tick;
  if(!s.p.hp && s.meta?.revive>0){s.meta.revive=0;s.p.hp=Math.ceil(s.p.maxHp*REVIVE_RATIO*difficultyOf(s).permanent);s.p.invuln=120;resetSasDefense(s);clearCounterfire(s);event(s,"Second souffle : le Marine se relève.");releaseHuggerGrab(s);return lost;}
  if(!s.p.hp&&generalRank(s,"passive_second_wind")===5&&!s.passiveState.secondWindUsed){
    s.passiveState.secondWindUsed=true;s.p.hp=Math.ceil(s.p.maxHp*.3);s.p.invuln=120;resetSasDefense(s);clearCounterfire(s);event(s,"Second souffle de terrain : le Marine se relève.");releaseHuggerGrab(s);return lost;
  }
  if(!s.p.hp){
    if(s.sector && lost>0)s.fatalHit=source;
    clearCounterfire(s);releaseHuggerGrab(s);s.state="dead";event(s,"Signal perdu.");
  }
  return lost;
}
function recordAcidTaken(s,lost){
  if(s.stats)s.stats.acid+=lost;
  if(s.operationStats)s.operationStats.acid+=lost;
}
// Anchored leaps always move through the real nav grid and stop at solid geometry.
function advanceAnchoredRush(s,e,p,countField,angleField,speed){
  const ox=e.x,oy=e.y,amount=speed/TICK;
  e[countField]--;
  moveEnemy(s,e,Math.cos(e[angleField])*amount,Math.sin(e[angleField])*amount);
  if(Math.hypot(e.x-ox,e.y-oy)<amount*.3)e[countField]=0;
  if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
    contactDamage(s,e,Math.max(1,e.damage-p.armor));
    e.nextHit=s.tick+50;e[countField]=0;
  }
}
function anchorPulse(s,e,kind,radius){
  if(s.effects.length<300)s.effects.push({
    x:e.x,y:e.y,angle:0,range:radius,half:Math.PI,until:s.tick+12,kind
  });
}
export function marineAimsAtTarget(id) {
  return id === "weapon_f44aa" || id === "weapon_m41a" || id === "weapon_m56" || id === "weapon_m240" || id === "weapon_pistol";
}

export const f44Range = affinity => WEAPON_DEFS.weapon_f44aa.range + affinity*16;

export function f44Contact(s,state=s.p) {
  if (!state.lockId) return null;
  const e=s.enemies.find(enemy=>enemy.id===state.lockId);
  const range=f44Range(passiveRank(s,"passive_acquisition"));
  return e && !e.dead && dist(s.p,e)<sensingRange(s,range,e,(a,b)=>clearLine(s.grid,a,b)) && !isEnemyConcealed(s,e,s.p) && clearLine(s.grid,s.p,e) ? e : null;
}

const weaponCues={weapon_f44aa:"f44aa",weapon_m41a:"pulse",weapon_m56:"smartgun",weapon_m240:"fire",weapon_pistol:"pistol"};
export function utilityProfile(id,weaponRank,passive,evolved=false) {
  const bonus=weaponRank-1;
  switch(id) {
    case "weapon_motion_tracker":
      return {radius:SENSING.range+24*bonus+40*passive+(evolved?160:0),duration:180+12*bonus+30*passive+(evolved?120:0)};
    case "weapon_em_pulse":
      return {radius:250+8*bonus+12*passive+(evolved?65:0),duration:120+12*bonus+20*passive+(evolved?60:0)};
    case "weapon_acid_neutralizer":
      return {radius:100+9*bonus+10*passive+(evolved?50:0)};
  }
}
const SUPPORT_RELOAD_IDS=new Set(["weapon_sentry","weapon_mines","weapon_apc_support","weapon_motion_tracker","weapon_em_pulse","weapon_acid_neutralizer"]);
export const reloadTicks=(s,w,id=s.weaponId)=>Math.max(1,Math.round(w.reload*reloadFactor(s)*heroReloadFactor(s)*((id!==s.weaponId||SUPPORT_RELOAD_IDS.has(id))?logisticsReloadFactor(passiveRank(s,"passive_logistics")):1)));
// Derive the point from a live hold. A waypoint on its own is not a defense.
function defendedPoint(s){
  if(s.extractionHold>=0&&insideExtractionPad(s)&&canExtract(s))return s.exit;
  if(s.betty?.holdUntil>s.tick)return BETTY.objectives[s.betty.step].point;
  if(s.closed)return closedHoldPoint(s);
  if(!s.sasDefense?.ticks)return null;
  const door=sceneOf(s).doors.find(d=>d.id===s.sasDefense.doorId);
  if(!door)return null;
  const point=doorCenter(door);
  if(dist(s.p,point)>SAS_DEFENSE.playerRadius)return null;
  // The center of a closed door is solid. Only its near face can be defended.
  if(!s.doors[door.id]){
    if(door.h>door.w)point.x+=(s.p.x<point.x?-1:1)*(door.w*TILE/2+1);
    else point.y+=(s.p.y<point.y?-1:1)*(door.h*TILE/2+1);
  }
  return point;
}
function fireWeapon(s,id,state,evolved,manualReload=false){
  const p=s.p,w=WEAPON_DEFS[id],rank=passiveRank(s,w.passive);
  if (state===p && state.reload===reloadTicks(s,w,id)) signalField(s,"reload",p.x,p.y);
  state.cooldown=Math.max(0,state.cooldown-1);
  if(state.reload>0&&--state.reload===0)state.ammo=state.mag;
  if(manualReload&&state.ammo<state.mag&&!state.reload)state.reload=reloadTicks(s,w,id);
  const utility=utilityProfile(id,state.rank,rank,evolved);
  const tracking=id==="weapon_f44aa";
  const range=(tracking ? f44Range(rank) : utility?.radius ?? w.range+(id==="weapon_m240"?rank*6+(evolved?50:0):0))*heroRangeFactor(s)*(w.passive==="passive_precision"?precisionRangeFactor(rank):1);
  if(!state.reload&&!state.cooldown&&state.ammo&&id==="weapon_motion_tracker"){s.radarUntil=s.tick+utility.duration;s.radarRange=range;state.ammo--;state.cooldown=w.interval;if(!state.ammo)state.reload=reloadTicks(s,w,id);return;}
  if(!state.reload&&!state.cooldown&&state.ammo&&id==="weapon_acid_neutralizer"){
    const radius=range,before=s.acid.length;s.acid=s.acid.filter(a=>!(a.until>s.tick&&dist(p,a)<=radius&&clearLine(s.grid,p,a)));
    if(before!==s.acid.length){
      addUtilityEffect(s,{x:p.x,y:p.y,angle:0,range:radius,half:Math.PI,until:s.tick+UTILITY_EVOLUTIONS.effectTicks,kind:"neutralize"});
      if(evolved)s.acidShieldUntil=s.tick+UTILITY_EVOLUTIONS.shieldTicks;
      state.ammo--;state.cooldown=w.interval;if(!state.ammo)state.reload=reloadTicks(s,w,id);
    }return;
  }
  const ready=!state.reload && !state.cooldown && state.ammo>0;
  // Evolved mines follow real movement, without a target; stationary or blocked steps spend nothing.
  if(id==="weapon_mines"&&evolved){
    if(ready&&canSeedMine(s,point=>fits(s.grid,point.x,point.y,8))){
      s.mines.push({x:p.x,y:p.y,armAt:s.tick+30,until:s.tick+1200,damage:w.damage+(state.rank-1)*w.bonus,blast:48+rank*3+18});
      state.ammo--;s.shot++;
      state.cooldown=Math.max(5,Math.round(w.interval*heroIntervalFactor(s,id)*generalIntervalFactor(s)*(1-permanentBonus(s,"interval"))));
      if(!state.ammo)state.reload=reloadTicks(s,w,id);
    }
    if(!state.ammo&&!state.reload)state.reload=reloadTicks(s,w,id);
    return;
  }
  const tracked=tracking && !state.reload && !attachedHugger(s) ? f44Contact(s,state) : null;
  if (tracking && !tracked) state.lockId=0;
  let target=ready ? tracked : null;
  const multi=id==="weapon_m56"&&smartgunTargetCount(evolved,rank)>1;
  if(ready&&!tracked){
    const candidates=s.enemies.filter(e=>!e.dead&&!isEnemyConcealed(s,e,p)&&(id!=="weapon_em_pulse"||e.type==="security_synth"||e.family==="synthetic")&&dist(p,e)<sensingRange(s,range,e,(a,b)=>clearLine(s.grid,a,b))&&clearLine(s.grid,p,e));
    if(multi&&candidates.every(e=>threatTier(p,e)===4)){
      candidates.sort((a,b)=>dist(p,a)-dist(p,b)||a.id-b.id);
      target=nextSmartgunTarget(candidates,state.smartgunTarget,smartgunTargetCount(evolved,rank));
    }else target=selectTacticalTarget(p,state,candidates,s.tick,{
      kind:id==="weapon_m240"?"cone":id==="weapon_grenades"?"group":"nearest",
      radius:42+rank*3,visible:(a,b)=>clearLine(s.grid,a,b),
      marked:s.tick<s.radarUntil?e=>trackerMark(s,e)>1:null,objective:defendedPoint(s)
    });
  }
  if(ready && id==="weapon_pistol" && evolved && state.counterfire && !attachedHugger(s)){
    const reaction=counterfireTarget(state.counterfire,s.enemies,e=>!isEnemyConcealed(s,e,p)&&dist(p,e)<sensingRange(s,range,e,(a,b)=>clearLine(s.grid,a,b))&&clearLine(s.grid,p,e));
    state.counterfire=reaction.queue;
    if(reaction.target)target=reaction.target;
    if(!state.counterfire.length)delete state.counterfire;
  }
  if(target&&s.bullets.length+ballisticSlots(id,w,evolved)>EVOLUTION_LIMITS.bullets)target=null;
  if(target&&id==="weapon_flare"&&(s.zones.length+(evolved?3:1)>EVOLUTION_LIMITS.zones || evolved&&s.zones.some(z=>z.kind==="flare_orbit")))target=null;
  let network=null,barrage=null;
  if(target&&id==="weapon_sentry"){
    if(evolved){
      const heading=Math.atan2(target.y-p.y,target.x-p.x);
      network=sentryNetwork(s,heading,rank,point=>fits(s.grid,point.x,point.y,12)&&clearLine(s.grid,p,point));
      if(!network)target=null;
    }else if(s.sentries.length>=sentryCapacity(rank)||!fits(s.grid,p.x,p.y,12))target=null;
  }
  if(target&&id==="weapon_mines"&&(s.mines.length>=12||!fits(s.grid,p.x,p.y,8)))target=null;
  if(target&&id==="weapon_apc_support"){
    if(evolved){barrage=barrageLine(s,target,Math.atan2(target.y-p.y,target.x-p.x),point=>floor(s.grid,point.x,point.y)&&clearLine(s.grid,p,point));if(!barrage)target=null;}
    else if(s.strikes.length>=DEPLOYMENTS.strikes)target=null;
  }
  if(target){
    state.angle=Math.atan2(target.y-p.y,target.x-p.x);state.ammo--;
    if(id==="weapon_pistol" && evolved && state.counterfire?.some(hit=>hit.enemyId===target.id)){
      state.counterfire=consumeCounterfire(state.counterfire,target.id);if(!state.counterfire.length)delete state.counterfire;
    }
    if(multi)state.smartgunTarget=target.id;
    else if(!tracking)rememberTacticalTarget(state,target,s.tick);
    if (state === p && marineAimsAtTarget(id)) {
      p.marineHeading = state.angle;
      p.marineLastShot = s.tick;
    }
    state.cooldown=Math.max(5,Math.round((w.interval-(id==="weapon_m41a"?rank:0))*heroIntervalFactor(s,id)*generalIntervalFactor(s)*(1-permanentBonus(s,"interval"))*(id==="weapon_flare"&&hasDirective(s,"panne")?.5:1)));
    if (tracking) {
      if (tracked && evolved) state.cooldown=7;
      state.lockId=target.id;
    }
    s.shot++;
    const power=w.damage+(state.rank-1)*w.bonus,a=state.angle;
    // v1.26 (BL-COH-39) : armes de la franchise sans échantillon : repère synthétisé par motif de tir.
    const shotCue=weaponCues[id]??(w.pattern?"pat_"+w.pattern:null);
    if (shotCue) signalField(s,shotCue,p.x,p.y,a,state===p&&id==="weapon_m41a"
      ?{kind:"player_primary",crewId:s.crewId,weaponId:id}:undefined);
    if(id==="weapon_sentry"){
      for(const point of network??[p])placeSentry(s,Math.atan2(target.y-point.y,target.x-point.x),{x:point.x,y:point.y,expires:s.tick+1800,damage:power,interval:evolved?12:18,range:300+rank*10+(evolved?50:0)});
    }else if(id==="weapon_mines"){
      s.mines.push({x:p.x,y:p.y,armAt:s.tick+30,until:s.tick+1200,damage:power,blast:48+rank*3+(evolved?18:0)});
    }else if(id==="weapon_apc_support"){
      for(const point of barrage??[{x:target.x,y:target.y,at:s.tick+90}])s.strikes.push({...point,damage:power,blast:55+rank*5+(evolved?25:0)});
    }else if(id==="weapon_em_pulse"){
      const radius=range;
      const targets=evolved?empChain(s.enemies,target,(a,b)=>clearLine(s.grid,a,b)):
        s.enemies.filter(e=>isEmpTarget(e)&&dist(p,e)<=radius&&clearLine(s.grid,p,e));
      for(const e of targets){e.stunUntil=Math.max(e.stunUntil??0,s.tick+utility.duration);e.windup=0;if(isRoster(e.type)){e.rWindup=0;e.rTicks=0;}}
      addUtilityEffect(s,{x:p.x,y:p.y,angle:0,range:radius,half:Math.PI,until:s.tick+UTILITY_EVOLUTIONS.effectTicks,kind:"emp"});
      if(evolved)for(let n=1;n<targets.length;n++){
        const from=targets[n-1],to=targets[n];
        addUtilityEffect(s,{x:from.x,y:from.y,angle:Math.atan2(to.y-from.y,to.x-from.x),range:Math.max(1,dist(from,to)),half:.02,until:s.tick+UTILITY_EVOLUTIONS.effectTicks,kind:"emp_chain"});
      }
      signalField(s,"empPulse",p.x,p.y);
    }else if(id==="weapon_m240"){
      const half=.45;
      if(s.effects.length<300)s.effects.push({x:p.x,y:p.y,angle:a,range,half,until:s.tick+12});
      for(const e of s.enemies){const delta=Math.atan2(Math.sin(Math.atan2(e.y-p.y,e.x-p.x)-a),Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-a));if(!e.dead&&dist(p,e)<=range&&Math.abs(delta)<=half&&clearLine(s.grid,p,e)){hurtEnemy(s,e,power,p,id);}}
      if(evolved)layFireWall(s,power,rank,p.marineLastStep>=0&&s.tick-p.marineLastStep<30?p.marineTravelHeading:a,point=>floor(s.grid,point.x,point.y)&&clearLine(s.grid,p,point));
    }else if(id==="weapon_grenades"){
      const d=dist(p,target),speed=240,flightTicks=Math.min(ARC_FLIGHT_MAX,Math.max(1,Math.ceil(d/(speed/TICK))));
      for(const offset of evolved?[-.16,0,.16]:[0]){
        const angle=a+offset;
        s.bullets.push({x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,damage:power,life:flightTicks,flightTicks,kind:"grenade",blast:42+rank*3,sourceWeapon:id,...(evolved?{fragments:EVOLUTION_LIMITS.fragmentCount}:{})});
      }
    }else if(id==="weapon_flare"){
      if(evolved)launchFlareOrbit(s,power,rank,point=>floor(s.grid,point.x,point.y)&&clearLine(s.grid,p,point));
      else s.zones.push({x:target.x,y:target.y,r:36,damage:power,until:s.tick+180+rank*30,nextTick:s.tick+1,kind:"flare",lightRadius:100});
    }else if(w.pattern){
      firePattern(s,w,target,power,a,range,rank,evolved,id,state===p);
    }else{
      const offsets=id==="weapon_m41a"&&evolved?[-.12,0,.12]:[0];
      const spread=id==="weapon_m56"?(random(s)-.5)*.18*stabilizerSpreadFactor(rank):0;
      const pierce=(id==="weapon_m41a"&&evolved?1:0)+(w.passive==="passive_precision"?precisionPierce(rank):0);
      for(const offset of offsets){const q=a+offset+spread;s.bullets.push({x:p.x,y:p.y,vx:Math.cos(q)*480,vy:Math.sin(q)*480,damage:power,life:Math.ceil(range/8),sourceWeapon:id,...(pierce?{pierce,hitIds:[]}:{})});}
    }
  }
  if(!state.ammo&&!state.reload)state.reload=reloadTicks(s,w,id);
}
// v1.25 : motifs de tir des armes de la franchise (franchise-arsenal.mjs). Adaptation de gameplay.
function firePattern(s,w,target,power,a,range,rank,evolved,id,isPrimary=false){
  const p=s.p,precision=w.passive==="passive_precision"?precisionPierce(rank):0;
  const shot=(q,speed,extra={})=>{
    const pierce=(extra.pierce??0)+precision;
    s.bullets.push({x:p.x,y:p.y,vx:Math.cos(q)*speed,vy:Math.sin(q)*speed,damage:power,life:Math.ceil(range/(speed/TICK)),sourceWeapon:id,...extra,...(pierce?{pierce,hitIds:[]}:{})});
  };
  if(w.pattern==="spread"){
    const n=w.pellets+(evolved?2:0);
    for(let k=0;k<n;k++)shot(a+(k/(n-1)-.5)*w.arc,520);
  }else if(w.pattern==="pierce"){
    const n=(w.pierce??0)+(evolved?2:0);
    shot(a,640,n>0?{pierce:n,hitIds:[]}:{});
  }else if(w.pattern==="burst"){
    const n=w.burst+(evolved?1:0);
    for(let k=0;k<n;k++)shot(a+(k-(n-1)/2)*.05,480);
  }else if(w.pattern==="rocket"){
    const d=dist(p,target),speed=260,flightTicks=Math.min(ARC_FLIGHT_MAX,Math.max(1,Math.ceil(d/(speed/TICK))));
    s.bullets.push({x:p.x,y:p.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,damage:power,life:flightTicks,flightTicks,kind:"grenade",blast:Math.min(ARC_BLAST_MAX,w.blast+rank*3+(evolved?24:0)),sourceWeapon:id});
  }else if(w.pattern==="cone"){
    const half=w.half+(evolved?.25:0),reach=range+rank*5;
    if(s.effects.length<300)s.effects.push({x:p.x,y:p.y,angle:a,range:reach,half,until:s.tick+12});
    for(const e of s.enemies){const delta=Math.atan2(Math.sin(Math.atan2(e.y-p.y,e.x-p.x)-a),Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-a));if(!e.dead&&dist(p,e)<=reach&&Math.abs(delta)<=half&&clearLine(s.grid,p,e))hurtEnemy(s,e,power,p,id);}
    if(evolved&&s.zones.length<300)s.zones.push({x:target.x,y:target.y,r:30,damage:Math.ceil(power/2),until:s.tick+90,nextTick:s.tick+1,sourceWeapon:id});
  }else if(w.pattern==="melee"){
    const half=w.half+(evolved?.6:0),reach=range+(evolved?24:0);
    if(s.effects.length<300){
      const effect={x:p.x,y:p.y,angle:a,range:reach,half,until:s.tick+10,kind:"prod"};
      s.effects.push(effect);
      if(isPrimary&&id==="weapon_cattle_prod")rememberPrimaryMeleeEffect(s,effect,id);
    }
    for(const e of s.enemies){const delta=Math.atan2(Math.sin(Math.atan2(e.y-p.y,e.x-p.x)-a),Math.cos(Math.atan2(e.y-p.y,e.x-p.x)-a));
      if(e.dead||dist(p,e)>reach+e.r||Math.abs(delta)>half||!clearLine(s.grid,p,e))continue;
      hurtEnemy(s,e,power,p);
      if(!e.dead&&e.type!=="elite"&&e.type!=="queen"&&e.finalElite!==true){e.stunUntil=s.tick+w.stun;if(isRoster(e.type)){e.rWindup=0;e.rTicks=0;}}}
  }else if(w.pattern==="zone"){
    if(s.zones.length<300)s.zones.push({x:target.x,y:target.y,r:w.zoneR+(evolved?20:0),damage:power,until:s.tick+w.zoneTicks+rank*10,nextTick:s.tick+1,sourceWeapon:id});
  }
}
function explode(s,b){
  if(heroBlastFactor(s)!==1)b={...b,blast:b.blast*heroBlastFactor(s)};
  signalField(s,"blast",b.x,b.y);
  if(s.effects.length<300)s.effects.push({x:b.x,y:b.y,angle:0,range:b.blast,half:Math.PI,until:s.tick+12,...(b.kind==="grenade"?{kind:"grenade_burst"}:{})});
  for(const e of s.enemies)if(!e.dead&&dist(b,e)<=b.blast+e.r&&clearLine(s.grid,b,e)){hurtEnemy(s,e,b.damage,b,b.sourceWeapon);if(e.dead&&s.stats)s.stats.explosive++;}
  releaseFragments(s,b);
}
// The orange sector uses the same radius and aperture as the damage check.
function stepWarriorClaw(s, enemy, distance) {
  const m = enemy.motion;
  if (m.phase === "recover") {
    if (--m.remaining === 0) m.phase = "prowl";
    return true;
  }
  const dx = s.p.x-enemy.x, dy = s.p.y-enemy.y;
  if (m.phase === "windup") {
    if (--m.remaining > 0) return true;
    const projection = dx*Math.cos(m.heading) + dy*Math.sin(m.heading);
    // Include the drawn boundary when world-coordinate subtraction rounds its projection down.
    const epsilon = 1e-8;
    const hits = distance <= WARRIOR.reach+epsilon && projection+epsilon >= distance*Math.cos(WARRIOR.halfAngle)
      && clearLine(s.grid,enemy,s.p);
    if (hits) contactDamage(s,enemy,Math.max(1,enemy.damage-s.p.armor));
    else if (s.warriorDrill === "engaged") s.warriorDrill = "evaded";
    m.phase = "recover";
    m.remaining = WARRIOR.recoverTicks;
    return true;
  }
  if (distance > WARRIOR.triggerDistance || s.tick < enemy.nextHit || !clearLine(s.grid,enemy,s.p)) return false;
  m.phase = "windup";
  signalField(s,"warrior",enemy.x,enemy.y);
  m.remaining = WARRIOR.windupTicks;
  if (distance > 0) m.heading = Math.atan2(dy,dx);
  m.facing = warriorDirection(m.heading);
  return true;
}

export function releaseHuggerGrab(s,enemy=attachedHugger(s),reason="release"){
  if(!releaseHugger(s,enemy))return false;
  const distance=s.p.r+enemy.r+3;
  for(let n=0;n<8;n++){
    const angle=enemy.motion.heading+Math.PI+n*Math.PI/4;
    const point={x:s.p.x+Math.cos(angle)*distance,y:s.p.y+Math.sin(angle)*distance};
    if(fits(s.grid,point.x,point.y,enemy.r)&&clearLine(s.grid,s.p,point)){
      enemy.x=point.x;enemy.y=point.y;break;
    }
  }
  event(s,reason==="impact"||reason==="ability"?"Prise du Facehugger interrompue.":"Le Facehugger se décroche.");
  return true;
}

// The fixed attack line gives the player time to step aside before take-off.
// A jump advances a collision disc on the same grid as ordinary movement.
function stepHuggerLunge(s, enemy, distance, canStart) {
  const motion = enemy.motion;
  if(motion.phase==="attached"){
    enemy.x=s.p.x;enemy.y=s.p.y;
    if(s.p.hp<=0||--motion.remaining<=0)releaseHuggerGrab(s,enemy);
    return true;
  }
  if (motion.phase === "leap") {
    const next = {
      x: enemy.x + Math.cos(motion.heading) * HUGGER_MOTION.leapStep * defensiveTerrainFactor(s,enemy),
      y: enemy.y + Math.sin(motion.heading) * HUGGER_MOTION.leapStep * defensiveTerrainFactor(s,enemy)
    };
    const blocked = !pathClear(s.grid, enemy, next, enemy.r);
    if (!blocked) {
      enemy.x = next.x;
      enemy.y = next.y;
    }
    const contact = !blocked && dist(enemy,s.p) < enemy.r+s.p.r && clearLine(s.grid,enemy,s.p);
    if (contact && s.tick >= enemy.nextHit) {
      contactDamage(s, enemy, Math.max(1, enemy.damage-s.p.armor));
      if(attachHugger(s,enemy)){
        signalField(s,"huggerClasp",enemy.x,enemy.y,motion.heading);
        event(s,"Facehugger agrippé : le tir automatique ou une capacité le décroche.");
        return true;
      }
      slowFor(s,60);
      enemy.nextHit = s.tick + 50;
    }
    motion.remaining--;
    if (blocked || contact || motion.remaining === 0) {
      motion.phase = "recover";
      motion.remaining = HUGGER_MOTION.recover;
    }
    return true;
  }
  if (motion.phase === "coil" || motion.phase === "recover") {
    if (--motion.remaining === 0) {
      if (motion.phase === "coil") {
        motion.phase = "leap";
        signalField(s,"leap",enemy.x,enemy.y,motion.heading);
        motion.remaining = HUGGER_MOTION.leap;
      } else {
        motion.phase = "alert";
        motion.readyAt = Math.max(motion.readyAt,s.tick + 36);
      }
    }
    return true;
  }
  if (canStart && s.tick >= motion.readyAt && distance <= HUGGER_MOTION.readyDistance &&
      pathClear(s.grid, enemy, s.p, enemy.r)) {
    motion.phase = "coil";
    motion.remaining = HUGGER_MOTION.coil;
    if (distance > 0) motion.heading = Math.atan2(s.p.y-enemy.y, s.p.x-enemy.x);
    return true;
  }
  return false;
}

// Two flanking waves in the original outpost. The player decides when to start by deploying.
function advanceSentryDrill(s) {
  if (s.deployReady === 0 || s.enemies.length || s.drillWave >= 2) return;
  if (s.nextSpawn === 0) {
    s.nextSpawn = s.tick + 2 * TICK;
    event(s, s.drillWave === 0 ? "Contacts à l’est du hangar." : "Contacts à l’ouest du hangar.");
    return;
  }
  if (s.tick < s.nextSpawn) return;
  const east = s.drillWave === 0;
  const x = east ? 17 : 3;
  const type = east ? "warrior" : "hugger";
  for (const y of [20, 23]) {
    const entry = center(x, y);
    // If the player is standing at the entrance, bring that contact in farther along the same wall.
    const position = dist(entry, s.p) < 90 ? center(x, y === 20 ? 14 : 28) : entry;
    addEnemy(s, type, position.x, position.y);
  }
  s.drillWave++;
  s.nextSpawn = 0;
}

function trackAndFireSentry(s, turret) {
  const range = turret.range ?? 300;
  let target = null, closest = range;
  for (const enemy of s.enemies) {
    const distance = dist(turret, enemy);
    if (enemy.dead || distance >= closest || distance >= sensingRange(s,range,enemy,(a,b)=>clearLine(s.grid,a,b)) || isEnemyConcealed(s, enemy, turret)) continue;
    if (clearLine(s.grid, turret, enemy)) {
      target = enemy;
      closest = distance;
    }
  }
  if (!target) return;
  const desired = Math.atan2(target.y - turret.y, target.x - turret.x);
  const difference = desired - turret.heading;
  const arc = Math.atan2(Math.sin(difference), Math.cos(difference));
  const turnPerTick = Math.PI / 30;
  if (Math.abs(arc) > turnPerTick) {
    const next = turret.heading + Math.sign(arc) * turnPerTick;
    turret.heading = Math.atan2(Math.sin(next), Math.cos(next));
    return;
  }
  turret.heading = desired;
  if (s.tick < turret.nextShot || s.bullets.length>=EVOLUTION_LIMITS.bullets) return;
  s.bullets.push({
    x:turret.x, y:turret.y, vx:Math.cos(desired)*480, vy:Math.sin(desired)*480,
    damage:turret.damage ?? 7, life:Math.ceil(range / 8)
  });
  turret.ammo--;
  turret.lastShot = s.tick;
  signalField(s,"sentry",turret.x,turret.y,desired);
  turret.nextShot = s.tick + circuitInterval(turret.interval??18,passiveRank(s,"passive_circuits"));
}

function interactContainment(s) {
  const objective = s.containment;
  const target = objective.phase === "ready" ? CONTAINMENT.tray : CONTAINMENT.vent;
  if (dist(s.p,target) > CONTAINMENT.interactionRadius || !clearLine(s.grid,s.p,target)) return;
  if (objective.phase === "ready") {
    objective.phase = "fleeing";
  } else if (objective.phase === "fleeing") {
    objective.shutterClosed = true;
  } else if (objective.phase === "trapped") {
    objective.phase = "secured";
    s.enemies.find(e => e.type === "chestburster").dead = true;
  }
}

function advanceChestburster(s, enemy) {
  const objective = s.containment;
  if (objective.phase !== "fleeing") return;
  const target = enemy.leg === 0 ? CONTAINMENT.corner : CONTAINMENT.vent;
  const distance = dist(enemy,target);
  const stepLength = Math.min(distance, enemy.speed / TICK);
  if (distance > 0) {
    const oldX = enemy.x, oldY = enemy.y;
    move(s.grid, enemy, (target.x-oldX)*stepLength/distance, (target.y-oldY)*stepLength/distance);
    enemy.stride = (enemy.stride + Math.hypot(enemy.x-oldX,enemy.y-oldY)) % CONTAINMENT.strideLength;
  }
  if (dist(enemy,target) > 0.001) return;
  if (enemy.leg === 0) {
    enemy.leg = 1;
  } else if (objective.shutterClosed) {
    objective.phase = "trapped";
  } else {
    objective.phase = "escaped";
    enemy.dead = true;
    s.state = "dead";
  }
}

// Returns true while the attack owns movement; heading locks at the first warning.
function queenAttack(s,e,mobile) {
  const q=s.queen, player=s.p, distance=dist(e,player);
  if (q.action==="tailWindup" || q.action==="chargeWindup") {
    if (s.tick<q.actionAt) return true;
    if (q.action==="tailWindup") {
      const toPlayer=Math.atan2(player.y-e.y,player.x-e.x);
      const delta=Math.atan2(Math.sin(toPlayer-q.heading),Math.cos(toPlayer-q.heading));
      if (distance<=NEST.tailRange+player.r && Math.abs(delta)<=NEST.tailHalf &&
          clearLine(s.grid,e,player)) contactDamage(s,e,Math.max(1,17-player.armor));
      signalField(s,"queenTail",e.x,e.y,q.heading);
      q.action="recover"; q.actionAt=s.tick+48;
    } else {
      q.action="charge"; q.actionAt=s.tick+NEST.chargeTicks;
      signalField(s,"queenCharge",e.x,e.y,q.heading);
    }
    return true;
  }
  if (q.action==="charge") {
    const stride=NEST.chargeSpeed/TICK;
    const x=e.x+Math.cos(q.heading)*stride, y=e.y+Math.sin(q.heading)*stride;
    const blocked=!fits(s.grid,x,y,e.r);
    if (!blocked) {
      e.x=x; e.y=y;
      q.stride=(q.stride+stride)%48;
      if (dist(e,player)<=e.r+player.r && s.tick>=e.nextHit && clearLine(s.grid,e,player)) {
        contactDamage(s,e,Math.max(1,e.damage-player.armor));
        e.nextHit=s.tick+NEST.chargeTicks;
      }
    }
    if (blocked || s.tick>=q.actionAt) {
      q.action=blocked?"stagger":"recover"; q.actionAt=s.tick+(blocked?80:45);
      if (blocked) signalField(s,"queenStagger",e.x,e.y,q.heading);
    }
    return true;
  }
  if ((q.action==="recover" || q.action==="stagger") && s.tick<q.actionAt) return true;
  q.action="watch";
  const tail=distance<=NEST.tailRange+player.r;
  if ((tail || (mobile && distance<235)) && clearLine(s.grid,e,player)) {
    q.heading=Math.atan2(player.y-e.y,player.x-e.x);
    q.action=tail?"tailWindup":"chargeWindup";
    q.actionAt=s.tick+(tail?46:57);
    signalField(s,tail?"queenTailWindup":"queenWindup",e.x,e.y,q.heading);
    return true;
  }
  return !mobile;
}

// v1.23 Operation horde (BL-COH-02): packs from the chamber mouths, Aliens (1986) composition, three elites.
// Runs from the first tick until the Queen breaks loose; the escape keeps only the contacts already present.
function stepOperationHorde(s) {
  const q=s.queen,operation=isHunt(s.missionId)?HUNT:OPERATION;
  // Elite chests open on contact, as in Survie (11 §5).
  openContactChest(s);
  if (q.phase==="rupture" || q.phase==="escape" || s.state!=="run") return;
  const seconds=s.tick/TICK;
  const eliteTimes=difficultyEliteTimes(s,operation.eliteTimes);
  const due=eliteTimes.findIndex(t=>seconds>=t && !s.eliteMilestones.includes(t));
  if (due>=0) {
    const mouth=operationMouth(s);
    if (mouth && addEnemy(s,"elite",mouth.x,mouth.y)) {
      const e=s.enemies.at(-1);e.finalElite=false;e.hp=operation.eliteHp[Math.max(0,operation.eliteTimes.filter(t=>t<=eliteTimes[due]).length-1)];
      s.eliteMilestones.push(eliteTimes[due]);
      event(s,"ALERTE : élite dans la chambre.");
    }
  }
  if (s.tick<s.nextSpawn) return;
  const interval=operationInterval(seconds);
  s.nextSpawn=s.tick+Math.max(1,Math.round(interval/difficultyOf(s).spawn));
  const mouth=operationMouth(s);
  if (!mouth) return;
  const eggs=s.enemies.filter(e=>e.type==="egg"&&!e.dead).length;
  for (let k=0;k<operationPack(seconds);k++) {
    if (s.enemies.length>=OPERATION.enemyCap) break;
    const type=f86Type(seconds,difficultyRoll(s,random(s)),eggs);
    const a=random(s)*Math.PI*2,r=k?14+random(s)*26:0;
    const x=mouth.x+Math.cos(a)*r,y=mouth.y+Math.sin(a)*r;
    if (fits(s.grid,x,y,12)) addEnemy(s,type,x,y);
  }
}
// v1.24 « Route de la Betty » : objectifs successifs et horde Aliens (1986) depuis les bouches ouvertes.
function bettyMouth(s) {
  const options=BETTY.mouths.filter(m=>floor(s.grid,m.x,m.y) && dist(m,s.p)>=BETTY.minDistance && s.nav[cell(m.x,m.y)]>=0);
  return options.length ? options[Math.floor(random(s)*options.length)] : null;
}
function stepBetty(s,interact) {
  const b=s.betty;
  openContactChest(s);
  if (s.state!=="run") return;
  const objective=BETTY.objectives[b.step];
  if (objective && !b.holdUntil && interact && dist(s.p,objective.point)<48 && clearLine(s.grid,s.p,objective.point)) {
    b.holdUntil=s.tick+objective.hold;
    if (b.step===0) s.terminal.activated=true;
    signalField(s,"radio",objective.point.x,objective.point.y);
    event(s,objective.label+" : maintien lancé.");
  }
  if (objective && b.holdUntil && s.tick>=b.holdUntil) {
    b.holdUntil=0; b.step++;
    event(s,objective.done);
    restoreGrid(s);
  }
  const seconds=s.tick/TICK;
  const eliteTimes=difficultyEliteTimes(s,BETTY.eliteTimes);
  const due=eliteTimes.findIndex(t=>seconds>=t && !s.eliteMilestones.includes(t));
  if (due>=0) {
    const mouth=bettyMouth(s);
    if (mouth && addEnemy(s,"elite",mouth.x,mouth.y)) {
      const e=s.enemies.at(-1);e.finalElite=false;e.hp=BETTY.eliteHp[Math.max(0,BETTY.eliteTimes.filter(t=>t<=eliteTimes[due]).length-1)];
      s.eliteMilestones.push(eliteTimes[due]);
      event(s,"ALERTE : élite sur la route de la Betty.");
    }
  }
  if (s.tick<s.nextSpawn) return;
  s.nextSpawn=s.tick+Math.max(1,Math.round(bettyInterval(seconds,b.holdUntil>0)/difficultyOf(s).spawn));
  const mouth=bettyMouth(s);
  if (!mouth) return;
  const eggs=s.enemies.filter(e=>e.type==="egg"&&!e.dead).length;
  for (let k=0;k<bettyPack(seconds);k++) {
    if (s.enemies.length>=BETTY.enemyCap) break;
    const type=f86Type(seconds,difficultyRoll(s,random(s)),eggs);
    const a=random(s)*Math.PI*2,r=k?14+random(s)*26:0;
    addEnemy(s,type,mouth.x+Math.cos(a)*r,mouth.y+Math.sin(a)*r);
  }
}
// v1.42 (BL-LORE-23) : outils prêtés au directeur des cartes fermées (cartes-fermees-v142.mjs).
const CLOSED_API=Object.freeze({floor,dist,clearLine,random,roll:s=>difficultyRoll(s,random(s)),reachable:(s,m)=>s.nav[cell(m.x,m.y)]>=0,
  addEnemy,event,signal:signalField,restoreGrid,evolve,eliteTimes:s=>difficultyEliteTimes(s,ELITE_TIMES),spawnFactor:s=>difficultyOf(s).spawn});
function operationMouth(s) {
  const options=[...OPERATION.mouths,...(s.chamber?chamberMouths(s.chamber):[])].filter(m=>floor(s.grid,m.x,m.y) && dist(m,s.p)>=OPERATION.minDistance && s.nav[cell(m.x,m.y)]>=0);
  return options.length ? options[Math.floor(random(s)*options.length)] : null;
}
function advanceQueenContract(s,interact) {
  const q=s.queen;
  const using=point=>interact && dist(s.p,point)<48 && clearLine(s.grid,s.p,point);
  if (q.phase==="approach" && using(NEST.call)) {
    s.terminal.activated=true;
    q.phase="defense"; q.phaseAt=s.tick+queenDefenseTicks(s);
    signalField(s,"radio",NEST.call.x,NEST.call.y);
    signalField(s,"queenAwaken",NEST.seat.x,NEST.seat.y);
    // Two disturbed eggs enter their existing physical hatching cycle.
    for (const location of [center(32,17),center(34,17)]) {
      const egg=addEnemy(s,"egg",location.x,location.y);
      if (egg) egg.hatch=EGG_HATCH_TICKS-32;
    }
  }
  if (q.phase==="defense") {
    if (s.tick<q.phaseAt) { queenAttack(s,NEST.seat,false); return; }
    q.phase="rupture"; q.phaseAt=s.tick+NEST.ruptureTicks;
    q.action="watch"; q.actionAt=0;
    q.heading=Math.atan2(NEST.breach.y-NEST.seat.y,NEST.breach.x-NEST.seat.x);
    signalField(s,"queenCharge",NEST.seat.x,NEST.seat.y,q.heading);
  }
  if (q.phase==="rupture" && s.tick>=q.phaseAt) {
    q.phase="escape"; q.deadline=s.tick+queenEscapeTicks(s);
    restoreGrid(s);
    addEnemy(s,"queen",NEST.breach.x,NEST.breach.y);
    signalField(s,"queenBreach",NEST.grille.x,NEST.grille.y,q.heading);
  }
  if (q.phase!=="escape") return;
  if (s.tick>=q.deadline) {
    s.state="dead";
    event(s,"Le monte-charge a quitté le niveau.");
    return;
  }
  if (!q.freed && using(NEST.breaker)) {
    q.freed=true;
    signalField(s,"power",NEST.breaker.x,NEST.breaker.y);
  }
}

export function useHeroAbility(s){
  const p=s.p;
  const used=triggerHero(s,{
    improvise:()=>{
      for(let i=0;i<3;i++){
        const a=i*2*Math.PI/3,b={x:p.x+Math.cos(a)*60,y:p.y+Math.sin(a)*60,damage:40,blast:60};
        if(floor(s.grid,b.x,b.y)&&clearLine(s.grid,p,b))explode(s,b);
      }
      healPlayer(s,25);
    },
    sweep:(range,duration)=>{s.radarUntil=s.tick+duration;s.radarRange=range;signalField(s,"confirm",p.x,p.y);},
    // v1.25 : capacités des classes USCM et des synthétiques jouables (heroes.mjs).
    formation:()=>{for(let k=0;k<2&&s.sentries.length<sentryCapacity(passiveRank(s,"passive_circuits"));k++)if(fits(s.grid,p.x,p.y,12))placeSentry(s,k*Math.PI,{expires:s.tick+600,damage:9,interval:16,range:300});},
    charges:()=>{for(let k=0;k<3&&s.mines.length<12;k++){const a=k*2*Math.PI/3,m={x:p.x+Math.cos(a)*40,y:p.y+Math.sin(a)*40};if(fits(s.grid,m.x,m.y,8)&&clearLine(s.grid,p,m))s.mines.push({...m,armAt:s.tick+20,until:s.tick+1200,damage:34,blast:60});}},
    medkit:()=>{healPlayer(s,40,true);p.slow=0;},
    strafing_run:()=>{const a=p.marineHeading;for(let k=1;k<=6&&s.strikes.length<6;k++){const x=p.x+Math.cos(a)*55*k,y=p.y+Math.sin(a)*55*k;if(floor(s.grid,x,y))s.strikes.push({x,y,at:s.tick+30+k*8,damage:36,blast:52});}},
    override:()=>{for(const e of s.enemies)if((e.type==="security_synth"||e.family==="synthetic")&&!e.dead&&dist(p,e)<300){e.stunUntil=s.tick+360;e.windup=0;if(isRoster(e.type)){e.rWindup=0;e.rTicks=0;}}},
    rapid_deploy:()=>{if(s.sentries.length<sentryCapacity(passiveRank(s,"passive_circuits"))&&fits(s.grid,p.x,p.y,12))placeSentry(s,p.marineHeading,{expires:s.tick+1500,damage:8,interval:16,range:300});else if(s.sentries.length)s.sentries[0].expires=s.tick+circuitLifetime(1500,passiveRank(s,"passive_circuits"));}
  });
  if(used){releaseHuggerGrab(s,undefined,"ability");event(s,"Capacité : "+heroDefinition(s.crewId).active.label);}
  return used;
}
// Local recurring milestones never reset the build or the first leader's victory flags.
function stepEndlessElites(s,seconds){
  const schedule=difficultyEliteTimes(s,survivalEliteTimes(s.missionId),ENDLESS.leaderAt);
  const due=endlessDue(seconds,s.eliteMilestones,schedule);
  if(!due)return;
  if(due.leader&&s.enemies.length>=enemyCap(s.missionId))freeSlotForBoss(s);
  let placed=0;
  for(let k=0;k<due.count;k++){
    const firstLeader=due.leader&&!s.bossSpawned;
    if(spawn(s,"elite",{finalElite:firstLeader,hp:due.hp,enrageAt:Math.round(due.hp*ENRAGE.ratio),enraged:false})){
      placed++;if(firstLeader)s.bossSpawned=true;
    }
  }
  if(placed){s.eliteMilestones.push(due.at);event(s,due.leader?"ALERTE : chef de vague — cycle "+(due.cycle+1)+".":"ALERTE : "+placed+" élite(s) — cycle "+(due.cycle+1)+".");}
}

// A frame can stop at a deadline or a choice screen before its ordinary source
// update. Expiration still belongs to that simulated tick, not to the next frame.
function expireRunSources(s){
  stepSasDefense(s,sceneOf(s).doors,(a,b)=>clearLine(s.grid,a,b),false);
  expireUtilityState(s);
  syncCounterfire(s);
  for(const key of ["zones","acid","effects"])s[key]=s[key].filter(item=>item.until>s.tick);
  s.sentries=s.sentries.filter(item=>item.expires>s.tick);
  if(s.noisemaker?.device?.until<=s.tick)s.noisemaker.device=null;
}
function finishDeadStep(s){
  clearCounterfire(s);
  expireRunSources(s);
  releaseHuggerGrab(s);
  stepExtractionHold(s,false);
}
function finishChestStep(s){
  // Contact precedes the mobile Queen's attack and Betty's objective timer.
  // If either was due this tick, resolve it on resume, never behind the menu.
  const q=s.queen;
  if(q?.phase==="escape"&&q.actionAt===s.tick&&q.action!=="watch"&&q.action!=="down")q.actionAt++;
  if(s.betty?.holdUntil===s.tick)s.betty.holdUntil++;
  expireRunSources(s);
  finishSensorTick(s);
  // Moving off the pad must cancel a hold even if that movement opened a chest.
  stepExtractionHold(s,canExtract(s));
}
export function step(s,input={}){
  if(s.state!=="run"||s.paused||ordreEnAttente(s))return; // v1.43 : un ordre en attente fige le moteur
  // Reopening a deferred choice is a UI action, before advancing any timers.
  if(input.interact){
    const chest=deferredChest(s);
    if(chest&&openSurvivalChest(s,s.chests.indexOf(chest)))return;
  }
  const p=s.p;s.tick++;expireUtilityState(s);syncCounterfire(s);
  if(isHunt(s.missionId)&&s.tick>=HUNT.durationTicks){
    s.state="dead";finishDeadStep(s);event(s,"Fenêtre de chasse terminée.");return;}
  advanceEndlessCycle(s);
  const {doors:bulkheadDefs,vents:VENT_NODES,tunnels:TUNNEL_NODES,scaffolds:SCAFFOLD_POSTS,rails:RAIL_TRACKS,
    hatch:HULL_HATCH,heat:HEAT_ZONES,flood:FLOODED_ZONES,coolant:COOLANT_BANKS,freight:FREIGHT_STACKS}=sceneOf(s);
  if (s.archiveRemains?.length && s.tick-s.archiveRemains[0].at>=ARCHIVE_REMAINS.lifetime)
    s.archiveRemains=s.archiveRemains.filter(body=>s.tick-body.at<ARCHIVE_REMAINS.lifetime);
  if (s.warriorRemains.length && s.tick-s.warriorRemains[0].at>=WARRIOR_REMAINS.lifetime)
    s.warriorRemains=s.warriorRemains.filter(body=>s.tick-body.at<WARRIOR_REMAINS.lifetime);
  if(input.ability)useHeroAbility(s);
  heroRadar(s);
  beginSensorTick(s);
  if(input.deploy)deploy(s);p.invuln=Math.max(0,p.invuln-1);p.slow=Math.max(0,p.slow-1);
  if(s.zones.some(z=>z.kind==="resin"&&z.until>s.tick&&dist(z,p)<z.r+p.r&&clearLine(s.grid,z,p)))slowFor(s,25);
  let dx=Number(input.x)||0,dy=Number(input.y)||0;let mag=Math.hypot(dx,dy);
  if (mag > 0) {
    const oldX = p.x, oldY = p.y, speed = (attachedHugger(s)?0:p.slow ? 105 : 180) * heroSpeedFactor(s) * mobilityFactor(s) / (TICK * Math.max(1,mag));
    move(s.grid,p,dx*speed,dy*speed);
    const travel = Math.hypot(p.x-oldX,p.y-oldY);
    if (travel > 0) {
      p.marineLastStep = s.tick;
      p.marineStride = (p.marineStride + travel) % 40;
      if (p.marineStride < travel) signalField(s,"step",p.x,p.y);
      p.marineTravelHeading = Math.atan2(p.y-oldY,p.x-oldX);
      if (!(p.cooldown && marineAimsAtTarget(s.weaponId))) p.marineHeading = p.marineTravelHeading;
    }
  }
  if(s.chests.length)rearmChests(s);
  if (s.fieldCase) {
    const visible=(a,b)=>clearLine(s.grid,a,b);
    if (input.medical) useFieldCase(s,point=>fits(s.grid,point.x,point.y,10),visible);
    const before=s.p.hp;treatAtCase(s,visible);if(s.p.hp>before){const dose=s.p.hp-before;s.p.hp=before;healPlayer(s,dose,true);}
  }
  if (input.noisemaker) throwNoisemaker(s);
  if(s.navOrigin!==cell(p.x,p.y,s.grid)||s.tick%60===1)rebuildNav(s);
  if(input.door)interactDoor(s);
  const closedBulkhead=usesDoorPressure(s.missionId)&&bulkheadDefs.some(d=>!s.doors[d.id]);
  const bulkheadVisible=closedBulkhead?(a,b)=>clearLine(s.grid,a,b):null;
  if (isQueenSite(s.missionId)) {
    advanceQueenContract(s,input.interact);
    if ((s.missionId===QUEEN_OPERATION||isHunt(s.missionId)) && s.state==="run") stepOperationHorde(s);
    if (s.state==="dead") {finishDeadStep(s);return;}
  }
  if (s.missionId===BETTY_MISSION && s.state==="run") stepBetty(s,input.interact);
  if (s.closed && s.state==="run") stepClosedMap(s,input.interact,CLOSED_API);
  if (s.pnj) lot3PnjStep(s,{move,event,heal:healPlayer,hurt:hurtEnemy,clear:clearLine}); // troisième lot : PNJ à secourir, vulnérable
  if (s.poste && s.state==="run") lot4PosteStep(s,{event,spawn:addEnemy}); // quatrième lot : PNJ à poste fixe
  if(s.state==="upgrade"){finishChestStep(s);return;}
  const station=s.missionId===SEEGSON_MISSION;
  if (station) stationStep(s,input,clearLine,restoreGrid);
  const lureNav=stepNoisemaker(s);
  if(s.v143)v143Step(s,{addEnemy,plafond:enemyCap(s.missionId),libre:(x,y,type)=>fits(s.grid,x,y,stats[type].r)&&s.nav[cell(x,y,s.grid)]>=0}); // v1.43
  const seconds=courteHorloge(s,s.tick/TICK); // v1.43 : horloge du directeur (doublée en Survie de 15 minutes)
  const eggDrill = s.missionId === "mission_egg_drill";
  const sentryDrill = s.missionId === "mission_sentry_drill";
  const containment = s.missionId === "mission_containment";
  const survival = s.missionId === "mission_extract" || s.missionId === "mission_salvage" || isSurvival(s.missionId);
  const longRun = isSurvival(s.missionId);
  const timeline = survivalTimeline(s.missionId), clock = sec => courteHeure(s,sec);
  const apc = s.missionId === SURVIVAL_APC_MISSION;
  if (longRun && s.tick===courteTick(s,timeline.extractAt)) event(s,clock(timeline.extractAt)+(apc?" — l’APC rejoint le pad : embarquez si le chef est neutralisé.":" — fenêtre d’extraction ouverte si le chef est neutralisé."));
  if (longRun && !isEndless(s.missionId) && s.tick===courteTick(s,timeline.duration)) event(s,clock(timeline.duration)+" — PURGE : la colonie est perdue. Évacuez.");
  if (s.missionId === "mission_hangar_patrol" && input.interact && !s.terminal.activated &&
      dist(p,s.terminal) < 48 && clearLine(s.grid,p,s.terminal)) {
    s.terminal.activated = true;
    signalField(s,"radio",s.terminal.x,s.terminal.y);
    for (const [x,y] of [[18,18],[18,26]]) {
      const entry = center(x,y);
      addEnemy(s,"warrior",entry.x,entry.y);
    }
  }
  if (containment && input.interact) interactContainment(s);
  if (sentryDrill) advanceSentryDrill(s);
  if(survival && s.tick>=s.nextSpawn){
    const alarm=s.tick<s.alarmUntil;
    const roll=difficultyRoll(s,random(s));
    const biomeRoll=seconds>95?random(s):1;
    const anchorRoll=seconds>110?random(s):1;
    const hasEgg=s.enemies.some(e=>e.type==="egg"&&!e.dead);
    const type=seconds>190&&anchorRoll<.03?"ori_vacuum_stowaway":
      seconds>180&&anchorRoll<.06?"ori_rail_climber":
      seconds>155&&anchorRoll<.09?"ori_scaffold_crawler":
      seconds>145&&anchorRoll<.12?"ori_tunnel_burster":
      seconds>130&&anchorRoll<.15?"ori_conduit_lurker":
      seconds>110&&anchorRoll<.18?"ori_duct_stalker":
      seconds>165&&biomeRoll<.06?"ori_thermal_scout":
      seconds>145&&biomeRoll<.12?"ori_freight_runner":
      seconds>135&&biomeRoll<.18?"ori_ash_guard":
      seconds>120&&biomeRoll<.24?"ori_flood_warrior":
      seconds>95&&biomeRoll<.30?"ori_drain_skimmer":
      alarm&&roll<.18?"ori_pressure_hunter":alarm&&roll<.45?"hugger":
      seconds>80&&hasEgg&&roll<.08?"ori_hive_sentinel":
      seconds>110&&roll<.13?"ori_acid_ambusher":
      seconds>50&&hasEgg&&roll<.15?"ori_resin_worker":
      seconds>135&&hasEgg&&roll<.19?"ori_chamber_guardian":
      seconds>140&&roll<.23?"ori_slag_bulwark":
      seconds>105&&roll<.25?"ori_coolant_stalker":
      seconds>65&&roll<.28?"ori_brine_runner":
      seconds>110 && roll>=.86 && roll<.95?"security_synth":
      // Reserve separate intervals for ranged adults and packs after the ecology checks.
      // Reusing a smaller threshold here made both cases unreachable behind brine runners.
      seconds>90 && roll>=.48 && roll<.55?"spitter":
      seconds>65 && roll>=.55 && roll<.58?"ori_hatchling_cluster":
      seconds>60&&roll<.36?"hugger":seconds>20&&roll<.45?"egg":
      s.missionId==="mission_salvage" && s.nextId % 3===1 ? "drone" : "warrior";
    const eggsLive=Math.floor(s.enemies.filter(e=>e.type==="egg"&&!e.dead).length/eggCapFactor(s));
    // v1.25 : Survie de film = horde du film ; Archives = simulation mixte avec le registre de la franchise.
    const archiveRoll=s.missionId==="mission_salvage"&&seconds>45?difficultyRoll(s,random(s)):1;
    let archiveRolls=null;
    const kind=isFilmSurvival(s.missionId)?filmType(s.missionId,seconds,roll,eggsLive,eggCap(seconds,longRun)):
      singleContinuity(s.missionId)?f86Type(seconds,roll,eggsLive,alarm,longRun):
      archiveRoll<.3?v148ArchiveType(s.missionId,...(archiveRolls=[random(s),random(s)]),seconds)??v155ArchiveType(s.missionId,...archiveRolls,seconds)??v156ArchiveType(s.missionId,...archiveRolls,seconds)??v160ArchiveType(s.missionId,...archiveRolls,seconds)??lot2ArchiveType(s.missionId,...archiveRolls,seconds)??lot3ArchiveType(s.missionId,...archiveRolls,seconds)??lot4ArchiveType(s.missionId,...archiveRolls,seconds)??archiveRosterType(...archiveRolls,seconds):type; // named profiles and later lots reuse the same two draws
    // BL-LORE-22 : dans les Archives (cadre « Simulation »), une part des tirages du registre fait naître une
    // escouade de faction humaine (archetypes-v142.mjs). Mêmes deux tirages : la suite aléatoire est inchangée.
    const squad=archiveRolls?factionSquadFor(s.missionId,archiveRolls[0],archiveRolls[1]):null;
    if(s.enemies.length>=enemyCap(s.missionId)-1){}
    else if(squad)spawnSquad(s,squad);
    else if(!longRun)spawn(s,kind);
    else survivalSpawn(s,kind,seconds);
    const interval=Math.max(1,Math.round((longRun?survivalSpawnInterval(seconds,timeline):Math.max(22,100-Math.floor(seconds/4)))/(spawnFactor(s)*difficultyOf(s).spawn)));
    s.nextSpawn=s.tick+(alarm?Math.max(14,Math.floor(interval*.65)):interval);
  }
  if(isEndless(s.missionId))stepEndlessElites(s,seconds);
  else {
  const bossAt=longRun?timeline.bossAt:300,eliteTimes=difficultyEliteTimes(s,longRun?survivalEliteTimes(s.missionId):ELITE_TIMES);
  // v1.26 : l'élite final est un jalon fixe (24:00). Horde au plafond : le contact ordinaire le plus éloigné
  // du Marine est retiré (sans élimination comptée) pour lui libérer une place, sans dépasser le plafond sauvegardé.
  if(survival && seconds>=bossAt&&!s.bossSpawned&&s.enemies.length>=enemyCap(s.missionId))freeSlotForBoss(s);
  if(survival && seconds>=bossAt&&!s.bossSpawned&&spawn(s,v148BossType(s.missionId),longRun?{finalElite:true,hp:timeline.bossHp,enrageAt:Math.round(timeline.bossHp*ENRAGE.ratio),enraged:false,...(eliteSkin(s.missionId,true)?{skin:eliteSkin(s.missionId,true)}:{})}:{finalElite:true})){s.bossSpawned=true;event(s,isV148Titan(v148BossType(s.missionId))?"ALERTE : Titan détecté — simulation des Archives.":"ALERTE : chef détecté.");}
  else if(survival && seconds<bossAt){const due=eliteTimes.find(t=>seconds>=t&&!s.eliteMilestones.includes(t));if(due!==undefined){
    const hp=Math.round(100+due/3),count=longRun?survivalEliteCount(due):1;
    let placed=0;for(let k=0;k<count;k++)if(spawn(s,"elite",longRun?{finalElite:false,hp,enrageAt:Math.round(hp*ENRAGE.ratio),enraged:false,...(eliteSkin(s.missionId,false)?{skin:eliteSkin(s.missionId,false)}:{})}:{finalElite:false,hp:100+due/3}))placed++;
    if(placed){s.eliteMilestones.push(due);event(s,placed>1?"ALERTE : "+placed+" élites détectées.":"ALERTE : élite intermédiaire détectée.");}}}
  }
  if(longRun)stepSurvivalSector(s);
  if(s.state==="upgrade"){finishChestStep(s);return;}
  // Armored adults turn deliberately rather than instantly tracking every bullet.
  for(const e of s.enemies)if(e.type==="ori_slag_bulwark"&&!e.debrisWindup&&s.tick%15===0)
    e.facingAngle=Math.atan2(p.y-e.y,p.x-e.x);
  syncFlareOrbits(s,point=>floor(s.grid,point.x,point.y)&&clearLine(s.grid,p,point));
  if (!station) fireWeapon(s,s.weaponId,p,s.evolved,!!input.reload);
  for(const item of s.supportWeapons)fireWeapon(s,item.weaponId,item,item.evolved);
  for(const item of montagesTenus(s))fireWeapon(s,item.weaponId,item,item.evolved); // armes montées : tirent sans occuper d'emplacement
  if(corrodeSentries(s,passiveRank(s,"passive_circuits"),(a,b)=>clearLine(s.grid,a,b)))event(s,"Une sentinelle a cédé sous l’acide.");
  s.sentries=s.sentries.filter(t=>t.ammo>0&&t.expires>s.tick);
  for (const turret of s.sentries) trackAndFireSentry(s, turret);
  const projectileCount=s.bullets.length;
  for(let bi=0;bi<projectileCount;bi++){const b=s.bullets[bi];if(b.life<=0)continue;const px=b.x,py=b.y;b.x+=b.vx/TICK;b.y+=b.vy/TICK;b.life--;
    if(b.kind==="grenade"){if(!floor(s.grid,b.x,b.y)){b.x=px;b.y=py;b.life=0;}if(s.enemies.some(e=>!e.dead&&dist(b,e)<e.r+3))b.life=0;if(b.life<=0)explode(s,b);continue;}
    if(!floor(s.grid,b.x,b.y)){signalField(s,"metal",px,py,Math.atan2(b.vy,b.vx));if(tryRicochet(s,b,px,py))continue;b.life=0;continue;}
    if(s.butin)butinImpact(s,b,event); // v1.43 : un projectile entame un casier sans être arrêté
    if(s.terrain)terrainImpact(s,b); // v1.44 : conduite percée, cuve allumée
    for(const e of s.enemies)if(!e.dead&&dist(b,e)<e.r+3&&!(b.hitIds||[]).includes(e.id)){signalField(s,e.type==="security_synth"?"metal":"acid",e.x,e.y,Math.atan2(b.vy,b.vx));hurtEnemy(s,e,b.damage,{x:e.x-b.vx,y:e.y-b.vy},b.sourceWeapon);if(b.kind==="fragment"&&e.dead&&s.stats)s.stats.explosive++;if(b.pierce>0){b.pierce--;b.hitIds.push(e.id);}else b.life=0;break;}
  }
  s.bullets=s.bullets.filter(b=>b.life>0);
  s.mines=s.mines.filter(m=>{if(s.tick>=m.until)return false;if(s.tick>=m.armAt&&s.enemies.some(e=>!e.dead&&dist(m,e)<35+e.r&&clearLine(s.grid,m,e))){if(floor(s.grid,m.x,m.y))explode(s,m);return false;}return true;});
  s.strikes=s.strikes.filter(m=>{if(s.tick<m.at)return true;if(floor(s.grid,m.x,m.y))explode(s,m);return false;});
  s.zones=s.zones.filter(z=>z.until>s.tick);
  let fireHits,orbitHits;
  for(const z of s.zones)if(s.tick>=z.nextTick){
    z.nextTick=s.tick+30;
    if(z.active===false)continue;
    for(const e of s.enemies)if(!e.dead&&dist(z,e)<=z.r+e.r&&clearLine(s.grid,z,e)){
      if(z.kind==="fire"){fireHits??=new Set();if(fireHits.has(e.id))continue;fireHits.add(e.id);}
      if(z.kind==="flare_orbit"){orbitHits??=new Set();if(orbitHits.has(e.id))continue;orbitHits.add(e.id);}
      hurtEnemy(s,e,z.damage,z,z.sourceWeapon);
    }
  }
  // Reserve the line of attack across the horde. Others keep chasing and can
  // still deal their usual contact damage while a jumper is aiming or airborne.
  // v1.25 : outils partagés des archétypes de la franchise (franchise-roster.mjs).
  const rosterCtx={clearLine:(a,b)=>clearLine(s.grid,a,b),damage:(n,e)=>contactDamage(s,e,n),move:(e,x,y)=>moveEnemy(s,e,x,y),kill:e=>kill(s,e),
    effect:(x,y,range,kind)=>{if(s.effects.length<300)s.effects.push({x,y,angle:0,range,half:Math.PI,until:s.tick+12,kind});},
    shoot:(e,q,dmg,kind)=>{if(s.enemyShots.length>=1500)return;const speed=kind==="spore"?160:260;s.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(q)*speed,vy:Math.sin(q)*speed,life:kind==="spore"?60:110,damage:dmg,...(kind==="acid"?{}:{kind})});},
    push:(e,amount)=>{const q=Math.atan2(p.y-e.y,p.x-e.x);move(s.grid,p,Math.cos(q)*amount,Math.sin(q)*amount);},
    spawnNear:(type,e,k)=>{const q=k*Math.PI+s.tick*.1,x=e.x+Math.cos(q)*(e.r+12),y=e.y+Math.sin(q)*(e.r+12);if(s.enemies.length<enemyCap(s.missionId)-1&&fits(s.grid,x,y,stats[type].r))addEnemy(s,type,x,y);}};
  let jumper = s.enemies.find(e => !e.dead && e.type==="hugger" &&
    (e.motion.phase==="coil" || e.motion.phase==="leap" || e.motion.phase==="attached"));
  // Hatching and spawners append contacts. Like the former snapshot array, this
  // fixed bound delays their first AI step until the next tick without copying N refs.
  const actingCount=s.enemies.length;
  for(let actingIndex=0;actingIndex<actingCount;actingIndex++){
    const e=s.enemies[actingIndex];
    if(e.dead)continue;
    const d=dist(e,p);
    const soundSteps=lureNav?.[cell(e.x,e.y,s.grid)] ?? -1;
    const investigates=soundSteps>=0 && soundSteps<=8 &&
      investigatesLure(e,d<=64 && clearLine(s.grid,e,p));
    if (investigates && e.type==="working_joe" && !e.motion.awake) {
      e.motion.awake=true;e.motion.phase="walk";
      signalField(s,"joeWake",e.x,e.y);
    }
    if (!investigates && e.type==="working_joe" && joeBlocksMovement(s,e,d,clearLine,(run,n)=>contactDamage(run,e,n))) continue;
    if (e.type==="queen" && queenAttack(s,e,true)) continue;
    if (e.type === "chestburster") {
      advanceChestburster(s,e);
      continue;
    }
    if(e.type==="egg"){if(d<100&&clearLine(s.grid,e,p)){e.hatch++;if(e.hatch>=EGG_HATCH_TICKS){const h=addEnemy(s,"hugger",e.x,e.y);if(h){e.dead=true;event(s,"Œuf ouvert.");}}}continue;}
    if((e.stunUntil??0)>s.tick)continue;
    if(isRoster(e.type)&&stepRoster(s,e,d,rosterCtx))continue;
    if ((e.type==="warrior" || e.type==="drone") && stepWarriorClaw(s,e,d)) continue;
    if(e.type==="hugger" && stepHuggerLunge(s,e,d,!jumper)){
      if(e.motion.phase==="coil" || e.motion.phase==="leap" || e.motion.phase==="attached") jumper=e;
      else if(jumper===e) jumper=undefined;
      continue;
    }
    if(e.type==="ori_pressure_hunter"){
      // A fixed-vector charge ONLY begins during a real salvage alarm.
      if(e.staggerUntil>s.tick)continue;
      if(e.chargeTicks>0){
        e.chargeTicks--;
        const ox=e.x,oy=e.y,amount=255/TICK;
        moveEnemy(s,e,Math.cos(e.chargeAngle)*amount,Math.sin(e.chargeAngle)*amount);
        if(Math.hypot(e.x-ox,e.y-oy)<amount*.3){e.chargeTicks=0;e.staggerUntil=s.tick+45;}
        if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
          contactDamage(s,e,Math.max(1,e.damage-p.armor));e.nextHit=s.tick+50;e.chargeTicks=0;e.staggerUntil=s.tick+45;
        }
        continue;
      }
      if(e.chargeWindup>0){if(--e.chargeWindup===0)e.chargeTicks=28;continue;}
      if(s.tick<s.alarmUntil&&d>80&&d<340&&s.tick>=e.chargeReady&&clearLine(s.grid,e,p)){
        e.chargeAngle=Math.atan2(p.y-e.y,p.x-e.x);e.chargeWindup=30;e.chargeReady=s.tick+180;
        continue;
      }
    }
    if(e.type==="ori_slag_bulwark"){
      if(e.debrisWindup>0){
        if(--e.debrisWindup===0){
          if(s.enemyShots.length<1500){
            const speed=190;
            s.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(e.debrisAngle)*speed,vy:Math.sin(e.debrisAngle)*speed,life:80,damage:10,kind:"scrap"});
          }
          e.debrisReady=s.tick+180;
        }
        continue;
      }
      if(d>88&&d<250&&s.tick>=e.debrisReady&&clearLine(s.grid,e,p)){
        e.debrisAngle=Math.atan2(p.y-e.y,p.x-e.x);e.debrisWindup=42;continue;
      }
    }
    if(e.type==="ori_coolant_stalker"){
      if(e.ambushTicks>0){
        const ox=e.x,oy=e.y,amount=170/TICK;
        e.ambushTicks--;moveEnemy(s,e,Math.cos(e.ambushAngle)*amount,Math.sin(e.ambushAngle)*amount);
        if(Math.hypot(e.x-ox,e.y-oy)<amount*.3)e.ambushTicks=0;
        if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
          contactDamage(s,e,Math.max(1,e.damage-p.armor));e.nextHit=s.tick+50;e.ambushTicks=0;
        }
        continue;
      }
      if(e.ambushWindup>0){if(--e.ambushWindup===0)e.ambushTicks=18;continue;}
      if(inCoolantBank(e.x,e.y,s)&&d>60&&d<215&&s.tick>=e.ambushReady&&clearLine(s.grid,e,p)){
        e.ambushAngle=Math.atan2(p.y-e.y,p.x-e.x);e.ambushWindup=24;e.ambushReady=s.tick+180;continue;
      }
    }
    if(e.type==="ori_chamber_guardian"){
      if(e.tailWindup>0){
        if(--e.tailWindup===0){
          const toward=Math.atan2(p.y-e.y,p.x-e.x);
          const delta=Math.atan2(Math.sin(toward-e.tailAngle),Math.cos(toward-e.tailAngle));
          if(d<80&&Math.abs(delta)<1.25&&clearLine(s.grid,e,p))
            contactDamage(s,e,Math.max(1,e.damage-p.armor));
          if(s.effects.length<300)s.effects.push({x:e.x,y:e.y,angle:e.tailAngle,range:75,half:1.25,until:s.tick+12,kind:"tail_sweep"});
        }
        continue;
      }
      if(s.enemies.some(x=>x.type==="egg"&&!x.dead)&&d<78&&s.tick>=e.tailReady&&clearLine(s.grid,e,p)){
        e.tailAngle=Math.atan2(p.y-e.y,p.x-e.x);e.tailWindup=26;e.tailReady=s.tick+165;continue;
      }
    }
    if(e.type==="ori_ash_guard"){
      if(e.ashWindup>0){
        if(--e.ashWindup===0){
          const toward=Math.atan2(p.y-e.y,p.x-e.x);
          const delta=Math.atan2(Math.sin(toward-e.ashAngle),Math.cos(toward-e.ashAngle));
          if(d<122&&Math.abs(delta)<1.15&&clearLine(s.grid,e,p))slowFor(s,40);
          if(s.effects.length<300)s.effects.push({x:e.x,y:e.y,range:105,angle:e.ashAngle,half:1.15,until:s.tick+14,kind:"ash_dust"});
          e.ashReady=s.tick+180;
        }
        continue;
      }
      if(inHeatZone(e.x,e.y,s)&&d<135&&s.tick>=e.ashReady&&clearLine(s.grid,e,p)){
        e.ashAngle=Math.atan2(p.y-e.y,p.x-e.x);e.ashWindup=32;continue;
      }
    }
    if(e.type==="ori_flood_warrior"){
      if(e.floodWindup>0){
        if(--e.floodWindup===0){
          const toward=Math.atan2(p.y-e.y,p.x-e.x);
          const delta=Math.atan2(Math.sin(toward-e.floodAngle),Math.cos(toward-e.floodAngle));
          if(d<90&&Math.abs(delta)<1.25&&clearLine(s.grid,e,p))
            contactDamage(s,e,Math.max(1,e.damage-p.armor));
          if(s.effects.length<300)s.effects.push({x:e.x,y:e.y,range:88,angle:e.floodAngle,half:1.25,until:s.tick+12,kind:"water_sweep"});
          e.floodReady=s.tick+175;
        }
        continue;
      }
      if(inFloodZone(e.x,e.y,s)&&d<100&&s.tick>=e.floodReady&&clearLine(s.grid,e,p)){
        e.floodAngle=Math.atan2(p.y-e.y,p.x-e.x);e.floodWindup=30;continue;
      }
    }
    if(e.type==="ori_drain_skimmer"){
      if(e.shoreTicks>0){
        const ox=e.x,oy=e.y,amount=188/TICK;
        e.shoreTicks--;moveEnemy(s,e,Math.cos(e.shoreAngle)*amount,Math.sin(e.shoreAngle)*amount);
        if(Math.hypot(e.x-ox,e.y-oy)<amount*.3)e.shoreTicks=0;
        if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
          contactDamage(s,e,Math.max(1,e.damage-p.armor));e.nextHit=s.tick+50;e.shoreTicks=0;
        }
        continue;
      }
      if(e.shoreWindup>0){if(--e.shoreWindup===0)e.shoreTicks=16;continue;}
      if(inFloodZone(e.x,e.y,s)&&d>50&&d<160&&s.tick>=e.shoreReady&&clearLine(s.grid,e,p)){
        e.shoreAngle=Math.atan2(p.y-e.y,p.x-e.x);e.shoreWindup=23;e.shoreReady=s.tick+170;continue;
      }
    }
    if(e.type==="ori_freight_runner"){
      if(e.freightTicks>0){
        const ox=e.x,oy=e.y,amount=232/TICK;
        e.freightTicks--;moveEnemy(s,e,Math.cos(e.freightAngle)*amount,Math.sin(e.freightAngle)*amount);
        if(Math.hypot(e.x-ox,e.y-oy)<amount*.3)e.freightTicks=0;
        if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
          contactDamage(s,e,Math.max(1,e.damage-p.armor));e.nextHit=s.tick+50;e.freightTicks=0;
        }
        continue;
      }
      if(e.freightWindup>0){if(--e.freightWindup===0)e.freightTicks=19;continue;}
      if(nearFreight(e.x,e.y,115,s)&&d>70&&d<255&&s.tick>=e.freightReady&&clearLine(s.grid,e,p)){
        e.freightAngle=Math.atan2(p.y-e.y,p.x-e.x);e.freightWindup=25;e.freightReady=s.tick+170;continue;
      }
    }
    if(e.type==="ori_duct_stalker"){
      if(e.ventTicks>0){advanceAnchoredRush(s,e,p,"ventTicks","ventAngle",165);continue;}
      if(e.ventWindup>0){
        if(--e.ventWindup===0){anchorPulse(s,e,"vent_debris",24);e.ventTicks=17;}
        continue;
      }
      if(nearAnchors(e,VENT_NODES,38)&&d>60&&d<245&&s.tick>=e.ventReady&&clearLine(s.grid,e,p)){
        e.ventAngle=Math.atan2(p.y-e.y,p.x-e.x);e.ventWindup=28;e.ventReady=s.tick+175;continue;
      }
    }
    if(e.type==="ori_conduit_lurker"){
      if(e.foldTicks>0){advanceAnchoredRush(s,e,p,"foldTicks","foldAngle",168);continue;}
      if(e.foldWindup>0){
        if(--e.foldWindup===0){anchorPulse(s,e,"vent_unfold",25);e.foldTicks=14;}
        continue;
      }
      if(nearAnchors(e,VENT_NODES,29)&&d>30&&d<140&&s.tick>=e.foldReady&&clearLine(s.grid,e,p)){
        e.foldAngle=Math.atan2(p.y-e.y,p.x-e.x);e.foldWindup=31;e.foldReady=s.tick+190;continue;
      }
    }
    if(e.type==="ori_tunnel_burster"){
      if(e.tremorTicks>0){advanceAnchoredRush(s,e,p,"tremorTicks","tremorAngle",188);continue;}
      if(e.tremorWindup>0){
        if(--e.tremorWindup===0){anchorPulse(s,e,"tunnel_debris",30);e.tremorTicks=20;}
        continue;
      }
      if(nearAnchors(e,TUNNEL_NODES,34)&&d>55&&d<205&&s.tick>=e.tremorReady&&clearLine(s.grid,e,p)){
        e.tremorAngle=Math.atan2(p.y-e.y,p.x-e.x);e.tremorWindup=35;e.tremorReady=s.tick+190;continue;
      }
    }
    if(e.type==="ori_scaffold_crawler"){
      if(e.scaffoldTicks>0){advanceAnchoredRush(s,e,p,"scaffoldTicks","scaffoldAngle",176);continue;}
      if(e.scaffoldWindup>0){
        if(--e.scaffoldWindup===0){anchorPulse(s,e,"scaffold_dust",26);e.scaffoldTicks=14;}
        continue;
      }
      if(nearAnchors(e,SCAFFOLD_POSTS,39)&&d>55&&d<200&&s.tick>=e.scaffoldReady&&clearLine(s.grid,e,p)){
        e.scaffoldAngle=Math.atan2(p.y-e.y,p.x-e.x);e.scaffoldWindup=29;e.scaffoldReady=s.tick+165;continue;
      }
    }
    if(e.type==="ori_rail_climber"){
      if(e.railTicks>0){advanceAnchoredRush(s,e,p,"railTicks","railAngle",170);continue;}
      if(e.railWindup>0){
        if(--e.railWindup===0){anchorPulse(s,e,"rail_drop",28);e.railTicks=15;}
        continue;
      }
      if(distanceToRail(e,RAIL_TRACKS[e.railIndex])<35&&d>45&&d<172&&
         s.tick>=e.railReady&&clearLine(s.grid,e,p)){
        e.railAngle=Math.atan2(p.y-e.y,p.x-e.x);e.railWindup=23;e.railReady=s.tick+200;continue;
      }
    }
    if(e.type==="ori_vacuum_stowaway"){
      if(e.hatchTicks>0){advanceAnchoredRush(s,e,p,"hatchTicks","hatchAngle",180);continue;}
      if(e.hatchWindup>0){
        if(--e.hatchWindup===0){anchorPulse(s,e,"hatch_breach",36);e.hatchTicks=20;}
        continue;
      }
      if(dist(e,HULL_HATCH)<45&&dist(p,HULL_HATCH)<225&&d>50&&
         s.tick<s.alarmUntil&&s.tick>=e.hatchReady&&clearLine(s.grid,e,p)){
        e.hatchAngle=Math.atan2(p.y-e.y,p.x-e.x);
        e.hatchWindup=40;e.hatchReady=s.tick+240;continue;
      }
    }
    if(e.type==="ori_thermal_scout"&&inHeatZone(p.x,p.y,s)){
      e.thermalMarkUntil=s.tick+100;
      if(s.tick>=e.thermalAlertReady){event(s,"Éclaireur attiré par les machines chaudes.");e.thermalAlertReady=s.tick+240;}
    }
    if(e.type==="ori_resin_worker"){
      if(e.resinWindup>0){
        if(--e.resinWindup===0){
          if(s.zones.length<300)s.zones.push({x:e.x,y:e.y,r:43,damage:0,until:s.tick+360,nextTick:s.tick+30,kind:"resin"});
          e.resinReady=s.tick+240;
        }
        continue;
      }
      if(d<190&&s.tick>=e.resinReady&&clearLine(s.grid,e,p)){e.resinWindup=35;continue;}
    }
    if(e.type==="ori_acid_ambusher"){
      if(e.windup>0){
        if(--e.windup===0&&clearLine(s.grid,e,p)&&s.enemyShots.length<1500){
          const speed=185;
          s.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(e.aimAngle)*speed,vy:Math.sin(e.aimAngle)*speed,life:110,damage:7,kind:"gland_acid"});
          e.spitReady=s.tick+170;
        }
        continue;
      }
      if(d>75&&d<290&&s.tick>=e.spitReady&&clearLine(s.grid,e,p)){
        e.windup=42;e.aimAngle=Math.atan2(p.y-e.y,p.x-e.x);continue;
      }
    }
    if(e.type==="spitter"||e.type==="security_synth"){
      if(e.windup>0){e.windup--;if(e.windup===0&&clearLine(s.grid,e,p)){const kinetic=e.type==="security_synth",speed=kinetic?270:210;s.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(e.aimAngle)*speed,vy:Math.sin(e.aimAngle)*speed,life:100,damage:kinetic?7:9,...(kinetic?{kind:"kinetic"}:{})});e.spitReady=s.tick+RANGED_SHOT_COOLDOWN;}continue;}
      if(d<300&&d>65&&clearLine(s.grid,e,p)){if(s.tick>=e.spitReady){e.windup=36;e.aimAngle=Math.atan2(p.y-e.y,p.x-e.x);}continue;}
    }
    let dest=investigates ? s.noisemaker.device : p;
    // Six anchored roles use actual traversable locations and never teleport.
    if(e.type==="ori_duct_stalker"&&d>75){
      if(nearAnchors(e,VENT_NODES,30)&&d>250)dest=e;
      else if(!nearAnchors(e,VENT_NODES,30)){
        const node=nearestOpenAnchor(s,e,VENT_NODES);
        if(node)dest=node;
      }
    }
    if(e.type==="ori_conduit_lurker"&&d>50){
      if(nearAnchors(e,VENT_NODES,25)){if(d>145)dest=e;}
      else{
        const node=nearestOpenAnchor(s,e,VENT_NODES);
        if(node)dest=node;
      }
    }
    if(e.type==="ori_tunnel_burster"&&d>75){
      if(nearAnchors(e,TUNNEL_NODES,30)&&d>205)dest=e;
      else if(!nearAnchors(e,TUNNEL_NODES,30)){
        const node=nearestOpenAnchor(s,e,TUNNEL_NODES);
        if(node)dest=node;
      }
    }
    if(e.type==="ori_scaffold_crawler"&&d>70){
      if(nearAnchors(e,SCAFFOLD_POSTS,32)&&d>200)dest=e;
      else if(!nearAnchors(e,SCAFFOLD_POSTS,32)){
        const node=nearestOpenAnchor(s,e,SCAFFOLD_POSTS);
        if(node)dest=node;
      }
    }
    if(e.type==="ori_rail_climber"){
      const track=RAIL_TRACKS[e.railIndex];
      let target=e.railTarget===0?track.from:track.to;
      if(dist(e,target)<18){e.railTarget=1-e.railTarget;target=e.railTarget===0?track.from:track.to;}
      if(pathClear(s.grid,e,target,e.r))dest=target;
    }
    if(e.type==="ori_vacuum_stowaway"&&d>85){
      if(dist(e,HULL_HATCH)<33&&s.tick>=s.alarmUntil)dest=e;
      else if(dist(e,HULL_HATCH)>=33&&pathClear(s.grid,e,HULL_HATCH,e.r))dest=HULL_HATCH;
    }
    // Avoid fabricated thermal sensors: the scout responds to known plant heat zones.
    if(e.type==="ori_thermal_scout"&&e.thermalMarkUntil<=s.tick&&d>180){
      const sites=HEAT_ZONES.map(centerArea).filter(z=>pathClear(s.grid,e,z,e.r));
      sites.sort((a,b)=>dist(e,a)-dist(e,b));
      if(sites.length)dest=sites[0];
    }
    if(e.type==="ori_ash_guard"&&d>145){
      if(inHeatZone(e.x,e.y,s))dest=e;
      else{
        const sites=HEAT_ZONES.map(centerArea).filter(z=>pathClear(s.grid,e,z,e.r));
        sites.sort((a,b)=>dist(e,a)-dist(e,b));if(sites.length)dest=sites[0];
      }
    }
    if(e.type==="ori_flood_warrior"&&d>145){
      if(inFloodZone(e.x,e.y,s))dest=e;
      else{
        const sites=FLOODED_ZONES.map(centerArea).filter(z=>pathClear(s.grid,e,z,e.r));
        sites.sort((a,b)=>dist(e,a)-dist(e,b));if(sites.length)dest=sites[0];
      }
    }
    if(e.type==="ori_freight_runner"&&!nearFreight(e.x,e.y,115,s)&&d>160){
      const sites=FREIGHT_STACKS.map(freightApproach).filter(z=>pathClear(s.grid,e,z,e.r));
      sites.sort((a,b)=>dist(e,a)-dist(e,b));if(sites.length)dest=sites[0];
    }
    // Industrial ecology: wet pads favor brine locomotion, dry decks slow it.
    if(e.type==="ori_brine_runner"&&inFloodZone(e.x,e.y,s)&&d>45&&d<195){
      const vx=p.x-e.x,vy=p.y-e.y,len=Math.max(1,Math.hypot(vx,vy));
      const side=e.id%2===0?37:-37;
      const flanked={x:p.x-vy/len*side,y:p.y+vx/len*side};
      if(pathClear(s.grid,e,flanked,e.r))dest=flanked;
    }
    // Vapor is an environmental line-of-sight obstacle for automatic targeting,
    // never a permanent biological invisibility ability.
    if(e.type==="ori_coolant_stalker"&&d>205&&!inCoolantBank(e.x,e.y,s)){
      const banks=COOLANT_BANKS.map(centerArea).filter(z=>pathClear(s.grid,e,z,e.r));
      banks.sort((a,b)=>dist(e,a)-dist(e,b));
      if(banks.length)dest=banks[0];
    }
    // Guardian occupies the gap between a living egg and the approaching player.
    if(e.type==="ori_chamber_guardian"){
      const eggs=s.enemies.filter(x=>x.type==="egg"&&!x.dead);
      eggs.sort((a,b)=>dist(e,a)-dist(e,b));
      if(eggs.length&&dist(p,eggs[0])>90){
        const egg=eggs[0],vx=p.x-egg.x,vy=p.y-egg.y,len=Math.max(1,Math.hypot(vx,vy));
        const intercept={x:egg.x+vx/len*42,y:egg.y+vy/len*42};
        if(pathClear(s.grid,e,intercept,e.r))dest=intercept;
      }
    }
    // Pack individuals try different approach lanes; each remains an independent hitbox.
    if(e.type==="ori_hatchling_cluster"&&d>55&&d<200){
      const siblings=s.enemies.filter(x=>x.type===e.type&&!x.dead&&x.groupId===e.groupId);
      if(siblings.length>=2){
        const flankSide=Math.max(-1,Math.min(1,e.id-e.groupId-1));
        const dx=p.x-e.x,dy=p.y-e.y,len=Math.max(1,Math.hypot(dx,dy));
        const sideDest={x:p.x-dy/len*flankSide*36,y:p.y+dx/len*flankSide*36};
        if(pathClear(s.grid,e,sideDest,e.r))dest=sideDest;
      }
    }
    // This original sentinel protects a live egg while the Marine remains outside its defensive range.
    if(e.type==="ori_hive_sentinel"){
      const eggs=s.enemies.filter(x=>x.type==="egg"&&!x.dead);
      if(eggs.length){
        eggs.sort((a,b)=>dist(e,a)-dist(e,b));
        const egg=eggs[0];
        if(dist(e,egg)>46&&dist(p,egg)>100&&pathClear(s.grid,e,egg,e.r))dest=egg;
      }
    }
    if(closedBulkhead&&e.type==="warrior"&&pressingDoor(s,e,bulkheadDefs,bulkheadVisible)&&!clearLine(s.grid,e,dest))dest=e;
    if(s.pnj){const lure=lot3PnjLure(s,e);if(lure&&pathClear(s.grid,e,lure,e.r))dest=lure;} // PNJ vulnérable : une part des ennemis proches le vise
    if(!pathClear(s.grid,e,dest,e.r)){
      const i=cell(e.x,e.y,s.grid),COLS=colonnesDe(s.grid);
      let nav=investigates?lureNav:e.r>16?s.navLarge:s.nav;
      if(closedBulkhead&&!investigates&&e.type==="warrior"&&nav[i]<0)nav=doorApproachField(s,e,bulkheadDefs,field)??nav;
      if(s.terrain&&!investigates&&nav[i]<0)nav=terrainApproche(s)??nav; // v1.44 : vers la porte scellée
      const here=center(i%COLS,Math.floor(i/COLS));
      const valid=adjacent(i,COLS,s.grid.length).filter(n=>n>=0&&nav[n]>=0&&(nav[i]<0||nav[n]<nav[i]));
      valid.sort((a,b)=>nav[a]-nav[b]);
      dest=e;
      // Prefer a forward traversable waypoint; only recenter if no forward step is safe.
      // Recentering unconditionally would oscillate before the actor crosses a tile boundary.
      for(const n of valid){const c=center(n%COLS,Math.floor(n/COLS));if(pathClear(s.grid,e,c,e.r)){dest=c;break;}}
      if(dest===e&&nav[i]>=0&&dist(e,here)>2&&pathClear(s.grid,e,here,e.r))dest=here;
    }
    const oldX=e.x, oldY=e.y;
    const l=dist(e,dest);
    if(l>2){const rawSpeed=e.type==="ori_brine_runner"?(inFloodZone(e.x,e.y,s)?138:54):
        e.type==="ori_drain_skimmer"?(inFloodZone(e.x,e.y,s)?126:51):
        e.type==="ori_flood_warrior"?(inFloodZone(e.x,e.y,s)?50:38):
        e.type==="ori_thermal_scout"&&e.thermalMarkUntil>s.tick?e.speed*1.35:e.speed;
      const amount=Math.min(l,rawSpeed*heroEnemySpeedFactor(s,e)/TICK);moveEnemy(s,e,(dest.x-e.x)/l*amount,(dest.y-e.y)/l*amount);}
    if (e.type==="queen") {
      if (e.x!==oldX || e.y!==oldY) {
        s.queen.heading=Math.atan2(e.y-oldY,e.x-oldX);
        s.queen.stride=(s.queen.stride+Math.hypot(e.x-oldX,e.y-oldY))%48;
      }
      continue;
    }
    if (e.type==="working_joe") {
      const dx=e.x-oldX,dy=e.y-oldY;
      if (dx || dy) {
        e.motion.stride=(e.motion.stride+Math.hypot(dx,dy))%40;
        e.motion.heading=Math.atan2(dy,dx);
      }
      continue;
    }
    if ((e.type==="spitter" || e.type==="security_synth") && (e.x !== oldX || e.y !== oldY)) {
      const dx = e.x - oldX, dy = e.y - oldY;
      e.motion.heading = Math.atan2(dy,dx);
      e.motion.stride = (e.motion.stride + Math.hypot(dx,dy)) % SPITTER_STRIDE;
      e.motion.lastStep = s.tick;
    }
    if (e.type==="warrior" || e.type==="drone") {
      const vx = e.x-oldX, vy = e.y-oldY;
      e.motion.stride = (e.motion.stride + Math.hypot(vx,vy)) % WARRIOR.strideLength;
      if (vx || vy) {
        e.motion.heading = Math.atan2(vy,vx);
        e.motion.facing = warriorDirection(e.motion.heading);
      }
      continue;
    }
    if(e.type==="hugger"){
      if (e.x!==oldX || e.y!==oldY) {
        e.motion.phase="crawl";
        e.motion.heading=Math.atan2(e.y-oldY,e.x-oldX);
        e.motion.stride=(e.motion.stride+1)%HUGGER_MOTION.strideTicks;
      } else e.motion.phase="alert";
      if(eggDrill)continue;
    }
    if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
      contactDamage(s,e,Math.max(1,e.damage-p.armor));e.nextHit=s.tick+50;if(e.type==="hugger")slowFor(s,60);
    }
  }
  if (isQueenSite(s.missionId)) {
    const body=queenBody(s);
    if (body) {
      const separation=dist(p,body), overlap=p.r+NEST.queenRadius-separation;
      if (overlap>0) {
        const bearing=separation ? Math.atan2(p.y-body.y,p.x-body.x) : s.queen.heading+Math.PI;
        move(s.grid,p,Math.cos(bearing)*overlap,Math.sin(bearing)*overlap);
      }
    }
  }
  if(s.chests.length)rearmChests(s);
  const grabbed=attachedHugger(s);if(grabbed){grabbed.x=p.x;grabbed.y=p.y;}
  syncFlareOrbits(s,point=>floor(s.grid,point.x,point.y)&&clearLine(s.grid,p,point));
  s.enemies=s.enemies.filter(e=>!e.dead);syncCounterfire(s);
  finishSensorTick(s);
  const pressure=stepDoorPressure(s,bulkheadDefs,bulkheadVisible);
  if(pressure.some(e=>e.kind==="opened"))restoreGrid(s);
  for(const {kind,door} of pressure){
    const c=doorCenter(door);
    signalField(s,kind==="opened"?"door":"metal",c.x,c.y);
    event(s,kind==="opened"?"Un Guerrier a forcé le sas.":"Le sas cède : rupture imminente !");
  }
  for(const b of s.enemyShots){
    b.x+=b.vx/TICK;b.y+=b.vy/TICK;b.life--;
    if(!floor(s.grid,b.x,b.y)){b.life=0;continue;}
    const acidic=isAcidShot(b);
    if(dist(p,b)<p.r+5){const lost=acidic&&acidShieldActive(s)?0:damage(s,b.damage,acidic?"acidShot":"shot");b.life=0;if(acidic)recordAcidTaken(s,lost);}
    if(b.life===0&&acidic&&s.acid.length<12000)s.acid.push({x:b.x,y:b.y,r:16,until:s.tick+120});
  }
  s.enemyShots=s.enemyShots.filter(b=>b.life>0);
  s.effects=s.effects.filter(e=>e.until>s.tick);
  s.acid=s.acid.filter(a=>a.until>s.tick);
  const regeneration=heroRegen(s)+recoveryPerTick(s);if(regeneration>0&&p.hp>0)healPlayer(s,regeneration);
  if(s.tick%20===0&&!heroAcidImmune(s)&&!acidShieldActive(s)&&s.acid.some(a=>dist(a,p)<a.r+p.r&&clearLine(s.grid,a,p))){
    recordAcidTaken(s,damage(s,Math.max(1,3-Math.floor(passiveRank(s,"passive_filter")/2)),"acid"));
  }
  if(s.butin)survieV143Step(s,{event,heal:healPlayer,hurt:hurtEnemy,clearLine,sync:syncCounterfire}); // v1.43 : ramassages, mitraillage, onde de purge
  if(s.genre2)genre2Step(s,{event,clearLine,passif:raisePassive,passifs:s=>[WEAPON_DEFS[s.weaponId].passive,"passive_armor"]}); // v1.43, second lot : lieux nommés, largage, purge courte
  if(s.terrain)terrainStep(s,input,{event,hurt:hurtEnemy,blesser:(n,source)=>damage(s,n,source),acide:n=>{if(!heroAcidImmune(s)&&!acidShieldActive(s))recordAcidTaken(s,damage(s,n,"acid"));},pousser:(e,x,y)=>move(s.grid,e,x,y),clearLine,sync:syncCounterfire,tirer:trackAndFireSentry}); // v1.44 : terrain utilisable
  if(s.quartiers)quartiersStep(s,{event,clearLine,restoreGrid,addEnemy}); // v1.44 : ouverture des quartiers
  if(s.drops.length)collectSamples(s,SAMPLE.reach*(1+permanentBonus(s,"magnet"))*pickupFactor(s),longRun,TICK,clearLine);
  if(s.state==="dead"){finishDeadStep(s);return;}
  stepSasDefense(s,bulkheadDefs,(a,b)=>clearLine(s.grid,a,b));
  if(input.interact && survival){if(!s.terminal.activated&&dist(p,s.terminal)<48&&clearLine(s.grid,p,s.terminal)){s.terminal.activated=true;recordNoisyObjective(s,'relay');signalField(s,"radio",s.terminal.x,s.terminal.y);event(s,"Relais activé.");}else if(!interactCache(s))evolve(s);}
  else if(input.interact&&isQueenSite(s.missionId))evolve(s);
  const extraction=usesExtractionHold(s.missionId)?stepExtractionHold(s,canExtract(s),input.interact):null;
  if(s.pendingChest)return;
  if(extraction==="started")event(s,"Extraction engagée : restez 30 secondes dans le pad.");
  if(extraction==="cancelled")event(s,"Extraction interrompue : retournez dans le pad et relancez-la.");
  if(extraction==="complete"||(!usesExtractionHold(s.missionId)&&canExtract(s)&&dist(p,s.exit)<40&&input.interact)){releaseHuggerGrab(s);lot3PnjExtract(s,event);s.state="won";signalField(s,"extract",s.exit.x,s.exit.y);event(s,"Extraction réussie.");return;}
  // v1.26 : un coffre qui ouvre un choix d'évolution ce tick-ci passe avant ; la montée de niveau suit au tick suivant.
  if(s.genre2)genre2Choix(s,upgradeOffers,event); // v1.43, second lot : la caisse du largage ouvre un choix de trois améliorations
  if(s.state!=="upgrade"&&p.xp>=xpNeeded(s)){p.xp-=xpNeeded(s);p.level++;
    s.offers=upgradeOffers(s);
    signalField(s,"rankUp",p.x,p.y);
    s.state="upgrade";}
}
export function snapshot(s){return JSON.stringify({tick:s.tick,rng:s.rng,p:s.p,enemies:s.enemies,bullets:s.bullets,drops:s.drops,acid:s.acid,state:s.state,kills:s.kills,bossSpawned:s.bossSpawned,bossDefeated:s.bossDefeated,sentries:s.sentries,deployReady:s.deployReady,chests:s.chests,chestRewards:s.chestRewards,pendingChest:s.pendingChest,evolved:s.evolved,terminal:s.terminal,doors:s.doors,doorPressure:s.doorPressure,sasDefense:s.sasDefense,extractionHold:s.extractionHold,weaponId:s.weaponId,specialization:s.specialization,enemyShots:s.enemyShots,effects:s.effects,supportWeapons:s.supportWeapons,extraPassives:s.extraPassives,zones:s.zones,mines:s.mines,strikes:s.strikes,radarUntil:s.radarUntil,radarRange:s.radarRange,acidShieldUntil:s.acidShieldUntil,eliteMilestones:s.eliteMilestones,missionId:s.missionId,difficulty:s.difficulty,crewId:s.crewId,passiveState:s.passiveState,station:s.station,noisemaker:s.noisemaker,fieldCase:s.fieldCase,requisitionRefresh:s.requisitionRefresh,levelTools:s.levelTools,meta:s.meta,stats:s.stats,operationStats:s.operationStats,rules:s.rules,alertState:s.alertState,chamber:s.chamber,betty:s.betty,queen:s.queen,containment:s.containment,warriorDrill:s.warriorDrill,drillWave:s.drillWave,archiveRemains:s.archiveRemains,warriorRemains:s.warriorRemains,cacheTerminals:s.cacheTerminals,alarmUntil:s.alarmUntil});}
