import test from "node:test";
import assert from "node:assert/strict";
import {createHeroLoadoutArt,HERO_LOADOUTS_V168} from "./hero-art-v168.mjs";
import {createIndividualSpriteLoader,individualSpriteReady,drawIndividualResource,createHeadingIndex} from "./individual-sprites-v145.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";

const source=(subject,side)=>Object.freeze({
  id:subject+"__three_quarter_"+side,subjectId:subject,category:"hero",projection:"three-quarter",facing:side,
  src:subject+"-"+side+".png",runtimeUse:"authored_hero_loadout",heroWeaponId:HERO_LOADOUTS_V168[subject].weaponId,
  weaponPresentation:HERO_LOADOUTS_V168[subject].presentation,mirrorSafe:false,directionCoverage:[side+"_authored"],
  ...(side==="west"?{projectionDefault:false}:{}),anchor:side==="west"?[.55,.92]:[.45,.9],drawWidth:60,
  ...(subject==="arch_ship_armorer"?{muzzleUV:side==="west"?[.1,.4]:[.9,.4],barrelAngle:side==="west"?Math.PI-.1:.1}:{})
});
const entries=Object.fromEntries(Object.keys(HERO_LOADOUTS_V168).flatMap(id=>["east","west"].map(side=>{const e=source(id,side);return [e.id,e];})));
const current=(subject,heading=0)=>Object.freeze({crewId:subject,weaponId:HERO_LOADOUTS_V168[subject].weaponId,
  p:Object.freeze({x:31,y:47,marineHeading:heading})});
const id=(subject,side)=>subject+"__three_quarter_"+side;
const pulse=(run,angle=run.p.marineHeading)=>({id:"pulse",x:run.p.x,y:run.p.y,angle,tick:1,
  emitter:{kind:"player_primary",crewId:run.crewId,weaponId:run.weaponId}});
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
function surface(projection="three-quarter"){
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(op=>[op,(...args)=>{calls.push([op,...args]);}]));
  setContextProjection(ctx,projection);return {ctx,calls};
}
function make(registry=entries){
  const requested=[],load=createIndividualSpriteLoader(registry,()=>{const image={complete:false,naturalWidth:0,naturalHeight:0};requested.push(image);return image;});
  const art=createHeroLoadoutArt(registry,{load,ready:individualSpriteReady,drawResource:drawIndividualResource});
  const ready=(key,w=1000,h=1500)=>{const r=load(key);r.failed=false;Object.assign(r.image,{complete:true,naturalWidth:w,naturalHeight:h});return r;};
  return {art,load,ready,requested};
}

test("only the two declared hero kits select their own authored flanks",()=>{
  const {art}=make();
  for(const subject of Object.keys(HERO_LOADOUTS_V168)){
    for(const angle of [0,Math.PI/2,-Math.PI/2,Math.PI*2,NaN,Infinity,undefined])
      assert.equal(art.definition(current(subject,angle),"three-quarter")?.id,id(subject,"east"));
    for(const angle of [Math.PI,-Math.PI,Math.PI*.75,-Math.PI*.75,Math.PI*5])
      assert.equal(art.definition(current(subject,angle),"three-quarter")?.id,id(subject,"west"));
    assert.equal(art.definition(current(subject,Math.PI/2+5e-9),"three-quarter")?.id,id(subject,"east"));
    assert.equal(art.definition(current(subject,Math.PI/2+2e-8),"three-quarter")?.id,id(subject,"west"));
    for(const projection of ["topdown","high-oblique",undefined,"other"])assert.equal(art.definition(current(subject),projection),null);
    for(const weaponId of ["weapon_pistol","weapon_m56","weapon_m42a","unknown"])
      assert.equal(art.definition({...current(subject),weaponId},"three-quarter"),null);
    assert.equal(art.definition({...current(subject),p:null},"three-quarter"),null);
  }
  assert.equal(art.definition({crewId:"marine",weaponId:"weapon_m41a",p:{}},"three-quarter"),null);
});

