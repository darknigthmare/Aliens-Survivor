import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {FIELD_CUES,HIVE_CUES,SEEGSON_CUES,AURIGA_CUES} from "./field-audio.mjs";
import {consumeField,observeField,signalField} from "./field-cues.mjs";
import {create,step,snapshot} from "./core.mjs";
import {beginWorld,stepWorld,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";

for (const [file,cues] of [["field-console.wav",FIELD_CUES], ["hive-control.wav",HIVE_CUES],["seegson-maintenance.wav",SEEGSON_CUES],["auriga-water.wav",AURIGA_CUES]]) {
 test(file+" has bounded, audible PCM cues and seamless loop endpoints",()=>{
  const bytes=readFileSync(new URL("../assets/audio/"+file,import.meta.url));
  assert.equal(bytes.toString("ascii",8,12),"WAVE");
  assert.equal(bytes.readUInt16LE(22),1);assert.equal(bytes.readUInt32LE(24),24000);
  assert.equal(bytes.readUInt16LE(34),16);
  const payload=bytes.indexOf("data")+8;
  let previousEnd=-1;
  for (const [name,[start,size]] of Object.entries(cues)) {
    assert.ok(start>previousEnd && payload+(start+size)*2<=bytes.length,name);
    let peak=0, total=0;
    for(let i=start;i<start+size;i++) {
      const v=bytes.readInt16LE(payload+i*2)/32768;peak=Math.max(peak,Math.abs(v));total+=v*v;
    }
    assert.ok(peak<.95 && Math.sqrt(total/size)>.015,name);
    if (["wind","duct","hive","seegson","aurigaFlooded"].includes(name)) {
      const at = i => bytes.readInt16LE(payload + (start + i) * 2) / 32768;
      assert.ok(Math.abs(at(0) - at(size - 1)) < .025, name+" loop seam");
    }
    previousEnd=start+size;
  }
 });
}
for (const [manifest,cues] of [["seegson-briefing-audio",SEEGSON_CUES],["auriga-transit",AURIGA_CUES]]) {
 test(manifest+" briefing and sound pack reproduce their runtime sources",()=>{
  const read=path=>readFileSync(new URL("../"+path,import.meta.url));
  const sha=path=>createHash("sha256").update(read(path)).digest("hex");
  const batch=JSON.parse(read("data/"+manifest+".v118.json"));
  assert.deepEqual(batch.audio.cues,cues);
  assert.equal(sha(batch.audio.path),batch.audio.sha256);
  assert.equal(sha(batch.audio.generator),batch.audio.generatorSha256);
  for(const frame of batch.illustrations) {
    assert.equal(sha(frame.path),frame.sha256);
    assert.equal(sha(frame.master),frame.masterSha256);
  }
 });
}
test("render cues are bounded, delivered once, and never replayed into another run",()=>{
  const run={tick:1,zone:"ops"};
  signalField(run,"pulse",0,0);assert.deepEqual(consumeField(run),[]);
  observeField(run);
  for(let i=0;i<90;i++)signalField(run,"metal",i,0);
  assert.equal(consumeField(run).length,64);assert.deepEqual(consumeField(run),[]);
  assert.deepEqual(consumeField({...run}),[]);
});
test("a full particle queue still delivers the Queen windup and the locked heading",()=>{
  const run={tick:240,zone:"lift"};
  observeField(run);
  for (let i=0; i<64; i++) signalField(run,"metal",i,0);
  signalField(run,"queenWindup",321,110,.34);
  const cues=consumeField(run);
  assert.equal(cues.length,64);
  assert.deepEqual(cues.at(-1),{id:"queenWindup",x:321,y:110,angle:.34,tick:240,zone:"lift"});
});
test("an empty contract sweep does not sound like a contact; observers cannot affect simulation",()=>{
  const a=create(426,"weapon_motion_tracker"),b=create(426,"weapon_motion_tracker");
  observeField(a);
  for(let i=0;i<60;i++){step(a,{x:1});step(b,{x:1});}
  const cues=consumeField(a);
  assert.ok(!cues.some(e=>e.id==="tracker"||e.id==="trackerContact"));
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
