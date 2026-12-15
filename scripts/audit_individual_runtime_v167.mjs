// Availability accounting for V167. Native rendering and artistic reviews are
// separate evidence; no availability count certifies a complete animation set.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {createProjectionIndex,createHeadingIndex} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
// Keep this historical audit reproducible after later additive batches.
const INDIVIDUAL_SPRITES=Object.assign({},...Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<=167).map(([,batch])=>batch));
const resolveView=createProjectionIndex(INDIVIDUAL_SPRITES),resolveHeading=createHeadingIndex(INDIVIDUAL_SPRITES,resolveView);
const individualSpriteForView=(subject,projection)=>INDIVIDUAL_SPRITES[resolveView(subject,projection)]??null;
const individualSpriteForHeading=(subject,projection,heading)=>INDIVIDUAL_SPRITES[resolveHeading(subject,projection,heading)]??null;
const manifest=read('data/individual-sprites-v167.json');
const previous=read('docs/art/v166/runtime-audit-current.json');
assert.equal(manifest.baseCommit,'ba055312c23150ede1ed27e1684b66adecb3b63f');
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<167).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,previous.totals.entries);
assert.equal(history.length,247);
for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
for(const [path,expected]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),expected,path);
const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
const subjects=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))];
const changedDefaults=[];
for(const subject of subjects)for(const projection of ['topdown','three-quarter']){
  const oldId=before(subject,projection),newId=individualSpriteForView(subject,projection)?.id??null;
  if(oldId!==newId)changedDefaults.push({subjectId:subject,projection,oldId,newId});
}
const expectedChanges=manifest.entries.filter(entry=>entry.facing==='east').map(entry=>({subjectId:entry.subjectId,projection:'three-quarter',oldId:null,newId:entry.id}));
const ordered=rows=>[...rows].sort((a,b)=>a.subjectId.localeCompare(b.subjectId));
assert.deepEqual(ordered(changedDefaults),ordered(expectedChanges));
const entries=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry);
  return {id:entry.id,subjectId:entry.subjectId??entry.id,category:entry.category,projection:entry.projection,path:entry.path,
    artUse:presence.artUse,routes:presence.routes,presenceNote:presence.note};
});
for(const old of previous.entries){
  const row=entries.find(entry=>entry.id===old.id);assert.ok(row);
  for(const field of ['subjectId','category','projection','path','artUse','routes','presenceNote'])assert.deepEqual(row[field],old[field],old.id+' '+field);
}
const addedViews=manifest.entries.map(entry=>{
  const actual=INDIVIDUAL_SPRITES[entry.id],presence=spriteMissionPresence(actual);
  const historical=spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]);
  const east=INDIVIDUAL_SPRITES[entry.subjectId+'__three_quarter_east'];
  const west=INDIVIDUAL_SPRITES[entry.subjectId+'__three_quarter_west']??null;
  assert.equal(actual.sourceWork,'ORI');assert.equal(presence.artUse,'runtime_pose');
  assert.equal(actual.mirrorSafe,false);assert.deepEqual(actual.directionCoverage,[entry.facing+'_authored']);
  assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),east);
  assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',0),east);
  assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',Math.PI),west);
  if(entry.facing==='west'){
    assert.equal(actual.projectionDefault,false);assert.equal(actual.runtimeUse,'authored_character_direction');
  }
  assert.equal(individualSpriteForView(entry.subjectId,'topdown')?.id,entry.subjectId);
  assert.deepEqual(presence.routes,historical.routes);assert.equal(presence.routes.length,1);
  assert.equal(presence.routes[0].id,'mission_salvage');
  const destination=spriteDestinationHref(presence.routes[0],entry.projection);
  assert.equal(destination,'./index.html?contrat=mission_salvage&vue=three-quarter');
  assert.equal(entry.category,'npc');assert.equal(ROSTER_BY_ID[entry.subjectId],undefined);
  assert.equal(presence.routes[0].role,'npc');
  const reference=read('data/individual-sprites-v160.json').entries.find(row=>row.id===entry.displayScaleEvidence.referenceId);
  const referenceWidth=reference.widthFactor*ROSTER_BY_ID[reference.subjectId].r;
  const referenceUsefulHeight=referenceWidth*(reference.alphaBounds32[3]-reference.alphaBounds32[1])/reference.dimensions[0];
  const drawWidth=entry.category==='enemy'?actual.widthFactor*ROSTER_BY_ID[entry.subjectId].r:actual.drawWidth;
  const usefulHeight=drawWidth*(actual.alphaBounds32[3]-actual.alphaBounds32[1])/actual.dimensions[0];
  assert.ok(Math.abs(usefulHeight-referenceUsefulHeight)<1e-8,'Display scale must match the existing reference at its real gameplay radius');
  assert.ok(Math.abs(entry.displayScaleEvidence.referenceUsefulHeightPx-referenceUsefulHeight)<1e-8);
  return {id:entry.id,subjectId:entry.subjectId,category:entry.category,path:entry.path,destination,
    facing:actual.facing,east:east.id,west:west?.id??null,drawWidth:actual.drawWidth??null,widthFactor:actual.widthFactor??null,
    dimensions:actual.dimensions,anchor:actual.anchor,alphaBounds32:actual.alphaBounds32,
    usefulDisplayHeightPx:usefulHeight,referenceUsefulDisplayHeightPx:referenceUsefulHeight};
});
const count=use=>entries.filter(entry=>entry.artUse===use).length;
const totals={entries:entries.length,distinctSubjects:subjects.length,uniquePaths:new Set(entries.map(entry=>entry.path)).size,
  runtimeEligibleEntries:count('runtime_pose'),inspectionOnlyEntries:count('inspection_only'),briefingEntries:count('briefing'),
  routedEntries:entries.filter(entry=>entry.routes.length).length,unroutedEntries:entries.filter(entry=>!entry.routes.length).length};
