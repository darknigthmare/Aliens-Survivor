import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v164.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<164).flatMap(([,batch])=>Object.values(batch));
const batch=INDIVIDUAL_SPRITE_BATCHES[164];

test('V164 keeps all historical catalogue definitions and changes only the declared actor defaults',()=>{
  assert.equal(history.length,225);
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
  const after=createProjectionIndex(Object.fromEntries([...history,...Object.values(batch)].map(entry=>[entry.id,entry])));
  const changes=[];
  for(const subject of new Set([...history,...Object.values(batch)].map(entry=>entry.subjectId??entry.id))){
    for(const projection of ['topdown','three-quarter']){
      const oldId=before(subject,projection),newId=after(subject,projection);
      if(oldId!==newId)changes.push({subjectId:subject,projection,oldId,newId});
    }
  }
  const expected=manifest.entries.filter(entry=>entry.category==='enemy'&&entry.projectionDefault!==false).map(entry=>({
    subjectId:entry.subjectId,projection:entry.projection,oldId:entry.projection==='topdown'?entry.subjectId:null,newId:entry.id}));
  const key=row=>row.subjectId+' '+row.projection;
  assert.deepEqual(changes.sort((a,b)=>key(a).localeCompare(key(b))),expected.sort((a,b)=>key(a).localeCompare(key(b))));
  for(const subject of ['prop_colony_relay','prop_archive_case']){
    assert.equal(after(subject,'topdown'),null,'The historical V113 state renderer is not a fabricated catalogue export');
    assert.equal(after(subject,'three-quarter'),null,'A scene state must be selected by its explicit renderer');
  }
});

test('V164 selected PNGs have independent literal package dependencies and preserve measured metadata',()=>{
  const compiled=readFileSync(new URL('./individual-sprite-registry-v164.mjs',import.meta.url),'utf8');
  const urls=[...compiled.matchAll(/new URL\(\s*(["'])(.*?)\1\s*,\s*import\.meta\.url\s*\)/g)].map(match=>match[2]);
  const paths=new Set(),digests=new Set();
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src);
    assert.ok(urls.includes('../'+entry.path));
    assert.equal(String(actual.src),String(new URL('../'+entry.path,import.meta.url)));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);assert.equal(png[24],8);assert.equal(png[25],6);
    for(const field of ['subjectId','category','sourceWork','projection','facing','runtimeUse','anchor','drawWidth','dimensions','alphaBounds32','directionCoverage','propState','supersedesView'])assert.deepEqual(actual[field],entry[field],entry.id+' '+field);
    assert.equal(actual.mirrorSafe,false);assert.equal(actual.displayOnly,undefined);
    paths.add(entry.path);digests.add(entry.sha256);
  }
  assert.equal(paths.size,manifest.entries.length);assert.equal(digests.size,manifest.entries.length);
});

test('V164 mission links reflect established prop states and exact enemy roster thresholds',()=>{
  for(const entry of Object.values(batch)){
    const presence=spriteMissionPresence(entry),expected=entry.subjectId==='prop_colony_relay'?['mission_extract','mission_salvage','mission_hangar_patrol']:
      entry.subjectId==='prop_archive_case'?['mission_extract','mission_salvage']:['mission_salvage'];
    assert.equal(presence.artUse,'runtime_pose');assert.deepEqual(presence.routes.map(route=>route.id),expected);
    for(const route of presence.routes){
      assert.equal(route.kind,'mission');
      assert.equal(spriteDestinationHref(route,entry.projection),'./index.html?contrat='+route.id+'&vue='+entry.projection);
      if(entry.category==='enemy'){
        assert.equal(route.from,entry.subjectId==='fr_joe_hazard'?300:45);
        assert.equal(route.role,'archive_pool');
        assert.deepEqual(presence.routes,spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]).routes);
      }else assert.equal(route.role,'interactive_prop');
    }
  }
});
