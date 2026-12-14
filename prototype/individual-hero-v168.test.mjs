import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {INDIVIDUAL_SPRITES} from "./individual-sprite-registry-current.mjs";
import {HERO_LOADOUTS_V168} from "./hero-art-v168.mjs";
import {individualHeroLoadoutForView,individualHeroMuzzle,loadIndividualSprite,drawIndividualWeapon} from "./individual-sprites-v145.mjs";
import {drawMarine} from "./marine.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy,step,equipWeapon} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {drawFieldFx} from "./field-fx.mjs";
import {observeField,signalField,consumeField} from "./field-cues.mjs";
import {refreshFieldSettings} from "./field-audio.mjs";

const id=(subject,side)=>subject+"__three_quarter_"+side;
const primary=(run,angle=run.p.marineHeading)=>({id:"pulse",angle,
  emitter:{kind:"player_primary",crewId:run.crewId,weaponId:run.weaponId}});
function prepare(t){
  const saved=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(saved===undefined)delete globalThis.Image;else globalThis.Image=saved;});
  const assets={};
  for(const key of [...Object.keys(HERO_LOADOUTS_V168).flatMap(subject=>[subject,id(subject,"east"),id(subject,"west")]),"weapon_m41a"]){
    assert.ok(INDIVIDUAL_SPRITES[key],"the tested asset must be in the actual delivered registry: "+key);
    const r=loadIndividualSprite(key),bytes=readFileSync(r.entry.src);
    r.failed=false;Object.assign(r.image,{complete:true,naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)});assets[key]=r;
  }
  return assets;
}
function surface(projection="three-quarter"){
  const calls=[],stack=[],ctx={globalAlpha:.8};
  for(const op of ["translate","rotate","scale","beginPath","arc","fill","stroke","moveTo","lineTo","fillRect"])
    ctx[op]=(...args)=>{calls.push([op,...args]);};
  ctx.save=()=>{stack.push(ctx.globalAlpha);calls.push(["save"]);};
  ctx.restore=()=>{ctx.globalAlpha=stack.pop();calls.push(["restore"]);};
  ctx.drawImage=(...args)=>{calls.push(["drawImage",...args,{alpha:ctx.globalAlpha}]);};
  ctx.createRadialGradient=()=>({addColorStop(){}});
  const image=tag=>({tag,complete:true,naturalWidth:56,naturalHeight:56});
  const sprites={legs:{idle:image("fallback legs"),walk_0:image("fallback walk")},torso:{m41a:image("fallback M41A"),m41a_fire:image("fallback firing M41A"),unarmed:image("fallback empty hands")},crew:{}};
  setContextProjection(ctx,projection);return {ctx,calls,sprites};
}
function paint(view,run){
  view.calls.length=0;drawMarine(view.ctx,run,view.sprites);const handled=drawIndividualWeapon(view.ctx,run);
  assert.equal(view.calls.filter(c=>c[0]==="save").length,view.calls.filter(c=>c[0]==="restore").length);
  assert.equal(view.ctx.globalAlpha,.8);
  return {images:view.calls.filter(c=>c[0]==="drawImage").map(c=>c[1]),handled};
}

