import test from "node:test";
import assert from "node:assert/strict";
import {drawHabitatDeck,drawHabitatWall,drawHabitatFitting} from "./world-nostromo-art.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {blocked} from "./world-engine.mjs";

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

test("seven Nostromo berths radiate from one hub inside the existing room",()=>{
  const z=otherWorlds.find(w=>w.id==="nostromo").zones[0],berths=z.props.filter(p=>p.model==="nostromo-berth");
  assert.equal(berths.length,7);assert.equal(new Set(berths.map(p=>p.heading)).size,7);
  for(const p of berths){
    assert.ok(Math.abs(Math.hypot(p.x-7.5,p.y-25.5)-2.7)<1e-10);
    assert.ok(Math.abs(Math.atan2(p.y-25.5,p.x-7.5)-p.heading)%(2*Math.PI)<1e-10);
    for(const a of [-1,1])for(const b of [-1,1])assert.equal(blocked(z,p.x+a*p.w/2,p.y+b*p.h/2,.01),false);
    const before=JSON.stringify(p),calls=render(g=>drawHabitatFitting(g,p));
    assert.equal(calls.result,true);assert.ok(calls.calls.some(c=>c[0]==="rotate"&&c[1]===p.heading));
    assert.equal(JSON.stringify(p),before);
  }
});

test("only the Nostromo berths and main mess table use the new fittings",()=>{
  let count=0;
  for(const z of otherWorlds.flatMap(w=>w.zones))for(const p of z.props){
    const {result,calls}=render(g=>drawHabitatFitting(g,p));
    if(result){assert.equal(z.id,"nostromo-a");count++}
    else assert.equal(calls.length,0);
  }
  assert.equal(count,8);
});

test("raised transparent lids project upward in world space at all eight headings",()=>{
  for(let i=0;i<8;i++){
    const heading=i*Math.PI/4,p={x:7,y:21,model:"nostromo-berth",heading};
    const {calls}=render(g=>drawHabitatFitting(g,p));
    const h=(1.19+1.25)*.29,x=1.19-Math.sin(heading)*h,y=-.18-Math.cos(heading)*h;
    assert.ok(calls.some(c=>c[0]==="bezierCurveTo"&&Math.abs(c[5]-x)<1e-10&&Math.abs(c[6]-y)<1e-10));
    const worldX=Math.cos(heading)*x-Math.sin(heading)*y;
    const worldY=Math.sin(heading)*x+Math.cos(heading)*y;
    assert.ok(Math.abs(worldX-(Math.cos(heading)*1.19+Math.sin(heading)*.18))<1e-10);
    assert.ok(Math.abs(worldY-(Math.sin(heading)*1.19-Math.cos(heading)*.18-h))<1e-10);
    const reduced=render(g=>drawHabitatFitting(g,p,true));
    assert.equal(reduced.result,true);
    assert.ok(reduced.calls.some(c=>c[0]==="bezierCurveTo"&&Math.abs(c[5]-x)<1e-10&&Math.abs(c[6]-y)<1e-10));
    assert.ok(reduced.calls.length<calls.length);
  }
});
