import {validAimLock,smartgunTargetCount} from "./tactical-targeting.mjs";
import {validMissionView} from "./mission-projection.mjs";
import {newAlertState,validAlertState,supportsDynamicAlert,initialAlert,validEnemyBirthAlert} from "./dynamic-alert.mjs";
import {newChestRewards,validChestRewards} from "./chest-choice.mjs";
import {DEPLOYMENTS,SENTRY_CHANNELS,sentryCapacity} from "./deployment-evolutions.mjs";
import {UTILITY_EVOLUTIONS,validAcidShield,hasEvolvedUtility} from "./utility-evolutions.mjs";
import {HUNT,isHunt} from "./hunt.mjs";
import {newSasDefense,validSasDefense,defendingSas} from "./success-stats.mjs";
import {validCounterfire} from "./counterfire.mjs";
import {EVOLUTION_LIMITS} from "./weapon-evolutions.mjs";
import {ENDLESS,isEndless} from "./endless.mjs";
import {EXTRACTION_HOLD,usesExtractionHold,validExtractionHold,insideExtractionPad} from "./extraction-hold.mjs";
import {usesDoorPressure,newDoorPressure,validDoorPressure} from "./door-pressure.mjs";
import {sceneOf,canExtract,clearLine,automaticChestContact} from "./core.mjs";
// Versioned local save. Never stores API credentials or external assets.
import {WARRIOR_REMAINS,ARCHIVE_REMAINS,COLS,ROWS,weaponDefinition,SPITTER_STRIDE,initialSpitterMotion,WARRIOR,WARRIOR_DIRECTIONS,warriorDirection,initialWarriorMotion,CONTAINMENT,HUGGER_MOTION,initialHuggerMotion,create,restoreGrid,fits,floor,DOOR_DEFS,WEAPON_DEFS,ENEMY_CAP,SLOT_CAP,PASSIVE_IDS,passiveSlots,passiveRank,ELITE_TIMES,TICK,TILE,MISSION_DEFS,CACHE_DEFS,FREIGHT_STACKS,RAIL_TRACKS,rebuildNav} from "./core.mjs";
import {QUEEN_MISSION,QUEEN_OPERATION,isQueenSite,OPERATION,queenDefenseTicks,queenEscapeTicks,NEST} from "./queen-site.mjs";
import {SEEGSON_MISSION,BATON,STATION,SEEGSON_UPGRADES,joeWindup} from "./seegson-contract.mjs";
import {carriesFieldCase,newFieldCase,validFieldCase,fieldCaseOffer} from "./field-case.mjs";
import {carriesNoisemaker,noisemakerKit,lureFlight,lureDuration,reinforcedDuration,lureCapacity} from "./noisemaker.mjs";
import {crewAllowed} from "./smartgun-crew.mjs";
// v1.25 : armes perforantes de la franchise (goujon évolué : 3 + 2 cibles traversées).
const PIERCE_MAX=5;
import {ALL_ROSTER_IDS as ROSTER_IDS,ROSTER_STATS,ROSTER_LIMITS,isRoster,isFilmSurvival} from "./franchise-roster.mjs";
import {FACTION_IDS} from "./archetypes-v142.mjs";
import {LOT2_CASTE_IDS} from "./contenu-lot2-v142.mjs";
import {montagesValides} from "./montages-v143.mjs";
import {LOT3_CASTE_IDS,lot3PnjContract,lot3PnjAbsent,lot3PnjValid} from "./contenu-lot3-v142.mjs";
import {LOT4_CASTE_IDS,lot4PosteContract,lot4PosteAbsent,lot4PosteValid} from "./contenu-lot4-v143.mjs";
import {V148_IDS,isV148Titan,v148StateValid} from "./contenu-v148.mjs";
import {V155_IDS,v155StateValid} from "./contenu-v155.mjs";
import {V156_IDS,v156StateValid} from "./contenu-v156.mjs";
import {V160_IDS,v160StateValid} from "./contenu-v160.mjs";
import {v143Valide} from "./survie-evenements-v143.mjs";
import {survieV143Valide,survieV143Reprise} from "./survie-butin-v143.mjs";
import {genre2Valide} from "./survie-genre2-v143.mjs";import {retourneeValide} from "./carte-retournee-v144.mjs";
import {terrainValide} from "./terrain-v144.mjs";
import {grilleDe} from "./grille-v144.mjs";import {quartiersValide} from "./quartiers-v144.mjs";
// Types d'ennemis éliminés gardés dans les statistiques : les 40 d'avant la franchise, plus tout le registre
// (v1.25, castes, factions et second lot v1.42). L'ancienne borne de 40 refusait toute partie longue des Archives.
const KIND_LIMIT=40+ROSTER_IDS.length+FACTION_IDS.length+LOT2_CASTE_IDS.length+LOT3_CASTE_IDS.length+LOT4_CASTE_IDS.length+V148_IDS.length+V155_IDS.length+V156_IDS.length+V160_IDS.length;
import {crewAllowedIn,weaponAllowedIn} from "./survival.mjs";
import {heroState,validHeroState} from "./heroes.mjs";
import {SURVIVAL_MISSION,SURVIVAL_ELITE_TIMES,AMBUSH,CRATE,isSurvival,survivalEliteTimes} from "./survival.mjs";
import {validSector} from "./survival-sector.mjs";
import {planOfSector} from "./film-sectors.mjs";
import {validChamber} from "./queen-chamber.mjs";
import {BETTY_MISSION,BETTY} from "./betty.mjs";
import {validClosedState} from "./cartes-fermees-v142.mjs";
import {layout,eligibleEvolutions,chestChoiceOptions,chestRewardOptions,canUseChestCredits,buildAtMaximum,enemyCap,levelTools,banishable,ARC_FLIGHT_MAX,ARC_BLAST_MAX} from "./core.mjs";
import {META_MISSIONS,META_CAPS,emptyMeta,validRunMeta} from "./meta.mjs";
import {emptyRules,validRules,rulesAllowKit} from "./rules.mjs";
import {isOperation,newOperationStats,validOperationStats} from "./operation-stats.mjs";
import {DEFAULT_DIFFICULTY,difficultyDefinition,difficultySupported,difficultyEliteTimes,permanentCount} from "./difficulty.mjs";
import {initialPassiveState,validPassiveState,enduranceBonus,awarenessTicks,generalRank} from "./passives.mjs";
import {weaponMagazine} from "./core.mjs";
import {validFatalHit} from "./survival-report.mjs";
import {ACCESS_VERSION,LEGACY_ACCESS_VERSION} from "./progression.mjs";
export const SAVE_KEY="aliens-survivor-prototype-v1";
const VERSION=5,LAYOUT_REVISION=2,MAX_CHARS=2000000;
const omitted=new Set(["grid","nav","navLarge","navOrigin"]);
function plain(s){return Object.fromEntries(Object.entries(s).filter(([k])=>!omitted.has(k)));}
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const finite=v=>typeof v==="number"&&Number.isFinite(v);
const integer=v=>Number.isSafeInteger(v)&&v>=0;
function require(ok,message){if(!ok)throw new Error("Sauvegarde invalide : "+message);}
function point(v){return record(v)&&finite(v.x)&&finite(v.y);}
let largeur=COLS,hauteur=ROWS; // v1.44 : taille de la grille de la sauvegarde en cours de contrôle (128 × 88 avec les quartiers)
const lootPoint=v=>point(v)&&v.x>=0&&v.x<largeur*TILE&&v.y>=0&&v.y<hauteur*TILE;
// Legacy saves can contain actors inside the two new cargo-blocker footprints.
const overlapsFreight=(e,r)=>FREIGHT_STACKS.some(z=>
  e.x+r>z.x*TILE&&e.x-r<(z.x+z.w)*TILE&&
  e.y+r>z.y*TILE&&e.y-r<(z.y+z.h)*TILE);
