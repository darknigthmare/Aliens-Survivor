import test from "node:test";
import assert from "node:assert/strict";
import {drawFieldFx} from "./field-fx.mjs";
import {observeField,signalField,consumeField} from "./field-cues.mjs";
import {refreshFieldSettings} from "./field-audio.mjs";
import {create,step,snapshot} from "./core.mjs";
import {beginWorld,stepWorld,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";

function settings(reduced,action){
  const previous=globalThis.localStorage;
  globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?(reduced?"1":"0"):key==="as-volume"?"0":null};
  refreshFieldSettings(true);
  try{return action()}finally{
    if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;
    refreshFieldSettings(true);
  }
}
function paint(run,light=false){
  const calls=[],stack=[],g=new Proxy({globalAlpha:1,createRadialGradient(...args){
    calls.push(["gradient",...args]);return {addColorStop(){}};
  }},{get(o,key){return o[key]??((...args)=>{
    if(key==="save")stack.push(o.globalAlpha);
    if(key==="restore"){assert.ok(stack.length);o.globalAlpha=stack.pop()}
    for(const n of args)if(typeof n==="number")assert.ok(Number.isFinite(n),key);
    calls.push([key,...args]);
  })}});
  drawFieldFx(g,run,{x:0,y:0},1,false,light);
  assert.equal(stack.length,0);assert.equal(g.globalAlpha,1);
  return calls;
}
function cue(id,angle=0,age=3,light=false){
  const run={tick:240,zone:"field"};observeField(run);signalField(run,id,0,0,angle);run.tick+=age;
  return {run,calls:paint(run,light)};
}
const particles=calls=>calls.filter(([op])=>op==="arc");

test("acid droplets follow each real projectile heading and repeat deterministically",()=>settings(false,()=>{
  for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const {run,calls}=cue("acid",angle);
    const drops=particles(calls);assert.equal(drops.length,9);
    for(const [,x,y] of drops)assert.ok(x*Math.cos(angle)+y*Math.sin(angle)>0,"drop left the projectile's forward half-plane");
    assert.deepEqual(paint(run),calls);
    assert.deepEqual(cue("acid",angle).calls,calls);
  }
  assert.notDeepEqual(cue("acid",0).calls,cue("acid",Math.PI).calls);
}));

test("light and reduced FX bound decorative work while light preserves full alert geometry",()=>{
  const full=settings(false,()=>cue("acid").calls),light=settings(false,()=>cue("acid",0,3,true).calls);
  const reduced=settings(true,()=>cue("acid").calls);
  assert.equal(particles(full).length,9);assert.equal(particles(light).length,3);
  assert.deepEqual(light,reduced);assert.ok(full.some(([op])=>op==="gradient"));
  assert.ok(!light.some(([op])=>op==="gradient"));
  const alert=settings(false,()=>cue("queenBreach").calls);
  assert.deepEqual(settings(false,()=>cue("queenBreach",0,3,true).calls),alert);
  assert.ok(settings(true,()=>cue("queenBreach").calls).length<alert.length);
});

test("the 64-event queue and 48-cue scene retain alert priority in both quality modes",()=>settings(false,()=>{
  for(const light of [false,true]){
    const run={tick:240,zone:"field"};observeField(run);
    for(let i=0;i<64;i++)signalField(run,"metal",i,0);
    signalField(run,"queenWindup",100,0,.4);
    const calls=paint(run,light),anchors=calls.filter(([op])=>op==="translate");
    assert.equal(anchors.length,48);assert.deepEqual(anchors.at(-1),["translate",100,0]);
    assert.deepEqual(consumeField(run),[]);assert.deepEqual(paint(run,light),calls);
    run.tick+=18;
    assert.deepEqual(paint(run,light).filter(([op])=>op==="translate"),[["translate",100,0]]);
    run.tick+=6;assert.deepEqual(paint(run,light),[]);
  }
}));

test("pause, tick expiry, zone changes and restored objects never advance or replay a spray",()=>settings(false,()=>{
  const run=create(426);run.paused=true;observeField(run);signalField(run,"acid",run.p.x,run.p.y,0);
  const before=snapshot(run),fixed=paint(run);
  for(let i=0;i<60;i++)step(run,{x:1});
  assert.equal(snapshot(run),before);assert.deepEqual(paint(run),fixed);
  assert.deepEqual(paint({...run}),[]);
  run.tick+=28;assert.ok(paint(run).length);run.tick++;assert.deepEqual(paint(run),[]);
  signalField(run,"acid",0,0);paint(run);run.zone="elsewhere";assert.deepEqual(paint(run),[]);
}));

test("rendering actual expedition impacts preserves HP, ammunition, stocks and the complete save",()=>settings(false,()=>{
  const rendered=beginWorld(hadley),control=beginWorld(hadley);
  for(const s of [rendered,control]){
    const target=s.enemies[0];Object.assign(target,{zone:s.zone,x:s.player.x+3,y:s.player.y,hp:45});
  }
  observeField(rendered);
  let impact=false;
  for(let i=0;i<12;i++){
    const input={fire:i===0,aim:0};stepWorld(hadley,rendered,input,1/60);stepWorld(hadley,control,input,1/60);
    const cues=consumeField(rendered),hit=cues.find(e=>e.id==="acid");
    if(hit){assert.equal(hit.angle,0);impact=true}
    for(const e of cues)signalField(rendered,e.id,e.x,e.y,e.angle);
    const save=encodeWorld(rendered);paint(rendered,i%2===0);
    assert.equal(encodeWorld(rendered),save);assert.equal(save,encodeWorld(control));
  }
  assert.ok(impact);assert.ok(rendered.enemies[0].hp<45);
}));
