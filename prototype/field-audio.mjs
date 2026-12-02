// Offsets are in source samples, independent of the device's AudioContext rate.
// This original 24 kHz mono bank is addressed in seconds after decoding.
export const FIELD_CUES = Object.freeze({
  pulse:[0,6720], smartgun:[7152,7200], pistol:[14784,6000], sentry:[21216,7920],
  cannon:[29568,12480], fire:[42480,12480], reload:[55392,13920], metal:[69744,7200],
  acid:[77376,12000], door:[89808,18960], tracker:[109200,9600], alarm:[119232,18720],
  confirm:[138384,6480], radio:[145296,12720], power:[158448,19920], extract:[178800,21600],
  blast:[200832,18480], leap:[219744,8640], step:[228816,5040], wind:[234288,96000],
  duct:[330720,96000], warrior:[427152,15600], gravel:[443184,5760]
});
const sampleRate = 24000;
const voices = new Set(), lastCue = new Map();
let context, master, bank, loading, ambient, ambientName, requestedBed;
let volume = .65, reduced = false, nextSettings = -Infinity;
let initialized = false;

export function refreshFieldSettings(force = false) {
  const now = performance.now();
  if (force || now >= nextSettings) {
    nextSettings = now + 250;
    let storedVolume, fx;
    try { storedVolume = localStorage.getItem("as-volume"); fx = localStorage.getItem("as-reduced-fx"); } catch {}
    const n = storedVolume == null || storedVolume === "" ? .65 : Number(storedVolume);
    volume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : .65;
    reduced = fx === "1" || (fx !== "0" && !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
    if (master) master.gain.setTargetAtTime(volume * .85, context.currentTime, .022);
  }
  return reduced;
}
function endBed() {
  if (ambient) { ambient.stop(); ambient.disconnect(); ambient = null; }
  ambientName = undefined;
}
function syncBed() {
  if (!bank || !context || context.state !== "running" || document.hidden || !document.hasFocus()) return;
  if (ambientName === requestedBed) return;
  endBed();
  if (!requestedBed) return;
  const [start, length] = FIELD_CUES[requestedBed];
  const src = context.createBufferSource(), gain = context.createGain();
  src.buffer = bank; src.loop = true;
  src.loopStart = start / sampleRate; src.loopEnd = (start + length) / sampleRate;
  gain.gain.value = .18; src.connect(gain); gain.connect(master);
  src.onended = () => gain.disconnect();
  src.start(0, src.loopStart); ambient = src; ambientName = requestedBed;
}
export function setFieldAmbience(name) {
  requestedBed = name === "duct" || name === "wind" ? name : null;
  syncBed();
}
function unlock() {
  const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!Ctx || document.hidden) return Promise.resolve();
  if (!context) {
    try { context = new Ctx(); } catch { return Promise.resolve(); }
    master = context.createGain(); master.connect(context.destination);
    refreshFieldSettings(true);
  }
  const resume = context.state === "running" ? Promise.resolve() : context.resume().catch(() => {});
  if (!loading && !bank) {
    loading = fetch(new URL("../assets/audio/field-console.wav", import.meta.url))
      .then(response => {
        if (!response.ok) throw new Error("audio");
        return response.arrayBuffer();
      })
      .then(data => context.decodeAudioData(data))
      .then(audio => { bank = audio; })
      .catch(() => {}).finally(() => { loading = null; });
  }
  return Promise.all([resume, loading]).then(syncBed);
}
function quiet() {
  endBed();
  for (const source of voices) source.stop();
  if (context?.state === "running") context.suspend().catch(() => {});
}
export function prepareFieldAudio() {
  if (initialized) return;
  initialized = true; refreshFieldSettings(true);
  for (const event of ["pointerdown","keydown"]) addEventListener(event,unlock,{capture:true,passive:true});
  addEventListener("blur",quiet);
  addEventListener("pagehide",quiet);
  addEventListener("visibilitychange",() => { if (document.hidden) quiet(); });
  addEventListener("storage",() => refreshFieldSettings(true));
}
export function playFieldSound(name, pan = 0, strength = 1) {
  if (!bank || !FIELD_CUES[name] || context.state !== "running" || document.hidden || !volume || strength < .025) return;
  const now = context.currentTime;
  const minGap = name === "acid" ? .085 : (name === "step" || name === "gravel") ? .15 : .028;
  if (now - (lastCue.get(name) ?? -Infinity) < minGap || voices.size >= 16) return;
  lastCue.set(name, now);
  const [offset, length] = FIELD_CUES[name], src = context.createBufferSource(), gain = context.createGain();
  src.buffer = bank; gain.gain.value = Math.min(1,strength);
  const stereo = context.createStereoPanner?.();
  src.connect(gain);
  if (stereo) { stereo.pan.value = Math.max(-.9, Math.min(.9, pan)); gain.connect(stereo); stereo.connect(master); }
  else gain.connect(master);
  voices.add(src);
  src.onended = () => { voices.delete(src); src.disconnect(); gain.disconnect(); stereo?.disconnect(); };
  src.start(now, offset / sampleRate, length / sampleRate);
}
export function playInterfaceCue(name) {
  prepareFieldAudio();
  const when = performance.now();
  unlock().then(() => { if (performance.now() - when < 900) playFieldSound(name); });
}
