import {WARRIOR,WARRIOR_REMAINS} from "./core.mjs";
import {drawWarriorSevered,drawWarriorImpact} from "./warrior-trauma-art.mjs";
import {drawWarriorReaction,warmWarriorReaction} from "./warrior-reactions.mjs";

export function loadWarriorRemainsSprites() {
  const sprites={views:{}};
  for (const pose of ["fall","collapse","grounded"]) {
    const image=new Image();
    image.src=new URL(`../assets/enemies/xeno_warrior/aliens_1986/remains/${pose}.png`,import.meta.url);
    sprites[pose]=image;
  }
  // Only death directions actually drawn fetch their frames. Legacy east
  // images remain available during decoding and on failed requests.
  for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"]){
    sprites.views[direction]={};
    for(const pose of ["fall","collapse","grounded"]){
      const image=new Image();
      image.dataset.poseSrc=new URL(`../assets/enemies/xeno_warrior/aliens_1986/remains/v146/${pose}/${direction}.png`,import.meta.url);
      sprites.views[direction][pose]=image;
    }
    for(const transition of ["tipping","buckling","landing","settling"]){
      const image=new Image();
      image.dataset.poseSrc=new URL(`../assets/enemies/xeno_warrior/aliens_1986/remains/v147/${transition}/${direction}.png`,import.meta.url);
      sprites.views[direction][transition]=image;
    }
  }
  return sprites;
}

export function warriorRemainsDirection(heading){
  const angle=Number.isFinite(heading)?heading%(2*Math.PI):0;
  const index=((Math.round(angle/(Math.PI/4))%8)+8)%8;
  return ["east","southeast","south","southwest","west","northwest","north","northeast"][index];
}

export function warriorRemainsPose(age,reduced=false) {
  if (reduced) return "grounded";
  return age<WARRIOR_REMAINS.fall ? "fall" : age<WARRIOR_REMAINS.collapse ? "collapse" : "grounded";
}

export const WARRIOR_DEATH_STAGES=Object.freeze(["fall","tipping","buckling","collapse","landing","settling","grounded"]);
export function warriorRemainsStage(age,reduced=false){
  if(reduced)return "grounded";
  if(age<WARRIOR_REMAINS.fall)return WARRIOR_DEATH_STAGES[Math.min(2,Math.floor(Math.max(0,age)*3/WARRIOR_REMAINS.fall))];
  if(age<WARRIOR_REMAINS.collapse)return WARRIOR_DEATH_STAGES[3+Math.min(2,Math.floor((age-WARRIOR_REMAINS.fall)*3/(WARRIOR_REMAINS.collapse-WARRIOR_REMAINS.fall)))];
  return "grounded";
}

export function drawWarriorRemains(ctx,bodies,tick,sprites,reduced=false) {
  for (const body of bodies) {
    const age=tick-body.at;
    if (age<0 || age>=WARRIOR_REMAINS.lifetime) continue;
    const pose=warriorRemainsPose(age,reduced),stage=warriorRemainsStage(age,reduced);
    if(body.sever&&drawWarriorSevered(ctx,body,age,stage,reduced))continue;
    const bank=sprites.views?.[warriorRemainsDirection(body.heading)],frame=bank?.[stage],keyframe=bank?.[pose];
    // Warm only the next pose of this heading, before its short interval.
    const next=reduced?null:bank?.[WARRIOR_DEATH_STAGES[WARRIOR_DEATH_STAGES.indexOf(stage)+1]];
    for(const image of [frame,keyframe,next])
      if(image?.dataset?.poseSrc&&!image.getAttribute("src"))image.src=image.dataset.poseSrc;
    const ready=image=>!!(image?.complete&&image.naturalWidth);
    const directional=ready(frame)||ready(keyframe);
    const image=ready(frame)?frame:ready(keyframe)?keyframe:sprites[pose];
    if (!image?.complete || !image.naturalWidth) continue;
    ctx.save();ctx.translate(body.x,body.y);
    // Real 3D azimuths never mirror. Preserve the old view only as a fallback.
    if(!directional)ctx.scale(Math.cos(Number.isFinite(body.heading)?body.heading:0)>=0?1:-1,1);
    ctx.globalAlpha*=Math.min(1,(WARRIOR_REMAINS.lifetime-age)/60);
    ctx.drawImage(image,-45,-72*(directional ? .78 : .85),90,72);
    ctx.restore();
  }
}

