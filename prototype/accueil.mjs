import {playInterfaceCue, refreshFieldSettings, setFieldAmbience} from "./field-audio.mjs";
import {decodeWorld,LEGACY_WORLD_ACCESS_VERSION} from "./world-engine.mjs";
import {SAVE_KEY,savedContractState,restoreRun} from "./save.mjs";
import {loadProfile} from "./meta.mjs";
import {missionAccess,worldAccess} from "./progression.mjs";
import {renaissance} from "./world-renaissance.mjs";
import {auriga} from "./world-auriga.mjs";
import {prometheus} from "./world-prometheus.mjs";
import {sampleGamepad} from "./gamepad.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";

import {bindFullscreen, launchFromMenu} from "./display-mode.mjs";
import {frameOfLink,frameBanner} from "./mission-frame.mjs";
import {bindMissionViewControls} from "./mission-view-ui.mjs";

prepareOfflineNavigation();
bindMissionViewControls();
const get = id => document.getElementById(id);
const deploy = get("deploy");
const intro = get("intro");
const settings = get("settings");
const reduced = get("reduced");
const volume = get("volume");

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Private browsing still permits this session. */ }
}
function menuProfile(){try{return loadProfile(localStorage).profile;}catch{return loadProfile(null).profile;}}
let savedCoreText,savedCoreValue,savedHordeText,savedHordeValue;
function validatedCoreSave(){
  const text=read(SAVE_KEY);
  if(text!==savedCoreText){savedCoreText=text;try{savedCoreValue=restoreRun(text);}catch{savedCoreValue=null;}}
  return savedCoreValue;
}
function validatedHordeSave(){
  const text=read("aliens-survivor-expedition-1-hadley-horde");
  if(text!==savedHordeText){savedHordeText=text;savedHordeValue=decodeWorld(text,hadleyHorde);}
  return savedHordeValue;
}
function linkAccess(link,profile=menuProfile()){
  const target=new URL(link.href,document.baseURI),mission=target.searchParams.get("contrat"),world=target.searchParams.get("monde");
  if(mission){const run=validatedCoreSave();return missionAccess(profile,mission,{run:run?.missionId===mission?run:null});}
  if(world){const run=world==="hadley-horde"?validatedHordeSave():null;return worldAccess(profile,world,{legacyResume:run?.worldId===world&&run.accessVersion===LEGACY_WORLD_ACCESS_VERSION});}
  return {allowed:true,reason:"",legacyResume:false};
}
function refreshAccessLinks(){
  const profile=menuProfile();
  for(const link of document.querySelectorAll("a[href]")){
    if(link===deploy)continue;
    const original=link.dataset.accessHref??link.getAttribute("href"),target=new URL(original,document.baseURI);
    if(!target.searchParams.has("contrat")&&!target.searchParams.has("monde"))continue;
    link.dataset.accessHref=original;link.href=target.href;
    // BL-LORE-01/03/05 : chaque entrée de mission affiche son cadre.
    const banner=frameBanner(frameOfLink(target.searchParams),target.searchParams.get("contrat"));
    let frame=link.querySelector(".mission-frame");
    if(banner&&!frame){frame=document.createElement("small");frame.className="mission-frame";link.append(frame);}
    if(frame){frame.textContent=banner;frame.hidden=!banner;}
    const gate=linkAccess(link,profile);
    if(gate.legacyResume&&target.searchParams.has("contrat")){target.searchParams.set("reprendre","1");link.href=target.href;}
    link.setAttribute("aria-disabled",String(!gate.allowed));link.classList.toggle("access-locked",!gate.allowed);
    let reason=link.querySelector(".access-reason");
    if(!reason){reason=document.createElement("small");reason.className="access-reason";link.append(reason);}
    reason.textContent=gate.legacyResume?"Reprendre l’ancienne partie uniquement.":gate.reason;reason.hidden=!reason.textContent;
  }
}
function mayLaunch(link){
  const gate=linkAccess(link);
  if(gate.allowed)return true;
  refreshAccessLinks();get("launch-access-reason").textContent=gate.reason;get("launch-access-reason").hidden=false;
  return false;
}
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
function syncMotion() {
  const preference = read("as-reduced-fx");
  reduced.checked = preference === null ? systemMotion.matches : preference === "1";
  document.documentElement.classList.toggle("reduced", reduced.checked);
}
syncMotion();
systemMotion.addEventListener("change", syncMotion);
function syncVolume() {
  get("volume-value").textContent = volume.value + " %";
  refreshFieldSettings(true);
}
const savedVolume = read("as-volume");
if (savedVolume !== null && Number.isFinite(Number(savedVolume))) {
  volume.value = Math.round(100 * Number(savedVolume));
}
syncVolume();
volume.oninput = () => { write("as-volume", volume.value / 100); syncVolume(); };
reduced.onchange = () => {
  document.documentElement.classList.toggle("reduced", reduced.checked);
  write("as-reduced-fx", reduced.checked ? "1" : "0");
  refreshFieldSettings(true);
};
get("settings-open").onclick = () => { settings.showModal(); playInterfaceCue("confirm"); };
get("theatres-open").onclick = () => { get("theatres").showModal(); playInterfaceCue("radio"); };
get("test-sound").onclick = () => playInterfaceCue("radio");
document.querySelectorAll("[data-close]").forEach(button => {
  button.onclick = () => button.closest("dialog").close();
});

