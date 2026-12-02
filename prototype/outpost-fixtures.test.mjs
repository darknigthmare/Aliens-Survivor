import test from "node:test";
import assert from "node:assert/strict";
import {CONTAINMENT, COOLANT_BANKS, FLOODED_ZONES, FREIGHT_STACKS, HEAT_ZONES, TILE, VENT_NODES} from "./core.mjs";
import {drawFloorZones, drawOutpostFixtures} from "./outpost-fixtures.mjs";

function record({containment=false, ready=true} = {}) {
  const images = [], fills = [], outlines = [];
  const ctx = {
    drawImage: (...args) => images.push(args),
    fillRect: (...args) => fills.push(args),
    strokeRect: (...args) => outlines.push(args)
  };
  const sprites = {
    freight_stack: {complete:ready, naturalWidth:ready ? 512 : 0},
    vent_grille: {complete:ready, naturalWidth:ready ? 384 : 0}
  };
  drawOutpostFixtures(ctx,sprites,containment);
  return {sprites, images, fills, outlines};
}

test("freight sprites fill their exact blocked footprints and vents stay centered on their anchors", () => {
  const {sprites,images} = record();
  assert.deepEqual(images,[
    ...FREIGHT_STACKS.map(s => [sprites.freight_stack,s.x*TILE,s.y*TILE,s.w*TILE,s.h*TILE]),
    ...VENT_NODES.map(v => [sprites.vent_grille,v.x-12,v.y-7,24,14])
  ]);
  const {images: fallbackImages, fills, outlines} = record({ready:false});
  assert.equal(fallbackImages.length,0);
  assert.deepEqual(fills,images.map(draw => draw.slice(1)));
  assert.deepEqual(outlines,fills);
});

test("the containment shutter owns its anchor without a second grille underneath", () => {
  const {sprites,images} = record({containment:true});
  const vents = images.filter(draw => draw[0] === sprites.vent_grille);
  assert.deepEqual(vents.map(draw => draw.slice(1)),VENT_NODES
    .filter(v => v.id !== CONTAINMENT.vent.id).map(v => [v.x-12,v.y-7,24,14]));
});

test("zone textures repeat at a world-aligned two-tile period and stop at the simulation boundaries", () => {
  const groups = [FLOODED_ZONES, COOLANT_BANKS, HEAT_ZONES];
  const poses = ["flooded_floor", "coolant_floor", "heat_floor"];
  const sprites = Object.fromEntries(poses.map(id => [id, {id, complete:true, naturalWidth:256, naturalHeight:256}]));
  const draws = [], patterns = [];
  const ctx = {
    createPattern(image, repeat) {
      const pattern = {id:image.id, repeat, setTransform(matrix) { this.matrix = matrix; }};
      patterns.push(pattern);
      return pattern;
    },
    fillRect(...rect) { draws.push([this.fillStyle,...rect]); }
  };
  drawFloorZones(ctx,sprites);
  assert.deepEqual(patterns.map(p => p.id),poses);
  for (const pattern of patterns) {
    assert.equal(pattern.repeat,"repeat");
    assert.deepEqual(pattern.matrix,{a:2*TILE/256,b:0,c:0,d:2*TILE/256,e:0,f:0});
  }
  const expected = groups.flatMap((zones,i) => zones.map(z => [patterns[i],z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE]));
  assert.deepEqual(draws,expected);
  draws.length = 0;
  drawFloorZones(ctx,sprites);
  assert.equal(patterns.length,3);
  assert.deepEqual(draws,expected);
});

test("floor overlays retain their identifying tint while textures load", () => {
  const tints = new Set();
  const ctx = {fillRect() { tints.add(this.fillStyle); }};
  const missing = {complete:false, naturalWidth:0};
  drawFloorZones(ctx,{flooded_floor:missing, coolant_floor:missing, heat_floor:missing});
  assert.deepEqual(tints,new Set(["#315b7077","#a8c4ce38","#9f583f77"]));
});
