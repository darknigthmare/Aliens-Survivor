import {groundScale, setContextProjection, screenDirectionToWorld, initialiseMissionView, validMissionView, depthSorted} from "./mission-projection.mjs";
import {bindMissionViewControls, selectedMissionView} from "./mission-view-ui.mjs";
import {drawIndividualWeapon,individualSpriteMenuLabel} from "./individual-sprites-v145.mjs";
import {individualTerrainImages,attachIndividualBriefingArt} from "./individual-scenery-v145.mjs";
import {supportsDynamicAlert,alertSummary} from "./dynamic-alert.mjs";
import {sasDefenseStatus} from "./success-stats.mjs";
import {missionAccess,profileAccessReason,recordProgress,OPERATION_UNLOCK_TICKS} from "./progression.mjs";
import {extractionStatus} from "./extraction-hold.mjs";
import {survivalGuide,guideCommand} from "./survival-guide.mjs";
import {doorPressureStatus} from "./door-pressure.mjs";
import {awarenessTicks} from "./passives.mjs";
import {attachedHugger,huggerGrabNotice} from "./hugger-grab.mjs";
import {HUNT_MISSION,isHunt,huntUnlocked} from "./hunt.mjs";
import {ENDLESS_MISSION,isEndless,endlessUnlocked,endlessCycle} from "./endless.mjs";
import {DIFFICULTIES,DEFAULT_DIFFICULTY,difficultyDefinition,difficultyOf,difficultySupported} from "./difficulty.mjs";
import {enemyInView} from "./render-bounds.mjs";
import {TerrainCache} from "./terrain-cache.mjs";
import {drawShoulderLamp} from "./deck-light.mjs";
import {bindFullscreen} from "./display-mode.mjs";
import {loadOutpostStructure,drawServiceStructures,drawOutpostElite} from "./outpost-structure.mjs";
import {drawKestrel} from "./kestrel-art.mjs";
import {drawArmeProfil} from "./silhouettes-v176.mjs";
import {boucheHerosDebout} from "./heros-debout-v180.mjs";
import {drawFranchiseEnemy,drawFranchiseElite} from "./franchise-art.mjs";
import {drawRequisitionButton} from "./requisitions.mjs";
import {hasArsenal,renderArsenal} from "./arsenal-panel.mjs";
import {loadProfile,saveProfile,runMeta,settleRun,crewLocked,weaponLocked,UNLOCKS,META_MISSIONS,PROFILE_KEY} from "./meta.mjs";
import {renderMetaPanel} from "./meta-panel.mjs";
import {rulesAllowKit,dailySeed,RULE_MISSIONS,has as hasDirective} from "./rules.mjs";
import {loadStationSprites,drawStationTile,drawStationSite,drawStationPeopleAndProps,drawStationGuide} from "./seegson-art.mjs";
import {f44Contact,deferredChest} from "./core.mjs";
import {drawF44Reticle} from "./rain.mjs";
import {fillCrewSelect, COLONIAL_CREW} from "./smartgun-crew.mjs";
import {missionFrame,frameBanner} from "./mission-frame.mjs";
import {derelictForme,derelictContratMoteur,derelictLieu,derelictTitre,derelictBriefing,derelictSansFinDuLien,DERELICT_SANS_FIN,ouvrirDerelictSansFin,cloreDerelictSansFin,derelictBilan,derelictGuide,derelictEnregistrer} from "./derelict-formes-v144.mjs";const derelictFormeVue=derelictForme(location.search); // v1.44 : trois formes de la Survie du Derelict
import {carteDuLien,ouvrirSansFin,avancerSansFin,abandonnerSansFin,cloreSansFin,bilanSansFin,guideSansFin,etiquetteSansFin} from "./cartes-sans-fin-v142.mjs";
import {crewDisplayName,filmHero} from "./era-labels.mjs";
import {BATON,SEEGSON_MISSION,SEEGSON_UPGRADES,batonDelay,stationGoal,stationInstruction} from "./seegson-contract.mjs";
import {QUEEN_MISSION,isQueenSite,NEST,queenInstruction,queenObjective} from "./queen-site.mjs";
import {loadBroodSprites,drawBroodTile,drawBroodSite,drawBroodQueen,drawBroodEgg,drawBroodGuide} from "./queen-art.mjs";
import {loadOrdnance,drawFlare,drawThrownGrenade,drawGrenadeImpact,drawEvolutionZone,drawEvolutionProjectile} from "./ordnance-art.mjs";
import {drawFieldCase,loadFieldCaseArt,fieldCaseCapacity,withinCaseReach} from "./field-case.mjs";
import {drawNoisemaker} from "./noisemaker.mjs";
import {prepareFieldAudio,refreshFieldSettings} from "./field-audio.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
import {drawFieldFx,fieldBed} from "./field-fx.mjs";
import {TICK,TILE,COLS,ROWS,DURATION,create,step,choose,nextChestPage,cancelChestChoice,eligibleEvolutions,refreshRequisitions,refreshedOffers,refreshesLeft,canBanish,banishOffer,canSkip,skipLevel,banishable,SKIP_XP_RATIO,WEAPON_DEFS,weaponDefinition,needed,xpNeeded,passiveSlots,PASSIVE_IDS,PASSIVE_LABELS,passiveRank,MISSION_DEFS,clearLine,cacheCount,canExtract,isEnemyConcealed,sceneOf} from "./core.mjs";
import {SAVE_KEY,serializeRun,restoreRun,savedContractState} from "./save.mjs";
import {sampleGamepad} from "./gamepad.mjs";
import {HERO_DEFS,heroCooldownLeft,heroActive} from "./heroes.mjs";
import {SURVIVAL,SURVIVAL_MISSION,SURVIVAL_APC_MISSION,isSurvival,survivalTimeline,RUN_MISSIONS,weaponAllowedIn,crewAllowedIn,starterWeapon,singleContinuity,isFilmSurvival,AMBUSH,breathPhase} from "./survival.mjs";
import {SECTOR_MODULES} from "./survival-sector.mjs";
import {drawSamples} from "./survival-samples.mjs";
import {survivalReport,retrySettings} from "./survival-report.mjs";
import {planOfSector} from "./film-sectors.mjs";
import {filmSectorDef,drawFilmTile,drawFilmSector,drawFilmFixtures} from "./film-sector-art.mjs";
import {CHAMBER_MODULES} from "./queen-chamber.mjs";
import {BETTY_MISSION,BETTY,bettyObjective,bettyInstruction,bettyReady} from "./betty.mjs";
import {closedInstruction,closedObjective} from "./cartes-fermees-v142.mjs";
import {drawClosedTile,drawClosedMap} from "./cartes-fermees-v142-art.mjs";
import {drawEgg, loadEggSprites, drawFacehugger, loadFacehuggerSprites,drawHuggerGrab} from "./ovomorph.mjs";
import { drawRadar, drawSensorWarnings, loadTrackerViewer } from "./radar.mjs";
import {drawDarkness} from "./sensing-view.mjs";
import {drawUtilityEffect,drawAcidShield} from "./utility-art.mjs";
import { drawSentry, loadSentrySprites } from "./sentry.mjs";
import {sentryIntegrity} from "./deployment-evolutions.mjs";
import {loadContainmentSprites, drawContainmentSite, drawChestburster, containmentMessage} from "./containment.mjs";
import {loadOutpostContacts,drawArchiveDrone,drawArchiveRemains,drawOutpostMine,drawSecuritySynth} from "./outpost-contacts.mjs";
import {drawWarrior,loadWarriorSprites,warriorDrillMessage,loadWarriorRemainsSprites,drawWarriorRemains} from "./warrior.mjs";
import {drawSpitter, drawSpitterShot, loadSpitterSprites} from "./spitter-art.mjs";
import {initM577Viewer} from "./m577-viewer.mjs";
import {drawMarine, loadMarineSprites} from "./marine.mjs";
import {armesV142MenuOptions, drawArmeBlockout} from "./armes-v142.mjs";
import {lot2MenuOptions, drawLot2Arme} from "./contenu-lot2-v142.mjs";
import {etiquettesMontages} from "./montages-v143.mjs";
import {lot3MenuOptions, drawLot3Arme, drawLot3Pnj, lot3PnjBilan} from "./contenu-lot3-v142.mjs";
import {lot4MenuOptions, drawLot4Arme, drawLot4Poste, lot4PosteBilan} from "./contenu-lot4-v143.mjs";
import {activerEvenementsV143} from "./survie-evenements-v143.mjs";import {dessinerVaguesV143,panneauOrdresV143} from "./survie-v143-panel.mjs";activerEvenementsV143(true); // v1.43
import {dessinerButin, butinLignes} from "./survie-butin-v143.mjs";
import {avisContratVerrouille,canalCarteFermee,dessinerFlecheObjectif,titreContrat,indiceOperateurs,afficherIndiceOperateurs} from "./lisibilite-v143.mjs"; // v1.43 : lisibilité (bible 178 §8)
import {ARCHETYPE_EQUIPMENT} from "./archetypes-v142.mjs";
import {dessinerPurge} from "./survie-purge-v143.mjs";
import {activerGenre2Vue,dessinerGenre2,dessinerGenre2Ecran,panneauGenre2,genre2Lignes} from "./survie-genre2-v143.mjs";import {courteDuree,courteHorloge,courteLibelle} from "./survie-courte-v143.mjs";import {runScore as scoreGenre2} from "./meta.mjs";activerGenre2Vue();import {grilleDe} from "./grille-v144.mjs";import {activerQuartiersVue,dessinerCaseQuartier,dessinerQuartiers,dessinerGarnitureQuartiers,dessinerArchitectureQuartiers,quartiersCanal} from "./quartiers-v144.mjs";activerQuartiersVue();import {activerQuartiersCartesVue} from "./quartiers-cartes-v144.mjs";activerQuartiersCartesVue();import {activerQuartiersSurviesVue} from "./quartiers-survies-v144.mjs";activerQuartiersSurviesVue();import {activerQuartiersDerelictVue} from "./quartiers-derelict-v144.mjs";activerQuartiersDerelictVue(); /* v1.44 : plan en quartiers, &plan=ancien pour l’ancien */ // v1.43, second lot
import {activerTerrainVue,terrainEntree,dessinerTerrain,dessinerTerrainEcran} from "./terrain-v144.mjs";activerTerrainVue(); // v1.44 : terrain utilisable (touche T)

import {drawAcid, loadAcidSprites} from "./acid.mjs";
prepareOfflineNavigation(()=>{
  const saved=localStorage.getItem(SAVE_KEY);
  return {queen:savedContractState(saved,QUEEN_MISSION) || "new",seegson:savedContractState(saved,SEEGSON_MISSION) || "new"};
});
import {loadOutpostFixtures, drawOutpostFixtures, drawOutpostFreight, drawFloorZones, drawFloodMotion} from "./outpost-fixtures.mjs";
import {volumeGrille} from "./relief-v174.mjs";
import {environmentPropArtwork} from "./environment-prop-art-v166.mjs";
import {loadHangarSprites, drawDeckTile, drawBulkhead, drawRelay, drawArchive, drawEvolutionChest} from "./hangar-art.mjs";
import {ouverturePorte} from "./portes-v170.mjs";
import {texturesDuFilm,imagesTexturesV170} from "./textures-v170.mjs";
import {dessinerPropV170} from "./props-v170.mjs";
const portesVue=new Map(); // v1.70 : ouverture lissée des portes, par identifiant
import {drawInteractivePropLabel} from "./interactive-prop-art-v164.mjs";
import {drawEquipmentPropLabel,updateEvolutionChestPreview} from "./interactive-prop-art-v165.mjs";
import {panneauLargage,caisseOuverte,caisseChoisie,toucheCaisseRefusee} from "./largage-panneau-v144.mjs";import {activerRetourneeVue,armerRetournee,retourneeOptions,retourneeProposee,retourneeLignes} from "./carte-retournee-v144.mjs";activerRetourneeVue(); // v1.44 : panneau du largage, carte retournée

