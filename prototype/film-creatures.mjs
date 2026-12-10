// Authored oblique views: identities follow the work, never the generic Warrior.
// Rendering state is cosmetic and deliberately kept outside saved simulation data.
export const FILM_CREATURES = Object.freeze({
  runner: Object.freeze({label: "Runner · Alien³ (1992)", world: "fury161", type: "fr_runner", widthMetres: 4.1, pivot: [.36,.74]}),
  big_chap: Object.freeze({label: "Big Chap · Alien (1979)", world: "nostromo", type: "fr_big_chap", widthMetres: 3.55}),
  protomorph: Object.freeze({label: "Protomorphe · Covenant (2017)", world: "planet4", type: "fr_protomorph", widthMetres: 3.7, pivot: [.52,.81]}),
  stompy: Object.freeze({label: "Xénomorphe · Isolation (2014)", world: "sevastopol", type: null, widthMetres: 5, pivot: [.55,.75]})
});

export const filmCreatureForWorld = (worldId, kind) => kind === "warrior"
  ? Object.keys(FILM_CREATURES).find(id => FILM_CREATURES[id].world === worldId) ?? null : null;
export const filmCreatureForType = type => type
  ? Object.keys(FILM_CREATURES).find(id => FILM_CREATURES[id].type === type) ?? null : null;
export const filmCreaturePose = (moving, stride, reduced = false) => !moving || reduced ? "alert"
  : ["stalk_a", "passing", "stalk_b", "passing"][Math.floor(Math.max(0, stride)) % 4];

const motion = new WeakMap();
export function sampleFilmCreature(body, tick, width) {
  let state = motion.get(body);
  if (!state) {
    state = {x: body.x, y: body.y, tick, stride: 0, moving: false};
    motion.set(body, state);
  } else if (state.tick !== tick) {
    const distance = Math.hypot(body.x - state.x, body.y - state.y);
    // A restore/teleport starts a fresh cycle rather than running through skipped frames.
    state.moving = distance > width * .0001 && distance < width;
    if (state.moving) state.stride = (state.stride + distance / (width * .12)) % 4;
    state.x = body.x; state.y = body.y; state.tick = tick;
  }
  return {moving: state.moving, stride: state.stride};
}

const ready = frame => frame?.complete && frame.naturalWidth > 0;
const rasterCache = new WeakMap();
function renderTexture(frame,ctx,width) {
  const matrix=ctx.getTransform?.();
  const pixels=width*Math.hypot(matrix?.a??1,matrix?.b??0);
  if(pixels>256 || typeof Image==="undefined" || !(frame instanceof Image))return frame;
  if(rasterCache.has(frame))return rasterCache.get(frame);
  // Rasterise a small on-screen sprite once; keep the source texture for enlarged reviews.
  const canvas=typeof OffscreenCanvas!=="undefined"?new OffscreenCanvas(256,256):document.createElement("canvas");
  canvas.width=canvas.height=256;
  const paint=canvas.getContext("2d");
  if(!paint)return frame;
  paint.imageSmoothingEnabled=true;paint.imageSmoothingQuality="high";
  paint.drawImage(frame,0,0,256,256);rasterCache.set(frame,canvas);return canvas;
}
export function drawFilmCreature(ctx, body, tick, frames, id, options = {}) {
  if (!FILM_CREATURES[id] || !frames) return false;
  const width = options.width ?? FILM_CREATURES[id].widthMetres;
  const movement = options.pose ? null : sampleFilmCreature(body, tick, width);
  let pose = options.pose ?? filmCreaturePose(movement.moving, movement.stride, options.reduced);
  if (!options.pose && movement.moving && !options.reduced) {
    const available = ["stalk_a","passing","stalk_b"].filter(id => ready(frames[id]));
    const cycle = available.length === 1 ? [available[0],"alert"] : available;
    if (cycle.length > 0 && available.length < 3) pose = cycle[Math.floor(movement.stride) % cycle.length];
  }
  const frame = ready(frames[pose]) ? frames[pose] : frames.alert;
  if (!ready(frame)) return false;
  const heading = options.heading ?? body.heading ?? 0;
  ctx.save();ctx.translate(body.x, body.y);
  // Only an east view has been authored: mirroring is explicit, never claimed as eight directions.
  ctx.scale(Math.cos(heading) < 0 ? -1 : 1, 1);
  const pivot = FILM_CREATURES[id].pivot ?? [.5,.68];
  ctx.drawImage(renderTexture(frame,ctx,width), -width * pivot[0], -width * pivot[1], width, width);
  ctx.restore();
  return true;
}
