import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {hadleyWeather,radioCaption,updateRadio} from "./world-atmosphere.mjs";
import {drawHadleyLight,drawMist,drawVentWarning,ventPin} from "./world-atmosphere-art.mjs";
import {cameraFor,drawScene,drawChart,mapProjection} from "./world-render.mjs";
import {expeditionPins} from "./world-team-art.mjs";
import {mobilize} from "./world-specialists.mjs";
import {defensePins} from "./world-defense-art.mjs";
import {radioPcm} from "./radio-audio.mjs";

function paint(render){
  let depth=0;
  const calls=[];
  const ctx=new Proxy({measureText:t=>({width:t.length*7}),
    createRadialGradient:(...args)=>{calls.push(["gradient",...args]);return {addColorStop(){}};},
    createLinearGradient:()=>({addColorStop(){}})
  },{get(target,k){
    return target[k]??((...args)=>{
      if(k==="save")depth++;
      if(k==="restore")assert.ok(--depth>=0);
      for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),k);
      calls.push([k,...args]);
    });
  }});
  render(ctx);assert.equal(depth,0);
  return calls;
}

test("les fronts et rafales changent sans sauts, les effets réduits figent la dérive",()=>{
  assert.ok(hadleyWeather(80).rain>hadleyWeather(0).rain+.5);
  for(let t=0;t<1200;t+=5){
    const now=hadleyWeather(t);
    for(const k of ["rain","mist"])assert.ok(now[k]>0&&now[k]<1);
    const dx=hadleyWeather(t+.001).drift-now.drift;
    assert.ok(Math.abs(dx/.001-now.velocity)<.01);
    assert.deepEqual(hadleyWeather(t,true),hadleyWeather(0,true));
  }
});

test("le relief de fumée et les deux couches de brume ne modifient pas la partie",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone),camera=cameraFor(z,s,660,390);
  const vent={kind:"ambush",x:s.player.x+8,y:s.player.y,remaining:2};
  const before=encodeWorld(s);
  const draw=(time,reduced=false)=>paint(ctx=>{
    const sky=hadleyWeather(time,reduced);
    drawHadleyLight(ctx,s,z,camera,sky);
    drawVentWarning(ctx,vent,camera,sky);
    drawMist(ctx,camera,sky,true);
  });
  assert.notDeepEqual(draw(0),draw(1));
  assert.deepEqual(draw(0,true),draw(1,true));
  assert.deepEqual(paint(ctx=>drawVentWarning(ctx,{...vent,x:1},camera,hadleyWeather(0))),[]);
  assert.equal(encodeWorld(s),before);
  const testBeam=walls=>paint(ctx=>drawHadleyLight(ctx,{...s,player:{x:1,y:1,heading:0}},
    {...z,walls,props:[]},camera,hadleyWeather(0))).filter(([name])=>name==="lineTo");
  assert.ok(testBeam([]).some(([,x])=>x>9));
  assert.ok(testBeam([[4,-8,.1,18]]).every(([,x])=>x<=3.00001));
});

test("la radio priorise le conduit, suit les secours et ne rejoue pas le journal à la reprise",()=>{
  const s=beginWorld(hadley);
  updateRadio(s);assert.equal(radioCaption(s),null);
  s.time=.2;updateRadio(s);assert.match(radioCaption(s).text,/Liaison/);
  const initial=radioCaption(s);
  updateRadio(s);assert.equal(radioCaption(s),initial);
  s.time=1;s.civilians[0].state="located";updateRadio(s);
  assert.equal(radioCaption(s).speaker,"Secours");
  s.pack.warning={zone:s.zone,kind:"ambush",remaining:2.5,x:1016,y:448};
  const before=encodeWorld(s);
  updateRadio(s);
  assert.match(radioCaption(s).text,/conduit/);
  assert.equal(encodeWorld(s),before);
  s.time=2;s.civilians[0].state="down";updateRadio(s);
  assert.match(radioCaption(s).text,/conduit/);
  s.time=3.6;s.pack.warning=null;updateRadio(s);assert.equal(radioCaption(s),null);
  s.time=4;s.civilians[0].state="escorted";updateRadio(s);
  assert.match(radioCaption(s).text,/abri/);
  const copy=structuredClone(s);
  updateRadio(copy);assert.equal(radioCaption(copy),null);
  s.zone="operations";updateRadio(s);assert.equal(radioCaption(s),null);
  s.operations.phase="powered";updateRadio(s);assert.match(radioCaption(s).text,/Courant/);
  s.result="lost";assert.equal(radioCaption(s),null);
});

