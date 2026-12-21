// Individual exports supplement the historical art registries. A single painted
// pose is deliberately static: rotation of a dorsal sprite is not an eight-view
// animation. Loading/render state stays outside the simulation and its saves.
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {contextProjection, groundScale, missionView} from "./mission-projection.mjs";
import {createHeroLoadoutArt} from "./hero-art-v169.mjs";
import {appliquerMarche, pasDeMarche} from "./marche-v171.mjs";

const FACING = Object.freeze({east:0, south:Math.PI / 2, west:Math.PI, north:-Math.PI / 2});
const EMPTY = Object.freeze({});
const LAYERED_WEAPONS = new Set(["weapon_m41a","weapon_m56","weapon_m240","weapon_pistol","weapon_motion_tracker","weapon_f44aa"]);
const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;

// Dependency injection keeps image loading testable without a browser. Missing
// Image support is not cached, so a later browser hydration can still load art.
export function createIndividualSpriteLoader(registry, imageFactory = () => typeof Image === "undefined" ? null : new Image()) {
  const cache = new Map();
  return id => {
    const entry = registry?.[id];
    if (!entry?.src) return null;
    if (cache.has(id)) return cache.get(id);
    const image = imageFactory();
    if (!image) return null;
    const resource = {entry, image, failed:false};
    image.onerror = () => { resource.failed = true; };
    image.src = entry.src;
    cache.set(id, resource);
    return resource;
  };
}

const loader = createIndividualSpriteLoader(INDIVIDUAL_SPRITES);
export const individualSpriteDefinition = id => INDIVIDUAL_SPRITES[id] ?? null;
export const loadIndividualSprite = id => loader(id);
export const individualSpriteReady = resource => !!resource && !resource.failed && resource.image?.complete && resource.image.naturalWidth > 0 && resource.image.naturalHeight > 0;

export function createProjectionIndex(registry) {
  const index = new Map();
  for (const [id, entry] of Object.entries(registry)) {
    // State-specific artwork (for example lowered landing gear) is selected
    // explicitly by its renderer, never as the subject's generic camera view.
    if (entry.projectionDefault === false) continue;
    const subject = entry.subjectId ?? id, projection = entry.projection === "high-oblique" ? "three-quarter" : entry.projection ?? "topdown";
    if (!index.has(subject)) index.set(subject, new Map());
    const views = index.get(subject);
    // Explicit, authored variants supersede a historical inspection-only entry.
    if (!views.has(projection) || entry.subjectId) views.set(projection, id);
  }
  return (subject, projection = "topdown") => index.get(subject)?.get(missionView(projection)) ?? null;
}

export function createHeadingIndex(registry, resolveProjection = createProjectionIndex(registry)) {
  const westCharacters = new Map();
  for (const [id, entry] of Object.entries(registry)) {
    // Alternate enemy/NPC flanks opt in explicitly. Vehicle state/direction
    // poses, inspection-only images and other categories keep their renderers.
    if ((entry.category === "enemy" || entry.category === "npc") && entry.subjectId && !entry.displayOnly &&
        entry.projectionDefault === false && entry.runtimeUse === "authored_character_direction" &&
        entry.projection === "three-quarter" && entry.facing === "west" && entry.mirrorSafe === false &&
        Array.isArray(entry.directionCoverage) && entry.directionCoverage.includes("west_authored")) {
      westCharacters.set(entry.subjectId, id);
    }
  }
  return (subject, projection = "topdown", heading = 0) => {
    const selected = resolveProjection(subject, projection), entry = registry[selected];
    if (!entry || entry.displayOnly) return null;
    if (entry.projection === "three-quarter" && entry.mirrorSafe === false &&
        entry.directionCoverage?.includes("east_authored") &&
        Math.cos(finite(heading, 0) - (FACING[entry.facing] ?? 0)) < -1e-8) {
      // North/south ties retain the existing east pose. An unsupported west
      // heading must use the tactical fallback, never a mirror of that pose.
      const westId = westCharacters.get(entry.subjectId ?? subject);
      return (entry.category === "enemy" || entry.category === "npc") && entry.facing === "east" &&
        registry[westId]?.category === entry.category ? westId ?? null : null;
    }
    return selected;
  };
}
const resolveProjection = createProjectionIndex(INDIVIDUAL_SPRITES);
const resolveHeading = createHeadingIndex(INDIVIDUAL_SPRITES, resolveProjection);
export const individualSpriteForView = (subject, projection) => {
  const id = resolveProjection(subject, projection);
  return id ? INDIVIDUAL_SPRITES[id] : null;
};
export const individualSpriteForHeading = (subject, projection, heading) => {
  const id = resolveHeading(subject, projection, heading);
  return id ? INDIVIDUAL_SPRITES[id] : null;
};
export function individualViewCoverage(subject) {
  return Object.freeze({topdown:!!individualSpriteForView(subject, "topdown"), threeQuarter:!!individualSpriteForView(subject, "three-quarter")});
}