function migrateLegacyCargo(s,e,r){
  if(!point(e)||!finite(r)||r<=0||fits(s.grid,e.x,e.y,r)||!overlapsFreight(e,r))return false;
  const cx=Math.floor(e.x/TILE),cy=Math.floor(e.y/TILE);
  let nearest=null,best=Infinity;
  for(let ring=0;ring<=7;ring++){
    for(let dx=-ring;dx<=ring;dx++)for(let dy=-ring;dy<=ring;dy++){
      if(Math.max(Math.abs(dx),Math.abs(dy))!==ring)continue;
      const x=(cx+dx+.5)*TILE,y=(cy+dy+.5)*TILE;
      if(!fits(s.grid,x,y,r))continue;
      const score=Math.hypot(x-e.x,y-e.y);
      if(score<best){nearest={x,y};best=score;}
    }
    if(nearest)break;
  }
  require(Boolean(nearest),"nouveau conteneur sans position de reprise");
  Object.assign(e,nearest);return true;
}
function validateTree(v,depth=0){require(depth<10,"profondeur");if(typeof v==="number")require(finite(v),"nombre");else if(Array.isArray(v)){require(v.length<=12000,"tableau trop grand");for(const x of v)validateTree(x,depth+1);}else if(record(v)){for(const [k,x] of Object.entries(v)){require(!["__proto__","constructor","prototype"].includes(k),"clé interdite");validateTree(x,depth+1);}}else require(v===null||typeof v==="boolean"||typeof v==="string","type");}
export function serializeRun(s){
  return JSON.stringify({schemaVersion:VERSION,layoutRevision:LAYOUT_REVISION,run:plain(s)});
}
export function restoreRun(raw){
  require(typeof raw==="string"&&raw.length<=MAX_CHARS,"taille");
  let doc;try{doc=JSON.parse(raw);}catch{throw new Error("Sauvegarde illisible.");}
  require(record(doc)&&[1,2,3,4,VERSION].includes(doc.schemaVersion)&&record(doc.run),"version");
  validateTree(doc);
  const oldLayout=!Object.hasOwn(doc,"layoutRevision");
  require(oldLayout||doc.layoutRevision===LAYOUT_REVISION,"version du plan");
  const d=doc.run;
  const savedView = d.viewProjection;
  if (Object.hasOwn(d,"viewProjection")) require(validMissionView(savedView),"vue de mission");
  delete d.viewProjection; // presentation metadata is not a simulation field
  const legacyAlert=!Object.hasOwn(d,"alertState");
  // Provenance of the deployment, retained across re-saves. Only the application uses it
  // for legacy continuation; decoding and simulation never depend on a local profile.
  if(!Object.hasOwn(d,"accessVersion"))d.accessVersion=LEGACY_ACCESS_VERSION;
  require([LEGACY_ACCESS_VERSION,ACCESS_VERSION].includes(d.accessVersion),"version des accès");
  const legacyPassives=!Object.hasOwn(d,"passiveState");
  if(doc.schemaVersion===1){for(const k of ["weaponId","specialization","enemyShots","effects"])require(!Object.hasOwn(d,k),"version 1");Object.assign(d,{weaponId:"weapon_m41a",specialization:0,enemyShots:[],effects:[]});}
  if(doc.schemaVersion<3){for(const k of ["supportWeapons","extraPassives","zones"])require(!Object.hasOwn(d,k),"ancienne version");Object.assign(d,{supportWeapons:[],extraPassives:{},zones:[]});}
  if(doc.schemaVersion<4){for(const k of ["mines","strikes","radarUntil","radarRange","eliteMilestones"])require(!Object.hasOwn(d,k),"ancienne version");Object.assign(d,{mines:[],strikes:[],radarUntil:0,radarRange:0,eliteMilestones:ELITE_TIMES.filter(t=>t*TICK<=d.tick)});}
  if(doc.schemaVersion<5){
    for(const k of ["missionId","cacheTerminals","alarmUntil"])require(!Object.hasOwn(d,k),"ancienne mission");
    Object.assign(d,{missionId:"mission_extract",cacheTerminals:CACHE_DEFS.map(c=>({...c,claimed:false})),alarmUntil:0});
  }
  const station=d.missionId===SEEGSON_MISSION;
  require((Object.hasOwn(WEAPON_DEFS,d.weaponId) || (station && d.weaponId===BATON))&&integer(d.specialization)&&d.specialization<=5,"arme");
  require(typeof d.missionId==="string"&&Object.hasOwn(MISSION_DEFS,d.missionId),"contrat");
  if(!Object.hasOwn(d,"difficulty"))d.difficulty=DEFAULT_DIFFICULTY;
  require(typeof d.difficulty==="string"&&Object.hasOwn(difficultyDefinition(d.difficulty)??{},"id")&&
    (difficultySupported(d.missionId)||d.difficulty===DEFAULT_DIFFICULTY),"difficulté");
  if (d.missionId === "mission_sentry_drill") {
    require(integer(d.drillWave) && d.drillWave <= 2, "vagues de défense");
  }
  const fixedStarter = MISSION_DEFS[d.missionId].starter;
  require(!fixedStarter || d.weaponId === fixedStarter, "arme du contrat");
  if (!Object.hasOwn(d,"crewId")) d.crewId="marine";
  require(typeof d.crewId==="string" && crewAllowed(d.crewId,d.weaponId) && crewAllowedIn(d.missionId,d.crewId) && weaponAllowedIn(d.missionId,d.weaponId),"opérateur");
  if (carriesFieldCase(d.missionId)) {
    if (!Object.hasOwn(d,"fieldCase")) d.fieldCase=newFieldCase();
    if (!Object.hasOwn(d,"requisitionRefresh")) d.requisitionRefresh=true;
    require(typeof d.requisitionRefresh==="boolean","renouvellement des réquisitions");
    // v1.23: permanent requisitions (bible 22), run stats, « Écarter » / « Passer ». Older saves: no requisition, base allowance.
    if (!Object.hasOwn(d,"meta")) d.meta=emptyMeta();
    require(validRunMeta(d.meta) && (META_MISSIONS.has(d.missionId) || Object.values(d.meta).every(v=>v===0)),"réquisitions permanentes");
    if (!Object.hasOwn(d,"stats")) d.stats={tier:0,elites:0,eggs:0};
    if (record(d.stats) && !Object.hasOwn(d.stats,"kinds")) d.stats.kinds=[];
    // v1.26 : compteurs de déblocage ; une partie plus ancienne repart de zéro.
    if (record(d.stats)) for (const k of ["explosive","healed","crates","acid"]) if (!Object.hasOwn(d.stats,k)) d.stats[k]=0;
    if (record(d.stats) && !Object.hasOwn(d.stats,"burnedEggs")) d.stats.burnedEggs=0;
    require(record(d.stats)&&Object.keys(d.stats).sort().join()==="acid,burnedEggs,crates,eggs,elites,explosive,healed,kinds,tier"&&integer(d.stats.tier)&&integer(d.stats.elites)&&integer(d.stats.eggs)&&integer(d.stats.burnedEggs)&&d.stats.burnedEggs<=d.stats.eggs
      &&["explosive","crates"].every(k=>integer(d.stats[k]))&&["healed","acid"].every(k=>finite(d.stats[k])&&d.stats[k]>=0&&d.stats[k]<=Number.MAX_SAFE_INTEGER)&&d.stats.explosive<=d.kills
      &&d.stats.elites+d.stats.eggs<=d.kills&&Array.isArray(d.stats.kinds)&&d.stats.kinds.length<=KIND_LIMIT&&new Set(d.stats.kinds).size===d.stats.kinds.length
      &&d.stats.kinds.every(k=>typeof k==="string"&&k.length<=40),"statistiques de partie");
    // v1.24: directives, alert level, daily challenge. Older saves play without them.
    if (!Object.hasOwn(d,"rules")) d.rules=emptyRules();
    require(validRules(d.rules,d.missionId)&&rulesAllowKit(d.rules,d.weaponId,d.crewId)&&(!d.rules.daily||(d.difficulty===DEFAULT_DIFFICULTY&&Object.values(d.meta).every(v=>v===0))),"règles de partie");
    if (!Object.hasOwn(d,"levelTools")) d.levelTools=levelTools(d.meta,d.difficulty);
    const tools=d.levelTools;
    require(record(tools) && Object.keys(tools).sort().join()==="banish,banished,refresh"
      && integer(tools.banish) && integer(tools.refresh) && tools.refresh<=permanentCount(d.meta,"refresh",d.difficulty) && tools.refresh<=META_CAPS.refresh
      && Array.isArray(tools.banished) && tools.banished.length+tools.banish===1+permanentCount(d.meta,"banish",d.difficulty) && new Set(tools.banished).size===tools.banished.length
      && tools.banished.every(id=>typeof id==="string" && banishable(id) && !id.startsWith("rank:")),"cartes écartées");
  }
  if (carriesNoisemaker(d.missionId) && !Object.hasOwn(d,"noisemaker")) d.noisemaker=noisemakerKit();
  if (d.missionId==="mission_salvage" && !Object.hasOwn(d,"archiveRemains")) d.archiveRemains=[];
  // v1.27: older runs did not retain Warrior bodies. They resume without cosmetic history.
  if (!Object.hasOwn(d,"warriorRemains")) d.warriorRemains=[];
  // v1.21: hero ability state. Older saves start with the ability ready.
  if (!Object.hasOwn(d,"hero")) d.hero=heroState();
  // v1.22: Survie sector, conduit ambushes, common crates. A v1.21 Survie keeps the authored map.
  if (!Object.hasOwn(d,"sector")) d.sector=isSurvival(d.missionId) ? {modules:[],barricades:[]} : null;
  // v1.24: seeded Queen chamber (Operation). An older Operation keeps the fixed chamber.
  if (!Object.hasOwn(d,"chamber")) d.chamber=d.missionId==="mission_queen_operation" ? {modules:[],columns:[]} : null;
  if (!Object.hasOwn(d,"betty")) d.betty=null;
  if (!Object.hasOwn(d,"ventAlerts")) d.ventAlerts=[];
  if (!Object.hasOwn(d,"crates")) d.crates=[];
  if (!Object.hasOwn(d,"magnetUntil")) d.magnetUntil=0;
  if (isOperation(d.missionId)) {
    // Anciennes Opérations : l'historique de dégâts n'existait pas. La reprise reste jouable,
    // mais ne peut pas prouver le succès « sans acide », même si la fin est indemne.
    if (!Object.hasOwn(d,"operationStats")) d.operationStats=newOperationStats(false);
    require(validOperationStats(d.operationStats),"statistiques d'Opération");
  }
  // v1.77 : le M41A passe de 30 à 99 coups. Un ancien chargeur (30 à 32 selon les charges tactiques) garde sa part de remplissage ;
  // les contrôles stricts qui suivent valident ensuite la nouvelle capacité.
  for(const [id,slot] of [[d.weaponId,d.p],...[...(Array.isArray(d.supportWeapons)?d.supportWeapons:[]),...(Array.isArray(d.montages)?d.montages:[])].map(w=>[w?.weaponId,w])]){
    if(id!=="weapon_m41a"||!record(slot)||!integer(slot.ammo)||slot.ammo>slot.mag||![30,31,32].includes(slot.mag))continue;
    slot.ammo=Math.round(slot.ammo/slot.mag*(slot.mag+69));slot.mag+=69;
  }
  if(legacyPassives){
    // No general passives existed in v1.30. An unknown prehistory never grants immediate
    // recovery or another revival if a hand-edited legacy file contains the new perk.
    d.passiveState=initialPassiveState(d.tick,generalRank(d,"passive_second_wind")>0);
    require(record(d.p)&&d.p.mag===weaponDefinition(d.weaponId).mag&&integer(d.p.ammo)&&d.p.ammo<=d.p.mag,"ancien chargeur principal");
    d.p.mag=weaponMagazine(d,d.weaponId);
    for(const w of d.supportWeapons){
      require(record(w)&&Object.hasOwn(WEAPON_DEFS,w.weaponId)&&w.mag===WEAPON_DEFS[w.weaponId].mag&&integer(w.ammo)&&w.ammo<=w.mag,"ancien chargeur secondaire");
      w.mag=weaponMagazine(d,w.weaponId);
    }
  }
  require(validPassiveState(d.passiveState,d.tick),"état des passifs");
  // v1.31: no historical time is credited to a hold or a closed bulkhead.
  if(usesExtractionHold(d.missionId)&&!Object.hasOwn(d,"extractionHold"))d.extractionHold=-1;
  if(usesDoorPressure(d.missionId)&&!Object.hasOwn(d,"doorPressure"))d.doorPressure=newDoorPressure(DOOR_DEFS);
  if(usesDoorPressure(d.missionId)&&!Object.hasOwn(d,"sasDefense"))d.sasDefense=newSasDefense();
  if(!Object.hasOwn(d,"chestRewards"))d.chestRewards=newChestRewards();
  if(!Object.hasOwn(d,"acidShieldUntil"))d.acidShieldUntil=0;
  // No past relay/cache is inferred: old runs resume at their chosen initial alert.
  if(legacyAlert)d.alertState=newAlertState(d);
  require(validAcidShield(d),"protection anti-acide");
  if(!Object.hasOwn(d,"pendingChest"))d.pendingChest=d.state==="upgrade"&&Array.isArray(d.offers)&&d.offers.length&&d.offers.every(id=>typeof id==="string"&&id.startsWith("evolve:"))&&d.chests.length<100?{x:d.p.x,y:d.p.y,kind:"elite",type:"evolution",page:0}:null;
  require(validChestRewards(d.chestRewards,isEndless(d.missionId))&&(canUseChestCredits(d)||d.chestRewards.credits===0),"récompenses de coffres");
  if(isSurvival(d.missionId)){
    if(!Object.hasOwn(d,"fatalHit"))d.fatalHit=null;
    require(validFatalHit(d),"origine du dernier coup");
  }
  // Troisième lot : PNJ à secourir. Une sauvegarde antérieure reprend sans PNJ.
  if(lot3PnjContract(d.missionId)&&!d.rules?.daily&&!Object.hasOwn(d,"pnj"))d.pnj=lot3PnjAbsent();
  if(Object.hasOwn(d,"pnj"))require(lot3PnjValid(d.pnj,d.missionId,d),"PNJ");
  if(lot4PosteContract(d.missionId)&&!d.rules?.daily&&!Object.hasOwn(d,"poste"))d.poste=lot4PosteAbsent(); // quatrième lot : une sauvegarde antérieure reprend sans poste
  if(Object.hasOwn(d,"poste"))require(lot4PosteValid(d.poste,d.missionId,d),"poste de service");
  if(!Object.hasOwn(d,"v143"))d.v143=null;require(v143Valide(d),"événements v1.43"); // sauvegarde antérieure : sans événements ni ordres
  require(survieV143Valide(survieV143Reprise(d)),"butin ou purge de Survie"); // v1.43 : une ancienne sauvegarde reçoit un état vide
  if(!Object.hasOwn(d,"quartiers"))d.quartiers=null;require(quartiersValide(d),"quartiers v1.44");({COLS:largeur,ROWS:hauteur}=grilleDe(d)); // sauvegarde antérieure : ancien plan
  if(!Object.hasOwn(d,"genre2"))d.genre2=null;require(genre2Valide(d),"second lot de mécaniques v1.43");if(!Object.hasOwn(d,"retournee"))d.retournee=null;require(retourneeValide(d),"carte retournée v1.44"); // sauvegarde antérieure : sans lieux, largage ni Survie courte
  if(!Object.hasOwn(d,"terrain"))d.terrain=null;require(terrainValide(d),"terrain utilisable v1.44"); // sauvegarde antérieure : sans terrain utilisable
  // Montages de terrain v1.43 : champ présent seulement après un premier montage ; écarté le temps du contrôle des champs.
  const montages=Object.hasOwn(d,"montages")?d.montages:null;if(montages!==null){require(montagesValides(d,weaponMagazine),"montages de terrain");delete d.montages;}
  const base=create(1,d.weaponId,d.missionId,d.crewId,{meta:d.meta,rules:d.rules,difficulty:d.difficulty,sectorRevision:d.sector?.revision??1,quartiers:d.quartiers!==null,quartiersCartes:d.quartiers!==null,quartiersSurvies:d.quartiers!==null,quartiersDerelict:d.quartiers?.lieu==="derelict"}),expected=Object.keys(plain(base));
  require(expected.every(k=>Object.hasOwn(d,k))&&Object.keys(d).length===expected.length,"champs");
  if(montages!==null)d.montages=montages;
  require(validHeroState(d.hero,d.tick),"capacité du héros");
  if (isSurvival(d.missionId)) {
    const sc=d.sector;
    require(record(sc)&&((Object.keys(sc).length===2&&!Object.hasOwn(sc,"revision"))||
      (Object.keys(sc).length===3&&(sc.revision===2||(sc.revision===3&&isFilmSurvival(d.missionId)))))&&Array.isArray(sc.modules)&&Array.isArray(sc.barricades)&&
      sc.barricades.every(b=>Array.isArray(b)&&b.length===2&&b.every(integer))&&
      ((sc.modules.length===0&&sc.barricades.length===0)||validSector(layout(),sc.modules,sc.barricades,planOfSector(d.missionId,sc))),"secteur de Survie");
  } else require(d.sector===null,"secteur");
  if (d.missionId==="mission_queen_operation") {
    const ch=d.chamber;
    require(record(ch)&&Object.keys(ch).length===2&&Array.isArray(ch.modules)&&Array.isArray(ch.columns)&&
      ch.columns.every(c=>Array.isArray(c)&&c.length===2&&c.every(integer))&&
      ((ch.modules.length===0&&ch.columns.length===0)||validChamber(ch.modules,ch.columns)),"chambre de l'Opération");
  } else require(d.chamber===null,"chambre");
  if (d.missionId===BETTY_MISSION) {
    const b=d.betty;
    require(record(b)&&Object.keys(b).sort().join()==="holdUntil,step"&&integer(b.step)&&b.step<=BETTY.objectives.length&&integer(b.holdUntil)&&
      (b.holdUntil===0||(b.step<BETTY.objectives.length&&b.holdUntil>d.tick-1&&b.holdUntil<=d.tick+BETTY.objectives[b.step].hold))&&
      d.terminal.activated===(b.step>0||b.holdUntil>0)&&(d.state!=="won"||b.step===BETTY.objectives.length),"route de la Betty");
  } else require(d.betty===null,"route de la Betty");
  // v1.42 (BL-LORE-23) : état propre aux cartes fermées, absent des autres contrats.
  require(validClosedState(d),"carte fermée");
  require(Array.isArray(d.ventAlerts)&&d.ventAlerts.length<=AMBUSH.pending&&d.ventAlerts.every(a=>record(a)&&Object.keys(a).length===4&&point(a)&&
    integer(a.at)&&a.at>=d.tick-1&&a.at<=d.tick+AMBUSH.warning+awarenessTicks(d)&&integer(a.count)&&a.count>=1&&a.count<=8),"embuscades");
  require(Array.isArray(d.crates)&&d.crates.length<=CRATE.cap&&d.crates.every(c=>lootPoint(c)&&Object.keys(c).length===3&&["heal","magnet"].includes(c.kind)),"caisses");
  require(integer(d.magnetUntil)&&d.magnetUntil<=d.tick+CRATE.magnetTicks,"aimant");
  if (!isSurvival(d.missionId)) require(!d.ventAlerts.length&&!d.crates.length&&d.magnetUntil===0,"secteur hors Survie");
  for(const k of ["seed","rng","tick","nextId","nextSpawn","kills","shot","deployReady","radarUntil","radarRange","alarmUntil"])require(integer(d[k]),k);
  require(d.seed<=0xffffffff&&d.rng>0&&d.rng<=0xffffffff&&d.nextId>0,"graine/identifiant");
  for(const k of ["paused","bossSpawned","bossDefeated","evolved"])require(typeof d[k]==="boolean",k);
  require(["run","upgrade","dead","won"].includes(d.state),"état");
  require(record(d.doors)&&Object.keys(d.doors).length===DOOR_DEFS.length&&DOOR_DEFS.every(def=>typeof d.doors[def.id]==="boolean"),"sas");
  if(usesDoorPressure(d.missionId))require(validDoorPressure(d,sceneOf(base).doors)&&
    Object.values(d.doorPressure).every(t=>t<=d.tick),"pression des sas");
  if(usesDoorPressure(d.missionId))require(validSasDefense(d.sasDefense,sceneOf(base).doors,d.tick)&&(d.state!=="dead"||d.sasDefense.ticks===0),"défense de sas");
  else require(!Object.hasOwn(d,"sasDefense"),"défense de sas hors mission");
  if(usesExtractionHold(d.missionId))require(validExtractionHold(d.extractionHold)&&d.extractionHold<=d.tick,"maintien d'extraction");
  require(Array.isArray(d.cacheTerminals)&&d.cacheTerminals.length===base.cacheTerminals.length&&base.cacheTerminals.every((ref,i)=>{
    const c=d.cacheTerminals[i];
    return record(c)&&Object.keys(c).length===4&&c.id===ref.id&&c.x===ref.x&&c.y===ref.y&&typeof c.claimed==="boolean";
  }),"archives");
  require(validAlertState(d),"alerte dynamique");
  // Older saves already carry the aim angle; use it for the first drawn frame.
  require(record(d.p),"joueur");
  if (!Object.hasOwn(d.p,"marineHeading")) d.p.marineHeading = d.p.angle;
  if (!Object.hasOwn(d.p,"marineTravelHeading")) d.p.marineTravelHeading = d.p.marineHeading;
  if (!Object.hasOwn(d.p,"marineLastShot")) {
    const age = WEAPON_DEFS.weapon_m240.interval - d.p.cooldown;
    d.p.marineLastShot = d.weaponId === "weapon_m240" && age >= 0 && age < 7 && age <= d.tick ? d.tick - age : -1;
  }
  require(Number.isInteger(d.p.marineLastShot) && d.p.marineLastShot >= -1 &&
    d.p.marineLastShot <= d.tick, "dernier tir du Marine");
  if (!Object.hasOwn(d.p,"marineStride")) d.p.marineStride = 0;
  if (!Object.hasOwn(d.p,"marineLastStep")) d.p.marineLastStep = -1;
  require(Number.isInteger(d.p.marineLastStep) && d.p.marineLastStep >= -1 &&
    d.p.marineLastStep <= d.tick, "dernier appui du Marine");
  require(d.p.marineStride >= 0 && d.p.marineStride < 40 &&
    Math.abs(d.p.marineHeading) <= Math.PI && Math.abs(d.p.marineTravelHeading) <= Math.PI, "orientation du Marine");
  require(point(d.p)&&Object.keys(base.p).every(k=>finite(d.p[k])),"joueur");
  const p=d.p;
  require(p.r===base.p.r&&p.maxHp===base.p.maxHp+enduranceBonus(d)&&p.mag===weaponMagazine(d,d.weaponId)&&p.hp>=0&&p.hp<=p.maxHp&&integer(p.ammo)&&p.ammo<=p.mag&&integer(p.rank)&&p.rank>=1&&p.rank<=8&&integer(p.cadence)&&p.cadence<=5&&integer(p.armor)&&p.armor<=5&&integer(p.level)&&p.level>=1&&p.xp>=0&&["reload","cooldown","invuln","slow"].every(k=>integer(p[k])),"stats joueur");
  require(point(d.exit)&&d.exit.x===base.exit.x&&d.exit.y===base.exit.y&&point(d.terminal)&&d.terminal.x===base.terminal.x&&d.terminal.y===base.terminal.y&&typeof d.terminal.activated==="boolean","objectifs");
  const milestoneTimes=difficultyEliteTimes(d,isSurvival(d.missionId)?survivalEliteTimes(d.missionId):isHunt(d.missionId)?HUNT.eliteTimes:d.missionId===QUEEN_OPERATION?OPERATION.eliteTimes:d.missionId===BETTY_MISSION?BETTY.eliteTimes:ELITE_TIMES,isEndless(d.missionId)?ENDLESS.leaderAt:undefined);
  const circuits=weaponDefinition(d.weaponId).passive==="passive_circuits"?d.specialization:d.extraPassives?.passive_circuits??0;
  const caps={enemies:enemyCap(d.missionId),bullets:1500,enemyShots:1500,effects:300,supportWeapons:SLOT_CAP-1,zones:300,mines:DEPLOYMENTS.mines,strikes:DEPLOYMENTS.strikes,eliteMilestones:milestoneTimes.length,drops:12000,acid:12000,sentries:sentryCapacity(circuits),chests:100,events:8,offers:3};
  for(const [k,cap] of Object.entries(caps))require(Array.isArray(d[k])&&d[k].length<=cap,k);
  require(d.offers.every(v=>typeof v==="string"&&(station ? Object.hasOwn(SEEGSON_UPGRADES,v) : (["damage","cadence","specialization","armor","heal"].includes(v)||(v.startsWith("medical:") && fieldCaseOffer(d.fieldCase,d.p.level)===v)||(v==="noise:reserve" && d.noisemaker?.charges===0)||(v.startsWith("reward:")&&chestRewardOptions(d).includes(v))||["equip:","rank:"].some(prefix=>v.startsWith(prefix)&&Object.hasOwn(WEAPON_DEFS,v.slice(prefix.length)))||(v.startsWith("passive:")&&PASSIVE_IDS.includes(v.slice(8)))||(v.startsWith("evolve:")&&Object.hasOwn(WEAPON_DEFS,v.slice(7))))))&&(d.state==="upgrade"?d.offers.length>0:d.offers.length===0),"choix");
  require(record(d.extraPassives)&&Object.entries(d.extraPassives).every(([id,n])=>PASSIVE_IDS.includes(id)&&id!=="passive_armor"&&id!==weaponDefinition(d.weaponId).passive&&integer(n)&&n>=1&&n<=5),"passifs");
  require(d.eliteMilestones.every(t=>milestoneTimes.includes(t))&&new Set(d.eliteMilestones).size===d.eliteMilestones.length,"élites");
  const equipped=new Set([d.weaponId]);for(const w of d.supportWeapons){require(record(w)&&Object.hasOwn(WEAPON_DEFS,w.weaponId)&&!equipped.has(w.weaponId),"arme secondaire");equipped.add(w.weaponId);require(w.mag===weaponMagazine(d,w.weaponId)&&integer(w.ammo)&&w.ammo<=w.mag&&integer(w.rank)&&w.rank>=1&&w.rank<=8&&integer(w.reload)&&integer(w.cooldown)&&finite(w.angle)&&typeof w.evolved==="boolean","stats arme secondaire");}
  for(const w of d.montages??[])equipped.add(w.weaponId); // armes montées : tirent encore, hors emplacements
  for (const [id,slot] of [[d.weaponId,d.p],...d.supportWeapons.map(w=>[w.weaponId,w])]) {
    if (id==="weapon_f44aa") require(integer(slot.lockId) && slot.lockId<d.nextId,"contact du F44AA");
    else require(!Object.hasOwn(slot,"lockId"),"optique incompatible");
    if(Object.hasOwn(slot,"aimLock"))require(id!=="weapon_f44aa"&&validAimLock(slot.aimLock,d.tick,d.nextId),"cible tactique");
    if(Object.hasOwn(slot,"smartgunTarget"))require(id==="weapon_m56"&&smartgunTargetCount(slot===d.p?d.evolved:slot.evolved,passiveRank(d,"passive_stabilizer"))>1&&integer(slot.smartgunTarget)&&slot.smartgunTarget>0&&slot.smartgunTarget<d.nextId,"alternance M56");
    if(Object.hasOwn(slot,"counterfire"))require(id==="weapon_pistol"&&(slot===d.p?d.evolved:slot.evolved)&&d.state!=="dead"&&validCounterfire(slot.counterfire,d.tick,d.nextId)&&slot.counterfire.every(hit=>d.enemies.some(e=>e?.id===hit.enemyId&&!e.dead)),"riposte du pistolet");
  }
  const s={...base,...d,...(savedView === undefined ? {} : {viewProjection:savedView})};require(passiveSlots(s)<=SLOT_CAP,"limite passifs");
  if(d.pendingChest!==null){
    const c=d.pendingChest;
    require(record(c)&&Object.keys(c).sort().join()==="kind,page,type,x,y"&&point(c)&&["elite","boss"].includes(c.kind)&&["evolution","complete"].includes(c.type)&&integer(c.page)&&c.page<=1&&
      c.x>=0&&c.x<largeur*TILE&&c.y>=0&&c.y<hauteur*TILE&&d.state==="upgrade"&&d.chests.length<100,"choix de coffre");
    require((c.type==="evolution"?eligibleEvolutions(s).length>1:eligibleEvolutions(s).length===0&&c.page===0)&&
      JSON.stringify(d.offers)===JSON.stringify(chestChoiceOptions(s)),"page de coffre");
  }
  require(d.offers.every(id=>!id.startsWith("reward:")||d.pendingChest?.type==="complete"||d.pendingChest===null&&buildAtMaximum(s)),"récompense hors coffre ou build complet");
  {const evolve=d.offers.filter(v=>v.startsWith("evolve:"));require(!evolve.length||(evolve.length===d.offers.length&&evolve.every(v=>eligibleEvolutions(s).includes(v.slice(7)))),"choix d’évolution");}
  if (d.levelTools) require(d.offers.every(v=>!d.levelTools.banished.includes(v.startsWith("rank:")?"equip:"+v.slice(5):v)),"choix écarté");
  if (isQueenSite(d.missionId)) {
    const q=d.queen;
    require(record(q) && ["approach","defense","rupture","escape"].includes(q.phase) &&
      typeof q.freed==="boolean" && integer(q.phaseAt) && integer(q.deadline) &&
      ["watch","tailWindup","chargeWindup","charge","recover","stagger","down"].includes(q.action) &&
      integer(q.actionAt) && finite(q.heading) && Math.abs(q.heading)<=Math.PI &&
      finite(q.stride) && q.stride>=0 && q.stride<48, "chambre de la Reine");
    const phaseActions={
      approach:["watch"], defense:["watch","tailWindup","recover"], rupture:["watch"],
      escape:["watch","tailWindup","chargeWindup","charge","recover","stagger","down"]
    };
    require(phaseActions[q.phase].includes(q.action),"attaque incompatible avec la phase");
    if (q.action==="watch") require(q.actionAt<=d.tick,"veille de la Reine");
    if (q.phase==="approach") require(q.phaseAt===0 && q.actionAt===0,"ponte");
    if (q.phase==="defense" || q.phase==="rupture") {
      const limit=q.phase==="defense"?queenDefenseTicks(d):NEST.ruptureTicks;
      require(q.phaseAt>d.tick && q.phaseAt<=d.tick+limit,"transition de la Reine");
    }
    if (q.phase==="rupture") require(q.actionAt===0,"rupture");
    if (q.phase==="escape") require(q.phaseAt<=d.tick,"grille de service");
    const durations={tailWindup:46,chargeWindup:57,charge:NEST.chargeTicks,recover:48,stagger:80};
    if (Object.hasOwn(durations,q.action)) {
      // Departure can end the contract before the last scheduled attack update.
      const finalTick=d.state==="dead" && (q.deadline===d.tick||(isHunt(d.missionId)&&d.tick===HUNT.durationTicks)) ? d.tick-1 : d.tick;
      require(q.actionAt>finalTick && q.actionAt<=d.tick+durations[q.action],"durée de l’attaque de la Reine");
    }
    require((q.phase!=="approach")===d.terminal.activated && (q.phase==="escape")===d.bossSpawned &&
      (q.phase==="escape" ? q.deadline===q.phaseAt+queenEscapeTicks(d) : !q.freed && !q.deadline) &&
      (d.state!=="won" || (q.freed && d.tick<q.deadline && (!isHunt(d.missionId)||d.bossDefeated))) &&
      (q.phase!=="escape" || d.tick<q.deadline || d.state==="dead"), "cycle du monte-charge");
    const broodTypes=(d.missionId===QUEEN_OPERATION||isHunt(d.missionId))?["egg","hugger","queen","warrior","elite"]:["egg","hugger","queen"];
    require(d.enemies.every(e=>record(e) && broodTypes.includes(e.type) && (e.type!=="elite" || e.finalElite===false)) &&
      d.enemies.filter(e=>e.type==="queen").length === Number(d.bossSpawned && !d.bossDefeated) &&
      (!d.bossDefeated || d.bossSpawned) && (q.action==="down")===d.bossDefeated,
      "présence de la Reine");
  }
  restoreGrid(s);
  if(oldLayout){
    let moved=migrateLegacyCargo(s,p,p.r);
    for(const e of d.enemies)if(point(e)&&finite(e.r))migrateLegacyCargo(s,e,e.r);
    for(const t of d.sentries)if(point(t))migrateLegacyCargo(s,t,12);
    if(moved)rebuildNav(s);
  }
  require(fits(s.grid,p.x,p.y,p.r),"position joueur");
  if(d.sasDefense?.ticks>0)require(defendingSas(s,sceneOf(base).doors,(a,b)=>clearLine(s.grid,a,b))?.id===d.sasDefense.doorId,"conditions de défense de sas");
  if(usesExtractionHold(s.missionId)&&s.extractionHold>=0)require(
    ["run","upgrade","won"].includes(s.state)&&canExtract(s)&&insideExtractionPad(s)&&
    (s.state!=="won"||s.extractionHold===EXTRACTION_HOLD.ticks),"conditions du maintien d'extraction");
  if (carriesFieldCase(s.missionId)) require(validFieldCase(s.fieldCase,s.tick,p=>fits(s.grid,p.x,p.y,10)),"mallette de soins");
  if (station) validateStationRun(s);
  if (carriesNoisemaker(s.missionId)) {
    const kit=s.noisemaker;
    require(record(kit) && integer(kit.charges) && kit.charges<=lureCapacity,"stock de bruiteurs");
    const device=kit.device;
    if (device!==null) {
      require(point(device) && fits(s.grid,device.x,device.y,4) && finite(device.fromX) && finite(device.fromY) &&
        Math.hypot(device.x-device.fromX,device.y-device.fromY)<=144.00001 &&
        integer(device.at) && device.at<=s.tick && integer(device.until) && device.until>s.tick &&
        ((device.until-device.at===lureFlight+lureDuration) ||
         (station && s.station.upgrade==="seegson:capacitor" && device.until-device.at===lureFlight+reinforcedDuration)),
        "durée ou position du bruiteur");
    }
  }
  const enemyIds=new Set();
  for(const enemy of d.enemies){
    if(legacyAlert&&supportsDynamicAlert(d)&&record(enemy)&&!Object.hasOwn(enemy,"alertAtBirth"))enemy.alertAtBirth=initialAlert(d);
    require(record(enemy)&&validEnemyBirthAlert(d,enemy),"alerte de naissance de l’ennemi");
  }
  for(const e of d.enemies){require(point(e)&&["working_joe","queen","drone","warrior","hugger","egg","chestburster","elite","spitter","security_synth","ori_hatchling_cluster","ori_pressure_hunter","ori_hive_sentinel","ori_resin_worker","ori_acid_ambusher","ori_brine_runner","ori_slag_bulwark","ori_coolant_stalker","ori_chamber_guardian","ori_ash_guard","ori_flood_warrior","ori_drain_skimmer","ori_thermal_scout","ori_freight_runner","ori_duct_stalker","ori_conduit_lurker","ori_tunnel_burster","ori_scaffold_crawler","ori_rail_climber","ori_vacuum_stowaway",...ROSTER_IDS,...FACTION_IDS,...LOT2_CASTE_IDS,...LOT3_CASTE_IDS,...LOT4_CASTE_IDS,...V148_IDS,...V155_IDS,...V156_IDS,...V160_IDS].includes(e.type)&&integer(e.id)&&e.id>0&&e.id<d.nextId&&!enemyIds.has(e.id)&&["hp","r","speed","damage","xp","nextHit","hatch"].every(k=>finite(e[k]))&&e.hp>0&&e.r>0&&(e.type==="queen" ? isQueenSite(d.missionId) && e.r===NEST.queenRadius && e.speed===84 && e.damage===19 && e.hp<=NEST.queenHp : e.r<=17)&&e.speed>=0&&fits(s.grid,e.x,e.y,e.r),"ennemi");if(["spitter","security_synth","ori_acid_ambusher"].includes(e.type))require(integer(e.windup)&&e.windup<=(e.type==="ori_acid_ambusher"?42:36)&&integer(e.spitReady)&&finite(e.aimAngle),"attaque à distance");if(isRoster(e.type)){const st=ROSTER_STATS[e.type];require(integer(e.rWindup)&&e.rWindup>=0&&e.rWindup<=ROSTER_LIMITS.windup&&integer(e.rTicks)&&e.rTicks>=0&&e.rTicks<=ROSTER_LIMITS.ticks&&finite(e.rAngle)&&integer(e.rReady)&&e.family===st.family&&e.archetype===st.archetype&&e.cloak===st.cloak&&e.guard===st.guard&&e.r===st.r&&e.speed===st.speed&&e.damage===st.damage&&e.hp<=st.hp,"ennemi de la franchise");}else require(["rWindup","rTicks","rAngle","rReady","family","archetype","cloak","guard"].every(k=>e[k]===undefined),"champs de la franchise");if(e.skin!==undefined)require(e.type==="elite"&&isFilmSurvival(d.missionId)&&isRoster(e.skin),"silhouette d'élite");if(e.type==="ori_pressure_hunter")require(integer(e.chargeWindup)&&e.chargeWindup<=30&&integer(e.chargeTicks)&&e.chargeTicks<=28&&finite(e.chargeAngle)&&integer(e.chargeReady)&&integer(e.staggerUntil),"charge KESTREL");
    if (e.type==="working_joe") {
      require(station && e.speed===57 && e.r===11 && e.damage===22 && e.xp===0 && e.hp===60,"androïde de maintenance");
      const m=e.motion, limits={idle:0,walk:0,reach:joeWindup,strike:12,recover:47,stunned:300};
      require(record(m) && Object.hasOwn(limits,m.phase) && m.awake===(m.phase!=="idle") &&
        finite(m.heading) && Math.abs(m.heading)<=Math.PI && finite(m.stride) && m.stride>=0 && m.stride<40 &&
        integer(m.until) && (limits[m.phase] ? m.until>d.tick && m.until<=d.tick+limits[m.phase] : m.until===0),
        "mouvement du Working Joe");
    }
    if (e.type==="spitter" || e.type==="security_synth") {
      if (!Object.hasOwn(e,"motion")) e.motion = initialSpitterMotion(e,p);
      const m = e.motion;
      require(record(m) && finite(m.heading) && Math.abs(m.heading)<=Math.PI &&
        finite(m.stride) && m.stride>=0 && m.stride<SPITTER_STRIDE &&
        Number.isInteger(m.lastStep) && m.lastStep>=-1 && m.lastStep<=d.tick,
        e.type==="spitter" ? "mouvement du Cracheur" : "mouvement du synthétique");
    }
    if (e.type==="drone") require(d.missionId==="mission_salvage" && e.r===10 && e.speed===70 &&
      e.damage===8 && e.xp===3 && e.hp<=34,"Drone des archives");
    if (e.type==="warrior" || e.type==="drone") {
      if (!Object.hasOwn(e,"motion")) e.motion = initialWarriorMotion(e,p);
      const m = e.motion;
      require(record(m) && WARRIOR_DIRECTIONS.includes(m.facing) &&
        finite(m.stride) && m.stride >= 0 && m.stride < WARRIOR.strideLength &&
        finite(m.heading) && Math.abs(m.heading) <= Math.PI && m.facing === warriorDirection(m.heading) && integer(m.remaining),
        "mouvement du Guerrier");
      const limit = {prowl:0, windup:WARRIOR.windupTicks, recover:WARRIOR.recoverTicks};
      require(typeof m.phase === "string" && Object.hasOwn(limit,m.phase) && (m.phase === "prowl" ? m.remaining === 0 :
        m.remaining > 0 && m.remaining <= limit[m.phase]), "attaque du Guerrier");
    }
    if (e.type === "chestburster") {
      require(d.missionId === "mission_containment" && [0,1].includes(e.leg) &&
        finite(e.stride) && e.stride >= 0 && e.stride < CONTAINMENT.strideLength &&
        e.speed === 102 && e.r === 6 && e.damage === 0 && e.xp === 0,
        "course du Chestburster");
    }
    if (e.type === "hugger") {
      // Saves through v1.06 have no animation or jump state.
      if (!Object.hasOwn(e,"motion")) e.motion = initialHuggerMotion(d.tick);
      const m=e.motion;
      require(record(m) && ["alert","crawl","coil","leap","recover","attached"].includes(m.phase) &&
        finite(m.heading) && integer(m.stride) && m.stride < HUGGER_MOTION.strideTicks &&
        integer(m.remaining) && integer(m.readyAt), "mouvement du Facehugger");
      const limit = HUGGER_MOTION[m.phase] ?? 0;
      require(limit ? (m.remaining>0 && m.remaining<=limit) :
        m.remaining===0, "phase du Facehugger");
      if(m.phase==="attached")require(d.p.hp>0&&["run","upgrade"].includes(d.state)&&Math.hypot(e.x-d.p.x,e.y-d.p.y)<.001,"prise du Facehugger");
    }
    if(e.type==="ori_hatchling_cluster")require(integer(e.groupId)&&e.groupId>0&&e.groupId<d.nextId,"groupe KESTREL");
    if(e.type==="ori_resin_worker")require(integer(e.resinWindup)&&e.resinWindup<=35&&integer(e.resinReady),"ouvrier de résine");
    if(e.type==="ori_slag_bulwark")require(finite(e.facingAngle)&&finite(e.debrisAngle)&&integer(e.guardBrokenUntil)&&integer(e.debrisWindup)&&e.debrisWindup<=42&&integer(e.debrisReady),"rempart des scories");
    if(e.type==="ori_coolant_stalker")require(finite(e.ambushAngle)&&integer(e.ambushWindup)&&e.ambushWindup<=24&&integer(e.ambushTicks)&&e.ambushTicks<=18&&integer(e.ambushReady),"rôdeur des refroidisseurs");
    if(e.type==="ori_chamber_guardian")require(finite(e.tailAngle)&&integer(e.tailWindup)&&e.tailWindup<=26&&integer(e.tailReady),"gardien de chambre");
    if(e.type==="ori_ash_guard")require(finite(e.ashAngle)&&integer(e.ashWindup)&&e.ashWindup<=32&&integer(e.ashReady),"garde cendre");
    if(e.type==="ori_flood_warrior")require(finite(e.floodAngle)&&integer(e.floodWindup)&&e.floodWindup<=30&&integer(e.floodReady),"warrior bassin");
    if(e.type==="ori_drain_skimmer")require(finite(e.shoreAngle)&&integer(e.shoreWindup)&&e.shoreWindup<=23&&integer(e.shoreTicks)&&e.shoreTicks<=16&&integer(e.shoreReady),"écumeur");
    if(e.type==="ori_thermal_scout")require(integer(e.thermalMarkUntil)&&integer(e.thermalAlertReady),"éclaireur thermique");
    if(e.type==="ori_freight_runner")require(finite(e.freightAngle)&&integer(e.freightWindup)&&e.freightWindup<=25&&integer(e.freightTicks)&&e.freightTicks<=19&&integer(e.freightReady),"coureur de fret");
    if(e.type==="ori_duct_stalker")require(finite(e.ventAngle)&&integer(e.ventWindup)&&e.ventWindup<=28&&integer(e.ventTicks)&&e.ventTicks<=17&&integer(e.ventReady),"rôdeur de conduit");
    if(e.type==="ori_conduit_lurker")require(finite(e.foldAngle)&&integer(e.foldWindup)&&e.foldWindup<=31&&integer(e.foldTicks)&&e.foldTicks<=14&&integer(e.foldReady),"guetteur de gaines");
    if(e.type==="ori_tunnel_burster")require(finite(e.tremorAngle)&&integer(e.tremorWindup)&&e.tremorWindup<=35&&integer(e.tremorTicks)&&e.tremorTicks<=20&&integer(e.tremorReady),"juvénile tunnel");
    if(e.type==="ori_scaffold_crawler")require(finite(e.scaffoldAngle)&&integer(e.scaffoldWindup)&&e.scaffoldWindup<=29&&integer(e.scaffoldTicks)&&e.scaffoldTicks<=14&&integer(e.scaffoldReady),"grimpeur échafaudage");
    if(e.type==="ori_rail_climber")require(integer(e.railIndex)&&e.railIndex<RAIL_TRACKS.length&&[0,1].includes(e.railTarget)&&finite(e.railAngle)&&integer(e.railWindup)&&e.railWindup<=23&&integer(e.railTicks)&&e.railTicks<=15&&integer(e.railReady),"grimpeur de rails");
    if(e.type==="ori_vacuum_stowaway")require(finite(e.hatchAngle)&&integer(e.hatchWindup)&&e.hatchWindup<=40&&integer(e.hatchTicks)&&e.hatchTicks<=20&&integer(e.hatchReady),"intrus de soute");
    if(e.finalElite!==undefined)require((e.type==="elite"||isV148Titan(e.type))&&typeof e.finalElite==="boolean","élite");if(e.enrageAt!==undefined||e.enraged!==undefined)require(e.type==="elite"&&isSurvival(d.missionId)&&integer(e.enrageAt)&&typeof e.enraged==="boolean","frénésie");if(e.stunUntil!==undefined)require(integer(e.stunUntil),"étourdissement");enemyIds.add(e.id);}
  require(v148StateValid(d),"profils Dark Descent des Archives");
  require(v155StateValid(d),"variantes de collection des Archives");
  require(v156StateValid(d),"Snake collector des Archives");
  require(v160StateValid(d),"éditions NECA V160 des Archives");
  for(const e of d.enemies)if(e.sensorMotion!==undefined){
    const m=e.sensorMotion;
    require(record(m)&&Object.keys(m).sort().join()==="tick,vx,vy"&&integer(m.tick)&&m.tick<=d.tick&&
      finite(m.vx)&&finite(m.vy)&&Math.abs(m.vx)<=largeur*TILE&&Math.abs(m.vy)<=hauteur*TILE,"mouvement du détecteur");
  }
  require(Array.isArray(s.warriorRemains) && s.warriorRemains.length<=Math.min(WARRIOR_REMAINS.cap,s.kills),"dépouilles du Guerrier");
  let previousWarriorTick=-1;
  for (const body of s.warriorRemains) {
    require(record(body) && Object.keys(body).sort().join()==="at,heading,id,x,y" && point(body) &&
      body.x>=0 && body.y>=0 && body.x<largeur*TILE && body.y<hauteur*TILE &&
      integer(body.id) && body.id>0 && body.id<s.nextId && !enemyIds.has(body.id) &&
      finite(body.heading) && Math.abs(body.heading)<=Math.PI && integer(body.at) &&
      body.at>=previousWarriorTick && body.at<=s.tick && s.tick-body.at<WARRIOR_REMAINS.lifetime,"dépouille du Guerrier");
    previousWarriorTick=body.at;
    enemyIds.add(body.id);
  }
  if (s.missionId==="mission_salvage") {
    const bodies=s.archiveRemains;
    require(Array.isArray(bodies) && bodies.length<=Math.min(ARCHIVE_REMAINS.cap,s.kills),"dépouilles du dépôt");
    let previousTick=-1;
    for (const body of bodies) {
      require(point(body) && body.x>=0 && body.y>=0 && body.x<largeur*TILE && body.y<hauteur*TILE &&
        integer(body.id) && body.id>0 && body.id<s.nextId && !enemyIds.has(body.id) &&
        finite(body.heading) && Math.abs(body.heading)<=Math.PI && integer(body.at) &&
        body.at>=previousTick && body.at<=s.tick && s.tick-body.at<ARCHIVE_REMAINS.lifetime,"dépouille du Drone");
      previousTick=body.at;
      enemyIds.add(body.id);
    }
  } else require(!Object.hasOwn(d,"archiveRemains"),"dépouilles hors Archives");
  if (d.missionId === "mission_hangar_patrol") {
    const contacts = d.terminal.activated ? 2 : 0;
    require(d.enemies.every(e => e.type === "warrior") && d.kills + d.enemies.length === contacts &&
      (d.state !== "won" || (d.terminal.activated && d.enemies.length === 0)), "patrouille du hangar");
  }
  if (d.missionId === "mission_warrior_drill") {
    require(["engaged","evaded","neutralized"].includes(d.warriorDrill) &&
      d.enemies.length === (d.warriorDrill === "neutralized" ? 0 : 1) &&
      d.enemies.every(e => e.type === "warrior") &&
      (d.state !== "won" || d.warriorDrill !== "engaged"), "exercice du Guerrier");
  }
  if (d.missionId === "mission_containment") {
    const objective = d.containment;
    require(record(objective) && typeof objective.shutterClosed === "boolean" &&
      ["ready","fleeing","trapped","secured","escaped","destroyed"].includes(objective.phase),
      "confinement");
    const live = ["ready","fleeing","trapped"].includes(objective.phase);
    const specimen = d.enemies[0];
    require(d.enemies.length === (live ? 1 : 0) && (!live || specimen.type === "chestburster"),
      "présence du spécimen");
    const failed = ["escaped","destroyed"].includes(objective.phase);
    require(failed ? d.state === "dead" : (d.state === "run" ||
      (d.state === "won" && objective.phase === "secured")), "issue du confinement");
    if (objective.phase === "ready") require(!objective.shutterClosed && specimen.leg === 0 &&
      specimen.x === CONTAINMENT.tray.x && specimen.y === CONTAINMENT.tray.y, "plateau");
    if (objective.phase === "fleeing") {
      const from = specimen.leg === 0 ? CONTAINMENT.tray : CONTAINMENT.corner;
      const to = specimen.leg === 0 ? CONTAINMENT.corner : CONTAINMENT.vent;
      const via = Math.hypot(specimen.x-from.x,specimen.y-from.y) +
        Math.hypot(specimen.x-to.x,specimen.y-to.y);
      require(via - Math.hypot(to.x-from.x,to.y-from.y) < 0.001, "trajet de fuite");
    }
    if (objective.phase === "escaped") require(!objective.shutterClosed, "conduit de fuite");
    if (["trapped","secured"].includes(objective.phase)) require(objective.shutterClosed, "clapet");
    if (objective.phase === "trapped") require(specimen.leg === 1 &&
      Math.hypot(specimen.x-CONTAINMENT.vent.x,specimen.y-CONTAINMENT.vent.y) < 0.001, "prise");
  }
  require(d.enemies.filter(e => e.type==="hugger" &&
    (e.motion.phase==="coil" || e.motion.phase==="leap" || e.motion.phase==="attached")).length <= 1, "bonds simultanés");
  const evolvedWeapon=id=>id===d.weaponId?d.evolved:[...d.supportWeapons,...(d.montages??[])].some(w=>w.weaponId===id&&w.evolved);
  for(const b of d.bullets){
    if(b.sourceWeapon!==undefined){
      const id=b.sourceWeapon,source=WEAPON_DEFS[id];
      require(typeof id==="string"&&equipped.has(id)&&source&&
        (b.kind==="grenade"?id==="weapon_grenades"||source.pattern==="rocket":b.kind==="fragment"?id==="weapon_grenades":
          ["weapon_m41a","weapon_m56","weapon_pistol","weapon_f44aa"].includes(id)||["spread","pierce","burst"].includes(source.pattern)),"origine du projectile");
    }
    if(b.ricocheted!==undefined)require(b.ricocheted===true&&b.kind===undefined,"rebond balistique");
    require(point(b)&&["vx","vy","damage","life"].every(k=>finite(b[k]))&&b.life>0&&b.damage>=0,"projectile");
    if(b.kind!==undefined)require((b.kind==="grenade"&&finite(b.blast)&&b.blast>0&&b.blast<=ARC_BLAST_MAX)||b.kind==="fragment","type projectile");
    if(b.flightTicks!==undefined)require(b.kind==="grenade"&&integer(b.flightTicks)&&b.flightTicks>=b.life&&b.flightTicks<=ARC_FLIGHT_MAX,"vol de grenade");
    if(b.fragments!==undefined)require(b.kind==="grenade"&&b.fragments===EVOLUTION_LIMITS.fragmentCount&&evolvedWeapon("weapon_grenades"),"sous-munitions");
    if(b.kind==="fragment")require(evolvedWeapon("weapon_grenades")&&b.life<=EVOLUTION_LIMITS.fragmentLife&&Math.hypot(b.vx,b.vy)<=EVOLUTION_LIMITS.fragmentSpeed+1e-8&&!Object.hasOwn(b,"fragments")&&!Object.hasOwn(b,"flightTicks")&&!Object.hasOwn(b,"blast"),"fragment non récursif");
    if(b.pierce!==undefined)require(integer(b.pierce)&&b.pierce>=0&&b.pierce<=PIERCE_MAX&&Array.isArray(b.hitIds)&&b.hitIds.length<=PIERCE_MAX+1&&new Set(b.hitIds).size===b.hitIds.length&&b.hitIds.every(id=>integer(id)&&id>0&&id<d.nextId),"pénétration");
  }
  require(d.zones.filter(z=>z.kind==="fire").length<=EVOLUTION_LIMITS.fireZones&&d.zones.filter(z=>z.kind==="flare_orbit").length<=EVOLUTION_LIMITS.orbitZones,"plafond des évolutions");
  for(const z of d.zones){
    if(z.sourceWeapon!==undefined)require(typeof z.sourceWeapon==="string"&&equipped.has(z.sourceWeapon)&&
      (z.kind==="fire"?z.sourceWeapon==="weapon_m240":z.kind===undefined&&
        (WEAPON_DEFS[z.sourceWeapon]?.pattern==="zone"||WEAPON_DEFS[z.sourceWeapon]?.pattern==="cone"&&evolvedWeapon(z.sourceWeapon))),"origine de la zone");
    require(point(z)&&finite(z.r)&&z.r>0&&finite(z.damage)&&z.damage>=0&&integer(z.until)&&integer(z.nextTick),"zone");
    if(z.kind!==undefined)require(["resin","fire","flare","flare_orbit"].includes(z.kind),"type de zone");
    if(z.kind==="resin")require(z.damage===0&&z.r<=43,"résine");
    if(["fire","flare","flare_orbit"].includes(z.kind))require(finite(z.lightRadius)&&z.lightRadius>0&&z.lightRadius<=EVOLUTION_LIMITS.lightRadius,"lumière de zone");
    if(z.kind==="fire")require(evolvedWeapon("weapon_m240")&&z.r===EVOLUTION_LIMITS.fireRadius&&z.until>d.tick&&z.until<=d.tick+EVOLUTION_LIMITS.fireLife,"mur incendiaire");
    if(z.kind==="flare_orbit")require(evolvedWeapon("weapon_flare")&&z.r===EVOLUTION_LIMITS.orbitDamageRadius&&z.orbitRadius===EVOLUTION_LIMITS.orbitRadius&&finite(z.orbitPhase)&&z.orbitPhase>=0&&z.orbitPhase<Math.PI*2&&integer(z.bornAt)&&z.bornAt<=d.tick&&z.until>z.bornAt&&z.until-z.bornAt<=EVOLUTION_LIMITS.orbitLife&&typeof z.active==="boolean","orbite de fusée");
  }
  for(const m of d.mines)require(point(m)&&integer(m.armAt)&&integer(m.until)&&finite(m.damage)&&m.damage>=0&&finite(m.blast)&&m.blast>0,"mine");
  for(const m of d.strikes)require(point(m)&&integer(m.at)&&finite(m.damage)&&m.damage>=0&&finite(m.blast)&&m.blast>0,"barrage");
  for(const b of d.enemyShots){require(point(b)&&["vx","vy","damage","life"].every(k=>finite(b[k]))&&b.life>0&&b.damage>=0,"projectile ennemi");if(b.kind!==undefined)require(["kinetic","gland_acid","scrap","spore"].includes(b.kind),"type projectile ennemi");}
  require(d.effects.filter(e=>e.kind==="emp_chain").length<UTILITY_EVOLUTIONS.empTargets,"liaisons IEM");
  for(const e of d.effects){
    require(point(e)&&["angle","range","half","until"].every(k=>finite(e[k]))&&e.range>0&&e.half>0,"effet");
    if(e.kind==="emp_chain")require(hasEvolvedUtility(d,"weapon_em_pulse")&&e.range<=UTILITY_EVOLUTIONS.empJump&&e.half===.02&&integer(e.until)&&e.until>d.tick&&e.until<=d.tick+UTILITY_EVOLUTIONS.effectTicks,"liaison IEM");
  }
  for(const o of d.drops)require(point(o)&&finite(o.xp)&&o.xp>0,"XP");
  for(const a of d.acid)require(point(a)&&finite(a.r)&&a.r>0&&integer(a.until),"acide");
  const channels = new Set();
  for (const t of d.sentries) {
    if (record(t) && Object.hasOwn(t,"channel")) {
      require(SENTRY_CHANNELS.includes(t.channel) && !channels.has(t.channel), "canal de sentinelle");
      channels.add(t.channel);
    }
  }
  for (const t of d.sentries) {
    require(point(t)&&integer(t.ammo)&&t.ammo<=45&&integer(t.nextShot)&&integer(t.expires)&&fits(s.grid,t.x,t.y,12),"sentinelle");
    for (const k of ["damage","interval","range"]) if (t[k]!==undefined) require(finite(t[k])&&t[k]>0,"sentinelle "+k);
    // Runs saved before v1.08 used an unanimated, omnidirectional marker.
    if (!Object.hasOwn(t,"channel")) {
      t.channel = SENTRY_CHANNELS.find(id=>!channels.has(id));
      channels.add(t.channel);
    }
    // v1.32: old deployments keep their exact remaining lifetime; no Circuits refill on migration.
    if(!Object.hasOwn(t,"corrosionTicks"))t.corrosionTicks=0;
    require(integer(t.corrosionTicks)&&t.corrosionTicks<=DEPLOYMENTS.corrosionTicks,"corrosion de sentinelle");
    if (!Object.hasOwn(t,"heading")) t.heading = 0;
    if (!Object.hasOwn(t,"lastShot")) t.lastShot = -1;
    require(finite(t.heading) && Math.abs(t.heading) <= Math.PI, "orientation de sentinelle");
    require(t.lastShot === -1 || (integer(t.lastShot) && t.lastShot <= d.tick), "tir de sentinelle");
  }
  for(const c of d.chests){
    // Older runs have plain {x,y} boxes. A deferred box is always typed and
    // remains in contact even if a door has since blocked the line of sight.
    require(lootPoint(c)&&Object.keys(c).every(k=>["x","y","kind","deferred"].includes(k))&&
      (c.kind===undefined||["elite","boss"].includes(c.kind)),"coffre");
    if(Object.hasOwn(c,"deferred"))require(c.deferred===true&&c.kind!==undefined&&automaticChestContact(s,c),"coffre différé");
  }
  for(const ev of d.events)require(record(ev)&&integer(ev.tick)&&typeof ev.text==="string"&&ev.text.length<=200,"événement");
  return s;
}

