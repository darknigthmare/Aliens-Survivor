import {CONTAINMENT, COOLANT_BANKS, FLOODED_ZONES, FREIGHT_STACKS, HEAT_ZONES, TILE, VENT_NODES} from "./core.mjs";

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

export function drawOutpostFixtures(ctx, sprites, containment) {
  for (const stack of FREIGHT_STACKS) {
    drawFixture(ctx, sprites.freight_stack, stack.x*TILE, stack.y*TILE,
      stack.w*TILE, stack.h*TILE, "#48545f", "#be9d73");
  }
  for (const vent of VENT_NODES) {
    // drawContainmentSite places the objective's open/closed shutter at this anchor.
    if (containment && vent === CONTAINMENT.vent) continue;
    drawFixture(ctx, sprites.vent_grille, vent.x-12, vent.y-7, 24, 14, "#718177", "#b9c9b9");
  }
}


const materials = [
  {key:"flood", zones:FLOODED_ZONES, pose:"flooded_floor", fallback:"#315b7077"},
  {key:"coolant", zones:COOLANT_BANKS, pose:"coolant_floor", fallback:"#a8c4ce38"},
  {key:"heat", zones:HEAT_ZONES, pose:"heat_floor", fallback:"#9f583f77"}
];
const patterns = new WeakMap();

export function drawFloorZones(ctx, sprites, site) {
  for (const {key, zones, pose, fallback} of materials) {
    const image = sprites[pose];
    let pattern = patterns.get(image);
    if (!pattern && image?.complete && image.naturalWidth > 0) {
      pattern = ctx.createPattern(image, "repeat");
      if (pattern) {
        // The current world transform moves both the motif and the zone when the camera pans.
        pattern.setTransform({a:2*TILE/image.naturalWidth, b:0, c:0, d:2*TILE/image.naturalHeight, e:0, f:0});
        patterns.set(image, pattern);
      }
    }
    ctx.fillStyle = pattern || fallback;
    for (const zone of site ? site[key] ?? [] : zones) {
      ctx.fillRect(zone.x*TILE, zone.y*TILE, zone.w*TILE, zone.h*TILE);
    }
  }
}
