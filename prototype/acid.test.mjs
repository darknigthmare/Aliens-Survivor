import test from "node:test";
import assert from "node:assert/strict";
import {drawAcid} from "./acid.mjs";

test("acid pools cycle through four surface frames without shifting their danger radius", () => {
  const draw = [], rings = [];
  let fills = 0;
  const ctx = {
    globalAlpha:1,
    save(){}, restore(){}, beginPath(){}, stroke(){}, fill(){ fills++; },
    arc(...args){ rings.push(args); }, drawImage(...args){ draw.push(args); }
  };
  const frames = Array.from({length:4},(_,id)=>({id,complete:true,naturalWidth:512}));
  for (const [radius,lifetime] of [[16,120],[23,240],[30,150],[35,240]]) {
    const pool = {x:111,y:105,r:radius,until:lifetime+500};
    for (const [offset,expected] of [[32,0],[25,0],[24,1],[16,2],[8,3],[1,3]]) {
      const tick = pool.until - offset;
      drawAcid(ctx,pool,tick,frames);
      assert.deepEqual(rings.at(-1),[111,105,radius,0,2*Math.PI]);
      assert.deepEqual(draw.at(-1),[frames[expected],111-radius,105-radius,radius*2,radius*2]);
      drawAcid(ctx,JSON.parse(JSON.stringify(pool)),tick,frames);
      assert.equal(draw.at(-1)[0],frames[expected]);
    }
    const count=rings.length;
    drawAcid(ctx,pool,pool.until,frames);
    assert.equal(rings.length,count);
  }
  frames[0].complete = false;
  drawAcid(ctx,{x:0,y:0,r:16,until:32},0,frames);
  assert.equal(fills,1);
});
