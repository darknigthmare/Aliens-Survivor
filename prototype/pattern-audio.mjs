// Sons et effets procéduraux par motif de tir des armes de la franchise (prototype v1.26, BL-COH-39).
// PROTOTYPE : synthèse WebAudio (oscillateurs, bruit filtré, enveloppes) et tracés Canvas écrits en
// code. Aucun échantillon importé, aucune reproduction d'un son de film : ce sont des repères de
// lecture (ORI), à remplacer par un design sonore validé (bible 10).
import {fieldSynthBus} from "./field-audio.mjs";

export const PATTERN_CUES = Object.freeze(["spread", "pierce", "burst", "rocket", "cone", "melee", "zone"]);
export const patternCue = pattern => PATTERN_CUES.includes(pattern) ? "pat_" + pattern : null;

// Recette de chaque motif : bruit (filtre, durée), tonalité (forme, fréquences, durée), gain.
export const PATTERN_RECIPES = Object.freeze({
  spread: {noise: {type: "lowpass", freq: 1800, q: .7, dur: .16}, tone: {wave: "square", from: 140, to: 60, dur: .09}, gain: .55, gap: .09},
  pierce: {noise: {type: "highpass", freq: 2600, q: 1.2, dur: .07}, tone: {wave: "sawtooth", from: 1400, to: 420, dur: .1}, gain: .45, gap: .06},
  burst: {noise: {type: "bandpass", freq: 1200, q: 1.5, dur: .05}, tone: {wave: "square", from: 220, to: 160, dur: .04}, gain: .4, gap: .035},
  rocket: {noise: {type: "lowpass", freq: 700, q: .5, dur: .45}, tone: {wave: "sawtooth", from: 90, to: 260, dur: .35}, gain: .6, gap: .2},
  cone: {noise: {type: "bandpass", freq: 520, q: .6, dur: .28}, tone: null, gain: .5, gap: .12},
  melee: {noise: {type: "highpass", freq: 3500, q: 3, dur: .12}, tone: {wave: "square", from: 60, to: 60, dur: .12, crackle: true}, gain: .4, gap: .1},
  zone: {noise: {type: "lowpass", freq: 380, q: .9, dur: .5}, tone: {wave: "sine", from: 70, to: 45, dur: .4}, gain: .5, gap: .25}
});

const last = new Map();
let noiseBuffer;
function noise(context) {
  if (noiseBuffer?.sampleRate === context.sampleRate) return noiseBuffer;
  noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * .6), context.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let x = 0x9e3779b9;
  for (let i = 0; i < data.length; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; data[i] = x / 2 ** 31 - 1; }
  return noiseBuffer;
}

export function playPatternSound(pattern, pan = 0, strength = 1) {
  const recipe = PATTERN_RECIPES[pattern], out = fieldSynthBus();
  if (!recipe || !out || strength < .025) return false;
  const {context, bus} = out, now = context.currentTime;
  if (now - (last.get(pattern) ?? -Infinity) < recipe.gap) return false;
  last.set(pattern, now);
  const master = context.createGain(), stereo = context.createStereoPanner?.();
  master.gain.value = Math.min(1, strength) * recipe.gain;
  if (stereo) { stereo.pan.value = Math.max(-.9, Math.min(.9, pan)); master.connect(stereo); stereo.connect(bus); } else master.connect(bus);
  const nodes = [master, stereo].filter(Boolean);
  let end = now;
  if (recipe.noise) {
    const n = recipe.noise, src = context.createBufferSource(), filter = context.createBiquadFilter(), env = context.createGain();
    src.buffer = noise(context); filter.type = n.type; filter.frequency.value = n.freq; filter.Q.value = n.q;
    env.gain.setValueAtTime(1, now); env.gain.exponentialRampToValueAtTime(.001, now + n.dur);
    src.connect(filter); filter.connect(env); env.connect(master);
    src.start(now, Math.random() * .1, n.dur + .02); nodes.push(src, filter, env); end = Math.max(end, now + n.dur);
  }
  if (recipe.tone) {
    const t = recipe.tone, osc = context.createOscillator(), env = context.createGain();
    osc.type = t.wave; osc.frequency.setValueAtTime(t.from, now); osc.frequency.exponentialRampToValueAtTime(t.to, now + t.dur);
    env.gain.setValueAtTime(.6, now); env.gain.exponentialRampToValueAtTime(.001, now + t.dur);
    if (t.crackle) for (let k = 0; k < 4; k++) env.gain.setValueAtTime(k % 2 ? .1 : .6, now + k * t.dur / 5);
    osc.connect(env); env.connect(master); osc.start(now); osc.stop(now + t.dur + .02); nodes.push(osc, env); end = Math.max(end, now + t.dur);
  }
  setTimeout(() => nodes.forEach(n => n.disconnect()), (end - now) * 1000 + 120);
  return true;
}

// Effets Canvas (repère local : origine au tireur, axe x vers la cible). `t` va de 0 à 1.
export const PATTERN_TICKS = Object.freeze({spread: 9, pierce: 8, burst: 6, rocket: 14, cone: 16, melee: 10, zone: 22});
export function drawPatternCue(ctx, pattern, t, reduced, seed = 0) {
  const a = 1 - t;
  switch (pattern) {
    case "spread":
      ctx.strokeStyle = `rgba(255,214,140,${a})`; ctx.lineWidth = 2;
      for (const d of [-.35, -.17, 0, .17, .35]) { ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18 + Math.cos(d) * 40 * (.4 + t), Math.sin(d) * 40 * (.4 + t)); ctx.stroke(); }
      break;
    case "pierce":
      ctx.strokeStyle = `rgba(200,240,255,${a})`; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(18 + 120 * Math.min(1, t * 2), 0); ctx.stroke();
      break;
    case "burst":
      ctx.fillStyle = `rgba(255,230,160,${a})`;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(22 + k * 6, 0, 4 - k, 0, Math.PI * 2); ctx.fill(); }
      break;
    case "rocket":
      ctx.fillStyle = `rgba(210,210,210,${a * .6})`;
      for (let k = 0; k < (reduced ? 2 : 5); k++) { ctx.beginPath(); ctx.arc(-6 - k * 7, Math.sin(seed + k) * 3, 4 + k * 1.5 + t * 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = `rgba(255,170,70,${a})`; ctx.beginPath(); ctx.arc(20, 0, 6, 0, Math.PI * 2); ctx.fill();
      break;
    case "cone": {
      const len = 50 + 70 * t;
      const g = ctx.createLinearGradient(14, 0, 14 + len, 0);
      g.addColorStop(0, `rgba(255,240,170,${a})`); g.addColorStop(.5, `rgba(255,140,40,${a * .8})`); g.addColorStop(1, "rgba(120,40,10,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14 + len, -len * .35); ctx.lineTo(14 + len, len * .35); ctx.closePath(); ctx.fill();
      break;
    }
    case "melee":
      ctx.strokeStyle = `rgba(150,200,255,${a})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, 0);
      for (let k = 1; k <= 5; k++) ctx.lineTo(14 + k * 7, ((seed * 7 + k * 13) % 9) - 4);
      ctx.stroke();
      break;
    case "zone":
      ctx.strokeStyle = `rgba(255,120,40,${a})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(30, 0, 8 + 22 * t, 0, Math.PI * 2); ctx.stroke();
      if (!reduced) { ctx.fillStyle = `rgba(255,90,20,${a * .35})`; ctx.fill(); }
      break;
  }
}
