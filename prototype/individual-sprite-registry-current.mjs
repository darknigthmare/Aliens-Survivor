// Keep published production batches intact. Only delivered additive exports
// enter the current catalogue; a historical refusal is not rewritten as success.
import {INDIVIDUAL_SPRITES as V145} from "./individual-sprite-registry-v145.mjs";
import {INDIVIDUAL_SPRITES as V146} from "./individual-sprite-registry-v146.mjs";
import {INDIVIDUAL_SPRITES as V147} from "./individual-sprite-registry-v147.mjs";
import {INDIVIDUAL_SPRITES as V148} from "./individual-sprite-registry-v148.mjs";
import {INDIVIDUAL_SPRITES as V149} from "./individual-sprite-registry-v149.mjs";
import {INDIVIDUAL_SPRITES as V150} from "./individual-sprite-registry-v150.mjs";
import {INDIVIDUAL_SPRITES as V151} from "./individual-sprite-registry-v151.mjs";
import {INDIVIDUAL_SPRITES as V152} from "./individual-sprite-registry-v152.mjs";
import {INDIVIDUAL_SPRITES as V153} from "./individual-sprite-registry-v153.mjs";
import {INDIVIDUAL_SPRITES as V154} from "./individual-sprite-registry-v154.mjs";
import {INDIVIDUAL_SPRITES as V155} from "./individual-sprite-registry-v155.mjs";
import {INDIVIDUAL_SPRITES as V156} from "./individual-sprite-registry-v156.mjs";
import {INDIVIDUAL_SPRITES as V157} from "./individual-sprite-registry-v157.mjs";
import {INDIVIDUAL_SPRITES as V158} from "./individual-sprite-registry-v158.mjs";
import {INDIVIDUAL_SPRITES as V159} from "./individual-sprite-registry-v159.mjs";
import {INDIVIDUAL_SPRITES as V160} from "./individual-sprite-registry-v160.mjs";
import {INDIVIDUAL_SPRITES as V161} from "./individual-sprite-registry-v161.mjs";
import {INDIVIDUAL_SPRITES as V162} from "./individual-sprite-registry-v162.mjs";
import {INDIVIDUAL_SPRITES as V163} from "./individual-sprite-registry-v163.mjs";
import {INDIVIDUAL_SPRITES as V164} from "./individual-sprite-registry-v164.mjs";
import {INDIVIDUAL_SPRITES as V165} from "./individual-sprite-registry-v165.mjs";
import {INDIVIDUAL_SPRITES as V166} from "./individual-sprite-registry-v166.mjs";
import {INDIVIDUAL_SPRITES as V167} from "./individual-sprite-registry-v167.mjs";
import {INDIVIDUAL_SPRITES as V168} from "./individual-sprite-registry-v168.mjs";
import {INDIVIDUAL_SPRITES as V169} from "./individual-sprite-registry-v169.mjs";
import {INDIVIDUAL_SPRITES as V177} from "./individual-sprite-registry-v177.mjs";

for (const id of Object.keys(V146)) {
  if (Object.hasOwn(V145, id)) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}
for (const id of Object.keys(V147)) {
  if (Object.hasOwn(V145, id) || Object.hasOwn(V146, id)) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V148)) {
  if ([V145,V146,V147].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V149)) {
  if ([V145,V146,V147,V148].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V150)) {
  if ([V145,V146,V147,V148,V149].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V151)) {
  if ([V145,V146,V147,V148,V149,V150].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V152)) {
  if ([V145,V146,V147,V148,V149,V150,V151].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V153)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V154)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V155)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V156)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V157)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V158)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V159)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V160)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V161)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V162)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V163)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V164)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V165)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163,V164].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V166)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163,V164,V165].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V167)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163,V164,V165,V166].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V168)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163,V164,V165,V166,V167].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V169)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163,V164,V165,V166,V167,V168].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

for (const id of Object.keys(V177)) {
  if ([V145,V146,V147,V148,V149,V150,V151,V152,V153,V154,V155,V156,V157,V158,V159,V160,V161,V162,V163,V164,V165,V166,V167,V168,V169].some(batch=>Object.hasOwn(batch,id))) throw new Error(`Sprite addendum would replace an existing ID: ${id}`);
}

export const INDIVIDUAL_SPRITES = Object.freeze({...V145, ...V146, ...V147, ...V148, ...V149, ...V150, ...V151, ...V152, ...V153, ...V154, ...V155, ...V156, ...V157, ...V158, ...V159, ...V160, ...V161, ...V162, ...V163, ...V164, ...V165, ...V166, ...V167, ...V168, ...V169, ...V177});
export const INDIVIDUAL_SPRITE_BATCHES = Object.freeze({145: V145, 146: V146, 147: V147, 148: V148, 149: V149, 150: V150, 151: V151, 152: V152, 153: V153, 154: V154, 155: V155, 156: V156, 157: V157, 158: V158, 159: V159, 160: V160, 161: V161, 162: V162, 163: V163, 164: V164, 165: V165, 166: V166, 167: V167, 168: V168, 169: V169, 177: V177});
