// node scripts/compare_geometry.mjs /path/to/checkout-at-a68508f
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import assert from "node:assert/strict";
import * as after from "../prototype/world-engine.mjs";
import {hadley} from "../prototype/world-hadley.mjs";

if(!process.argv[2]) throw Error("Provide the original v1.33 checkout");
const before=await import(pathToFileURL(resolve(process.argv[2],"prototype/world-engine.mjs")));
const zone=after.getZone(hadley,"lv426"),pad=hadley.extraction;
let seed=134;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const samples=Array.from({length:25000},(_,i)=>{
  const a={x:pad.x+200*(random()-.5),y:pad.y+200*(random()-.5)};
  const angle=random()*2*Math.PI,length=random()*(i%10===0?200:26);
  return {a,b:{x:a.x+Math.cos(angle)*length,y:a.y+Math.sin(angle)*length},r:[.3,.43,.45,.8][i%4]};
});
function measure(engine) {
  const bits=new Uint8Array(samples.length);
  const start=performance.now();
  for(let i=0;i<samples.length;i++){
    const {a,b,r}=samples[i];
    bits[i]=Number(engine.blocked(zone,a.x,a.y,r))+2*Number(engine.clearSight(zone,a,b));
  }
  return {ms:performance.now()-start,bits};
}
const baseline=measure(before).bits;
assert.deepEqual(measure(after).bits,baseline);
const rows=[];
for(let i=0;i<6;i++) {
  const row={};
  for(const key of (i%2?["after","before"]:["before","after"])){
    const {ms,bits}=measure(key==="after"?after:before);
    assert.deepEqual(bits,baseline);
    row[key]=Number(ms.toFixed(2));
  }
  rows.push(row);
}
function median(key) {
  const times=rows.map(r=>r[key]).sort((a,b)=>a-b);
  return Number(((times[2]+times[3])/2).toFixed(2));
}
console.log(JSON.stringify({version:"1.34",node:process.version,reference:"a68508f",
  scope:"Node CPU, LV-426, 200 m square centred on pad, 90% of segments up to 26 m and 10% up to 200 m. One warm-up, six alternating pairs. No simulation, drawing or FPS measured.",
  walls:zone.walls.length,seed:134,queriesPerRun:samples.length*2,exactParity:true,
  medianMs:{before:median("before"),after:median("after")},rows},null,2));
