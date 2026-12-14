import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {weatherPcm,WEATHER_FILES,WEATHER_RATE,WEATHER_SECONDS} from "./weather-audio-v155.mjs";
import {WEATHER_CUES} from "./field-audio.mjs";

test("les trois WAV ORI sont distincts, reproductibles, bornés et raccordables en boucle",()=>{
  const hashes=new Set();
  for(const [name,file] of Object.entries(WEATHER_FILES)){
    const wav=readFileSync(new URL("../assets/audio/v155/"+file,import.meta.url)),pcm=weatherPcm(name);
    assert.equal(wav.toString("ascii",0,4),"RIFF");assert.equal(wav.toString("ascii",8,12),"WAVE");
    assert.equal(wav.readUInt16LE(20),1);assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt32LE(24),WEATHER_RATE);assert.equal(wav.readUInt16LE(34),16);
    assert.equal(wav.readUInt32LE(40),pcm.length*2);
    assert.equal(pcm.length,WEATHER_RATE*WEATHER_SECONDS);
    assert.deepEqual(WEATHER_CUES[name],[0,pcm.length]);
    assert.deepEqual(weatherPcm(name),pcm);
    let peak=0,sum=0,squares=0;
    for(let i=0;i<pcm.length;i++){
      assert.equal(wav.readInt16LE(44+2*i),Math.round(pcm[i]*32767)||0);
      peak=Math.max(peak,Math.abs(pcm[i]));sum+=pcm[i];squares+=pcm[i]**2;
    }
    assert.ok(peak>.4&&peak<.45);assert.ok(Math.abs(sum/pcm.length)<.00001);
    assert.ok(Math.sqrt(squares/pcm.length)>.05&&Math.sqrt(squares/pcm.length)<.16);
    assert.ok(Math.abs(pcm[0]-pcm.at(-1))<.00003);
    hashes.add(createHash("sha256").update(wav).digest("hex"));
  }
  assert.equal(hashes.size,3);assert.equal(weatherPcm("film-master"),null);
});

let index=0;
const flush=async()=>{for(let i=0;i<16;i++)await Promise.resolve();};
async function mixer(t,delayWeather=false){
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
    createDynamicsCompressor(){return {...node("limiter"),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    async decodeAudioData(data){return {tag:data.url};}
    createBufferSource(){
      const source={...node("source"),playbackRate:{value:1},
        start(time,offset,duration){this.started={time,offset,duration};sources.push(this);},
        stop(time=context.currentTime){this.stopAt=time;}};
      return source;
    }
    async suspend(){this.state="suspended";}
    async resume(){this.state="running";}
    advance(dt){this.currentTime+=dt;for(const source of sources)if(source.stopAt<=this.currentTime&&!source.ended){source.ended=true;source.onended?.();}}
  }
  const fake={AudioContext,addEventListener:(name,fn)=>{listeners[name]=fn;},
    document:{hidden:false,hasFocus:()=>focused,addEventListener:(name,fn)=>{listeners[name]=fn;}},
    localStorage:{getItem:key=>key==="as-volume"?volume:key==="as-radio-voice"?"0":"1"},
    fetch:url=>{
      const path=String(url);requests.push(path);
      const response={ok:true,arrayBuffer:async()=>({url:path})};
      if(delayWeather&&/hadley-rain|dropship-wash/.test(path))return new Promise(resolve=>pending.push(()=>resolve(response)));
      return Promise.resolve(response);
    }};
  const previous=new Map();
  for(const [key,value] of Object.entries(fake)){
    previous.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,value});
  }
  t.after(()=>{for(const [key,descriptor] of previous)if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];});
  const api=await import("./field-audio.mjs?weather-v155-"+(index++));
  return {api,sources,requests,pending,listeners,document:fake.document,get context(){return context;},
    volume:value=>{volume=value;api.refreshFieldSettings(true);},focus:value=>{focused=value;},
    weather:()=>sources.filter(s=>s.loop&&s.buffer.tag.includes("/v155/")&&!(s.stopAt<=context.currentTime)),
    file:file=>sources.findLast(s=>s.buffer.tag.endsWith(file))};
}

