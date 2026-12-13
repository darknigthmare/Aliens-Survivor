import {loadRainSprites} from "./rain.mjs";
import {WEAPON_DEFS, marineAimsAtTarget} from "./core.mjs";
import {drawIndividualHero} from "./individual-sprites-v145.mjs";

export function loadMarineSprites() {
  const legs = {}, torso = {};
  for (const pose of ["idle","walk_0","walk_1","walk_2","walk_3","walk_4","walk_5","walk_6","walk_7"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/colonial_marine_original/aliens_1986/layers/legs/${pose}.png`, import.meta.url);
    legs[pose] = image;
  }
  for (const pose of ["unarmed","m41a","m41a_fire","m56","m56_fire","m240","m240_brace","tracker_read","tracker_scan","service_pistol","service_pistol_fire"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/colonial_marine_original/aliens_1986/layers/torso/${pose}.png`, import.meta.url);
    torso[pose] = image;
  }
  const crew = {};
  for (const id of ["jenette_vasquez","mark_drake"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/smartgun_crew/${id}.png`, import.meta.url);
    crew[id] = image;
  }
  for (const frame of ["dwayne_hicks_m41a","dwayne_hicks_m41a_fire","william_hudson_tracker_read","william_hudson_tracker_scan"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/colonial_crew/${frame}.png`, import.meta.url);
    crew[frame] = image;
  }
  for (const pose of ["idle","walk_0","walk_1","walk_2","walk_3","walk_4","walk_5","walk_6","walk_7","m240","m240_brace"]) {
    const image = new Image();
    image.src = new URL(`../assets/characters/ripley_hive_rescue/${pose}.png`, import.meta.url);
    crew["ellen_ripley_" + pose] = image;
  }
  for (const [pose,image] of Object.entries(loadRainSprites())) crew["rain_carradine_"+pose]=image;
  return {legs, torso, crew};
}

const signedAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
const maxTwist = Math.PI * 0.42;

export function marineTorsoPose(run) {
  const {p, weaponId} = run;
  const ticksSinceShot = p.marineLastShot < 0 ? Infinity : run.tick - p.marineLastShot;
  if (weaponId === "weapon_motion_tracker") {
    return p.cooldown > WEAPON_DEFS.weapon_motion_tracker.interval - 30 ? "tracker_scan" : "tracker_read";
  }
  if (weaponId === "weapon_f44aa") {
    if (p.reload>0 && ticksSinceShot>=4) return "f44aa_reload";
    return ticksSinceShot<4 ? "f44aa_fire" : "f44aa";
  }
  if (weaponId === "weapon_m41a") return ticksSinceShot < 4 ? "m41a_fire" : "m41a";
  if (weaponId === "weapon_m56") return ticksSinceShot < 4 ? "m56_fire" : "m56";
  if (weaponId === "weapon_m240") return ticksSinceShot < 7 ? "m240_brace" : "m240";
  if (weaponId === "weapon_pistol") return ticksSinceShot < 5 ? "service_pistol_fire" : "service_pistol";
  return "unarmed";
}

export function marineLayers(run) {
  const {p} = run;
  const walking = p.marineLastStep === run.tick;
  const torso = marineTorsoPose(run);
  const twist = signedAngle(p.marineTravelHeading - p.marineHeading);
  // A target behind the Marine calls for a reverse gait, keeping both knees and belt under the chest.
  const backpedal = Math.abs(twist) > Math.PI * 0.6;
  const hipOffset = backpedal ? signedAngle(twist + Math.PI) : twist;
  const legAngle = p.marineHeading + Math.max(-maxTwist, Math.min(maxTwist, hipOffset));
  const frame = Math.floor(p.marineStride / 5);
  const phase = backpedal ? (8 - frame) % 8 : frame;
  const sighted = p.cooldown > 0 && marineAimsAtTarget(run.weaponId);
  const counterSwing = walking && !sighted ? 0.045 * Math.sin(phase * Math.PI / 4) : 0;
  return {legs: walking ? "walk_" + phase : "idle", torso, legAngle, torsoAngle:p.marineHeading + counterSwing};
}

export function marineTorsoCellSize(pose) {
  return pose === "m56" || pose === "m56_fire" ? 72 : 56;
}

export function marineLegImage(sprites, pose, crewId) {
  return sprites.crew?.[crewId + "_" + pose] ?? sprites.legs[pose];
}

export function marineTorsoImage(sprites, pose, crewId) {
  if ((pose === "m56" || pose === "m56_fire") && sprites.crew?.[crewId]) return sprites.crew[crewId];
  return sprites.crew?.[crewId + "_" + pose] ?? sprites.torso[pose];
}

export function crewRecoil(run) {
  if (!run.crewId || run.crewId === "marine" || run.weaponId !== "weapon_m56" || run.p.marineLastShot < 0) return 0;
  const age = run.tick - run.p.marineLastShot;
  return age >= 0 && age < 4 ? [1.3, 0.95, 0.55, 0.2][age] : 0;
}

function drawLayer(ctx, image, angle, side, recoil=0) {
  ctx.save();
  ctx.rotate(angle);
  ctx.drawImage(image,-side/2-recoil,-side/2,side,side);
  ctx.restore();
}

export function drawMarine(ctx, run, sprites) {
  const {p} = run;
  ctx.save();
  if (p.invuln && run.tick % 6 < 3) ctx.globalAlpha *= 0.55;
  const individual = drawIndividualHero(ctx,run);
  ctx.restore();
  if (individual) return;
  const pose = marineLayers(run);
  const legs = marineLegImage(sprites,pose.legs,run.crewId);
  const torso = marineTorsoImage(sprites,pose.torso,run.crewId);
  ctx.save();
  ctx.translate(p.x,p.y);
  if (p.invuln && run.tick % 6 < 3) ctx.globalAlpha = 0.55;
  if (legs.complete && legs.naturalWidth && torso.complete && torso.naturalWidth) {
    drawLayer(ctx, legs, pose.legAngle, 56);
    drawLayer(ctx, torso, pose.torsoAngle, marineTorsoCellSize(pose.torso), crewRecoil(run));
  } else {
    ctx.beginPath();
    ctx.arc(0,0,p.r,0,2*Math.PI);
    ctx.fillStyle = "#74adbc";
    ctx.fill();
    ctx.strokeStyle = "#d9eff1";
    ctx.stroke();
  }
  ctx.restore();
}
