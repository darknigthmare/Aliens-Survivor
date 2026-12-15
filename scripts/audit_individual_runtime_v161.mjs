// Reconcile the current catalogue with the exact previous delivery. This is
// availability accounting; rendering proofs live in the generator report.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {individualSpriteForView,createProjectionIndex} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
const manifest=read('data/individual-sprites-v161.json');
const previous=read('docs/art/v160/runtime-audit-current.json');
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<161).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,215);
for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
for(const [path,expected]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),expected,path);
const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
const subjects=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))];
const changedDefaults=[];
for(const subject of subjects)for(const projection of ['topdown','three-quarter']){
  const oldId=before(subject,projection),newId=individualSpriteForView(subject,projection)?.id??null;
  if(oldId!==newId)changedDefaults.push({subjectId:subject,projection,oldId,newId});
}
assert.deepEqual(changedDefaults.map(row=>row.subjectId).sort(),['prop_base_generator','prop_base_generator_destroyed']);
assert.ok(changedDefaults.every(row=>row.projection==='three-quarter'&&row.oldId===null));
const entries=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry);
  return {id:entry.id,subjectId:entry.subjectId??entry.id,category:entry.category,projection:entry.projection,path:entry.path,
    artUse:presence.artUse,routes:presence.routes,presenceNote:presence.note};
});
for(const old of previous.entries){
  const row=entries.find(entry=>entry.id===old.id);assert.ok(row);
  for(const field of ['subjectId','category','projection','path','artUse','routes','presenceNote'])assert.deepEqual(row[field],old[field],old.id+' '+field);
}
const count=use=>entries.filter(entry=>entry.artUse===use).length;
const totals={entries:entries.length,distinctSubjects:subjects.length,uniquePaths:new Set(entries.map(entry=>entry.path)).size,
  runtimeEligibleEntries:count('runtime_pose'),inspectionOnlyEntries:count('inspection_only'),briefingEntries:count('briefing'),
  routedEntries:entries.filter(entry=>entry.routes.length).length,unroutedEntries:entries.filter(entry=>!entry.routes.length).length};
assert.deepEqual(totals,{entries:217,distinctSubjects:170,uniquePaths:204,runtimeEligibleEntries:209,inspectionOnlyEntries:7,briefingEntries:1,routedEntries:216,unroutedEntries:1});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const totalAssetPngCount=pngCount(root+'assets');assert.equal(totalAssetPngCount,782);
assert.equal(read('data/art-runtime-reconciliation.v161.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id));
assert.equal(roster.length,94);assert.equal(usable.length,35);assert.equal(missing.length,59);
assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds].sort());
assert.equal(ROSTER_BY_ID.fr_panther_neca_2022,undefined);
const currentDefaultSelection=subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null}));
const report={version:161,passed:true,baseCommit:manifest.baseCommit,scope:'Two additive original generator props; historical identities, routes, saves and roster retained.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:changedDefaults,currentDefaultSelection,
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  entries,limitations:['Static poses and software evidence do not certify a complete animation set or artistic 1:1 approval.','Generator sidewalls and ground anchors are original game-art reconstruction.']};
mkdirSync(root+'docs/art/v161',{recursive:true});
writeFileSync(root+'docs/art/v161/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:161,passed:true,...totals,totalAssetPngCount,enemyCoverage:[usable.length,roster.length]}));