// Use the anchors and images already present in the document so both builds
// use exactly the same mission IDs, illustrations and local destinations.
const queenDestination = deploy.getAttribute("href");
const operations = {
  renaissance: {
    area:"Station Renaissance · Remus et Romulus", cover:"renaissance-approach", agency:"CORBELAN",
    agencyName:"Équipage de récupération", title:"Le dépôt de Remus",
    description:"Prélevez le cryocarburant pour le Corbelan. Quand les cadres dégèlent, passez à pas feutrés entre les facehuggers pour atteindre le monte-charge de Romulus.",
    action:"Rejoindre Renaissance", introKey:"as-intro-renaissance-v1", world:renaissance,
    shots:[
      {image:"renaissance-approach",place:"Corbelan / Approche de Renaissance",title:"Au-dessus des anneaux",line:"Le carburant des caissons ne suffira pas pour le voyage. Les réserves de l’aile Remus sont encore à bord.",sound:"radio",bed:"duct"},
      {image:"renaissance-docking",place:"Corbelan / Amarrage",title:"L’aile Remus",line:"Depuis la verrière, on distingue encore les feux du quai. Le dépôt se trouve de l’autre côté du sas.",sound:"airlockLock",bed:"duct"},
      {image:"renaissance-vault",place:"Remus / Dépôt cryogénique",title:"Les cadres de stockage",line:"Les raccords sont givrés. Prélevez le cryocarburant, puis rejoignez la régulation thermique de la jonction.",sound:"carrierLink",bed:"renaissanceAir"}
    ]
  },
  auriga: {
    area:"USM Auriga · Ponts de recherche", cover:"auriga-lab", agency:"USM",
    agencyName:"Service technique embarqué", title:"La route de la Betty",
    description:"Traversez les cuisines inondées, montez à bord de la Betty et détachez le vaisseau de l’Auriga.",
    world:auriga, action:"Rejoindre l’Auriga", introKey:"as-intro-auriga-v1",
    shots:[
      {image:"auriga-lab", place:"Pont de recherche / Laboratoire", title:"Le registre des cuves", line:"Les pompes tournent encore. Récupérez le registre au pupitre, puis cherchez la commande de quarantaine dans le couloir de détention.", sound:"carrierLink", bed:"duct"},
      {image:"auriga-galley", place:"Cuisines / Gaine d’ascenseur", title:"Sous la surface", line:"Le quai de la Betty se trouve derrière le puits. Faites étape dans les poches d’air. Quelque chose nage entre les îlots.", sound:"aurigaDive", bed:"aurigaFlooded"},
      {image:"betty-flight-deck", place:"Betty / Poste de pilotage", title:"Quitter l’Auriga", line:"La Betty est toujours attachée au quai. Rétractez les attaches dans la soute. Vous pourrez alors rejoindre le cockpit et donner l’ordre de séparation.", sound:"airlockLock", bed:"duct"}
    ]
  },
  seegson: {
    area:"Sévastopol · Secteur de transit", cover:"showroom", agency:"SEEGSON",
    agencyName:"Service de maintenance", title:"Transit de maintenance",
    description:"Le dernier tram attend de l’autre côté du verrou. Récupérez les pièces d’une IEM pendant que les Working Joes patrouillent dans la station.",
    contract:"mission_seegson_lockdown", action:"Rejoindre la station", introKey:"as-intro-seegson-v1",
    shots:[
      {image:"showroom", place:"Sévastopol / Secteur de transit", title:"Service interrompu", line:"Derrière la vitre, le Joe suit votre passage des yeux. Le relais de l’atelier et la cellule de réserve suffiront à monter une IEM.", sound:"joeWake", bed:"seegson"},
      {image:"platform", place:"Quai est / Ligne de service", title:"Le dernier tram", line:"La rame est à quai. Coupez le verrou avec l’IEM, puis réarmez le pupitre pour ouvrir l’accès.", sound:"carrierLink", bed:"seegson"}
    ]
  },
  queen: {
    contract:"mission_queen_lv426", area:"LV-426 · Processeur atmosphérique", cover:"reveal", agency:"USCM",
    agencyName:"Commandement colonial", title:"La chambre de la Reine",
    description:"Le monte-charge est votre seule issue. Rappelez la cabine avant que la Reine ne se détache de la ponte.",
    action:"Lancer le contrat", introKey:"as-intro-queen-v1",
    shots:[
      {image:"gantry", place:"Processeur / Niveau de service", title:"Sous la colonie", line:"La radio ne porte plus au-delà de la passerelle. Au bout du quai, le voyant du monte-charge est éteint.", sound:"carrierLink", bed:"duct"},
      {image:"reveal", place:"Chambre de ponte", title:"Un mouvement dans le nid", line:"Entre les piliers, la crête se soulève. Les petits bras se replient contre le thorax. La Reine vous a repéré.", sound:"queenAwaken", bed:"hive"},
      {image:"lift", place:"Monte-charge / Commande locale", title:"Rappeler la cabine", line:"Actionnez l’appel. Si la cabine se verrouille, cherchez la commande de secours et revenez au quai.", sound:"airlockLock", bed:"duct"}
    ]
  },
  hadley: {
    area:"Acheron · LV-426", cover:"colony", agency:"USCM",
    agencyName:"Commandement colonial", title:"Hadley’s Hope",
    description:"La colonie ne répond plus. Gagnez le bloc E, remettez le circuit en ligne et protégez la transmission.",
    action:"Partir en expédition", introKey:"as-intro-hadley-v1", world:hadley,
    shots:[
      {image:"approach", place:"UD-4L / Approche", title:"Dernier appel", line:"« Hadley’s Hope, ici la navette. Demande d’autorisation d’atterrir. »", sound:"radio", bed:"duct"},
      {image:"colony", place:"LV-426 / Périmètre nord-ouest", title:"Silence au sol", line:"La balise de piste émet encore. Du poste de contrôle, aucune réponse.", sound:"carrierLink", bed:"wind"},
      {image:"operations", place:"Bloc E / Opérations", title:"Rétablir le contact", line:"« Rejoignez la maintenance. Remettez le circuit en ligne, puis tenez Opérations jusqu’à la fin de la transmission. »", sound:"power", bed:"duct"}
    ]
  },
  lv223: {
    area:"LV-223 · Mission scientifique", cover:"valley", agency:"WEYLAND",
    agencyName:"Expédition Prometheus", title:"La vallée des tertres",
    description:"Depuis le sas du Prometheus, suivez la sonde à travers les galeries. Un front de silice se forme sur la route du retour.",
    action:"Commencer le relevé", introKey:"as-intro-lv223-v1", world:prometheus,
    shots:[
      {image:"valley", place:"LV-223 / Vallée des tertres", title:"Premier relevé", line:"Au-delà de la rampe, la roche forme un dôme presque régulier. Calibrez la sonde avant de franchir le porche.", sound:"carrierLink", bed:"wind"},
      {image:"ampoules", place:"Installation / Chambre des ampoules", title:"Garder ses distances", line:"Les faisceaux révèlent des rangées de récipients. Enregistrez leur position, puis regagnez le sas à couvert.", sound:"radio", bed:"duct"}
    ]
  }
};
const cards = [...document.querySelectorAll("[data-op]")];
const stills = [...document.querySelectorAll(".stills img")];
const duration = 7200;
let selected, shots, steps = [], shot = 0, timer = 0, startedAt = 0;
let remaining = duration, paused = false, deploying = false, cueStarted = false;