test("the actual hero entries replace only their complete matching kit and preserve each historic overhead body",t=>{
  const art=prepare(t),view=surface();
  for(const [subject,kit]of Object.entries(HERO_LOADOUTS_V168))for(const [side,heading]of [["east",0],["west",Math.PI]]){
    const run=create(168,kit.weaponId,"mission_extract",subject);run.viewProjection="three-quarter";run.p.marineHeading=heading;
    const before=serializeRun(run),active=art[id(subject,side)],opposite=art[id(subject,side==="east"?"west":"east")];
    assert.equal(individualHeroLoadoutForView(run,"three-quarter"),active.entry);
    assert.deepEqual(paint(view,run),{images:[active.image],handled:true});
    const draw=view.calls.find(c=>c[0]==="drawImage"),w=active.entry.drawWidth;
    assert.equal(draw[4],w);assert.equal(draw[2],-w*active.entry.anchor[0]);
    assert.equal(draw[5],w*active.image.naturalHeight/active.image.naturalWidth);
    opposite.image.onerror();assert.deepEqual(paint(view,run),{images:[active.image],handled:true});opposite.failed=false;
    assert.equal(serializeRun(run),before);
    const restored=restoreRun(before);assert.equal(serializeRun(restored),before);assert.deepEqual(paint(view,restored),{images:[active.image],handled:true});
    setContextProjection(view.ctx,"topdown");
    assert.deepEqual(paint(view,run),{images:kit.presentation==="baked"?[art[subject].image,art.weapon_m41a.image]:[art[subject].image],handled:kit.presentation==="baked"});
    assert.equal(serializeRun(run),before,"a context camera must not modify the saved camera");setContextProjection(view.ctx,"three-quarter");
  }
});

test("pending, failed and recovered hero images switch the complete body and weapon together",t=>{
  const art=prepare(t),view=surface();
  for(const [subject,kit]of Object.entries(HERO_LOADOUTS_V168))for(const [side,heading]of [["east",0],["west",Math.PI]]){
    const run=create(168,kit.weaponId,"mission_extract",subject);run.p.marineHeading=heading;
    const active=art[id(subject,side)],original=active.image;
    const fallback=[view.sprites.legs.idle,view.sprites.torso[kit.presentation==="baked"?"m41a":"unarmed"]];
    try{
      active.image={complete:false,naturalWidth:0,naturalHeight:0};assert.deepEqual(paint(view,run),{images:fallback,handled:false});
      active.image=original;assert.deepEqual(paint(view,run),{images:[original],handled:true});
      active.failed=true;assert.deepEqual(paint(view,run),{images:fallback,handled:false});
      active.failed=false;assert.deepEqual(paint(view,run),{images:[original],handled:true});
      const incompatible={...run,weaponId:kit.presentation==="baked"?"weapon_mines":"weapon_m41a"};
      const oldTorso=view.sprites.torso[kit.presentation==="baked"?"unarmed":"m41a"];
      assert.deepEqual(paint(view,incompatible),{images:[view.sprites.legs.idle,oldTorso],handled:false});
    }finally{active.image=original;active.failed=false;}
  }
});

test("real mine deployment, rifle fire, reload and fatal contact retain their state while the pose remains explicitly static",t=>{
  const art=prepare(t),view=surface();
  for(const [subject,kit]of Object.entries(HERO_LOADOUTS_V168)){
    const run=create(168,kit.weaponId,"mission_extract",subject);run.viewProjection="three-quarter";
    addEnemy(run,"fr_joe_hazard",run.p.x+90,run.p.y);step(run,{});assert.equal(run.shot,1);
    if(kit.presentation==="deployed")assert.equal(run.mines.length,1);else assert.equal(run.bullets.length,1);
    let before=serializeRun(run);assert.deepEqual(paint(view,run),{images:[art[id(subject,"east")].image],handled:true});assert.equal(serializeRun(run),before);
    run.p.ammo=0;step(run,{reload:true});assert.ok(run.p.reload>0);before=serializeRun(run);
    paint(view,run);assert.equal(serializeRun(run),before,"the static pose does not invent a reload animation or state");
    const fatal=create(168,kit.weaponId,"mission_extract",subject);fatal.viewProjection="three-quarter";fatal.p.hp=1;
    addEnemy(fatal,"fr_joe_hazard",fatal.p.x,fatal.p.y);step(fatal,{});assert.equal(fatal.state,"dead");assert.equal(fatal.p.hp,0);
    before=serializeRun(fatal);paint(view,fatal);assert.equal(serializeRun(fatal),before);
    const body=view.calls.find(c=>c[0]==="drawImage");assert.ok(Math.abs(body.at(-1).alpha-.8*.55)<1e-10,"the authored body keeps the existing invulnerability flash, including the final frame");
  }
});