test("le mix de Hadley fond trois couches au maximum sur le bus existant et suit les rafales sans recréer de voix",async t=>{
  const m=await mixer(t),a=m.api;
  a.setFieldAmbience("hadleyWind");a.setFieldWeather({wind:.2,rain:.1,wash:.3,pan:-.5},80);
  assert.equal(m.sources.length,0,"pas de contexte audio avant geste utilisateur");
  await a.playInterfaceCue("confirm");await flush();
  assert.equal(m.weather().length,3);assert.equal(a.refreshFieldSettings(true),true,"effets réduits sans supprimer les repères sonores");
  const wind=m.file("hadley-wind.wav"),rain=m.file("hadley-rain.wav"),wash=m.file("dropship-wash.wav");
  assert.equal(rain.started.offset,2);assert.equal(wash.started.offset,2);
  for(const source of [wind,rain,wash]){assert.equal(source.loopStart,0);assert.equal(source.loopEnd,6);}
  const windBus=wind.connections[0].connections[0];
  assert.equal(rain.connections[0].connections[0].connections[0],windBus);
  assert.equal(wash.connections[0].connections[0].connections[0],windBus);
  assert.equal(windBus.connections[0].kind,"limiter");
  assert.equal(wash.connections[0].connections[0].pan.value,-.5);
  const count=m.sources.length;
  for(let i=0;i<150;i++)a.setFieldWeather({wind:.24,rain:.28,wash:.18,pan:.6},80+i/60);
  assert.equal(m.sources.length,count);assert.equal(rain.connections[0].gain.value,.28);
  assert.equal(wash.connections[0].connections[0].pan.value,.6);
  assert.ok(a.playFieldSound("hordeElite"));
  assert.ok(windBus.gain.events.some(e=>e[0]==="ramp"&&e[1]===.57),"le radar et les alertes baissent aussi la météo");
  a.setFieldAmbience("duct");await flush();m.context.advance(.2);
  assert.equal(m.weather().length,0,"aucune boucle extérieure ne persiste dans les salles");
  a.setFieldWeather({wind:.4,rain:.4,wash:.4,pan:0},85);await flush();assert.equal(m.weather().length,0);
  a.setFieldAmbience("hadleyWind");a.setFieldWeather({wind:.15,rain:.1,wash:0},86);await flush();
  assert.equal(m.weather().length,2);
  for(const file of Object.values(WEATHER_FILES))assert.equal(m.requests.filter(p=>p.endsWith(file)).length,1,"chaque WAV est mis en cache");
  for(let i=0;i<8;i++){
    a.setFieldAmbience("duct");a.setFieldAmbience("hadleyWind");
    a.setFieldWeather({wind:.2,rain:.2,wash:.3},90+i/60);await flush();
    assert.equal(m.weather().length,3,"les traversées rapprochées ne cumulent pas les anciennes couches");
  }
  a.setFieldAmbience(null);assert.equal(m.weather().length,0);
  const paused=m.sources.length;a.setFieldWeather({wind:.3,rain:.3,wash:.3},87);await flush();
  assert.equal(m.sources.length,paused,"un repaint de pause ne réactive pas la météo");
});

test("les chargements différés ne ressuscitent pas la pluie après une pause ou dans un autre monde",async t=>{
  const m=await mixer(t,true),a=m.api;
  await a.playInterfaceCue("confirm");a.setFieldAmbience("hadleyWind");await flush();
  a.setFieldWeather({wind:.2,rain:.2,wash:.3,pan:0},100);await flush();
  assert.equal(m.pending.length,2);a.setFieldAmbience(null);
  const stopped=m.sources.length;for(const resolve of m.pending)resolve();await flush();
  assert.equal(m.sources.length,stopped);assert.equal(m.weather().length,0);
  a.setFieldAmbience("wind");a.setFieldWeather({wind:.4,rain:.4,wash:.4},101);await flush();
  assert.equal(m.weather().length,0,"le vent des autres mondes garde son ancienne ambiance");
});

test("mute, onglet masqué et perte de focus arrêtent les textures sans événements tardifs",async t=>{
  const m=await mixer(t),a=m.api;
  await a.playInterfaceCue("confirm");a.setFieldAmbience("hadleyWind");
  a.setFieldWeather({wind:.2,rain:.2,wash:.3,pan:0},105);await flush();assert.equal(m.weather().length,3);
  m.volume("0");const muted=m.sources.length;
  a.setFieldWeather({wind:.2,rain:.2,wash:.3},106);await flush();assert.equal(m.sources.length,muted);
  const wind=m.file("hadley-wind.wav"),master=wind.connections[0].connections[0].connections[0].connections[0];
  assert.equal(master.gain.value,0);
  m.volume(".5");a.setFieldWeather({wind:.2,rain:.2,wash:.3},107);await flush();assert.equal(m.weather().length,3);
  m.document.hidden=true;m.listeners.visibilitychange();
  assert.equal(m.context.state,"suspended");assert.equal(m.weather().length,0);
  const hidden=m.sources.length;a.setFieldWeather({wind:.4,rain:.4,wash:.4},108);await flush();assert.equal(m.sources.length,hidden);
  m.document.hidden=false;m.focus(false);m.listeners.focus();await flush();assert.equal(m.sources.length,hidden);
  m.focus(true);m.listeners.focus();await flush();a.setFieldWeather({wind:.2,rain:.2,wash:.3},109);await flush();
  assert.equal(m.weather().length,3);m.listeners.blur();assert.equal(m.context.state,"suspended");assert.equal(m.weather().length,0);
});