function selectMission(id) {
  selected = id;
  const op = operations[id];
  shots = op.shots;
  for(const scene of shots) get("still-"+scene.image).decode?.().catch(()=>{});
  const tab = get("select-" + id);
  get("operation").setAttribute("aria-labelledby", tab.id);
  document.querySelector(".command").dataset.site = id;
  get("backdrop").src = get("still-" + op.cover).src;
  get("agency").textContent = op.agency;
  get("agency-name").textContent = op.agencyName;
  get("mission-title").textContent = op.title;
  const destination = new URL(id === "queen" ? queenDestination : get("dest-" + id).getAttribute("href"), document.baseURI).searchParams;
  const banner = frameBanner(frameOfLink(destination), destination.get("contrat"));
  get("mission-place").textContent = (banner ? banner + " · " : "") + op.area;
  get("mission-description").textContent = op.description;
  get("film-label").textContent = op.agency + " / " + op.title;
  deploy.href = id === "queen" ? queenDestination : get("dest-" + id).getAttribute("href");
  for (const card of cards) {
    card.tabIndex = card === tab ? 0 : -1;
    card.setAttribute("aria-selected", String(card === tab));
  }
  // Keep a restored or gamepad-selected card in the narrow mission rail.
  // Scrolling this element leaves the user's vertical reading position intact.
  const rail=tab.parentElement;
  if(rail.scrollWidth>rail.clientWidth) {
    const box=tab.getBoundingClientRect(),visible=rail.getBoundingClientRect();
    if(box.left<visible.left)rail.scrollLeft+=box.left-visible.left;
    else if(box.right>visible.right)rail.scrollLeft+=box.right-visible.right;
  }
  setDeployLabel();
  try { sessionStorage.setItem("as-launch-mission", id); } catch {}
}
for (const [index, card] of cards.entries()) {
  card.onclick = () => { selectMission(card.dataset.op); playInterfaceCue("confirm"); };
  card.onkeydown = event => {
    const keys = {ArrowRight:(index + 1) % cards.length, ArrowLeft:(index - 1 + cards.length) % cards.length, Home:0, End:cards.length - 1};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const next = cards[keys[event.key]];
    next.focus();
    next.click();
  };
}
function buildTimeline() {
  steps = shots.map((scene, i) => {
    const button = document.createElement("button");
    button.className = "timeline-step";
    button.setAttribute("aria-label", "Plan " + (i + 1) + " · " + scene.title);
    button.onclick = () => showShot(i);
    return button;
  });
  get("timeline").replaceChildren(...steps);
}
function suspendClock() {
  if (timer) { clearTimeout(timer); timer = 0; remaining = Math.max(0, remaining - (performance.now() - startedAt)); }
}
function runClock() {
  suspendClock();
  if (!intro.open || document.hidden || paused) return;
  startedAt = performance.now();
  timer = setTimeout(advance, remaining);
}
function playShotAudio() {
  const scene = shots[shot];
  setFieldAmbience(scene.bed);
  if (!cueStarted) {
    cueStarted = true;
    playInterfaceCue(scene.sound);
  }
}
function showShot(index) {
  suspendClock();
  shot = index;
  cueStarted = false;
  remaining = duration;
  const scene = shots[shot];
  stills.forEach(image => image.classList.toggle("active", image.id === "still-" + scene.image));
  steps.forEach((button, i) => button.setAttribute("aria-current", String(i === shot)));
  get("shot-place").textContent = scene.place;
  get("shot-title").textContent = scene.title;
  get("shot-line").textContent = scene.line;
  get("advance").textContent = shot < shots.length - 1 ? "Plan suivant" : deploying ? "Déployer" : "Terminer";
  if (!paused) playShotAudio();
  runClock();
}
function finish() {
  suspendClock();
  setFieldAmbience(null);
  intro.close();
  if (deploying) {
    if(!mayLaunch(deploy))return;
    write(operations[selected].introKey, "1");
    launchFromMenu(deploy.href);
  }
}
function advance() {
  if (shot + 1 < shots.length) showShot(shot + 1);
  else finish();
}
function startIntro(launchMission) {
  deploying = launchMission;
  paused = reduced.checked;
  get("hold").textContent = paused ? "Lecture" : "Pause";
  document.querySelector(".cinema").classList.toggle("paused", paused);
  buildTimeline();
  intro.showModal();
  showShot(0);
}
get("hold").onclick = () => {
  paused = !paused;
  document.querySelector(".cinema").classList.toggle("paused", paused);
  get("hold").textContent = paused ? "Lecture" : "Pause";
  if (paused) setFieldAmbience(null);
  else playShotAudio();
  runClock();
};
get("skip").onclick = finish;
get("advance").onclick = advance;
get("replay").onclick = () => startIntro(false);
intro.addEventListener("close", () => {
  suspendClock();
  setFieldAmbience(!deploying && activeScreen === screens.operations ? "duct" : null);
});
document.addEventListener("visibilitychange", () => {
  if (!intro.open) return;
  if (document.hidden) suspendClock();
  else runClock();
});
function existingRun() {
  const world = operations[selected].world;
  if (!world) {
    const saved = savedContractState(read(SAVE_KEY), operations[selected].contract);
    const offline = location.protocol === "file:" ? read("as-offline-" + selected + "-result") : null;
    return saved || (["playing","lost","complete"].includes(offline) ? offline : null);
  }
  const run = decodeWorld(read("aliens-survivor-expedition-1-" + world.id), world);
  if (run && (run.result !== "playing" || run.tick > 0)) return run.result;
  const offline = location.protocol === "file:" ? read("as-offline-" + world.id + "-result") : null;
  return ["playing","lost","complete"].includes(offline) ? offline : null;
}
function setDeployLabel() {
  const run = existingRun();
  if (operations[selected].contract) {
    const path = selected === "queen" ? queenDestination : get("dest-" + selected).getAttribute("href");
    const target = new URL(path, document.baseURI);
    if (run) target.searchParams.set("reprendre", "1");
    deploy.href = target.href;
  }
  const gate=linkAccess(deploy);
  if(gate.legacyResume&&operations[selected].contract){const url=new URL(deploy.href);url.searchParams.set("reprendre","1");deploy.href=url.href;}
  deploy.setAttribute("aria-disabled",String(!gate.allowed));deploy.classList.toggle("access-locked",!gate.allowed);
  get("launch-access-reason").textContent=gate.legacyResume?"Reprendre l’ancienne partie uniquement.":gate.reason;get("launch-access-reason").hidden=!get("launch-access-reason").textContent;
  deploy.querySelector("span").textContent = !gate.allowed?"Contrat verrouillé":gate.legacyResume?"Reprendre l’ancienne partie":!run ? operations[selected].action :
    run !== "playing" ? "Revoir le bilan de mission" :
    operations[selected].contract ? "Reprendre le contrat" : "Reprendre l’expédition";
  refreshAccessLinks();
}
let initial = "queen";
try {
  const previous = sessionStorage.getItem("as-launch-mission");
  if (Object.hasOwn(operations, previous)) initial = previous;
} catch {}
selectMission(initial);
addEventListener("pageshow", setDeployLabel);
addEventListener("storage", setDeployLabel);
addEventListener("focus", setDeployLabel);
document.addEventListener("click",event=>{const link=event.target.closest?.("a[href]");if(link&&!mayLaunch(link))event.preventDefault();},true);
deploy.addEventListener("click", event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (existingRun() || read(operations[selected].introKey) === "1") return;
  event.preventDefault();
  startIntro(true);
});