const rasterCache = new WeakMap();
function renderTexture(resource,ctx,width) {
  const image = resource.image, matrix = ctx.getTransform?.();
  const pixels = width * Math.hypot(matrix?.a ?? 1,matrix?.b ?? 0);
  if (pixels > 256 || image.naturalWidth <= 256 || (typeof OffscreenCanvas === "undefined" && typeof document === "undefined")) return image;
  if (rasterCache.has(image)) return rasterCache.get(image);
  const w = 256, h = Math.max(1,Math.round(w * image.naturalHeight / image.naturalWidth));
  const canvas = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w,h) : document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const paint = canvas.getContext("2d");
  if (!paint) return image;
  paint.imageSmoothingEnabled = true; paint.imageSmoothingQuality = "high";
  paint.drawImage(image,0,0,w,h);
  rasterCache.set(image,canvas);
  return canvas;
}

export function individualSpriteGeometry(entry, image, options = EMPTY) {
  const width = options.width ?? (Number.isFinite(options.radius) ? options.radius * (entry.widthFactor ?? 6) : entry.drawWidth ?? 56);
  if (!(Number.isFinite(width) && width > 0 && image?.naturalWidth > 0 && image?.naturalHeight > 0)) return null;
  const height = width * image.naturalHeight / image.naturalWidth;
  const anchor = entry.anchor ?? [.5,.5];
  if (!Array.isArray(anchor) || anchor.length !== 2 || anchor.some(v => !Number.isFinite(v) || v < 0 || v > 1)) return null;
  const heading = finite(options.heading, 0), facing = FACING[entry.facing] ?? 0;
  const oblique = entry.projection === "three-quarter" || entry.projection === "high-oblique";
  return {x:finite(options.x, 0), y:finite(options.y, 0), width, height,
    left:-width * anchor[0], top:-height * anchor[1], angle:oblique ? 0 : heading - facing,
    ...(oblique ? {mirror:entry.mirrorSafe === true && Math.cos(heading - facing) < 0 ? -1 : 1} : {})};
}

export function drawIndividualResource(ctx, resource, options = EMPTY) {
  if (!individualSpriteReady(resource)) return false;
  const geometry = individualSpriteGeometry(resource.entry, resource.image, options);
  if (!geometry) return false;
  ctx.save();
  ctx.translate(geometry.x, geometry.y);
  if (geometry.mirror !== undefined) ctx.scale(geometry.mirror, 1 / groundScale(contextProjection(ctx)));
  else ctx.rotate(geometry.angle);
  appliquerMarche(ctx, options.marche, geometry.mirror !== undefined); // v1.71 : marche procédurale si l'appelant la fournit
  ctx.drawImage(renderTexture(resource,ctx,geometry.width), geometry.left, geometry.top, geometry.width, geometry.height);
  ctx.restore();
  return true;
}

