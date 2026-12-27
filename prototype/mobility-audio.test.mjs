import test from "node:test";
import assert from "node:assert/strict";
import {mechanicalPcm,mechanicalBank} from "./mobility-audio.mjs";
import {beginWorld,boardOrLeave,flight,stepWorld,interact,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {observeField,consumeField} from "./field-cues.mjs";

test("Six distinct original mono signals are cached per context, deterministic and bounded",()=>{
  const context={createBuffer(ch,length,hz){
    assert.equal(ch,1);assert.equal(hz,24000);
    const data=new Float32Array(length);
    return {getChannelData:()=>data};
  }};
  const peaks=new Set();
  for(const name of ["loaderStep","loaderGrip","loaderLower","jetLift","jetSettle","wheelBrake"]){
    const sample=mechanicalPcm(name),bank=mechanicalBank(context,name);
    assert.deepEqual(bank.buffer.getChannelData(0),sample);
    assert.equal(mechanicalBank(context,name),bank);
    assert.deepEqual(bank.cues[name],[0,sample.length]);
    assert.ok(!sample[0]&&!sample.at(-1));
    const peak=Math.max(...sample.map(Math.abs));
    assert.ok(peak>.25&&peak<.8);
    peaks.add(peak);
  }
  assert.equal(peaks.size,6);
  assert.equal(mechanicalBank(context,"__proto__"),null);
});

test("Cues match loading, actual steps and braking, never replay after loading a save",()=>{
  const s=beginWorld(hadley);
  const cues=()=>consumeField(s).map(c=>c.id);
  observeField(s);
  for(let i=0;i<80;i++)stepWorld(hadley,s,{x:1,y:1},1/60);
  boardOrLeave(hadley,s);cues();
  interact(hadley,s);
  assert.deepEqual(cues(),["loaderGrip"]);
  for(let i=0;i<150;i++)stepWorld(hadley,s,{forward:1},1/60);
  const steps=cues().filter(c=>c==="loaderStep");
  assert.ok(steps.length>=7&&steps.length<=8);
  const loaded=decodeWorld(encodeWorld(s),hadley);
  observeField(loaded);assert.deepEqual(consumeField(loaded),[]);
  for(let i=0;i<30;i++)stepWorld(hadley,s,{brake:true},1/60);
  cues();interact(hadley,s);
  assert.deepEqual(cues(),["loaderLower"]);
  const apc=beginWorld(hadley);
  observeField(apc);boardOrLeave(hadley,apc);
  for(let i=0;i<80;i++)stepWorld(hadley,apc,{forward:true,brake:i>=45},1/60);
  assert.deepEqual(consumeField(apc).map(c=>c.id),["door","wheelBrake"]);
  const shuttle=beginWorld(hadley);
  const {x,y}=shuttle.vehicles[1];
  Object.assign(shuttle.player,{x,y});
  boardOrLeave(hadley,shuttle);
  for(let i=0;i<1200&&shuttle.dropshipTransfer;i++)stepWorld(hadley,shuttle,{},1/60);
  observeField(shuttle);
  flight(hadley,shuttle);flight(hadley,shuttle);
  assert.deepEqual(consumeField(shuttle).map(c=>c.id),["jetLift","jetSettle"]);
});
