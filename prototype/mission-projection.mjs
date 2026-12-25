// Presentation only. World distances, collision radii, AI and saves of combat
// state use their original units. The optional saved field selects a camera.
export const MISSION_VIEWS = Object.freeze(["topdown", "three-quarter"]);
export const MISSION_VIEW_KEY = "aliens-survivor-view-v147";
export const CAMERA_ELEVATION = 35; // degrees above the horizontal ground plane
export const validMissionView = value => MISSION_VIEWS.includes(value);
export const missionView = value => validMissionView(value) ? value : "topdown";
export const groundScale = value => missionView(value) === "three-quarter" ? Math.sin(CAMERA_ELEVATION * Math.PI / 180) : 1;

export function readMissionView(storage) {
  try { return missionView(storage?.getItem(MISSION_VIEW_KEY)); } catch { return "topdown"; }
}
export function writeMissionView(storage, value) {
  if (!validMissionView(value)) return false;
  try { storage?.setItem(MISSION_VIEW_KEY, value); return !!storage; } catch { return false; }
}
export function initialiseMissionView(run, {query, storage, resumed = false} = {}) {
  // A resumed run wins over the menu preference and URL, including legacy saves
  // which were drawn with the original camera. New deployments use the choice.
  if (resumed) run.viewProjection = missionView(run.viewProjection);
  else if (!validMissionView(run.viewProjection)) {
    const requested = query?.get("vue");
    run.viewProjection = validMissionView(requested) ? requested : readMissionView(storage);
  }
  return run;
}
export function carryMissionView(previous, next) {
  if (next) next.viewProjection = missionView(previous?.viewProjection);
  return next;
}

export function worldToScreen(point, camera) {
  return {x:(point.x - camera.x) * camera.scale, y:(point.y - camera.y) * camera.scale * (camera.verticalScale ?? 1)};
}
export function screenToWorld(point, camera) {
  return {x:point.x / camera.scale + camera.x, y:point.y / (camera.scale * (camera.verticalScale ?? 1)) + camera.y};
}
export function screenDirectionToWorld(x, y, projection) {
  const length = Math.min(1, Math.hypot(x, y));
  if (!length) return {x:0, y:0};
  const wy = y / groundScale(projection), norm = Math.hypot(x, wy);
  return {x:x / norm * length, y:wy / norm * length};
}
export function screenHeadingToWorld(heading, projection) {
  return Number.isFinite(heading) ? Math.atan2(Math.sin(heading) / groundScale(projection), Math.cos(heading)) : undefined;
}
// Copy before sorting: rendering must never change simulation iteration order.
export function depthSorted(items) {
  return [...items].sort((a, b) => a.y - b.y);
}

const contexts = new WeakMap();
export function setContextProjection(ctx, projection) { contexts.set(ctx, missionView(projection)); }
export function contextProjection(ctx) { return contexts.get(ctx) ?? "topdown"; }
export function drawUpright(ctx, x, y, draw) {
  const scale = groundScale(contextProjection(ctx));
  if (scale === 1) return draw();
  ctx.save();ctx.translate(x, y);ctx.scale(1, 1 / scale);ctx.translate(-x, -y);
  try { return draw(); } finally { ctx.restore(); }
}
