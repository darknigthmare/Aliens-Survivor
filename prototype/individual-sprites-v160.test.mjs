import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {INDIVIDUAL_SPRITES as CURRENT_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {createProjectionIndex,createHeadingIndex,createIndividualSpriteRenderer,loadIndividualSprite} from "./individual-sprites-v145.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {ROSTER_BY_ID} from "./franchise-roster.mjs";
import {spriteMissionPresence,spriteDestinationHref} from "./individual-sprite-missions-v151.mjs";
import {setContextProjection,groundScale} from "./mission-projection.mjs";
import {create,addEnemy,fits,clearLine} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v160.json",import.meta.url),"utf8"));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<160).flatMap(([,batch])=>Object.values(batch));
// V160's missing-heading assertions describe this dated catalogue. Later
// additive flanks are verified by their own lot's tests, not treated as absent.
const spritesV160=Object.freeze(Object.assign({},...Object.entries(INDIVIDUAL_SPRITE_BATCHES)
  .filter(([version])=>Number(version)<=160).map(([,batch])=>batch)));
const projectionV160=createProjectionIndex(spritesV160),headingV160=createHeadingIndex(spritesV160,projectionV160);
const spriteForViewV160=(subject,projection)=>spritesV160[projectionV160(subject,projection)]??null;
const spriteForHeadingV160=(subject,projection,heading)=>spritesV160[headingV160(subject,projection,heading)]??null;
const active=manifest.entries.filter(entry=>!entry.displayOnly),inspection=manifest.entries.filter(entry=>entry.displayOnly);
const expectedGameplay={
  fr_colonial_agent:{r:10,hp:40,speed:60,damage:6,archetype:"ranged",from:45,role:"faction_squad"},
  fr_rhino_neca_2020:{r:15,hp:160,speed:50,damage:16,archetype:"brute",from:300,role:"archive_pool"}
};
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);
function surface(projection){
  const calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??(target[key]=(...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,projection);return {ctx,calls};
}
function installImages(t){
  const old=globalThis.Image;globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(old===undefined)delete globalThis.Image;else globalThis.Image=old;});
  const resources=new Map(manifest.entries.map(entry=>[entry.id,loadIndividualSprite(entry.id)]));
  for(const resource of resources.values()){resource.failed=false;Object.assign(resource.image,{complete:false,naturalWidth:0,naturalHeight:0});}
  return resources;
}
function ready(resource){
  const png=readFileSync(resource.entry.src);resource.failed=false;Object.assign(resource.image,{complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});
}
function fixture(subject,projection){
  const run=create(160,"weapon_m41a","mission_salvage"),definition=ROSTER_BY_ID[subject];run.viewProjection=projection;
  const distance=[112,96,80,64,48,32].find(distance=>{const point={x:run.p.x-distance,y:run.p.y};return fits(run.grid,point.x,point.y,definition.r)&&clearLine(run.grid,point,run.p);});
  assert.ok(distance);const enemy=addEnemy(run,subject,run.p.x-distance,run.p.y);assert.ok(enemy);return {run,enemy};
}

test("V160 keeps all211 historical definitions and routes, with distinct original PNGs and an unplayable inspection entry",()=>{
  assert.equal(manifest.version,160);assert.equal(manifest.baseCommit,"b93dbd9f7e49abf146c93a63105d04ebdcce7fdd");assert.equal(history.length,211);
  const batch=INDIVIDUAL_SPRITE_BATCHES[160];assert.ok(batch);assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  for(const entry of history)assert.equal(CURRENT_SPRITES[entry.id],entry);
  const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
  // This assertion describes the V160 delivery. Later additive batches may
  // supply previously missing views without rewriting any V160 definition.
  const throughV160=projectionV160;
  for(const subject of new Set(history.map(entry=>entry.subjectId??entry.id)))for(const projection of ["topdown","three-quarter"]){
    const declared=active.find(entry=>(entry.subjectId??entry.id)===subject&&entry.projection===projection&&entry.projectionDefault!==false);
    assert.equal(throughV160(subject,projection),declared?.id??before(subject,projection),subject+" "+projection);
  }
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src);
    assert.equal(String(actual.src),String(new URL("../"+entry.path,import.meta.url)));
    assert.equal(createHash("sha256").update(png).digest("hex"),entry.sha256);assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);assert.equal(png[24],8);assert.equal(png[25],6);
    assert.equal(actual.category,"enemy");assert.equal(actual.visualStatus,"GENERATED_REVIEW_PENDING");
    if(entry.displayOnly){
      assert.equal(ROSTER_BY_ID[entry.subjectId??entry.id],undefined);
      assert.equal(spriteForHeadingV160(entry.subjectId??entry.id,entry.projection,0),null);
      const presence=spriteMissionPresence(actual);assert.equal(presence.artUse,"inspection_only");assert.deepEqual(presence.routes,[]);
    }
  }
  assert.ok(active.length>0);assert.ok(inspection.some(entry=>(entry.subjectId??entry.id)==="fr_panther_neca_2022"));
});