prepareFieldAudio();
initM577Viewer();
attachIndividualBriefingArt();
const refreshButton=document.getElementById("refresh-offers");
refreshButton.onclick=()=>refreshRequisitions(s);
const chestNext=document.getElementById("chest-next"),chestCancel=document.getElementById("chest-cancel");
const chestPreview=document.getElementById("chest-preview");
chestNext.onclick=()=>{nextChestPage(s);previous="";};chestCancel.onclick=()=>{cancelChestChoice(s);previous="";};
// v1.23 (BL-COH-25): « Passer » gives 10 % of the level as samples; « Écarter » removes a card for the run.
const skipButton=document.getElementById("skip-level"),banishButton=document.getElementById("banish-mode");
let banishMode=false;
function skipOffer(){banishMode=false;skipLevel(s);}
function toggleBanish(){banishMode=!banishMode && !!s.levelTools?.banish && s.offers.some(id=>canBanish(s,id));previous="";}
function pickOffer(id){
  if (id===undefined) return;
  if (banishMode) {if (banishOffer(s,id)) banishMode=false;previous="";return;}
  const largage=caisseOuverte(s);if(choose(s,id)&&largage)caisseChoisie(s);
}
skipButton.onclick=skipOffer;
banishButton.onclick=toggleBanish;
// v1.23 (BL-COH-07): local profile, permanent requisitions, unlocks. Never sent anywhere.
let storage=null;try{storage=localStorage;}catch{/* private mode: profile stays in memory */}
const loadedProfile=loadProfile(storage);
let profile=loadedProfile.profile,settledRun=null;
const runReport=document.getElementById("run-report");
const metaBody=document.getElementById("meta-body");
function persistProfile(){saveProfile(storage,profile);renderMetaPanel(metaBody,profile,persistProfile,{onDaily:startDaily});syncLoadout();}
// v1.24: the profile's chosen directives and alert apply to Survie and Extraction; a tracker kit drops « Silence radio ».
function runRules(missionId,weaponId,crewId){
  if (!RULE_MISSIONS.has(missionId)) return {directives:[],alert:0,daily:""};
  const rules={directives:[...profile.choices.directives],alert:profile.choices.alert,daily:""};
  if (!rulesAllowKit(rules,weaponId,crewId)) rules.directives=rules.directives.filter(id=>id!=="silence");
  return rules;
}
function createForView(...args) { args[4]=retourneeOptions(args[2],args[4]??{});const run=create(...args);run.viewProjection=selectedMissionView();return run; }
function startDaily(date,missionId="mission_survival"){
  s=createForView(dailySeed(date),"weapon_m41a",missionId,"marine",{difficulty:DEFAULT_DIFFICULTY,rules:{directives:[],alert:0,daily:date}});
  showRunLoadout();keys.clear();previous="";acc=0;banishMode=false;preflight=false;
  reload=interact=deploy=door=noisemaker=medical=ability=false;closeConsole();
  runReport.textContent="Défi quotidien du "+date+" · Colonial Marine : seed partagée, sans réquisition.";
}
function settle(){
  if(densityBench)return; // A debug stress scene never grants credits, unlocks or Dossiers.
  settledRun=s;derelictEnregistrer(storage,s,enSansFin()?null:derelictFormeVue);
  if(enSansFin()){sansFinBilan=derelictBilan(sansFin.variante,bilanSansFin((sansFin.variante===DERELICT_SANS_FIN?cloreDerelictSansFin:cloreSansFin)(sansFin,storage??{getItem:()=>null,setItem(){throw new Error("stockage indisponible");}}),sansFin.variante));runReport.textContent=sansFinBilan.resume;return;}
  const result=settleRun(profile,s);
  if (!result) {runReport.textContent="Résultat déjà enregistré sur ce profil.";return;}
  persistProfile();
  const unlocked=result.unlocked.length?" Débloqué : "+result.unlocked.map(id=>UNLOCKS.find(u=>u.id===id)?.label ?? id.split(":").at(-1).replaceAll("_"," ")).join(", ")+".":"";
  runReport.textContent="Fin de partie · "+difficultyOf(s).label+" · score "+result.score.toLocaleString("fr-FR")+" · +"+result.credits+" crédits de réquisition."+unlocked;
}
const rankPanel=document.querySelector(".rank-panel");
const rankTitle=document.getElementById("rank-title");
const medicalButton=document.getElementById("medical");
const medicalControls=document.getElementById("medical-controls");
const medicalSprites=loadFieldCaseArt();
const lureButton=document.getElementById("noisemaker");
const lureCount=document.getElementById("noise-count");
const lureControls=document.getElementById("noise-controls");
const ordnance=loadOrdnance();
const lureSprite=new Image();
lureSprite.src=new URL("../assets/equipment/noisemaker/field.png",import.meta.url);
const acidSprites = loadAcidSprites();
const hangarSprites = loadHangarSprites();
const terrainCache=new TerrainCache();
const outpostFixtures = loadOutpostFixtures();
const serviceStructures = loadOutpostStructure();
const marineSprites = loadMarineSprites();
const spitterSprites = loadSpitterSprites();
const warriorSprites = loadWarriorSprites();
const warriorRemainsSprites = loadWarriorRemainsSprites();
const outpostContacts = loadOutpostContacts();
const containmentSprites = loadContainmentSprites();
const sentrySprites = loadSentrySprites();
const trackerViewer = loadTrackerViewer();
const eggSprites = loadEggSprites();
const facehuggerSprites = loadFacehuggerSprites();
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d"),hud=document.querySelector("#hud"),status=document.querySelector("#status"),choices=document.querySelector("#choices");
const entryParams=new URLSearchParams(location.search);
const rawContract=derelictContratMoteur(entryParams.get("contrat"));
const modeLocked=id=>!missionAccess(profile,id).allowed;
// Historical runs are decoded before applying the new gates; only their saved kit
// may use the compatibility permission. New deployments always pass without run.
let entryRun=null,entryAccessNotice="";
if(Object.hasOwn(MISSION_DEFS,rawContract)&&entryParams.get("reprendre")==="1"){
  try{
    const old=restoreRun(storage?.getItem(SAVE_KEY));
    const reason=profileAccessReason(profile,old.missionId,{run:old,crewId:old.crewId,weaponId:old.weaponId});
    if(old.missionId===rawContract&&!reason)entryRun=old;
    else if(old.missionId===rawContract)entryAccessNotice=reason;
  }catch{/* The save is kept untouched if it cannot be decoded. */}
}
if(Object.hasOwn(MISSION_DEFS,rawContract)&&!entryRun&&modeLocked(rawContract))entryAccessNotice=avisContratVerrouille(MISSION_DEFS[rawContract].label,missionAccess(profile,rawContract).reason,MISSION_DEFS.mission_extract.label);
const requestedContract=entryRun?rawContract:modeLocked(rawContract)?null:rawContract;
let broodSprites, stationSprites;
let s=Object.hasOwn(MISSION_DEFS,requestedContract) ? createForView(12345,MISSION_DEFS[requestedContract].starter??starterWeapon(requestedContract),requestedContract,undefined,{difficulty:profile.choices.difficulty,meta:runMeta(profile,requestedContract),rules:runRules(requestedContract,MISSION_DEFS[requestedContract].starter??starterWeapon(requestedContract),"marine")}) : createForView(12345,"weapon_m41a","mission_extract",undefined,{difficulty:profile.choices.difficulty,meta:runMeta(profile,"mission_extract"),rules:runRules("mission_extract","weapon_m41a","marine")}),keys=new Set(),last=performance.now(),acc=0,previous="",reload=false,interact=false,deploy=false,door=false,noisemaker=false,medical=false,ability=false;
// ?densite=N : banc d’essai de rendu (BL-COH-22). N Guerriers immortels autour du Marine ; les
// temps d’image sont exposés dans window.densityBench. Aucun effet sur une partie normale.
const densityCount=Number(entryParams.get("densite"));
const densityBench=Number.isInteger(densityCount)&&densityCount>0&&densityCount<=3000 ? {count:densityCount,frames:[],workFrames:[],terrain:terrainCache.stats} : null;
if (densityBench) { const {benchRun}=await import("./density-bench.mjs"); s=benchRun(densityCount,{franchise:entryParams.get("franchise")==="1"}); densityBench.count=s.enemies.length; window.densityBench=densityBench; }
// BL-LORE-23 : « ?contrat=…&sansfin=1 » enrobe la Survie de film en carte sans fin. La séance ne
// vaut que pour sa propre partie : tout autre déploiement redevient un contrat ordinaire.
let sansFin=null,sansFinBilan=null;
const enSansFin=()=>sansFin?.run===s;
function armerSansFin(){sansFinBilan=null;const v=sansFin?.variante??carteDuLien(entryParams)??derelictSansFinDuLien(entryParams);sansFin=v===DERELICT_SANS_FIN?ouvrirDerelictSansFin(s):ouvrirSansFin(s,v);}
if(!entryRun&&!densityBench&&(carteDuLien(entryParams)??derelictSansFinDuLien(entryParams))?.mission===requestedContract&&(carteDuLien(entryParams)||derelictLieu(s)))armerSansFin();
if(validMissionView(entryParams.get("vue")))s.viewProjection=entryParams.get("vue");
if(entryRun){
  s=entryRun;if(s.state==="run")s.paused=true;
  document.querySelector("#save-status").textContent="Partie restaurée.";
}
initialiseMissionView(s,{storage,resumed:!!entryRun});
const refreshMissionView=bindMissionViewControls({getRun:()=>s});
const element=id=>document.getElementById(id);
const consolePanel=element("field-console");
const panes=[...consolePanel.querySelectorAll("[data-pane]")];
const consoleShot=element("console-shot");
const defaultScene=consoleShot.src;
const stationScene=new URL("../assets/briefing/seegson-platform.webp",import.meta.url);
const queenScene=new URL("../assets/briefing/queen-gantry.webp",import.meta.url);
const radarScreen=element("motion-display").getContext("2d");
const healthTrack=document.querySelector(".health-track i");
const vitals=document.querySelector(".vitals");
const xpMeter=element("field-xp");
const instruments=Object.fromEntries(["contract-name","field-channel","field-operator","field-weapon","field-level","field-clock",
  "ammo-label","ammo-number","vital-number","console-operation"].map(id=>[id,element(id)]));
let consoleScreen="";
let preflight=!densityBench && !Object.hasOwn(MISSION_DEFS,requestedContract);
const titles={pause:"Pause",arsenal:"Arsenal et passifs",log:"Journal de terrain",controls:"Commandes",settings:"Réglages",deployment:"Déploiement"};
const arsenalButton=consolePanel.querySelector('[data-screen="arsenal"]');
if (preflight) s.paused=true;
bindFullscreen(element("fullscreen"));
const showControls=element("on-screen-controls");
const touchDevice=matchMedia("(pointer:coarse),(max-width:700px)");
let customControls;
try{customControls=localStorage.getItem("as-combat-controls");}catch{}
function syncTouchControls(){
  showControls.checked=customControls===null || customControls===undefined ? touchDevice.matches : customControls==="on";
  document.body.classList.toggle("show-controls",showControls.checked);
}
syncTouchControls();
touchDevice.addEventListener("change",syncTouchControls);
showControls.onchange=()=>{
  customControls=showControls.checked?"on":"off";
  try{localStorage.setItem("as-combat-controls",customControls);}catch{}
  syncTouchControls();
};