test("incomplete metadata cannot opt an arbitrary hero, weapon or direction into the renderer",()=>{
  const subject="arch_ship_armorer",key=id(subject,"east"),original=entries[key];
  const invalid=[{category:"enemy"},{subjectId:"pnj_marine_isole"},{displayOnly:true},{projection:"topdown"},
    {runtimeUse:"authored_character_direction"},{heroWeaponId:"weapon_pistol"},{weaponPresentation:"deployed"},
    {mirrorSafe:true},{facing:"south"},{directionCoverage:["west_authored"]},{directionCoverage:undefined},
    {anchor:[-1,1]},{drawWidth:0},{projectionDefault:false},{muzzleUV:undefined},{muzzleUV:[1.1,.5]},
    {barrelAngle:NaN},{barrelAngle:Math.PI}];
  for(const changed of invalid){
    const {art}=make({...entries,[key]:{...original,...changed}});
    assert.equal(art.definition(current(subject),"three-quarter"),null,JSON.stringify(changed));
  }
  const west=id(subject,"west");
  assert.equal(make({...entries,[west]:{...entries[west],projectionDefault:true}}).art.definition(current(subject,Math.PI),"three-quarter"),null);
  // The generic enemy/NPC selector stays unchanged. Its category guards are
  // not relaxed just because a hero uses a dedicated loadout renderer.
  assert.equal(createHeadingIndex(entries)(subject,"three-quarter",Math.PI),null);
});

test("a selected pending or failed flank never borrows a ready opposite view or suppresses the fallback weapon",()=>{
  for(const subject of Object.keys(HERO_LOADOUTS_V168)){
    const {art,load,ready,requested}=make(),view=surface(),run=current(subject,Math.PI),before=JSON.stringify(run);
    ready(id(subject,"east"));
    for(let i=0;i<2;i++){
      assert.equal(art.draw(view.ctx,run),false);assert.equal(art.handlesWeapon(view.ctx,run),false);
      assert.equal(art.muzzle(view.ctx,run,pulse(run)),null);
    }
    assert.deepEqual(view.calls,[]);assert.equal(requested.length,2);
    const west=ready(id(subject,"west"));
    assert.equal(art.draw(view.ctx,run),true);assert.equal(art.handlesWeapon(view.ctx,run),true);
    assert.deepEqual(view.calls.filter(c=>c[0]==="drawImage").map(c=>c[1]),[west.image]);
    view.calls.length=0;west.image.onerror();
    assert.equal(art.draw(view.ctx,run),false);assert.equal(art.handlesWeapon(view.ctx,run),false);
    assert.equal(art.muzzle(view.ctx,run,pulse(run)),null);assert.deepEqual(view.calls,[]);
    assert.equal(requested.length,2);assert.equal(JSON.stringify(run),before);
    ready(id(subject,"west"));load(id(subject,"east")).image.onerror();
    assert.equal(art.draw(view.ctx,run),true,"the chosen west body can recover independently");
  }
});

test("each loadout flank preserves its support, aspect and height without mirroring or rotating the body",()=>{
  for(const subject of Object.keys(HERO_LOADOUTS_V168))for(const [side,heading]of [["east",.7],["west",Math.PI-.7]]){
    const {art,ready}=make(),view=surface(),run=current(subject,heading),resource=ready(id(subject,side)),entry=resource.entry;
    assert.equal(art.draw(view.ctx,run),true);
    assert.deepEqual(view.calls.find(c=>c[0]==="translate"),["translate",run.p.x,run.p.y]);
    assert.equal(view.calls.some(c=>c[0]==="rotate"),false);
    assert.deepEqual(view.calls.find(c=>c[0]==="scale"),["scale",1,1/groundScale("three-quarter")]);
    assert.deepEqual(view.calls.find(c=>c[0]==="drawImage"),["drawImage",resource.image,-60*entry.anchor[0],-90*entry.anchor[1],60,90]);
    assert.equal(view.calls.filter(c=>c[0]==="save").length,view.calls.filter(c=>c[0]==="restore").length);
    const count=view.calls.length;assert.equal(art.handlesWeapon(view.ctx,run),true);assert.equal(view.calls.length,count,"no second weapon is painted");
  }
});

