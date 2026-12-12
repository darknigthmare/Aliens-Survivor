import {test} from "node:test";
import assert from "node:assert/strict";
import {frameHistory,frameReport,fieldDensity} from "./expedition-performance.mjs";

test("the light field canvas caps density at one and leaves low density screens alone",()=>{
  for(const [dpr,normal,light] of [[3,2,1],[1.5,1.5,1],[1,1,1],[.8,.8,.8],[0,1,1],[NaN,1,1]]){
    assert.equal(fieldDensity(dpr,false),normal);assert.equal(fieldDensity(dpr,true),light);
  }
});
test("only the most recent 30 active seconds contribute to the mean and slow intervals",()=>{
  const h=frameHistory();
  h.sample(0,390,844);h.sample(100,390,844);
  for(let n=1;n<=1500;n++)h.sample(100+20*n,390,844);
  const a=h.read();
  assert.deepEqual(a,{width:390,height:844,frames:1500,ms:30000,fps:50,p95:20,slow:0});
  assert.match(frameReport(a),/50,0 images/);assert.match(frameReport(a),/30,0 s/);
  assert.deepEqual(h.read(),a);
});
test("the 95th percentile uses nearest rank and the slow threshold is strictly over 50 ms",()=>{
  const h=frameHistory();
  for(let n=0;n<20;n++)h.sample(50*n,800,400);
  h.sample(1100,800,400);
  assert.equal(h.read().p95,50);assert.equal(h.read().slow,1);
  h.sample(1165,800,400);
  assert.equal(h.read().p95,65);assert.equal(h.read().slow,2);
});
test("pauses and background intervals are excluded, then rotation and reset clear the sample",()=>{
  const h=frameHistory();
  h.sample(0,780,1688);h.sample(16,780,1688);
  h.suspend();h.sample(70000,780,1688);h.sample(70016,780,1688);
  assert.equal(h.read().ms,32);assert.equal(h.read().frames,2);
  h.sample(70033,1688,780);assert.equal(h.read(),null);
  h.sample(70050,1688,780);assert.equal(h.read().frames,1);
  h.reset();assert.equal(h.read(),null);
  assert.match(frameReport(h.read()),/quelques secondes/);
});
test("a wrapped buffer and isolated stalls still return finite presentation rates",()=>{
  const h=frameHistory();
  for(let i=0;i<20000;i++)h.sample(i*10,480,640);
  assert.equal(h.read().frames,3000);assert.equal(h.read().fps,100);
  h.sample(280000,480,640);h.sample(280020,480,640);
  assert.equal(h.read().frames,1);assert.equal(h.read().ms,20);
});
