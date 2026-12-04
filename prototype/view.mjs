import {drawShoulderLamp} from "./deck-light.mjs";
import {bindFullscreen} from "./display-mode.mjs";
import {loadOutpostStructure,drawServiceStructures,drawOutpostElite} from "./outpost-structure.mjs";
import {drawKestrel} from "./kestrel-art.mjs";
import {drawRequisitionButton} from "./requisitions.mjs";
import {loadStationSprites,drawStationTile,drawStationSite,drawStationPeopleAndProps,drawStationGuide} from "./seegson-art.mjs";
import {f44Contact} from "./core.mjs";
import {drawF44Reticle} from "./rain.mjs";
import {fillCrewSelect, COLONIAL_CREW} from "./smartgun-crew.mjs";
import {BATON,SEEGSON_MISSION,SEEGSON_UPGRADES,batonDelay,stationGoal,stationInstruction} from "./seegson-contract.mjs";
import {QUEEN_MISSION,NEST,queenInstruction,queenObjective} from "./queen-site.mjs";
import {loadBroodSprites,drawBroodTile,drawBroodSite,drawBroodQueen,drawBroodEgg,drawBroodGuide} from "./queen-art.mjs";
import {loadOrdnance,drawFlare,drawThrownGrenade,drawGrenadeImpact} from "./ordnance-art.mjs";
import {drawFieldCase,loadFieldCaseArt,fieldCaseCapacity,withinCaseReach} from "./field-case.mjs";
import {drawNoisemaker} from "./noisemaker.mjs";
import {prepareFieldAudio,refreshFieldSettings} from "./field-audio.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
import {drawFieldFx,fieldBed} from "./field-fx.mjs";
import {TICK,TILE,COLS,ROWS,ROOMS,DURATION,create,step,choose,refreshRequisitions,refreshedOffers,WEAPON_DEFS,weaponDefinition,needed,passiveSlots,PASSIVE_IDS,PASSIVE_LABELS,passiveRank,DOOR_DEFS,MISSION_DEFS,clearLine,cacheCount,canExtract,isEnemyConcealed} from "./core.mjs";
import {SAVE_KEY,serializeRun,restoreRun,savedContractState} from "./save.mjs";
import {sampleGamepad} from "./gamepad.mjs";
import {drawEgg, loadEggSprites, drawFacehugger, loadFacehuggerSprites} from "./ovomorph.mjs";
import { drawRadar, loadTrackerViewer } from "./radar.mjs";
import { drawSentry, loadSentrySprites } from "./sentry.mjs";
import {loadContainmentSprites, drawContainmentSite, drawChestburster, containmentMessage} from "./containment.mjs";
import {loadOutpostContacts,drawArchiveDrone,drawArchiveRemains,drawOutpostMine,drawSecuritySynth} from "./outpost-contacts.mjs";
import {drawWarrior,loadWarriorSprites,warriorDrillMessage} from "./warrior.mjs";
import {drawSpitter, drawSpitterShot, loadSpitterSprites} from "./spitter-art.mjs";
import {initM577Viewer} from "./m577-viewer.mjs";
import {drawMarine, loadMarineSprites} from "./marine.mjs";

import {drawAcid, loadAcidSprites} from "./acid.mjs";
prepareOfflineNavigation(()=>{
  const saved=localStorage.getItem(SAVE_KEY);
  return {queen:savedContractState(saved,QUEEN_MISSION) || "new",seegson:savedContractState(saved,SEEGSON_MISSION) || "new"};
});
import {loadOutpostFixtures, drawOutpostFixtures, drawFloorZones} from "./outpost-fixtures.mjs";
import {loadHangarSprites, drawDeckTile, drawBulkhead, drawRelay, drawArchive, drawEvolutionChest} from "./hangar-art.mjs";

