import {initialiseMissionView, carryMissionView, screenToWorld, screenDirectionToWorld, screenHeadingToWorld} from "./mission-projection.mjs";
import {bindMissionViewControls, missionViewStorage} from "./mission-view-ui.mjs";
import {readExpeditionPad,steerDialog} from "./expedition-pad.mjs";
import {missionFrame,frameBanner,placeLabel} from "./mission-frame.mjs";
import {bearingName,campaignReadout,civilianReadout,convoyPrompt,defensePoints,driverPrompt,emergencyReadout,energyReadout,fieldPrompt,freightReadout,loaderTarget,logisticsPoints,orderName,passageReadout,pilotInstructions,roleName,roster,squadReadout,vehicleReadout} from "./expedition-briefing.mjs";
import {atDriverDock,interventionGoal,interventionHud,interventionMenu,interventionPoints,issueIntervention,renderIntervention,sectorPassage} from "./expedition-interventions.mjs";
import {stretcherActive} from "./world-stretcher.mjs";
import {fieldAlerts,renderFortifications,showSquadSection,squadTools} from "./expedition-support.mjs";
import {fieldPoints,fieldGoal,fieldMenu,fieldAction,renderFieldPanel,fieldHud,fieldContext,resumeFieldRoute} from "./expedition-hadley.mjs";
import {renderRecovery} from "./expedition-rescue.mjs";
import {recoveryAction,recoveryGoal,recoveryHint,recoveryPoints,recoveryPins} from "./world-recovery.mjs";
import {incidentGoal} from "./world-incident.mjs";
import {incidentPin} from "./world-incident-art.mjs";
import {convoyPoints} from "./world-relief.mjs";
import {moraleState,setStance} from "./world-morale.mjs";
import {defenseAction} from "./world-defense.mjs";
import {defensePins} from "./world-defense-art.mjs";
import {mobilize} from "./world-specialists.mjs";
import {convoyView,assignmentPoint,assignmentLabel,shiftAssignment,drawAssignment} from "./expedition-assignment.mjs";
import {commandSquad,memberLost,nearbySquad,orderMember,squadSummary} from "./world-squad.mjs";
import {civilianPoints,civilianSummary,civilianTarget} from "./world-civilians.mjs";
import {maintenanceAction,maintenanceStatus,serviceVehicle} from "./world-maintenance.mjs";
import {freightHint,freightCount} from "./world-freight.mjs";
import {expeditionPins} from "./world-team-art.mjs";
import {bindFullscreen} from "./display-mode.mjs";
import {andyStation,liftWait} from "./world-renaissance.mjs";
import {BREATH_SECONDS,hasAir} from "./world-auriga.mjs";
import {stormConditions} from "./world-prometheus.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
import {prepareFieldAudio,refreshFieldSettings} from "./field-audio.mjs";
import {loadTrackerViewer} from "./radar.mjs";
import {toggleTracker,trackerScan,trackerReadout,drawTrackerScope} from "./world-tracker.mjs";
import {fieldBed} from "./field-fx.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde,chooseHorde,hordeChoosing,HORDE_UPGRADES,hordeNeeded,HORDE} from "./world-horde.mjs";
import {hordePhase} from "./world-director.mjs";
import {rewardCards,chooseChest,cancelChest,HORDE_PROTOCOLS} from "./world-rewards.mjs";
import {prepareExpeditionReceipt,settleExpedition,expeditionCredits} from "./world-settlement.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {VEHICLE_TYPES} from "./world-vehicles.mjs";
import {beginWorld,decodeWorld,encodeWorld,LEGACY_WORLD_ACCESS_VERSION,activeVehicle,actor,getZone,interact,boardOrLeave,flight,stepWorld,nearbyAction,vehicleNear,nextGoal,routePortal,objectivePoint,operationsLinked} from "./world-engine.mjs";
import {loadWorldArt,drawScene,drawChart,mapProjection} from "./world-render.mjs";
import {loadProfile,saveProfile,recordPlaceDossiers,PROFILE_KEY,PROFILE_BACKUP_KEY} from "./meta.mjs";
import {worldAccess} from "./progression.mjs";
import {worldDossier,zoneDossier} from "./dossier-sheets.mjs";
import {hordeOrders,hordeClock} from "./horde-navigation.mjs";
import {CAREER_KEY,MISSIONS,missionCount,canExtend,canContinue,startCareer,advanceCareer,careerFinished,trainMember,writeCareer} from "./world-career.mjs";
import {careerConsole,convoyHud,frontierHud} from "./expedition-career.mjs";
import {freeplayCard,freeplayOutcome,freeplayCountdown} from "./world-freeplay.mjs";
import {hordeNeed,campaignClosed,awaitingLaunch as awaitingSettings,launchCampaign,contextCommand,CAMPAIGN_ORDERS,CAMPAIGN_COMMANDS} from "./world-progression.mjs";
import {commandConsole} from "./expedition-base.mjs";
import {baseAction,PACKAGES} from "./world-base.mjs";
// BL-LORE-16/23 : campagne « Après », lancée par « ?campagne=apres » (options « mort » et « difficulte »).
import {APRES_WORLDS} from "./world-apres.mjs";
import {APRES_KEY,beginApres,advanceApres,readApres,writeApres,apresCard,apresOutcome,apresNextLabel,apresSummary,apresReglages,apresLaunch,apresBilan,apresText,decodeApres,APRES_MIGRATION_NOTE} from "./campagne-apres-v142.mjs";
import {apresConsole} from "./campagne-apres-panel.mjs";
import {activerMondeQuartiersVue,dessinerMondeQuartiers} from "./monde-quartiers-v144.mjs";
const apresMode=new URL(location.href).searchParams.get("campagne")==="apres";
function apresFirst(){try{return readApres(localStorage)?.world??APRES_WORLDS[0];}catch{return APRES_WORLDS[0];}}

