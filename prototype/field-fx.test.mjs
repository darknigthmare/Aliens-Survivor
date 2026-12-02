import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FIELD_CUES} from "./field-audio.mjs";
import {consumeField,observeField,signalField} from "./field-cues.mjs";
import {create,step,snapshot} from "./core.mjs";
import {beginWorld,stepWorld,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";

test("each cue is a distinct non-clipping PCM slice, including two loop beds",()=>{
  const bytes=readFileSync(new URL("../assets/audio/field-console.wav",import.meta.url));
  assert.equal(bytes.toString("ascii",8,12),"WAVE");
  assert.equal(bytes.readUInt16LE(22),1);assert.equal(bytes.readUInt32LE(24),24000);
  assert.equal(bytes.readUInt16LE(34),16);
  const payload=bytes.indexOf("data")+8;
  let previousEnd=-1;
  for (const [name,[start,size]] of Object.entries(FIELD_CUES)) {
    assert.ok(start>previousEnd && payload+(start+size)*2<=bytes.length,name);
    let peak=0, total=0;
    for(let i=start;i<start+size;i++) {
      const v=bytes.readInt16LE(payload+i*2)/32768;peak=Math.max(peak,Math.abs(v));total+=v*v;
    }
    assert.ok(peak<.95 && Math.sqrt(total/size)>.015,name);
    previousEnd=start+size;
  }
});
test("render cues are bounded, delivered once, and never replayed into another run",()=>{
  const run={tick:1,zone:"ops"};
  signalField(run,"pulse",0,0);assert.deepEqual(consumeField(run),[]);
  observeField(run);
  for(let i=0;i<90;i++)signalField(run,"metal",i,0);
  assert.equal(consumeField(run).length,64);assert.deepEqual(consumeField(run),[]);
  assert.deepEqual(consumeField({...run}),[]);
});
test("contract tracker ping follows the actual scan; render observers cannot affect simulation",()=>{
  const a=create(426,"weapon_motion_tracker"),b=create(426,"weapon_motion_tracker");
  observeField(a);
  for(let i=0;i<60;i++){step(a,{x:1});step(b,{x:1});}
  const cues=consumeField(a);
  assert.ok(cues.some(e=>e.id==="tracker"&&e.tick===1));
  assert.ok(cues.some(e=>e.id==="step"));
  assert.equal(snapshot(a),snapshot(b));
});
test("expedition muzzle and impacts survive a projectile's lifetime but stay out of the save",()=>{
  const s=beginWorld(hadley);observeField(s);
  const start={...s.player};stepWorld(hadley,s,{fire:true,aim:0},1/60);
  const [shot]=consumeField(s);assert.equal(shot.id,"pulse");assert.equal(shot.x,start.x);
  const target=s.enemies[0];Object.assign(target,{zone:s.zone,x:start.x+3,y:start.y,hp:45});
  for(let i=0;i<8;i++)stepWorld(hadley,s,{},1/60);
  assert.ok(consumeField(s).some(e=>e.id==="acid"));
  assert.ok(!encodeWorld(s).includes('"pulse"'));
});