prepareFieldAudio();
initM577Viewer();
const refreshButton=document.getElementById("refresh-offers");
refreshButton.onclick=()=>refreshRequisitions(s);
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
const outpostFixtures = loadOutpostFixtures();
const serviceStructures = loadOutpostStructure();
const marineSprites = loadMarineSprites();
const spitterSprites = loadSpitterSprites();
const warriorSprites = loadWarriorSprites();
const outpostContacts = loadOutpostContacts();
const containmentSprites = loadContainmentSprites();
const sentrySprites = loadSentrySprites();
const trackerViewer = loadTrackerViewer();
const eggSprites = loadEggSprites();
const facehuggerSprites = loadFacehuggerSprites();
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d"),hud=document.querySelector("#hud"),status=document.querySelector("#status"),choices=document.querySelector("#choices");
const entryParams=new URLSearchParams(location.search);
const requestedContract=entryParams.get("contrat");
let broodSprites, stationSprites;
let s=Object.hasOwn(MISSION_DEFS,requestedContract) ? create(12345,"weapon_m41a",requestedContract) : create(),keys=new Set(),last=performance.now(),acc=0,previous="",reload=false,interact=false,deploy=false,door=false,noisemaker=false,medical=false;
if (Object.hasOwn(MISSION_DEFS,requestedContract) && entryParams.get("reprendre")==="1") {
  try {
    const saved=restoreRun(localStorage.getItem(SAVE_KEY));
    if (saved.missionId===requestedContract) {
      s=saved;
      if (s.state==="run") s.paused=true;
      document.querySelector("#save-status").textContent="Partie restaurée.";
    }
  } catch { /* The fresh contract remains playable if storage is empty or unavailable. */ }
}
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
let preflight=!Object.hasOwn(MISSION_DEFS,requestedContract);
const titles={pause:"Pause",log:"Journal de terrain",controls:"Commandes",settings:"Réglages",deployment:"Déploiement"};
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
  return mission===SEEGSON_MISSION ? "Sévastopol / Maintenance" : mission===QUEEN_MISSION ? "LV-426 / Processeur" : "Réseau tactique / Avant-poste";
}
function timecode(ticks) {
  const seconds=Math.floor(ticks/TICK);
  return String(Math.floor(seconds/60)).padStart(2,"0")+":"+String(seconds%60).padStart(2,"0");
}
function refreshAssignment() {
  const id=missionSelect.value;
  const brief=document.querySelector('[data-briefing="'+id+'"]').textContent;
  write(element("assignment-summary"),brief.slice(brief.indexOf("·")+1).trim());
  showScene(id);
  write(instruments["console-operation"],MISSION_DEFS[id].label);
}
function showScene(id) {
  const scene=id===SEEGSON_MISSION ? stationScene : id===QUEEN_MISSION ? queenScene : defaultScene;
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
  consoleScreen=name;
  if(name==="settings") refreshOptions();
  const report=name==="report";
  const title = report ? (s.state==="won" ? "Extraction réussie" : "Signal perdu") : titles[name];
  write(element("console-title"),title);
  panes.forEach(pane=>pane.hidden=pane.dataset.pane!==name);
  if(name==="deployment") refreshAssignment();
  else {showScene(s.missionId);write(instruments["console-operation"],MISSION_DEFS[s.missionId].label);}
  element("console-back").hidden=name==="pause" || report || (preflight && name==="deployment");
  if(report) {
    const stats=element("report-stats");
    stats.replaceChildren();
    for (const [label,value] of [["Durée de mission",timecode(s.tick)],["Niveau atteint",s.p.level],["Neutralisations",s.kills],["Équipement",weaponDefinition(s.weaponId).label]]) {
      const term=document.createElement("dt"),detail=document.createElement("dd");
      term.textContent=label;detail.textContent=value;stats.append(term,detail);
    }
  }
  if(!consolePanel.open) consolePanel.showModal();
  const pane=panes.find(pane=>!pane.hidden);
  const first=pane.querySelector("button:not([disabled]),select:not([disabled]),input:not([disabled]),a,summary") || element("console-back");
  first.focus({preventScroll:true});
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
rankPanel.addEventListener("cancel",event=>event.preventDefault());
for (const button of consolePanel.querySelectorAll("[data-screen]")) {
  button.onclick=()=>{saveStatus.textContent="";openScreen(button.dataset.screen);};
}
element("resume").onclick=()=>toggle();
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
function updateInstruments(batonReady,t) {
  const p=s.p, station=s.missionId===SEEGSON_MISSION;
  write(instruments["field-clock"],t);
  write(instruments["field-operator"],station ? "Technicienne" : COLONIAL_CREW[s.crewId] || "Marine colonial");
  write(instruments["vital-number"],p.hp+"/"+p.maxHp);
  const hpPercent=100*Math.max(0,p.hp)/p.maxHp+"%";
  if (healthTrack.style.width!==hpPercent) healthTrack.style.width=hpPercent;
  const low=String(p.hp<p.maxHp/3);
  if(vitals.dataset.low!==low) vitals.dataset.low=low;
  write(instruments["field-weapon"],weaponDefinition(s.weaponId).label);
  write(instruments["ammo-label"],station ? "Charge" : p.reload ? "Recharge" : "Chargeur / "+p.mag);
  write(instruments["ammo-number"],station ? (batonReady?"OK":"…") : String(p.ammo).padStart(2,"0"));
  write(instruments["field-level"],"Niv. "+p.level);
  if(xpMeter.max!==needed(p)) xpMeter.max=needed(p);
  if(xpMeter.value!==p.xp) xpMeter.value=p.xp;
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
  if (k==="r") {e.preventDefault();if (!e.repeat) refreshRequisitions(s);return;}
  if (/^[1-3]$/.test(k) && !e.repeat) { e.preventDefault(); choose(s,s.offers[Number(k)-1]); return; }
  const direction={arrowleft:-1,arrowup:-1,arrowright:1,arrowdown:1}[k];
  if (direction && choices.children.length) {
    const buttons=[...choices.children],current=buttons.indexOf(document.activeElement);
    buttons[current<0 ? 0 : (current+direction+buttons.length)%buttons.length].focus();e.preventDefault();return;
  }
}
if(s.state!=="run" || s.paused) return;
if(keymap[k]){keys.add(keymap[k]);e.preventDefault();}
if(!e.repeat){
  if(k==="r")reload=true;if(k==="e")interact=true;if(k==="f")deploy=true;
  if(k==="g")door=true;if(k==="v")noisemaker=true;if(k==="h")medical=true;
  if(k==="p" || k==="escape"){e.preventDefault();toggle();}
}
});
addEventListener("keyup",e=>keys.delete(keymap[e.key.toLowerCase()]));
let padSample = null;
let gamepadAllowed = true;
const padStatus = document.querySelector("#pad-status");

