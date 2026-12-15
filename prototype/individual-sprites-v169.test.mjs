import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {individualSpriteForHeading,individualHeroLoadoutForView,loadIndividualSprite,drawIndividualWeapon} from "./individual-sprites-v145.mjs";
import {drawMarine} from "./marine.mjs";
import {drawArmeBlockout} from "./armes-v142.mjs";
import {drawLot2Arme} from "./contenu-lot2-v142.mjs";
import {drawLot3Arme,drawLot3Pnj,lot3PnjStep,lot3PnjExtract,LOT3_PNJ_BY_ID} from "./contenu-lot3-v142.mjs";
import {drawLot4Arme} from "./contenu-lot4-v143.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {v155ArchiveType,V155_MANTIS} from "./contenu-v155.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy,step} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {observeField,primaryMeleeHeading} from "./field-cues.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v169.json",import.meta.url),"utf8"));
const key=(subject,side)=>subject+"__three_quarter_"+side;
const subjects=["sergeant_apone","arch_synth_2122","pnj_colon_survivant",V155_MANTIS];
const heroKits={sergeant_apone:"weapon_m41a",arch_synth_2122:"weapon_cattle_prod"};
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
function prepare(t){
  const saved=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(saved===undefined)delete globalThis.Image;else globalThis.Image=saved;});
  const resources={};
  for(const id of [...subjects,...manifest.entries.map(e=>e.id),key(V155_MANTIS,"east"),"weapon_m41a","weapon_cattle_prod"]){
    const r=loadIndividualSprite(id);assert.ok(r,"a tested sprite must exist: "+id);const bytes=readFileSync(r.entry.src);
    r.failed=false;Object.assign(r.image,{complete:true,naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)});resources[id]=r;
  }
  return resources;
}
function surface(projection="three-quarter"){
  const calls=[],stack=[],ctx={globalAlpha:.8};
  for(const op of ["translate","rotate","scale","beginPath","arc","ellipse","fill","stroke","moveTo","lineTo","fillRect","strokeRect","rect","closePath","fillText","quadraticCurveTo","bezierCurveTo"])
    ctx[op]=(...args)=>{calls.push([op,...args]);};
  ctx.save=()=>{stack.push(ctx.globalAlpha);calls.push(["save"]);};
  ctx.restore=()=>{ctx.globalAlpha=stack.pop();calls.push(["restore"]);};
  ctx.drawImage=(...args)=>{calls.push(["drawImage",...args]);};
  ctx.measureText=text=>({width:String(text).length*6});
  ctx.createRadialGradient=()=>({addColorStop(){}});
  const image=tag=>({tag,complete:true,naturalWidth:56,naturalHeight:56});
  const sprites={legs:{idle:image("fallback legs"),walk_0:image("fallback walk")},torso:{m41a:image("fallback rifle"),m41a_fire:image("fallback shot"),unarmed:image("fallback body")},crew:{}};
  setContextProjection(ctx,projection);return {ctx,calls,sprites};
}
const images=view=>view.calls.filter(c=>c[0]==="drawImage").map(c=>c[1]);
function paintHero(view,run){
  view.calls.length=0;drawMarine(view.ctx,run,view.sprites);
  const handled=drawArmeBlockout(view.ctx,run)||drawLot2Arme(view.ctx,run)||drawLot3Arme(view.ctx,run)||drawLot4Arme(view.ctx,run)||drawIndividualWeapon(view.ctx,run);
  assert.equal(view.calls.filter(c=>c[0]==="save").length,view.calls.filter(c=>c[0]==="restore").length);
  return {images:images(view),handled};
}

test("the delivered V169 files are additive and retain the Mantis east and each historical dorsal",()=>{
  const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<169).flatMap(([,batch])=>Object.values(batch));
  const batch=INDIVIDUAL_SPRITE_BATCHES[169];assert.ok(batch);
  assert.equal(history.length,259);assert.equal(manifest.entries.length,7);
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(e=>e.id).sort());
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  const sources=new Set();
  for(const entry of manifest.entries){
    const actual=batch[entry.id],bytes=readFileSync(actual.src);
    assert.equal(sha(bytes),entry.sha256);assert.equal(bytes.length,entry.bytes);
    assert.equal(actual.mirrorSafe,false);assert.deepEqual(actual.directionCoverage,[entry.facing+"_authored"]);
    assert.notEqual(entry.artisticallyApproved,true);assert.notEqual(entry.completeAnimationCycle,true);
    for(const field of ["subjectId","anchor","drawWidth","widthFactor","dimensions","alphaBounds32","heroWeaponId","weaponPresentation","muzzleUV","barrelAngle"])
      assert.deepEqual(actual[field],entry[field]);
    sources.add(entry.path);
  }
  assert.equal(sources.size,7);
  for(const subject of subjects){
    const old=history.find(e=>e.id===subject);
    assert.equal(individualSpriteForHeading(subject,"topdown",0),old);
  }
  assert.equal(individualSpriteForHeading(V155_MANTIS,"three-quarter",0),INDIVIDUAL_SPRITE_BATCHES[155][key(V155_MANTIS,"east")]);
});

