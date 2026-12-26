import {test} from "node:test";
import assert from "node:assert/strict";
import {beginWorld,getZone,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyWeather,radioCaption,updateRadio} from "./world-atmosphere.mjs";
import {GRID} from "./world-grid.mjs";
import {RAIL} from "./world-driver.mjs";
import {localSound} from "./world-space-audio.mjs";
import {mechanicalPcm} from "./mobility-audio.mjs";
import {radioPcm} from "./radio-audio.mjs";
import {isFieldAlert} from "./field-cues.mjs";
import {crewShadow,drawRunningLights,drawVehicleGround,drawWetGround,shadowSource,vehicleWake} from "./world-storm-art.mjs";

test("l’appel courant attend un préavis, puis expire sans rejouer le journal",()=>{
  const s=beginWorld(hadley);
  s.time=12;
  s.frontier={log:["listen"],message:{id:"listen",speaker:"Relais",text:"Appel entrant.",until:14}};
  const fresh=structuredClone(s);
  assert.equal(updateRadio(s),undefined);
  assert.deepEqual(radioCaption(s),{speaker:"Relais",text:"Appel entrant."});
  const line=radioCaption(s);
  updateRadio(s);assert.equal(radioCaption(s),line);
  s.time=14;updateRadio(s);assert.equal(radioCaption(s),null);
  s.pack.warning={zone:s.zone,x:s.player.x,y:s.player.y,remaining:2.5};
  s.frontier.message={id:"tower",speaker:"Tour",text:"Retour à la tour.",until:19};
  updateRadio(s);assert.match(radioCaption(s).text,/conduit/);
  s.time=16.5;s.pack.warning=null;updateRadio(s);
  assert.equal(radioCaption(s).speaker,"Tour");
  s.time=19;updateRadio(s);assert.equal(radioCaption(s),null);
  fresh.time=15;updateRadio(fresh);assert.equal(radioCaption(fresh),null);
});

test("l’alarme du réseau distingue la première panne, le blocage et le rétablissement",()=>{
  const s=beginWorld(hadley);
  s.time=35;updateRadio(s);
  s.grid.phase="fault";updateRadio(s);
  assert.match(radioCaption(s).text,/Panne/);
  s.time++;s.grid.cells[0].breach="jammed";updateRadio(s);
  assert.match(radioCaption(s).text,/bloqué/);
  s.time+=4;s.grid.phase="stable";updateRadio(s);
  assert.match(radioCaption(s).text,/rétabli/);
  for(const name of ["gridAlarm","gridBreach","gridReady"])assert.equal(isFieldAlert(name),true);
  const tracks=["gridAlarm","gridBreach","gridReady","fieldDispatch"].map(radioPcm);
  for(const [i,track] of tracks.entries()){
    assert.ok(track.every(x=>Math.abs(x)<.66));
    for(let j=0;j<i;j++)assert.notDeepEqual(track,tracks[j]);
  }
});

test("la proximité distingue moteur du rail mobile, fuite, relais et vol",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone);
  const listen=()=>localSound(s,z,hadleyWeather(0));
  Object.assign(s.player,{x:RAIL.x+20,y:RAIL.y+1});
  Object.assign(s.driver,{phase:"convoy",velocity:12,flight:14});
  assert.equal(listen().name,"railMotor");assert.ok(listen().pan<0);
  s.driver.flight=26;assert.ok(listen().pan>0);
  s.driver.velocity=0;assert.equal(listen().name,undefined);
  Object.assign(s.player,GRID.cells[0].core);
  s.grid.phase="fault";s.grid.cells[0].heat=70;
  assert.equal(listen().name,"gridHum");
  s.grid.cells[0].breach="jammed";assert.equal(listen().name,"ductHiss");
  s.grid.cells[0].isolated=true;assert.equal(listen().name,"gridHum");
  s.seat=s.vehicles.findIndex(v=>v.kind==="dropship");
  s.vehicles[s.seat].airborne=true;assert.equal(listen().name,"flightWhine");
  for(const name of ["railMotor","gridHum","flightWhine"]){
    const pcm=mechanicalPcm(name);
    assert.ok(pcm.every(x=>Math.abs(x)<.65)&&pcm.some(x=>Math.abs(x)>.1));
    assert.equal(Math.abs(pcm[0]),0);assert.equal(Math.abs(pcm.at(-1)),0);
    assert.deepEqual(mechanicalPcm(name),pcm);
  }
});

test("les traces s’estompent, sont bornées et se réinitialisent aux changements de trajet",()=>{
  const v={kind:"apc",x:0,y:0,heading:1.25};
  const prints=vehicleWake(v,0);
  for(let i=1;i<=200;i++){v.x+=.45;vehicleWake(v,i*.01);}
  assert.equal(prints.length,34);
  // Le milieu des traces suit désormais le train arrière, à 3,08 m du pivot.
  const wheel=prints.at(-1);
  assert.ok(Math.abs((wheel.x+wheel.other.x)/2-v.x+3.08*Math.cos(v.heading))<1e-8);
  assert.ok(Math.abs((wheel.y+wheel.other.y)/2-v.y+3.08*Math.sin(v.heading))<1e-8);
  assert.equal(vehicleWake(v,4.9).length,0);
  v.x+=.5;assert.equal(vehicleWake(v,5).length,1);
  v.x+=30;assert.equal(vehicleWake(v,5.1).length,0);
  v.x+=.5;assert.equal(vehicleWake(v,5.2).length,1);
  assert.equal(vehicleWake(v,0).length,0);
  v.x+=.5;assert.equal(vehicleWake(v,.2).length,1);
  assert.equal(vehicleWake(v,.2,true),undefined);
  assert.equal(vehicleWake(v,.3).length,0);
});

test("ombres de proximité, flaques, projections et feux se figent en effets réduits",()=>{
  const s=beginWorld(hadley),p=s.player;
  const scene={props:[{kind:"beacon",x:p.x,y:p.y},{kind:"workLight",x:p.x+4,y:p.y+1}]};
  const c={x:p.x-12,y:p.y-20,w:24,h:40,scale:14};
  assert.equal(shadowSource(s,c,scene),scene.props[1]);
  const generator={kind:"generator",zone:s.zone,x:p.x-2,y:p.y+1};
  s.defense.items.push(generator);assert.equal(shadowSource(s,c,scene),generator);
  for(const v of s.vehicles){v.speed=6;v.airborne=v.kind==="dropship";}
  const before=encodeWorld(s);
  function draw(time,reduced){
    let depth=0;
    const calls=[],sky=hadleyWeather(time,reduced);
    const ctx=new Proxy({},{get:(_,id)=>(...args)=>{
      if(id==="save")depth++;
      if(id==="restore")assert.ok(--depth>=0);
      assert.ok(args.every(Number.isFinite));calls.push([id,...args]);
    }});
    drawWetGround(ctx,scene,c,sky);crewShadow(ctx,p,generator);
    for(const v of s.vehicles){drawVehicleGround(ctx,v,sky);drawRunningLights(ctx,v,true,sky);}
    assert.equal(depth,0);return calls;
  }
  assert.notDeepEqual(draw(0,false),draw(80,false));
  assert.deepEqual(draw(0,true),draw(80,true));
  assert.equal(encodeWorld(s),before);
});
