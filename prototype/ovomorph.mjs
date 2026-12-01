import { EGG_HATCH_TICKS } from "./core.mjs";

// These are three fixed views. Position is the ground contact used by simulation.
const OPEN_AT = EGG_HATCH_TICKS - 30;
export function eggPose(hatch) {
  if (hatch >= OPEN_AT) return "open";
  return hatch >= 25 ? "opening" : "closed";
}
export function loadEggSprites() {
  const poses = {};
  for (const pose of ["closed", "opening", "open"]) {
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
  if (pose === "open") {
    // A shrinking outline survives missing art and remains visible at game scale.
    const remaining = Math.max(0, EGG_HATCH_TICKS - enemy.hatch) / (EGG_HATCH_TICKS - OPEN_AT);
    ctx.beginPath();
    ctx.ellipse(enemy.x, enemy.y, enemy.r + 2 + 6 * remaining, enemy.r * 0.65, 0, 0, 2 * Math.PI);
    ctx.strokeStyle = "#e9c781";
    ctx.stroke();
  }
}


// Dorsal view, authored facing north. Heading is a rendering approximation
// derived from displacement, including turns around scenery and closed doors.
export function loadFacehuggerSprite() {
  const image = new Image();
  image.src = new URL("../assets/enemies/xeno_facehugger/aliens_1986/alert/north_000.png", import.meta.url);
  return image;
}
export function drawFacehugger(ctx, enemy, image, previous) {
  let angle = previous?.angle ?? 0;
  if (previous && (enemy.x !== previous.x || enemy.y !== previous.y)) {
    angle = Math.atan2(enemy.y - previous.y, enemy.x - previous.x) + Math.PI / 2;
  }
  if (image.complete && image.naturalWidth > 0) {
    const size = enemy.r * 5;
    ctx.save();
    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(angle);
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
  return {x: enemy.x, y: enemy.y, angle};
}