export function createIndividualSpriteRenderer(registry, load = createIndividualSpriteLoader(registry)) {
  const resolve = createHeadingIndex(registry);
  return (ctx, id, options = EMPTY) => {
    const selected = resolve(id, options.projection ?? contextProjection(ctx), options.heading);
    // A selected but pending/failed west resource leaves the caller's fallback
    // visible. Do not retry the ready east image or cache a heading in gameplay.
    return selected ? drawIndividualResource(ctx, load(selected), options) : false;
  };
}
const renderIndividualSprite = createIndividualSpriteRenderer(INDIVIDUAL_SPRITES, loader);
export function drawIndividualSprite(ctx, id, options = EMPTY) {
  return renderIndividualSprite(ctx, id, options);
}

const heroLoadoutArt=createHeroLoadoutArt(INDIVIDUAL_SPRITES,{load:loader,ready:individualSpriteReady,drawResource:drawIndividualResource});
export const individualHeroLoadoutForView=(run,projection)=>heroLoadoutArt.definition(run,projection);
export const individualHeroMuzzle=(ctx,run,cue)=>heroLoadoutArt.muzzle(ctx,run,cue);

function individualHeroReady(run, entry = individualSpriteForView(run?.crewId, "topdown")) {
  if (entry?.category !== "hero" || entry.displayOnly) return false;
  // Readiness and drawing must use the same active body. A historical export
  // may already be cached while a newer default is still loading or has failed.
  const hero = loader(entry.id);
  // Load both layers together, including while either image is still pending.
  // The historical marine remains visible until its replacement is complete.
  const weapon = LAYERED_WEAPONS.has(run.weaponId) ? loader(run.weaponId) : null;
  return individualSpriteReady(hero) && (!LAYERED_WEAPONS.has(run.weaponId) || (!weapon?.entry.displayOnly && individualSpriteReady(weapon)));
}

export function drawIndividualWeapon(ctx, run) {
  if (contextProjection(ctx) === "three-quarter") return heroLoadoutArt.handlesWeapon(ctx,run);
  const entry = individualSpriteDefinition(run?.weaponId), p = run?.p;
  if (!p || entry?.category !== "weapon" || entry.displayOnly) return false;
  // Existing torsos already contain these weapons. Only a new full-body hero
  // needs the separate item; never paint a second gun over an authored torso.
  if (LAYERED_WEAPONS.has(run.weaponId) && !individualHeroReady(run)) return false;
  const heading = finite(p.marineHeading, finite(p.angle, 0));
  const [forward, side] = entry.offset ?? [12,7];
  const x = p.x + Math.cos(heading) * forward - Math.sin(heading) * side;
  const y = p.y + Math.sin(heading) * forward + Math.cos(heading) * side;
  return drawIndividualSprite(ctx, run.weaponId, {x,y,heading,width:entry.drawWidth ?? 32});
}

export function drawIndividualHero(ctx, run) {
  if (contextProjection(ctx) === "three-quarter") return heroLoadoutArt.draw(ctx,run);
  const entry = individualSpriteForView(run?.crewId, "topdown"), p = run?.p;
  if (!p || entry?.category !== "hero" || !individualHeroReady(run,entry)) return false;
  return drawIndividualSprite(ctx, run.crewId, {x:p.x,y:p.y,heading:finite(p.marineHeading,0),width:entry.drawWidth ?? 56,marche:pasDeMarche(p,p.x,p.y,(entry.drawWidth ?? 56)*.4)});
}

// The historical BLOCKOUT records remain intact. Menus may state the current
// export status, without claiming final motion or an approved 1:1 reproduction.
export function individualSpriteMenuLabel(id, label) {
  const entry=individualSpriteDefinition(id);
  return entry ? label.replace(/\s*·\s*BLOCKOUT$/,entry.displayOnly?" · modèle en galerie":" · sprite, pose initiale") : label;
}
