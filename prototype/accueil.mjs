import {playInterfaceCue, refreshFieldSettings, setFieldAmbience} from "./field-audio.mjs";
import {decodeWorld} from "./world-engine.mjs";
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

const shots = [
  {place:"UD-4L  /  Approche", title:"Dernier appel", line:"« Hadley’s Hope, ici la navette. Demande d’autorisation d’atterrir. »", sound:"radio", bed:"duct"},
  {place:"LV-426  /  Périmètre nord-ouest", title:"Silence au sol", line:"La balise de piste émet encore. Du poste de contrôle, aucune réponse.", sound:"radio", bed:"wind"},
  {place:"Bloc E  /  Opérations", title:"Rétablir le contact", line:"« Rejoignez la maintenance. Remettez le circuit en ligne, puis tenez Opérations jusqu’à la fin de la transmission. »", sound:"power", bed:"duct"}
];
const duration = 7200;
let shot = 0, timer = 0, startedAt = 0, remaining = duration, paused = false, deploying = false;
const stills = [...document.querySelectorAll("[data-shot]")];
const steps = shots.map((scene, i) => {
  const button = document.createElement("button");
  button.className = "timeline-step";
  button.setAttribute("aria-label", "Plan " + (i + 1) + " · " + scene.title);
  button.onclick = () => showShot(i);
  get("timeline").append(button);
  return button;
});

function suspendClock() {
  if (timer) { clearTimeout(timer); timer = 0; remaining = Math.max(0, remaining - (performance.now() - startedAt)); }
}
function runClock() {
  suspendClock();
  if (!intro.open || document.hidden || paused) return;
  startedAt = performance.now();
  timer = setTimeout(advance, remaining);
}
function showShot(index) {
  suspendClock();
  shot = index;
  remaining = duration;
  const scene = shots[shot];
  stills.forEach((image, i) => image.classList.toggle("active", i === shot));
  steps.forEach((button, i) => button.setAttribute("aria-current", String(i === shot)));
  get("shot-place").textContent = scene.place;
  get("shot-title").textContent = scene.title;
  get("shot-line").textContent = scene.line;
  get("advance").textContent = shot < shots.length - 1 ? "Plan suivant" : deploying ? "Déployer" : "Terminer";
  if (!paused) { setFieldAmbience(scene.bed); playInterfaceCue(scene.sound); }
  runClock();
}
function finish() {
  suspendClock();
  setFieldAmbience(null);
  intro.close();
  if (deploying) {
    write("as-intro-hadley-v1", "1");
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
  intro.showModal();
  showShot(0);
}
get("hold").onclick = () => {
  paused = !paused;
  document.querySelector(".cinema").classList.toggle("paused", paused);
  get("hold").textContent = paused ? "Lecture" : "Pause";
  setFieldAmbience(paused ? null : shots[shot].bed);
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
  const run = decodeWorld(read("aliens-survivor-expedition-1-hadley"), hadley);
  if(run && (run.result!=="playing" || run.tick>0))return run.result;
  const offline=location.protocol==="file:"?read("as-offline-hadley-result"):null;
  return ["playing","lost","complete"].includes(offline)?offline:null;
}
function setDeployLabel() {
  const run=existingRun();
  deploy.querySelector("span").textContent = !run ? "Partir en expédition" :
    run==="playing" ? "Reprendre l’expédition" : "Revoir le bilan de mission";
}
setDeployLabel();
addEventListener("pageshow", setDeployLabel);
deploy.addEventListener("click", event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (existingRun() || read("as-intro-hadley-v1") === "1") return;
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
    const items = [...root.querySelectorAll("button, a[href], input")].filter(el => !el.disabled);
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
