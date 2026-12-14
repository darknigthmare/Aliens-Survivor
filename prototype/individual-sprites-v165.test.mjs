import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v165.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<165).flatMap(([,batch])=>Object.values(batch));
const batch=INDIVIDUAL_SPRITE_BATCHES[165];

test('V165 keeps historical definitions and isolates the contact cultist from the ranged role',()=>{
  assert.equal(history.length,234);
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
  assert.equal(after('fr_dd_cultist','topdown'),'fr_dd_cultist');
  assert.equal(after('fr_dd_cultist','three-quarter'),before('fr_dd_cultist','three-quarter'));
  assert.equal(INDIVIDUAL_SPRITES.fr_lethe_cultist.reuseOf,'fr_dd_cultist','Historical lineage remains visible');
  assert.equal(INDIVIDUAL_SPRITES.fr_lethe_cultist.path,INDIVIDUAL_SPRITES.fr_dd_cultist.path);
  for(const entry of Object.values(batch).filter(entry=>entry.subjectId==='fr_lethe_cultist')){
    assert.notEqual(entry.path,INDIVIDUAL_SPRITES.fr_dd_cultist.path);
    assert.equal(entry.reuseOf,undefined,'An authored contact role is not a new alias of the ranged role');
  }
  for(const subject of ['prop_evolution_chest','prop_field_case']){
    assert.equal(after(subject,'topdown'),null,'The historical prop renderer is not a fabricated catalogue export');
    assert.equal(after(subject,'three-quarter'),null,'The actual state chooses the explicit view');
  }
});

test('V165 PNGs are independent packaged files with the reviewed geometry and exact original bytes',()=>{
  const compiled=readFileSync(new URL('./individual-sprite-registry-v165.mjs',import.meta.url),'utf8');
  const urls=[...compiled.matchAll(/new URL\(\s*(["'])(.*?)\1\s*,\s*import\.meta\.url\s*\)/g)].map(match=>match[2]);
  const paths=new Set(),digests=new Set();
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src);
    assert.ok(urls.includes('../'+entry.path));
    assert.equal(String(actual.src),String(new URL('../'+entry.path,import.meta.url)));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);assert.equal(png[24],8);assert.equal(png[25],6);
    for(const field of ['subjectId','category','sourceWork','projection','facing','runtimeUse','anchor','drawWidth','widthFactor','dimensions','alphaBounds32','directionCoverage','propState','supersedesView'])assert.deepEqual(actual[field],entry[field],entry.id+' '+field);
    assert.equal(actual.mirrorSafe,false);assert.equal(actual.displayOnly,undefined);
    paths.add(entry.path);digests.add(entry.sha256);
  }
  assert.equal(paths.size,manifest.entries.length);assert.equal(digests.size,manifest.entries.length);
});

test('V165 destinations retain enemy squad conditions and expose real chest and medical-case states',()=>{
  for(const entry of Object.values(batch)){
    const presence=spriteMissionPresence(entry),isProp=entry.category==='prop';
    assert.equal(presence.artUse,'runtime_pose');
    assert.deepEqual(presence.routes.map(route=>route.id),isProp?['mission_extract','mission_salvage','mission_survival']:['mission_salvage']);
    for(const route of presence.routes){
      assert.equal(route.kind,'mission');
      assert.equal(spriteDestinationHref(route,entry.projection),'./index.html?contrat='+route.id+'&vue='+entry.projection);
      if(isProp){
        assert.equal(route.role,'interactive_prop');
        if(entry.subjectId==='prop_evolution_chest')assert.match(route.note,/choix de récompense en attente/);
        else assert.match(route.note,/tant qu’il reste des soins/);
      }else{
        assert.equal(route.from,45);assert.equal(route.role,'faction_squad');
        assert.deepEqual(presence.routes,spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]).routes);
      }
    }
  }
  const ranged=spriteMissionPresence(INDIVIDUAL_SPRITES.fr_dd_cultist).routes;
  assert.deepEqual(ranged.map(route=>[route.id,route.from,route.role]),[['mission_salvage',300,'archive_pool']]);
});
