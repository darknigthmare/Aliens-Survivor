import {signalField} from "./field-cues.mjs";

const duration = {search:0, stalk:0, brace:.68, leap:.48, settle:1.3, attached:0};
const speed = 7.5;
const radius = .18;

export function validRomulusHugger(enemy,state) {
  const hunt = enemy.hunt;
  if (hunt === undefined) return true;
  return enemy.kind === "romulus_hugger" && !!hunt && Object.hasOwn(duration,hunt.phase) &&
    (!state || (state.checked.includes(0) && (hunt.phase!=="attached" || (state.result==="lost" && state.hp===0)))) &&
    Number.isFinite(hunt.left) && hunt.left >= 0 && hunt.left <= duration[hunt.phase] &&
    Number.isFinite(hunt.gait) && hunt.gait >= 0 && hunt.gait < 2;
}

function enter(hunt,phase) {
  hunt.phase=phase;
  hunt.left=duration[phase];
}

function skitter(enemy,distance,isBlocked) {
  const x=enemy.x+Math.cos(enemy.heading)*distance, y=enemy.y+Math.sin(enemy.heading)*distance;
  if (isBlocked(x,y,radius)) return false;
  enemy.x=x; enemy.y=y; enemy.moving=true;
  enemy.hunt.gait=(enemy.hunt.gait+distance*3.1)%2;
  return true;
}

// The cooled canisters keep the creatures in their cryoframes until the first
// objective. In the warmed passage, footfalls and direct touch still give the
// player away. Line-of-sight here models solid-bulkhead occlusion, not eyes.
export function advanceRomulusHugger(zone,s,e,dt,isBlocked,clearPath,quiet) {
  if (!s.checked.includes(0) || s.result!=="playing") return;
  const hunt=e.hunt??={phase:"search",left:0,gait:0};
  const p=s.player;
  if (hunt.phase==="attached") return;
  if (hunt.phase==="leap") {
    const travel=speed*Math.min(dt,hunt.left);
    const along=(p.x-e.x)*Math.cos(e.heading)+(p.y-e.y)*Math.sin(e.heading);
    const across=Math.abs((p.y-e.y)*Math.cos(e.heading)-(p.x-e.x)*Math.sin(e.heading));
    hunt.left=Math.max(0,hunt.left-dt);
    if (!skitter(e,travel,isBlocked)) { enter(hunt,"settle"); return; }
    // Evaluate contact at closest approach; crossing the outer edge of the
    // near-miss radius must not prematurely turn a head-on catch into a graze.
    if (along>=-.08 && along<=travel+.00001 && across<.72 && clearPath(e,p)) {
      if (across<.32) {
        enter(hunt,"attached");
        e.x=p.x; e.y=p.y; e.heading=p.travelHeading+Math.PI;
        s.hp=0; s.result="lost";
        signalField(s,"huggerClasp",e.x,e.y,e.heading);
        return;
      }
      if (!s.hurt) {
        s.hp=Math.max(0,s.hp-14); s.hurt=1;
        if (!s.hp) s.result="lost";
        signalField(s,"huggerClasp",e.x,e.y,e.heading);
      }
      enter(hunt,"settle");
    } else if (!hunt.left) enter(hunt,"settle");
    return;
  }
  if (hunt.phase==="brace" || hunt.phase==="settle") {
    hunt.left=Math.max(0,hunt.left-dt);
    if (!hunt.left) {
      if (hunt.phase==="brace") {
        enter(hunt,"leap"); signalField(s,"leap",e.x,e.y,e.heading);
      } else enter(hunt,"search");
    }
    return;
  }
  const distance=Math.hypot(p.x-e.x,p.y-e.y);
  const heatMatched=zone.id==="renaissance-passage" && s.checked.includes(1);
  const noisy=p.moving && !quiet;
  const recentShot=s.shotAt>=0 && s.time-s.shotAt<.5;
  const sensed=distance<.75 || (!heatMatched && distance<9) || (noisy && distance<6.5) || (recentShot && distance<12);
  if (!sensed || !clearPath(e,p)) {
    enter(hunt,"search");
    return;
  }
  e.heading=Math.atan2(p.y-e.y,p.x-e.x);
  if (distance<=2.65) {
    enter(hunt,"brace"); signalField(s,"huggerTap",e.x,e.y,e.heading);
  } else {
    enter(hunt,"stalk");
    skitter(e,2.7*dt,isBlocked);
  }
}

export function loadRomulusHuggers() {
  const art={};
  for (const pose of ["feel","pass","step","brace","leap","clasp"]) {
    const im=new Image();
    im.src=new URL(`../assets/enemies/xeno_facehugger/romulus_2024/${pose}.png`,import.meta.url);
    art[pose]=im;
  }
  return art;
}

export function drawRomulusHugger(ctx,e,time,art,reduced) {
  const hunt=e.hunt;
  if (!hunt) return;
  const phase=hunt.phase;
  const pose=phase==="attached" ? "clasp" : phase==="brace" || phase==="leap" ? phase :
    phase==="stalk" ? ["feel","pass","step","pass"][Math.floor(hunt.gait*2)] :
    phase==="settle" ? "brace" : (Math.floor(time*1.6+e.x*.7)%4===0?"step":"feel");
  const im=art?.[pose];
  if (!im?.complete || !im.naturalWidth) return;
  const airborne=phase==="leap" ? Math.sin((1-hunt.left/duration.leap)*Math.PI) : 0;
  ctx.save(); ctx.translate(e.x,e.y);
  if (phase==="attached") {
    // Rain's head is forward of the hip pivot. The fingers wrap back over her
    // face on the correct side after she turns, regardless of the attack angle.
    ctx.translate(-.52*Math.cos(e.heading),-.52*Math.sin(e.heading));
  } else {
    ctx.fillStyle="#100e0da1"; ctx.beginPath();
    ctx.ellipse(.02,.07,.30+airborne*.12,.17+airborne*.08,e.heading,0,2*Math.PI);ctx.fill();
    ctx.translate(0,-airborne*(reduced ? .12 : .43));
  }
  ctx.rotate(e.heading);
  if (phase==="brace") {
    const progress=reduced ? .6 : 1-hunt.left/duration.brace;
    ctx.strokeStyle="#f3d1a2"; ctx.lineWidth=.04;
    for (const side of [-1,1]) {
      ctx.beginPath();ctx.moveTo(.30,side*.25);
      ctx.lineTo(.48+progress*.28,side*.30);
      ctx.lineTo(.61+progress*.28,side*.26);ctx.stroke();
    }
  }
  // Exports share a pivot at the front of the dorsal body, clear of the tail.
  ctx.drawImage(im,-1.0,-.54,1.6,1.08);
  ctx.restore();
}