export function loadWarriorSprites(onDemand=false) {
  const sprites = {};
  for (const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"]) {
    sprites[direction] = {};
    for (const pose of ["prowl_a","prowl_b","prowl_c","claw_ready","claw_strike","claw_sweep","claw_retract","claw_settle","claw_lift"]) {
      const image = new Image();
      const source = new URL(`../assets/enemies/xeno_warrior/aliens_1986/${pose}/${direction}_000.png`, import.meta.url);
      if (onDemand) image.dataset.poseSrc=source;
      else image.src=source;
      sprites[direction][pose] = image;
    }
  }
  return sprites;
}

const footfalls = ["prowl_a","prowl_b","prowl_c","prowl_b"];
const reactionWarmParts=["leftArm","rightArm","tail"];

export function warriorPose(motion) {
  if (motion.phase === "windup") {
    return motion.remaining > WARRIOR.windupTicks - 10 ? "claw_lift" : "claw_ready";
  }
  if (motion.phase === "recover") {
    const elapsed = WARRIOR.recoverTicks - motion.remaining;
    if (elapsed < WARRIOR.impactTicks) return "claw_strike";
    if (elapsed < WARRIOR.impactTicks + 8) return "claw_sweep";
    if (elapsed < WARRIOR.impactTicks + 18) return "claw_retract";
    return "claw_settle";
  }
  return footfalls[Math.floor(footfalls.length * motion.stride / WARRIOR.strideLength)];
}

export function drawClawWarning(ctx,motion,impact) {
  if (motion.phase === "windup" || impact) {
    const start = motion.heading-WARRIOR.halfAngle, end = motion.heading+WARRIOR.halfAngle;
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.arc(0,0,WARRIOR.reach,start,end);
    ctx.closePath();
    ctx.fillStyle = impact ? "#ffdd913d" : "#ffb84626";
    ctx.fill();
    ctx.strokeStyle = impact ? "#fff0c9" : "#fbc271";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (!impact) {
      const progress = 1 - motion.remaining / WARRIOR.windupTicks;
      ctx.beginPath();
      ctx.arc(0,0,WARRIOR.reach * progress,start,end);
      ctx.stroke();
    }
  }
}

export function drawWarrior(ctx, enemy, sprites, tick, reduced=false) {
  const {motion} = enemy;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const pose = warriorPose(motion);
  const impact = pose === "claw_strike";
  drawClawWarning(ctx,motion,impact);
  const image = sprites[motion.facing][pose];
  if (image.dataset?.poseSrc && !image.getAttribute("src")) image.src=image.dataset.poseSrc;
  if (image.complete && image.naturalWidth > 0) {
    ctx.beginPath();
    ctx.ellipse(0,0,10,4,0,0,2*Math.PI);
    ctx.fillStyle = "#0c191b99";
    ctx.fill();
    const size = 72;
    if(Number.isFinite(tick)&&!reduced)for(const part of reactionWarmParts)warmWarriorReaction(part,pose,motion.heading);
    if(!Number.isFinite(tick)||!drawWarriorReaction(ctx,enemy,pose,tick,reduced))ctx.drawImage(image, -size/2, -size*430/512, size, size);
    if(Number.isFinite(tick))drawWarriorImpact(ctx,enemy,tick,reduced);
  } else {
    ctx.beginPath();
    ctx.arc(0,0,enemy.r,0,2*Math.PI);
    ctx.fillStyle = "#192323";
    ctx.fill();
    ctx.strokeStyle = "#a0adab";
    ctx.stroke();
  }
  ctx.restore();
}

export function warriorDrillMessage(run) {
  if (run.warriorDrill === "neutralized") return "Guerrier neutralisé. Rejoignez le cercle vert à l’ouest et interagissez.";
  if (run.warriorDrill === "evaded") return "Esquive réussie. Le Guerrier vous poursuit encore. Rejoignez l’issue verte à l’ouest et interagissez.";
  if (run.enemies[0].motion.phase === "windup") return "Griffe armée. Sortez du secteur ambré avant l’impact.";
  return "Attirez le Guerrier près de vous. Esquivez sa griffe ou neutralisez-le pour ouvrir l’issue.";
}