test("the real field FX pass attaches only the ready rifle flash and preserves cues and simulation",t=>{
  const art=prepare(t),view=surface(),savedStorage=globalThis.localStorage;
  globalThis.localStorage={getItem:key=>key==="as-volume"?"0":key==="as-reduced-fx"?"1":null};
  t.after(()=>{if(savedStorage===undefined)delete globalThis.localStorage;else globalThis.localStorage=savedStorage;refreshFieldSettings(true);});
  refreshFieldSettings(true);
  for(const [side,heading]of [["east",0],["west",Math.PI]]){
    const run=create(168,"weapon_m41a","mission_extract","arch_ship_armorer");run.viewProjection="three-quarter";run.p.marineHeading=heading;
    const before=serializeRun(run),resource=art[id(run.crewId,side)],cue=primary(run),socket=individualHeroMuzzle(view.ctx,run,cue);assert.ok(socket);
    observeField(run);signalField(run,"pulse",run.p.x,run.p.y,heading,cue.emitter);view.calls.length=0;drawFieldFx(view.ctx,run,run.p);
    assert.ok(view.calls.some(c=>c[0]==="translate"&&c[1]===socket.x&&c[2]===socket.y/groundScale("three-quarter")));
    assert.ok(view.calls.some(c=>c[0]==="rotate"&&c[1]===socket.angle));assert.equal(serializeRun(run),before);
    resource.failed=true;view.calls.length=0;drawFieldFx(view.ctx,run,run.p);
    assert.ok(view.calls.some(c=>c[0]==="translate"&&c[1]===24.5&&c[2]===-1.9),"a failed new body restores the original armed torso socket on the same live cue");
    assert.equal(view.calls.some(c=>c[0]==="translate"&&c[1]===socket.x&&c[2]===socket.y/groundScale("three-quarter")),false);
    resource.failed=false;setContextProjection(view.ctx,"topdown");view.calls.length=0;drawFieldFx(view.ctx,run,run.p);
    assert.ok(view.calls.some(c=>c[0]==="translate"&&c[1]===24.5&&c[2]===-1.9));setContextProjection(view.ctx,"three-quarter");
    assert.equal(serializeRun(run),before);
  }
});

test("only a real primary rifle shot carries hero attachment provenance, without adding it to a save",()=>{
  const primaryRun=create(168,"weapon_m41a","mission_extract","arch_ship_armorer");
  observeField(primaryRun);addEnemy(primaryRun,"fr_joe_hazard",primaryRun.p.x+90,primaryRun.p.y);step(primaryRun,{});
  const cue=consumeField(primaryRun).find(e=>e.id==="pulse");assert.ok(cue);
  assert.deepEqual(cue.emitter,{kind:"player_primary",crewId:"arch_ship_armorer",weaponId:"weapon_m41a"});
  assert.equal(cue.x,primaryRun.p.x);assert.equal(cue.y,primaryRun.p.y);
  assert.equal(serializeRun(primaryRun).includes('"emitter"'),false);
  const supportRun=create(168,"weapon_mines","mission_extract","class_tech");
  assert.equal(equipWeapon(supportRun,"weapon_m41a"),true);
  observeField(supportRun);addEnemy(supportRun,"fr_joe_hazard",supportRun.p.x+90,supportRun.p.y);step(supportRun,{});
  const support=consumeField(supportRun).find(e=>e.id==="pulse");assert.ok(support);assert.equal(support.emitter,undefined);
  signalField(primaryRun,"pulse",primaryRun.p.x+100,primaryRun.p.y,0);
  assert.equal(consumeField(primaryRun).at(-1).emitter,undefined,"legacy or foreign emitters retain their original event shape");
});
