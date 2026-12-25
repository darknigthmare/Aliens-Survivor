// Reconnect exact-work exports already in the repository. No cross-film alias:
// the Fireteam Spitter and the Romulus swarm keep their own authored images.
import {ROSTER_TIMINGS} from "./franchise-roster.mjs";
import {sampleFilmCreature} from "./film-creatures.mjs";
import {drawIndividualResource} from "./individual-sprites-v145.mjs";

const cache = Object.create(null);
export function reusedFranchisePose(type, enemy, tick, movement) {
  if (type === "fr_fte_spitter") {
    if (enemy.rWindup > 0) return "brace";
    const age = tick - (enemy.rReady - ROSTER_TIMINGS.ranged.cooldown);
    if (enemy.rReady > 0 && age >= 0 && age < 7) return "release";
    return movement.moving ? ["contact_a","passing_a","contact_b","passing_b"][Math.floor(movement.stride) % 4] : "alert";
  }
  if (type === "fr_facehugger_swarm") return movement.moving ? ["feel","pass","step","pass"][Math.floor(movement.stride) % 4] : "feel";
  return null;
}

function framesFor(type) {
  if (cache[type]) return cache[type];
  if (typeof Image === "undefined") return null;
  const frames = {};
  if (type === "fr_fte_spitter") {
    for (const pose of ["alert","contact_a","passing_a","contact_b","passing_b","brace","release"]) {
      const image = new Image();
      image.src = new URL(`../assets/enemies/xeno_spitter/fireteam_elite/${pose}/west_000.png`,import.meta.url);
      frames[pose] = {entry:{anchor:[.5,.5],facing:"west"},image};
    }
  } else if (type === "fr_facehugger_swarm") {
    for (const pose of ["feel","pass","step"]) {
      const image = new Image();
      image.src = new URL(`../assets/enemies/xeno_facehugger/romulus_2024/${pose}.png`,import.meta.url);
      frames[pose] = {entry:{anchor:[.625,.5],facing:"east"},image};
    }
  } else return null;
  cache[type] = frames;
  return frames;
}

export function drawReusedFranchiseSprite(ctx, type, enemy, tick, heading, radius) {
  const frames = framesFor(type);
  if (!frames) return false;
  const width = radius * (type === "fr_facehugger_swarm" ? 5 : 6.4);
  const movement = sampleFilmCreature(enemy,tick,width);
  const pose = reusedFranchisePose(type,enemy,tick,movement);
  const options = {x:enemy.x,y:enemy.y,heading,width};
  const drawn = drawIndividualResource(ctx,frames[pose],options) ||
    drawIndividualResource(ctx,frames[type === "fr_fte_spitter" ? "alert" : "feel"],options);
  // v1.71 : la pose suivante du cycle se fond par-dessus selon l'avancée du pas (étapes intermédiaires continues).
  if (drawn && movement.moving) {
    const f = movement.stride - Math.floor(movement.stride), k = f * f * (3 - 2 * f);
    const next = reusedFranchisePose(type,enemy,tick,{moving:true,stride:Math.floor(movement.stride) + 1});
    if (next && next !== pose && k > .02 && frames[next]) {
      ctx.save(); ctx.globalAlpha *= k; drawIndividualResource(ctx,frames[next],options); ctx.restore();
    }
  }
  return drawn;
}
