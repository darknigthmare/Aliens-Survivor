import {WEAPON_DEFS} from "./core.mjs";

export function loadMarineSprites() {
  const sprites = {};
  for (const pose of ["m41a_patrol_a","m41a_patrol_b","unarmed_patrol_a","unarmed_patrol_b",
    "m240_patrol_a","m240_patrol_b","m240_brace","tracker_patrol_a","tracker_passing_a",
    "tracker_patrol_b","tracker_passing_b","tracker_read","tracker_scan"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/colonial_marine_original/aliens_1986/${pose}/east_000.png`, import.meta.url);
    sprites[pose] = image;
  }
  return sprites;
}

const trackerWalk = ["tracker_patrol_a","tracker_passing_a","tracker_patrol_b","tracker_passing_b"];

export function marinePose(run) {
  const {p, weaponId} = run;
  const footfall = p.marineStride < 20 ? "a" : "b";
  if (weaponId === "weapon_motion_tracker") {
    if (p.marineLastStep === run.tick) return trackerWalk[Math.floor(p.marineStride / 10)];
    return p.cooldown > WEAPON_DEFS.weapon_motion_tracker.interval - 30 ? "tracker_scan" : "tracker_read";
  }
  if (weaponId === "weapon_m240") {
    if (p.cooldown > WEAPON_DEFS.weapon_m240.interval - 7) return "m240_brace";
    return "m240_patrol_" + footfall;
  }
  return (weaponId === "weapon_m41a" ? "m41a_patrol_" : "unarmed_patrol_") + footfall;
}

export function drawMarine(ctx, run, sprites) {
  const player = run.p;
  const image = sprites[marinePose(run)];
  ctx.save();
  ctx.translate(player.x,player.y);
  ctx.rotate(player.marineHeading);
  if (player.invuln && run.tick % 6 < 3) ctx.globalAlpha = 0.55;
  if (image.complete && image.naturalWidth) {
    // The M240 extends farther east. Its canvas includes extra room ahead of the body.
    const pivotX = run.weaponId === "weapon_m240" ? 236 / 512 : 0.5;
    ctx.drawImage(image,-56*pivotX,-28,56,56);
  } else {
    ctx.beginPath();
    ctx.arc(0,0,player.r,0,2*Math.PI);
    ctx.fillStyle = "#74adbc";
    ctx.fill();
    ctx.strokeStyle = "#d9eff1";
    ctx.stroke();
  }
  ctx.restore();
}
