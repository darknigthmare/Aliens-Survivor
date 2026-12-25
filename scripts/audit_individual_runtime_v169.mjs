// Availability accounting; native rendering and artistic review are separate evidence.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {individualSpriteForView,individualSpriteForHeading,individualHeroLoadoutForView,createProjectionIndex} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';
import {HERO_LOADOUTS_V169} from '../prototype/hero-art-v169.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
const manifest=read('data/individual-sprites-v169.json'),previous=read('docs/art/v168/runtime-audit-current.json');
assert.equal(manifest.baseCommit,'1e7af1d78674fe41b3b3af18d73e1fb4721b2d95');
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<169).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,previous.totals.entries);assert.equal(history.length,259);
const old=Object.fromEntries(history.map(entry=>[entry.id,entry]));
const historicalMetadata=Object.fromEntries(manifest.historicalManifests.flatMap(path=>read(path).entries).map(entry=>[entry.id,entry]));
for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
for(const [path,expected]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),expected,path);
const before=createProjectionIndex(old);
const subjects=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))];
const changedDefaults=[];
for(const subject of subjects)for(const projection of ['topdown','three-quarter']){
  const oldId=before(subject,projection),newId=individualSpriteForView(subject,projection)?.id??null;
  if(oldId!==newId)changedDefaults.push({subjectId:subject,projection,oldId,newId});
}
const expectedChanges=manifest.entries.filter(entry=>entry.facing==='east').map(entry=>({subjectId:entry.subjectId,projection:'three-quarter',oldId:null,newId:entry.id}));
assert.equal(expectedChanges.length,3);
const ordered=rows=>[...rows].sort((a,b)=>a.subjectId.localeCompare(b.subjectId));
assert.deepEqual(ordered(changedDefaults),ordered(expectedChanges));
const entries=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry);
  return {id:entry.id,subjectId:entry.subjectId??entry.id,category:entry.category,projection:entry.projection,path:entry.path,
    artUse:presence.artUse,routes:presence.routes,presenceNote:presence.note};
});
for(const historical of previous.entries){
  const row=entries.find(entry=>entry.id===historical.id);assert.ok(row);
  for(const field of ['subjectId','category','projection','path','artUse','routes','presenceNote'])assert.deepEqual(row[field],historical[field],historical.id+' '+field);
}
const addedViews=manifest.entries.map(entry=>{
  const actual=INDIVIDUAL_SPRITES[entry.id],presence=spriteMissionPresence(actual);
  const historical=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]);
  const east=INDIVIDUAL_SPRITES[entry.subjectId+'__three_quarter_east'];
  const west=INDIVIDUAL_SPRITES[entry.subjectId+'__three_quarter_west']??null;
  assert.equal(presence.artUse,'runtime_pose');assert.equal(actual.mirrorSafe,false);
  assert.deepEqual(actual.directionCoverage,[entry.facing+'_authored']);
  assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),east);
  assert.equal(individualSpriteForView(entry.subjectId,'topdown')?.id,entry.subjectId);
  const heading=entry.facing==='west'?Math.PI:0;
  if(entry.category==='hero'){
    const run={crewId:entry.subjectId,weaponId:entry.heroWeaponId,p:{marineHeading:heading}};
    assert.equal(individualHeroLoadoutForView(run,'three-quarter'),actual);
    assert.equal(individualHeroLoadoutForView({...run,weaponId:'weapon_sentry'},'three-quarter'),null);
    assert.equal(individualHeroLoadoutForView(run,'topdown'),null);
    assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',Math.PI),null,'Hero selection remains explicitly kit-gated');
    assert.equal(actual.runtimeUse,'authored_hero_loadout');
  }else{
    assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',0),east);
    assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',Math.PI),west);
  }
  if(entry.facing==='west')assert.equal(actual.projectionDefault,false);
  assert.deepEqual(presence.routes,historical.routes);
  const expectedRoutes=entry.category==='npc'?['mission_extract','mission_salvage']:['mission_salvage'];
  assert.deepEqual(presence.routes.map(route=>route.id),expectedRoutes);
  const destinations=presence.routes.map(route=>spriteDestinationHref(route,entry.projection));
  for(const [index,route]of presence.routes.entries()){
    assert.equal(destinations[index],'./index.html?contrat='+route.id+'&vue=three-quarter');
    assert.equal(route.role,entry.category==='hero'?'loadout':entry.category==='npc'?'npc':'archive_pool');
    if(entry.category==='enemy')assert.equal(route.from,300);
  }
  const route=presence.routes[0],destination=destinations[0];
  const reference=historicalMetadata[entry.displayScaleEvidence.referenceId];
  const referenceRadius=ROSTER_BY_ID[reference.subjectId??reference.id].r;
  const referenceHeight=reference.widthFactor*referenceRadius*(reference.alphaBounds32[3]-reference.alphaBounds32[1])/reference.dimensions[0];
  const drawWidth=entry.category==='enemy'?actual.widthFactor*ROSTER_BY_ID[entry.subjectId].r:actual.drawWidth;
  const usefulHeight=drawWidth*(actual.alphaBounds32[3]-actual.alphaBounds32[1])/actual.dimensions[0];
  assert.ok(Math.abs(usefulHeight-referenceHeight)<1e-8,'Match useful height at the actual game radius');
  assert.ok(Math.abs(entry.displayScaleEvidence.referenceUsefulHeightPx-referenceHeight)<1e-8);
  return {id:entry.id,subjectId:entry.subjectId,category:entry.category,path:entry.path,destination,destinations,routes:presence.routes,
    routeRole:route.role,eligibleFrom:route.from??null,facing:actual.facing,east:east.id,west:west?.id??null,
    drawWidth:actual.drawWidth??null,widthFactor:actual.widthFactor??null,dimensions:actual.dimensions,
    anchor:actual.anchor,alphaBounds32:actual.alphaBounds32,usefulDisplayHeightPx:usefulHeight,
    referenceUsefulDisplayHeightPx:referenceHeight,heroWeaponId:actual.heroWeaponId??null,
    weaponPresentation:actual.weaponPresentation??null,muzzleUV:actual.muzzleUV??null,barrelAngle:actual.barrelAngle??null};
});
const count=use=>entries.filter(entry=>entry.artUse===use).length;
const totals={entries:entries.length,distinctSubjects:subjects.length,uniquePaths:new Set(entries.map(entry=>entry.path)).size,
  runtimeEligibleEntries:count('runtime_pose'),inspectionOnlyEntries:count('inspection_only'),briefingEntries:count('briefing'),
  routedEntries:entries.filter(entry=>entry.routes.length).length,unroutedEntries:entries.filter(entry=>!entry.routes.length).length};