prepareOfflineNavigation(()=>{
  const results = {};
  for (const site of worlds.filter(site => site.id === "hadley" || site.id === "lv223" || site.id === "auriga" || site.id === "renaissance")) {
    const run = !campaignMode && world === site && !saveProblem ? s : decodeWorld(localStorage.getItem(key(site.id)), site);
    results[site.id] = run && (run.tick > 0 || run.result !== "playing") ? run.result : "new";
  }
  return results;
});
prepareFieldAudio();
import {frameHistory,frameReport,fieldDensity,LIGHT_KEY} from "./expedition-performance.mjs";
const worlds=[hadley,hadleyHorde,...otherWorlds,...(apresMode?APRES_WORLDS:[])], $=id=>document.getElementById(id);
const pacing=frameHistory();
let lightCanvas=false;
try{lightCanvas=localStorage.getItem(LIGHT_KEY)==="1";}catch{}
function showPacing(){
  $("frame-report").textContent=frameReport(pacing.read());
  $("light-canvas").checked=lightCanvas;
}
$("frame-clear").onclick=()=>{pacing.reset();showPacing();};
$("light-canvas").onchange=e=>{
  lightCanvas=e.target.checked;
  try{localStorage.setItem(LIGHT_KEY,lightCanvas?"1":"0");}
  catch{note("Résolution appliquée pour cette session uniquement.");}
  pacing.reset();showPacing();
};
function accessProfile(){try{return loadProfile(localStorage).profile;}catch{return loadProfile(null).profile;}}
let profile=accessProfile(),activeAccess={allowed:true,reason:"",legacyResume:false},accessNotice="";
const worldGate=(site,run=null)=>worldAccess(profile,site.id,{legacyResume:run?.worldId===site.id&&run.accessVersion===LEGACY_WORLD_ACCESS_VERSION});
const query=new URL(location.href).searchParams;
activerMondeQuartiersVue(query); // v1.44 : plan en quartiers des mondes (&quartiers=0 pour s'en passer)
const firstWorld=apresMode?apresFirst():worlds.find(w=>w.id===query.get("monde"))||hadley;
const campaignMode=firstWorld===hadley&&query.get("campagne")==="1";
const careerUI=careerConsole(careerAction);
const baseUI=commandConsole(commitBase);
let awaitingLaunch=false;
const screen=$("screen"),ctx=screen.getContext("2d"),keys=new Set(),touches=new Map(),art=loadWorldArt(firstWorld);
const pauseMenu=$("field-pause");
const squadPanel=$("squad-panel");
const standardCommands=$("field-commands").textContent;
const standardPadCommands=$("field-pad-commands").textContent;
let trackerViewer,fieldPad=null,padInUse=false,lastPaint=-Infinity;
let saveBaseline=null, saveProblem="", storageFailed=false;
let receipt=null,wasHolding=false,shownRecipes="",shownChests="";
let world,s,camera,paused=false,choice="next",custom=null,points=[],lastTime=0,acc=0,lastHud=0,lastSave=0,toastUntil=0,pointer=null,mouseFire=false;
const refreshMissionView=bindMissionViewControls({getRun:()=>s,onChange:()=>{camera=null;persist();}});
const key=id=>"aliens-survivor-expedition-1-"+id;
const slot=site=>campaignMode&&site===hadley?CAREER_KEY:apresMode&&site.apres?APRES_KEY:key(site.id);
// Campagne « Après » : textes du point à tenir, à la place de ceux de la console de Hadley.
const worded=text=>s?.apres?apresText(world,text):text;
function savedWorld(site){
  try{
    if(apresMode&&site.apres){
      // decodeApres migre une sauvegarde de la première version (campagne-apres-v142.mjs).
      const raw=localStorage.getItem(APRES_KEY),saved=raw===null?null:decodeApres(raw);
      return {raw,run:saved?.world===site?saved.s:null,migrated:!!saved?.migrated};
    }
    const raw=localStorage.getItem(slot(site)),run=raw===null?null:decodeWorld(raw,site);
    return {raw,run:!!run?.career===(slot(site)===CAREER_KEY)?run:null};
  }catch{return {raw:null,run:null};}
}
function openCareer(){
  if(!s.career||saveProblem)return;
  clearInputs();acc=0;
  careerUI.paint(world,s,awaitingLaunch);
}
function careerAction(action,id,skill){
  if(!s.career||saveProblem&&!(action==="reset"&&saveProblem==="invalid"))return;
  const next=action==="reset"?startCareer(world):action==="advance"?advanceCareer(world,s):
    action==="extend"?advanceCareer(world,s,true):
    action==="frontier"?advanceCareer(world,s,"frontier"):action==="free"?advanceCareer(world,s,"free"):
    action==="train"?structuredClone(s):awaitingLaunch?s:null;
  if(!next||action==="train"&&!trainMember(next,id,skill))return;
  carryMissionView(s,next);
  if(action==="launch"&&awaitingSettings(next)&&!launchCampaign(next,id,skill))return;
  try{
    const status=writeCareer(localStorage,world,next,saveBaseline);
    if(status==="changed"){
      careerUI.panel.close();protectSave("changed");return;
    }
    if(status!=="saved")throw Error("Invalid campaign state");
  }catch{
    const error="Journal indisponible. Libérez de l’espace ou autorisez le stockage, puis réessayez.";
    if(careerUI.panel.open)careerUI.error(error);else note(error);
    return;
  }
  if(action==="train"){
    const member=team=>team.squad.members.find(m=>m.id===id);
    s.career=next.career;member(s).hp=member(next).hp;
    if(squadPanel.open)squadControls();
    saveBaseline=encodeWorld(s);hud();
    careerUI.paint(world,s,false,skill==="heal"?"Blessure traitée.":"Spécialisation enregistrée.");
    return;
  }
  careerUI.panel.close();load(world,false,true);
  note((freeplayCard(s)??MISSIONS[s.career.stage]).title+" · E pour recruter au départ");
}
// Campagne « Après » : le même bouton passe à la sortie suivante, ou refait la sortie perdue.
function apresNext(){
  if(!s.apres||saveProblem)return;
  const next=advanceApres(s);
  if(!next)return;
  carryMissionView(s,next);
  try{
    persist();
    if(writeApres(localStorage,next,saveBaseline)!=="saved")throw Error("Invalid campaign state");
  }catch{note("Journal indisponible. Libérez de l’espace ou autorisez le stockage, puis réessayez.");return;}
  load(APRES_WORLDS[next.apres.sortie],false,true);
  note(apresCard(s).title+" · E pour recruter au départ");
}
// Écran de lancement et bilan de sortie de la campagne « Après » (campagne-apres-panel.mjs).
const apresUI=apresConsole(apresStart,()=>{apresUI.panel.close();apresNext();});
let apresShown=false;
function apresStart(death,difficulty){
  const next=apresMode&&awaitingLaunch?beginApres({death,difficulty}):null;
  if(!next)return;
  s=carryMissionView(s,next);refreshMissionView();awaitingLaunch=false;persist();
  // Stockage refusé : l'écran reste ouvert, la campagne n'est pas lancée.
  if(storageFailed){awaitingLaunch=true;apresUI.error("Journal indisponible. Libérez de l’espace ou autorisez le stockage, puis réessayez.");return;}
  apresUI.panel.close();hud();
  if(!saveProblem)note(apresCard(s).title+" · E pour recruter au départ");
}
function apresReview(){
  const view=s.apres&&!saveProblem?apresBilan(s):null;
  if(view)apresUI.bilan(view);
}
$("career-open").onclick=$("career-review").onclick=()=>apresMode?apresReview():openCareer();
function commitBase(room,id){
  if(!baseUI.panel.open||saveProblem||!checkWorldAccess())return "Journal indisponible.";
  const next=structuredClone(s),message=baseAction(world,next,room,id);
  if(!message)return "Cette action n’est plus disponible.";
  if(!awaitingLaunch){
    try{
      const status=writeCareer(localStorage,world,next,saveBaseline);
      if(status==="changed"){
        baseUI.panel.close();careerUI.panel.close();protectSave("changed");
        return "Le journal a changé dans un autre onglet.";
      }
      if(status!=="saved")return "Décision refusée. Le journal reste inchangé.";
      saveBaseline=encodeWorld(next);
    }catch{return "Stockage indisponible. Aucune dépense enregistrée.";}
  }
  // Keep the live objects registered for squad navigation, bonds and sound.
  Object.assign(s.squad,next.squad);
  Object.assign(s.bonds,next.bonds);
  Object.assign(s,{...next,squad:s.squad,bonds:s.bonds});
  if(selectedMember)selectedMember=s.squad.members.find(m=>m.id===selectedMember.id)??null;
  destinations();hud();
  if(s.ending?.closed){baseUI.panel.close();openCareer();}
  return message;
}
$("base-open").onclick=$("career-base").onclick=$("base-review").onclick=()=>{
  if(!s.base||saveProblem||!checkWorldAccess())return;
  clearInputs();acc=0;baseUI.show(world,s,awaitingLaunch);
};
baseUI.panel.addEventListener("close",()=>{
  if(!s?.base||saveProblem)return;
  if(careerUI.panel.open)careerUI.paint(world,s,awaitingLaunch);
  if(squadPanel.open){
    squadControls();servicePanel();
    if(!$("defense-panel").hidden)openFortifications();
    else if(!$("recovery-panel").hidden)openRecovery();
    else if(!$("driver-panel").hidden)openIntervention("driver");
    else if(!$("stretcher-panel").hidden)openIntervention("stretcher");
    else if(!$("convoy-panel").hidden)openFieldPanel("convoy");
    else if(!$("medevac-panel").hidden)openFieldPanel("medevac");
  }
});
function refreshWorldChoices(){
  if(campaignMode){$("world-access-note").hidden=true;return;}
  // Campagne « Après » : la note sur l'expédition de survie ne la concerne pas (bible 178 §8, défaut 7).
  if(apresMode){$("world-access-note").textContent=accessNotice;$("world-access-note").hidden=!accessNotice;return;}
  const freshHorde=worldGate(hadleyHorde);
  if(freshHorde.allowed)accessNotice="";
  for(const opt of $("world-select").options){
    const site=worlds.find(w=>w.id===opt.value),saved=site===world?s:savedWorld(site).run,gate=worldGate(site,saved);
    opt.disabled=!gate.allowed;opt.textContent=site.name+(gate.legacyResume?" · Ancienne partie":gate.allowed?"":" · Verrouillée");
    opt.title=gate.reason;
  }
  const reason=accessNotice||(activeAccess.legacyResume?"Reprise de l’ancienne partie autorisée. Pour recommencer : "+freshHorde.reason:freshHorde.reason);
  $("world-access-note").textContent=reason;$("world-access-note").hidden=!reason;
}
function checkWorldAccess(){
  profile=accessProfile();activeAccess=worldGate(world,s);
  if(!activeAccess.allowed){accessNotice=activeAccess.reason;paused=true;clearInputs();acc=0;if(!pauseMenu.open)openPause();}
  refreshWorldChoices();return activeAccess.allowed;
}
const option=(node,value,label)=>node.add(new Option(label,value));
function note(message){
  if(!message)return;
  if(pauseMenu.open){$("pause-feedback").textContent=message;return;}
  $("toast").textContent=message;toastUntil=performance.now()+2600;
}
function protectSave(reason){
  if(saveProblem===reason)return;
  saveProblem=reason;paused=true;clearInputs();hud();
}
function persist(report=false){
  if(awaitingLaunch||saveProblem||!checkWorldAccess())return;
  try{
    const id=slot(world);
    if(localStorage.getItem(id)!==saveBaseline){protectSave("changed");return;}
    const settle=world.horde && s.result!=="playing" && !receipt;
    if(settle)prepareExpeditionReceipt(localStorage,s);
    const encoded=encodeWorld(s);
    if(encoded!==saveBaseline){localStorage.setItem(id,encoded);saveBaseline=encoded;}
    if(settle)receipt=settleExpedition(localStorage,s);
    storageFailed=false;
    if(report)note(settle && !receipt && expeditionCredits(s)>0 ? "Versement en attente. Réessayez de sauvegarder." : "Expédition sauvegardée.");
  }catch{
    if(report||!storageFailed)note("Sauvegarde indisponible dans ce navigateur.");
    storageFailed=true;
  }
}
function load(worldNext,reset=false,reload=false){
  pacing.reset();
  if(campaignMode&&worldNext!==hadley)return false;
  if(apresMode&&!worldNext.apres)return false;
  if(apresMode&&reset)worldNext=APRES_WORLDS[0];
  profile=accessProfile();
  const saved=savedWorld(worldNext),gate=worldGate(worldNext,reset?null:saved.run);
  if(!gate.allowed){
    if(!s)load(hadley);
    accessNotice=gate.reason;$("world-select").value=world.id;paused=true;clearInputs();acc=0;openPause();refreshWorldChoices();hud();return false;
  }
  if(s&&!reset&&!reload)persist();
  world=worldNext;const restored=reset?null:saved.run;activeAccess=gate;accessNotice="";
  baseUI.panel.close();
  careerUI.panel.close();
  squadPanel.close();
  pauseMenu.close();
  $("pause-feedback").textContent="";
  $("toast").textContent="";toastUntil=0;
  saveProblem="";saveBaseline=null;
  saveBaseline=saved.raw;
  const apresSetup=apresMode?apresLaunch(query):null;
  const previousView=s?.viewProjection;
  s=restored||(campaignMode?startCareer(world):apresMode?beginApres(apresSetup):beginWorld(world));
  if(!restored&&previousView)s.viewProjection=previousView;
  initialiseMissionView(s,{query,storage:missionViewStorage(),resumed:!!restored});refreshMissionView();
  choice="next";custom=null;paused=false;pointer=null;acc=0;
  awaitingLaunch=campaignMode&&(saved.raw===null||awaitingSettings(restored))||
    apresMode&&!restored&&!apresSetup.direct&&(saved.raw===null||reset);
  apresShown=false;apresUI.panel.close();
  $("career-review").hidden=!campaignMode&&!apresMode;
  if(apresMode)$("restart").textContent="Nouvelle campagne";
  $("base-open").hidden=$("base-review").hidden=!s.base;
  $("world-select").hidden=document.querySelector('label[for="world-select"]').hidden=campaignMode||apresMode;
  if(campaignMode){
    $("restart").textContent="Nouvelle campagne";
    $("restart-heading").textContent="Effacer cette campagne ?";
    $("confirm").querySelector("p").textContent="La nouvelle campagne remplacera la base, toutes les sorties, les liens, l’expérience, les spécialisations et les pertes de cette équipe. L’exploration libre restera intacte.";
    $("reset").textContent="Effacer et recommencer";
  }
  receipt=null;wasHolding=false;shownRecipes="";shownChests=s.horde?.rewards.chests.map(c=>c.id).join()??"";
  $("horde-legend").hidden=!s.horde;
  $("squad").hidden=$("squad-legend").hidden=!s.squad;
  $("radio-option").hidden=!s.pack;
  $("cargo-legend").hidden=$("loader-controls").hidden=!s.freight;
  $("civilian-legend").hidden=$("civilian-controls").hidden=!s.civilians;
  $("career-open").hidden=!s.career;
  $("pilot-controls").textContent=pilotInstructions(s.vehicles);
  document.querySelector('[data-hold="fire"]').hidden=!!world.unarmed||!!world.horde;
  document.querySelector('[data-hold="fire"]').textContent=world.survey?"Sonde PUP":"Tirer";
  $("quiet").hidden=world.id!=="renaissance";
  if(world.id==="renaissance" && !$("andy-portrait").getAttribute("src"))
    $("andy-portrait").src=new URL("../assets/characters/andy_renaissance/portrait.webp",import.meta.url);
  $("quiet").setAttribute("aria-pressed","false");
  $("field-commands").textContent=world.horde?"Flèches, ZQSD ou WASD pour avancer. Maj pour courir. Tir automatique à pied. E franchit un accès, ouvre un coffre ou appelle le dropship sur la plateforme. Choisissez avec 1–3, les flèches et Entrée ou un clic. Échap referme le coffre sans le perdre ou met en pause. V pour monter et descendre, F pour décoller et atterrir, T pour le détecteur, M pour le plan.":world.id==="renaissance"?"Flèches, ZQSD ou WASD pour avancer, Maj pour courir. E actionne les commandes et franchit les sas. Après le réglage thermique, maintenez C ou activez Pas feutrés pour avancer en silence. Évitez de toucher les facehuggers.":world.unarmed?"Déplacez-vous avec ZQSD, WASD ou les flèches. Maj accélère la nage. E active les commandes et franchit les passages. Dans les cuisines, rejoignez les puits d’air avant de manquer de souffle. Quand le xénomorphe replie sa queue, nagez de côté ou passez derrière un îlot. M ouvre le plan.":world.survey
    ?"Déplacez-vous avec les flèches, ZQSD ou WASD. Maj pour courir. Clic ou Espace pour sonder. E pour enregistrer un relevé ou franchir un sas. M ouvre la carte, Échap met en pause."
    :standardCommands;
  $("field-pad-commands").textContent=world.horde?"Manette · Stick gauche pour avancer, RB / R1 pour courir. A / Croix pour interagir et valider, croix directionnelle pour choisir. B / Rond referme le coffre ou pilote le décollage. X / Carré pour embarquer, Y / Triangle pour le détecteur, Affichage / Create pour le plan et Menu / Options pour la pause.":standardPadCommands;
  if(s.squad){
    $("field-commands").textContent+=" R ouvre les ordres et les repères. Sélectionnez une recrue pour lui donner une consigne. À pied, E recrute ou porte secours, H entretient le véhicule proche. Maintenez Maj au volant pour freiner."+
      (s.freight?" Avec le Power Loader, E charge une caisse ou la dépose. Le quai fournit des soins à pied.":"");
    $("field-pad-commands").textContent+=" LB / L1 ouvre l’escouade. A / Croix recrute ou porte secours. LT / L2 entretient le véhicule à pied. Maintenez RB / R1 pour freiner.";
    if(s.defense){
      $("field-commands").textContent+=" G ouvre les fortifications. Dans Escouade, appelez les renforts à pied au départ ou à la plateforme.";
      $("field-pad-commands").textContent+=" R3 ouvre les fortifications.";
    }
    if(s.recovery){
      $("field-commands").textContent+=" L ouvre les secours, le brancard, la conduite, les postes à bord et le treuil. R permet aussi de choisir la posture du groupe.";
      $("field-pad-commands").textContent+=" L3 ouvre les secours et le treuil. Utilisez gauche et droite pour choisir un équipier puis A / Croix pour valider.";
    }
  }
  if(s.campaign)$("field-commands").textContent+=CAMPAIGN_COMMANDS;
  shownOffers="";
  clearInputs();$("run").setAttribute("aria-pressed","false");$("world-select").value=world.id;$("world-name").textContent=world.name;$("description").textContent=world.description;
  if(s.career)$("description").textContent=(freeplayCard(s)??MISSIONS[s.career.stage]).brief;
  const url=new URL(location.href);url.searchParams.set("monde",world.id);
  if(!campaignMode&&!apresMode)url.searchParams.delete("campagne");
  try{history.replaceState(null,"",url);}catch{}
  $("zone-select").replaceChildren();for(const z of world.zones)option($("zone-select"),z.id,z.name);
  destinations();refreshWorldChoices();
  if(restored){
    const route=resumeFieldRoute(s);
    const index=route?points.findIndex(p=>p.route===route):-1;
    if(index>=0)$("waypoint").value=choice=String(index);
  }
  if(!reset && saveBaseline!==null && !restored)protectSave("invalid");
  else if(reset || (world.horde && s.result!=="playing"))persist();
  else if(restored)note(saved.migrated?APRES_MIGRATION_NOTE:restored.result==="playing"?"Expédition reprise.":"Bilan de l’expédition.");
  if(awaitingLaunch&&apresMode)apresUI.launch(apresCard(s),apresSetup);
  else if(awaitingLaunch)openCareer();
  hud();
  return true;
}
function chestPoints(){
  return s.horde?.rewards.chests.map(c=>({...c,label:"Coffre d’élite "+c.id}))??[];
}
function destinations(){
  const previousRoute=points[Number(choice)]?.route;
  points=[];
  for(const [i,v] of s.vehicles.entries())points.push({zone:v.zone,x:v.x,y:v.y,label:VEHICLE_TYPES[v.kind].label,vehicle:i,route:v.kind});
  points.push(...logisticsPoints(world,s),...civilianPoints(world,s),...defensePoints(s),...recoveryPoints(world,s),...convoyPoints(s));
  points.push(...interventionPoints(s),...fieldPoints(s));
  const incident=incidentGoal(s);
  if(incident)points.push(incident);
  for(let i=0;!world.horde && i<world.objectives.length;i++){
    if(s.career&&(s.career.stage!==2||i>0))break;
    if(!s.checked.includes(i)){const o=objectivePoint(world,s,i);points.push(s.apres?{...o,label:worded(o.label)}:o);}
  }
  for(const zone of world.zones)for(const lm of zone.landmarks||[])points.push({...lm,label:placeLabel(lm.label,!!s.career),zone:zone.id});
  points.push(world.extraction,...chestPoints());
  const select=$("waypoint"),previous=select.selectedOptions[0]?.textContent;
  select.replaceChildren();option(select,"next",world.horde?"Repli vers la plateforme":"Suivre les objectifs");
  if(civilianTarget(world,s))option(select,"rescue","Guider les secours civils");
  else if(choice==="rescue")choice="next";
  points.forEach((p,i)=>option(select,String(i),p.label+" · "+getZone(world,p.zone).name));
  if(custom)option(select,"custom","Repère personnel");
  if(previousRoute){
    const index=points.findIndex(p=>p.route===previousRoute);
    choice=index<0?"next":String(index);
  }else if(choice!=="next" && choice!=="custom" && choice!=="rescue"){
    const idx=[...select.options].find(o=>o.textContent===previous);choice=idx?.value||"next";
  }
  select.value=choice;
}
function target(){
  if(choice==="custom"&&custom)return custom;
  if(choice==="rescue")return civilianTarget(world,s)??nextGoal(world,s);
  const route=choice==="next"?"next":points[Number(choice)]?.route;
  const task=fieldGoal(world,s,route)??interventionGoal(world,s,route);
  if(task)return task;
  if(choice==="next"){
    if(s.career)return nextGoal(world,s);
    if(s.recovery?.patient==="carried")return recoveryGoal(world,s)??nextGoal(world,s);
    const cargo=loaderTarget(world,s,activeVehicle(s));
    if(cargo)return cargo;
  }
  const p=choice==="next"?nextGoal(world,s):points[Number(choice)];
  if(!p)return world.extraction;
  if(p.route==="incident")return incidentGoal(s)??nextGoal(world,s);
  if(p.route==="rescue-liv"||p.route==="rescue-dock")return recoveryGoal(world,s)??nextGoal(world,s);
  if(p.route==="relief-load"||p.route==="relief-drop"){
    const active=convoyPoints(s)[0];
    if(!active||active.route===p.route||p.route==="relief-load")return nextGoal(world,s);
  }
  if(p.installation!==undefined&&!s.defense?.items.some(i=>i.id===p.installation))return nextGoal(world,s);
  if(p.member!==undefined){
    const member=s.squad.members.find(m=>m.id===p.member);
    return member&&!memberLost(s,member)?{...p,...member}:nextGoal(world,s);
  }
  if(p.route?.startsWith("civilian-")){
    return civilianPoints(world,s).find(c=>c.route===p.route)??civilianTarget(world,s)??nextGoal(world,s);
  }
  return p.vehicle===undefined?p:{...p,...s.vehicles[p.vehicle]};
}
function direction(goal=target()){
  return goal.zone===s.zone?sectorPassage(s,goal):routePortal(world,s.zone,goal.zone);
}
const meters=n=>n>=1000?(n/1000).toLocaleString("fr-FR",{maximumFractionDigits:2})+" km":Math.round(n)+" m";
const textAt=(id,value)=>{const node=$(id);if(node.textContent!==value)node.textContent=value;};
function routeTo(route){
  const index=points.findIndex(p=>p.route===route);
  choice=route==="rescue"?"rescue":index<0?"next":String(index);
  $("waypoint").value=choice;
  closeSquad();hud();
}
function squadHud(){
  $("expedition-logistics").hidden=!s.squad;
  if(!s.squad)return;
  const summary=squadSummary(s,world),total=roster(s).length;
  const {down,aboard,recruited}=summary;
  const state=!total?"Aucun renfort":down?down+" à secourir":aboard?aboard+" à bord":recruited+"/"+total+" · "+(recruited?orderName[s.squad.order]:"Recruter");
  textAt("squad-count",state);
  $("squad").classList.toggle("distress",down>0);
  $("squad").querySelector("kbd").textContent=padInUse?"LB":"R";
  const crew=squadReadout(summary,total,s.result!=="playing");
  const cargo=s.freight?freightReadout(s.freight,freightCount(s)):"";
  const passage=s.freight?passageReadout(s):"";
  const civilians=s.civilians?civilianReadout(civilianSummary(s)):"";
  textAt("expedition-logistics",[crew,civilians&&"Civils · "+civilians,cargo,passage,campaignReadout(s)].filter(Boolean).join("\n"));
  textAt("squad-summary",crew);
  $("cargo-summary").hidden=$("passage-summary").hidden=!s.freight;
  textAt("cargo-summary",cargo);
  textAt("passage-summary",passage);
  $("civilian-panel").hidden=!s.civilians;
  textAt("civilian-summary",civilians);
}
let selectedMember=null;
function servicePanel(message=""){
  const service=maintenanceAction(world,s),v=service?.v??activeVehicle(s);
  $("maintenance-panel").hidden=!v;
  if(!v)return;
  const status=maintenanceStatus(v);
  textAt("maintenance-heading","Entretien · "+VEHICLE_TYPES[v.kind].label);
  textAt("maintenance-status",[status.summary.replaceAll(" %","\u00a0%"),message||(!service?"Descendez pour intervenir.":"")].filter(Boolean).join("\n"));
  for(const button of squadPanel.querySelectorAll("[data-service]")){
    button.disabled=!service?.[button.dataset.service];
    if(button.dataset.service==="refuel")button.textContent=v.kind==="loader"?"Recharger":"Ravitailler";
  }
}
function serviceFromPanel(mode){
  if(!squadPanel.open||paused||!checkWorldAccess())return;
  const message=serviceVehicle(world,s,mode);
  persist();hud();servicePanel(message);
  if(!squadPanel.contains(document.activeElement))squadPanel.querySelector("[data-service]:enabled")?.focus();
}
function squadControls(message){
  const squad=s.squad,near=nearbySquad(world,s),members=roster(s),none=!members.some(m=>m.recruited);
  squadTools(world,s,members,selectedMember,padInUse);
  const recruits=$("squad-near");
  recruits.hidden=!near;
  recruits.textContent=near?.label||"";
  const reminder=!members.length?"Aucun équipier disponible.":none?"Recrutez les équipiers à pied près du départ.":
    members.some(m=>m.task)?"Rassembler annule les ordres individuels.":"";
  textAt("squad-feedback",message||emergencyReadout(s)||reminder);
  $("member-tip").hidden=none;
  $("group-panel").hidden=!!selectedMember;
  $("member-panel").hidden=!selectedMember;
  if(selectedMember){
    textAt("member-heading",selectedMember.name+" · Ordre individuel");
    for(const b of squadPanel.querySelectorAll("[data-member-order]")){
      b.setAttribute("aria-pressed",String((selectedMember.task?.order??"group")===b.dataset.memberOrder));
    }
  }
  for(const b of squadPanel.querySelectorAll("[data-order],[data-formation]")){
    b.disabled=none;
    if(b.dataset.order==="rally")continue;
    b.setAttribute("aria-pressed",String(b.dataset.order===squad.order||b.dataset.formation===squad.formation));
  }
  $("squad-members").replaceChildren(...members.map(m=>{
    const b=document.createElement("button"),title=document.createElement("strong"),status=document.createElement("small");
    const pos=actor(s),distance=m.zone===s.zone?meters(Math.hypot(m.x-pos.x,m.y-pos.y)):getZone(world,m.zone).name;
    const state=!m.recruited?"Disponible":!m.hp?"À secourir":m.aboard?"À bord":m.hp+"/"+m.maxHp+" PV";
    b.dataset.member=m.id;b.dataset.role=m.role;b.disabled=m.aboard;b.classList.toggle("distress",!m.hp);
    title.textContent=m.name+" · "+roleName[m.role];
    const available=m.recruited&&m.hp>0&&!m.aboard;
    const strained=available&&moraleState(s,m)==="strained";
    status.textContent=state+(m.aboard?"":" · "+distance)+(available&&m.task?" · "+orderName[m.task.order]:"")+(strained?" · Sous pression":"");
    b.classList.toggle("strained",strained);
    if(available)b.setAttribute("aria-pressed",String(selectedMember===m));
    b.append(title,status);b.onclick=()=>available?selectMember(m):routeTo("ally-"+m.id);
    return b;
  }));
}
function selectMember(member){
  selectedMember=member;
  squadControls();
  const first=member?"[data-member-order]":"[data-order]";
  squadPanel.querySelector(first).focus();
}
function sendMemberOrder(order,point){
  if(!selectedMember||!squadPanel.open||paused||!checkWorldAccess())return;
  if(!point&&(order==="move"||order==="guard")){openAssignment(order);return;}
  const old=selectedMember.task;
  const message=orderMember(world,s,selectedMember.id,order,point);
  if(point&&old===selectedMember.task){textAt("chart-label",message);return;}
  if(point)closeMap();
  persist();hud();
  if(squadPanel.open)squadControls(message);
}
function squadRoutes(){
  $("incident-controls").hidden=!incidentGoal(s);
  interventionMenu(world,s);
  const rescue=civilianTarget(world,s);
  $("civilian-guide").hidden=!rescue;
  if(rescue)$("civilian-guide").textContent="Guider · "+rescue.label;
  $("squad-routes").replaceChildren(...[...points.filter(p=>p.route&&p.member===undefined&&p.installation===undefined),{label:"Objectif de mission",route:"next"}].map(p=>{
    const b=document.createElement("button");
    b.dataset.route=p.route;b.textContent=p.label;
    b.disabled=p.vehicle===s.seat;b.onclick=()=>routeTo(p.route);return b;
  }));
}
function openSquad(section="orders"){
  if(!s.squad||paused||s.result!=="playing"||hordeChoosing(s)||document.querySelector("dialog[open]")||!checkWorldAccess())return;
  selectedMember=null;
  showSquadSection();
  clearInputs();acc=0;destinations();squadHud();squadControls();servicePanel();squadRoutes();
  $("pilot-guide").open=false;
  squadPanel.showModal();
  if(section==="defense"&&s.defense){openFortifications();hud();return;}
  if(section==="recovery"&&s.recovery){openRecovery();hud();return;}
  const first=$("squad-near").hidden?squadPanel.querySelector('[data-order][aria-pressed="true"]:enabled'):$("squad-near");
  (first||$("squad-close")).focus({preventScroll:true});$("squad-body").scrollTop=0;
  hud();
}
function closeSquad(){
  if(assignment)closeMap();
  selectedMember=null;
  clearInputs();acc=0;squadPanel.close();
}
function sendOrder(id){
  if(!id||!squadPanel.open||paused||!checkWorldAccess())return;
  const message=commandSquad(world,s,id);
  const moveFocus=document.activeElement===$("squad-near");
  persist();hud();
  if(!squadPanel.open)return;
  squadControls(message);
  if(moveFocus&&$("squad-near").hidden)squadPanel.querySelector("[data-order]:enabled")?.focus({preventScroll:true});
}
function openFortifications(){
  if(!s.defense||paused||!squadPanel.open)return;
  showSquadSection("defense");
  renderFortifications(world,s,"",issueDefense,routeTo);
}
function openRecovery(){
  if(!s.recovery||paused||!squadPanel.open)return;
  showSquadSection("recovery");
  interventionMenu(world,s);
  fieldMenu(world,s);
  renderRecovery(world,s,padInUse,"",issueRecovery,routeTo);
}
function openFieldPanel(group,message="",keep=false){
  if(paused||!squadPanel.open||$(group+"-open").hidden)return;
  showSquadSection(group);
  renderFieldPanel(world,s,group,padInUse,message,sendFieldOrder,routeTo,keep);
}
function sendFieldOrder(group,id,value){
  if(!squadPanel.open||$(group+"-panel").hidden||paused||!checkWorldAccess())return;
  const seat=s.seat;
  const message=fieldAction(world,s,group,id,value);
  if(seat!==s.seat||id==="start"&&s.convoy?.mode==="auto"){
    choice="next";clearInputs();$("run").setAttribute("aria-pressed","false");
  }
  destinations();persist();hud();
  if(!squadPanel.open)return;
  fieldMenu(world,s);
  if($(group+"-open").hidden){openRecovery();textAt("recovery-feedback",message);return;}
  openFieldPanel(group,message,true);
}
function openIntervention(group){
  if(!s.recovery||paused||!squadPanel.open||$(group+"-open").hidden)return;
  showSquadSection(group);
  renderIntervention(world,s,group,padInUse,"",sendIntervention,routeTo);
}
function sendIntervention(group,id,memberId){
  if(!squadPanel.open||$(group+"-panel").hidden||paused||!checkWorldAccess())return;
  const before=s.seat;
  const message=issueIntervention(world,s,group,id,memberId);
  if(stretcherActive(s)||s.driver?.mode==="auto"||s.seat!==before||(id==="escort"&&s.driver?.phase==="convoy"))choice="next";
  if(s.seat!==before||stretcherActive(s)){
    $("run").setAttribute("aria-pressed","false");
    clearInputs();
  }
  destinations();persist();hud();
  if(!squadPanel.open)return;
  interventionMenu(world,s);
  if($(group+"-open").hidden){
    openRecovery();
    textAt("recovery-feedback",message);
    return;
  }
  renderIntervention(world,s,group,padInUse,message,sendIntervention,routeTo);
}
function issueRecovery(id,memberId){
  if(!squadPanel.open||$("recovery-panel").hidden||paused||!checkWorldAccess())return;
  const message=recoveryAction(world,s,id,memberId);
  destinations();persist();hud();
  if(squadPanel.open)renderRecovery(world,s,padInUse,message,issueRecovery,routeTo);
}
function returnToOrders(){
  const opener=$("recovery-panel").hidden?"defense-open":"recovery-open";
  showSquadSection();
  squadControls();squadRoutes();servicePanel();
  $(opener).focus({preventScroll:true});
}
function issueDefense(id){
  if(!squadPanel.open||$("defense-panel").hidden||paused||!checkWorldAccess())return;
  const message=defenseAction(world,s,id);
  destinations();persist();hud();
  if(squadPanel.open)renderFortifications(world,s,message,issueDefense,routeTo);
}
$("defense-open").onclick=openFortifications;
$("defense-back").onclick=returnToOrders;
$("recovery-open").onclick=openRecovery;
$("recovery-back").onclick=returnToOrders;
for(const name of ["colony","works"])$(name+"-guide").onclick=()=>routeTo(name);
for(const name of ["convoy","medevac"]){
  $(name+"-open").onclick=()=>openFieldPanel(name);
  $(name+"-back").onclick=()=>{openRecovery();$(name+"-open").focus();};
}
for(const group of ["stretcher","driver"]){
  $(group+"-open").onclick=()=>openIntervention(group);
  $(group+"-back").onclick=()=>{openRecovery();$(group+"-open").focus();};
}
for(const b of squadPanel.querySelectorAll("[data-stance]"))b.onclick=()=>{
  if(!squadPanel.open||paused||!checkWorldAccess())return;
  const message=setStance(s,b.dataset.stance);
  persist();hud();
  if(squadPanel.open)squadControls(message);
};
$("mobilize").onclick=()=>{
  if(!squadPanel.open||paused||!checkWorldAccess())return;
  const message=mobilize(world,s);
  destinations();persist();hud();
  if(!squadPanel.open)return;
  squadControls(message);
  const first=$("squad-members").querySelector('[data-role="engineer"]:enabled');
  (first??$("defense-open")).focus();
};
$("squad").onclick=()=>openSquad();
$("squad-close").onclick=closeSquad;
$("squad-near").onclick=()=>sendOrder(nearbySquad(world,s)?.type);
$("civilian-guide").onclick=()=>routeTo("rescue");
$("member-guide").onclick=()=>routeTo("ally-"+selectedMember.id);
$("collective-orders").onclick=()=>selectMember(null);
for(const b of squadPanel.querySelectorAll("[data-member-order]"))b.onclick=()=>sendMemberOrder(b.dataset.memberOrder);
for(const b of squadPanel.querySelectorAll("[data-service]"))b.onclick=()=>serviceFromPanel(b.dataset.service);
for(const b of squadPanel.querySelectorAll("[data-order],[data-formation]"))b.onclick=()=>sendOrder(b.dataset.order||b.dataset.formation);
squadPanel.addEventListener("cancel",e=>{e.preventDefault();closeSquad();});
// A chest reserves its own offers. The pause menu can cover either kind of
// choice without settling it, losing the focus target or advancing the clock.
const offerPanel=$("horde-offers");
let shownOffers="";
function closeOffers(){
  if(offerPanel.open)offerPanel.close();
  offerPanel.hidden=true;
}
function resolveOffer(index){
  if(!offerPanel.open || paused || s.result!=="playing" || !checkWorldAccess())return;
  const chest=s.horde.rewards.pending;
  const card=chest && rewardCards(s)[index];
  const changed=chest ? (index===null?cancelChest(s):chooseChest(s,index)) : chooseHorde(s,index);
  if(!changed)return;
  clearInputs();acc=0;
  if(chest)note(card?"Équipement · "+card.label:"Coffre refermé. Vous pouvez revenir.");
  persist();hud();
  if(!hordeChoosing(s) && !pauseMenu.open)screen.focus({preventScroll:true});
}
function showOffers(){
  if(!hordeChoosing(s) || s.result!=="playing" || paused || squadPanel.open || $("atlas").open || $("confirm").open){
    closeOffers();return;
  }
  const h=s.horde,chest=h.rewards.pending;
  const stamp=chest?"chest-"+chest.id:"level-"+h.level;
  if(shownOffers===stamp && offerPanel.open)return;
  shownOffers=stamp;
  const cards=chest?rewardCards(s):h.offers.map(id=>{
    const u=HORDE_UPGRADES[id];
    return {id,label:u.label,effect:u.effect+(id==="heal"?"":" · Rang "+(h.ranks[id]+1)+"/"+u.max)};
  });
  const evolution=chest && Object.hasOwn(HORDE_PROTOCOLS,cards[0].id);
  $("horde-choice-source").textContent=chest?"Coffre d’élite":"Niveau "+h.level+" atteint";
  $("horde-choice-title").textContent=evolution?"Activer une évolution":"Choisir une amélioration";
  $("horde-cancel").hidden=!chest;
  $("horde-cards").replaceChildren(...cards.map((card,i)=>{
    const b=document.createElement("button"),title=document.createElement("strong"),small=document.createElement("small");
    b.type="button";b.dataset.choice=i;
    title.textContent=(i+1)+" · "+card.label;small.textContent=card.effect;b.append(title,small);
    if(evolution){
      const recipe=document.createElement("span");recipe.textContent=HORDE_PROTOCOLS[card.id].recipe;b.append(recipe);
    }
    b.onclick=()=>resolveOffer(i);
    return b;
  }));
  clearInputs();acc=0;offerPanel.hidden=false;
  if(!offerPanel.open)offerPanel.showModal();
  $("horde-cards").firstElementChild.focus({preventScroll:true});
}
$("horde-cancel").onclick=()=>resolveOffer(null);
$("horde-pause").onclick=togglePause;
offerPanel.addEventListener("cancel",e=>{
  e.preventDefault();
  if(s.horde.rewards.pending)resolveOffer(null);
  else togglePause();
});
function renderRecipes(h){
  const stamp=h.rewards.evolutions.join()+"|"+Object.values(h.ranks).join();
  if(stamp===shownRecipes)return;
  shownRecipes=stamp;
  $("horde-recipes").replaceChildren(...Object.entries(HORDE_PROTOCOLS).map(([id,u])=>{
    const p=document.createElement("p"),title=document.createElement("strong"),cost=document.createElement("small");
    const needs=Object.entries(u.requires),active=h.rewards.evolutions.includes(id);
    const ready=needs.every(([key,min])=>h.ranks[key]>=min);
    title.textContent=u.label+(active?" · Activée":ready?" · Disponible en coffre":"");
    cost.textContent=needs.map(([key,min])=>HORDE_UPGRADES[key].label+" "+Math.min(min,h.ranks[key])+"/"+min).join(" + ");
    p.append(title,u.effect,cost);return p;
  }));
}
function hordeHud(orders){
  const h=s.horde;
  $("horde-status").hidden=!h || s.result!=="playing";
  $("horde-protocols").hidden=!h;
  $("horde-orders").hidden=!h || s.result!=="playing";
  // BL-LORE-01/03 : cadre de la mission, affiché en tête du bandeau de terrain.
  $("expedition-kind").textContent=frameBanner(missionFrame({world:world.id,campaign:!!s.career}))+" · "+(s.career?"Campagne · "+(freeplayCard(s)?.title??(s.career.stage+1)+"/"+missionCount(s)+" · "+MISSIONS[s.career.stage].title):
    s.apres?"Campagne · "+apresCard(s).title+" · "+apresReglages(s):h?"Tir automatique à pied · Coffres d’élite sur le plan":"Exploration libre · mode bonus · ni XP ni crédits");
  showOffers();
  if(!h)return;
  const chestKey=h.rewards.chests.map(c=>c.id).join();
  if(chestKey!==shownChests){
    if(h.rewards.chests.length && !paused && !hordeChoosing(s) &&
      !shownChests.split(",").includes(String(h.rewards.chests.at(-1).id)))note("Coffre d’élite repéré sur le plan.");
    shownChests=chestKey;destinations();
  }
  renderRecipes(h);
  if(s.result!=="playing")return;
  orders??=CAMPAIGN_ORDERS;
  const phase=hordePhase(h);
  if(wasHolding && !orders.holding)note("Appel interrompu. Revenez dans le cercle à pied pour relancer l’extraction.");
  wasHolding=orders.holding;
  $("horde-orders").textContent=orders.instruction;
  $("horde-status").dataset.phase=phase.id;
  $("horde-phase").textContent=phase.label+" · "+hordeClock(orders.holding?orders.holdRemaining:phase.remaining);
  const contacts=h.enemies.filter(e=>e.zone===s.zone).length+s.enemies.filter(e=>e.zone===s.zone && e.hp>0).length;
  $("horde-count").textContent=contacts+(contacts>1?" contacts":" contact");
  $("horde-level").textContent="Niv. "+h.level+" · "+h.kills+" élim.";
  $("horde-xp-label").textContent="XP "+h.xp+"/"+hordeNeed(s);
  $("horde-xp").max=hordeNeed(s);$("horde-xp").value=h.xp;
  $("horde-hold").hidden=!orders.holding;
  $("horde-hold").max=HORDE.holdDuration;$("horde-hold").value=h.hold;
  if($("horde-warning").textContent!==phase.warning)$("horde-warning").textContent=phase.warning;
}
function hordeOutcome(){
  const protocols=s.horde.rewards.evolutions.map(id=>HORDE_PROTOCOLS[id].label);
  const credits=expeditionCredits(s);
  const paid=!credits ? "Aucun crédit." : receipt ? credits+" crédit"+(credits>1?"s":"")+" de réquisition." :
    "Versement en attente. Sauvegardez pour réessayer.";
  return (s.result==="complete"?"Équipe évacuée. ":"Équipe hors de combat. ")+paid+
    (protocols.length?" Évolutions · "+protocols.join(", "):"");
}
function hud(){
  const orders=hordeOrders(world,s);
  hordeHud(orders);
  squadHud();
  const z=getZone(world,s.zone),v=activeVehicle(s),pos=actor(s),goal=target(),via=direction(goal);
  const activeTask=fieldHud(world,s,pos,goal);
  fieldAlerts(s,pos,orders?.holding?null:goal,activeTask);
  interventionHud(world,s,goal,activeTask);
  $("sector").textContent=z.name;$("mode").textContent=v?VEHICLE_TYPES[v.kind].label+(v.kind==="dropship"?(v.airborne?" · En vol":" · Au sol"):""):world.id==="renaissance"?"Rain · Récupération":world.survey?"Équipe scientifique · 2093":world.unarmed?(z.airWells?"Technicien · Nage":"Technicien · À pied"):"Marine · À pied";
  $("tracker").hidden=!!world.survey || !!world.unarmed || !!v;
  $("tracker").disabled=!!world.survey||!!v||s.result!=="playing"||paused;
  $("tracker").setAttribute("aria-pressed",String(s.trackerOn));
  $("radar").classList.toggle("tracking",s.trackerOn);
  $("radar").parentElement.classList.toggle("active",s.trackerOn);
  $("radar").setAttribute("aria-label",s.trackerOn?"Écran du détecteur de mouvements M314":"Plan miniature du secteur");
  $("tracker-readout").hidden=!s.trackerOn;
  if(s.trackerOn)$("tracker-readout").textContent=trackerReadout(trackerScan(s));
  const oldBoarding=world.id==="auriga" && s.result==="complete" && s.zone==="auriga-dock" && s.checked.length===4;
  $("health").textContent=Math.ceil(s.hp)+" %";
  $("health-gauge").value=s.hp;
  $("health").closest(".vitals").classList.toggle("critical",s.hp<=30);

  $("objective").textContent=s.result==="complete" ? "Extraction réussie" : orders && (orders.holding || (choice==="next"&&!goal.route)) ? orders.objective : worded(goal.label);
  const metres=via?Math.hypot(via.x-pos.x,via.y-pos.y):null;
  $("bearing").dataset.metres=via?metres.toFixed(1):"";
  const leg=via?.detour?"Détour":goal.zone===s.zone?"Destination":via?"Passage vers "+getZone(world,via.to).name:"";
  const compass=via&&goal.route==="grid"&&metres>.5?" · "+bearingName(Math.atan2(via.y-pos.y,via.x-pos.x)):"";
  $("bearing").textContent=via?leg+compass+" · "+meters(metres):"";
  if(orders?.holding)$("bearing").textContent="Restez dans le cercle à pied";
  if(s.result==="complete") $("bearing").textContent="";
  $("progress").textContent=orders?orders.progress:s.checked.length+" / "+(oldBoarding?4:world.objectives.length)+" objectifs · "+s.visited.length+" / "+(oldBoarding?4:world.zones.length)+" secteurs visités";
  $("breath").hidden=!z.airWells;
  if(z.airWells) {
    const left=Math.ceil(s.breath);
    $("breath").classList.toggle("low",left<=4);
    $("breath-value").value=s.breath;
    $("breath-value").max=BREATH_SECONDS;
    $("breath-label").textContent=(hasAir(z,s.player)?"Poche d’air · ":"Apnée · ")+left+" s";
  }
  const warning=$("swimmer-warning");
  let danger="";
  if(s.result==="playing" && z.airWells && s.enemies.some(e=>e.zone===z.id && e.hp>0 && e.swim?.phase==="coil"))
    danger="Remous devant la gueule. Nagez de côté !";
  if(s.result==="playing" && world.id==="renaissance" && s.enemies.some(e=>e.zone===z.id && e.hunt?.phase==="brace"))
    danger="Un facehugger se ramasse. Décalez-vous !";
  if(warning.textContent!==danger)warning.textContent=danger;
  warning.hidden=!danger;
  const crossing=z.id==="renaissance-passage" && s.result==="playing";
  const liftStatus=z.id==="renaissance-lift" && s.checked.includes(2) && s.result==="playing";
  const nextToAndy=crossing && Math.hypot(pos.x-andyStation.x,pos.y-andyStation.y)<4.4;
  $("andy-radio").hidden=!nextToAndy;
  if(nextToAndy) $("andy-line").textContent=s.checked.includes(1)?"Température alignée. Avance à pas feutrés, sans les toucher.":"Avec le régulateur, je peux masquer ta chaleur. Approche.";
  $("thermal").hidden=nextToAndy || (!crossing && !liftStatus);
  if(crossing) {
    const hot=!s.checked.includes(1), quiet=keys.has("quiet") || $("quiet").getAttribute("aria-pressed")==="true";
    $("thermal").textContent=hot?"Écart thermique · Rejoignez Andy au régulateur.":quiet?"Température alignée · Pas feutrés. Gardez vos distances.":"Température alignée · Maintenez C pour marcher en silence.";
  }
  if(liftStatus) {
    const wait=liftWait(s);
    $("thermal").textContent=wait?"Monte-charge en approche · "+Math.ceil(wait)+" s":"Voyant vert · La cabine est au palier.";
  }
  $("survey-weather").hidden=!world.survey;
  if(world.survey){
    const states={calm:s.survey.stormAt===null?"Sonde PUP disponible · Espace":"Repli en cours · Sas du Prometheus",
      warning:"Front de silice en approche · Cherchez un abri.",lull:"Accalmie · Rejoignez le prochain abri.",
      sheltered:"Abrité du vent · Attendez l’accalmie.",exposed:"Exposition à la silice · Sondez pour repérer un abri."};
    $("survey-weather").textContent=states[stormConditions(world,s)];
  }
  convoyHud(s);
  frontierHud(s);
  const transfer=s.operations?.phase==="transferring";
  $("uplink").hidden=!transfer;
  if(transfer){
    const percent=Math.floor(100*s.operations.elapsed/world.operations.duration);
    $("uplink-value").value=percent;
    $("uplink-count").textContent=percent+" %";
    const warning=world.operations.vents.find(vent=>vent.at>s.operations.elapsed && vent.at-s.operations.elapsed<=2);
    const status=!operationsLinked(world,s)?"Signal interrompu. Revenez dans le périmètre de la console.":
      warning?"Bruit dans le conduit. Surveillez la grille ambre.":"Liaison établie. Couvrez les conduits.";
    if($("uplink-hint").textContent!==worded(status))$("uplink-hint").textContent=worded(status);
  }
  const carrying=stretcherActive(s),atDock=atDriverDock(s);
  const action=!v||v.kind==="loader"||s.medevac?.carrier?nearbyAction(world,s):null,near=v||carrying?null:vehicleNear(s);
  const pilotable=!world.unarmed&&!world.survey;
  const board=document.querySelector('[data-act="board"]'), fly=document.querySelector('[data-act="fly"]');
  board.hidden=!!s.medevac?.carrier||action?.type==="medevac"||!pilotable||(!v&&!near)||atDock&&s.driver.phase==="convoy";
  board.textContent=atDock?"Débarquer":v?"Descendre":"Monter";
  fly.hidden=v?.kind!=="dropship"||!!s.recovery?.tow;fly.textContent=v?.airborne?"Atterrir":"Décoller";
  const interactButton=document.querySelector('[data-act="interact"]');
  const blockedByAid=carrying&&["portal","extract","hordeExtract"].includes(action?.type);
  interactButton.hidden=blockedByAid||!action||action.type==="recovery"&&!["rescue","admit"].includes(action.id);
  interactButton.textContent=action?.type==="medevac"&&action.id==="unload"?"Déposer":
    ["freight","civilian","incident","recovery","stretcher","grid","frontier","works","colony","medevac"].includes(action?.type)?action.label.split(" ")[0]:
    ({recruit:"Recruter",rescue:"Secourir",supply:"Soin",unseal:"Déverrouiller"})[action?.type]||"Interagir";
  $("run").hidden=!!v||carrying;
  const brake=document.querySelector('[data-hold="brake"]'),vehicleStatus=$("vehicle-status");
  brake.hidden=vehicleStatus.hidden=$("vehicle-energy").hidden=!v;
  $("telemetry").hidden=!!v;
  const service=v?null:near&&maintenanceAction(world,s),mechanics=v&&maintenanceStatus(v);
  document.querySelector('[data-hold="fire"]').hidden=v?v.kind==="loader"||v.kind==="dropship"&&!v.airborne:!!world.unarmed||!!world.horde;
  if(v){
    const braking=keys.has("sprint")||!!fieldPad?.brake||[...touches.values()].includes("brake");
    vehicleStatus.dataset.speed=String(Math.abs(v.speed));
    vehicleStatus.dataset.braking=String(braking);
    brake.classList.toggle("braking",braking);
    textAt("vehicle-status",vehicleReadout(v,braking));
    textAt("vehicle-energy",energyReadout(mechanics));
    $("vehicle-energy").classList.toggle("distress",!!mechanics.warning);
    $("vehicle-energy").title=mechanics.summary;
  }
  const touch=!padInUse && matchMedia("(pointer: coarse)").matches;
  $("tracker").querySelector("kbd").textContent=padInUse?"Y / △":"T";
  $("quiet").querySelector("kbd").textContent=padInUse?"LB / L1":"C";
  const device=padInUse?"pad":touch?"touch":"keyboard";
  const prompt=blockedByAid?"Terminez ou interrompez le portage.":fieldContext(s,device,action,activeTask)||driverPrompt(device,s,atDock)||convoyPrompt(device,s)||fieldPrompt(device,v,action,near&&VEHICLE_TYPES[near.v.kind].label,
    recoveryHint(world,s)||freightHint(world,s,choice!=="next"||!!s.career),service,s.recovery?.tow);
  textAt("prompt",s.result!=="playing"||paused||squadPanel.open||hordeChoosing(s)?"":[mechanics?.warning,emergencyReadout(s),prompt].filter(Boolean).join(" / "));
  const report=!!world.horde && !saveProblem && s.result!=="playing";
  $("horde-report").hidden=!report;
  $("resume").hidden=report;
  $("restart").classList.toggle("primary",report && activeAccess.allowed && !activeAccess.legacyResume);
  if(report){
    $("report-time").textContent=hordeClock(Math.floor(s.horde.elapsed));
    $("report-level").textContent=s.horde.level;
    $("report-kills").textContent=s.horde.kills;
    $("progress").textContent=s.visited.length+" / "+world.zones.length+" secteurs visités";
  }
  pauseMenu.dataset.result=report?s.result:"";
  if(s.career){
    textAt("progress",freeplayCard(s)?[freeplayCard(s).title,freeplayCountdown(s)].filter(Boolean).join(" · "):"Sortie "+(s.career.stage+1)+" / "+missionCount(s)+" · "+MISSIONS[s.career.stage].title);
    textAt("career-review",s.ending?.closed?"Bilan final":s.result==="playing"?"Dossier de campagne":careerFinished(s)?"Bilan de campagne":"Bilan et sortie suivante");
    $("career-review").disabled=!!saveProblem;
    $("base-review").hidden=s.result!=="playing";
    $("base-review").disabled=!!saveProblem;
    $("career-review").classList.toggle("primary",s.result!=="playing");
    $("resume").hidden=s.result!=="playing";
  }
  if(s.apres){
    textAt("progress",apresCard(s).title+" · "+apresSummary(s));
    textAt("career-review",s.result==="playing"?"Campagne « Après »":"Bilan de sortie");
    $("career-review").disabled=!!saveProblem||s.result==="playing";
    $("career-review").classList.toggle("primary",!!apresNextLabel(s));
  }
  const outcome=saveProblem==="changed"?"Un autre onglet a modifié cette expédition. Rechargez la sauvegarde pour continuer.":
    saveProblem==="invalid"?"Impossible de lire cette sauvegarde. Recommencer permet de la remplacer après confirmation.":
    canExtend(s)?"Campagne accomplie. Deux sorties de secours vous attendent dans le bilan.":
    canContinue(s)?"Le poste Est demande du renfort. Ouvrez le bilan pour répondre à Sacha.":
    s.ending?.closed?"Campagne close. La colonie reste silencieuse. Le bilan final reste consultable.":
    careerFinished(s)?freeplayOutcome(s):
    campaignClosed(s)?"Campagne close. Consultez le bilan, puis lancez une nouvelle campagne.":
    s.career&&s.result==="lost"?"Sortie interrompue. Consultez les pertes avant de repartir.":
    s.apres&&s.result!=="playing"?apresOutcome(s):
    world.horde && s.result!=="playing"?hordeOutcome():
    s.result==="complete"&&world.id==="renaissance"?"Portes fermées. Le cryocarburant est à bord de la cabine.":
    s.result==="lost"&&world.id==="renaissance"&&s.enemies.some(e=>e.hunt?.phase==="attached")?"Un facehugger a saisi Rain. Recommencez l’expédition.":
    oldBoarding?"Embarquement réussi sur la Betty.":
    s.result==="complete"&&s.zone==="betty-cockpit"?"Attaches rétractées. La Betty s’est séparée de l’Auriga.":
    s.result==="complete"?"Expédition terminée.":s.result==="lost"?"Équipe hors de combat. Recommencez l’expédition.":"";
  if($("outcome").textContent!==outcome)$("outcome").textContent=outcome;
  $("save").textContent=saveProblem==="changed"?"Recharger la sauvegarde":"Sauvegarder";
  $("save").disabled=saveProblem==="invalid"||!activeAccess.allowed;
  $("resume").disabled=!!saveProblem || s.result!=="playing"||!activeAccess.allowed;
  $("restart").disabled=!worldGate(world).allowed||(campaignMode&&saveProblem==="changed");
  $("restart").title=worldGate(world).reason;
  const title=saveProblem?"Journal verrouillé":s.result==="complete"?"Extraction réussie":s.result==="lost"?"Signal perdu":"En pause";
  if($("pause-title").textContent!==title)$("pause-title").textContent=title;
  if((saveProblem || s.result!=="playing") && !pauseMenu.open && !$("atlas").open && !$("confirm").open)openPause();
  // Campagne « Après » : le bilan par équipier s'ouvre une fois, par-dessus la pause.
  if(s.apres&&s.result!=="playing"&&!saveProblem&&!apresShown&&!$("atlas").open&&!$("confirm").open){apresShown=true;apresReview();}
  $("telemetry").textContent=v?Math.round(Math.abs(v.speed)*3.6)+" km/h":Math.round(pos.x)+" E / "+Math.round(pos.y)+" S";
}
function action(name){
  if($("atlas").open||$("confirm").open||squadPanel.open||paused||hordeChoosing(s)||!checkWorldAccess())return;
  const before=s.zone,count=s.checked.length,phase=s.operations?.phase,seat=s.seat;
  const beacon=s.incident?.phase==="idle"&&!s.career&&choice==="next";
  const network=s.grid?.phase==="idle"&&!s.career&&choice==="next";
  const local=name==="interact"?nearbyAction(world,s)?.type:null;
  const wasCarrying=stretcherActive(s);
  const rescued=s.career&&name==="interact"?civilianSummary(s).evacuated:null;
  const msg=name==="board"&&atDriverDock(s)?issueIntervention(world,s,"driver","unload"):
    name==="board"?boardOrLeave(world,s):name==="fly"?flight(world,s):name==="tracker"?toggleTracker(world,s):name==="service"?serviceVehicle(world,s):interact(world,s);
  if(msg)note(worded(msg));
  if(s.zone!==before){pointer=null;clearInputs();}
  if(!wasCarrying&&stretcherActive(s)){
    choice="next";
    $("run").setAttribute("aria-pressed","false");
  }
  if(seat!==s.seat){
    $("run").setAttribute("aria-pressed","false");
    if(points[Number(choice)]?.vehicle===s.seat)choice="next";
    clearInputs();
  }
  const route=points[Number(choice)]?.route;
  if(name==="interact"&&activeVehicle(s)?.kind==="loader"&&route&&!route.startsWith("rescue-")&&!["incident","works","colony"].includes(route))choice="next";
  if(name==="interact"&&points[Number(choice)]?.route?.startsWith("civilian-")){
    const c=s.civilians.find(c=>"civilian-"+c.id===points[Number(choice)].route);
    if(c?.state==="escorted")choice="rescue";
  }
  if(rescued!==null&&civilianSummary(s).evacuated>rescued&&(choice==="rescue"||points[Number(choice)]?.route==="shelter"))choice="next";
  if(s.checked.length!==count||s.zone!==before||s.operations?.phase!==phase||seat!==s.seat||name==="interact"&&(s.freight||s.civilians))destinations();
  const activated=["works","colony"].includes(local)?local:network&&s.grid.phase==="fault"?"grid":beacon&&s.incident.phase==="crisis"?"incident":"";
  if(activated){
    const index=points.findIndex(p=>p.route===activated);
    if(index>=0)$("waypoint").value=choice=String(index);
  }
  persist();hud();
}
function clearInputs(){keys.clear();touches.clear();fieldPad=null;mouseFire=false;pointer=null;}
function openPause(){
  if(pauseMenu.open)return;
  if(squadPanel.open)closeSquad();
  closeOffers();
  paused=true;clearInputs();acc=0;
  pacing.suspend();showPacing();
  $("pause-feedback").textContent="";
  for(const panel of pauseMenu.querySelectorAll("details"))panel.open=false;
  refreshOptions();
  refreshWorldChoices();
  pauseMenu.showModal();
  if(!$("horde-report").hidden){
    $("pause-title").focus({preventScroll:true});
    pauseMenu.scrollTop=0;
  }else if($("resume").disabled)(campaignMode?$(saveProblem?"save":"career-review"):$("world-select")).focus();
}
function resume(){
  if(saveProblem || s.result!=="playing"||!checkWorldAccess())return;
  paused=false;clearInputs();acc=0;
  pauseMenu.close();hud();if(!offerPanel.open)screen.focus({preventScroll:true});
}
function togglePause(){
  if(pauseMenu.open){resume();return;}
  openPause();persist();hud();
}
function refreshOptions(){
  let level=null;
  try{level=localStorage.getItem("as-volume");}catch{}
  const volume=level===null||level===""||!Number.isFinite(Number(level))?65:Math.round(Number(level)*100);
  $("volume").value=volume;
  $("volume-value").textContent=$("volume").value+" %";
  $("reduced").checked=refreshFieldSettings(true);
  try{$("radio-voice").checked=localStorage.getItem("as-radio-voice")==="1";}catch{$("radio-voice").checked=false;}
  document.body.classList.toggle("reduced", $("reduced").checked);
}
function saveOption(key,value){
  try{localStorage.setItem(key,value);}catch{note("Le navigateur ne peut pas mémoriser ce réglage.");}
  refreshOptions();
}
$("volume").oninput=e=>saveOption("as-volume",String(Number(e.target.value)/100));
$("reduced").onchange=e=>{saveOption("as-reduced-fx",e.target.checked?"1":"0");pacing.reset();showPacing();};
$("radio-voice").onchange=e=>saveOption("as-radio-voice",e.target.checked?"1":"0");
bindFullscreen($("fullscreen"));
let chartView,drag=null,ignoreClick=false,assignment=null;
function closeMap(){
  $("atlas").close();
  drag=null;
  if(!assignment)return;
  const route=assignment.order==="convoy";
  assignment=null;
  $("close-map").hidden=false;
  $("zone-select").disabled=false;
  for(const id of ["chart-convoy-done","chart-convoy-add","chart-convoy-undo"])$(id).hidden=true;
  delete $("atlas").dataset.assignment;
  $("chart-title").textContent="Plan du secteur";
  $("close-map").textContent="Fermer";
  $("order-hint").textContent="";
  $("chart").tabIndex=-1;
  $("chart").setAttribute("aria-label","Plan. Glissez pour déplacer, cliquez pour placer un repère.");
  $("waypoint-label").hidden=$("center-map").hidden=false;
  for(const id of ["order-hint","door-prev","door-next","chart-order-confirm"])$(id).hidden=true;
  for(const opt of $("zone-select").options)opt.disabled=false;
  if(route&&squadPanel.open)openFieldPanel("convoy","",true);
}
function editRoute(id){
  if(assignment?.order!=="convoy"||!squadPanel.open||!checkWorldAccess())return;
  const message=fieldAction(world,s,"convoy",id,assignment.point);
  destinations();persist();hud();
  if(!assignment)return;
  setAssignmentPoint(assignment.point);
  textAt("chart-label",message.replace(/\.$/,"")+" · "+s.convoy.points.length+" / 8");
  $("chart").focus({preventScroll:true});
}
$("chart-convoy-add").onclick=()=>editRoute("add");
$("chart-convoy-undo").onclick=()=>editRoute("undo");
$("chart-convoy-done").onclick=closeMap;
$("convoy-map").onclick=()=>{
  if(!s.convoy||!squadPanel.open||$("atlas").open||$("convoy-panel").hidden)return;
  const apc=s.vehicles.find(v=>v.kind==="apc"),z=getZone(world,"lv426");
  assignment={order:"convoy",point:null};
  $("atlas").dataset.assignment="convoy";
  $("chart-title").textContent="Trajet du convoi";
  $("close-map").hidden=$("waypoint-label").hidden=$("center-map").hidden=$("zone-select").disabled=true;
  $("zone-select").value=z.id;
  for(const id of ["chart-convoy-done","chart-convoy-add","chart-convoy-undo","order-hint"])$(id).hidden=false;
  $("order-hint").textContent=padInUse?"Flèches · Viser   A · Ajouter   X · Retirer   B · Terminer   LB/RB · Zoom":
    "Touchez un point ou utilisez les flèches. Entrée ajoute une étape. Gardez 6 m de dégagement.";
  const chart=$("chart");
  chart.tabIndex=0;
  chart.setAttribute("aria-label","Choisir une étape pour le convoi");
  clearInputs();$("atlas").showModal();
  const last=s.convoy.points.at(-1)??apc;
  chartView=convoyView(z,chart.clientWidth,chart.clientHeight,last);
  setAssignmentPoint(assignmentPoint(z,"convoy",{zone:z.id,x:last.x+12,y:last.y}));
  chart.focus({preventScroll:true});$("atlas").scrollTop=0;
};
function setAssignmentPoint(point){
  assignment.point=point;
  $("chart-order-confirm").disabled=!point;
  if(assignment.order==="convoy"){
    const n=s.convoy.points.length;
    $("chart-convoy-add").disabled=n>=8||!point;
    $("chart-convoy-undo").disabled=n===0;
    textAt("chart-label",n+" / 8 · "+assignmentLabel(point));
  }else textAt("chart-label",assignmentLabel(point));
  if(point){
    const z=getZone(world,point.zone),{clientWidth:w,clientHeight:h}=$("chart");
    const p=mapProjection(z,w,h,chartView),x=p.ox+p.scale*point.x,y=p.oy+p.scale*point.y;
    if(x<16||y<16||x>w-16||y>h-16){
      chartView.x=point.x;chartView.y=point.y;
    }
  }
  paintChart();
}
function assignmentSector(){
  const z=getZone(world,$("zone-select").value);
  const origin=selectedMember.zone===z.id?selectedMember:s.zone===z.id?{...actor(s),zone:z.id}:null;
  const point=assignmentPoint(z,assignment.order,origin);
  if(point)chartView={zoom:Math.max(1,z.w/(assignment.order==="guard"?200:90)),x:point.x,y:point.y};
  else chartView={zoom:1,x:z.w/2,y:z.h/2};
  setAssignmentPoint(point);
}
function openAssignment(order){
  if($("atlas").open)return;
  assignment={order,point:null};
  const guard=order==="guard";
  $("atlas").dataset.assignment=order;
  $("chart-title").textContent=selectedMember.name+" · "+(guard?"Garder une porte":"Aller au point");
  $("chart").setAttribute("aria-label",$("chart-title").textContent);
  $("close-map").textContent="Annuler";
  $("waypoint-label").hidden=$("center-map").hidden=true;
  $("chart-order-confirm").hidden=$("order-hint").hidden=false;
  $("door-prev").hidden=$("door-next").hidden=!guard;
  $("order-hint").textContent=padInUse?"Croix · Choisir   A · Confirmer   X · Secteur   LB / RB · Zoom":
    (guard?"Touchez une porte":"Touchez un point libre")+" ou utilisez les flèches. Entrée pour confirmer.";
  for(const opt of $("zone-select").options)opt.disabled=!s.visited.includes(opt.value);
  $("zone-select").value=selectedMember.zone;
  clearInputs();
  $("chart").tabIndex=0;
  $("atlas").showModal();assignmentSector();
  $("chart").focus({preventScroll:true});$("atlas").scrollTop=0;
}
function moveAssignment(dx,dy){
  const z=getZone(world,$("zone-select").value),chart=$("chart");
  const {scale}=mapProjection(z,chart.clientWidth,chart.clientHeight,chartView);
  setAssignmentPoint(shiftAssignment(z,assignment.order,assignment.point,dx,dy,scale));
}
$("chart-order-confirm").onclick=()=>sendMemberOrder(assignment.order,assignment.point);
$("door-prev").onclick=()=>moveAssignment(-1,0);
$("door-next").onclick=()=>moveAssignment(1,0);
$("atlas").addEventListener("cancel",e=>{e.preventDefault();closeMap();});
addEventListener("resize",()=>{if($("atlas").open)paintChart();});
function fitMap(){const z=getZone(world,$("zone-select").value);chartView={zoom:1,x:z.w/2,y:z.h/2};paintChart();}
function openMap(){
  if($("atlas").open||squadPanel.open)return;
  destinations();
  $("map-convoy").hidden=!s.convoy||paused||s.result!=="playing";
  $("zone-select").value=s.zone;
  $("chart-label").textContent="Glissez pour déplacer le plan. Cliquez pour placer un repère.";
  $("atlas").showModal();clearInputs();fitMap();
}
$("map-convoy").onclick=()=>{
  if(!s.convoy||paused||s.result!=="playing")return;
  closeMap();openSquad("recovery");openFieldPanel("convoy");
  if(!$("convoy-map").disabled)$("convoy-map").click();
};
function size(canvas){
  const w=Math.max(1,Math.round(canvas.clientWidth)),h=Math.max(1,Math.round(canvas.clientHeight)),r=fieldDensity(devicePixelRatio,canvas===screen&&lightCanvas);
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);}
  const context=canvas.getContext("2d");context.setTransform(r,0,0,r,0,0);return [context,w,h];
}
function chartOn(canvas,z){const [con,w,h]=size(canvas),g=target();const isFull=canvas===$("chart"), pos=actor(s);
  if(!isFull && s.trackerOn){
    trackerViewer??=loadTrackerViewer();
    drawTrackerScope(con,w,h,trackerViewer,trackerScan(s),refreshFieldSettings());return;
  }
  const view=isFull?chartView:(z.exterior?{x:pos.x,y:pos.y,zoom:Math.max(1,z.w/400)}:undefined);
  const assigning=isFull&&assignment;
  drawChart(con,w,h,world,s,z,!assigning&&z.id===g.zone?g:null,view,isFull);
  if(assigning){
    const p=mapProjection(z,w,h,view);
    if(assignment.order==="convoy")Object.assign(canvas.dataset,p);
    drawAssignment(con,assignment.point,p);
  }
}
function paintChart(){if($("atlas").open)chartOn($("chart"),getZone(world,$("zone-select").value));}
function zoomChart(factor){
  chartView.zoom=Math.max(1,Math.min(assignment?160:40,chartView.zoom*factor));
  if(assignment?.point&&factor>1){chartView.x=assignment.point.x;chartView.y=assignment.point.y;}
  if(chartView.zoom===1)fitMap();else paintChart();
}
$("zoom-in").onclick=()=>zoomChart(2);$("zoom-out").onclick=()=>zoomChart(.5);$("fit-map").onclick=fitMap;
$("center-map").onclick=()=>{const z=getZone(world,s.zone),p=actor(s);$("zone-select").value=z.id;chartView={x:p.x,y:p.y,zoom:Math.max(1,z.w/300)};paintChart();};
$("chart").onwheel=e=>{e.preventDefault();zoomChart(e.deltaY<0?1.5:1/1.5);};
$("chart").onpointerdown=e=>{ignoreClick=false;drag={px:e.clientX,py:e.clientY,x:chartView.x,y:chartView.y};e.target.setPointerCapture(e.pointerId);};
$("chart").onpointermove=e=>{if(!drag)return;const z=getZone(world,$("zone-select").value),b=e.target.getBoundingClientRect(),p=mapProjection(z,b.width,b.height,chartView);
  const dx=e.clientX-drag.px,dy=e.clientY-drag.py;if(Math.hypot(dx,dy)<5&&!ignoreClick)return;
  ignoreClick=true;chartView.x=Math.max(0,Math.min(z.w,drag.x-dx/p.scale));chartView.y=Math.max(0,Math.min(z.h,drag.y-dy/p.scale));paintChart();};