// Reuse the contracts' edge detection so a held button never skips a second plan.
let previousPad, polling = false;
function pollMenu() {
  let pad;
  try { pad = [...(navigator.getGamepads?.() || [])].find(Boolean); }
  catch { polling = false; return; }
  if (!pad) { previousPad = null; polling = false; return; }
  const sample = sampleGamepad(pad, previousPad);
  previousPad = sample;
  if (document.hasFocus() && !document.hidden && !activeScreen.inert && sample.edges.size) {
    const modal = document.querySelector("dialog[open]");
    const root = modal || activeScreen;
    const items = focusable(root);
    const current = document.activeElement;
    const {edges} = sample;
    const horizontal = Number(edges.has("right")) - Number(edges.has("left"));
    const vertical = Number(edges.has("down")) - Number(edges.has("up"));
    if (current === volume && horizontal) {
      if (horizontal > 0) volume.stepUp(); else volume.stepDown();
      volume.dispatchEvent(new Event("input"));
    } else if (current instanceof HTMLSelectElement && horizontal) {
      current.selectedIndex=(current.selectedIndex+horizontal+current.options.length)%current.options.length;
      current.dispatchEvent(new Event("change"));
    } else if (vertical || horizontal) {
      const index = items.indexOf(current);
      const dest = index < 0 ? items[0] : items[(index + (vertical || horizontal) + items.length) % items.length];
      dest?.focus();
    } else if (edges.has("door")) { if (modal) modal.close(); else back(); }
    else if (edges.has("confirm") || edges.has("pause")) (items.includes(current) ? current : items[0])?.click();
  }
  requestAnimationFrame(pollMenu);
}
function startPad() {
  if (!polling) { polling = true; requestAnimationFrame(pollMenu); }
}
addEventListener("gamepadconnected", startPad);
addEventListener("blur", () => { previousPad = null; });
startPad();

