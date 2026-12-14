import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex,individualSpriteForView,individualSpriteForHeading,loadIndividualSprite} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from './franchise-roster.mjs';
import {drawFranchiseEnemy} from './franchise-art.mjs';
import {setContextProjection,groundScale} from './mission-projection.mjs';
import {create,addEnemy,fits,clearLine} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v162.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<162).flatMap(([,batch])=>Object.values(batch));
const categories={fr_wy_combat_synth:'enemy',pnj_technicien_poste:'npc',pnj_medecin_colonie:'npc'};
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} != ${expected}`);

function surface(projection){
  const calls=[],ctx=new Proxy({}, {get(target,key){return target[key]??(target[key]=(...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,projection);return {ctx,calls};
}
function installImages(t,ids){
  const old=globalThis.Image;
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  t.after(()=>{if(old===undefined)delete globalThis.Image;else globalThis.Image=old;});
  return Object.fromEntries(ids.map(id=>{
    const resource=loadIndividualSprite(id);assert.ok(resource);
    resource.failed=false;Object.assign(resource.image,{complete:false,naturalWidth:0,naturalHeight:0});
    return [id,resource];
  }));
}
function ready(resource){
  const png=readFileSync(resource.entry.src);resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:png.readUInt32BE(16),naturalHeight:png.readUInt32BE(20)});
}
function fixture(){
  const run=create(5,'weapon_m41a','mission_salvage');run.viewProjection='three-quarter';
  const definition=ROSTER_BY_ID.fr_wy_combat_synth;
  const distance=[112,96,80,64,48,32].find(distance=>{const point={x:run.p.x-distance,y:run.p.y};return fits(run.grid,point.x,point.y,definition.r)&&clearLine(run.grid,point,run.p);});
  assert.ok(distance);const enemy=addEnemy(run,definition.id,run.p.x-distance,run.p.y);assert.ok(enemy);
  return {run,enemy};
}

test('V162 fills only missing character views, keeping every historical definition and dorsal selection',()=>{
  assert.equal(manifest.version,162);assert.equal(manifest.baseCommit,'737d9081276a389dc6bc49d575c38b01e3e4c529');
  assert.equal(history.length,217);
  const batch=INDIVIDUAL_SPRITE_BATCHES[162];assert.ok(batch);
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  assert.ok(manifest.entries.length>=3&&manifest.entries.length<=6);
  assert.deepEqual(manifest.plannedExports.map(entry=>entry.id).sort(),Object.keys(categories).flatMap(subject=>['east','west'].map(side=>subject+'__three_quarter_'+side)).sort());
  const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
  const throughV162=createProjectionIndex(Object.fromEntries([...history,...Object.values(batch)].map(entry=>[entry.id,entry])));
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  for(const subject of new Set(history.map(entry=>entry.subjectId??entry.id))){
    assert.equal(throughV162(subject,'topdown'),before(subject,'topdown'),subject+' keeps its dorsal selection');
    const added=manifest.entries.find(entry=>entry.subjectId===subject&&entry.facing==='east');
    assert.equal(throughV162(subject,'three-quarter'),added?.id??before(subject,'three-quarter'),subject);
  }
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src);
    assert.equal(before(entry.subjectId,'three-quarter'),null);
    assert.equal(actual.category,categories[entry.subjectId]);assert.equal(actual.sourceWork,'ORI');
    assert.equal(actual.visualStatus,'GENERATED_REVIEW_PENDING');assert.notEqual(actual.displayOnly,true);
    assert.equal(actual.mirrorSafe,false);assert.deepEqual(actual.directionCoverage,[entry.facing+'_authored']);
    if(entry.facing==='west'){
      assert.equal(actual.projectionDefault,false);assert.equal(actual.runtimeUse,'authored_character_direction');
    }
    assert.equal(String(actual.src),String(new URL('../'+entry.path,import.meta.url)));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);assert.equal(png[24],8);assert.equal(png[25],6);
    assert.deepEqual(actual.anchor,entry.anchor);assert.deepEqual(actual.alphaBounds32,entry.alphaBounds32);assert.deepEqual(actual.dimensions,entry.dimensions);
    if(entry.category==='npc')assert.equal(ROSTER_BY_ID[entry.subjectId],undefined,'A new NPC view is not an enemy identity');
  }
  for(const subject of Object.keys(categories)){
    const east=batch[subject+'__three_quarter_east'],west=batch[subject+'__three_quarter_west']??null;
    assert.ok(east);
    assert.equal(individualSpriteForView(subject,'topdown').id,subject);
    assert.equal(individualSpriteForView(subject,'three-quarter'),east);
    for(const angle of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,2*Math.PI])assert.equal(individualSpriteForHeading(subject,'three-quarter',angle),east);
    for(const angle of [Math.PI,-Math.PI,3*Math.PI/4])assert.equal(individualSpriteForHeading(subject,'three-quarter',angle),west,'Only a separately authored west pose can be selected');
  }
});

test('V162 synthetic uses the actual flank at its gameplay radius, with independent loading failures and no mirroring',t=>{
  const subject='fr_wy_combat_synth',entries=manifest.entries.filter(entry=>entry.subjectId===subject);
  const {run,enemy}=fixture(),resources=installImages(t,[subject,...entries.map(entry=>entry.id)]),view=surface('three-quarter');
  const eastArt=resources[subject+'__three_quarter_east'],westArt=resources[subject+'__three_quarter_west']??null,oldArt=resources[subject];
  const expected={r:11,hp:70,speed:64,damage:8,archetype:'ranged'};
  for(const [key,value]of Object.entries(expected))assert.equal(enemy[key],value,'Existing synthetic '+key);
  for(const [key,value]of Object.entries({shot:'kinetic',shotDamage:6,burst:3}))assert.equal(ROSTER_BY_ID[enemy.type][key],value,'Existing synthetic weapon '+key);
  const east={x:enemy.x+100,y:enemy.y},west={x:enemy.x-100,y:enemy.y};
  const paint=(target,drawn)=>{
    const before=serializeRun(run);view.calls.length=0;assert.equal(drawFranchiseEnemy(view.ctx,enemy,target,run.tick),true);
    assert.equal(serializeRun(run),before);assert.equal(view.calls.filter(([op])=>op==='save').length,view.calls.filter(([op])=>op==='restore').length);
    const images=view.calls.filter(([op])=>op==='drawImage');assert.deepEqual(images.map(([,image])=>image),drawn?[drawn.image]:[]);
    assert.equal(view.calls.some(([op,x])=>op==='scale'&&x<0),false,'No runtime mirror may swap the equipment');
    if(drawn){
      const entry=drawn.entry;
      const [,,left,top,width,height]=images[0];close(width,expected.r*entry.widthFactor);
      close(height/width,drawn.image.naturalHeight/drawn.image.naturalWidth);close(left,-width*entry.anchor[0]);close(top,-height*entry.anchor[1]);
      if(entry.projection==='three-quarter'){
        assert.equal(view.calls.some(([op])=>op==='rotate'),false);
        const scale=view.calls.find(([op])=>op==='scale');assert.ok(scale);assert.equal(scale[1],1);close(scale[2]*groundScale('three-quarter'),1);
      }
    }else{
      assert.ok(view.calls.filter(([op])=>op==='fill').length>1,'The tactical synthetic remains visible beyond the shadow');
    }
  };
  ready(oldArt);paint(east,null);paint(west,null);
  ready(eastArt);paint(east,eastArt);paint(west,null);
  if(westArt){
    ready(westArt);paint(west,westArt);
    eastArt.image.onerror();paint(east,null);paint(west,westArt);ready(eastArt);
    westArt.image.onerror();paint(west,null);paint(east,eastArt);ready(westArt);
  }
  Object.assign(enemy,{rTicks:1,rAngle:Math.PI});paint(east,westArt);
  Object.assign(enemy,{rTicks:0});
  eastArt.image.onerror();paint(east,null);ready(eastArt);paint(east,eastArt);
  setContextProjection(view.ctx,'topdown');paint(west,oldArt);
  oldArt.image.onerror();paint(east,null);
});

test('V162 entries retain real Archives access, encounter conditions and the requested camera',()=>{
  for(const entry of manifest.entries){
    const current=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.id]);
    const old=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]);
    assert.equal(current.artUse,'runtime_pose');assert.deepEqual(current.routes,old.routes);assert.equal(current.routes.length,1);
    const route=current.routes[0];assert.equal(route.id,'mission_salvage');
    if(entry.category==='enemy'){assert.equal(route.from,45);assert.equal(route.role,'archive_pool');}
    else assert.equal(route.role,'npc');
    assert.equal(spriteDestinationHref(route,'three-quarter'),'./index.html?contrat=mission_salvage&vue=three-quarter');
    assert.equal(spriteDestinationHref(route,'topdown'),'./index.html?contrat=mission_salvage&vue=topdown');
  }
  assert.equal(ROSTER_BY_ID.fr_panther_neca_2022,undefined);
});

test('V162 selection survives the real save roundtrip with stable synthetic and NPC identities',()=>{
  const {run,enemy}=fixture();
  assert.equal(run.pnj.type,'pnj_medecin_colonie');assert.equal(run.poste.type,'pnj_technicien_poste');
  const serialized=serializeRun(run),restored=restoreRun(serialized);assert.ok(restored);
  assert.equal(serializeRun(restored),serialized);assert.equal(restored.rng,run.rng);assert.equal(restored.viewProjection,'three-quarter');
  assert.deepEqual(restored.enemies[0],enemy);assert.deepEqual(restored.pnj,run.pnj);assert.deepEqual(restored.poste,run.poste);
  for(const entry of manifest.entries){
    assert.equal(serialized.includes(entry.id),false,'The save keeps game identities, not asset variant IDs');
    assert.equal(individualSpriteForView(entry.subjectId,restored.viewProjection),INDIVIDUAL_SPRITES[entry.subjectId+'__three_quarter_east']);
    assert.equal(individualSpriteForHeading(entry.subjectId,restored.viewProjection,entry.facing==='west'?Math.PI:0),INDIVIDUAL_SPRITES[entry.id]);
  }
});