test("les six insignes, les défenses et le conduit partagent la projection sans masquer le joueur",()=>{
  const s=beginWorld(hadleyHorde),z=getZone(hadleyHorde,s.zone);
  mobilize(hadleyHorde,s);
  s.pack.warning={kind:"horde",zone:s.zone,x:s.player.x+8,y:s.player.y-5,remaining:2};
  s.defense.items.push({id:1,kind:"generator",zone:s.zone,x:s.player.x+8,y:s.player.y+7,hp:80,radius:.7,heading:0});
  const w=164,h=140,view={x:s.player.x,y:s.player.y,zoom:10};
  const pr=mapProjection(z,w,h,view),vent=ventPin(s,z,pr);
  const pins=expeditionPins(hadleyHorde,s,z,w,h,pr);
  for(const kind of ["marine","scout","medic","engineer","synthetic","pilot"])
    assert.ok(pins.some(p=>p.kind===kind));
  const [g]=defensePins(s,z,pr);
  for(const p of pins){
    assert.ok(Math.hypot(p.x-vent.x,p.y-vent.y)>=20);
    assert.ok(Math.abs(g.x-p.x)>=14||Math.abs(g.y-p.y)>=14);
  }
  const chart=paint(ctx=>drawChart(ctx,w,h,hadleyHorde,s,z,null,view));
  assert.ok(chart.some(([op,x,y])=>op==="translate"&&x===vent.x&&y===vent.y));
  s.pack.warning.zone="operations";
  assert.equal(ventPin(s,z,pr),undefined);
});

test("les renforts vivants sont dessinés une seule fois dans le secteur et la caméra actifs",()=>{
  const s=beginWorld(hadley);mobilize(hadley,s);
  const frame={complete:true,naturalWidth:16},creature={...frame},pistol={...frame};
  const art={tiles:{wetScree:{}},props:{},patterns:new Map(),vehicles:{},
    creatures:{prowl_a:creature},marine:{legs:{idle:frame},torso:{unarmed:frame,m41a:frame,
      service_pistol:pistol,tracker_read:frame}}};
  const contact={zone:s.zone,x:s.player.x+5,y:s.player.y,kind:"warrior",hp:45,heading:0,moving:false};
  s.pack.enemies=[contact,{...contact,hp:0},{...contact,zone:"operations"},{...contact,x:1800}];
  const render=()=>paint(ctx=>drawScene(ctx,660,380,hadley,s,art,null));
  const calls=render();
  assert.equal(calls.filter(([op,img])=>op==="drawImage"&&img===creature).length,1);
  // Le médecin porte aussi un pistolet. Chaque renfort visible ajoute
  // exactement un torse équipé, indépendamment du dessin du paquetage.
  const count=commands=>commands.filter(([op,img])=>op==="drawImage"&&img===pistol).length;
  assert.equal(count(calls),4);
  const [engineer,synthetic,pilot]=s.squad.members.slice(3);
  engineer.zone="operations";assert.equal(count(render()),3);
  synthetic.x=1800;assert.equal(count(render()),2);
  pilot.aboard=true;assert.equal(count(render()),1);
});