const screens = {
  studio:get("studio-screen"), title:get("title-screen"),
  menu:get("main-screen"), operations:get("operations-screen")
};
let activeScreen = screens.studio;
let studioTimers = [];
let creditReturn = "title";
let selectedMenu = get("main-missions");
let menuPlate = get("menu-cover");
let menuScene = "colony";

function focusable(root) {
  return [...root.querySelectorAll("button,a[href],input,select")].filter(el => !el.disabled && el.getClientRects().length);
}
function showScreen(name, target) {
  for (const timerId of studioTimers) clearTimeout(timerId);
  studioTimers = [];
  for (const [id, element] of Object.entries(screens)) element.hidden = id !== name;
  activeScreen = screens[name];
  setFieldAmbience(name === "menu" || name === "operations" ? "duct" : null);
  (target || {title:get("title-enter"), menu:selectedMenu, operations:deploy, studio:get("studio-skip")}[name])
    ?.focus({preventScroll:true});
}

const captions = {
  colony:"LV-426 / Hadley’s Hope", gantry:"LV-426 / Processeur atmosphérique",
  valley:"LV-223 / Vallée des tertres", operations:"Bloc E / Opérations", approach:"UD-4L / Soute de transport"
};
function highlightMenu(item) {
  selectedMenu = item;
  for (const el of document.querySelectorAll("[data-cover]")) {
    if (el === item) el.setAttribute("aria-current","true");
    else el.removeAttribute("aria-current");
  }
  const key = item.dataset.cover;
  if (menuScene !== key) {
    menuScene = key;
    const next = menuPlate === get("menu-cover") ? get("menu-next") : get("menu-cover");
    next.src = get("still-" + key).src;
    next.classList.add("on-air");
    menuPlate.classList.remove("on-air");
    menuPlate = next;
  }
  get("main-caption").textContent = item.id==="main-career" ? "Base de commandement / Trois sorties" :
    item.id==="main-solo" ? "Hadley’s Hope / Six équipiers et fortifications" : captions[key];
}
for (const item of document.querySelectorAll("[data-cover]")) {
  item.addEventListener("focus", () => highlightMenu(item));
  item.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" && (event.movementX || event.movementY) && document.activeElement !== item) {
      item.focus({preventScroll:true});
    }
  });
}
highlightMenu(selectedMenu);

