import {dessinerEau, sillage} from "./liquides-v173.mjs";
import {CONTAINMENT, COOLANT_BANKS, FLOODED_ZONES, FREIGHT_STACKS, HEAT_ZONES, TILE, VENT_NODES} from "./core.mjs";
import {drawEnvironmentProp} from "./environment-prop-art-v166.mjs";

export function loadOutpostFixtures() {
  const sprites = {};
  for (const pose of ["freight_stack", "vent_grille", "flooded_floor", "coolant_floor", "heat_floor"]) {
    const image = new Image();
    image.src = new URL(`../assets/environment/colony_hangar/v114/${pose}.png`, import.meta.url);
    sprites[pose] = image;
  }
  return sprites;
}

function drawFixture(ctx, image, x, y, width, height, fill, stroke) {
  if (image.complete && image.naturalWidth > 0) {
    ctx.drawImage(image, x, y, width, height);
    return;
  }
  // The obstacle or vent remains visible while its texture loads.
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = stroke;
  ctx.strokeRect(x, y, width, height);
}

export function drawOutpostFixtures(ctx, sprites, containment, freightReady=false) {
  for (const stack of freightReady?[]:FREIGHT_STACKS) {
    drawFixture(ctx, sprites.freight_stack, stack.x*TILE, stack.y*TILE,
      stack.w*TILE, stack.h*TILE, "#48545f", "#be9d73");
  }
  for (const vent of VENT_NODES) {
    // drawContainmentSite places the objective's open/closed shutter at this anchor.
    if (containment && vent === CONTAINMENT.vent) continue;
    drawFixture(ctx, sprites.vent_grille, vent.x-12, vent.y-7, 24, 14, "#718177", "#b9c9b9");
  }
}

// Only the two existing original outpost footprints use this received view.
// The front pallet edge, not its raised top, owns the depth coordinate.
export function drawOutpostFreight(ctx, art, paintActor) {
  if(!art)return;
  for(const stack of FREIGHT_STACKS){
    const x=(stack.x+stack.w/2)*TILE,y=(stack.y+stack.h)*TILE;
    const draw=()=>drawEnvironmentProp(ctx,art,x,y);
    if(paintActor)paintActor(y,draw);else draw();
  }
}


const materials = [
  {zones:FLOODED_ZONES, pose:"flooded_floor", fallback:"#315b7077"},
  {zones:COOLANT_BANKS, pose:"coolant_floor", fallback:"#a8c4ce38"},
  {zones:HEAT_ZONES, pose:"heat_floor", fallback:"#9f583f77"}
];
const patterns = new WeakMap();

export function drawFloorZones(ctx, sprites) {
  for (const {zones, pose, fallback} of materials) {
    const image = sprites[pose];
    let pattern = patterns.get(image);
    if (!pattern && image.complete && image.naturalWidth > 0) {
      pattern = ctx.createPattern(image, "repeat");
      if (pattern) {
        // The current world transform moves both the motif and the zone when the camera pans.
        pattern.setTransform({a:2*TILE/image.naturalWidth, b:0, c:0, d:2*TILE/image.naturalHeight, e:0, f:0});
        patterns.set(image, pattern);
      }
    }
    ctx.fillStyle = pattern || fallback;
    for (const zone of zones) {
      ctx.fillRect(zone.x*TILE, zone.y*TILE, zone.w*TILE, zone.h*TILE);
    }
  }
}

// v1.73 : surface animée des bassins, posée chaque image au-dessus des tuiles en cache (elles, sont fixes).
// Mètres : 0,048 m par pixel, comme la campagne. Les limites restent celles de la simulation.
const METRE = .048, rives = new WeakMap();
const riveDe = z => {
  let r = rives.get(z);
  if (!r) {
    const [x0, y0, x1, y1] = [z.x, z.y, z.x + z.w, z.y + z.h].map(v => v * TILE * METRE);
    rives.set(z, r = {boite: [x0, y0, x1, y1], rive: (x, y) => Math.min(x - x0, x1 - x, y - y0, y1 - y)});
  }
  return r;
};
export function drawFloodMotion(ctx, s, scene, view, still = false) {
  const t = still ? 0 : s.tick / 60, camera = {x: view.x * METRE, y: view.y * METRE, w: view.w * METRE, h: view.h * METRE, scale: 1 / METRE, verticalScale: view.sy};
  for (const [zones, type] of [[scene.flood, "ruissellement"], [scene.coolant, "refrigerant"]]) for (const z of zones ?? []) {
    const {boite, rive} = riveDe(z);
    ctx.save(); ctx.scale(1 / METRE, 1 / METRE);
    const ok = dessinerEau(ctx, camera, boite, {t, type, rive, vent: .4, couverture: .1}, z);
    ctx.restore();
    if (ok && !still) for (const a of [s.p, ...s.enemies]) if (a.hp > 0 && rive(a.x * METRE, a.y * METRE) > .3) sillage(ctx, a, a.x, a.y, t, 12);
  }
}
