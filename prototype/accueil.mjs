import {playInterfaceCue, refreshFieldSettings, setFieldAmbience} from "./field-audio.mjs";
import {decodeWorld} from "./world-engine.mjs";
import {SAVE_KEY,savedContractState} from "./save.mjs";
import {renaissance} from "./world-renaissance.mjs";
import {auriga} from "./world-auriga.mjs";
import {prometheus} from "./world-prometheus.mjs";
import {sampleGamepad} from "./gamepad.mjs";
import {hadley} from "./world-hadley.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";

prepareOfflineNavigation();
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
  get("mission-place").textContent = op.area;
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
    write(operations[selected].introKey, "1");
    location.assign(deploy.href);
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
intro.addEventListener("close", () => { suspendClock(); setFieldAmbience(null); });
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
  deploy.querySelector("span").textContent = !run ? operations[selected].action :
    run !== "playing" ? "Revoir le bilan de mission" :
    operations[selected].contract ? "Reprendre le contrat" : "Reprendre l’expédition";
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
deploy.addEventListener("click", event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (existingRun() || read(operations[selected].introKey) === "1") return;
  event.preventDefault();
  startIntro(true);
});

// Reuse the contracts' edge detection so a held button never skips a second plan.
let previousPad, polling = false;
function pollMenu() {
  const pad = [...(navigator.getGamepads?.() || [])].find(Boolean);
  if (!pad) { previousPad = null; polling = false; return; }
  const sample = sampleGamepad(pad, previousPad);
  previousPad = sample;
  if (document.hasFocus() && !document.hidden && sample.edges.size) {
    const modal = document.querySelector("dialog[open]");
    const root = modal || document.querySelector(".command");
    const items = [...root.querySelectorAll("button, a[href], input")].filter(el => !el.disabled && !el.hidden);
    const current = document.activeElement;
    const {edges} = sample;
    const horizontal = Number(edges.has("right")) - Number(edges.has("left"));
    const vertical = Number(edges.has("down")) - Number(edges.has("up"));
    if (current === volume && horizontal) {
      if (horizontal > 0) volume.stepUp(); else volume.stepDown();
      volume.dispatchEvent(new Event("input"));
    } else if (vertical || horizontal) {
      const index = items.indexOf(current);
      const dest = index < 0 ? (modal ? items[0] : deploy) : items[(index + (vertical || horizontal) + items.length) % items.length];
      dest?.focus();
    } else if (edges.has("door") && modal) modal.close();
    else if (edges.has("confirm")) (items.includes(current) ? current : modal ? items[0] : deploy)?.click();
  }
  requestAnimationFrame(pollMenu);
}
function startPad() {
  if (!polling) { polling = true; requestAnimationFrame(pollMenu); }
}
addEventListener("gamepadconnected", startPad);
addEventListener("blur", () => { previousPad = null; });
startPad();