test("the actual actor/weapon chain draws one compatible hero body and restores the old paths on failure",t=>{
  const art=prepare(t),view=surface();
  for(const [subject,weaponId]of Object.entries(heroKits))for(const [side,heading]of [["east",0],["west",Math.PI]]){
    const run=create(169,weaponId,"mission_salvage",subject);run.viewProjection="three-quarter";run.p.marineHeading=heading;
    const active=art[key(subject,side)],before=serializeRun(run);
    assert.equal(individualHeroLoadoutForView(run,"three-quarter"),active.entry);
    assert.deepEqual(paintHero(view,run),{images:[active.image],handled:true});
    assert.equal(view.calls.some(c=>c[0]==="rotate"),false);
    assert.deepEqual(view.calls.find(c=>c[0]==="scale"),["scale",1,1/groundScale("three-quarter")]);
    const output=view.calls.find(c=>c[0]==="drawImage"),w=active.entry.drawWidth;
    assert.equal(output[2],-w*active.entry.anchor[0]);assert.equal(output[4],w);assert.equal(output[5],w*active.image.naturalHeight/active.image.naturalWidth);
    const original=active.image;
    for(const mode of ["pending","failed"]){
      try{
        if(mode==="pending")active.image={complete:false,naturalWidth:0,naturalHeight:0};else active.failed=true;
        const fallback=paintHero(view,run);
        assert.deepEqual(fallback,{images:[view.sprites.legs.idle,view.sprites.torso[subject==="sergeant_apone"?"m41a":"unarmed"]],handled:false});
      }finally{active.image=original;active.failed=false;}
      assert.deepEqual(paintHero(view,run),{images:[original],handled:true});
    }
    assert.equal(paintHero(view,{...run,weaponId:"weapon_mines"}).images.includes(original),false);
    setContextProjection(view.ctx,"topdown");
    assert.deepEqual(paintHero(view,run),{images:[art[subject].image,art[weaponId].image],handled:true});
    setContextProjection(view.ctx,"three-quarter");assert.equal(serializeRun(run),before);
    assert.deepEqual(paintHero(view,restoreRun(before)),{images:[original],handled:true});
  }
});

test("the real synthetic renderer follows only its own live discharge and returns to movement without rotating or duplicating the prod",t=>{
  const art=prepare(t),view=surface(),run=create(169,"weapon_cattle_prod","mission_salvage","arch_synth_2122");
  run.viewProjection="three-quarter";run.p.marineHeading=Math.PI;observeField(run);
  const target=addEnemy(run,"warrior",run.p.x+40,run.p.y);target.hp=500;step(run,{});
  const effect=run.effects.find(e=>e.kind==="prod");assert.ok(effect);
  const before=serializeRun(run),east=art[key(run.crewId,"east")].image,west=art[key(run.crewId,"west")].image;
  assert.deepEqual(paintHero(view,run),{images:[east],handled:true});
  assert.equal(view.calls.some(c=>c[0]==="rotate"),false);assert.equal(serializeRun(run),before);
  run.p.marineHeading=Math.PI*.9;
  assert.deepEqual(paintHero(view,run),{images:[east],handled:true});
  run.tick=effect.until;assert.equal(primaryMeleeHeading(run),null);
  assert.deepEqual(paintHero(view,run),{images:[west],handled:true});
});