test("every playable V160 PNG uses the real enemy renderer with pending/error fallback, while the dated V160 renderer rejects absent headings",t=>{
  const resources=installImages(t);
  const drawV160=createIndividualSpriteRenderer(spritesV160,id=>resources.get(id));
  for(const entry of active){
    const subject=entry.subjectId??entry.id,expected=expectedGameplay[subject];assert.ok(expected,subject);
    const {run,enemy}=fixture(subject,entry.projection),resource=resources.get(entry.id),view=surface(entry.projection);
    for(const key of ["r","hp","speed","damage","archetype"])assert.equal(enemy[key],expected[key],subject+" "+key);
    const east={x:enemy.x+100,y:enemy.y},west={x:enemy.x-100,y:enemy.y};
    const paint=(target,drawn)=>{
      const before=serializeRun(run);view.calls.length=0;assert.equal(drawFranchiseEnemy(view.ctx,enemy,target,run.tick),true);
      assert.equal(serializeRun(run),before);assert.equal(view.calls.filter(([op])=>op==="save").length,view.calls.filter(([op])=>op==="restore").length);
      const images=view.calls.filter(([op])=>op==="drawImage");assert.deepEqual(images.map(([,image])=>image),drawn?[drawn.image]:[]);
      if(drawn){
        const [,,left,top,width,height]=images[0];close(width,expected.r*entry.widthFactor);close(height/width,entry.dimensions[1]/entry.dimensions[0]);
        close(left,-width*entry.anchor[0]);close(top,-height*entry.anchor[1]);
        if(entry.projection==="three-quarter"){
          assert.equal(view.calls.some(([op])=>op==="rotate"),false);const scale=view.calls.find(([op])=>op==="scale");assert.ok(scale);close(scale[2]*groundScale(entry.projection),1);
          if(!entry.mirrorSafe)assert.equal(scale[1],1);
        }
      }else assert.ok(view.calls.filter(([op])=>op==="fill").length>1,"The actual tactical body remains visible beyond the shadow.");
    };
    assert.equal(spriteForViewV160(subject,entry.projection)?.id,entry.id);paint(east,null);ready(resource);paint(east,resource);
    if(entry.projection==="three-quarter"&&!entry.mirrorSafe){
      assert.equal(spriteForHeadingV160(subject,entry.projection,Math.PI),null);
      view.calls.length=0;
      assert.equal(drawV160(view.ctx,subject,{x:enemy.x,y:enemy.y,radius:enemy.r,heading:Math.PI,projection:entry.projection}),false,
        "V160 has no authored west view; its caller must retain the tactical fallback even with east ready");
      assert.deepEqual(view.calls,[],"the dated renderer must not borrow or mirror its ready east image");
    }
    else paint(west,resource);
    resource.image.onerror();paint(east,null);ready(resource);
  }
});

test("playable V160 views retain the intended Archives timing, selected camera and saved identity",()=>{
  for(const entry of active){
    const subject=entry.subjectId??entry.id,expected=expectedGameplay[subject],registered=spritesV160[entry.id],presence=spriteMissionPresence(registered);
    assert.equal(presence.artUse,"runtime_pose");assert.equal(presence.routes.length,1);
    const route=presence.routes[0];assert.equal(route.id,"mission_salvage");assert.equal(route.from,expected.from);assert.equal(route.role,expected.role);
    assert.equal(spriteDestinationHref(route,entry.projection),"./index.html?contrat=mission_salvage&vue="+entry.projection);
    const {run,enemy}=fixture(subject,entry.projection),serialized=serializeRun(run),restored=restoreRun(serialized);assert.ok(restored);
    assert.equal(serializeRun(restored),serialized);assert.equal(restored.enemies[0].type,subject);assert.equal(restored.enemies[0].r,expected.r);
    assert.equal(restored.viewProjection,entry.projection);assert.equal(restored.rng,run.rng);assert.deepEqual(restored.enemies[0],enemy);
    assert.equal(spriteForViewV160(restored.enemies[0].type,restored.viewProjection),registered);
  }
  assert.equal(ROSTER_BY_ID.fr_panther_neca_2022,undefined,"The partial Panther sheet is not a playable identity.");
});
