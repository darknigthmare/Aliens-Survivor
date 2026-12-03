import {signalField} from "./field-cues.mjs";
import {hasAir} from "./world-auriga.mjs";

const timing = {cruise:0, coil:.85, rush:.8, turn:1.65};
const cruiseSpeed = 2.4;
const rushSpeed = 9;
const triggerDistance = 6.2;
// All four legs cross open water between the work islands and the bulkheads.
const patrol = [[11,24],[11,9],[37,9],[37,25]];

export function validSwim(enemy) {
  const swim = enemy.swim;
  // Auriga v1.18 stores just position and facing until the first simulation step.
  if (swim === undefined) return true;
  return enemy.kind === "swimmer" && !!swim && Object.hasOwn(timing, swim.phase) &&
    Number.isFinite(swim.left) && swim.left >= 0 && swim.left <= timing[swim.phase] &&
    Number.isInteger(swim.waypoint) && swim.waypoint >= 0 && swim.waypoint < patrol.length &&
    (swim.phase === "turn" ? (swim.turnDir === 1 || swim.turnDir === -1) : swim.turnDir === undefined);
}

function setPhase(swim, phase) {
  swim.phase = phase;
  swim.left = timing[phase];
  delete swim.turnDir;
}

function glide(enemy, heading, distance, isBlocked) {
  const x = enemy.x + Math.cos(heading) * distance, y = enemy.y + Math.sin(heading) * distance;
  if (isBlocked(x,y,.42)) return false;
  enemy.x = x;
  enemy.y = y;
  enemy.moving = true;
  return true;
}

export function advanceSwimmer(zone, state, enemy, dt, isBlocked, canSee) {
  const swim = enemy.swim ??= {phase:"cruise",left:0,waypoint:0};
  const diver = state.player;
  const submerged = !hasAir(zone,diver);
  const distance = Math.hypot(diver.x-enemy.x,diver.y-enemy.y);
  swim.left = Math.max(0, swim.left - dt);
  if (swim.phase === "coil") {
    if (!swim.left) {
      setPhase(swim,"rush");
      signalField(state,"swimmerRush",enemy.x,enemy.y,enemy.heading);
    }
    return;
  }
  if (swim.phase === "rush") {
    // The locked bearing is deliberately preserved after the swimmer commits.
    const moved = glide(enemy,enemy.heading,rushSpeed*dt,isBlocked);
    const hit = moved && submerged && Math.hypot(enemy.x-diver.x,enemy.y-diver.y) < .94 && canSee(enemy,diver);
    if (hit && !state.hurt) {
      state.hp = Math.max(0,state.hp-18);
      state.hurt = 1.15;
      if (!state.hp) state.result = "lost";
    }
    if (!moved || !swim.left || hit) {
      setPhase(swim,"turn");
      // Bank towards free water. When both sides are open, turn back towards
      // the diver who slipped past. The selected side survives a saved game.
      const cross = Math.cos(enemy.heading)*(diver.y-enemy.y) - Math.sin(enemy.heading)*(diver.x-enemy.x);
      const side = cross < 0 ? -1 : 1;
      const look = enemy.heading + side*Math.PI/2;
      swim.turnDir = isBlocked(enemy.x+Math.cos(look),enemy.y+Math.sin(look),.42) ? -side : side;
    }
    return;
  }
  if (swim.phase === "turn") {
    enemy.heading += swim.turnDir*1.65*dt;
    glide(enemy,enemy.heading,.8*dt,isBlocked);
    if (!swim.left) setPhase(swim,"cruise");
    return;
  }
  const seesDiver = submerged && distance < 21 && canSee(enemy,diver);
  let target = diver;
  if (!seesDiver) {
    let visible = false;
    for (let i=0; i<patrol.length; i++) {
      const [x,y] = patrol[swim.waypoint];
      target = {x,y};
      if (Math.hypot(x-enemy.x,y-enemy.y) > .7 && canSee(enemy,target)) {visible=true;break;}
      swim.waypoint=(swim.waypoint+1)%patrol.length;
    }
    if (!visible) return;
  }
  const bearing = Math.atan2(target.y-enemy.y,target.x-enemy.x);
  if (seesDiver && distance <= triggerDistance) {
    enemy.heading = bearing;
    setPhase(swim,"coil");
    signalField(state,"swimmerCoil",enemy.x,enemy.y,enemy.heading);
    return;
  }
  // Turn into the current over several frames instead of snapping on sight.
  const delta = Math.atan2(Math.sin(bearing-enemy.heading),Math.cos(bearing-enemy.heading));
  enemy.heading += Math.max(-3.8*dt, Math.min(3.8*dt, delta));
  if (!glide(enemy,enemy.heading,dt*(seesDiver?cruiseSpeed:1.35),isBlocked) && !seesDiver)
    swim.waypoint=(swim.waypoint+1)%patrol.length;
}

export function drawSwimmer(ctx, enemy, time, frames, reduced) {
  const phase = enemy.swim?.phase || "cruise";
  const strike = phase !== "cruise";
  const pose = strike ? phase : enemy.moving && Math.floor(time*4)%2 ? "b" : "a";
  const im = frames["xeno_swim_"+pose];
  ctx.save();
  ctx.translate(enemy.x,enemy.y);
  ctx.rotate(enemy.heading);
  if (phase === "coil") {
    // Paired pressure waves identify the fixed attack corridor even with reduced motion.
    const t = reduced ? .55 : 1-enemy.swim.left/timing.coil;
    ctx.strokeStyle = "#c0eeea";ctx.lineWidth = .075;
    for (const side of [-1,1]) {
      ctx.beginPath();ctx.moveTo(.35,side*.24);ctx.quadraticCurveTo(1.1+t,side*.53,1.55+t,side*.43);ctx.stroke();
      ctx.beginPath();ctx.moveTo(2.2+t,side*.45);ctx.lineTo(2.9+t,side*.42);ctx.stroke();
    }
  }
  if (enemy.moving && !reduced) {
    const t = (time*(phase==="rush"?3:1.5))%1;
    ctx.strokeStyle="#a4ded5a8";ctx.lineWidth=.048;
    for (let i=0; i<5; i++) {
      const u=(t+i/5)%1, side=i%2?1:-1;
      ctx.beginPath();ctx.arc(-1.2-u*3,side*(.31+.43*u),.04+u*.1,0,2*Math.PI);ctx.stroke();
    }
  }
  if(im?.complete && im.naturalWidth) {
    // Actor position denotes the jaw. All new poses share its registration.
    if(strike) ctx.drawImage(im,-4.43,-1.35,5.76,2.88);
    else ctx.drawImage(im,pose==="a"?-4.56:-4.67,pose==="a"?-2.15:-2.25,4.9,4.9);
  }
  ctx.restore();
}
