import {ARCHIVE_REMAINS,WARRIOR,RANGED_SHOT_COOLDOWN,SPITTER_STRIDE} from "./core.mjs";
import {drawClawWarning} from "./warrior.mjs";

export function loadOutpostContacts() {
  const sprites={};
  for (const pose of ["stalk_a","stalk_b","claw_ready","claw_strike","collapse","grounded"]) {
    const image=new Image();
    image.src=new URL(`../assets/enemies/xeno_drone_generic/archives/${pose}.png`,import.meta.url);
    sprites[pose]=image;
  }
  for (const pose of ["arming","armed"]) {
    const image=new Image();
    image.src=new URL(`../assets/equipment/outpost_mine/${pose}.png`,import.meta.url);
    sprites[pose]=image;
  }
  for (const pose of ["security_stride","security_pass","security_aim","security_fire"]) {
    const image=new Image();
    image.src=new URL(`../assets/enemies/security_synth/outpost/${pose}.png`,import.meta.url);
    sprites[pose]=image;
  }
  return sprites;
}

export function archiveDronePose(motion) {
  if (motion.phase==="windup") return "claw_ready";
  if (motion.phase==="recover" && motion.remaining>WARRIOR.recoverTicks-WARRIOR.impactTicks) return "claw_strike";
  return motion.stride<WARRIOR.strideLength/2 ? "stalk_a" : "stalk_b";
}

export function drawArchiveDrone(ctx,e,sprites) {
  const pose=archiveDronePose(e.motion),image=sprites[pose];
  ctx.save();
  ctx.translate(e.x,e.y);
  drawClawWarning(ctx,e.motion,pose==="claw_strike");
  if (image.complete && image.naturalWidth) {
    // Keep the feet grounded on the oblique camera; the actual claw sector follows the exact aim.
    const side=Math.cos(e.motion.heading)>=0?1:-1;
    ctx.scale(side,1);
    ctx.rotate(.28*Math.sin(e.motion.heading));
    const size=72;
    ctx.drawImage(image,-size*254/512,-size*398/512,size,size);
  } else {
    ctx.beginPath();ctx.arc(0,0,e.r,0,2*Math.PI);
    ctx.fillStyle="#40545a";ctx.fill();
  }
  ctx.restore();
}

export function drawArchiveRemains(ctx,bodies,tick,sprites,reduced) {
  for (const body of bodies) {
    const age=tick-body.at;
    if (age<0 || age>=ARCHIVE_REMAINS.lifetime) continue;
    const frame=(!reduced && age<ARCHIVE_REMAINS.collapse) ? sprites.collapse : sprites.grounded;
    if (!frame.complete || !frame.naturalWidth) continue;
    ctx.save();ctx.translate(body.x,body.y);
    ctx.scale(Math.cos(body.heading)>=0?1:-1,1);
    ctx.rotate(.28*Math.sin(body.heading));
    ctx.globalAlpha*=Math.min(1,(ARCHIVE_REMAINS.lifetime-age)/60);
    const size=72;
    ctx.drawImage(frame,-size*320/512,-size*398/512,size*640/512,size);
    ctx.restore();
  }
}

export function drawOutpostMine(ctx,mine,tick,sprites) {
  const ready=tick>=mine.armAt,image=ready?sprites.armed:sprites.arming;
  if (image.complete && image.naturalWidth) {
    ctx.drawImage(image,mine.x-11,mine.y-11,22,22);
  } else {
    ctx.beginPath();ctx.arc(mine.x,mine.y,8,0,2*Math.PI);
    ctx.fillStyle=ready?"#aebc69":"#5a6354";ctx.fill();
  }
}


export function securitySynthPose(enemy,tick) {
  if ((enemy.stunUntil??0)>tick) return "security_pass";
  if (enemy.windup>0) return "security_aim";
  if (enemy.spitReady>0 && tick-enemy.spitReady+RANGED_SHOT_COOLDOWN<7) return "security_fire";
  if (enemy.motion.lastStep<tick-1) return "security_aim";
  return enemy.motion.stride<SPITTER_STRIDE/2 ? "security_stride" : "security_pass";
}

export function drawSecuritySynth(ctx,enemy,tick,sprites) {
  const pose=securitySynthPose(enemy,tick),image=sprites[pose];
  const heading=enemy.windup>0 || pose==="security_fire" ? enemy.aimAngle : enemy.motion.heading;
  ctx.save();
  ctx.translate(enemy.x,enemy.y);
  ctx.scale(Math.cos(heading)>=0?1:-1,1);
  if (image.complete && image.naturalWidth) {
    const size=56;
    ctx.drawImage(image,-size/2,-size*450/512,size,size);
  } else {
    ctx.beginPath();ctx.arc(0,0,enemy.r,0,2*Math.PI);
    ctx.fillStyle="#718c99";ctx.fill();
  }
  ctx.restore();
}
