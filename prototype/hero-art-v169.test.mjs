import test from "node:test";
import assert from "node:assert/strict";
import {createHeroLoadoutArt,HERO_LOADOUTS_V169} from "./hero-art-v169.mjs";
import {createHeroLoadoutArt as createV168,HERO_LOADOUTS_V168} from "./hero-art-v168.mjs";
import {createIndividualSpriteLoader,individualSpriteReady,drawIndividualResource,createHeadingIndex} from "./individual-sprites-v145.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy,step,equipWeapon} from "./core.mjs";
import {observeField,consumeField,primaryMeleeHeading} from "./field-cues.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const subjects=["sergeant_apone","arch_synth_2122"];
const key=(subject,side)=>subject+"__three_quarter_"+side;
const entry=(subject,side)=>({id:key(subject,side),subjectId:subject,category:"hero",projection:"three-quarter",facing:side,
  src:subject+"-"+side+".png",runtimeUse:"authored_hero_loadout",heroWeaponId:HERO_LOADOUTS_V169[subject].weaponId,
  weaponPresentation:HERO_LOADOUTS_V169[subject].presentation,mirrorSafe:false,directionCoverage:[side+"_authored"],
  ...(side==="west"?{projectionDefault:false}:{}),anchor:side==="west"?[.56,.92]:[.44,.90],drawWidth:60,
  ...(subject==="sergeant_apone"?{muzzleUV:side==="west"?[.1,.4]:[.9,.4],barrelAngle:side==="west"?Math.PI-.1:.1}:{})});
const registry=Object.fromEntries(subjects.flatMap(subject=>["east","west"].map(side=>{const e=entry(subject,side);return [e.id,e];})));
const runFor=(subject,heading=0)=>({crewId:subject,weaponId:HERO_LOADOUTS_V169[subject].weaponId,p:{x:31,y:47,marineHeading:heading}});
const primary=(run,angle=run.p.marineHeading)=>({id:"pulse",x:run.p.x,y:run.p.y,angle,tick:1,
  emitter:{kind:"player_primary",crewId:run.crewId,weaponId:run.weaponId}});
function surface(projection="three-quarter"){
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(op=>[op,(...args)=>{calls.push([op,...args]);}]));
  setContextProjection(ctx,projection);return {ctx,calls};
}
function fixture(entries=registry){
  const load=createIndividualSpriteLoader(entries,()=>({complete:false,naturalWidth:0,naturalHeight:0}));
  const dependencies={load,ready:individualSpriteReady,drawResource:drawIndividualResource};
  const ready=id=>{const resource=load(id);resource.failed=false;Object.assign(resource.image,{complete:true,naturalWidth:1000,naturalHeight:1500});return resource;};
  return {art:createHeroLoadoutArt(entries,dependencies),old:createV168(entries,dependencies),load,ready};
}

test("V169 opts in Apone's M41A and the ship synthetic's cattle prod without widening the historical kits",()=>{
  const {art,old}=fixture();
  assert.deepEqual(Object.keys(HERO_LOADOUTS_V168),["class_tech","arch_ship_armorer"]);
  for(const [id,kit]of Object.entries(HERO_LOADOUTS_V168))assert.equal(HERO_LOADOUTS_V169[id],kit);
  for(const subject of subjects){
    for(const [angle,side]of [[0,"east"],[Math.PI/2,"east"],[-Math.PI/2,"east"],[Math.PI,"west"],[-Math.PI,"west"]]){
      const run=runFor(subject,angle);
      assert.equal(art.definition(run,"three-quarter")?.id,key(subject,side));
      assert.equal(old.definition(run,"three-quarter"),null,"the default V168 contract retains its original scope");
    }
    for(const weaponId of ["weapon_pistol","weapon_sentry","weapon_mines","unknown"])
      assert.equal(art.definition({...runFor(subject),weaponId},"three-quarter"),null);
    assert.equal(art.definition(runFor(subject),"topdown"),null);
    assert.equal(art.definition({...runFor(subject),p:null},"three-quarter"),null);
    assert.equal(createHeadingIndex(registry)(subject,"three-quarter",Math.PI),null,"generic enemy/NPC direction logic does not render heroes");
  }
});