function drawStars() {
  if (activeScreen !== screens.studio) return;
  const canvas = get("stars");
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);
  let seed = 426;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < Math.min(520, w*h/2600); i++) {
    const x = random()*w, y = random()*h, radius = .22 + random()*.72;
    ctx.fillStyle = "rgba(218,233,238," + (.18 + random()*.62) + ")";
    ctx.beginPath(); ctx.arc(x,y,radius,0,Math.PI*2); ctx.fill();
  }
}
function startStudio(destination) {
  creditReturn = destination;
  showScreen("studio");
  const credit = screens.studio.querySelector(".studio-credit");
  function card(line, title, studio = false) {
    credit.dataset.card = studio ? "studio" : "author";
    get("studio-line").textContent = line;
    get("studio-name").textContent = title;
    if (studio) {
      const suffix = document.createElement("small");
      suffix.textContent = "kingdoms Games";
      get("studio-name").append(" ", suffix);
    }
    if (!reduced.checked) credit.animate?.([{opacity:0},{opacity:1}], {duration:600,easing:"ease-out"});
  }
  drawStars();
  card("Présente", "Darknigthmare", true);
  studioTimers = [
    setTimeout(() => card("A fan game by", "Darknigthmare"), 3000),
    setTimeout(finishStudio, 5600)
  ];
}
function finishStudio() {
  try { sessionStorage.setItem("as-studio-seen","1"); } catch {}
  showScreen(creditReturn);
}
get("studio-skip").onclick = finishStudio;
addEventListener("resize",drawStars);
get("title-enter").onclick = () => { showScreen("menu"); playInterfaceCue("confirm"); };
get("main-missions").onclick = () => { showScreen("operations"); selectMission(selected); playInterfaceCue("radio"); };
get("main-back").onclick = () => showScreen("title");
get("mission-back").onclick = () => showScreen("menu", get("main-missions"));
get("main-settings").onclick = () => { settings.showModal(); playInterfaceCue("confirm"); };
get("main-map").onclick = () => { get("theatres").showModal(); playInterfaceCue("radio"); };
get("main-credits").onclick = () => get("credits").showModal();
get("credit-replay").onclick = () => { get("credits").close(); startStudio("menu"); };
bindFullscreen(get("settings-fullscreen"));
bindFullscreen(get("main-fullscreen"));