test("the baked rifle exposes its measured screen-space socket only while its body is ready",()=>{
  const {art,ready}=make(),view=surface();
  for(const [side,heading]of [["east",0],["west",Math.PI]]){
    const run=current("arch_ship_armorer",heading),resource=ready(id(run.crewId,side)),entry=resource.entry;
    const cue=Object.freeze(pulse(run)),before=JSON.stringify(cue);
    const socket=art.muzzle(view.ctx,run,cue);assert.ok(socket);
    close(socket.x,60*(entry.muzzleUV[0]-entry.anchor[0]));close(socket.y,90*(entry.muzzleUV[1]-entry.anchor[1]));close(socket.angle,entry.barrelAngle);
    assert.equal(JSON.stringify(cue),before);assert.equal(art.muzzle(view.ctx,run,{...cue,id:"pistol"}),null);
    assert.equal(art.muzzle(view.ctx,{...run,weaponId:"weapon_mines"},cue),null);
    resource.image.onerror();assert.equal(art.muzzle(view.ctx,run,cue),null);
  }
  ready(id("class_tech","east"));assert.equal(art.muzzle(view.ctx,current("class_tech"),pulse(current("class_tech"))),null,"a support rifle cue cannot be attached to a technician's empty hands");
  setContextProjection(view.ctx,"topdown");assert.equal(art.muzzle(view.ctx,current("arch_ship_armorer"),pulse(current("arch_ship_armorer"))),null);
});

test("muzzle provenance excludes other emitters and freezes a past shot's flank after movement or a turn",()=>{
  const {art,ready}=make(),view=surface(),run=current("arch_ship_armorer"),cue=pulse(run),before=JSON.stringify(cue);
  ready(id(run.crewId,"east"));ready(id(run.crewId,"west"));
  const original=art.muzzle(view.ctx,run,cue);assert.ok(original);
  for(const changed of [{emitter:undefined},{emitter:{kind:"npc",crewId:run.crewId,weaponId:run.weaponId}},
    {emitter:{kind:"player_support",crewId:run.crewId,weaponId:run.weaponId}},
    {emitter:{kind:"player_primary",crewId:"marine",weaponId:run.weaponId}},
    {emitter:{kind:"player_primary",crewId:run.crewId,weaponId:"weapon_mines"}},{angle:NaN}])
    assert.equal(art.muzzle(view.ctx,run,{...cue,...changed}),null);
  const moved={...run,p:{...run.p,x:run.p.x+30,y:run.p.y-20,marineHeading:Math.PI}};
  assert.deepEqual(art.muzzle(view.ctx,moved,cue),original,"old flash keeps the authored east socket at its own emission coordinates");
  assert.equal(art.definition(moved,"three-quarter").id,id(run.crewId,"west"),"the living body independently turns west");
  assert.equal(JSON.stringify(cue),before);assert.equal(cue.x,run.p.x);assert.equal(cue.y,run.p.y);
  assert.equal(art.muzzle(view.ctx,{...moved,weaponId:"weapon_mines"},cue),null,"changing kit restores historical cues instead of attaching them to a new loadout");
});

test("missing image support can recover without a cached wrong hero pose",()=>{
  let available=false;
  const load=createIndividualSpriteLoader(entries,()=>available?{complete:true,naturalWidth:1000,naturalHeight:1500}:null);
  const art=createHeroLoadoutArt(entries,{load,ready:individualSpriteReady,drawResource:drawIndividualResource}),view=surface(),run=current("class_tech");
  assert.equal(art.draw(view.ctx,run),false);assert.deepEqual(view.calls,[]);
  available=true;assert.equal(art.draw(view.ctx,run),true);assert.equal(view.calls.filter(c=>c[0]==="drawImage").length,1);
});
