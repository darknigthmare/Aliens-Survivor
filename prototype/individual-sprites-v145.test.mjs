import test from "node:test";
import assert from "node:assert/strict";
import {createIndividualSpriteLoader,individualSpriteGeometry,individualSpriteReady,drawIndividualResource,drawIndividualHero,drawIndividualWeapon,drawIndividualSprite} from "./individual-sprites-v145.mjs";
import {reusedFranchisePose} from "./franchise-reused-sprites-v145.mjs";
import {drawCrowd} from "./world-crowd-art.mjs";
import {drawLot3Pnj,LOT3_PNJ_RULES} from "./contenu-lot3-v142.mjs";

const entry = Object.freeze({src:"fixture.png",anchor:Object.freeze([.25,.75]),facing:"west",widthFactor:6,drawWidth:60});

test("sprite loader requests only known IDs, deduplicates loads, and keeps pending/error images on fallback", () => {
  let requests = 0;
  const load = createIndividualSpriteLoader({specimen:entry},() => { requests++; return {complete:false,naturalWidth:0,naturalHeight:0}; });
  assert.equal(load("unknown"),null);
  assert.equal(requests,0);
  const resource = load("specimen");
  assert.equal(resource,load("specimen"));
  assert.equal(requests,1);
  assert.equal(individualSpriteReady(resource),false);
  resource.image.complete = true;
  assert.equal(individualSpriteReady(resource),false,"complete also occurs on network errors");
  resource.image.naturalWidth = 1024; resource.image.naturalHeight = 512;
  assert.equal(individualSpriteReady(resource),true);
  resource.image.onerror();
  assert.equal(individualSpriteReady(resource),false);
  assert.equal(load("specimen"),resource,"an error must not trigger a request every rendered frame");
});

test("absence of an Image implementation can recover after browser initialization", () => {
  let available = false;
  const load = createIndividualSpriteLoader({specimen:entry},() => available ? {complete:false} : null);
  assert.equal(load("specimen"),null);
  available = true;
  assert.ok(load("specimen"));
});

test("painted creature preserves aspect, local anchor and authored facing at a collision-relative scale", () => {
  const image = Object.freeze({naturalWidth:1024,naturalHeight:512});
  const geometry = individualSpriteGeometry(entry,image,{x:10,y:20,radius:8,heading:Math.PI/2});
  assert.deepEqual(geometry,{x:10,y:20,width:48,height:24,left:-12,top:-18,angle:-Math.PI/2});
  assert.equal(individualSpriteGeometry(entry,image,{width:0}),null);
  assert.equal(individualSpriteGeometry({...entry,anchor:[NaN,0]},image),null);
  assert.equal(individualSpriteGeometry(entry,{naturalWidth:0,naturalHeight:512}),null);
});

test("unavailable art makes no canvas calls; ready art is balanced and does not mutate the actor", () => {
  const calls = [];
  const ctx = Object.fromEntries(["save","restore","translate","rotate","drawImage"].map(name => [name,(...args) => calls.push([name,...args])]));
  const actor = Object.freeze({x:7,y:8,radius:9,heading:.25});
  assert.equal(drawIndividualResource(ctx,null,actor),false);
  assert.deepEqual(calls,[]);
  const image = Object.freeze({complete:true,naturalWidth:1024,naturalHeight:512});
  assert.equal(drawIndividualResource(ctx,{entry,image},actor),true);
  assert.deepEqual(calls,[
    ["save"],["translate",7,8],["rotate",.25-Math.PI],
    ["drawImage",image,-13.5,-20.25,54,27],["restore"]
  ]);
  assert.deepEqual(actor,{x:7,y:8,radius:9,heading:.25});
});

test("hero and baked-weapon replacement switch together without bare hands or duplicate guns", t => {
  const previous = globalThis.Image, requested = [];
  globalThis.Image = class {
    constructor() { this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; requested.push(this); }
  };
  t.after(() => { if(previous === undefined) delete globalThis.Image; else globalThis.Image = previous; });
  const run = Object.freeze({crewId:"bishop",weaponId:"weapon_m41a",p:Object.freeze({x:10,y:15,marineHeading:.5})});
  let painted = 0;
  const ctx = {save(){},restore(){},translate(){},rotate(){},drawImage(){painted++;}};
  assert.equal(drawIndividualHero(ctx,run),false);
  assert.equal(drawIndividualWeapon(ctx,run),false);
  assert.equal(requested.length,2,"both body and weapon start loading together");
  Object.assign(requested[0],{complete:true,naturalWidth:1254,naturalHeight:1254});
  assert.equal(drawIndividualHero(ctx,run),false,"keep the original armed torso while the gun loads");
  Object.assign(requested[1],{complete:true,naturalWidth:1254,naturalHeight:1254});
  assert.equal(drawIndividualHero(ctx,run),true);
  assert.equal(drawIndividualWeapon(ctx,run),true);
  assert.equal(painted,2);
  requested[0].onerror();
  assert.equal(drawIndividualHero(ctx,run),false);
  assert.equal(drawIndividualWeapon(ctx,run),false,"a failed replacement body cannot add a second gun to the old torso");
  const other = Object.freeze({...run,crewId:"annalee_call",weaponId:"weapon_m240"});
  assert.equal(drawIndividualHero(ctx,other),false);
  Object.assign(requested.at(-1),{complete:true,naturalWidth:1254,naturalHeight:1254});
  assert.equal(drawIndividualHero(ctx,other),false,"a missing new M240 keeps the authored armed marine even after the body loads");
  assert.equal(painted,2);
});