const added=manifest.entries.length;
assert.deepEqual(totals,{...previous.totals,entries:previous.totals.entries+added,uniquePaths:previous.totals.uniquePaths+added,
  runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+added,routedEntries:previous.totals.routedEntries+added});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const totalAssetPngCount=pngCount(root+'assets')-read('data/art-v170.json').count-read('data/art-v171.json').count; // v1.70, v1.71 : lots de décor vérifiés par validate_art_v170.pyassert.equal(totalAssetPngCount,previous.totalAssetPngCount+added);
assert.equal(read('data/art-runtime-reconciliation.v169.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id));
assert.equal(roster.length,94);assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds].sort());
assert.deepEqual([...missing].sort(),[...previous.projections.missingEnemyIds].sort());
assert.equal(ROSTER_BY_ID.fr_panther_neca_2022,undefined);
const categoryCoverage=category=>{
  const ids=subjects.filter(id=>INDIVIDUAL_SPRITES[id]?.category===category);
  const oblique=ids.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
  return {subjects:ids.length,subjectsWithThreeQuarter:oblique.length,subjectIdsWithThreeQuarter:oblique};
};
const currentDefaultSelection=subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null}));
const compatibleHeroLoadouts=Object.entries(HERO_LOADOUTS_V169).map(([subjectId,kit])=>({subjectId,...kit}));
assert.equal(compatibleHeroLoadouts.length,previous.compatibleHeroLoadouts.length+2);
for(const prior of previous.compatibleHeroLoadouts)assert.deepEqual(compatibleHeroLoadouts.find(row=>row.subjectId===prior.subjectId),prior);
assert.equal(categoryCoverage('hero').subjectsWithThreeQuarter,previous.heroCatalogueCoverage.subjectsWithThreeQuarter+2);
assert.equal(categoryCoverage('npc').subjectsWithThreeQuarter,previous.npcCoverage.subjectsWithThreeQuarter+1);
const report={version:169,passed:true,baseCommit:manifest.baseCommit,
  scope:'Apone, the generic ship synthetic 2122 and the surviving colonist gain authored east/west flanks. Hero bodies remain restricted to their matching existing kits. The existing NECA 2016 Mantis gains a west flank; its old east, historical dorsal views and all simulation identities remain intact.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:changedDefaults,addedViews,currentDefaultSelection,
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  npcCoverage:categoryCoverage('npc'),heroCatalogueCoverage:categoryCoverage('hero'),
  compatibleHeroLoadouts,
  entries,limitations:['Static flanks and software evidence do not certify a complete animation set or artistic 1:1 approval.',
    'Hero catalogue coverage is availability metadata; V169 body rendering separately requires its exact crew/weapon pair and a ready PNG.',
    'Only the Survie/Extraction/Archives player renderer carries the crew identity; expedition player art is not extended by this lot.',
    'The Mantis west view adds direction coverage, not new enemy identities or an increase beyond 40/94 enemy coverage.',
    'Two authored flanks approximate other headings; no separately authored north/south image or new firing/reload/death cycle exists.']};
mkdirSync(root+'docs/art/v169',{recursive:true});
writeFileSync(root+'docs/art/v169/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:169,passed:true,...totals,totalAssetPngCount,enemyCoverage:[usable.length,roster.length],npcCoverage:report.npcCoverage,heroCatalogueCoverage:report.heroCatalogueCoverage}));