test("les deux indicatifs ont des enveloppes finies, distinctes et reproductibles",()=>{
  const a=radioPcm("radioLink"),b=radioPcm("radioAlarm");
  assert.notEqual(a.length,b.length);
  for(const pcm of [a,b]){
    assert.ok(pcm.length<24000*.5);
    assert.equal(Math.abs(pcm[0]),0);
    assert.equal(Math.abs(pcm.at(-1)),0);
    assert.ok(pcm.every(x=>Math.abs(x)<.66));
    assert.ok(pcm.some(x=>Math.abs(x)>.2));
  }
  assert.deepEqual(radioPcm("radioAlarm"),b);
  assert.equal(radioPcm("alarm"),null);
});

test("la radio fonctionne sans voix, évite le réseau et respecte pause, volume, onglet et délai",async()=>{
  const starts=[],lines=[],listeners={};
  let ctx,volume="1",optIn="0",cancelled=0;
  const remote={lang:"fr-FR",localService:false},english={lang:"en-US",localService:true};
  const french={lang:"fr-CA",localService:true},available=[remote,english];
  const node=()=>({connect(){},disconnect(){}});
  class AudioContext {
    constructor(){ctx=this;}
    state="running";currentTime=1;
    createGain(){return {...node(),gain:{setTargetAtTime(){},cancelAndHoldAtTime(){},linearRampToValueAtTime(){}}};}
    createDynamicsCompressor(){return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}};}
    async decodeAudioData(data){return data;}
    createBuffer(channels,n,rate){
      assert.equal(channels,1);assert.equal(rate,24000);
      return {getChannelData:()=>new Float32Array(n)};
    }
    createBufferSource(){return {...node(),stop(){},start(){starts.push(this);}};}
    async suspend(){this.state="suspended";}
  }
  const fake={
    AudioContext,localStorage:{getItem:k=>k==="as-volume"?volume:k==="as-radio-voice"?optIn:"1"},
    document:{hidden:false,hasFocus:()=>true,addEventListener(){}},
    addEventListener:(k,fn)=>{listeners[k]=fn;},
    fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(16)}),
    SpeechSynthesisUtterance:class {constructor(text){this.text=text;}},
    speechSynthesis:{getVoices:()=>available,speak:v=>lines.push(v),cancel:()=>{cancelled++;}}
  };
  const original=new Map();
  try{
    for(const [k,v] of Object.entries(fake)){
      original.set(k,Object.getOwnPropertyDescriptor(globalThis,k));
      Object.defineProperty(globalThis,k,{configurable:true,value:v});
    }
    const {playInterfaceCue,setFieldAmbience:bed,refreshFieldSettings:read,playFieldRadio:call}=
      await import("./field-audio.mjs?radio-test");
    call("Pas de contexte.");assert.equal(starts.length,0);
    await playInterfaceCue("confirm");bed("wind");starts.length=0;
    call("Secteur calme.");call("Secteur calme.");
    assert.equal(starts.length,1);assert.equal(lines.length,0);
    optIn="1";read(true);ctx.currentTime+=5;
    call("Voix distante interdite.");assert.equal(lines.length,0);assert.equal(starts.length,2);
    available.push(french);ctx.currentTime+=5;
    call("Renforts.");assert.equal(lines.length,1);assert.equal(lines[0].voice,french);
    assert.ok(lines[0].volume>0&&lines[0].volume<1);
    call("Danger.",true);assert.equal(cancelled,1);assert.equal(lines[1].text,"Danger.");
    bed(null);assert.equal(cancelled,2);
    ctx.currentTime+=5;call("Pause.");assert.equal(lines.length,2);
    bed("duct");call("Reprise.");assert.equal(lines.length,3);
    volume="0";read(true);assert.equal(cancelled,3);
    const count=starts.length;
    ctx.currentTime+=5;call("Son coupé.");assert.equal(starts.length,count);
    volume=".5";read(true);document.hidden=true;call("Masqué.");assert.equal(starts.length,count);
    document.hidden=false;call("Retour.");assert.equal(lines.length,4);assert.ok(lines[3].volume<.5);
    listeners.blur();assert.equal(cancelled,4);assert.equal(ctx.state,"suspended");
  }finally{
    for(const [k,desc] of original)if(desc)Object.defineProperty(globalThis,k,desc);else delete globalThis[k];
  }
});