function write(node,text) {
  if (node.textContent!==text) node.textContent=text;
}
function channel(mission) {
  const film=filmSectorDef(mission,s.sector),ferme=canalCarteFermee(mission);
  if(ferme)return ferme;
  const lieu=quartiersCanal(s);if(lieu)return lieu; // v1.44 : un plan en quartiers nomme son lieu (Derelict)
  if(film)return film.place.split(/[,(]/,1)[0].trim()+" / Survie";
  return mission===SEEGSON_MISSION ? "Sévastopol / Maintenance" : isQueenSite(mission) ? "LV-426 / Processeur" : "Réseau tactique / Avant-poste";
}
function timecode(ticks) {
  const seconds=Math.floor(ticks/TICK);
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
function refreshAssignment() {
  const id=missionSelect.value;
  const brief=derelictBriefing(id===s.missionId&&derelictLieu(s)?derelictFormeVue:null)??document.querySelector('[data-briefing="'+id+'"]').textContent;
  // BL-LORE-01/05 : le cadre de la mission précède le résumé du contrat.
  const banner=frameBanner(missionFrame({mission:id,lieu:id===s.missionId?derelictLieu(s):null}),id);
  write(element("assignment-summary"),(banner?"["+banner+"] ":"")+brief.slice(brief.indexOf("·")+1).trim());
  showScene(id);
  write(instruments["console-operation"],(id===s.missionId?derelictTitre(s,derelictFormeVue):null)??MISSION_DEFS[id].label);
}
function showScene(id) {
  const scene=id===SEEGSON_MISSION ? stationScene : isQueenSite(id) ? queenScene : defaultScene;
  if(consoleShot.src!==String(scene)) consoleShot.src=scene;
  write(element("console-channel"),channel(id));
}
function refreshOptions(){
  let stored;
  try { stored=localStorage.getItem("as-volume"); } catch {}
  const fraction=stored==null || stored==="" ? .65 : Number(stored);
  const volume=element("volume");
  volume.value=Number.isFinite(fraction) ? String(Math.round(fraction*100)) : "65";
  write(element("volume-value"),volume.value+" %");
  const reduced=refreshFieldSettings(true);
  element("reduced").checked=reduced;
  document.body.classList.toggle("reduced",reduced);
}
function storeOption(key,value) {
  try { localStorage.setItem(key,value); }
  catch { write(saveStatus,"Impossible de mémoriser ce réglage sur cet appareil."); }
  refreshOptions();
}
element("volume").oninput=event=>storeOption("as-volume",String(Number(event.target.value)/100));
element("reduced").onchange=event=>storeOption("as-reduced-fx",event.target.checked?"1":"0");
addEventListener("storage",refreshOptions);
refreshOptions();

function openScreen(name) {
  const returningFromArsenal=consoleScreen==="arsenal" && name==="pause";
  if(name==="pause"){arsenalButton.hidden=!hasArsenal(s.missionId);element("abandon-sans-fin").hidden=!enSansFin();}
  if(name==="report"&&enSansFin()&&settledRun!==s)settle();
  if(name==="arsenal") {
    if(!hasArsenal(s.missionId)) return;
    renderArsenal(element("arsenal"),s);
  }
  if(name==="log") {
    const build=[weaponDefinition(s.weaponId).label+" "+s.p.rank+"/8"+(s.evolved?" ★":""),...s.supportWeapons.map(w=>WEAPON_DEFS[w.weaponId].label+" "+w.rank+"/8"+(w.evolved?" ★":"")),...etiquettesMontages(s)].join(" · ");
    const perks=PASSIVE_IDS.filter(id=>passiveRank(s,id)>0).map(id=>PASSIVE_LABELS[id]+" "+passiveRank(s,id)+"/5").join(" · ");
    const loadoutText=s.station ? (s.station.upgrade ? "Spécialisation · "+SEEGSON_UPGRADES[s.station.upgrade] : "") : "Armes "+(1+s.supportWeapons.length)+"/6 : "+build+" | Passifs "+passiveSlots(s)+"/6 : "+(perks||"—");
    write(element("build"),loadoutText);
  }
  consoleScreen=name;
  if(name==="settings") refreshOptions();
  const report=name==="report";
  const title = report&&enSansFin()&&sansFinBilan ? sansFinBilan.titre : report ? (s.state==="won" ? (isEndless(s.missionId)?"Retrait confirmé":"Extraction réussie") : "Signal perdu") : titles[name];
  write(element("console-title"),title);
  panes.forEach(pane=>pane.hidden=pane.dataset.pane!==name);
  if(name==="deployment") refreshAssignment();
  else {showScene(s.missionId);write(instruments["console-operation"],MISSION_DEFS[s.missionId].label);}
  element("console-back").hidden=name==="pause" || report || (preflight && name==="deployment");
  if(report) {
    saveStatus.textContent="";
    const stats=element("report-stats");
    stats.replaceChildren();
    const recap=survivalReport(s),panel=element("survival-report"),retry=element("retry-survival");
    const rows=[["Durée de mission",timecode(s.tick)],["Niveau atteint",s.p.level],["Neutralisations",s.kills],["Équipement",weaponDefinition(s.weaponId).label]];
    panel.hidden=!recap;
    retry.hidden=!recap || !retrySettings(profile,s);
    retry.disabled=retry.hidden;element("retournee-v144").hidden=retry.hidden||!retourneeProposee(s);
    retry.nextElementSibling.classList.toggle("primary",retry.hidden);
    if(recap){
      panel.dataset.result=s.state;
      write(element("report-heading"),recap.won?"Mission accomplie":"Dernier coup reçu");
      write(element("report-cause"),recap.cause);
      write(element("report-tip"),recap.tip);
      rows.push(["Élites éliminées",recap.elites],["Évolutions",recap.evolutions],["Graine du secteur",recap.sector],...butinLignes(s),...genre2Lignes(s),...retourneeLignes(s));
    }
    if(enSansFin()&&sansFinBilan){
      write(element("report-heading"),sansFinBilan.entete);write(element("report-cause"),sansFinBilan.cause);write(element("report-tip"),sansFinBilan.conseil);
      rows.push(...sansFinBilan.lignes);
    }
    {const pnjRow=lot3PnjBilan(s);if(pnjRow)rows.push(pnjRow);const posteRow=lot4PosteBilan(s);if(posteRow)rows.push(posteRow);} // troisième lot : sort du PNJ à secourir
    for (const [label,value] of rows) {
      const term=document.createElement("dt"),detail=document.createElement("dd");
      term.textContent=label;detail.textContent=value;stats.append(term,detail);
    }
  }
  if(!consolePanel.open) consolePanel.showModal();
  const pane=panes.find(pane=>!pane.hidden);
  const first=pane.querySelector("button:not([disabled]),select:not([disabled]),input:not([disabled]),a,summary") || element("console-back");
  if(report || returningFromArsenal || name==="arsenal") consolePanel.scrollTop=0;
  (returningFromArsenal ? arsenalButton : first).focus({preventScroll:true});
}
const gearDialog=element("equipment-viewer");
const gearLink=element("inspect-marine");
let gearFrame;
function closeGear() {
  if(!gearDialog.open) return;
  gearDialog.close();
  gearFrame.remove();
  gearFrame=null;
  gearLink.focus({preventScroll:true});
}
gearLink.addEventListener("click",event=>{
  event.preventDefault();
  if(gearDialog.open) return;
  gearFrame=document.createElement("iframe");
  gearFrame.name="survivor-armory";
  gearFrame.allow="gamepad";
  gearFrame.title="Inspection de l’équipement du Marine";
  gearFrame.src=gearLink.href;
  gearDialog.append(gearFrame);
  gearDialog.showModal();
  element("close-equipment").focus({preventScroll:true});
});
element("close-equipment").onclick=closeGear;
gearDialog.addEventListener("cancel",event=>{event.preventDefault();closeGear();});
window.addEventListener("message",event=>{
  if(gearFrame && event.source===gearFrame.contentWindow && event.data?.survivorArmory==="close") closeGear();
});
function closeConsole() {
  consoleScreen="";
  if(consolePanel.open) consolePanel.close();
  canvas.focus({preventScroll:true});
}
function returnFromScreen() {
  if(consoleScreen==="deployment" && preflight) return;
  if(consoleScreen==="pause") return toggle();
  if(consoleScreen==="report") return;
  openScreen(s.state==="won" || s.state==="dead" ? "report" : preflight ? "deployment" : "pause");
}
element("console-back").onclick=returnFromScreen;
consolePanel.addEventListener("cancel",event=>{event.preventDefault();returnFromScreen();});
rankPanel.addEventListener("cancel",event=>{event.preventDefault();if(s.pendingChest){cancelChestChoice(s);previous="";}});
for (const button of consolePanel.querySelectorAll("[data-screen]")) {
  button.onclick=()=>{saveStatus.textContent="";openScreen(button.dataset.screen);};
}
element("resume").onclick=()=>toggle();
element("abandon-sans-fin").onclick=()=>{if(enSansFin()&&abandonnerSansFin(sansFin)){saveStatus.textContent="";closeConsole();}};
element("retry-survival").onclick=()=>{
  if(consoleScreen!=="report")return;
  refreshProfileAccess();
  const options=retrySettings(profile,s);
  if(!options){
    entryAccessNotice="Ce départ n’est plus disponible avec votre profil actuel.";
    syncLoadout();openScreen("deployment");return;
  }
  const encore=enSansFin();
  if(s.retournee)armerRetournee(s.retournee.regles);s=createForView(s.seed,s.weaponId,s.missionId,s.crewId,options);armerRetournee(null);
  if(encore)armerSansFin();
  releaseInputs();banishMode=false;preflight=false;previous="";entryAccessNotice="";
  saveStatus.textContent="";runReport.textContent="";
  showRunLoadout();closeConsole();
};
element("retournee-v144").onclick=()=>{if(consoleScreen!=="report"||!retourneeProposee(s))return;armerRetournee(s.rules);element("retry-survival").onclick();armerRetournee(null);};
element("deployment-load").onclick=()=>element("load").click();
function syncScreens() {
  if (s.state==="upgrade") {
    if(consolePanel.open) closeConsole();
    if(!rankPanel.open) rankPanel.showModal();
    return;
  }
  if(rankPanel.open) { rankPanel.close(); canvas.focus({preventScroll:true}); }
  if (consolePanel.open) return;
  if (s.state==="dead" || s.state==="won") openScreen("report");
  else if (s.paused) openScreen(preflight ? "deployment" : "pause");
}
const guidePanel=element("survival-guide"),guideArrow=element("survival-direction");
const guidePhase=element("survival-phase"),guideGoal=element("survival-objective");
const guideDistance=element("survival-distance"),guideAction=element("survival-command");
function updateSurvivalGuide(guide){
  if(guidePanel.hidden===!!guide)guidePanel.hidden=!guide;
  if(!guide)return;
  const {stage,phase,signal,objective,command,waypoint,distance,seconds}=guide;
  if(guidePanel.dataset.stage!==stage)guidePanel.dataset.stage=stage;
  if(guidePanel.dataset.phase!==phase)guidePanel.dataset.phase=phase;
  if(guidePanel.dataset.command!==(command||""))guidePanel.dataset.command=command||"";
  write(guidePhase,signal);
  write(guideGoal,objective);
  write(guideDistance,seconds!=null?seconds+" s":distance?distance+(distance>1?" cases":" case"):"");
  write(guideAction,guideCommand(command,padSample?.index!=null?"gamepad":showControls.checked?"touch":"keyboard"));
  if(guideArrow.hidden===!!waypoint)guideArrow.hidden=!waypoint;
  if(waypoint){
    const [arrow,label]=waypoint.x>s.p.x?["→","À droite"]:waypoint.x<s.p.x?["←","À gauche"]:
      waypoint.y<s.p.y?["↑","Vers le haut"]:["↓","Vers le bas"];
    if(guideArrow.textContent!==arrow){write(guideArrow,arrow);guideArrow.setAttribute("aria-label",label);}
  }
}
function updateInstruments(batonReady,t) {
  const p=s.p, station=s.missionId===SEEGSON_MISSION;
  write(instruments["field-clock"],t);
  write(instruments["field-operator"],station ? "Technicienne" : crewDisplayName(s.missionId,s.crewId));
  write(instruments["vital-number"],p.hp+"/"+p.maxHp);
  const hpPercent=100*Math.max(0,p.hp)/p.maxHp+"%";
  if (healthTrack.style.width!==hpPercent) healthTrack.style.width=hpPercent;
  const low=String(p.hp<p.maxHp/3);
  if(vitals.dataset.low!==low) vitals.dataset.low=low;
  write(instruments["field-weapon"],weaponDefinition(s.weaponId).label);
  write(instruments["ammo-label"],station ? "Charge" : p.reload ? "Recharge" : "Chargeur / "+p.mag);
  write(instruments["ammo-number"],station ? (batonReady?"OK":"…") : String(p.ammo).padStart(2,"0"));
  write(instruments["field-level"],"Niv. "+p.level);
  const threshold=xpNeeded(s);
  if(xpMeter.max!==threshold) xpMeter.max=threshold;
  if(xpMeter.value!==p.xp) xpMeter.value=p.xp;
  const alert=element("field-alert"),risk=alertSummary(s);
  alert.hidden=!supportsDynamicAlert(s);write(alert,"Alerte "+risk.current+"/"+risk.maximum);
  alert.title="Départ "+risk.initial+" · "+risk.objectives+" objectifs bruyants · apparitions +"+Math.round((risk.spawn-1)*100)+" % · nouveaux contacts +"+Math.round((risk.enemyHp-1)*100)+" % PV · bonus d’alerte XP +"+Math.round((risk.xp-1)*100)+" %";
  const sas=element("field-sas"),defence=sasDefenseStatus(s);
  sas.hidden=!defence.available||(!defence.ticks&&!defence.complete);
  write(sas,"Sas "+(defence.complete?60:defence.seconds)+"/60 s");
  sas.title="Rester au même sas sous pression hostile · meilleur maintien "+Math.floor(defence.bestTicks/TICK)+"/60 s"+(isEndless(s.missionId)?" · aucun déblocage en Infini":"");
}
let viewWidth=960,viewHeight=540;
function resizeField() {
  const {width,height}=canvas.getBoundingClientRect();
  if(!width || !height) return;
  const scale=Math.max(width/(COLS*TILE),height/(ROWS*TILE),Math.min(width/360,Math.max(width/1060,height/620,.64)));
  viewWidth=Math.max(1, Math.min(COLS*TILE,Math.round(width/scale)));
  viewHeight=Math.max(1, Math.min(ROWS*TILE,Math.round(height/scale)));
}
resizeField();
new ResizeObserver(resizeField).observe(canvas);

const keymap={w:"up",z:"up",arrowup:"up",a:"left",q:"left",arrowleft:"left",s:"down",arrowdown:"down",d:"right",arrowright:"right"};
addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  if(gearDialog.open) return;
  if(consolePanel.open) {
    if(k==="p" && !e.repeat && !preflight && s.state==="run" && !e.target.closest("input,select")) {e.preventDefault();toggle();}
    return;
  }
  if(s.state==="upgrade") {
  if(toucheCaisseRefusee(s,k)){e.preventDefault();return;}
  if (k==="r") {e.preventDefault();if (!e.repeat) {if(s.pendingChest)nextChestPage(s);else refreshRequisitions(s);}return;}
  if (k==="x") {e.preventDefault();if (!e.repeat) skipOffer();return;}
  if (k==="b") {e.preventDefault();if (!e.repeat) toggleBanish();return;}
  if (/^[1-3]$/.test(k) && !e.repeat) { e.preventDefault(); pickOffer(s.offers[Number(k)-1]); return; }
  const direction={arrowleft:-1,arrowup:-1,arrowright:1,arrowdown:1}[k];
  if (direction && choices.children.length) {
    const buttons=[...choices.children],current=buttons.indexOf(document.activeElement);
    buttons[current<0 ? 0 : (current+direction+buttons.length)%buttons.length].focus();e.preventDefault();return;
  }
}
if(s.state!=="run" || s.paused) return;
if(keymap[k]){keys.add(keymap[k]);e.preventDefault();}
if(k===" "&&!e.target.closest?.("button, select, input"))e.preventDefault();
if(!e.repeat){
  if(k==="r")reload=true;if(k==="e")interact=true;if(k==="f")deploy=true;
  if(k==="g")door=true;if(k==="v")noisemaker=true;if(k==="h")medical=true;
  if(k===" ")ability=true;
  if(k==="p" || k==="escape"){e.preventDefault();toggle();}
}
});
addEventListener("keyup",e=>keys.delete(keymap[e.key.toLowerCase()]));
let padSample = null;
let gamepadAllowed = true;
const padStatus = document.querySelector("#pad-status");

