import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex,individualSpriteForView,individualSpriteForHeading} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v163.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<163).flatMap(([,batch])=>Object.values(batch));
const batch=INDIVIDUAL_SPRITE_BATCHES[163];

test('V163 preserves every historical projection default while adding explicit packaged south faces',()=>{
  assert.equal(history.length,222);
  assert.deepEqual(Object.keys(batch).sort(),['prop_derelict_wall','prop_engineer_niche','prop_engineer_pillar'].map(id=>id+'__three_quarter_south').sort());
  const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
  const throughV163=createProjectionIndex(Object.fromEntries([...history,...Object.values(batch)].map(entry=>[entry.id,entry])));
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  for(const subject of new Set(history.map(entry=>entry.subjectId??entry.id))){
    for(const projection of ['topdown','three-quarter'])assert.equal(throughV163(subject,projection),before(subject,projection),subject+' '+projection);
  }
  const compiled=readFileSync(new URL('./individual-sprite-registry-v163.mjs',import.meta.url),'utf8');
  const literalUrls=[...compiled.matchAll(/new URL\(\s*(["'])(.*?)\1\s*,\s*import\.meta\.url\s*\)/g)].map(match=>match[2]);
  for(const entry of manifest.entries){
    const actual=batch[entry.id],old=INDIVIDUAL_SPRITES[entry.subjectId];
    assert.ok(old);assert.equal(actual.category,'prop');assert.equal(actual.sourceWork,old.sourceWork);
    assert.equal(individualSpriteForView(entry.subjectId,'topdown'),old);
    assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),null);
    for(const angle of [0,Math.PI/2,Math.PI,3*Math.PI/2])assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',angle),null,'A wall normal is not an actor heading');
    assert.equal(actual.runtimeUse,'authored_architecture_face');assert.equal(actual.projectionDefault,false);
    assert.equal(actual.facing,'south');assert.equal(actual.mirrorSafe,false);
    assert.deepEqual(actual.directionCoverage,['south_authored']);assert.deepEqual(actual.wallEdges,[4]);
    const png=readFileSync(actual.src);
    assert.equal(String(actual.src),String(new URL('../'+entry.path,import.meta.url)));
    assert.ok(literalUrls.includes('../'+entry.path),'Packagers can discover a literal source dependency');
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);assert.equal(png.length,entry.bytes);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],entry.dimensions);assert.equal(png[24],8);assert.equal(png[25],6);
    for(const field of ['anchor','groundSpanUV','alphaBounds32','dimensions'])assert.deepEqual(actual[field],entry[field]);
    assert.ok(Math.abs(actual.drawWidth*(actual.groundSpanUV[1][0]-actual.groundSpanUV[0][0])-32)<1e-8);
  }
});

test('V163 faces inherit actual scenery missions with the requested camera and no new roster identity',()=>{
  for(const entry of Object.values(batch)){
    const presence=spriteMissionPresence(entry),old=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]);
    assert.equal(presence.artUse,'runtime_pose');assert.deepEqual(presence.routes,old.routes);
    const expected=entry.subjectId==='prop_derelict_wall'?['mission_survival_derelict']:['mission_survival_c17','mission_survival_p12'];
    assert.deepEqual(presence.routes.map(route=>route.id).sort(),expected);
    for(const route of presence.routes){
      assert.equal(route.kind,'mission');assert.equal(route.role,'scenery');
      for(const projection of ['topdown','three-quarter'])assert.equal(spriteDestinationHref(route,projection),'./index.html?contrat='+route.id+'&vue='+projection);
    }
  }
});