function back() {
  if (activeScreen === screens.operations) showScreen("menu",get("main-missions"));
  else if (activeScreen === screens.menu) showScreen("title");
  else if (activeScreen === screens.studio) finishStudio();
}
document.addEventListener("keydown", event => {
  if (event.defaultPrevented || document.querySelector("dialog[open]") || activeScreen.inert) return;
  const key = event.key;
  if (key === "Escape") { event.preventDefault(); if (!event.repeat) back(); return; }
  if ((activeScreen === screens.studio || activeScreen === screens.title) && ["Enter"," "].includes(key)) {
    event.preventDefault();
    if (!event.repeat) (activeScreen === screens.studio ? get("studio-skip") : get("title-enter")).click();
  } else if (activeScreen === screens.menu && ["ArrowDown","ArrowUp","Home","End"].includes(key)) {
    event.preventDefault();
    const items = [...document.querySelectorAll("[data-cover]")];
    let index = items.indexOf(document.activeElement);
    if (key === "Home") index = 0;
    else if (key === "End") index = items.length-1;
    else index = (index + (key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[index].focus();
  }
});
// The offline navigation listener attaches saved preferences to these URLs
// during capture. Follow the final href after mission briefings have had a say.
document.addEventListener("click", event => {
  const link = event.target.closest?.("a[href]");
  if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !document.fullscreenElement) return;
  event.preventDefault();
  setFieldAmbience(null);
  launchFromMenu(link.href);
});
let seen = false;
try { seen = sessionStorage.getItem("as-studio-seen") === "1"; } catch {}
if (new URLSearchParams(location.search).get("menu") === "1") showScreen("menu");
else if (seen) showScreen("title");
else startStudio("title");
