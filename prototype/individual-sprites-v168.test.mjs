import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {createProjectionIndex,individualSpriteForHeading,individualHeroLoadoutForView} from './individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from './individual-sprite-missions-v151.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v168.json',import.meta.url),'utf8'));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<168).flatMap(([,batch])=>Object.values(batch));
const batch=INDIVIDUAL_SPRITE_BATCHES[168];

test('V168 adds views of existing subjects and preserves every old identity, east creature default and dorsal',()=>{
  assert.equal(history.length,251);
  const old=Object.fromEntries(history.map(entry=>[entry.id,entry]));
  assert.deepEqual(Object.keys(batch).sort(),manifest.entries.map(entry=>entry.id).sort());
  for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
  const before=createProjectionIndex(old),after=createProjectionIndex({...old,...batch});
  const changed=[];
  for(const subject of new Set(history.map(entry=>entry.subjectId??entry.id))){
    for(const projection of ['topdown','three-quarter']){
      if(after(subject,projection)!==before(subject,projection))changed.push([subject,projection,before(subject,projection),after(subject,projection)]);
    }
  }
  const expected=manifest.entries.filter(entry=>entry.facing==='east').map(entry=>[entry.subjectId,'three-quarter',null,entry.id]);
  assert.deepEqual(changed.sort(),expected.sort());
  for(const entry of Object.values(batch))assert.equal(entry.category,old[entry.subjectId].category);
  for(const subject of ['fr_snake_neca_2019','fr_rhino_neca_2020'])assert.equal(after(subject,'three-quarter'),before(subject,'three-quarter'));
});

test('V168 exports independent byte-pinned PNGs and selects actual body/weapon pairs or authored creature/NPC headings',()=>{
  const compiled=readFileSync(new URL('./individual-sprite-registry-v168.mjs',import.meta.url),'utf8');
  const urls=[...compiled.matchAll(/new URL\(\s*(["'])(.*?)\1\s*,\s*import\.meta\.url\s*\)/g)].map(match=>match[2]);
  const paths=new Set(),digests=new Set();
  for(const entry of manifest.entries){
    const actual=batch[entry.id],png=readFileSync(actual.src),heading=entry.facing==='west'?Math.PI:0;
    assert.ok(urls.includes('../'+entry.path));
    assert.equal(createHash('sha256').update(png).digest('hex'),entry.sha256);assert.equal(png.byteLength,entry.bytes);
    assert.equal(actual.mirrorSafe,false);assert.deepEqual(actual.directionCoverage,[entry.facing+'_authored']);
    for(const key of ['anchor','drawWidth','widthFactor','dimensions','alphaBounds32','heroWeaponId','weaponPresentation','muzzleUV','barrelAngle'])assert.deepEqual(actual[key],entry[key]);
    assert.equal(actual.displayOnly,undefined);
    if(entry.category==='hero'){
      const run={crewId:entry.subjectId,weaponId:entry.heroWeaponId,p:{marineHeading:heading}};
      assert.equal(individualHeroLoadoutForView(run,'three-quarter'),actual);
      assert.equal(individualHeroLoadoutForView({...run,weaponId:'weapon_sentry'},'three-quarter'),null);
      assert.equal(individualHeroLoadoutForView(run,'topdown'),null);
      assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',Math.PI),null);
    }else assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',heading),actual);
    paths.add(entry.path);digests.add(entry.sha256);
  }
  assert.equal(paths.size,manifest.entries.length);assert.equal(digests.size,manifest.entries.length);
});

test('V168 retains the real Archives route, loadout requirement and existing five-minute collector encounter eligibility',()=>{
  for(const entry of Object.values(batch)){
    const previous=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]),current=spriteMissionPresence(entry);
    assert.equal(current.artUse,'runtime_pose');assert.deepEqual(current.routes,previous.routes);
    assert.equal(current.routes.length,1);const route=current.routes[0];assert.equal(route.id,'mission_salvage');
    assert.equal(route.role,entry.category==='hero'?'loadout':entry.category==='npc'?'npc':'archive_pool');
    if(entry.category==='enemy')assert.equal(route.from,300);
    assert.equal(spriteDestinationHref(route,entry.projection),'./index.html?contrat=mission_salvage&vue=three-quarter');
    assert.equal(spriteDestinationHref(previous.routes[0],'topdown'),'./index.html?contrat=mission_salvage&vue=topdown');
  }
});
