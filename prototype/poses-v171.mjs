// v1.71 — Poses intermédiaires calculées pour les créatures de film à cycle court (dessin seul). Le module
// film-creatures.mjs reste intact (empreinte figée) : on lit son échantillon de pas, puis on fond la pose
// suivante du cycle par-dessus, avec la même mise en place (options.pose).
import {FILM_CREATURE_MOTION, sampleFilmCreature, filmCreaturePose, drawFilmCreature} from "./film-creatures.mjs";

const LEGACY = ["stalk_a", "passing", "stalk_b", "passing"];
const prete = im => im?.complete && im.naturalWidth > 0;

// Pose suivante du cycle et part de fondu (lissée) pour une avancée de pas fractionnaire.
export function interPose(id, stride, pose, frames) {
  const cycle = id ? FILM_CREATURE_MOTION[id]?.cycle : LEGACY;
  if (!cycle?.length || !Number.isFinite(stride)) return null;
  const s = Math.max(0, stride), i = Math.floor(s + 1e-9), f = s - i, next = cycle[(i + 1) % cycle.length];
  const k = f * f * (3 - 2 * f);
  return next !== pose && k > .02 && prete(frames?.[next]) ? {pose: next, k} : null;
}

// Après drawFilmCreature (même tick, même largeur : l'échantillon est relu, pas avancé).
export function fondreFilmCreature(ctx, body, tick, frames, id, options) {
  if (options.pose || options.reduced || !frames) return false;
  const m = sampleFilmCreature(body, tick, options.width);
  if (!m.moving) return false;
  const inter = interPose(id, m.stride, filmCreaturePose(true, m.stride, false, id), frames);
  if (!inter) return false;
  ctx.save(); ctx.globalAlpha *= inter.k;
  const ok = drawFilmCreature(ctx, body, tick, frames, id, {...options, pose: inter.pose});
  ctx.restore();
  return ok;
}
