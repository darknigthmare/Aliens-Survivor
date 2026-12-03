import { isEnemyConcealed } from "./core.mjs";

const TRACKER = "weapon_motion_tracker";

export function loadTrackerViewer() {
  const image = new Image();
  image.src = new URL("../assets/equipment/weapon_motion_tracker/aliens_1986/viewer/front_000.png", import.meta.url);
  return image;
}

export function hasTracker(run) {
  return run.weaponId === TRACKER || run.supportWeapons.some(slot => slot.weaponId === TRACKER);
}

function ring(ctx, x, y, radius, color, fill = false) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  if (fill) {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

export function drawRadar(ctx, run, viewer) {
  const framed = hasTracker(run) && viewer.complete && viewer.naturalWidth > 0;
  const active = run.tick < run.radarUntil;
  const x = ctx.canvas.width - 82, y = 82;
  ctx.save();
  if (framed) {
    // The optics sit in the central 58% of the registered 512 px front view.
    ctx.drawImage(viewer, x - 78, y - 78, 156, 156);
  }
  ctx.translate(framed ? x : ctx.canvas.width - 76, framed ? y : 76);
  if (framed) {
    ctx.scale(0.70, 0.70);
  } else {
    ring(ctx, 0, 0, 61, "#091715e6", true);
    ring(ctx, 0, 0, 61, "#537a69");
  }
  const grid = framed ? "#516d87" : "#244d3e";
  ring(ctx, 0, 0, 40, grid);
  ring(ctx, 0, 0, 20, grid);
  ring(ctx, 0, 0, 3, "#dcebd8", true);
  const angle = run.tick / 45;
  ctx.strokeStyle = framed ? (active ? "#a5dbec" : "#7397a9") : "#66ac85";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(60 * Math.cos(angle), 60 * Math.sin(angle));
  ctx.stroke();

  const scale = active && run.radarRange>0 ? run.radarRange / 59 : 10;
  for (const enemy of run.enemies) {
    const dx = (enemy.x - run.p.x) / scale, dy = (enemy.y - run.p.y) / scale;
    if (Math.hypot(dx, dy) >= 59 || isEnemyConcealed(run, enemy)) continue;
    const tint = enemy.type === "elite" ? "#ff997a" : framed ? "#c1ecfd" : "#9ecf9b";
    ring(ctx, dx, dy, framed ? 2.7 : 2, tint, true);
  }
  ctx.restore();
}
