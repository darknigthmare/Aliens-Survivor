import test from "node:test";
import assert from "node:assert/strict";
import {drawHabitatDeck,drawHabitatWall} from "./world-nostromo-art.mjs";
import {otherWorlds} from "./world-sites.mjs";

function render(callback){
  const calls=[];let depth=0;
  const gradient={addColorStop(){}};
  const g=new Proxy({createLinearGradient:()=>gradient},{
    set(o,k,v){assert.ok(typeof v!=="number"||Number.isFinite(v),k);o[k]=v;return true},
    get(o,k){if(k in o)return o[k];return(...args)=>{
      assert.ok(args.filter(x=>typeof x==="number").every(Number.isFinite),k);
      if(k==="save")depth++;if(k==="restore")depth--;
      assert.ok(depth>=0);calls.push([k,...args]);
    }}
  });
  const result=callback(g);assert.equal(depth,0);return {result,calls};
}
test("habitation art is restricted to the two Nostromo decks",()=>{
  for(const z of otherWorlds.flatMap(w=>w.zones)){
    const expected=["nostromo-a","nostromo-shuttle"].includes(z.id),before=JSON.stringify(z);
    const floor=render(g=>drawHabitatDeck(g,z,{x:0,y:0,w:8,h:8}));
    const wall=render(g=>drawHabitatWall(g,z.id,[0,0,1.2,6]));
    assert.equal(floor.result,expected);assert.equal(wall.result,expected);
    if(!expected){assert.equal(floor.calls.length,0);assert.equal(wall.calls.length,0)}
    assert.equal(JSON.stringify(z),before);
  }
});
test("habitation wall skins support horizontal, vertical and narrow spans",()=>{
  for(const box of [[0,0,9,1.2],[0,0,1.2,9],[4,2,.08,2],[4,2,2,.08]]){
    const {calls}=render(g=>drawHabitatWall(g,"nostromo-a",box));
    assert.equal(calls.some(([kind])=>kind==="rotate"),box[3]>box[2]);
    assert.ok(calls.some(([kind])=>kind==="clip"));
  }
});
test("offscreen berths are culled and habitat floors remain deterministic",()=>{
  const z=otherWorlds.find(w=>w.id==="nostromo").zones[0];
  const far={x:65,y:40,w:8,h:8},near={x:3,y:20,w:10,h:12};
  const a=render(g=>drawHabitatDeck(g,z,near));
  assert.deepEqual(a,render(g=>drawHabitatDeck(g,z,near)));
  assert.ok(a.calls.filter(([kind])=>kind==="fill").length>render(g=>drawHabitatDeck(g,z,far)).calls.filter(([kind])=>kind==="fill").length);
});