const added=manifest.entries.length;
assert.deepEqual(totals,{...previous.totals,entries:previous.totals.entries+added,uniquePaths:previous.totals.uniquePaths+added,
  runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+added,routedEntries:previous.totals.routedEntries+added});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const laterPaths=new Set(Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)>167).flatMap(([,batch])=>Object.values(batch).map(entry=>entry.path)));
const totalAssetPngCount=pngCount(root+'assets')-laterPaths.size;assert.equal(totalAssetPngCount,previous.totalAssetPngCount+added);
assert.equal(read('data/art-runtime-reconciliation.v167.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id));
const newEnemyIds=[];assert.ok(manifest.entries.every(entry=>entry.category==='npc'));
assert.equal(roster.length,94);
assert.equal(usable.length,previous.projections.usableEnemyCount+newEnemyIds.length);
assert.equal(missing.length,previous.projections.missingEnemyCount-newEnemyIds.length);
assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds,...newEnemyIds].sort());
assert.equal(ROSTER_BY_ID.fr_panther_neca_2022,undefined);
const currentDefaultSelection=subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null}));
const report={version:167,passed:true,baseCommit:manifest.baseCommit,
  scope:'Additive authored east/west flanks of two existing neutral original NPCs; historical definitions, directions, routes, gameplay identities and enemy roster retained.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:changedDefaults,addedViews,currentDefaultSelection,
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  entries,limitations:['Static flank poses and software evidence do not certify a complete animation set or artistic 1:1 approval.',
    'Previously hidden faces and costume surfaces are original reconstruction from the project designs.',
    'Unavailable, pending or failed headings keep the tactical fallback; north/south headings have no separately authored image.']};
mkdirSync(root+'docs/art/v167',{recursive:true});
writeFileSync(root+'docs/art/v167/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:167,passed:true,...totals,totalAssetPngCount,enemyCoverage:[usable.length,roster.length]}));
