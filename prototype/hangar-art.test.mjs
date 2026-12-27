import test from "node:test";
import assert from "node:assert/strict";
import {create, DOOR_DEFS, TILE, doorCenter} from "./core.mjs";
import {drawDeckTile, drawBulkhead, drawRelay, drawArchive, drawEvolutionChest} from "./hangar-art.mjs";
import {civilianDoorHandles} from "./civilian-contacts.mjs";

function record() {
  const calls = [];
  const ctx = {};
  for (const method of ["drawImage","fillRect","strokeRect","save","restore","translate","rotate"]) {
    ctx[method] = (...args) => calls.push([method,...args]);
  }
  const sprites = {};
  for (const name of ["bulkhead_closed","bulkhead_open","relay_standby","relay_online","archive_sealed","archive_open","evolution_chest","deck_plate","deck_grate"]) {
    sprites[name] = {name, complete:true, naturalWidth:512};
  }
  return {calls,ctx,sprites};
}

test("sliding leaves cover the four physical tiles in either orientation, clear those tiles when open and retain both jambs", () => {
  for (const door of DOOR_DEFS) {
    const {x,y} = doorCenter(door);
    for (const open of [false,true]) {
      const {calls,ctx,sprites} = record();
      drawBulkhead(ctx,door,open,sprites);
      assert.deepEqual(calls[1],["translate",x,y]);
      assert.deepEqual(calls.filter(c => c[0] === "rotate"),door.h>door.w ? Array.from({length:3},()=>["rotate", Math.PI/2]) : []);
      const [,frame,left,top,width,height] = calls.find(c => c[0] === "drawImage");
      assert.equal(frame,open?sprites.bulkhead_open:sprites.bulkhead_closed);
      assert.equal(width * 390/512,4*TILE);
      assert.equal(left,-width/2);
      assert.equal(height,TILE);
      assert.equal(top,-height/2);
      assert.deepEqual(calls.filter(c=>c[0]==="translate").slice(1),civilianDoorHandles(door,TILE).map(p=>["translate",p.x,p.y]));
      assert.deepEqual(calls.at(-1),["restore"]);
    }
  }
});

test("relay and archive states stay anchored during interaction; the evolution drop is distinct", () => {
  const s = create();
  const {calls,ctx,sprites} = record();
  const cache = s.cacheTerminals[0];
  drawRelay(ctx,s.terminal,sprites);
  s.terminal.activated = true;
  drawRelay(ctx,s.terminal,sprites);
  drawArchive(ctx,cache,sprites);
  cache.claimed = true;
  drawArchive(ctx,cache,sprites);
  drawEvolutionChest(ctx,cache,sprites);
  assert.deepEqual(calls.map(c=>c[1].name),["relay_standby","relay_online","archive_sealed","archive_open","evolution_chest"]);
  assert.deepEqual(calls[0].slice(2),calls[1].slice(2));
  assert.deepEqual(calls[2].slice(2),calls[3].slice(2));
});

test("only passable map cells have deck textures and missing images retain painted fallbacks", () => {
  const {calls,ctx,sprites} = record();
  drawDeckTile(ctx,1,9,7,sprites);
  drawDeckTile(ctx,1,4,7,sprites);
  drawDeckTile(ctx,0,9,7,sprites);
  sprites.deck_plate.complete=false;
  drawDeckTile(ctx,1,4,7,sprites);
  assert.deepEqual(calls.filter(c=>c[0]==="drawImage").map(c=>c[1].name),["deck_grate","deck_plate"]);
  assert.equal(calls.filter(c=>c[0]==="fillRect").length,2);
  sprites.bulkhead_open.complete=false;
  drawBulkhead(ctx,DOOR_DEFS[0],true,sprites);
  assert.equal(calls.filter(c=>c[0]==="fillRect").length,8);
  assert.equal(calls.filter(c=>c[0]==="strokeRect"&&c[1]===-4&&c[2]===-1.5).length,2,"both accessible controls remain visible in the painted fallback");
});
