import { EGG_HATCH_TICKS, HUGGER_MOTION } from "./core.mjs";

// Ticks of proximity are stored by the simulation, including while the player backs away.
const OPEN_AT = EGG_HATCH_TICKS - 30;
export function eggPose(hatch) {
  if (hatch >= EGG_HATCH_TICKS - 10) return "emergence";
  if (hatch >= EGG_HATCH_TICKS - 20) return "finger_peek";
  if (hatch >= OPEN_AT) return "open";
  if (hatch >= 40) return "petal_roll";
  if (hatch >= 35) return "chamber_reveal";
  if (hatch >= 30) return "lip_lift";
  return hatch >= 25 ? "opening" : "closed";
}
export function loadEggSprites() {
  const poses = {};
  for (const pose of ["closed", "opening", "lip_lift", "chamber_reveal", "petal_roll", "open", "finger_peek", "emergence"]) {
    const image = new Image();
    image.src = new URL(`../assets/enemies/xeno_ovomorph/aliens_1986/${pose}/fixed_000.png`, import.meta.url);
    poses[pose] = image;
  }
  return poses;
}
export function drawEgg(ctx, enemy, sprites) {
  const pose = eggPose(enemy.hatch);
  const image = sprites[pose];
  if (image.complete && image.naturalWidth > 0) {
    const size = enemy.r * 3.5;
    ctx.drawImage(image, enemy.x - size * 0.5, enemy.y - size * 0.90, size, size);
  } else {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, 2 * Math.PI);
    ctx.fillStyle = "#777d4a";
    ctx.fill();
    ctx.strokeStyle = "#a0adab";
    ctx.stroke();
  }
  if (enemy.hatch >= OPEN_AT) {
    // A shrinking outline survives missing art and remains visible at game scale.
    const remaining = Math.max(0, EGG_HATCH_TICKS - enemy.hatch) / (EGG_HATCH_TICKS - OPEN_AT);
    ctx.beginPath();
    ctx.ellipse(enemy.x, enemy.y, enemy.r + 2 + 6 * remaining, enemy.r * 0.65, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = "#e9c781";
    ctx.stroke();
  }
}


// The authored north-facing sprites share the same pivot on the thorax.
export function loadFacehuggerSprites() {
  const sprites = {};
  for (const pose of ["alert","crawl_a","crawl_b","coil","leap","landing","rise"]) {
    const image = new Image();
    image.src = new URL(`../assets/enemies/xeno_facehugger/aliens_1986/${pose}/north_000.png`, import.meta.url);
    sprites[pose] = image;
  }
  return sprites;
}
export function facehuggerPose(motion) {
  if (motion.phase === "crawl") return motion.stride < HUGGER_MOTION.strideTicks/2 ? "crawl_a" : "crawl_b";
  if (motion.phase === "recover") {
    return motion.remaining > HUGGER_MOTION.recover / 2 ? "landing" : "rise";
  }
  return motion.phase;
}
export function drawFacehugger(ctx, enemy, sprites) {
  const motion = enemy.motion;
  if (motion.phase === "coil") {
    // The chevron points along the committed jump even if the player moves.
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(motion.heading);
    ctx.strokeStyle = "#ffd798";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11,0); ctx.lineTo(32,0);
    ctx.moveTo(25,-4); ctx.lineTo(32,0); ctx.lineTo(25,4);
    ctx.stroke();
    ctx.restore();
  }
  const frame = sprites[facehuggerPose(motion)];
  const image = frame.complete && frame.naturalWidth > 0 ? frame : sprites.alert;
  if (image.complete && image.naturalWidth > 0) {
    // The extended tail leaves the thorax smaller in the packed leap frame.
    const size = enemy.r * 5 * (image === sprites.leap ? 1.19 : 1);
    const lift = motion.phase === "leap" ? 5 * Math.sin(Math.PI*motion.remaining/HUGGER_MOTION.leap) : 0;
    ctx.save();
    ctx.translate(enemy.x, enemy.y - lift);
    ctx.rotate(motion.heading + Math.PI/2);
    ctx.drawImage(image, -size * 0.50, -size * 0.36, size, size);
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.arc(enemy.x, enemy.y, enemy.r, 0, 2 * Math.PI);
    ctx.fillStyle = "#d7a97b";
    ctx.fill();
    ctx.strokeStyle = "#a0adab";
    ctx.stroke();
  }
}
