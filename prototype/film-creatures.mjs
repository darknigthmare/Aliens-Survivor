// Authored oblique views: identities follow the work, never the generic Warrior.
// Rendering state is cosmetic and deliberately kept outside saved simulation data.
const DEFAULT_PIVOT=Object.freeze([.5,.68]);
const frozenPoint=(x,y)=>Object.freeze([x,y]);
export const FILM_CREATURES = Object.freeze({
  runner: Object.freeze({label: "Runner · Alien³ (1992)", world: "fury161", type: "fr_runner", widthMetres: 4.1, pivot: frozenPoint(.36,.74)}),
  big_chap: Object.freeze({label: "Big Chap · Alien (1979)", world: "nostromo", type: "fr_big_chap", widthMetres: 3.55}),
  protomorph: Object.freeze({label: "Protomorphe · Covenant (2017)", world: "planet4", type: "fr_protomorph", widthMetres: 3.7, pivot: frozenPoint(.52,.81)}),
  stompy: Object.freeze({label: "Xénomorphe · Isolation (2014)", world: "sevastopol", type: "fr_isolation_drone", widthMetres: 5, pivot: frozenPoint(.55,.75)})
});

// A production inspection list is not an animation approval. The v145 sidecar adds
// Runner contact/passing drafts and Isolation passing. The historical Protomorph and
// Isolation stalk_b still lack an established opposite contact and stay inspection-only.
export const FILM_CREATURE_MOTION=Object.freeze({
  runner:Object.freeze({cycle:Object.freeze(["stalk_a","passing","stalk_b","passing"]),excluded:Object.freeze([]),status:"draft_contact_pair_review_pending",pivots:Object.freeze({alert:FILM_CREATURES.runner.pivot,stalk_a:FILM_CREATURES.runner.pivot,passing:FILM_CREATURES.runner.pivot,stalk_b:FILM_CREATURES.runner.pivot})}),
  big_chap:Object.freeze({cycle:Object.freeze([]),excluded:Object.freeze([]),status:"missing",pivots:Object.freeze({})}),
  protomorph:Object.freeze({cycle:Object.freeze(["alert","passing","stalk_a","passing"]),excluded:Object.freeze(["stalk_b"]),status:"draft_no_opposite_stride",pivots:Object.freeze({
    alert:frozenPoint(.539317091273129,.818359375),
    stalk_a:frozenPoint(.5219205850654848,.8001302083333334),
    passing:frozenPoint(.5136659678651866,.796875),
    stalk_b:frozenPoint(.4956764307191022,.8033854166666666)
  })}),
  stompy:Object.freeze({cycle:Object.freeze(["alert","passing","stalk_a","passing"]),excluded:Object.freeze(["stalk_b"]),status:"draft_no_opposite_stride",pivots:Object.freeze({alert:FILM_CREATURES.stompy.pivot,stalk_a:FILM_CREATURES.stompy.pivot,passing:FILM_CREATURES.stompy.pivot,stalk_b:FILM_CREATURES.stompy.pivot})})
});
const worldIds=Object.create(null),typeIds=Object.create(null);
for (const [id,def] of Object.entries(FILM_CREATURES)) {
  worldIds[def.world]=id;
  if (def.type) typeIds[def.type]=id;
}
export const filmCreatureForWorld = (worldId,kind) => kind==="warrior" ? worldIds[worldId]??null : null;
export const filmCreatureForType = type => typeIds[type]??null;
export const filmCreaturePivot = (id,pose) => FILM_CREATURE_MOTION[id]?.pivots[pose]??FILM_CREATURES[id]?.pivot??DEFAULT_PIVOT;
const LEGACY_CYCLE=Object.freeze(["stalk_a","passing","stalk_b","passing"]);
// Optional species keeps the original three-argument helper compatible with older callers.
export function filmCreaturePose(moving,stride,reduced=false,id) {
  if (!moving || reduced || !Number.isFinite(stride)) return "alert";
  const cycle=id ? FILM_CREATURE_MOTION[id]?.cycle : LEGACY_CYCLE;
  return cycle?.length ? cycle[Math.floor(Math.max(0,stride)+1e-9)%cycle.length] : "alert";
}

// v1.71 : pose suivante du cycle et part de fondu (lissée) pour une avancée de pas fractionnaire.
export function interPose(id,stride,pose,frames) {
  const cycle=id ? FILM_CREATURE_MOTION[id]?.cycle : LEGACY_CYCLE;
  if (!cycle?.length || !Number.isFinite(stride)) return null;
  const s=Math.max(0,stride),f=s-Math.floor(s+1e-9),next=cycle[(Math.floor(s+1e-9)+1)%cycle.length];
  const k=f*f*(3-2*f);
  return next!==pose && k>.02 && ready(frames?.[next]) ? {pose:next,k} : null;
}

