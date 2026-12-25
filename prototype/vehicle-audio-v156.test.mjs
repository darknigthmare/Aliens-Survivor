import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {VEHICLE_AUDIO_RATE,VEHICLE_AUDIO_CUES,VEHICLE_AUDIO_FILES,vehiclePcm} from "./vehicle-audio-v156.mjs";

test("trois WAV ORI distincts reproduisent les recettes et gardent leurs raccords/enveloppes",()=>{
  const hashes=new Set();
  for(const [id,file] of Object.entries(VEHICLE_AUDIO_FILES)){
    const pcm=vehiclePcm(id),wav=readFileSync(new URL("../assets/audio/v156/"+file,import.meta.url));
    assert.equal(wav.toString("ascii",0,4),"RIFF");assert.equal(wav.toString("ascii",8,12),"WAVE");
    assert.equal(wav.readUInt16LE(20),1);assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),VEHICLE_AUDIO_RATE);assert.equal(wav.readUInt16LE(34),16);
    assert.equal(wav.readUInt32LE(40),pcm.length*2);
    assert.deepEqual(VEHICLE_AUDIO_CUES[id],[0,pcm.length]);assert.deepEqual(vehiclePcm(id),pcm);
    let peak=0,sum=0,squares=0;
    for(let i=0;i<pcm.length;i++){
      assert.equal(wav.readInt16LE(44+i*2),Math.round(pcm[i]*32767)||0);
      peak=Math.max(peak,Math.abs(pcm[i]));sum+=pcm[i];squares+=pcm[i]**2;
    }
    assert.ok(peak>.4&&peak<.58);assert.ok(Math.abs(sum/pcm.length)<.001);
    assert.ok(Math.sqrt(squares/pcm.length)>.05&&Math.sqrt(squares/pcm.length)<.23);
    if(id==="apcDrive")assert.ok(Math.abs(pcm[0]-pcm.at(-1))<.00003);
    else {assert.equal(pcm[0],0);assert.equal(pcm.at(-1),0);}
    hashes.add(createHash("sha256").update(wav).digest("hex"));
  }
  assert.equal(hashes.size,3);assert.equal(vehiclePcm("__proto__"),null);
});

