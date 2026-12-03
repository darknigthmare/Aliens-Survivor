import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {advanceRomulusHugger,validRomulusHugger} from "./world-romulus-huggers.mjs";
import {consumeField,observeField} from "./field-cues.mjs";
import {RENAISSANCE_CUES} from "./field-audio.mjs";

function encounter({distance=2.1,checked=[0],zone="renaissance-passage"}={}) {
  const state={result:"playing",time:1,tick:60,hp:100,hurt:0,shotAt:-100,checked,
    player:{x:distance,y:0,moving:false,travelHeading:0}};
  const enemy={kind:"romulus_hugger",x:0,y:0,moving:false,heading:0};
  observeField(state);
  return {state,enemy,zone:{id:zone}};
}
function advance({zone,state,enemy},frames,{quiet=false,wall=Infinity}={}) {
  for (let i=0;i<frames;i++) {
    state.time+=1/60; state.tick++; state.hurt=Math.max(0,state.hurt-1/60);
    enemy.moving=false;
    advanceRomulusHugger(zone,state,enemy,1/60,(x,y,r)=>x+r>=wall,
      (a,b)=>Math.max(a.x,b.x)<wall,quiet);
  }
}
test("parasites emerge on cryofuel removal and heat attracts them in the unregulated lab",()=>{
  const en=encounter({distance:5,checked:[],zone:"renaissance-cryo"});
  advance(en,60);
  assert.equal(en.enemy.hunt,undefined);
  en.state.checked.push(0);
  advance(en,6,{quiet:true});
  assert.equal(en.enemy.hunt.phase,"stalk");
  assert.ok(en.enemy.x>0 && en.enemy.x<.3);
});
test("matched heat hides a careful approach but footsteps, gunfire and physical touch disclose it",()=>{
  const en=encounter({distance:3.9,checked:[0,1]});
  en.state.player.moving=true;
  advance(en,60,{quiet:true});
  assert.equal(en.enemy.hunt.phase,"search");
  assert.equal(en.enemy.x,0);
  advance(en,1);
  assert.equal(en.enemy.hunt.phase,"stalk");
  en.state.player.moving=false;en.state.shotAt=en.state.time;
  advance(en,1,{quiet:true});
  assert.equal(en.enemy.hunt.phase,"stalk");
  en.state.player.x=en.enemy.x+.6;en.state.shotAt=-100;
  advance(en,1,{quiet:true});
  assert.equal(en.enemy.hunt.phase,"brace");
});
test("the audible warning locks a bearing and a sidestep clears the fingers",()=>{
  const en=encounter();
  advance(en,1);
  assert.equal(en.enemy.hunt.phase,"brace");
  const copy=JSON.parse(JSON.stringify(en.enemy));
  assert.ok(validRomulusHugger(copy,en.state));
  en.state.player.y=1.3;
  advance(en,56);
  assert.equal(en.enemy.hunt.phase,"leap");assert.equal(en.enemy.heading,0);
  advance(en,16);
  assert.equal(en.state.hp,100);assert.equal(en.enemy.hunt.phase,"settle");
  assert.deepEqual(consumeField(en.state).map(c=>c.id),["huggerTap","leap"]);
});
test("a centerline attachment ends the expedition; a glancing catch causes one wound",()=>{
  const hit=encounter();
  advance(hit,80);
  assert.equal(hit.state.result,"lost");
  assert.equal(hit.enemy.hunt.phase,"attached");
  assert.equal(hit.state.hp,0);
  assert.equal(hit.enemy.heading,Math.PI);
  assert.ok(validRomulusHugger(hit.enemy,hit.state));
  const graze=encounter();
  advance(graze,1);
  graze.state.player.y=.5;
  advance(graze,75);
  assert.equal(graze.state.hp,86);
  assert.equal(graze.state.result,"playing");
  assert.equal(graze.enemy.hunt.phase,"settle");
});
test("a bulkhead blocks detection and interrupts an already committed leap",()=>{
  const en=encounter();
  advance(en,2,{wall:1});
  assert.equal(en.enemy.hunt.phase,"search");
  advance(en,44);
  assert.equal(en.enemy.hunt.phase,"leap");
  advance(en,35,{wall:1});
  assert.equal(en.enemy.hunt.phase,"settle");assert.ok(en.enemy.x<1);
  assert.equal(en.state.hp,100);
});
test("restoring a parasite mid-leap preserves heading, time, gait and collision outcome",()=>{
  const en=encounter();
  advance(en,47);
  const restored=JSON.parse(JSON.stringify(en));
  assert.ok(validRomulusHugger(restored.enemy,restored.state));
  advance(en,30);advance(restored,30);
  assert.deepEqual(en.enemy,restored.enemy);assert.deepEqual(en.state,restored.state);
  for (const change of [{phase:"fly"},{left:9},{gait:2}])
    assert.equal(validRomulusHugger({...en.enemy,hunt:{...en.enemy.hunt,...change}},en.state),false);
  assert.equal(validRomulusHugger(en.enemy,{...en.state,result:"playing"}),false);
  assert.equal(validRomulusHugger({...en.enemy,kind:"hugger"},en.state),false);
});
test("Renaissance air, claw taps and clasp fill their own PCM intervals",()=>{
  const wav=readFileSync(new URL("../assets/audio/renaissance-huggers.wav",import.meta.url));
  assert.equal(wav.readUInt32LE(24),24000);
  const pcm=wav.indexOf("data")+8;
  let last=-1;
  for(const [id,[start,length]] of Object.entries(RENAISSANCE_CUES)) {
    assert.ok(start>last && pcm+2*(start+length)<=wav.length,id);
    let energy=0;
    for(let i=start;i<start+length;i++) energy+=(wav.readInt16LE(pcm+i*2)/32768)**2;
    assert.ok(Math.sqrt(energy/length)>.02,id);
    last=start+length-1;
  }
});