function releaseInputs() {
  keys.clear();
  reload = interact = deploy = door = noisemaker = medical = ability = false;
  acc = 0;
}
function suspend() {
  releaseInputs();
  padSample = null;
  if (s.state === "run") s.paused = true;
}
addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => { if (document.hidden) suspend(); });
for(const b of document.querySelectorAll("[data-key]")){
  // Movement is handled by pointer capture. Suppress the synthetic tap when
  // a choice opens over the held direction before the finger is released.
  b.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});
  b.addEventListener("pointerdown",e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});
  for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>keys.delete(b.dataset.key));
}
function toggle(){
  if(s.state!=="run" || preflight) return;
  if(s.paused){
    const reason=profileAccessReason(profile,s.missionId,{run:s,crewId:s.crewId,weaponId:s.weaponId});
    if(reason){saveStatus.textContent=reason;openScreen("pause");return;}
  }
  releaseInputs();
  s.paused=!s.paused;
  if(s.paused) openScreen("pause");
  else closeConsole();
}
document.querySelector("#door").onclick=()=>door=true;
const saveStatus=document.querySelector("#save-status");
const missionSelect = document.querySelector("#mission"), loadoutSelect = document.querySelector("#loadout");
// v1.42 : armes du lot BL-LORE-22, ajoutées au menu (visuel BLOCKOUT).
for (const o of [...armesV142MenuOptions(), ...lot2MenuOptions(), ...lot3MenuOptions(), ...lot4MenuOptions()]) if (!loadoutSelect.querySelector('option[value="' + o.id + '"]')) loadoutSelect.add(new Option(individualSpriteMenuLabel(o.id,o.label), o.id));
const crewSelect = document.querySelector("#crew");
const difficultySelect=document.getElementById("difficulty");
for(const definition of DIFFICULTIES)difficultySelect.add(new Option(definition.label,definition.id));
function showDifficultySummary(){
  const def=difficultyDefinition(difficultySelect.value)??difficultyDefinition(DEFAULT_DIFFICULTY);
  document.getElementById("difficulty-summary").textContent=difficultySupported(missionSelect.value)?def.description+" Choix appliqué au prochain déploiement.":"Ce scénario conserve les règles Colonial Marine.";
}
function syncDifficulty(){
  difficultySelect.disabled=!difficultySupported(missionSelect.value);
  difficultySelect.value=difficultySelect.disabled?DEFAULT_DIFFICULTY:profile.choices.difficulty;
  showDifficultySummary();
}
difficultySelect.onchange=()=>{profile.choices.difficulty=difficultySelect.value;persistProfile();};
// Run missions need a lethal start: the tracker goes to Hudson (backup M41A),
// and Archives alone may field the F44AA (bible 06 §continuités, décision du 5 décembre 2026).
function lethalStartOnly(missionId) { return RUN_MISSIONS.has(missionId) && !isSurvival(missionId); }
function filterLoadouts() {
  const mission = missionSelect.value;
  for (const option of loadoutSelect.options) {
    const def = WEAPON_DEFS[option.value];
    const silent = def?.damage === 0 && option.value !== "weapon_motion_tracker" && lethalStartOnly(mission);
    option.hidden = option.disabled = !weaponAllowedIn(mission, option.value) || Boolean(silent);
    // v1.23: Survie respects profile unlocks (bible 22 §4). The option stays visible with its condition.
    const locked = !option.hidden && (weaponLocked(profile,mission,option.value)||(option.value==="weapon_f44aa"&&crewLocked(profile,mission,"rain_carradine")));
    if (locked) option.disabled = true;
    option.textContent = option.dataset.label ??= option.textContent;
    if (locked) option.textContent += " · verrouillé";
  }
  if (loadoutSelect.selectedOptions[0]?.disabled) loadoutSelect.value = starterWeapon(mission);
}
function syncCrew(preferred = crewSelect.value) {
  const available = fillCrewSelect(crewSelect,loadoutSelect.value,preferred);
  // Les archétypes n'apparaissent qu'avec leur arme : la ligne dit lesquels, sans changer la règle.
  afficherIndiceOperateurs(crewSelect,indiceOperateurs(loadoutSelect.value,Object.entries(ARCHETYPE_EQUIPMENT),id=>COLONIAL_CREW[id]??id,id=>weaponDefinition(id).label,
    (crew,arme)=>crewAllowedIn(missionSelect.value,crew)&&weaponAllowedIn(missionSelect.value,arme)));
  if (lethalStartOnly(missionSelect.value) && loadoutSelect.value === "weapon_motion_tracker") {
    crewSelect.querySelector('option[value="marine"]')?.remove();
    if (crewSelect.value === "marine" || !crewSelect.value) crewSelect.value = "william_hudson";
  }
  // v1.25 : un héros hors de la continuité du contrat n'est pas proposé (bible 06).
  for (const option of [...crewSelect.options]) if (!crewAllowedIn(missionSelect.value, option.value)) option.remove();
  if (!crewSelect.value && crewSelect.options.length) crewSelect.value = crewSelect.options[0].value;
  // BL-LORE-04 : dans une Survie de film, le héros du film passe en tête et le héros par défaut
  // porte le libellé d'époque (nom affiché seulement ; identifiant et statistiques inchangés).
  const defaultOption = crewSelect.querySelector('option[value="marine"]');
  if (defaultOption) defaultOption.textContent = crewDisplayName(missionSelect.value, "marine");
  const heroOption = filmHero(missionSelect.value) && crewSelect.querySelector('option[value="' + filmHero(missionSelect.value) + '"]');
  if (heroOption) crewSelect.prepend(heroOption);
  for (const option of crewSelect.options) if (crewLocked(profile, missionSelect.value, option.value)||profileAccessReason(profile,missionSelect.value,{crewId:option.value,weaponId:loadoutSelect.value})) {
    option.disabled = true; option.textContent += " · verrouillé";
  }
  if (crewSelect.selectedOptions[0]?.disabled) crewSelect.value = [...crewSelect.options].find(o => !o.disabled)?.value ?? "marine";
  crewSelect.disabled = !available;
  crewSelect.hidden = !available;
  document.querySelector('label[for="crew"]').hidden = !available;
  updateDeploymentAccess();
}
function updateDeploymentAccess(){
  const validCrew=crewSelect.selectedOptions[0]&&!crewSelect.selectedOptions[0].disabled;
  const reason=profileAccessReason(profile,missionSelect.value,{crewId:crewSelect.value,weaponId:loadoutSelect.value});
  const crewReason=!validCrew?[...crewSelect.options].map(o=>profileAccessReason(profile,missionSelect.value,{crewId:o.value,weaponId:loadoutSelect.value})).find(Boolean):"";
  const blocked=reason||crewReason||(!validCrew?"Débloquer un opérateur compatible avec cette arme.":"");
  element("restart").disabled=!!blocked;
  const message=element("access-lock-message"),text=blocked||entryAccessNotice;
  message.hidden=!text;write(message,text);
}
loadoutSelect.addEventListener("change",()=>syncCrew());
let preferredLoadout = loadoutSelect.value;
function syncLoadout() {
  for(const option of missionSelect.options){
    const label=option.dataset.baseLabel??=option.textContent;
    const gate=missionAccess(profile,option.value);
    option.disabled=!gate.allowed;option.textContent=label+(gate.allowed?"":" · verrouillé");
    option.title=gate.reason;
  }
  for(const [id,mission] of [["hunt-lock-message",HUNT_MISSION],["endless-lock-message",ENDLESS_MISSION]]){
    const node=element(id),gate=missionAccess(profile,mission);node.hidden=gate.allowed;node.textContent=gate.reason;
  }
  if(missionSelect.selectedOptions[0]?.disabled){
    const reason=missionAccess(profile,missionSelect.value).reason;
    if(!entryAccessNotice)entryAccessNotice=reason;
    missionSelect.value="mission_survival";
  }
  syncDifficulty();
  const fixed = MISSION_DEFS[missionSelect.value].starter;
  if (fixed && !loadoutSelect.disabled) preferredLoadout = loadoutSelect.value;
  if (!fixed && loadoutSelect.disabled) loadoutSelect.value = preferredLoadout;
  const batonOption=loadoutSelect.querySelector('option[value="'+BATON+'"]');
  if (fixed===BATON && !batonOption) loadoutSelect.add(new Option(weaponDefinition(BATON).label,BATON));
  else if (fixed!==BATON && batonOption) batonOption.remove();
  if (fixed) loadoutSelect.value = fixed;
  loadoutSelect.disabled = Boolean(fixed);
  if (!fixed) filterLoadouts();
  syncCrew();
}
function showRunLoadout() {
  refreshMissionView();
  missionSelect.value=s.missionId;
  syncLoadout();
  if(missionSelect.value===s.missionId){loadoutSelect.value=s.weaponId;syncCrew(s.crewId);}
  difficultySelect.value=s.difficulty;showDifficultySummary();updateDeploymentAccess();
}
showRunLoadout();
renderMetaPanel(metaBody,profile,persistProfile,{onDaily:startDaily});
if (loadedProfile.source==="secours") runReport.textContent="Profil restauré depuis la copie de secours.";
missionSelect.addEventListener("change",()=>{entryAccessNotice="";syncLoadout();refreshAssignment();});
crewSelect.addEventListener("change",updateDeploymentAccess);
function refreshProfileAccess(event){
  if(event?.type==="storage"&&event.key!==null&&![PROFILE_KEY,PROFILE_KEY+".backup"].includes(event.key))return;
  if(!storage)return;
  try{if(event?.type!=="storage"&&storage.getItem(PROFILE_KEY)===null&&storage.getItem(PROFILE_KEY+".backup")===null)return;}catch{return;}
  profile=loadProfile(storage).profile;
  renderMetaPanel(metaBody,profile,persistProfile,{onDaily:startDaily});syncLoadout();
}
addEventListener("storage",refreshProfileAccess);
addEventListener("focus",refreshProfileAccess);
addEventListener("pageshow",refreshProfileAccess);
const showViewer=()=>{
  if(location.hash==="#m577"){s.paused=true;openScreen("controls");element("m577").open=true;}
};
showViewer();
addEventListener("hashchange",showViewer);
document.querySelector("#save").onclick=()=>{if(enSansFin()){saveStatus.textContent="Carte sans fin : pas de sauvegarde en cours de partie.";return;}try{localStorage.setItem(SAVE_KEY,serializeRun(s));saveStatus.textContent="Partie enregistrée sur cet appareil.";}catch(err){saveStatus.textContent="Enregistrement impossible : "+err.message;}};
document.querySelector("#load").onclick=()=>{try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)throw new Error("Aucune partie enregistrée.");const restored=restoreRun(raw);const reason=profileAccessReason(profile,restored.missionId,{run:restored,crewId:restored.crewId,weaponId:restored.weaponId});if(reason)throw new Error(reason);s=initialiseMissionView(restored,{resumed:true});preflight=false;closeConsole();showRunLoadout();if(s.state==="run")s.paused=true;keys.clear();reload=interact=deploy=door=noisemaker=medical=ability=false;acc=0;previous="";saveStatus.textContent="Partie restaurée.";}catch(err){saveStatus.textContent="Reprise impossible : "+err.message;}};
medicalButton.onclick=()=>medical=true;
lureButton.onclick=()=>noisemaker=true;
const abilityButton=document.getElementById("ability");
abilityButton.onclick=()=>ability=true;
document.querySelector("#deploy").onclick=()=>deploy=true;document.querySelector("#pause").onclick=toggle;document.querySelector("#reload").onclick=()=>reload=true;document.querySelector("#interact").onclick=()=>interact=true;document.querySelector("#restart").onclick=()=>{if(profileAccessReason(profile,missionSelect.value,{crewId:crewSelect.value,weaponId:loadoutSelect.value})||!crewSelect.selectedOptions.length||crewSelect.selectedOptions[0]?.disabled||weaponLocked(profile,missionSelect.value,loadoutSelect.value)){syncLoadout();refreshAssignment();return;}entryAccessNotice="";const crew=crewSelect.disabled?"marine":crewSelect.value,rules=runRules(missionSelect.value,loadoutSelect.value,crew);s=createForView(12345,loadoutSelect.value,missionSelect.value,crew,{difficulty:difficultySelect.value,meta:runMeta(profile,missionSelect.value),rules});banishMode=false;runReport.textContent=(META_MISSIONS.has(s.missionId)?"Réquisitions permanentes appliquées.":"")+(rules.directives.length?" Directives : "+rules.directives.join(", ")+".":"")+(rules.alert?" Alerte "+rules.alert+".":"");keys.clear();previous="";acc=0;reload=false;interact=false;deploy=false;door=false;noisemaker=false;medical=false;ability=false;preflight=false;saveStatus.textContent="";closeConsole();};
// Up/down selects a menu control. Left/right changes a select's value
// without opening a browser-owned popup that would require a keyboard.
function handlePadMenu(edges) {
  if(consoleScreen==="arsenal") {
    if(edges.has("confirm") || edges.has("door")) return returnFromScreen();
    const direction=Number(edges.has("down"))-Number(edges.has("up"));
    if(direction) consolePanel.scrollBy(0,direction*consolePanel.clientHeight*.5);
    return;
  }
  const upgrading = s.state === "upgrade";
  if (upgrading && edges.has("reload")) {if(caisseOuverte(s))return;if(s.pendingChest)nextChestPage(s);else refreshRequisitions(s);return;}
  if(upgrading&&s.pendingChest&&edges.has("door")){cancelChestChoice(s);return;}
  const controls = upgrading ? Array.from(choices.children)
    : [...consolePanel.querySelectorAll("button,select,a,summary,input")]
        .filter(el=>!el.disabled && el.getClientRects().length);
  if (!controls.length) return;
  const current = controls.indexOf(document.activeElement);
  let index = current < 0 ? 0 : current;
  const horizontal = Number(edges.has("right")) - Number(edges.has("left"));
  const vertical = Number(edges.has("down")) - Number(edges.has("up"));
  const offset = vertical || (upgrading ? horizontal : 0);
  if (offset) index = (index + offset + controls.length) % controls.length;
  const control = controls[index];
  if (offset || edges.has("confirm") || horizontal) control.focus();
  if (!upgrading && horizontal && control.tagName === "SELECT") {
    const count = control.options.length;
    let next=control.selectedIndex;
    for(let i=0;i<count;i++){next=(next+horizontal+count)%count;if(!control.options[next].disabled&&!control.options[next].hidden)break;}
    if(control.options[next].disabled||control.options[next].hidden)return;
    control.selectedIndex=next;
    control.dispatchEvent(new Event("change"));
  }
  if(horizontal && control.type==="range") {
    if(horizontal>0) control.stepUp(); else control.stepDown();
    control.dispatchEvent(new Event("input"));
  }
  if (edges.has("confirm") && (["BUTTON","A","SUMMARY"].includes(control.tagName) || control.type==="checkbox")) control.click();
  if (!upgrading && edges.has("door")) returnFromScreen();
}

