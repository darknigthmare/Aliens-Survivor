import {RANGED_SHOT_COOLDOWN,SPITTER_STRIDE} from "./core.mjs";

const footfalls = ["contact_a","passing_a","contact_b","passing_b"];

export function loadSpitterSprites() {
  const sprites = {};
  for (const pose of ["alert","contact_a","passing_a","contact_b","passing_b","brace","release"]) {
    const image = new Image();
    image.src = new URL(`../assets/enemies/xeno_spitter/fireteam_elite/${pose}/west_000.png`, import.meta.url);
    sprites[pose] = image;
  }
  sprites.glob = new Image();
  sprites.glob.src = new URL("../assets/vfx/spitter_acid_glob/flight/west_000.png", import.meta.url);
  return sprites;
}

export function spitterPose(enemy,tick) {
  if (enemy.windup > 0) return "brace";
  const sinceSpit = tick - (enemy.spitReady - RANGED_SHOT_COOLDOWN);
  if (enemy.spitReady && sinceSpit >= 0 && sinceSpit < 7) return "release";
  if (enemy.motion.lastStep !== tick) return "alert";
  return footfalls[Math.floor(enemy.motion.stride * footfalls.length / SPITTER_STRIDE)];
}

export function drawSpitter(ctx,enemy,run,sprites) {
  const pose = spitterPose(enemy,run.tick);
  const image = sprites[pose];
  const heading = pose === "brace" || pose === "release" ? enemy.aimAngle :
    pose === "alert" ? Math.atan2(run.p.y - enemy.y,run.p.x - enemy.x) : enemy.motion.heading;
  ctx.save();
  ctx.translate(enemy.x,enemy.y);
  ctx.rotate(heading - Math.PI);
  if (image.complete && image.naturalWidth > 0) {
    ctx.drawImage(image,-32,-32,64,64);
  } else {
    ctx.fillStyle = "#758b41";
    ctx.beginPath();
    ctx.arc(0,0,enemy.r,0,2*Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

export function drawSpitterShot(ctx,shot,sprites) {
  ctx.save();
  ctx.translate(shot.x,shot.y);
  ctx.rotate(Math.atan2(shot.vy,shot.vx) - Math.PI);
  if (sprites.glob.complete && sprites.glob.naturalWidth > 0) {
    // The rounded leading bulb is centred on the existing physical projectile.
    ctx.drawImage(sprites.glob,-5,-8,16,16);
  } else {
    ctx.fillStyle = "#aacc57";
    ctx.beginPath();
    ctx.arc(0,0,4,0,2*Math.PI);
    ctx.fill();
  }
  ctx.restore();
}
