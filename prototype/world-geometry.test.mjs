import test from "node:test";
import assert from "node:assert/strict";
import {blocked,clearSight} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";

test("Hadley spatial queries agree with every wall, including seams, corners and long diagonals",()=>{
  const zone=hadley.zones.find(z=>z.id==="lv426");
  // Compare the indexed map with exactly the same geometry split into small
  // non-indexed sectors. Query around every real wall, including tangent hits.
  const groups=[];
  for(let i=0;i<zone.walls.length;i+=24)groups.push({...zone,walls:zone.walls.slice(i,i+24)});
  for(const [x,y,w,h] of zone.walls){
    for (const [cx,cy] of [[x,y],[x+w,y+h],[x+w/2,y],[x,y+h/2],[32*Math.ceil(x/32),32*Math.floor(y/32)]]) {
      for (const r of [.02,.43,.8,2.4]) {
        for(const shift of [-r-.001,-r,0,r,r+.001]){
          const a={x:cx+shift,y:cy};
          assert.equal(blocked(zone,a.x,a.y,r),groups.some(g=>blocked(g,a.x,a.y,r)));
          for(const b of [{x:cx,y:cy+shift},{x:cx-2*r,y:cy+r},{x:cx+65,y:cy-33}])
            assert.equal(clearSight(zone,a,b),groups.every(g=>clearSight(g,a,b)));
        }
      }
    }
  }
});