test("baked melee and rifle metadata cannot be substituted for each other",()=>{
  const apone=key("sergeant_apone","east"),synth=key("arch_synth_2122","east");
  for(const delta of [{muzzleUV:undefined},{barrelAngle:Math.PI},{heroWeaponId:"weapon_cattle_prod"},{weaponPresentation:"baked_melee"}]){
    const {art}=fixture({...registry,[apone]:{...registry[apone],...delta}});
    assert.equal(art.definition(runFor("sergeant_apone"),"three-quarter"),null);
  }
  for(const delta of [{weaponPresentation:"baked"},{heroWeaponId:"weapon_m41a"},{category:"npc"},{mirrorSafe:true}]){
    const {art}=fixture({...registry,[synth]:{...registry[synth],...delta}});
    assert.equal(art.definition(runFor("arch_synth_2122"),"three-quarter"),null);
  }
  assert.ok(fixture().art.definition(runFor("arch_synth_2122"),"three-quarter"),"a held cattle prod needs no rifle muzzle attachment");
});

test("pending, failed and recovered flanks keep a complete body and its weapon together",()=>{
  for(const subject of subjects){
    const {art,ready}=fixture(),view=surface(),run=runFor(subject,Math.PI),before=JSON.stringify(run);
    ready(key(subject,"east"));
    assert.equal(art.draw(view.ctx,run),false);assert.equal(art.handlesWeapon(view.ctx,run),false);assert.deepEqual(view.calls,[]);
    const chosen=ready(key(subject,"west"));
    assert.equal(art.draw(view.ctx,run),true);assert.equal(art.handlesWeapon(view.ctx,run),true);
    assert.deepEqual(view.calls.filter(c=>c[0]==="drawImage").map(c=>c[1]),[chosen.image],"one authored body, no separate baked weapon");
    assert.equal(view.calls.some(c=>c[0]==="rotate"),false);assert.deepEqual(view.calls.find(c=>c[0]==="scale"),["scale",1,1/groundScale("three-quarter")]);
    chosen.image.onerror();view.calls.length=0;
    assert.equal(art.draw(view.ctx,run),false);assert.equal(art.handlesWeapon(view.ctx,run),false);assert.deepEqual(view.calls,[]);
    ready(key(subject,"west"));assert.equal(art.draw(view.ctx,run),true);assert.equal(art.handlesWeapon(view.ctx,run),true);
    assert.equal(JSON.stringify(run),before);
  }
});

test("Apone's past primary flash keeps its emitted flank after movement while the synthetic never receives a rifle flash",()=>{
  const {art,ready}=fixture(),view=surface(),run=runFor("sergeant_apone"),cue=primary(run),before=JSON.stringify(cue);
  for(const subject of subjects)for(const side of ["east","west"])ready(key(subject,side));
  const socket=art.muzzle(view.ctx,run,cue);assert.ok(socket);
  const moved={...run,p:{...run.p,x:300,y:400,marineHeading:Math.PI}};
  assert.equal(art.definition(moved,"three-quarter").id,key(run.crewId,"west"));
  assert.deepEqual(art.muzzle(view.ctx,moved,cue),socket);
  for(const emitter of [undefined,{kind:"player_support",crewId:run.crewId,weaponId:run.weaponId},
    {kind:"player_primary",crewId:"arch_ship_armorer",weaponId:run.weaponId},
    {kind:"player_primary",crewId:run.crewId,weaponId:"weapon_cattle_prod"}])
    assert.equal(art.muzzle(view.ctx,run,{...cue,emitter}),null);
  const synth=runFor("arch_synth_2122");
  for(const id of ["pulse","pat_melee"])
    assert.equal(art.muzzle(view.ctx,synth,{...primary(synth),id,emitter:{kind:"player_primary",crewId:synth.crewId,weaponId:"weapon_m41a"}}),null);
  assert.equal(JSON.stringify(cue),before);
});