let index=0;
const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve();};
async function mixer(t,delay=false){
  const sources=[],nodes=[],requests=[],pending=[],listeners={};
  let context,volume="1",focused=true;
  const param=()=>({value:1,events:[],setTargetAtTime(...args){this.events.push(["target",...args]);this.value=args[0];},
    cancelAndHoldAtTime(){},linearRampToValueAtTime(...args){this.events.push(["ramp",...args]);this.value=args[0];}});
  const node=kind=>{const n={kind,connections:[],connect(to){this.connections.push(to);},disconnect(){this.disconnected=true;}};nodes.push(n);return n;};
  class AudioContext{
    constructor(){context=this;this.destination=node("destination");}
    state="running";currentTime=1;
    createGain(){return {...node("gain"),gain:param()};}
    createStereoPanner(){return {...node("pan"),pan:param()};}
    createBiquadFilter(){return {...node("filter"),frequency:param(),Q:param()};}
    createDynamicsCompressor(){return {...node("limiter"),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    createBuffer(ch,length,hz){const data=new Float32Array(length);return {tag:"generated",getChannelData:()=>data};}
    async decodeAudioData(data){return {tag:data.url};}
    createBufferSource(){return {...node("source"),playbackRate:param(),
      start(time,offset,duration){this.started={time,offset,duration};sources.push(this);},
      stop(time=context.currentTime){this.stopAt=time;}};}
    async suspend(){this.state="suspended";}
    async resume(){this.state="running";}
    advance(dt){this.currentTime+=dt;for(const source of sources)if(!source.ended&&
      (source.stopAt<=this.currentTime||source.started.duration&&source.started.time+source.started.duration<=this.currentTime)){
      source.ended=true;source.onended?.();}}
  }
  const fake={AudioContext,addEventListener:(name,fn)=>{listeners[name]=fn;},
    document:{hidden:false,hasFocus:()=>focused,addEventListener:(name,fn)=>{listeners[name]=fn;}},
    localStorage:{getItem:key=>key==="as-volume"?volume:key==="as-radio-voice"?"0":"1"},
    fetch:url=>{
      const path=String(url);requests.push(path);const response={ok:true,arrayBuffer:async()=>({url:path})};
      if(delay&&path.includes("/v156/"))return new Promise(resolve=>pending.push(()=>resolve(response)));
      return Promise.resolve(response);
    }};
  const previous=new Map();
  for(const [key,value] of Object.entries(fake)){
    previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  t.after(()=>{for(const [key,descriptor] of previous)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];});
  const api=await import("./field-audio.mjs?vehicle-v156-"+(index++));
  return {api,sources,requests,pending,listeners,document:fake.document,get context(){return context;},
    volume:value=>{volume=value;api.refreshFieldSettings(true);},focus:value=>{focused=value;},
    loops:()=>sources.filter(s=>s.loop&&s.buffer.tag.endsWith("apc-drive.wav")&&!s.ended&&!(s.stopAt<=context.currentTime)),
    file:file=>sources.findLast(s=>s.buffer.tag.endsWith(file))};
}

test("APC : une boucle suit vitesse, pan et occlusion sur le bus ducké sans recréer de sources",async t=>{
  const m=await mixer(t),a=m.api;
  a.setFieldAmbience("hadleyWind");a.setFieldVehicle({level:.2,pan:-.5,rate:.8},10);
  assert.equal(m.sources.length,0,"pas de son avant geste utilisateur");
  await a.playInterfaceCue("confirm");await flush();assert.equal(m.loops().length,1);
  const source=m.file("apc-drive.wav"),filter=source.connections[0],gain=filter.connections[0],pan=gain.connections[0],bus=pan.connections[0];
  assert.equal(source.loopEnd,4);assert.equal(source.started.offset,2);assert.equal(source.playbackRate.value,.8);
  assert.equal(filter.type,"lowpass");assert.equal(filter.frequency.value,4800);
  assert.equal(gain.gain.value,.2);assert.equal(pan.pan.value,-.5);assert.equal(bus.connections[0].kind,"limiter");
  const count=m.sources.length;
  for(let i=0;i<180;i++)a.setFieldVehicle({level:.08,pan:.6,rate:1.35,occluded:true},10+i/60);
  assert.equal(m.sources.length,count);assert.equal(filter.frequency.value,950);assert.equal(source.playbackRate.value,1.35);
  assert.equal(gain.gain.value,.08);assert.equal(pan.pan.value,.6);
  assert.ok(a.playFieldSound("hordeElite"));assert.ok(bus.gain.events.some(e=>e[0]==="ramp"&&e[1]===.57));
  a.setFieldVehicle({level:0},14);m.context.advance(.2);assert.equal(m.loops().length,0);
  for(let i=0;i<12;i++){
    a.setFieldVehicle({level:.2,rate:1},15+i);a.setFieldVehicle({level:0},15+i+.01);
    a.setFieldVehicle({level:.2,rate:1},15+i+.02);m.context.advance(.2);assert.equal(m.loops().length,1);
  }
  assert.equal(m.requests.filter(p=>p.endsWith("apc-drive.wav")).length,1);
  a.setFieldAmbience("duct");m.context.advance(.2);assert.equal(m.loops().length,0);
});

test("les deux transitions utilisent leurs WAV et interrompent la précédente sans replay de chargement",async t=>{
  const m=await mixer(t),a=m.api;
  await a.playInterfaceCue("confirm");a.setFieldAmbience("hadleyWind");await flush();
  const lift=a.playFieldSound("jetLift",.25,.6);
  assert.ok(lift.source.buffer.tag.endsWith("cheyenne-lift.wav"));assert.equal(lift.source.started.duration,1.9);
  assert.equal(lift.gain.gain.value,.6);assert.equal(lift.stereo.pan.value,.25);
  const settle=a.playFieldSound("jetSettle",-.25,.55);
  assert.ok(settle.source.buffer.tag.endsWith("cheyenne-settle.wav"));assert.equal(settle.source.started.duration,1.55);
  assert.equal(lift.source.stopAt,m.context.currentTime+.025);
  a.setFieldAmbience(null);assert.equal(settle.source.stopAt,m.context.currentTime+.025);
  const stopped=m.sources.length;m.context.advance(2);
  assert.equal(a.playFieldSound("jetLift"),undefined);assert.equal(m.sources.length,stopped);
  a.setFieldAmbience("hadleyWind");await flush();assert.equal(m.sources.length,stopped+1,"seul le fond reprend");
  assert.equal(m.sources.filter(s=>/cheyenne-(lift|settle)/.test(s.buffer.tag)).length,2);
});

test("chargements différés : secours court immédiat, aucune transition tardive ni boucle après pause",async t=>{
  const m=await mixer(t,true),a=m.api;
  await a.playInterfaceCue("confirm");a.setFieldAmbience("hadleyWind");await flush();
  a.setFieldVehicle({level:.2,rate:1},12);
  assert.equal(m.pending.length,3);assert.equal(m.loops().length,0);
  const fallback=a.playFieldSound("jetLift");assert.equal(fallback.source.buffer.tag,"generated");
  a.setFieldAmbience(null);const count=m.sources.length;
  for(const resolve of m.pending)resolve();await flush();assert.equal(m.sources.length,count);
  a.setFieldVehicle({level:.3},13);assert.equal(m.loops().length,0);
  a.setFieldAmbience("hadleyWind");await flush();assert.equal(m.loops().length,0,"la demande de boucle a été effacée");
  a.setFieldVehicle({level:.2,rate:1},14);assert.equal(m.loops().length,1);
  assert.equal(m.sources.filter(s=>/cheyenne-(lift|settle)/.test(s.buffer.tag)).length,0);
});

test("mute, focus, onglet masqué et effets réduits conservent les garde-fous du mixeur",async t=>{
  const m=await mixer(t),a=m.api;
  await a.playInterfaceCue("confirm");a.setFieldAmbience("hadleyWind");await flush();
  assert.equal(a.refreshFieldSettings(true),true,"effets réduits compatibles avec les repères sonores");
  a.setFieldVehicle({level:.2,rate:1},20);const lift=a.playFieldSound("jetLift");
  m.volume("0");m.context.advance(.1);assert.equal(m.loops().length,0);assert.ok(lift.source.ended);
  const muted=m.sources.length;a.setFieldVehicle({level:.3},21);assert.equal(a.playFieldSound("jetSettle"),undefined);
  assert.equal(m.sources.length,muted);
  m.volume(".5");a.setFieldVehicle({level:.2,rate:1},22);assert.equal(m.loops().length,1);
  m.document.hidden=true;m.listeners.visibilitychange();assert.equal(m.context.state,"suspended");assert.equal(m.loops().length,0);
  const hidden=m.sources.length;a.setFieldVehicle({level:.3},23);assert.equal(a.playFieldSound("jetSettle"),undefined);
  assert.equal(m.sources.length,hidden);
  m.document.hidden=false;m.focus(false);m.listeners.focus();await flush();assert.equal(m.sources.length,hidden);
  m.context.state="running";a.setFieldVehicle({level:.3},24);assert.equal(a.playFieldSound("jetSettle"),undefined);
  assert.equal(m.sources.length,hidden,"pas de son même si un contexte sans focus est encore running");
  m.focus(true);m.listeners.focus();await flush();a.setFieldVehicle({level:.2,rate:1},25);assert.equal(m.loops().length,1);
  m.listeners.blur();assert.equal(m.context.state,"suspended");assert.equal(m.loops().length,0);
});