test("the colon keeps both authored flanks through waiting and rescue, and its loss/extraction states remain unambiguous",t=>{
  const art=prepare(t),view=surface(),run=create(2,"weapon_m41a","mission_extract"),npc=run.pnj;
  assert.equal(npc.type,"pnj_colon_survivant");run.viewProjection="three-quarter";
  const paint=()=>{view.calls.length=0;const overlays=[];const shown=drawLot3Pnj(view.ctx,run,fn=>overlays.push(fn));for(const fn of overlays)fn();return {shown,images:images(view)};};
  for(const side of ["east","west"]){
    Object.assign(run.p,{x:npc.x+(side==="east"?100:-100),y:npc.y});const before=serializeRun(run);
    assert.deepEqual(paint(),{shown:true,images:[art[key(npc.type,side)].image]});
    assert.ok(view.calls.some(c=>c[0]==="fillText"&&c[1]==="À SECOURIR"));assert.equal(serializeRun(run),before);
    const resource=art[key(npc.type,side)];resource.failed=true;
    try{assert.deepEqual(paint(),{shown:true,images:[]});}finally{resource.failed=false;}
  }
  Object.assign(run.p,{x:npc.x+10,y:npc.y});lot3PnjStep(run,{event(){},move(){throw Error("a nearby contact must not relocate the colon");}});
  assert.equal(npc.state,"suit");assert.deepEqual(paint(),{shown:true,images:[art[key(npc.type,"east")].image]});
  const lost=restoreRun(serializeRun(run));lost.pnj.hp=0;lost.pnj.state="mort";view.calls.length=0;
  assert.equal(drawLot3Pnj(view.ctx,lost),true);assert.deepEqual(images(view),[]);assert.ok(view.calls.some(c=>c[0]==="fillText"&&c[1]==="PERDU"));
  assert.equal(lot3PnjExtract(lost),0);
  Object.assign(run.p,{x:run.exit.x,y:run.exit.y});Object.assign(npc,{x:run.exit.x,y:run.exit.y});
  assert.equal(lot3PnjExtract(run),LOT3_PNJ_BY_ID[npc.type].bonusScore);assert.equal(npc.state,"sauve");
  assert.equal(lot3PnjExtract(run),0);assert.deepEqual(paint(),{shown:false,images:[]});
});

test("Mantis uses its new west flank independently while historical east, dorsal and archive eligibility remain intact",t=>{
  const art=prepare(t),view=surface(),run=create(169,"weapon_m41a","mission_salvage"),enemy=addEnemy(run,V155_MANTIS,420,688);
  assert.ok(enemy);const original=serializeRun(run);
  for(const [side,target]of [["east",{x:500,y:688}],["west",{x:300,y:688}]]){
    view.calls.length=0;assert.equal(drawFranchiseEnemy(view.ctx,enemy,target,run.tick),true);
    assert.deepEqual(images(view),[art[key(V155_MANTIS,side)].image]);
    assert.equal(view.calls.some(c=>c[0]==="scale"&&c[1]===-1),false);
  }
  art[key(V155_MANTIS,"west")].failed=true;view.calls.length=0;
  try{assert.equal(drawFranchiseEnemy(view.ctx,enemy,{x:300,y:688},run.tick),true);assert.deepEqual(images(view),[]);}finally{art[key(V155_MANTIS,"west")].failed=false;}
  setContextProjection(view.ctx,"topdown");view.calls.length=0;drawFranchiseEnemy(view.ctx,enemy,{x:300,y:688},run.tick);
  assert.deepEqual(images(view),[art[V155_MANTIS].image]);assert.equal(serializeRun(run),original);
  assert.equal(v155ArchiveType("mission_salvage",0,.37,299),null);assert.equal(v155ArchiveType("mission_salvage",0,.37,300),V155_MANTIS);
  assert.equal(v155ArchiveType("mission_extract",0,.37,300),null);assert.equal(addEnemy(create(169),V155_MANTIS,420,688),null);
});

test("V169 destinations retain the real kit, rescue and collector mission routes with the requested camera",()=>{
  for(const entry of Object.values(INDIVIDUAL_SPRITE_BATCHES[169])){
    const previous=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]),current=spriteMissionPresence(entry);
    assert.equal(current.artUse,"runtime_pose");assert.deepEqual(current.routes,previous.routes);
    for(const route of current.routes)assert.ok(spriteDestinationHref(route,entry.projection).endsWith("vue=three-quarter"));
    if(entry.subjectId==="pnj_colon_survivant")assert.deepEqual(current.routes.map(r=>r.id),["mission_extract","mission_salvage"]);
    else assert.deepEqual(current.routes.map(r=>r.id),["mission_salvage"]);
    if(entry.category==="enemy")assert.equal(current.routes[0].from,300);
  }
});