function validateStationRun(s) {
  const st=s.station;
  const stamp=t=>integer(t) && t<=s.tick;
  require(record(st) && Array.isArray(st.parts) && new Set(st.parts).size===st.parts.length &&
    st.parts.every(id=>STATION.lockers.some(locker=>locker.id===id)) &&
    (st.upgrade===null || Object.hasOwn(SEEGSON_UPGRADES,st.upgrade)) &&
    ["empty","held","placed","armed","spent"].includes(st.device) && typeof st.unlocked==="boolean" &&
    finite(st.batonHeading) && Math.abs(st.batonHeading)<=Math.PI && (st.batonAt===-1 || stamp(st.batonAt)) &&
    typeof st.batonHit==="boolean" && (st.interactAt===-1 || stamp(st.interactAt)) && (st.deployAt===-1 || stamp(st.deployAt)), "atelier Seegson");
  const liveDevice=["placed","armed","spent"].includes(st.device);
  require(liveDevice ? point(st.gadget) && fits(s.grid,st.gadget.x,st.gadget.y,s.p.r) &&
    stamp(st.gadget.phaseAt) && st.deployAt>=0 &&
    st.gadget.phaseAt===st.deployAt+({placed:0,armed:32,spent:60})[st.device] &&
    (st.device==="spent" || s.tick-st.deployAt<(st.device==="placed"?32:60)) : st.gadget===null, "pose de l’IEM");
  require((st.device==="empty" || st.parts.length===2) && (!st.unlocked || st.device==="spent") &&
    (!s.terminal.activated || st.unlocked) && (s.state!=="won" || s.terminal.activated), "cycle du transit");
  // The second component grants the only level. A Joe can strike fatally on the pickup tick.
  const pending=st.parts.length===2 && !st.upgrade && s.state!=="dead";
  require((s.state==="upgrade")===pending &&
    (pending ? s.offers.length===3 && new Set(s.offers).size===3 : true) &&
    (st.parts.length===2 ? (s.p.level===2 && s.p.xp===0) || (s.state==="dead" && s.p.level===1 && s.p.xp===8) :
      !st.upgrade && s.p.level===1 && s.p.xp===4*st.parts.length), "spécialisation de maintenance");
  require(s.enemies.length===STATION.sentries.length && s.enemies.every(e=>e?.type==="working_joe") &&
    s.kills===0 && s.supportWeapons.length===0 && s.sentries.length===0 &&
    !s.bossSpawned && !s.bossDefeated && !s.evolved, "équipe de maintenance");
}

export function savedContractState(raw,missionId) {
  if (!raw) return null;
  try {
    const run=restoreRun(raw);
    if (run.missionId!==missionId) return null;
    if (run.state==="won") return "complete";
    if (run.state==="dead") return "lost";
    return "playing";
  } catch { return null; }
}

export function savedQueenState(raw) { return savedContractState(raw,QUEEN_MISSION); }
