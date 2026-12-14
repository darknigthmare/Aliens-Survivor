import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex,individualSpriteForView,individualSpriteForHeading} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from './franchise-roster.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v161.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<161).flatMap(([,batch])=>Object.values(batch));

test('V161 adds the two original prop projections and preserves every earlier definition and dorsal selection',()=>{
  assert.equal(history.length,215);
  const batch=INDIVIDUAL_SPRITE_BATCHES[161];
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  assert.equal(Object.keys(batch).length,2);
  const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
  const after=createProjectionIndex(Object.fromEntries([...history,...Object.values(batch)].map(entry=>[entry.id,entry])));
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  for(const subject of new Set(history.map(entry=>entry.subjectId??entry.id))){
    assert.equal(after(subject,'topdown'),before(subject,'topdown'),subject+' keeps its dorsal image');
    const added=manifest.entries.find(entry=>entry.subjectId===subject);
    assert.equal(after(subject,'three-quarter'),added?.id??before(subject,'three-quarter'));
  }
  for(const entry of manifest.entries){
    assert.equal(before(entry.subjectId,'three-quarter'),null);
    assert.equal(ROSTER_BY_ID[entry.id],undefined,'A prop view must not become an enemy');
    assert.equal(ROSTER_BY_ID[entry.subjectId],undefined);
    assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),batch[entry.id]);
    assert.equal(individualSpriteForView(entry.subjectId,'topdown').id,entry.subjectId);
    // Fixed scenery does not acquire a mirrored variant from an arbitrary actor heading.
    for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',angle),batch[entry.id]);
    const png=readFileSync(new URL('../'+entry.path,import.meta.url));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);
    assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);
    assert.equal(png[25],6,'RGBA PNG bytes remain untouched');
  }
});

test('V161 generator inspection retains campaign access and its selected projection',()=>{
  for(const entry of manifest.entries){
    const current=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.id]);
    const previous=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]);
    assert.equal(current.artUse,'runtime_pose');
    assert.deepEqual(current.routes,previous.routes);
    assert.equal(current.routes.length,1);
    const route=current.routes[0];
    assert.equal(route.kind,'world');assert.equal(route.id,'hadley');assert.equal(route.campaign,true);
    const link=new URL(spriteDestinationHref(route,entry.projection),'https://example.test/prototype/galerie-individuels.html');
    assert.equal(link.pathname,'/prototype/expedition.html');
    assert.equal(link.searchParams.get('monde'),'hadley');
    assert.equal(link.searchParams.get('vue'),'three-quarter');
  }
  assert.equal(spriteMissionPresence(INDIVIDUAL_SPRITES.fr_panther_neca_2022).routes.length,0);
  assert.equal(ROSTER_BY_ID.fr_panther_neca_2022,undefined);
});