function pollGamepad() {
  if (!gamepadAllowed || document.hidden || !document.hasFocus() || !navigator.getGamepads) return;
  let pads;
  try { pads = Array.from(navigator.getGamepads()); }
  catch (error) {
    if (error.name === "SecurityError") gamepadAllowed = false;
    return;
  }
  const compatible = pads.filter(pad => pad?.connected && pad.mapping === "standard");
  const pad = compatible.find(pad => pad.index === padSample?.index) ?? compatible[0];
  if (!pad && padSample?.index == null) return;
  if (padSample?.index != null && pad?.index !== padSample.index) {
    if (s.state === "run") s.paused = true;
    releaseInputs();
  }
  padSample = sampleGamepad(pad, padSample);
  const message = pad ? "Manette connectée" : "Manette déconnectée";
  if (padStatus.textContent !== message) padStatus.textContent = message;
  const {edges} = padSample;
  if(gearDialog.open){
    if(edges.has("door") || edges.has("pause") || (document.activeElement===element("close-equipment") && edges.has("confirm"))) closeGear();
    return;
  }
  if (edges.has("pause") && s.state === "run") {
    toggle();

    return;
  }
  if (s.state !== "run" || s.paused) {
    handlePadMenu(edges);
    return;
  }
  interact ||= edges.has("confirm");
  door ||= edges.has("door");
  reload ||= edges.has("reload");
  deploy ||= edges.has("deploy");
  noisemaker ||= edges.has("noisemaker");
  medical ||= edges.has("medical");
  ability ||= edges.has("ability");
}
// v1.22 Survie sector: module names, 2×2 crate barricades, telegraphed conduit drops, common crates.
// v1.24 (BL-COH-26): polished procedural Canvas drawings, PROTOTYPE art (no generated image, no film asset).
function drawIndustrialCrate(px,py,size,seed,target) {
  const ctx=target;
  // Two stacked steel-ribbed cargo crates with hazard band, stencil and contact shadow.
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.fillRect(px+4,py+6,size,size);
  const body=ctx.createLinearGradient(px,py,px+size,py+size);
  body.addColorStop(0,"#6b5a3c");body.addColorStop(1,"#3f3424");
  ctx.fillStyle=body;ctx.fillRect(px,py,size,size);
  ctx.strokeStyle="#1f1a12";ctx.lineWidth=2;ctx.strokeRect(px+1,py+1,size-2,size-2);
  ctx.strokeStyle="rgba(255,236,190,.16)";ctx.lineWidth=1;
  for (let i=1;i<4;i++){const x=px+size*i/4;ctx.beginPath();ctx.moveTo(x,py+4);ctx.lineTo(x,py+size-4);ctx.stroke();}
  ctx.fillStyle="#2a2419";ctx.fillRect(px,py+size/2-1,size,3);
  // Hazard band.
  ctx.save();ctx.beginPath();ctx.rect(px+4,py+size-13,size-8,7);ctx.clip();
  ctx.fillStyle="#c9a227";ctx.fillRect(px+4,py+size-13,size-8,7);ctx.fillStyle="#1d1a14";
  for (let x=px-6;x<px+size;x+=8){ctx.beginPath();ctx.moveTo(x,py+size-6);ctx.lineTo(x+4,py+size-13);ctx.lineTo(x+8,py+size-13);ctx.lineTo(x+4,py+size-6);ctx.fill();}
  ctx.restore();
  // Corner brackets and stencil.
  ctx.fillStyle="#8b8f86";
  for (const [cx,cy] of [[px,py],[px+size-5,py],[px,py+size-5],[px+size-5,py+size-5]]) ctx.fillRect(cx,cy,5,5);
  ctx.fillStyle="rgba(230,220,190,.55)";ctx.font="bold 8px monospace";ctx.textAlign="left";
  ctx.fillText("CARGO-"+String(100+seed%900),px+6,py+12);
}
function drawSector(sector,target) {
  const ctx=target;
  ctx.save();
  ctx.font="13px monospace";ctx.fillStyle="#93aaa6";
  for (const id of sector.modules) {
    const room=SECTOR_MODULES[id].room;
    if (room) ctx.fillText(SECTOR_MODULES[id].label,room[0]*TILE+10,room[1]*TILE+20);
  }
  for (const [x,y] of sector.barricades) drawIndustrialCrate(x*TILE+3,y*TILE+3,TILE*2-6,x*31+y*17,ctx);
  ctx.restore();
}
// v1.24 (BL-COH-28): seeded chamber galleries and resin columns (Operation only).
function drawChamber(chamber) {
  ctx.save();
  ctx.font="12px monospace";ctx.fillStyle="#8fa39a";
  for (const id of chamber.modules) {
    const [x,y]=CHAMBER_MODULES[id].carve[0];
    ctx.fillText(CHAMBER_MODULES[id].label,x*TILE+6,y*TILE+16);
  }
  for (const [x,y] of chamber.columns) {
    const cx=(x+1)*TILE,cy=(y+1)*TILE;
    const g=ctx.createRadialGradient(cx-8,cy-10,4,cx,cy,34);
    g.addColorStop(0,"#4c5552");g.addColorStop(.6,"#262c2b");g.addColorStop(1,"#101413");
    ctx.fillStyle="rgba(0,0,0,.4)";ctx.beginPath();ctx.ellipse(cx+4,cy+6,32,28,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle=g;ctx.beginPath();
    for (let i=0;i<12;i++){const a=i/12*Math.PI*2,r=27+((x*7+y*3+i*5)%6);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}
    ctx.closePath();ctx.fill();
    ctx.strokeStyle="rgba(150,170,160,.35)";ctx.lineWidth=1.5;
    for (let i=0;i<5;i++){const a=i*1.3+x;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*8,cy+Math.sin(a)*8);ctx.quadraticCurveTo(cx+Math.cos(a+.5)*18,cy+Math.sin(a+.5)*18,cx+Math.cos(a+.2)*26,cy+Math.sin(a+.2)*26);ctx.stroke();}
  }
  ctx.restore();
}
// v1.24 « Route de la Betty » : zones, sas, objectifs et silhouette de la navette (dessin prototype original).
function drawBettyRoute(run) {
  ctx.save();
  ctx.font="13px monospace";ctx.fillStyle="#93aaa6";
  for (const z of BETTY.zones) ctx.fillText(z.label,z.rect[0]*TILE+10,z.rect[1]*TILE+20);
  for (const [x,y,w,h] of BETTY.cargo) drawIndustrialCrate(x*TILE+3,y*TILE+3,Math.min(w,h)*TILE-6,x*13+y*7,ctx);
  // Sas fermés : panneaux à bandes.
  BETTY.seals.forEach(([x,y,w,h],i)=>{
    if (run.betty.step>i) return;
    const px=x*TILE,py=y*TILE;
    ctx.fillStyle="#3b4644";ctx.fillRect(px,py,w*TILE,h*TILE);
    ctx.fillStyle="#c9a227";for(let k=0;k<h*TILE;k+=16)ctx.fillRect(px+4,py+k+4,w*TILE-8,6);
    ctx.strokeStyle="#151b1a";ctx.lineWidth=2;ctx.strokeRect(px+1,py+1,w*TILE-2,h*TILE-2);
  });
  // Silhouette de la navette sur le quai (forme originale, pas un relevé du film).
  const bx=56*TILE,by=20*TILE;
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(bx+12,by+14,150,60,0,0,Math.PI*2);ctx.fill();
  const hull=ctx.createLinearGradient(bx-140,by,bx+140,by);
  hull.addColorStop(0,"#5d6a6a");hull.addColorStop(.5,"#8e9a97");hull.addColorStop(1,"#4c5756");
  ctx.fillStyle=hull;ctx.beginPath();
  ctx.moveTo(bx-20,by-150);ctx.lineTo(bx+20,by-150);ctx.lineTo(bx+60,by-40);ctx.lineTo(bx+130,by+30);ctx.lineTo(bx+40,by+60);
  ctx.lineTo(bx-40,by+60);ctx.lineTo(bx-130,by+30);ctx.lineTo(bx-60,by-40);ctx.closePath();ctx.globalAlpha=.55;ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle="#c8d4cf";ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle="#d7e8f0";ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.fillText("BETTY",bx,by-60);
  // Objectifs : balise du point courant, coches des points tenus.
  BETTY.objectives.forEach((o,i)=>{
    const done=run.betty.step>i,current=run.betty.step===i,pulse=.5+.5*Math.sin(run.tick*.15);
    ctx.fillStyle=done?"#2f6a4f":current?"#b3872b":"#3a4442";ctx.fillRect(o.point.x-12,o.point.y-12,24,24);
    ctx.strokeStyle=current?`rgba(255,207,122,${.4+.6*pulse})`:"#9ac1ae";ctx.lineWidth=current?3:1.5;ctx.strokeRect(o.point.x-12,o.point.y-12,24,24);
    ctx.fillStyle="#f0f4ee";ctx.font="bold 12px monospace";ctx.fillText(done?"✓":String(i+1),o.point.x,o.point.y+4);
    if (current && run.betty.holdUntil) {
      const k=1-(run.betty.holdUntil-run.tick)/o.hold;
      ctx.strokeStyle="#ffcf7a";ctx.lineWidth=4;ctx.beginPath();ctx.arc(o.point.x,o.point.y,26,-Math.PI/2,-Math.PI/2+Math.PI*2*k);ctx.stroke();
    }
  });
  ctx.restore();
}
// v1.24 convoi APC : véhicule blindé garé sur le pad d'extraction (dessin procédural prototype, pas un relevé du M577).
function drawConvoyApc(at,ready) {
  ctx.save();ctx.translate(at.x+46,at.y);
  ctx.fillStyle="rgba(0,0,0,.4)";ctx.fillRect(-44,-26,96,58);
  const body=ctx.createLinearGradient(0,-28,0,28);body.addColorStop(0,"#5b6650");body.addColorStop(1,"#323a2d");
  ctx.fillStyle="#1d211b";ctx.fillRect(-46,-30,92,10);ctx.fillRect(-46,20,92,10);
  for(let x=-42;x<44;x+=10){ctx.fillStyle="#2f342c";ctx.fillRect(x,-29,6,8);ctx.fillRect(x,21,6,8);}
  ctx.fillStyle=body;ctx.beginPath();ctx.moveTo(-40,-22);ctx.lineTo(34,-22);ctx.lineTo(46,-10);ctx.lineTo(46,10);ctx.lineTo(34,22);ctx.lineTo(-40,22);ctx.closePath();ctx.fill();
  ctx.strokeStyle="#151913";ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle="#3f4a39";ctx.fillRect(-8,-12,22,24);ctx.fillStyle="#22281f";ctx.fillRect(14,-3,24,6);
  ctx.fillStyle=ready?"#7de0a4":"#d0a54a";ctx.fillRect(-40,-6,5,12);
  ctx.fillStyle="#d9e3d4";ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.fillText(ready?"EMBARQUEZ":"APC",-14,34+10);
  ctx.restore();
}
function drawVentAlert(alert) {
  const left=Math.max(0,alert.at-s.tick),k=1-left/(AMBUSH.warning+awarenessTicks(s)),pulse=.5+.5*Math.sin(s.tick*.6);
  ctx.save();
  // Conduit grille: frame and slats, shaking harder as the drop nears.
  const shake=k*2.5*Math.sin(s.tick*1.7),gx=alert.x-14+shake,gy=alert.y-10;
  ctx.fillStyle="#1b2120";ctx.fillRect(gx,gy,28,20);
  ctx.strokeStyle="#7d8984";ctx.lineWidth=2;ctx.strokeRect(gx,gy,28,20);
  ctx.lineWidth=1.5;for (let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(gx+3,gy+i*4);ctx.lineTo(gx+25,gy+i*4);ctx.stroke();}
  ctx.strokeStyle="rgba(255,176,64,"+(.45+.45*pulse)+")";ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(alert.x,alert.y,46-26*k,0,Math.PI*2);ctx.stroke();
  // Countdown arc.
  ctx.strokeStyle="#ffcf7a";ctx.lineWidth=4;ctx.beginPath();ctx.arc(alert.x,alert.y,30,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-k));ctx.stroke();
  // Warning triangle with the count.
  const ty=alert.y-62;
  ctx.fillStyle="#ffb040";ctx.beginPath();ctx.moveTo(alert.x,ty-11);ctx.lineTo(alert.x+12,ty+9);ctx.lineTo(alert.x-12,ty+9);ctx.closePath();ctx.fill();
  ctx.fillStyle="#1a1206";ctx.font="bold 12px monospace";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText("!",alert.x,ty+2);
  ctx.fillStyle="#ffcf7a";ctx.textBaseline="alphabetic";ctx.fillText("CONDUIT ×"+alert.count,alert.x,ty+24);
  ctx.restore();
}
function drawCommonCrate(crate) {
  ctx.save();
  const heal=crate.kind==="heal",x=crate.x,y=crate.y,bob=Math.sin(s.tick*.08)*1.5;
  ctx.fillStyle="rgba(0,0,0,.35)";ctx.beginPath();ctx.ellipse(x+2,y+11,12,4,0,0,Math.PI*2);ctx.fill();
  if(dessinerPropV170(ctx,heal?"prop_caisse_soin":"prop_caisse_munitions",x,y-1+bob,30)){ // v1.70 : caisse générée ; l'aimant reste signalé
    if(!heal){ctx.strokeStyle="#ffd35a";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y-2+bob,5,Math.PI,0,false);ctx.stroke();}
    ctx.restore();return;
  }
  const g=ctx.createLinearGradient(x-11,y-11,x+11,y+11);
  g.addColorStop(0,heal?"#e9efe9":"#5d7a94");g.addColorStop(1,heal?"#aab8ad":"#2e4357");
  ctx.fillStyle=g;ctx.fillRect(x-11,y-11+bob,22,20);
  ctx.strokeStyle="#151b1a";ctx.lineWidth=1.5;ctx.strokeRect(x-11,y-11+bob,22,20);
  ctx.fillStyle="#2a302f";ctx.fillRect(x-5,y-14+bob,10,3);
  if (heal) { ctx.fillStyle="#c23a32";ctx.fillRect(x-2.5,y-7+bob,5,13);ctx.fillRect(x-6.5,y-3+bob,13,5); }
  else {
    // Magnet icon.
    ctx.strokeStyle="#ffd35a";ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(x,y-1+bob,5.5,Math.PI,0,false);ctx.stroke();
    ctx.fillStyle="#e8f2ea";ctx.fillRect(x-7.3,y+bob,3.6,4);ctx.fillRect(x+3.7,y+bob,3.6,4);
  }
  ctx.restore();
}
function renderAbilityButton(run) {
  const label = abilityLabel(run);
  if (abilityButton.textContent !== label) abilityButton.textContent = label;
  abilityButton.disabled = run.state !== "run" || run.paused || heroCooldownLeft(run) > 0;
  abilityButton.title = HERO_DEFS[run.crewId] ? HERO_DEFS[run.crewId].passive+" — "+HERO_DEFS[run.crewId].active.effect : "";
}
function abilityLabel(run) {
  const def = HERO_DEFS[run.crewId]?.active;
  if (!def) return "";
  if (run.hero && run.tick < run.hero.until) return def.label+" ACTIVE";
  const left = heroCooldownLeft(run);
  return left ? def.label+" "+Math.ceil(left/TICK)+" s" : def.label+" prête (Espace)";
}
const circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
const sentryMonitor = document.getElementById("sentry-monitor");
const sentryChannels = document.getElementById("sentry-channels");
let lastTelemetry = "";

function renderSentryMonitor(run) {
  const show = run.missionId === "mission_sentry_drill" || run.sentries.length > 0 ||
    run.weaponId === "weapon_sentry" || run.supportWeapons.some(slot => slot.weaponId === "weapon_sentry");
  sentryMonitor.hidden = !show;
  if (!show) return;
  const panels = run.sentries.map(turret => {
    const firing = !run.paused && run.state === "run" && turret.lastShot >= 0 && run.tick-turret.lastShot < 9;
    const signal = turret.ammo === 0 ? "À SEC" : run.paused ? "PAUSE" : firing ? "TIR" : "EN VEILLE";
    return `<div class="sentry-channel" aria-label="Sentinelle ${turret.channel}">
      <span class="sentry-letter">${turret.channel}</span>
      <strong class="sentry-number">${turret.ammo}</strong>
      <span class="sentry-reading"><small>COUPS RESTANTS</small><span class="sentry-signal${firing ? " firing" : ""}">${signal}</span>${turret.corrosionTicks?`<small>INTÉGRITÉ ${Math.round(sentryIntegrity(turret)*100)} %</small>`:""}</span>
    </div>`;
  });
  const html = panels.join("") || '<span class="sentry-off">Aucune sentinelle déployée</span>';
  if (html !== lastTelemetry) {
    sentryChannels.innerHTML = html;
    lastTelemetry = html;
  }
}

