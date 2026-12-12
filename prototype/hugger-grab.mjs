// BL-COH-52: a short, interruptible gameplay adaptation. No implantation simulation.
// The attachment lives in the existing Facehugger motion record, not a second run field.
export const HUGGER_GRAB = Object.freeze({ticks:60,recover:30,readyTicks:120,headLift:12});

export const attachedHugger = run => run.enemies.find(enemy => !enemy.dead && enemy.hp>0 &&
  enemy.type==="hugger" && enemy.motion?.phase==="attached") ?? null;

export function huggerGrabTicks(run) {
  const raw=run.extraPassives?.passive_composure;
  const rank=Number.isSafeInteger(raw)?Math.max(0,Math.min(5,raw)):0;
  return Math.round(HUGGER_GRAB.ticks*(1-.1*rank));
}

export function attachHugger(run,enemy) {
  if(run.state!=="run"||run.p.hp<=0||enemy.dead||enemy.hp<=0||
      enemy.type!=="hugger"||attachedHugger(run))return false;
  enemy.motion.phase="attached";
  enemy.motion.remaining=huggerGrabTicks(run);
  enemy.x=run.p.x;enemy.y=run.p.y;
  enemy.nextHit=run.tick+HUGGER_GRAB.readyTicks;
  return true;
}

// Placement after a release is owned by core, which knows the collision grid.
export function releaseHugger(run,enemy) {
  if(enemy?.motion?.phase!=="attached")return false;
  enemy.motion.phase="recover";
  enemy.motion.remaining=HUGGER_GRAB.recover;
  enemy.motion.readyAt=run.tick+HUGGER_GRAB.readyTicks;
  enemy.nextHit=Math.max(enemy.nextHit,enemy.motion.readyAt);
  return true;
}

export function huggerGrabNotice(run) {
  const enemy=attachedHugger(run);
  return enemy?"Facehugger agrippé · tir automatique ou capacité · "+
    (enemy.motion.remaining/60).toFixed(1).replace(".",",")+" s":null;
}
