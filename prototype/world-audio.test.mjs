import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld, stepWorld, encodeWorld, decodeWorld} from "./world-engine.mjs";
import {observeField, signalField, consumeField} from "./field-cues.mjs";
import {hadleyHorde} from "./world-horde.mjs";

const advance = s => stepWorld(hadleyHorde,s,{},1/60);
const cues = s => consumeField(s).filter(c=>c.id.startsWith("horde")).map(c=>c.id);
function positioned(elapsed, nextElite=180) {
  const s = beginWorld(hadleyHorde);
  s.time = s.horde.elapsed = elapsed;
  s.horde.nextElite = nextElite;
  s.horde.nextSpawn = 100;
  return s;
}

test("Hadley warnings survive particle saturation once per transition without advancing simulation or replaying on restore",()=>{
  for (const [at, next, cue] of [[82,180,"hordeAssault"],[172,180,"hordeElite"],[352,360,"hordeElite"]]) {
    const s = positioned(at-.01,next), silent = structuredClone(s);
    observeField(s);
    for(let i=0;i<64;i++) signalField(s,"metal",0,0);
    advance(s); advance(silent);
    assert.deepEqual(cues(s),[cue]);
    assert.equal(encodeWorld(s),encodeWorld(silent));
    const back = decodeWorld(encodeWorld(s),hadleyHorde);
    assert.ok(back); observeField(back);
    for(let i=0;i<90;i++) { advance(back); advance(silent); }
    assert.deepEqual(cues(back),[]);
    assert.equal(encodeWorld(back),encodeWorld(silent));
  }
});

test("Hadley warns once before the rush, announces its start, and stays quiet during a level choice",()=>{
  const s = positioned(911.99,1080);
  s.horde.hold=11.99;
  const {x,y}=hadleyHorde.extraction;
  Object.assign(s.player,{x,y});
  observeField(s);
  s.horde.offers=["damage","range","armor"];
  advance(s); assert.deepEqual(cues(s),[]);
  s.horde.offers=[];
  for(let i=0;i<550;i++) advance(s);
  assert.deepEqual(cues(s),["hordeRush","hordeFinale"]);
});

test("Hadley sends a single positional chest cue from an elite defeated on foot or aboard the APC",()=>{
  for (const seat of [-1,0]) {
    const s=positioned(30), p=s.vehicles[seat]??s.player;
    s.seat=seat;
    s.horde.enemies.push({id:s.horde.nextId++,kind:"elite",elite:true,zone:s.zone,
      x:p.x+6,y:p.y,hp:1,heading:0,moving:false});
    observeField(s);
    for(let i=0;i<10;i++) stepWorld(hadleyHorde,s,{fire:seat===0},1/60);
    const items=consumeField(s);
    const [chest]=s.horde.rewards.chests;
    assert.ok(chest);
    assert.deepEqual(items.filter(c=>c.id==="hordeChest").map(c=>[c.x,c.y]),[[chest.x,chest.y]]);
    assert.ok(!items.some(c=>c.id==="power"));
  }
});

test("the expedition mixer shares the alert budget and sample cooldown and honours mute and hidden tabs", async()=>{
  // Isolate fake Web Audio state from other tests in a shared Node process.
  const sources=[], duck=[];
  const node=()=>({connect(){},disconnect(){}});
  class AudioContext {
    state="running"; currentTime=1;
    createGain() {return {...node(),gain:{setTargetAtTime(){},cancelAndHoldAtTime(){},
      linearRampToValueAtTime(value){duck.push(value);}}};}
    createDynamicsCompressor() {return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    async decodeAudioData(data){return data;}
    createBufferSource() {return {...node(),playbackRate:{value:1},stop(){},
      start(time,offset,length){sources.push({source:this,offset,length});}};}
  }
  let volume="1", context;
  const globals={
    AudioContext:class extends AudioContext {constructor(){super();context=this;}},
    addEventListener(){}, document:{hidden:false,hasFocus:()=>true,addEventListener(){}},
    localStorage:{getItem:key=>key==="as-volume"?volume:"1"},
    fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(8)})
  };
  const saved=new Map();
  try {
    for(const [id,value] of Object.entries(globals)){
      saved.set(id,Object.getOwnPropertyDescriptor(globalThis,id));
      Object.defineProperty(globalThis,id,{configurable:true,value});
    }
    const {playInterfaceCue,playFieldSound:play,refreshFieldSettings,FIELD_CUES}=await import("./field-audio.mjs?expedition-audio-test");
    await playInterfaceCue("confirm"); sources.pop().source.onended();
    assert.equal(refreshFieldSettings(true),true,"reduced effects still allow audio");
    const finale=play("hordeFinale");
    assert.equal(finale.source.playbackRate.value,1.2);
    assert.deepEqual([sources[0].offset,sources[0].length],FIELD_CUES.alarm.map(x=>x/24000));
    assert.equal(play("alarm"),undefined);
    assert.equal(play("hordeRush"),undefined);
    assert.deepEqual(duck,[.57]);
    finale.source.onended();
    context.currentTime+=1;
    volume="0";refreshFieldSettings(true);
    assert.equal(play("hordeElite"),undefined);
    volume="1";refreshFieldSettings(true);
    globals.document.hidden=true;
    assert.equal(play("hordeChest"),undefined);
    globals.document.hidden=false;
    for(let i=0;i<13;i++) { context.currentTime+=.04; assert.ok(play("pulse")); }
    assert.equal(play("metal"),undefined);
    for(const cue of ["hordeAssault","hordeElite","hordeChest"])assert.ok(play(cue));
    assert.equal(play("hordeRank"),undefined);
    sources.at(-1).source.onended();
    assert.ok(play("hordeRank"));
  } finally {
    for(const [id,descriptor] of saved) {
      if(descriptor)Object.defineProperty(globalThis,id,descriptor);
      else delete globalThis[id];
    }
  }
});
