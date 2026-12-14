import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex,individualSpriteForHeading} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v167.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<167).flatMap(([,batch])=>Object.values(batch));
const batch=INDIVIDUAL_SPRITE_BATCHES[167];

test('V167 gives two existing NPCs authored flank choices without changing historical identities or other default views',()=>{
  assert.equal(history.length,247);
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  const old=Object.fromEntries(history.map(entry=>[entry.id,entry]));
  const before=createProjectionIndex(old),after=createProjectionIndex({...old,...batch});
  const changed=[];
  for(const subject of new Set(history.map(entry=>entry.subjectId??entry.id))){
    for(const projection of ['topdown','three-quarter']){
      if(after(subject,projection)!==before(subject,projection))changed.push([subject,projection,before(subject,projection),after(subject,projection)]);
    }
  }
  const expected=manifest.entries.filter(entry=>entry.facing==='east').map(entry=>[entry.subjectId,'three-quarter',null,entry.id]);
  assert.deepEqual(changed.sort(),expected.sort());
  assert.deepEqual([...new Set(Object.values(batch).map(entry=>entry.subjectId))].sort(),['pnj_armurier_comptoir','pnj_personnel_compagnie']);
  assert.ok(Object.values(batch).every(entry=>entry.category==='npc'&&Object.hasOwn(old,entry.subjectId)));
});

test('V167 packages independent original PNGs with literal URLs, measured geometry and separate side selection',()=>{
  const compiled=readFileSync(new URL('./individual-sprite-registry-v167.mjs',import.meta.url),'utf8');
  const urls=[...compiled.matchAll(/new URL\(\s*(["'])(.*?)\1\s*,\s*import\.meta\.url\s*\)/g)].map(match=>match[2]);
  const paths=new Set(),digests=new Set();
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src);
    assert.ok(urls.includes('../'+entry.path));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);
    assert.equal(png.byteLength,entry.bytes);
    assert.equal(actual.category,'npc');assert.equal(actual.sourceWork,'ORI');
    assert.equal(actual.mirrorSafe,false);assert.deepEqual(actual.directionCoverage,[entry.facing+'_authored']);
    for(const key of ['anchor','drawWidth','dimensions','alphaBounds32'])assert.deepEqual(actual[key],entry[key]);
    assert.equal(actual.displayOnly,undefined);
    assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',entry.facing==='west'?Math.PI:0),actual);
    paths.add(entry.path);digests.add(entry.sha256);
  }
  assert.equal(paths.size,manifest.entries.length);assert.equal(digests.size,manifest.entries.length);
});

test('V167 keeps the existing Archives NPC routes and camera parameter, with no fabricated mission',()=>{
  for(const entry of Object.values(batch)){
    const previous=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]);
    const current=spriteMissionPresence(entry);
    assert.equal(current.artUse,'runtime_pose');assert.deepEqual(current.routes,previous.routes);
    assert.equal(current.routes.length,1);assert.equal(current.routes[0].id,'mission_salvage');
    assert.equal(current.routes[0].role,'npc');
    assert.equal(spriteDestinationHref(current.routes[0],entry.projection),'./index.html?contrat=mission_salvage&vue=three-quarter');
    assert.equal(spriteDestinationHref(previous.routes[0],'topdown'),'./index.html?contrat=mission_salvage&vue=topdown');
  }
});