function releaseInputs() {
  keys.clear();
  reload = interact = deploy = door = noisemaker = medical = false;
  acc = 0;
}
function suspend() {
  releaseInputs();
  padSample = null;
  if (s.state === "run") s.paused = true;
}
addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => { if (document.hidden) suspend(); });
for(const b of document.querySelectorAll("[data-key]")){b.addEventListener("pointerdown",e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>keys.delete(b.dataset.key));}
function toggle(){
  if(s.state!=="run" || preflight) return;
  releaseInputs();
  s.paused=!s.paused;
  if(s.paused) openScreen("pause");
  else closeConsole();
}
document.querySelector("#door").onclick=()=>door=true;
const saveStatus=document.querySelector("#save-status");
const missionSelect = document.querySelector("#mission"), loadoutSelect = document.querySelector("#loadout");
const crewSelect = document.querySelector("#crew");
function syncCrew(preferred = crewSelect.value) {
  const available = fillCrewSelect(crewSelect,loadoutSelect.value,preferred);
  crewSelect.disabled = !available;
  crewSelect.hidden = !available;
  document.querySelector('label[for="crew"]').hidden = !available;
}
loadoutSelect.addEventListener("change",()=>syncCrew());
let preferredLoadout = loadoutSelect.value;
function syncLoadout() {
  const fixed = MISSION_DEFS[missionSelect.value].starter;
  if (fixed && !loadoutSelect.disabled) preferredLoadout = loadoutSelect.value;
  if (!fixed && loadoutSelect.disabled) loadoutSelect.value = preferredLoadout;
  const batonOption=loadoutSelect.querySelector('option[value="'+BATON+'"]');
  if (fixed===BATON && !batonOption) loadoutSelect.add(new Option(weaponDefinition(BATON).label,BATON));
  else if (fixed!==BATON && batonOption) batonOption.remove();
  if (fixed) loadoutSelect.value = fixed;
  loadoutSelect.disabled = Boolean(fixed);
  syncCrew();
}
function showRunLoadout() {
  missionSelect.value=s.missionId;
  syncLoadout();
  loadoutSelect.value=s.weaponId;
  syncCrew(s.crewId);
}
showRunLoadout();
missionSelect.addEventListener("change",()=>{syncLoadout();refreshAssignment();});
const showViewer=()=>{
  if(location.hash==="#m577"){s.paused=true;openScreen("controls");element("m577").open=true;}
};
showViewer();
addEventListener("hashchange",showViewer);
document.querySelector("#save").onclick=()=>{try{localStorage.setItem(SAVE_KEY,serializeRun(s));saveStatus.textContent="Partie enregistrée sur cet appareil.";}catch(err){saveStatus.textContent="Enregistrement impossible : "+err.message;}};
document.querySelector("#load").onclick=()=>{try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)throw new Error("Aucune partie enregistrée.");const restored=restoreRun(raw);s=restored;preflight=false;closeConsole();showRunLoadout();if(s.state==="run")s.paused=true;keys.clear();reload=interact=deploy=door=noisemaker=medical=false;acc=0;previous="";saveStatus.textContent="Partie restaurée.";}catch(err){saveStatus.textContent="Reprise impossible : "+err.message;}};
medicalButton.onclick=()=>medical=true;
lureButton.onclick=()=>noisemaker=true;
document.querySelector("#deploy").onclick=()=>deploy=true;document.querySelector("#pause").onclick=toggle;document.querySelector("#reload").onclick=()=>reload=true;document.querySelector("#interact").onclick=()=>interact=true;document.querySelector("#restart").onclick=()=>{s=create(12345,loadoutSelect.value,missionSelect.value,crewSelect.disabled?"marine":crewSelect.value);keys.clear();previous="";acc=0;reload=false;interact=false;deploy=false;door=false;noisemaker=false;medical=false;preflight=false;saveStatus.textContent="";closeConsole();};
// Up/down selects a menu control. Left/right changes a select's value
// without opening a browser-owned popup that would require a keyboard.
function handlePadMenu(edges) {
  const upgrading = s.state === "upgrade";
  if (upgrading && edges.has("reload")) {refreshRequisitions(s);return;}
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
    control.selectedIndex = (control.selectedIndex + horizontal + count) % count;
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
      <span class="sentry-reading"><small>COUPS RESTANTS</small><span class="sentry-signal${firing ? " firing" : ""}">${signal}</span></span>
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
let displayedMission = "";
function render(){
  const station=s.missionId===SEEGSON_MISSION;
  if (displayedMission !== s.missionId) {
    displayedMission = s.missionId;
    lureButton.hidden=lureControls.hidden=!s.noisemaker;
    medicalButton.hidden=medicalControls.hidden=!s.fieldCase;
    write(instruments["contract-name"],MISSION_DEFS[s.missionId].label);
    write(instruments["console-operation"],MISSION_DEFS[s.missionId].label);
    write(instruments["field-channel"],channel(s.missionId));
    const inNest=s.missionId===QUEEN_MISSION;
    document.body.classList.toggle("queen-contract",inNest);
    document.body.classList.toggle("seegson-contract",station);
    nestReadout.hidden=!(inNest || station);
    nestTimer.hidden=true;
    const reloadButton=document.querySelector("#reload");
    reloadButton.textContent=station?"Matraque":"Recharger";
    document.querySelector("#deploy").textContent=station?"Poser l’IEM":"Sentinelle";
    for (const controls of document.querySelectorAll("[data-controls]")) controls.hidden=controls.dataset.controls!==(station?"station":"marine");
    canvas.setAttribute("aria-label",station?"Carte du transit de maintenance de Sévastopol":inNest?"Carte de la chambre de la Reine":"Carte de l’avant-poste");
    for (const briefing of briefings) briefing.hidden = briefing.dataset.briefing !== displayedMission;
  }
  const eggDrill = s.missionId === "mission_egg_drill";
  const sentryDrill = s.missionId === "mission_sentry_drill";
  const containment = s.missionId === "mission_containment";
  const warriorDrill = s.missionId === "mission_warrior_drill";
  const patrol = s.missionId === "mission_hangar_patrol";
  const brood=s.missionId===QUEEN_MISSION;
  if (brood && !broodSprites) broodSprites=loadBroodSprites();
  if (station && !stationSprites) stationSprites=loadStationSprites();
  const drill = station || brood || sentryDrill || eggDrill || containment || warriorDrill || patrol;
  if(canvas.width!==viewWidth || canvas.height!==viewHeight) {
    canvas.width=viewWidth;canvas.height=viewHeight;
  }
  const p=s.p,W=canvas.width,H=canvas.height,ox=Math.max(0,Math.min(COLS*TILE-W,p.x-W/2)),oy=Math.max(0,Math.min(ROWS*TILE-H,p.y-H/2));
  ctx.fillStyle="#0b1013";ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(-ox,-oy);
  for (let y=Math.floor(oy/TILE); y<Math.min(ROWS,Math.ceil((oy+H)/TILE)); y++) {
    for (let x=Math.floor(ox/TILE); x<Math.min(COLS,Math.ceil((ox+W)/TILE)); x++) {
      if (station) drawStationTile(ctx,s.grid,COLS,x,y,stationSprites);
      else if (brood) drawBroodTile(ctx,s.grid,COLS,x,y,broodSprites);
      else drawDeckTile(ctx,s.grid[y*COLS+x],x,y,hangarSprites);
    }
  }
  if (station) drawStationSite(ctx,s,stationSprites);
  else if (brood) drawBroodSite(ctx,s,broodSprites,hangarSprites);
  else {
  drawFloorZones(ctx,outpostFixtures);
  drawOutpostFixtures(ctx,outpostFixtures,containment);
  drawServiceStructures(ctx,serviceStructures);
  for (const def of DOOR_DEFS) drawBulkhead(ctx,def,s.doors[def.id],hangarSprites);
  ctx.font="13px monospace";ctx.fillStyle="#93aaa6";ROOMS.forEach(([x,y],i)=>ctx.fillText(["HANGAR","OPERATIONS","INFIRMERIE","ATELIER","EXTRACTION","LOCAL TECHNIQUE"][i],x*TILE+10,y*TILE+20));
  }
  ctx.font="13px monospace";
  if (containment) drawContainmentSite(ctx,s,containmentSprites);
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
    drawFieldCase(ctx,s.fieldCase,s.tick,medicalSprites);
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
  if (!drill || patrol) drawRelay(ctx,s.terminal,hangarSprites);
  if (patrol) {
    ctx.fillStyle = "#e1d4a0";
    ctx.fillText("BALISE",s.terminal.x-23,s.terminal.y-23);
  }
  for (const chest of s.chests) drawEvolutionChest(ctx,chest,hangarSprites);
  if (!drill) for (const cache of s.cacheTerminals) drawArchive(ctx,cache,hangarSprites);
  for (const sentry of s.sentries) drawSentry(ctx, sentry, sentrySprites, s.tick);
  for (const pool of s.acid) drawAcid(ctx,pool,s.tick,acidSprites);
  if (s.archiveRemains) drawArchiveRemains(ctx,s.archiveRemains,s.tick,outpostContacts,refreshFieldSettings());
  for(const d of s.drops)circle(d.x,d.y,4,"#8ddcb4");
  for(const mine of s.mines) drawOutpostMine(ctx,mine,s.tick,outpostContacts);
  for(const m of s.strikes)circle(m.x,m.y,m.blast,"#d9893222","#e6a765");
  const reducedOrdnance=refreshFieldSettings();
  for (const z of s.zones) {
    if (z.kind==="resin") circle(z.x,z.y,z.r,"#837a9e66","#b3a5d4");
    else drawFlare(ctx,z,s.tick,ordnance.flare,reducedOrdnance);
  }
  for (const b of s.bullets) {
    if (b.kind==="grenade") drawThrownGrenade(ctx,b,ordnance.grenade,reducedOrdnance);
    else circle(b.x,b.y,2.6,"#ffe09a");
  }
  for (const b of s.enemyShots) {
    if (!b.kind) drawSpitterShot(ctx,b,spitterSprites);
    else circle(b.x,b.y,4,b.kind==="kinetic"?"#dfac7e":b.kind==="gland_acid"?"#d9ff5b":"#c9a183","#deed9e");
  }
  for(const e of s.effects){
    if(e.kind==="grenade_burst"){drawGrenadeImpact(ctx,e,s.tick,reducedOrdnance);continue;}
    ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,e.range,e.angle-e.half,e.angle+e.half);ctx.closePath();ctx.fillStyle=e.kind==="emp"?"#76b9ea55":e.kind==="neutralize"?"#93ddc655":e.kind==="ash_dust"?"#c5a58788":e.kind==="water_sweep"?"#79b9de66":"#f0a44a55";ctx.fill();ctx.strokeStyle=e.kind==="emp"?"#a3d9ff":e.kind==="neutralize"?"#a3e0ce":"#ffc77e";ctx.stroke();}
  for(const e of s.enemies){const beforeAlpha=ctx.globalAlpha;if(isEnemyConcealed(s,e))ctx.globalAlpha=.42;
    if(e.type==="queen" || e.type==="working_joe") continue;
    if(e.type==="chestburster")drawChestburster(ctx,e,s.containment,containmentSprites);
    else if(e.type==="elite")drawOutpostElite(ctx,e,p,serviceStructures);
    else if(e.type==="warrior")drawWarrior(ctx,e,warriorSprites);
    else if(e.type==="drone")drawArchiveDrone(ctx,e,outpostContacts);
    else if(e.type==="security_synth")drawSecuritySynth(ctx,e,s.tick,outpostContacts);
    else if(e.type==="spitter")drawSpitter(ctx,e,s,spitterSprites);
    else if(e.type==="egg") {if (!brood || !drawBroodEgg(ctx,e,broodSprites)) drawEgg(ctx,e,eggSprites);}
    else if(e.type==="hugger")drawFacehugger(ctx,e,facehuggerSprites);
    else if(e.type.startsWith("ori_")) {
      const margin=e.r*7.5;
      if(e.x+margin>=ox && e.x-margin<=ox+W && e.y+margin>=oy && e.y-margin<=oy+H) drawKestrel(ctx,e,s);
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
    if(e.type==="elite"){ctx.fillStyle="#c57c78";ctx.fillRect(e.x-20,e.y-25,40*e.hp/(e.finalElite===false?185:220),3);}
    ctx.globalAlpha=beforeAlpha;}
  if (brood) drawBroodQueen(ctx,s,broodSprites);
  if (station) drawStationPeopleAndProps(ctx,s,stationSprites);
  else drawMarine(ctx,s,marineSprites);
  if (s.weaponId==="weapon_f44aa") drawF44Reticle(ctx,f44Contact(s));
  drawFieldFx(ctx,s,p);
  fieldBed(s.state==="run" && !s.paused && !document.hidden,false,station?"seegson":brood?"hive":undefined);
  ctx.restore();
  if (!station) {
    radarScreen.clearRect(0,0,164,164);
    drawRadar(radarScreen,s,trackerViewer);
  }
  if (station) drawStationGuide(ctx,s,ox,oy,W,H);
  if (brood) drawBroodGuide(ctx,s,ox,oy,W,H);
  renderSentryMonitor(s);
  const secs=Math.floor(s.tick/TICK),t=String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
  const queenTelemetry=[];
  if (brood) {
    const phase="LV-426  /  "+phaseNames[s.queen.phase];
    const target=queenObjective(s).label;
    if(nestPhase.textContent!==phase) nestPhase.textContent=phase;
    if(nestTarget.textContent!==target) nestTarget.textContent=target;
    nestTimer.hidden=!s.queen.deadline;
    if(s.queen.deadline) {
      const timeLeft="00:"+String(Math.max(0,Math.ceil((s.queen.deadline-s.tick)/TICK))).padStart(2,"0");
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
  if(consoleScreen==="log"){
    const h=station ? [
      "PV "+p.hp+"/"+p.maxHp, "Niv. "+p.level, ...(!s.station.upgrade && s.state!=="upgrade" ? ["XP "+p.xp+"/"+needed(p)] : []),
      "Composants "+s.station.parts.length+"/2","Matraque "+(batonReady?"prête":"en recharge"),"IEM "+deviceLabels[s.station.device]
    ] : brood ? [
      "PV "+p.hp+"/"+p.maxHp,WEAPON_DEFS[s.weaponId].label+" · "+(p.reload?"RECHARGE":p.ammo+"/"+p.mag),
      "Contacts "+s.enemies.length,...queenTelemetry
    ] : [t,...(s.crewId==="marine"?[]:[COLONIAL_CREW[s.crewId]]),WEAPON_DEFS[s.weaponId].label,"PV "+p.hp+"/"+p.maxHp,"Chargeur "+(p.reload?"RECHARGE":p.ammo+"/"+p.mag),"Niv. "+p.level,"XP "+p.xp+"/"+needed(p),"Éliminations "+s.kills,"Menaces "+s.enemies.length,"KESTREL "+s.enemies.filter(e=>e.type.startsWith("ori_")).length,"Coffres "+s.chests.length,...(containment ? ["Clapet "+(s.containment.shutterClosed?"fermé":"ouvert")] : []),...(sentryDrill ? ["Assaut "+s.drillWave+"/2"] : []),...(drill ? ["Issue "+(canExtract(s)?"ouverte":"verrouillée")] : ["Relais "+(s.terminal.activated?"OK":"À ACTIVER"),"Archives "+cacheCount(s)+"/"+s.cacheTerminals.length,"Alarme "+Math.max(0,Math.ceil((s.alarmUntil-s.tick)/TICK))+"s"]),"Mission "+MISSION_DEFS[s.missionId].label,s.tick>=s.deployReady?"Pose disponible":"Prochaine pose "+Math.ceil((s.deployReady-s.tick)/TICK)+" s",s.evolved?"ÉVOLUTION":"Arme "+p.rank+"/8"];const html=h.map(v=>"<span>"+v+"</span>").join("");if(hud.innerHTML!==html)hud.innerHTML=html;
    const build=[weaponDefinition(s.weaponId).label+" "+p.rank+"/8"+(s.evolved?" ★":""),...s.supportWeapons.map(w=>WEAPON_DEFS[w.weaponId].label+" "+w.rank+"/8"+(w.evolved?" ★":""))].join(" · ");
    const perks=PASSIVE_IDS.filter(id=>passiveRank(s,id)>0).map(id=>PASSIVE_LABELS[id]+" "+passiveRank(s,id)+"/5").join(" · ");
    const loadoutText=station ? (s.station.upgrade ? "Spécialisation · "+SEEGSON_UPGRADES[s.station.upgrade] : "") : "Armes "+(1+s.supportWeapons.length)+"/6 : "+build+" | Passifs "+passiveSlots(s)+"/6 : "+(perks||"—");
    const buildHud=document.querySelector("#build");if(buildHud.textContent!==loadoutText)buildHud.textContent=loadoutText;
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
  const msg=s.state==="dead"?"Échec — relancer":s.state==="won"?"Extraction réussie":s.state==="upgrade"?"Choisir une amélioration":s.paused?"En pause":charging?"Le Facehugger se ramasse. Écartez-vous de la flèche.":canExtract(s)?(drill?"Évacuez par le cercle vert à l’ouest du hangar (Interagir).":"Extraction ouverte — rejoindre le cercle vert et appuyer E"):s.missionId==="mission_salvage"&&s.bossDefeated&&s.terminal.activated&&secs>=DURATION&&cacheCount(s)<MISSION_DEFS[s.missionId].requiredCaches?"Archives manquantes : 2 caisses requises avant l'extraction.":drillInstruction||s.events.at(-1)?.text||"Survivre à l'incident";
  let instruction = msg;
  if (containment && !s.paused) instruction = containmentMessage(s);
  if (warriorDrill && drillInstruction) instruction = drillInstruction;
  if (brood) instruction=queenInstruction(s)||instruction;
  if (station) {
    instruction=stationInstruction(s)||instruction;
    document.querySelector("#reload").disabled=!batonReady || s.paused || s.state!=="run";
    document.querySelector("#deploy").disabled=s.station.device!=="held" || s.paused || s.state!=="run";
  } else {
    document.querySelector("#reload").disabled=false;
    document.querySelector("#deploy").disabled=false;
  }
  if(status.textContent!==instruction) {
    status.textContent=instruction;
    status.dataset.updated=String(s.tick);
  }
  status.classList.toggle("quiet",s.tick-Number(status.dataset.updated)>TICK*6 && !canExtract(s) && !drill);
  syncScreens();
  const sig=s.state+":"+s.offers.join(",")+":"+s.p.level+":"+s.requisitionRefresh;
  if(sig!==previous) {
    previous=sig;choices.replaceChildren();

    if(s.state==="upgrade") {
      refreshButton.hidden=s.requisitionRefresh===undefined;
      refreshButton.disabled=!refreshedOffers(s).length;
      refreshButton.textContent=s.requisitionRefresh ? "Renouveler les choix (R) · 1" : "Renouvellement utilisé";
      rankTitle.textContent=(station ? "Spécialisation" : "Réquisition")+" · Niveau "+s.p.level;
      s.offers.forEach((id,index)=>{
        const button=document.createElement("button");
        if (station) stationChoice(button,id,index);
        else drawRequisitionButton(button,s,id,index);
        button.onclick=()=>choose(s,id);
        choices.append(button);
      });
      choices.firstElementChild?.focus({preventScroll:true});

    }
  }
}
function frame(now){pollGamepad();acc+=Math.min(.1,(now-last)/1000);last=now;let iterations=0;while(acc>=1/TICK&&iterations++<6){step(s,{x:(Number(keys.has("right"))-Number(keys.has("left"))) || padSample?.x || 0,y:(Number(keys.has("down"))-Number(keys.has("up"))) || padSample?.y || 0,reload,interact,deploy,door,noisemaker,medical});reload=false;interact=false;deploy=false;door=false;noisemaker=false;medical=false;acc-=1/TICK;}render();requestAnimationFrame(frame);}document.querySelector(".field").inert=false;
document.querySelector(".signal-acquire").remove();
requestAnimationFrame(frame);