const briefings = document.querySelectorAll("[data-briefing]");
const nestReadout=document.querySelector("#nest-readout");
const nestPhase=document.querySelector("#nest-phase");
const nestTarget=document.querySelector("#nest-target");
const nestTimer=document.querySelector("#nest-timer");
const nestRemaining=nestTimer.querySelector("span");
const stationImprovements={
  "seegson:charge":{image:new URL("../assets/seegson/v118/contact_circuit.png",import.meta.url),description:"La matraque étourdit un Joe plus longtemps."},
  "seegson:capacitor":{image:new URL("../assets/seegson/v118/relay_capacitor.png",import.meta.url),description:"L’IEM atteint plus loin et prolonge l’étourdissement. Le bruiteur émet 7 s au lieu de 5 s."},
  "seegson:insulation":{image:new URL("../assets/seegson/v118/work_gloves.png",import.meta.url),description:"Une prise de Joe blesse moins et ralentit moins longtemps."}
};
const deviceLabels={empty:"à assembler",held:"en main",placed:"posée",armed:"armée",spent:"déchargée"};
function stationChoice(button,id,index) {
  const details=stationImprovements[id];
  button.className="station-choice";
  const image=document.createElement("img");
  image.alt="";image.src=details.image;
  const name=document.createElement("strong"),description=document.createElement("small");
  name.textContent=(index+1)+" · "+SEEGSON_UPGRADES[id];
  description.textContent=details.description;
  button.append(image,name,description);
}
const phaseNames={approach:"Chambre de ponte",defense:"Défense du nid",rupture:"Rupture",escape:"Évacuation"};
let displayedMission = "",displayedDifficulty = "",displayedSansFin = false;
function render(){
  const station=s.missionId===SEEGSON_MISSION;
  if (displayedMission !== s.missionId || displayedDifficulty !== s.difficulty || displayedSansFin !== enSansFin()) {
    displayedMission = s.missionId;displayedDifficulty=s.difficulty;displayedSansFin=enSansFin();
    const contractTitle=derelictTitre(s,derelictFormeVue)??courteLibelle(s,titreContrat(MISSION_DEFS[s.missionId].label,enSansFin()?sansFin.variante:null));
    lureButton.hidden=lureControls.hidden=!s.noisemaker;
    medicalButton.hidden=medicalControls.hidden=!s.fieldCase;
    write(instruments["contract-name"],contractTitle+(difficultySupported(s.missionId)?" · "+difficultyOf(s).label:""));
    write(instruments["console-operation"],contractTitle);
    write(instruments["field-channel"],channel(s.missionId));
    const inNest=isQueenSite(s.missionId);
    document.body.classList.toggle("queen-contract",inNest);
    document.body.classList.toggle("seegson-contract",station);
    nestReadout.hidden=!(inNest || station);
    nestTimer.hidden=true;
    const reloadButton=document.querySelector("#reload");
    reloadButton.textContent=station?"Matraque":"Recharger";
    document.querySelector("#deploy").textContent=station?"Poser l’IEM":"Sentinelle";
    for (const controls of document.querySelectorAll("[data-controls]")) controls.hidden=controls.dataset.controls!==(station?"station":"marine");
    canvas.setAttribute("aria-label",s.sector?.revision===3?"Carte de Survie — "+filmSectorDef(s.missionId,s.sector).place:station?"Carte du transit de maintenance de Sévastopol":inNest?"Carte de la chambre de la Reine":"Carte de l’avant-poste");
    for (const briefing of briefings) briefing.hidden = briefing.dataset.briefing !== displayedMission;
  }
  const eggDrill = s.missionId === "mission_egg_drill";
  const sentryDrill = s.missionId === "mission_sentry_drill";
  const containment = s.missionId === "mission_containment";
  const warriorDrill = s.missionId === "mission_warrior_drill";
  const patrol = s.missionId === "mission_hangar_patrol";
  const brood=isQueenSite(s.missionId);
  if (brood && !broodSprites) broodSprites=loadBroodSprites();
  if (station && !stationSprites) stationSprites=loadStationSprites();
  const drill = station || brood || sentryDrill || eggDrill || containment || warriorDrill || patrol;
  if(canvas.width!==viewWidth || canvas.height!==viewHeight) {
    canvas.width=viewWidth;canvas.height=viewHeight;
  }
  const {COLS,ROWS}=grilleDe(s),ancienPlan=!s.quartiers; // v1.44 : 128 × 88 cases avec le plan en quartiers ; une Survie de film en quartiers ne dessine pas l'ancien décor du film
  const p=s.p,W=canvas.width,H=canvas.height;
  const sy=groundScale(s.viewProjection),worldHeight=Math.ceil(H/sy);
  const ox=Math.max(0,Math.min(COLS*TILE-W,p.x-W/2)),oy=Math.max(0,Math.min(ROWS*TILE-worldHeight,p.y-worldHeight/2));
  setContextProjection(ctx,s.viewProjection);
  // v1.26 (BL-COH-35) : une Survie de film a son propre décor procédural (prototype).
  const filmDef=ancienPlan&&s.sector&&planOfSector(s.missionId,s.sector).id!=="hadley"?filmSectorDef(s.missionId,s.sector):null;
  const freightArtwork=!station&&!brood&&!s.betty&&!s.closed&&ancienPlan&&!filmDef?.site
    ?environmentPropArtwork(ctx,"prop_freight_stack","fixed"):null;
  ctx.fillStyle="#0b1013";ctx.fillRect(0,0,W,H);ctx.save();ctx.scale(1,sy);ctx.translate(-ox,-oy);
  const paintTiles=(target,bounds)=>{
    for(let y=bounds.y0;y<bounds.y1;y++)for(let x=bounds.x0;x<bounds.x1;x++){
      if(station)drawStationTile(target,s.grid,COLS,x,y,stationSprites);
      else if(brood)drawBroodTile(target,s.grid,COLS,x,y,broodSprites);
      else if(s.quartiers)dessinerCaseQuartier(target,s,x,y); // v1.44 : sols par grammaire (BLOCKOUT), Hadley et cartes fermées
      else if(s.closed)drawClosedTile(target,s.grid,COLS,x,y,s.missionId); // v1.42 : carte fermée, tuiles BLOCKOUT.
      else if(filmDef)drawFilmTile(target,s.grid,COLS,x,y,filmDef);
      else drawDeckTile(target,s.grid[y*COLS+x],x,y,hangarSprites);
    }
    if(!station && !brood && !s.betty && !s.closed && !s.quartiers){
      if(filmDef?.site)drawFilmFixtures(target,filmDef.site,outpostFixtures,serviceStructures);
      else {drawFloorZones(target,outpostFixtures);drawOutpostFixtures(target,outpostFixtures,containment,!!freightArtwork);drawServiceStructures(target,serviceStructures);}
      target.font="13px monospace";target.fillStyle=filmDef?filmDef.palette.label:"#93aaa6";
      sceneOf(s).rooms.forEach(([x,y],i)=>target.fillText((filmDef?.labels??["HANGAR","OPERATIONS","INFIRMERIE","ATELIER","EXTRACTION","LOCAL TECHNIQUE"])[i],x*TILE+10,y*TILE+20));
      if(!filmDef && s.sector)drawSector(s.sector,target);
    }
    if(!brood)volumeGrille(target,s.grid,COLS,ROWS,bounds.x0,bounds.y0,bounds.x1,bounds.y1,TILE,sol=>!sol); // v1.74 : murs en volume, cuits dans le cache
    if(s.quartiers)dessinerGarnitureQuartiers(target,s,bounds); // v1.81 : engins, mobilier et traces au sol
  };
  // Terrain only: actors, props, signals, attacks and environmental animations stay live below.
  const terrainAssets=station?['deck_plate','service_grate','rubber','warning','wall_light','wall_vent','wall_power'].map(k=>stationSprites[k]):
    brood?[broodSprites.grating,broodSprites.deck,broodSprites.resin,broodSprites.nest,broodSprites.modules?.resin_floor]:
    filmDef?imagesTexturesV170(Object.values(texturesDuFilm(filmDef)??{}).filter(v=>typeof v==="string")):[hangarSprites.deck_plate,hangarSprites.deck_grate,hangarSprites.modular?.deck_plate,hangarSprites.modular?.deck_grate];
  terrainAssets.push(...individualTerrainImages(s));
  // Readiness and validation are captured once for both passes. A change of
  // selected image also changes the terrain key at a stationary camera.
  terrainAssets.push(freightArtwork?.resource.image??null);
  if(!station && !brood && !s.betty && !s.closed)terrainAssets.push(...Object.values(outpostFixtures),...['tunnel','scaffold','rail','hatch'].map(k=>serviceStructures[k]),
    hangarSprites.bulkhead_closed,hangarSprites.bulkhead_open,hangarSprites.modular?.door_frame,hangarSprites.modular?.door_leaf);
  ctx.save();
  if(entryParams.get("terrain")==="direct" || !terrainCache.draw(ctx,{grid:s.grid,cols:COLS,rows:ROWS,tile:TILE,ox,oy,width:W,height:worldHeight,
    mode:s.quartiers?"quartiers":s.closed?s.missionId:station?stationSprites:brood?broodSprites:filmDef??hangarSprites,assets:terrainAssets,paint:paintTiles}))
    paintTiles(ctx,{x0:Math.floor(ox/TILE),y0:Math.floor(oy/TILE),x1:Math.min(COLS,Math.ceil((ox+W)/TILE)),y1:Math.min(ROWS,Math.ceil((oy+worldHeight)/TILE))});
  ctx.restore();
  if(!station && !brood && !s.betty && !s.closed && ancienPlan)drawFloodMotion(ctx,s,sceneOf(s),{x:ox,y:oy,w:W,h:worldHeight,sy},refreshFieldSettings());
  if(!station && !brood && !s.betty && !s.closed && ancienPlan)for(const def of sceneOf(s).doors)drawBulkhead(ctx,def,ouverturePorte(portesVue,def.id,s.doors[def.id],performance.now()/1000),hangarSprites,texturesDuFilm(filmDef)?.porte); // v1.70 : hors du cache, battants animés
  if (station) drawStationSite(ctx,s,stationSprites);
  else if (brood) drawBroodSite(ctx,s,broodSprites,hangarSprites);
  else if (s.betty) drawBettyRoute(s);
  else if (s.closed) drawClosedMap(ctx,s);
  else if(filmDef){
    // Animated consoles, plumes, furnaces and wheat retain their original ordering and cadence.
    drawFilmSector(ctx,filmDef,s.sector,s.tick);drawSector({modules:[],barricades:s.sector.barricades},ctx);
  }
  if (s.chamber) drawChamber(s.chamber);
  ctx.font="13px monospace";
  const terrainActors=[],terrainOverlays=[];
  if(freightArtwork)drawOutpostFreight(ctx,freightArtwork,(y,draw)=>terrainActors.push({y,draw}));
  if (containment) drawContainmentSite(ctx,s,containmentSprites,draw=>terrainOverlays.push(draw));
  if (s.fieldCase) {
    const {site,reserve,rank}=s.fieldCase;
    const reachable=!site || withinCaseReach(s.p,site,(a,b)=>clearLine(s.grid,a,b));
    const action=site ? (reachable ? "Reprendre la mallette" : "Mallette hors de portée") : "Poser la mallette";
    const label=action+" (H) · "+reserve+"/"+fieldCaseCapacity(rank)+" PV";
    if(medicalButton.title!==label) {
      medicalButton.title=label;
      medicalButton.setAttribute("aria-label",label);
      medicalButton.textContent=(site?"Reprendre":"Mallette")+" · "+reserve;
    }
    medicalButton.disabled=s.state!=="run" || s.paused || !reachable || (!site && !reserve);
    drawFieldCase(ctx,s.fieldCase,s.tick,medicalSprites,(y,draw)=>terrainActors.push({y,draw}),draw=>terrainOverlays.push(draw));
  }
  if (s.noisemaker) {
    const {device,charges}=s.noisemaker;
    const label=device ? "actif" : String(charges);
    if (lureCount.textContent!==label) lureCount.textContent=label;
    lureButton.disabled=Boolean(device) || !charges || s.state!=="run" || s.paused;
    if (device) drawNoisemaker(ctx,device,s.tick,lureSprite,refreshFieldSettings());
  }
  if (!station) drawShoulderLamp(ctx,s);
  if (!station) circle(s.exit.x,s.exit.y,32,canExtract(s)?"#296d52":"#474f4c","#9ac1ae");
  if (s.missionId===SURVIVAL_APC_MISSION) drawConvoyApc(s.exit,canExtract(s));
  const relayArtwork=(!drill||patrol)&&!s.betty&&!s.closed
    ?drawRelay(ctx,s.terminal,hangarSprites,(y,draw)=>terrainActors.push({y,draw})):null;
  if (patrol) {
    if(relayArtwork)terrainOverlays.push(()=>drawInteractivePropLabel(ctx,relayArtwork,s.terminal.x,s.terminal.y,"BALISE"));
    else {
      ctx.fillStyle = "#e1d4a0";
      ctx.fillText("BALISE",s.terminal.x-23,s.terminal.y-23);
    }
  }
  for (const chest of s.chests){
    const art=drawEvolutionChest(ctx,chest,hangarSprites,(y,draw)=>terrainActors.push({y,draw}));
    if(chest.kind==="boss"){
      if(art)terrainOverlays.push(()=>drawEquipmentPropLabel(ctx,art,chest.x,chest.y,"BOSS"));
      else {ctx.save();ctx.strokeStyle="#e4c487";ctx.lineWidth=2;ctx.strokeRect(chest.x-22,chest.y-20,44,40);ctx.fillStyle="#e4c487";ctx.font="bold 10px monospace";ctx.textAlign="center";ctx.fillText("BOSS",chest.x,chest.y-26);ctx.restore();}
    }
  }
  if(s.state==="upgrade"&&s.pendingChest){
    const chest=s.pendingChest,art=drawEvolutionChest(ctx,chest,hangarSprites,(y,draw)=>terrainActors.push({y,draw}),"open");
    if(art&&chest.kind==="boss")terrainOverlays.push(()=>drawEquipmentPropLabel(ctx,art,chest.x,chest.y,"BOSS"));
  }
  const hold=extractionStatus(s);
  if(hold.active){ctx.save();ctx.strokeStyle="#e4c487";ctx.lineWidth=4;ctx.beginPath();ctx.arc(s.exit.x,s.exit.y,44,-Math.PI/2,-Math.PI/2+Math.PI*2*hold.progress);ctx.stroke();ctx.restore();}
  for(const def of sceneOf(s).doors){const pressure=doorPressureStatus(s,def);if(!pressure.active)continue;ctx.save();ctx.strokeStyle=pressure.warning?"#ffb07a":"#d5bb78";ctx.lineWidth=3;ctx.strokeRect(def.x*TILE-3,def.y*TILE-3,def.w*TILE+6,def.h*TILE+6);ctx.font="bold 11px monospace";ctx.fillStyle=ctx.strokeStyle;ctx.fillText("RUPTURE "+pressure.secondsRemaining+"s",def.x*TILE-16,def.y*TILE-12);ctx.restore();}
  for (const crate of s.crates) drawCommonCrate(crate);
  dessinerButin(ctx,s); // v1.43 : casiers et ramassages (BLOCKOUT)
  dessinerGenre2(ctx,s); // v1.43, second lot : lieux nommés et largage (BLOCKOUT)
  dessinerArchitectureQuartiers(ctx,s,(y,draw)=>terrainActors.push({y,draw}),{x:ox,y:oy,w:W,h:worldHeight});
  dessinerTerrain(ctx,s,(y,draw)=>terrainActors.push({y,draw}),draw=>terrainOverlays.push(draw));
  dessinerQuartiers(ctx,s); // v1.44 : voile des quartiers fermés, sas, commandes, libellés (BLOCKOUT)
  for (const alert of s.ventAlerts) drawVentAlert(alert);
  dessinerVaguesV143(ctx,s);
  if(s.closed)dessinerFlecheObjectif(ctx,s); // flèche vers la balise en cours (BLOCKOUT)
  if (!drill) for (const cache of s.cacheTerminals) drawArchive(ctx,cache,hangarSprites,(y,draw)=>terrainActors.push({y,draw}));
  for (const sentry of s.sentries) drawSentry(ctx, sentry, sentrySprites, s.tick);
  for (const pool of s.acid) drawAcid(ctx,pool,s.tick,acidSprites);
  if (s.archiveRemains) drawArchiveRemains(ctx,s.archiveRemains,s.tick,outpostContacts,refreshFieldSettings());
  drawWarriorRemains(ctx,s.warriorRemains,s.tick,warriorRemainsSprites,refreshFieldSettings());
  if(s.sector)drawSamples(ctx,s.drops,ox,oy,W,H);
  else for(const d of s.drops)circle(d.x,d.y,4,"#8ddcb4");
  for(const mine of s.mines) drawOutpostMine(ctx,mine,s.tick,outpostContacts);
  for(const m of s.strikes)circle(m.x,m.y,m.blast,"#d9893222","#e6a765");
  const reducedOrdnance=refreshFieldSettings();
  for (const z of s.zones) {
    if(drawEvolutionZone(ctx,z,s.tick,ordnance.flare,reducedOrdnance))continue;
    if (z.kind==="resin") circle(z.x,z.y,z.r,"#837a9e66","#b3a5d4");
    else drawFlare(ctx,z,s.tick,ordnance.flare,reducedOrdnance);
  }
  const canonDebout=boucheHerosDebout(ctx,s); // v1.80 : une balle quitte le canon, puis rejoint son point au sol
  for (const b of s.bullets) {
    const leve=canonDebout?canonDebout.hauteur/sy*Math.max(0,1-Math.hypot(b.x-p.x,b.y-p.y)/170):0;
    if(leve){ctx.save();ctx.translate(0,leve);}
    if(!drawEvolutionProjectile(ctx,b,reducedOrdnance)){
      if (b.kind==="grenade") drawThrownGrenade(ctx,b,ordnance.grenade,reducedOrdnance);
      else circle(b.x,b.y,2.6,"#ffe09a");
    }
    if(leve)ctx.restore();
  }
  for (const b of s.enemyShots) {
    if (!b.kind) drawSpitterShot(ctx,b,spitterSprites);
    else circle(b.x,b.y,b.kind==="spore"?5:4,b.kind==="kinetic"?"#dfac7e":b.kind==="gland_acid"?"#d9ff5b":b.kind==="spore"?"#a8b77d":"#c9a183","#deed9e");
  }
  for(const e of s.effects){
    if(drawUtilityEffect(ctx,e,s.tick,reducedOrdnance))continue;
    if(e.kind==="grenade_burst"){drawGrenadeImpact(ctx,e,s.tick,reducedOrdnance);continue;}
    ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,e.range,e.angle-e.half,e.angle+e.half);ctx.closePath();ctx.fillStyle=e.kind==="emp"?"#76b9ea55":e.kind==="neutralize"?"#93ddc655":e.kind==="ash_dust"?"#c5a58788":e.kind==="water_sweep"?"#79b9de66":e.kind==="prod"?"#9fd2ff77":"#f0a44a55";ctx.fill();ctx.strokeStyle=e.kind==="emp"?"#a3d9ff":e.kind==="neutralize"?"#a3e0ce":"#ffc77e";ctx.stroke();}
  const cullEnemies=entryParams.get("culling")!=="off";
  const drawContact=e=>{
    if(e.type==="queen" || e.type==="working_joe" || (e.type==="hugger"&&e.motion.phase==="attached"))return;
    if(cullEnemies&&!enemyInView(e,ox,oy-180/sy,W,worldHeight+360/sy))return;
    // These renderers already include their telegraphs. Keep the original painter's order
    // without querying canvas state or visiting every unrelated warning for each body.
    if(e.type==="warrior"){drawWarrior(ctx,e,warriorSprites);return;}
    if(e.type.startsWith("fr_")){
      if(e.cloak && isEnemyConcealed(s,e)){
        const alpha=ctx.globalAlpha;
        ctx.globalAlpha=.42;
        drawFranchiseEnemy(ctx,e,p,s.tick);
        ctx.globalAlpha=alpha;
      }else drawFranchiseEnemy(ctx,e,p,s.tick);
      return;
    }
    const beforeAlpha=ctx.globalAlpha;
    if(isEnemyConcealed(s,e))ctx.globalAlpha=.42;
    if(e.type==="chestburster")drawChestburster(ctx,e,s.containment,containmentSprites);
    else if(e.type==="elite"){if(!(e.skin&&drawFranchiseElite(ctx,e,p,s.tick)))drawOutpostElite(ctx,e,p,serviceStructures);}
    else if(e.type==="drone")drawArchiveDrone(ctx,e,outpostContacts);
    else if(e.type==="security_synth")drawSecuritySynth(ctx,e,s.tick,outpostContacts);
    else if(e.type==="spitter")drawSpitter(ctx,e,s,spitterSprites);
    else if(e.type==="egg") {if (!brood || !drawBroodEgg(ctx,e,broodSprites)) drawEgg(ctx,e,eggSprites);}
    else if(e.type==="hugger")drawFacehugger(ctx,e,facehuggerSprites);
    else if(e.type.startsWith("ori_")) {
      const margin=e.r*7.5;
      if(e.x+margin>=ox && e.x-margin<=ox+W && e.y+margin>=oy && e.y-margin<=oy+worldHeight) drawKestrel(ctx,e,s);
    }
    else circle(e.x,e.y,e.r,"#192323","#a0adab");if((e.type==="spitter"||e.type==="security_synth")&&e.windup>0){ctx.strokeStyle="#c1d969";ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.aimAngle)*250,e.y+Math.sin(e.aimAngle)*250);ctx.stroke();}if(e.type==="ori_pressure_hunter"&&e.chargeWindup>0){ctx.strokeStyle="#ed9b5e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.chargeAngle)*180,e.y+Math.sin(e.chargeAngle)*180);ctx.stroke();ctx.lineWidth=1;}if(e.type==="ori_pressure_hunter"&&e.chargeTicks>0)circle(e.x,e.y,e.r+4,null,"#ffc074");if(e.type==="ori_hive_sentinel")circle(e.x,e.y,e.r+3,null,"#9c97cc");if(e.type==="ori_resin_worker"&&e.resinWindup>0)circle(e.x,e.y,e.r+7,null,"#c9b5e4");if(e.type==="ori_acid_ambusher"&&e.windup>0){ctx.strokeStyle="#d6eb69";ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.aimAngle)*190,e.y+Math.sin(e.aimAngle)*190);ctx.stroke();}if(e.type==="ori_slag_bulwark"){
      ctx.strokeStyle=e.guardBrokenUntil>s.tick?"#f2d3b3":"#7b716b";
      ctx.beginPath();ctx.arc(e.x,e.y,e.r+3,e.facingAngle-1.15,e.facingAngle+1.15);ctx.stroke();
      if(e.debrisWindup>0)circle(e.x,e.y,e.r+6,null,"#d1a26d");
    }
    if(e.type==="ori_coolant_stalker"&&e.ambushWindup>0)circle(e.x,e.y,e.r+5,null,"#c0f1f0");
    if(e.type==="ori_chamber_guardian"&&e.tailWindup>0){
      ctx.strokeStyle="#c3a0d4";ctx.beginPath();ctx.arc(e.x,e.y,75,e.tailAngle-1.25,e.tailAngle+1.25);ctx.stroke();
    }
    if(e.type==="ori_ash_guard"&&e.ashWindup>0)circle(e.x,e.y,e.r+6,null,"#d4aa7f");
    if(e.type==="ori_flood_warrior"&&e.floodWindup>0)circle(e.x,e.y,e.r+7,null,"#91dbff");
    if(e.type==="ori_drain_skimmer"&&e.shoreWindup>0)circle(e.x,e.y,e.r+5,null,"#93daf3");
    if(e.type==="ori_freight_runner"&&e.freightWindup>0){
      ctx.strokeStyle="#e4dc9b";ctx.beginPath();ctx.moveTo(e.x,e.y);
      ctx.lineTo(e.x+Math.cos(e.freightAngle)*170,e.y+Math.sin(e.freightAngle)*170);ctx.stroke();
    }
    if(e.type==="ori_thermal_scout"&&e.thermalMarkUntil>s.tick)circle(e.x,e.y,e.r+4,null,"#f3b78a");
    for(const [kind,windup,color] of [
      ["ori_duct_stalker",e.ventWindup,"#8ac2a0"],["ori_conduit_lurker",e.foldWindup,"#c0bd9b"],
      ["ori_tunnel_burster",e.tremorWindup,"#e1c49b"],["ori_scaffold_crawler",e.scaffoldWindup,"#e2af7b"],
      ["ori_rail_climber",e.railWindup,"#b2cfff"],["ori_vacuum_stowaway",e.hatchWindup,"#b0d7e5"]
    ])if(e.type===kind&&windup>0)circle(e.x,e.y,e.r+7,null,color);
    if(e.type==="elite"){ctx.fillStyle="#c57c78";ctx.fillRect(e.x-20,e.y-25,40*Math.min(1,Math.max(0,e.hp/(e.enrageAt?e.enrageAt/.4:e.finalElite===false?185:220))),3);}
    ctx.globalAlpha=beforeAlpha;};
  const npcOverlays=[],paintNpcOverlay=draw=>npcOverlays.push(draw);
  const actors=[...terrainActors,...s.enemies.map(e=>({y:e.y,draw:()=>drawContact(e)}))];
  if(brood)actors.push({y:s.enemies.find(e=>e.type==="queen")?.y??p.y,draw:()=>drawBroodQueen(ctx,s,broodSprites)});
  if(station)actors.push({y:p.y,draw:()=>drawStationPeopleAndProps(ctx,s,stationSprites)});
  else {
    actors.push({y:s.pnj?.y??p.y,draw:()=>drawLot3Pnj(ctx,s,paintNpcOverlay)});
    actors.push({y:s.poste?.y??p.y,draw:()=>drawLot4Poste(ctx,s,paintNpcOverlay)});
    actors.push({y:p.y,draw:()=>{drawMarine(ctx,s,marineSprites);drawArmeBlockout(ctx,s)||drawLot2Arme(ctx,s)||drawLot3Arme(ctx,s)||drawLot4Arme(ctx,s)||drawIndividualWeapon(ctx,s)||drawArmeProfil(ctx,s);}});
  }
  for(const actor of sy===1?actors:depthSorted(actors))actor.draw();
  for(const draw of terrainOverlays)draw();
  for(const draw of npcOverlays)draw();
  drawAcidShield(ctx,s,reducedOrdnance);
  drawHuggerGrab(ctx,s,facehuggerSprites);
  if (s.weaponId==="weapon_f44aa") drawF44Reticle(ctx,f44Contact(s));
  drawFieldFx(ctx,s,p);
  fieldBed(s.state==="run" && !s.paused && !document.hidden,false,station?"seegson":brood?"hive":undefined);
  ctx.restore();
  ctx.save();ctx.scale(1,sy);
  drawDarkness(ctx,s,ox,oy,W,worldHeight,(a,b)=>clearLine(s.grid,a,b));
  ctx.restore();
  dessinerTerrainEcran(ctx,s,ox,oy,W,H,sy); // projected geometry, unscaled HUD text
  dessinerPurge(ctx,s,W,H); // v1.43 : compte à rebours et onde de purge (BLOCKOUT)
  dessinerGenre2Ecran(ctx,s,W); // v1.43, second lot : purge de la Survie de 15 minutes
  if (!station) {
    radarScreen.clearRect(0,0,164,164);
    const scan=drawRadar(radarScreen,s,trackerViewer,undefined,reducedOrdnance);
    const sensorLabel=!scan.available?"Aucun détecteur équipé":!scan.active?"Détecteur en recharge, aucun écho":
      "Détecteur orienté à 180 degrés : "+scan.contacts.length+" contacts mobiles ; portée "+Math.round(scan.darkRange)+(scan.darkRange!==scan.range?" à "+Math.round(scan.range)+" en zone éclairée":"")+" pixels";
    if(radarScreen.canvas.getAttribute("aria-label")!==sensorLabel)radarScreen.canvas.setAttribute("aria-label",sensorLabel);
    drawSensorWarnings(ctx,s,scan,{x:ox,y:oy,w:W,h:worldHeight,verticalScale:sy,screenHeight:H});
  }
  if (station) drawStationGuide(ctx,s,ox,oy,W,H,sy);
  if (brood) drawBroodGuide(ctx,s,ox,oy,W,H,sy);
  renderSentryMonitor(s);
  renderAbilityButton(s);
  const secs=Math.floor(s.tick/TICK),t=String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
  const queenTelemetry=[];
  if (brood) {
    const phase="LV-426  /  "+phaseNames[s.queen.phase];
    const target=queenObjective(s).label;
    if(nestPhase.textContent!==phase) nestPhase.textContent=phase;
    if(nestTarget.textContent!==target) nestTarget.textContent=target;
    nestTimer.hidden=!s.queen.deadline;
    if(s.queen.deadline) {
      const timeLeft=timecode(Math.ceil(Math.max(0,s.queen.deadline-s.tick)/TICK)*TICK);
      if(nestRemaining.textContent!==timeLeft) nestRemaining.textContent=timeLeft;
    }
    if (s.bossDefeated) queenTelemetry.push("Reine neutralisée");
    else if (s.bossSpawned) queenTelemetry.push("Reine "+Math.ceil(100*s.enemies.find(e=>e.type==="queen").hp/NEST.queenHp)+" %");

  }
  if (station) {
    const goal=stationGoal(s).label;
    if(nestPhase.textContent!=="Sévastopol / Maintenance") nestPhase.textContent="Sévastopol / Maintenance";
    if(nestTarget.textContent!==goal) nestTarget.textContent=goal;
  }
  const batonReady=station && (s.station.batonAt<0 || s.tick-s.station.batonAt>=batonDelay);
  updateInstruments(batonReady,t);
  const guide=enSansFin()?derelictGuide(sansFin.variante,guideSansFin(sansFin)):survivalGuide(s);
  updateSurvivalGuide(guide);
  if(consoleScreen==="log"){
    const h=station ? [
      "PV "+p.hp+"/"+p.maxHp, "Niv. "+p.level, ...(!s.station.upgrade && s.state!=="upgrade" ? ["XP "+p.xp+"/"+xpNeeded(s)] : []),
      "Composants "+s.station.parts.length+"/2","Matraque "+(batonReady?"prête":"en recharge"),"IEM "+deviceLabels[s.station.device]
    ] : brood ? [
      "PV "+p.hp+"/"+p.maxHp,WEAPON_DEFS[s.weaponId].label+" · "+(p.reload?"RECHARGE":p.ammo+"/"+p.mag),
      "Contacts "+s.enemies.length,...queenTelemetry
    ] : [isSurvival(s.missionId)?t+(isEndless(s.missionId)?" · INFINI · cycle "+(endlessCycle(secs)+1)+" · "+breathPhase(secs,survivalTimeline(s.missionId)).toUpperCase():enSansFin()?" · "+etiquetteSansFin(sansFin):" / "+String(courteDuree(s,survivalTimeline(s.missionId).duration)/60).padStart(2,"0")+":00 · "+breathPhase(courteHorloge(s,secs),survivalTimeline(s.missionId)).toUpperCase()):t,...(s.missionId==="mission_salvage"?["SIMULATION"]:[]),...(s.crewId==="marine"?[]:[COLONIAL_CREW[s.crewId]]),WEAPON_DEFS[s.weaponId].label,"PV "+p.hp+"/"+p.maxHp,"Chargeur "+(p.reload?"RECHARGE":p.ammo+"/"+p.mag),"Niv. "+p.level,"XP "+p.xp+"/"+xpNeeded(s),abilityLabel(s),"Éliminations "+s.kills,"Menaces "+s.enemies.length,...(singleContinuity(s.missionId)||isFilmSurvival(s.missionId)?[]:["KESTREL "+s.enemies.filter(e=>e.type.startsWith("ori_")).length]),...(s.enemies.some(e=>e.type.startsWith("fr_"))?["Franchise "+s.enemies.filter(e=>e.type.startsWith("fr_")).length]:[]),"Coffres "+s.chests.length,...(containment ? ["Clapet "+(s.containment.shutterClosed?"fermé":"ouvert")] : []),...(sentryDrill ? ["Assaut "+s.drillWave+"/2"] : []),...(drill ? ["Issue "+(canExtract(s)?"ouverte":"verrouillée")] : [(s.closed?"Objectif · "+closedObjective(s):s.betty?"Objectif "+(s.betty.step+(bettyReady(s)?0:1))+"/3 · "+bettyObjective(s):"Relais "+(s.terminal.activated?"OK":"À ACTIVER")),...(s.missionId==="mission_salvage"?["Archives "+cacheCount(s)+"/"+s.cacheTerminals.length]:[]),"Alarme "+Math.max(0,Math.ceil((s.alarmUntil-s.tick)/TICK))+"s"]),"Mission "+MISSION_DEFS[s.missionId].label,s.tick>=s.deployReady?"Pose disponible":"Prochaine pose "+Math.ceil((s.deployReady-s.tick)/TICK)+" s",s.evolved?"ÉVOLUTION":"Arme "+p.rank+"/8"];if(supportsDynamicAlert(s)){const risk=alertSummary(s);h.push("Alerte "+risk.current+"/5 · départ "+risk.initial+" · objectifs "+risk.objectives);}const sasLog=sasDefenseStatus(s);if(sasLog.available)h.push("Défense de sas "+sasLog.seconds+"/60 s · meilleur "+Math.floor(sasLog.bestTicks/TICK)+" s");const html=h.map(v=>"<span>"+v+"</span>").join("");if(hud.innerHTML!==html)hud.innerHTML=html;
  }
  const charging = eggDrill && s.enemies.some(e => e.type === "hugger" && e.motion.phase === "coil");
  let drillInstruction = "";
  if (patrol) drillInstruction = s.terminal.activated
    ? "Contacts dans le hangar · Guerriers restants " + s.enemies.length + "/2"
    : "Rejoignez la balise ambre à l’est du hangar et activez-la avec Interagir (E).";
  if (warriorDrill && s.state === "run" && !s.paused) drillInstruction = warriorDrillMessage(s);
  if (sentryDrill && !canExtract(s)) {
    if (!s.deployReady) drillInstruction = "Posez la sentinelle (F ou bouton Sentinelle) pour commencer.";
    else if (s.nextSpawn) {
      const side = s.drillWave === 0 ? "Est" : "Ouest";
      drillInstruction = side+" · arrivée des contacts dans "+Math.ceil((s.nextSpawn-s.tick)/TICK)+" s";
    } else if (s.enemies.length) drillInstruction = "Assaut "+s.drillWave+"/2 · attirez les contacts dans la ligne de tir.";
  }
  const msg=s.state==="dead"?(enSansFin()?"Carte sans fin terminée · bilan":"Échec — relancer"):s.state==="won"?(isEndless(s.missionId)?"Retrait confirmé · score enregistré":"Extraction réussie"):s.state==="upgrade"?"Choisir une amélioration":s.paused?"En pause":charging?"Le Facehugger se ramasse. Écartez-vous de la flèche.":canExtract(s)?(isEndless(s.missionId)?"Retrait disponible — rejoignez le pad et utilisez Interagir pour arrêter, ou continuez.":drill?"Évacuez par le cercle vert à l’ouest du hangar (Interagir).":"Extraction ouverte — rejoindre le cercle vert et appuyer E"):s.missionId==="mission_salvage"&&s.bossDefeated&&s.terminal.activated&&secs>=DURATION&&cacheCount(s)<MISSION_DEFS[s.missionId].requiredCaches?"Archives manquantes : 2 caisses requises avant l'extraction.":drillInstruction||s.events.at(-1)?.text||"Survivre à l'incident";
  let instruction = msg;
  if (containment && !s.paused) instruction = containmentMessage(s);
  if (warriorDrill && drillInstruction) instruction = drillInstruction;
  if (brood) instruction=queenInstruction(s)||instruction;
  if (s.betty && s.state==="run" && !s.paused) instruction=bettyInstruction(s);
  if (s.closed && s.state==="run" && !s.paused) instruction=closedInstruction(s);
  if (station) {
    instruction=stationInstruction(s)||instruction;
    document.querySelector("#reload").disabled=!batonReady || s.paused || s.state!=="run";
    document.querySelector("#deploy").disabled=s.station.device!=="held" || s.paused || s.state!=="run";
  } else {
    document.querySelector("#reload").disabled=false;
    document.querySelector("#deploy").disabled=false;
  }
  if(guide&&s.state==="run"&&!s.paused){
    // The persistent guide owns the objective. Keep the centre clear except
    // for fresh field events, including an interrupted extraction.
    const event=s.events.at(-1);
    instruction=event&&s.tick-event.tick<4*TICK?event.text:"";
  }else if(hold.active&&s.state==="run")instruction="Extraction : restez dans le pad · "+hold.secondsRemaining+" s.";
  if(s.state==="run"&&!s.paused&&attachedHugger(s))instruction=huggerGrabNotice(s)+(hold.active?" · Extraction "+hold.secondsRemaining+" s":"");
  write(element("interact"),hold.active&&!deferredChest(s)?"Extraction · "+hold.secondsRemaining+" s":"Interagir");
  if(status.textContent!==instruction) {
    status.textContent=instruction;
    status.dataset.updated=String(s.tick);
  }
  status.classList.toggle("quiet",s.tick-Number(status.dataset.updated)>TICK*6 && !canExtract(s) && !drill);
  syncScreens();
  updateEvolutionChestPreview(chestPreview,s);
  const sig=s.state+":"+s.offers.join(",")+":"+s.p.level+":"+banishMode+":"+(s.levelTools?.banish??"")+":"+refreshesLeft(s);
  if ((s.state==="won"||s.state==="dead") && settledRun!==s) settle();
  if(sig!==previous) {
    previous=sig;choices.replaceChildren();

    if(s.state==="upgrade") {
      const pending=s.pendingChest;
      chestCancel.hidden=!pending;chestNext.hidden=!(pending?.type==="evolution"&&eligibleEvolutions(s).length>3);
      refreshButton.hidden=!!pending||s.requisitionRefresh===undefined;
      refreshButton.disabled=!refreshedOffers(s).length;
      refreshButton.textContent=refreshesLeft(s) ? "Renouveler les choix (R) · "+refreshesLeft(s) : "Renouvellement utilisé";
      const tools=s.levelTools;
      skipButton.hidden=banishButton.hidden=!!pending||!tools;
      if (tools) {
        skipButton.disabled=!canSkip(s);
        skipButton.textContent="Passer (X) · +"+Math.max(1,Math.ceil(xpNeeded(s)*SKIP_XP_RATIO))+" XP";
        if (!tools.banish || !s.offers.some(banishable)) banishMode=false;
        banishButton.disabled=!tools.banish || !s.offers.some(id=>canBanish(s,id));
        banishButton.textContent=banishMode ? "Choisir la carte à écarter (B pour annuler)" : "Écarter (B) · "+tools.banish;
        banishButton.setAttribute("aria-pressed",String(banishMode));
      }
      rankTitle.textContent=pending?(pending.kind==="boss"?"Coffre de boss":"Coffre d’élite")+(pending.type==="evolution"?" · Évolution":" · Récompense"):(station ? "Spécialisation" : "Réquisition")+" · Niveau "+s.p.level;
      panneauLargage(s,{titre:rankTitle,texte:element("rank-text"),renouveler:refreshButton,passer:skipButton,ecarter:banishButton});
      s.offers.forEach((id,index)=>{
        const button=document.createElement("button");
        if (station) stationChoice(button,id,index);
        else drawRequisitionButton(button,s,id,index);
        if (banishMode) {
          button.disabled=!canBanish(s,id);
          button.setAttribute("aria-label",(button.getAttribute("aria-label")||button.textContent)+" — écarter");
          button.classList.add("banish-target");
        }
        button.dataset.offer=id;button.onclick=()=>pickOffer(id);
        choices.append(button);
      });
      choices.firstElementChild?.focus({preventScroll:true});

    }
  }
}
function frame(now){
  panneauOrdresV143(s);panneauGenre2(s,scoreGenre2);
  if(densityBench){densityBench.frames.push(now-last);for(const e of s.enemies)e.hp=10**9;s.p.hp=s.p.maxHp;if(s.state==="upgrade")s.state="run";}
  pollGamepad();acc+=Math.min(.1,(now-last)/1000);last=now;
  const simulationStart=densityBench?performance.now():0;
  let iterations=0;
  while(acc>=1/TICK&&iterations<6){
    iterations++;
    const entree={x:(Number(keys.has("right"))-Number(keys.has("left"))) || padSample?.x || 0,y:(Number(keys.has("down"))-Number(keys.has("up"))) || padSample?.y || 0,reload,interact,deploy,door,noisemaker,medical,ability,terrain:terrainEntree()};
    Object.assign(entree,screenDirectionToWorld(entree.x,entree.y,s.viewProjection));
    if(enSansFin())avancerSansFin(sansFin,entree,step);else step(s,entree);
    ability=false;reload=false;interact=false;deploy=false;door=false;noisemaker=false;medical=false;acc-=1/TICK;
  }
  if(!densityBench&&!s.paused&&["run","upgrade"].includes(s.state)&&s.tick>=OPERATION_UNLOCK_TICKS&&!enSansFin()){
    const progress=recordProgress(profile,s);if(progress.changed){entryAccessNotice="";persistProfile();}
  }
  if(densityBench){
    const renderStart=performance.now();render();
    densityBench.workFrames.push({simulationMs:renderStart-simulationStart,renderMs:performance.now()-renderStart,steps:iterations,tick:s.tick,enemies:s.enemies.length});
    if(densityBench.workFrames.length>1200)densityBench.workFrames.splice(0,densityBench.workFrames.length-1200);
  }else render();
  requestAnimationFrame(frame);
}
document.querySelector(".field").inert=false;
document.querySelector(".signal-acquire").remove();
requestAnimationFrame(frame);