test("real primary and support shots retain provenance and real cattle-prod discharge keeps its ground origin",()=>{
  const apone=create(169,"weapon_m41a","mission_extract","sergeant_apone");
  observeField(apone);addEnemy(apone,"fr_joe_hazard",apone.p.x+90,apone.p.y);step(apone,{});
  const shot=consumeField(apone).find(c=>c.id==="pulse");assert.ok(shot);
  assert.deepEqual(shot.emitter,{kind:"player_primary",crewId:apone.crewId,weaponId:apone.weaponId});
  assert.equal(serializeRun(apone).includes('"emitter"'),false);
  const synth=create(169,"weapon_cattle_prod","mission_salvage","arch_synth_2122");
  synth.p.marineHeading=Math.PI;observeField(synth);
  const target=addEnemy(synth,"warrior",synth.p.x+40,synth.p.y);target.hp=500;
  step(synth,{});assert.ok(target.hp<500&&target.stunUntil>synth.tick);
  const arc=synth.effects.find(e=>e.kind==="prod");assert.ok(arc);
  assert.equal(arc.x,synth.p.x);assert.equal(arc.y,synth.p.y);assert.equal(arc.angle,synth.p.angle);
  assert.equal(synth.p.marineHeading,Math.PI,"existing simulation keeps the movement heading for melee equipment");
  assert.equal(primaryMeleeHeading(synth),arc.angle,"only presentation follows the primary discharge");
  const cue=consumeField(synth).find(c=>c.id==="pat_melee");assert.ok(cue);assert.equal(cue.emitter,undefined);
  assert.equal(equipWeapon(synth,"weapon_m41a"),true);observeField(synth);
  addEnemy(synth,"fr_joe_hazard",synth.p.x+80,synth.p.y);step(synth,{});
  const support=consumeField(synth).find(c=>c.id==="pulse");assert.ok(support);assert.equal(support.emitter,undefined);
});

test("only the live primary cattle-prod effect selects the attack flank, then the movement flank returns",()=>{
  const {art}=fixture(),run=create(169,"weapon_cattle_prod","mission_salvage","arch_synth_2122");
  run.p.marineHeading=Math.PI;observeField(run);
  const target=addEnemy(run,"warrior",run.p.x+40,run.p.y);target.hp=500;step(run,{});
  const effect=run.effects.find(e=>e.kind==="prod"),snapshot=serializeRun(run);assert.ok(effect);
  assert.equal(art.definition(run,"three-quarter").id,key(run.crewId,"east"));
  run.p.marineHeading=-Math.PI*.75;run.p.x+=3;run.p.y+=2;
  assert.equal(art.definition(run,"three-quarter").id,key(run.crewId,"east"),"movement cannot reinterpret an already emitted strike");
  consumeField(run);assert.equal(primaryMeleeHeading(run),effect.angle,"sound consumption does not remove a live body-facing cue");
  const clone=restoreRun(snapshot);assert.equal(primaryMeleeHeading(clone),null,"old/restored effects have no invented emitter");
  assert.equal(art.definition(clone,"three-quarter").id,key(run.crewId,"west"));
  const liveTick=run.tick;run.tick=effect.until;
  assert.equal(primaryMeleeHeading(run),null);assert.equal(art.definition(run,"three-quarter").id,key(run.crewId,"west"));
  run.tick=liveTick;run.effects=run.effects.filter(e=>e!==effect);
  assert.equal(primaryMeleeHeading(run),null,"removing an effect ends its presentation without waiting for cooldown");
  assert.equal(art.definition(run,"three-quarter").id,key(run.crewId,"west"));
});

test("a support cattle prod and an unobserved simulation never steer the hero or change saved data",()=>{
  const primary=create(169,"weapon_cattle_prod","mission_salvage","arch_synth_2122"),headless=create(169,"weapon_cattle_prod","mission_salvage","arch_synth_2122");
  observeField(primary);
  for(const run of [primary,headless]){run.p.marineHeading=Math.PI;const target=addEnemy(run,"warrior",run.p.x+40,run.p.y);target.hp=500;step(run,{});}
  assert.equal(serializeRun(primary),serializeRun(headless),"presentation provenance adds no state to the simulation or save");
  assert.equal(primaryMeleeHeading(headless),null);assert.ok(Number.isFinite(primaryMeleeHeading(primary)));
  const support=create(169,"weapon_m41a","mission_salvage","sergeant_apone");
  equipWeapon(support,"weapon_cattle_prod");observeField(support);
  const target=addEnemy(support,"warrior",support.p.x+40,support.p.y);target.hp=500;step(support,{});
  assert.ok(support.effects.some(e=>e.kind==="prod"));assert.equal(primaryMeleeHeading(support),null);
});