test("gallery-only complete exoskeleton never becomes a small hand-held weapon", () => {
  const ctx = {drawImage(){throw new Error("must not paint");}};
  assert.equal(drawIndividualSprite(ctx,"weapon_power_loader"),false);
  assert.equal(drawIndividualWeapon(ctx,{crewId:"bishop",weaponId:"weapon_power_loader",p:{x:0,y:0}}),false);
});

test("an allied NPC faces the visible shot target during the flash and the player outside it", t => {
  const previous = globalThis.Image;
  globalThis.Image = class { constructor(){this.complete=true;this.naturalWidth=256;this.naturalHeight=256;} };
  t.after(() => { if(previous === undefined) delete globalThis.Image; else globalThis.Image = previous; });
  const rotations=[], lines=[];
  const ctx=Object.fromEntries(["save","restore","translate","drawImage","beginPath","moveTo","arc","rect","closePath","stroke","strokeRect","fill","fillText","fillRect"].map(name=>[name,()=>{}]));
  ctx.rotate=angle=>rotations.push(angle);ctx.lineTo=(x,y)=>lines.push([x,y]);
  const npc=Object.freeze({type:"pnj_marine_isole",state:"suit",x:0,y:0,next:100+LOT3_PNJ_RULES.shotGap-1,hp:20});
  const target=Object.freeze({x:0,y:-30,dead:false});
  const run=Object.freeze({tick:100,p:Object.freeze({x:100,y:0}),pnj:npc,enemies:Object.freeze([target])});
  assert.equal(drawLot3Pnj(ctx,run),true);
  assert.deepEqual(lines,[[0,-30]]);
  assert.deepEqual(rotations,[-Math.PI/2],"the weapon must not face the player while its tracer points north");
  rotations.length=0;lines.length=0;
  assert.equal(drawLot3Pnj(ctx,{...run,pnj:{...npc,next:100+LOT3_PNJ_RULES.shotGap-6}}),true);
  assert.deepEqual(rotations,[0]);assert.deepEqual(lines,[]);
  assert.equal(npc.next,100+LOT3_PNJ_RULES.shotGap-1,"rendering leaves shot timing unchanged");
});

test("existing Spitter frames follow the actual ranged windup/release and measured travel", () => {
  const idle = {moving:false,stride:0}, moving = {moving:true,stride:2};
  assert.equal(reusedFranchisePose("fr_fte_spitter",{rWindup:10},500,idle),"brace");
  assert.equal(reusedFranchisePose("fr_fte_spitter",{rReady:660},503,idle),"release");
  assert.equal(reusedFranchisePose("fr_fte_spitter",{rReady:660},508,idle),"alert");
  assert.equal(reusedFranchisePose("fr_fte_spitter",{rReady:0},508,moving),"contact_b");
  assert.equal(reusedFranchisePose("fr_facehugger_swarm",{},508,moving),"step");
  assert.equal(reusedFranchisePose("fr_f97_facehugger",{},508,moving),null,"do not substitute the Romulus anatomy across works");
});

test("expedition horde delegates Nostromo adults to their film renderer instead of the fast generic Warrior", () => {
  const actor = {x:0,y:0,zone:"test",kind:"warrior",heading:0,moving:false};
  const art = {creatures:Object.fromEntries(["prowl_a","prowl_b","crawl_a","crawl_b"].map(id => [id,{complete:true,naturalWidth:512,naturalHeight:512}]))};
  let delegated = 0, generic = 0;
  const ctx = {save(){},restore(){},getTransform(){return {a:1,b:0,c:0,d:1,e:0,f:0}},setTransform(){},drawImage(){generic++}};
  const camera = {x:-10,y:-10,w:20,h:20,scale:1};
  drawCrowd(ctx,{worldId:"nostromo",zone:"test",time:0,horde:{enemies:[actor]}},art,camera,() => delegated++);
  assert.equal(delegated,1); assert.equal(generic,0);
  drawCrowd(ctx,{worldId:"hadley",zone:"test",time:0,horde:{enemies:[actor]}},art,camera,() => delegated++);
  assert.equal(delegated,1); assert.equal(generic,1,"the established 1986 horde optimization stays active");
});