$("chart").onpointerup=$("chart").onpointercancel=()=>{drag=null;};
$("chart").addEventListener("click",e=>{
  if(ignoreClick)return;
  const z=getZone(world,$("zone-select").value),b=e.target.getBoundingClientRect(),p=mapProjection(z,b.width,b.height,chartView);
  const x=(e.clientX-b.left-p.ox)/p.scale,y=(e.clientY-b.top-p.oy)/p.scale;
  if(assignment){
    if(x>=0&&y>=0&&x<=z.w&&y<=z.h)setAssignmentPoint(assignmentPoint(z,assignment.order,{zone:z.id,x,y}));
    return;
  }
  const d=pin=>Math.hypot(pin.x-(e.clientX-b.left),pin.y-(e.clientY-b.top));
  const pins=expeditionPins(world,s,z,b.width,b.height,p);
  for(const point of points)if(point.zone===z.id&&point.route?.startsWith("convoy-"))
    pins.push({point,x:p.ox+p.scale*point.x,y:p.oy+p.scale*point.y});
  const incident=incidentPin(s,z,p);
  if(incident)pins.push(incident);
  pins.push(...recoveryPins(s,z,p));
  for(const marker of defensePins(s,z,p))pins.push({...marker,kind:"defense-"+marker.point.id});
  const pin=pins.filter(pin=>d(pin)<10).sort((a,b)=>d(a)-d(b))[0];
  if(pin){
    const route=pin.point.route??(pin.kind==="crate"?"crate-"+pin.point.id:pin.point.role?"ally-"+pin.point.id:pin.kind);
    const index=points.findIndex(point=>point.route===route);
    if(index>=0){
      choice=String(index);$("waypoint").value=choice;
      $("chart-label").textContent=points[index].label+" · "+z.name;
      hud();paintChart();return;
    }
  }
  if(x<0||y<0||x>z.w||y>z.h)return;
  const known=[...chestPoints().filter(c=>c.zone===z.id),...z.landmarks,...z.portals].filter(o=>Math.hypot(o.x-x,o.y-y)*p.scale<13).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  if(known && s.horde?.rewards.chests.some(c=>c.id===known.id && c.zone===z.id)){
    choice=String(points.findIndex(p=>p.id===known.id && p.zone===z.id));
    $("waypoint").value=choice;
    $("chart-label").textContent=known.label+" · "+z.name;
    hud();paintChart();return;
  }
  custom={zone:z.id,x:known?.x??x,y:known?.y??y,label:known?.label||"Repère personnel"};choice="custom";destinations();
  $("chart-label").textContent=custom.label+" · "+Math.round(custom.x)+" E / "+Math.round(custom.y)+" S";hud();paintChart();
});
$("zone-select").onchange=()=>assignment?assignmentSector():fitMap();$("waypoint").onchange=e=>{choice=e.target.value;hud();paintChart();};
$("world-select").onchange=e=>load(worlds.find(w=>w.id===e.target.value));
$("resume").onclick=resume;$("pause-map").onclick=openMap;$("map").onclick=openMap;$("close-map").onclick=closeMap;$("pause").onclick=togglePause;
$("save").onclick=()=>{if(saveProblem==="changed")load(world,false,true);else persist(true);};
$("restart").onclick=()=>{profile=accessProfile();if(!worldGate(world).allowed){accessNotice=worldGate(world).reason;refreshWorldChoices();return;}clearInputs();$("confirm").showModal();};$("cancel").onclick=()=>$("confirm").close();
$("reset").onclick=()=>{$("confirm").close();if(campaignMode)careerAction("reset");else load(world,true);};
pauseMenu.addEventListener("cancel",e=>{e.preventDefault();resume();});
for(const d of document.querySelectorAll("dialog"))d.addEventListener("close",()=>{
  // close arrives asynchronously. Inputs were cleared on entry, so keep
  // the first movement pressed immediately after a choice or resume.
  if(!document.querySelector("dialog[open]"))screen.focus({preventScroll:true});
});
$("quiet").onclick=()=>{const b=$("quiet");b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"));hud();};
$("run").onclick=()=>{const b=$("run");b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"));};
document.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>action(b.dataset.act));
for(const b of document.querySelectorAll("[data-hold]")){
 b.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.hold);};
 for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>touches.delete(e.pointerId));
}
const binding={ArrowUp:"up",w:"up",z:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",q:"left",ArrowRight:"right",d:"right"," ":"fire",Shift:"sprint",c:"quiet"};
const normalize=k=>k.length===1?k.toLowerCase():k;
addEventListener("keydown",e=>{
 padInUse=false;
 const k=normalize(e.key);
 if(baseUI.panel.open){
   if(e.repeat&&(k==="Enter"||k===" "))e.preventDefault();
   const dir={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[k];
   if(dir){e.preventDefault();baseUI.steer(new Set([dir]));}
   return;
 }
 if(careerUI.panel.open){
   if(e.repeat&&(k==="Enter"||k===" "))e.preventDefault();
   const dir={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[k];
   if(dir){e.preventDefault();careerUI.steer(new Set([dir]));}
   return;
 }
 if($("atlas").open){
   if(k==="m"||k==="Escape"){e.preventDefault();if(!e.repeat)closeMap();return;}
   if(assignment&&e.target!==$("zone-select")){
     if(assignment.order==="convoy"&&k==="Backspace"){
       e.preventDefault();if(!e.repeat)$("chart-convoy-undo").click();return;
     }
     if(k.startsWith("Arrow")){
       e.preventDefault();
       moveAssignment(Number(k==="ArrowRight")-Number(k==="ArrowLeft"),Number(k==="ArrowDown")-Number(k==="ArrowUp"));
     }
     if(k==="Enter"&&!e.target.matches("button")){
       e.preventDefault();if(!e.repeat)$(assignment.order==="convoy"?"chart-convoy-add":"chart-order-confirm").click();
     }
   }
   return;
 }
 if($("confirm").open)return;
 if(pauseMenu.open)return;
 if(squadPanel.open){
   if(k==="g"&&s.defense){e.preventDefault();if(!e.repeat)$("defense-panel").hidden?openFortifications():returnToOrders();return;}
   if(k==="l"&&s.recovery){e.preventDefault();if(!e.repeat)$("recovery-panel").hidden?openRecovery():returnToOrders();return;}
   if(k==="Escape"||k==="r"){e.preventDefault();if(!e.repeat)closeSquad();return;}
   if(e.target instanceof HTMLSelectElement)return;
   if(e.repeat&&(k==="Enter"||k===" "))e.preventDefault();
   const dir={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"up",ArrowRight:"down"}[k];
   if(dir){e.preventDefault();steerDialog(squadPanel,new Set([dir]));}
   return;
 }
 if(k==="Escape"){
   e.preventDefault();
   // Écran de lancement ou bilan « Après » ouvert : la pause ne s'ouvre pas par-dessus.
   if(apresUI.panel.open)return;
   if(!e.repeat){
     if(offerPanel.open && s.horde.rewards.pending)resolveOffer(null);
     else togglePause();
   }
   return;
 }
 if(offerPanel.open){
   const number=/^Digit[123]$/.test(e.code)?e.code.at(-1):k;
   if(["1","2","3"].includes(number)){
     e.preventDefault();
     if(!e.repeat)$("horde-cards").children[Number(number)-1]?.click();
     return;
   }
   if(e.repeat && (k==="Enter" || k===" "))e.preventDefault();
   if(k==="Tab"){e.preventDefault();steerDialog(offerPanel,new Set([e.shiftKey?"up":"down"]));return;}
   const move={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"up",ArrowRight:"down"}[k];
   if(move){e.preventDefault();steerDialog(offerPanel,new Set([move]));}
   return;
 }
 if(e.target.matches("select,input")||((e.target.matches("button,summary,a"))&&[" ","Enter"].includes(k)))return;
 if(binding[k]){e.preventDefault();keys.add(binding[k]);return;}
 if(e.repeat)return;
 if(k==="m"){e.preventDefault();openMap();}
 if(k==="r"&&s.squad){e.preventDefault();openSquad();}
 if(k==="g"&&s.defense){e.preventDefault();openSquad("defense");}
 if(k==="l"&&s.recovery){e.preventDefault();openSquad("recovery");}
 if(k==="h"&&s.squad&&!activeVehicle(s))action("service");
 if(k==="e")action("interact");if(k==="v")action("board");if(k==="f")action("fly");
 if(k==="t")action("tracker");
 if(k==="x"&&s.squad&&s.result==="playing"){e.preventDefault();note(contextCommand(world,s));persist();hud();}
});
addEventListener("keyup",e=>keys.delete(binding[normalize(e.key)]));
screen.onpointermove=e=>{if(e.pointerType==="mouse"){const b=screen.getBoundingClientRect();pointer={x:e.clientX-b.left,y:e.clientY-b.top};}};
screen.onpointerdown=e=>{screen.focus();if(e.pointerType==="mouse"&&e.button===0){mouseFire=true;screen.setPointerCapture(e.pointerId);}};
screen.onpointerleave=()=>{if(!mouseFire)pointer=null;};screen.onpointerup=()=>{mouseFire=false;};screen.onpointercancel=()=>{mouseFire=false;};
addEventListener("pointerdown",()=>{padInUse=false;},{capture:true,passive:true});
addEventListener("blur",clearInputs);addEventListener("pagehide",()=>persist());
addEventListener("storage",event=>{
  if(event.storageArea===localStorage && (event.key===null || event.key===slot(world)) &&
     localStorage.getItem(slot(world))!==saveBaseline){baseUI.panel.close();careerUI.panel.close();protectSave("changed");}
  if(event.key===null||event.key===PROFILE_KEY||event.key===PROFILE_BACKUP_KEY){checkWorldAccess();hud();}
});
for(const name of ["focus","pageshow"])addEventListener(name,()=>{checkWorldAccess();hud();});
document.addEventListener("visibilitychange",()=>{pacing.suspend();clearInputs();if(document.hidden){persist();acc=0;}});
function pollFieldPad(){
  fieldPad=readExpeditionPad();
  if(!fieldPad){padInUse=false;return;}
  const {edges}=fieldPad;
  if(baseUI.panel.open){if(edges.size)baseUI.steer(edges);return;}
  if(careerUI.panel.open){if(edges.size)careerUI.steer(edges);return;}
  if(edges.size || fieldPad.x || fieldPad.y || fieldPad.aim!==undefined || fieldPad.fire)padInUse=true;
  if(assignment){
    if(edges.has("door")||edges.has("pause")||edges.has("map")){closeMap();return;}
    if(edges.has("confirm")){$(assignment.order==="convoy"?"chart-convoy-add":"chart-order-confirm").click();return;}
    if(edges.has("reload")){
      if(assignment.order==="convoy"){$("chart-convoy-undo").click();return;}
      const sectors=[...$("zone-select").options].filter(o=>!o.disabled);
      const i=sectors.findIndex(o=>o.selected);
      sectors[(i+1)%sectors.length].selected=true;assignmentSector();return;
    }
    if(edges.has("noisemaker"))zoomChart(.5);
    if(edges.has("medical"))zoomChart(2);
    const dx=Number(edges.has("right"))-Number(edges.has("left")),dy=Number(edges.has("down"))-Number(edges.has("up"));
    if(dx||dy)moveAssignment(dx,dy);
    return;
  }
  if(squadPanel.open){
    if(edges.has("pause")){togglePause();return;}
    if(edges.has("defense")&&s.defense){$("defense-panel").hidden?openFortifications():returnToOrders();return;}
    if(edges.has("recovery")&&s.recovery){$("recovery-panel").hidden?openRecovery():returnToOrders();return;}
    if(edges.has("door")||edges.has("squad")){closeSquad();return;}
    const choices=new Set(edges);
    if(!(document.activeElement instanceof HTMLSelectElement)){
      if(edges.has("left"))choices.add("up");
      if(edges.has("right"))choices.add("down");
    }
    if(choices.size)steerDialog(squadPanel,choices);
    return;
  }
  const dialog=$("confirm").open?$("confirm"):$("atlas").open?$("atlas"):pauseMenu.open?pauseMenu:null;
  if(dialog){
    if(edges.has("door")||edges.has("pause")||(dialog===$("atlas") && edges.has("map"))){
      if(dialog===pauseMenu)resume();else dialog.close();
    }else if(edges.size)steerDialog(dialog,edges);
    return;
  }
  if(edges.has("pause")){togglePause();return;}
  if(offerPanel.open){
    if(edges.has("door") && s.horde.rewards.pending){resolveOffer(null);return;}
    const choices=new Set(edges);
    if(edges.has("left"))choices.add("up");
    if(edges.has("right"))choices.add("down");
    if(choices.size)steerDialog(offerPanel,choices);
    return;
  }
  if(edges.has("map")){openMap();return;}
  if(edges.has("squad")&&s.squad){openSquad();return;}
  if(edges.has("defense")&&s.defense){openSquad("defense");return;}
  if(edges.has("recovery")&&s.recovery){openSquad("recovery");return;}
  if(edges.has("ability")&&s.squad&&!activeVehicle(s)){action("service");return;}
  if(edges.has("confirm"))action("interact");
  if(edges.has("reload"))action("board");
  if(edges.has("door") && activeVehicle(s)?.kind==="dropship")action("fly");
  if(edges.has("deploy") && !$("tracker").disabled && !$("tracker").hidden)action("tracker");
}
function command(){
 const all=new Set([...keys,...touches.values()]), val=k=>Number(all.has(k));
 const x=val("right")-val("left")||fieldPad?.x||0,y=val("down")-val("up")||fieldPad?.y||0,p=actor(s);
 const movement=activeVehicle(s)?{x,y}:screenDirectionToWorld(x,y,s.viewProjection);
 const target=pointer&&camera?screenToWorld(pointer,camera):null;
 return {...movement,turn:x,forward:-y,brake:s.seat>=0&&(all.has("brake")||all.has("sprint")||!!fieldPad?.brake),
   quiet:world.id==="renaissance" && (all.has("quiet") || fieldPad?.pressed.has("noisemaker") || $("quiet").getAttribute("aria-pressed")==="true"),sprint:all.has("sprint")||fieldPad?.pressed.has("medical")||$("run").getAttribute("aria-pressed")==="true",fire:mouseFire||all.has("fire")||fieldPad?.fire,
   aim:screenHeadingToWorld(fieldPad?.aim,s.viewProjection)??(target?Math.atan2(target.y-p.y,target.x-p.x):undefined)};
}
// v1.26 (BL-COH-06c) : Dossiers de lieux (monde et zones parcourues), sans XP ni crédits.
let placeKey="";
function recordPlaces(){
 const key=world.id+"|"+s.zone;if(key===placeKey)return;placeKey=key;
 try{const {profile}=loadProfile(localStorage);if(recordPlaceDossiers(profile,[worldDossier(world.id),zoneDossier(s.zone)]).length)saveProfile(localStorage,profile);}catch{}
}
function frame(now){
 if(!awaitingLaunch)recordPlaces();
 pollFieldPad();
 const dt=Math.min(.08,(now-(lastTime||now))/1000);lastTime=now;
 const live=activeAccess.allowed&&!paused&&!document.hidden&&!baseUI.panel.open&&!careerUI.panel.open&&!apresUI.panel.open&&!awaitingLaunch&&!squadPanel.open&&!$("atlas").open&&!$("confirm").open&&!hordeChoosing(s)&&s.result==="playing";
 if(live){
   acc+=dt;const cmd=command(),phase=s.operations?.phase,supported=s.base?.used,convoy=s.relief?.phase;
   const route=s.convoy?.mode,step=s.convoy?.index,works=s.works?.phase,block=s.colony?.phase;
   const driver=s.driver?.phase,mode=s.driver?.mode,carry=s.stretcher?.phase,grid=s.grid?.phase,story=s.frontier?.phase;
   while(acc>=1/60){
     stepWorld(world,s,cmd,1/60);acc-=1/60;
     if(s.result!=="playing"||hordeChoosing(s)){
       acc=0;persist();hud();break;
     }
   }
   if(convoy!==s.relief?.phase){
     destinations();note(s.relief.phase==="transit"?"Équipe à bord. Rejoignez le poste médical Est.":"Transfert terminé. Regroupez l’équipe sur la plateforme.");persist();
   }
   if(route!==s.convoy?.mode||step!==s.convoy?.index||works!==s.works?.phase||block!==s.colony?.phase||
      driver!==s.driver?.phase||mode!==s.driver?.mode||carry!==s.stretcher?.phase||grid!==s.grid?.phase||story!==s.frontier?.phase){
     destinations();persist();
   }
   if(!supported&&s.base?.used){note(PACKAGES[s.base.prep]+" · Soutien reçu.");persist();}
   if(phase==="transferring" && s.operations.phase==="complete"){
     destinations();note(worded("Plan d’Opérations transmis. Coordonnées enregistrées."));persist();
   }
 }else {acc=0;pacing.suspend();}
 fieldBed(live,getZone(world,s.zone).exterior,world.id==="renaissance"?"renaissanceAir":getZone(world,s.zone).airWells?"aurigaFlooded":undefined,
   (world.site??world.id)==="hadley"?"hadleyWind":"wind");
 // A suspended world only needs an occasional repaint for resizing and pending textures.
 if(!document.hidden && (live || now-lastPaint>=350)){
   const [context,w,h]=size(screen);camera=drawScene(context,w,h,world,s,art,direction());dessinerMondeQuartiers(context,camera,world,s,w,h);lastPaint=now;
   if(live)pacing.sample(now,screen.width,screen.height);
 }
 if(now-lastHud>150){hud();if($("radar").offsetWidth)chartOn($("radar"),getZone(world,s.zone));lastHud=now;}
 if(now-lastSave>6000&&!document.hidden){persist();lastSave=now;}
 if(toastUntil&&now>=toastUntil){$("toast").textContent="";toastUntil=0;}
 requestAnimationFrame(frame);
}
for(const w of worlds)option($("world-select"),w.id,w.name);
load(firstWorld);
document.querySelector(".field").inert=false;
document.querySelector(".signal-acquire").remove();
requestAnimationFrame(frame);
