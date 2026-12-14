import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v166.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<166).flatMap(([,batch])=>Object.values(batch));
const batch=INDIVIDUAL_SPRITE_BATCHES[166];

test('V166 adds explicit prop states while every historical default and character remains unchanged',()=>{
  assert.equal(history.length,244);
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
  const after=createProjectionIndex({...Object.fromEntries(history.map(entry=>[entry.id,entry])),...batch});
  for(const subject of new Set([...history,...Object.values(batch)].map(entry=>entry.subjectId??entry.id))){
    for(const projection of ['topdown','three-quarter'])assert.equal(after(subject,projection),before(subject,projection),subject+' '+projection);
  }
  assert.deepEqual([...new Set(Object.values(batch).map(entry=>entry.subjectId))].sort(),['prop_containment_vent','prop_freight_stack']);
  for(const subject of ['prop_containment_vent','prop_freight_stack']){
    assert.equal(after(subject,'topdown'),null,'The historical prop renderer is not an invented dorsal catalogue entry');
    assert.equal(after(subject,'three-quarter'),null,'Only the explicit floor state or obstacle renderer selects the new view');
  }
  assert.equal(Object.values(batch).some(entry=>entry.category==='enemy'),false);
});

test('V166 exposes three independent original PNGs with their measured anchors and native aspect metadata',()=>{
  const compiled=readFileSync(new URL('./individual-sprite-registry-v166.mjs',import.meta.url),'utf8');
  const urls=[...compiled.matchAll(/new URL\(\s*(["'])(.*?)\1\s*,\s*import\.meta\.url\s*\)/g)].map(match=>match[2]);
  const paths=new Set(),digests=new Set();
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src);
    assert.ok(urls.includes('../'+entry.path));
    assert.equal(String(actual.src),String(new URL('../'+entry.path,import.meta.url)));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);assert.equal(png[24],8);assert.equal(png[25],6);
    for(const field of ['subjectId','category','sourceWork','projection','facing','runtimeUse','anchor','drawWidth','dimensions','alphaBounds32','directionCoverage','propState','projectionDefault'])assert.deepEqual(actual[field],entry[field],entry.id+' '+field);
    assert.equal(actual.category,'prop');assert.equal(actual.sourceWork,'ORI');assert.equal(actual.mirrorSafe,false);
    assert.equal(actual.projectionDefault,false);assert.equal(actual.displayOnly,undefined);
    assert.equal(actual.widthFactor,undefined);assert.equal(actual.reuseOf,undefined);
    assert.deepEqual(actual.directionCoverage,['south_authored']);
    paths.add(entry.path);digests.add(entry.sha256);
  }
  assert.equal(paths.size,manifest.entries.length);assert.equal(digests.size,manifest.entries.length);
});

test('V166 destinations distinguish the Confinement floor shutter from real hangar freight routes',()=>{
  for(const entry of Object.values(batch)){
    const presence=spriteMissionPresence(entry),floor=entry.subjectId==='prop_containment_vent';
    assert.equal(presence.artUse,'runtime_pose');
    assert.deepEqual(presence.routes.map(route=>route.id),floor?['mission_containment']:['mission_extract','mission_salvage','mission_hangar_patrol']);
    assert.equal(entry.runtimeUse,floor?'authored_floor_prop_state':'authored_static_obstacle');
    for(const route of presence.routes){
      assert.equal(route.kind,'mission');assert.equal(route.role,floor?'floor_prop':'static_obstacle');
      assert.equal(spriteDestinationHref(route,entry.projection),'./index.html?contrat='+route.id+'&vue=three-quarter');
      assert.notEqual(route.id,'mission_survival','The district Survival map does not draw the V114 freight piles');
      assert.match(route.note,floor?/sous les acteurs/:/trois cases sur trois/);
      assert.match(route.note,floor?/V109/:/V114/);
      if(floor)assert.equal(route.label,'Confinement');
    }
  }
});