const motion = new WeakMap();
const IDLE_MOVEMENT=Object.freeze({moving:false,stride:0});
const MAX_SAMPLE_GAP=12;
export const resetFilmCreatureMotion = body => motion.delete(body);
// Returns a borrowed, reused sample. Consume it immediately; the next tick updates it.
export function sampleFilmCreature(body,tick,width) {
  if (!Number.isFinite(width) || width<=0 || !Number.isFinite(tick)) return IDLE_MOVEMENT;
  let state=motion.get(body);
  if (!state) {
    state={x:body.x,y:body.y,tick,width,sample:{moving:false,stride:0}};
    motion.set(body,state);
  } else if (state.tick!==tick || state.width!==width) {
    const elapsed=tick-state.tick,distance=Math.hypot(body.x-state.x,body.y-state.y);
    // Normal 30/60fps repaint gaps preserve travelled distance. A long cull, rewind,
    // scale/unit change or teleport must not play an old stride on a new position.
    const reset=elapsed<0 || elapsed>MAX_SAMPLE_GAP || state.width!==width || distance>=width || !Number.isFinite(distance);
    state.sample.moving=!reset && distance>width*.0001;
    if (reset) state.sample.stride=0;
    else if (state.sample.moving) state.sample.stride=(state.sample.stride+distance/(width*.12))%4;
    state.x=body.x;state.y=body.y;state.tick=tick;state.width=width;
  }
  return state.sample;
}

const ready = frame => frame?.complete && frame.naturalWidth>0;
const EMPTY_OPTIONS=Object.freeze({});
const rasterCache = new WeakMap();
function renderTexture(frame,ctx,width) {
  if (typeof Image==="undefined" || !(frame instanceof Image)) return frame;
  const matrix=ctx.getTransform?.();
  const pixels=width*Math.hypot(matrix?.a??1,matrix?.b??0);
  if (pixels>256) return frame;
  if (rasterCache.has(frame)) return rasterCache.get(frame);
  // Rasterise a small on-screen sprite once; forced inspection poses retain source detail.
  const canvas=typeof OffscreenCanvas!=="undefined"?new OffscreenCanvas(256,256):document.createElement("canvas");
  canvas.width=canvas.height=256;
  const paint=canvas.getContext("2d");
  if (!paint) return frame;
  paint.imageSmoothingEnabled=true;paint.imageSmoothingQuality="high";
  paint.drawImage(frame,0,0,256,256);rasterCache.set(frame,canvas);return canvas;
}
export function drawFilmCreature(ctx,body,tick,frames,id,options=EMPTY_OPTIONS) {
  const def=FILM_CREATURES[id];
  if (!def || !frames) return false;
  const width=options.width??def.widthMetres;
  if (!Number.isFinite(width) || width<=0) return false;
  const movement=options.pose ? null : sampleFilmCreature(body,tick,width);
  let pose=options.pose??filmCreaturePose(movement.moving,movement.stride,options.reduced,id);
  // A slow image decode falls back for this phase only. Never reorder or shorten
  // the cycle according to which asynchronous requests happened to finish first.
  if (!ready(frames[pose])) pose="alert";
  const frame=frames[pose];
  if (!ready(frame)) return false;
  const heading=options.heading??body.heading??0;
  ctx.save();ctx.translate(body.x,body.y);
  // Only an east view has been authored: mirroring is explicit, never eight directions.
  ctx.scale(Math.cos(heading)<0?-1:1,1);
  const pivot=filmCreaturePivot(id,pose);
  // v1.71 : entre deux poses du cycle, la suivante se fond par-dessus selon l'avancée du pas, avec un léger rebond.
  const inter=!options.pose&&movement.moving&&!options.reduced?interPose(id,movement.stride,pose,frames):null;
  if(inter)ctx.translate(0,-Math.abs(Math.sin(movement.stride*Math.PI))*width*.012);
  ctx.drawImage(options.pose ? frame : renderTexture(frame,ctx,width),-width*pivot[0],-width*pivot[1],width,width);
  if(inter){
    const p2=filmCreaturePivot(id,inter.pose);ctx.globalAlpha*=inter.k;
    ctx.drawImage(renderTexture(frames[inter.pose],ctx,width),-width*p2[0],-width*p2[1],width,width);
  }
  ctx.restore();
  return true;
}
