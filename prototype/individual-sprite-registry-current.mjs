// Keep published production batches intact. Only delivered additive exports
// enter the current catalogue; a historical refusal is not rewritten as success.
import {INDIVIDUAL_SPRITES as V145} from "./individual-sprite-registry-v145.mjs";
import {INDIVIDUAL_SPRITES as V146} from "./individual-sprite-registry-v146.mjs";

for (const id of Object.keys(V146)) {
  if (Object.hasOwn(V145, id)) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

export const INDIVIDUAL_SPRITES = Object.freeze({...V145, ...V146});
export const INDIVIDUAL_SPRITE_BATCHES = Object.freeze({145: V145, 146: V146});
