// Availability and destination evidence for partial architectural faces.
// Rendering, image review and complete-camera coverage remain separate claims.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {individualSpriteForView,individualSpriteForHeading,createProjectionIndex,loadIndividualSprite} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';
import {create} from '../prototype/core.mjs';
import {starterWeapon} from '../prototype/survival.mjs';
import {surviePlan,survieFiche} from '../prototype/quartiers-survies-v144.mjs';
import {derelictPlan,derelictFiche} from '../prototype/quartiers-derelict-v144.mjs';
import {decorDuPlan} from '../prototype/quartiers-art-v144.mjs';
import {quartiersGrille,dessinerArchitectureQuartiers} from '../prototype/quartiers-v144.mjs';
import {setContextProjection} from '../prototype/mission-projection.mjs';
import {serializeRun} from '../prototype/save.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
const manifest=read('data/individual-sprites-v163.json');
const previous=read('docs/art/v162/runtime-audit-current.json');
// PNGs are decoded by the Python validator and native visual checks. This
// deterministic availability fixture uses each real PNG's intrinsic dimensions.
globalThis.Image=class{
  set src(value){this.source=String(value);const png=readFileSync(new URL(value));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    this.naturalWidth=png.readUInt32BE(16);this.naturalHeight=png.readUInt32BE(20);this.complete=true;this.onload?.();}
  get src(){return this.source;}
};
for(const entry of manifest.entries)assert.ok(loadIndividualSprite(entry.id));
assert.equal(manifest.baseCommit,'87998f5f96b0b1ed9849f9bbd7855f77a2f130ed');
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<163).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,222);assert.equal(history.length,previous.totals.entries);
for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
for(const [path,digest]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),digest,path);
const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
const subjects=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))];
const changedDefaults=[];
for(const subject of subjects)for(const projection of ['topdown','three-quarter']){
  const oldId=before(subject,projection),newId=individualSpriteForView(subject,projection)?.id??null;
  if(oldId!==newId)changedDefaults.push({subjectId:subject,projection,oldId,newId});
}
assert.deepEqual(changedDefaults,[],'A partial wall face must not become the full three-quarter default');
const entries=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry);
  return {id:entry.id,subjectId:entry.subjectId??entry.id,category:entry.category,projection:entry.projection,path:entry.path,
    artUse:presence.artUse,routes:presence.routes,presenceNote:presence.note};
});
for(const old of previous.entries){
  const current=entries.find(entry=>entry.id===old.id);assert.ok(current);
  for(const field of ['subjectId','category','projection','path','artUse','routes','presenceNote'])assert.deepEqual(current[field],old[field],old.id+' '+field);
}

function realWallLocations(subject,missionId){
  const seed=7,state=create(seed,starterWeapon(missionId),missionId,undefined,{quartiersSurvies:true,terrain:true});
  assert.ok(state.quartiers&&state.terrain);
  const derelict=subject==='prop_derelict_wall';
  const plan=derelict?derelictPlan(seed):surviePlan(missionId,seed);
  const fiche=derelict?derelictFiche():survieFiche(missionId),defs=plan.defs??fiche.quartiers;
  const decor=decorDuPlan(plan,defs,seed),locations=[];
  for(let index=0;index<plan.base.length;index++){
    if(plan.base[index]||!(decor.bords[index]&4)||decor.gram[index]!== (derelict?6:7))continue;
    const column=index%plan.cols,row=Math.floor(index/plan.cols);
    const selected=derelict?'prop_derelict_wall':column%3===0?'prop_engineer_pillar':'prop_engineer_niche';
    if(selected===subject)locations.push({column,row,edges:decor.bords[index],groundY:(row+1)*32});
  }
  assert.ok(locations.length,subject+' must have a real south boundary in '+missionId);
  const stateConditions=state.terrain.quartiers.map(q=>({id:q.id,openAtStart:q.ouvert,darkAtStart:q.eteint}));
  // All quarters are explicitly opened as a prepared render fixture. The
  // legitimate plan/grid builders determine the full wall and floor layout.
  state.quartiers.ouverts.fill(true);state.grid=quartiersGrille(state);
  for(const quarter of state.terrain.quartiers)quarter.ouvert=true;
  const saved=serializeRun(state),draws=[],depths=[],stack=[];
  let depth=null;
  const ctx=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha);},restore(){assert.ok(stack.length);this.globalAlpha=stack.pop();},
    drawImage(image){draws.push({source:image.src,depth});}},
    {get(target,key){return target[key]??(()=>{});}});
  setContextProjection(ctx,'three-quarter');
  const painted=dessinerArchitectureQuartiers(ctx,state,(groundY,draw)=>{depth=groundY;depths.push(groundY);draw();});
  const subjectDraws=draws.filter(row=>row.source.endsWith('/'+subject+'__three_quarter_south.png'));
  assert.ok(subjectDraws.length,subject+' must actually be painted in its routed mission');
  assert.equal(painted,draws.length);assert.equal(stack.length,0);
  assert.ok(depths.every(y=>Number.isFinite(y)&&y%32===0));
  assert.equal(serializeRun(state),saved,'Artwork must not rewrite the prepared mission');
  return {missionId,seed,quarterPlanEnabled:true,sourcePlan:derelict?'data/level-quartiers-derelict.v144.json':'data/level-quartiers-survies.v144.json',
    candidateSouthCells:locations.length,examples:locations.slice(0,3),
    stateConditions,
    openingSchedule:fiche.ouvertures,renderFixture:{allQuartersExplicitlyOpened:true,drawnReadyFaces:painted,drawnSubjectFaces:subjectDraws.length,
      realRenderer:'dessinerArchitectureQuartiers',sourcePngDimensions:true,saveUnchanged:true},
    scope:'Actual mission creation, plan/grid and ready renderer in a prepared fully open state; not a played run or native pixel comparison.'};
}

const addedViews=manifest.entries.map(entry=>{
  const actual=INDIVIDUAL_SPRITES[entry.id],presence=spriteMissionPresence(actual);
  const original=INDIVIDUAL_SPRITES[entry.subjectId],historical=spriteMissionPresence(original);
  assert.equal(actual.category,'prop');assert.equal(actual.sourceWork,original.sourceWork);assert.equal(presence.artUse,'runtime_pose');
  assert.equal(actual.runtimeUse,'authored_architecture_face');assert.equal(actual.projectionDefault,false);
  assert.equal(actual.mirrorSafe,false);assert.equal(actual.facing,'south');
  assert.deepEqual(actual.directionCoverage,['south_authored']);assert.deepEqual(actual.wallEdges,[4]);
  assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),null);
  assert.equal(individualSpriteForHeading(entry.subjectId,'three-quarter',Math.PI/2),null);
  assert.equal(individualSpriteForView(entry.subjectId,'topdown'),original);
  assert.deepEqual(presence.routes,historical.routes);
  const expected=entry.subjectId==='prop_derelict_wall'?['mission_survival_derelict']:['mission_survival_p12','mission_survival_c17'];
  assert.deepEqual(presence.routes.map(route=>route.id).sort(),[...expected].sort());
  const routes=presence.routes.map(route=>{
    assert.equal(route.kind,'mission');assert.equal(route.role,'scenery');
    const destination=spriteDestinationHref(route,'three-quarter');
    assert.equal(destination,'./index.html?contrat='+route.id+'&vue=three-quarter');
    return {destination,...realWallLocations(entry.subjectId,route.id)};
  });
  const span=actual.groundSpanUV[1][0]-actual.groundSpanUV[0][0];
  assert.ok(Math.abs(actual.drawWidth*span-32)<1e-8);
  return {id:entry.id,subjectId:entry.subjectId,path:entry.path,facing:'south',wallEdges:[4],genericThreeQuarterDefault:null,
    dimensions:actual.dimensions,anchor:actual.anchor,groundSpanUV:actual.groundSpanUV,drawWidth:actual.drawWidth,
    usefulDisplayHeightPx:actual.drawWidth*(actual.alphaBounds32[3]-actual.alphaBounds32[1])/actual.dimensions[0],routes};
});
const count=use=>entries.filter(entry=>entry.artUse===use).length;
const totals={entries:entries.length,distinctSubjects:subjects.length,uniquePaths:new Set(entries.map(entry=>entry.path)).size,
  runtimeEligibleEntries:count('runtime_pose'),inspectionOnlyEntries:count('inspection_only'),briefingEntries:count('briefing'),
  routedEntries:entries.filter(entry=>entry.routes.length).length,unroutedEntries:entries.filter(entry=>!entry.routes.length).length};
const added=manifest.entries.length;
assert.deepEqual(totals,{...previous.totals,entries:previous.totals.entries+added,uniquePaths:previous.totals.uniquePaths+added,
  runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+added,routedEntries:previous.totals.routedEntries+added});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const totalAssetPngCount=pngCount(root+'assets');assert.equal(totalAssetPngCount,previous.totalAssetPngCount+added);
assert.equal(read('data/art-runtime-reconciliation.v163.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id));
assert.equal(roster.length,94);assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds].sort());
assert.deepEqual([...missing].sort(),[...previous.projections.missingEnemyIds].sort());
const currentDefaultSelection=subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null}));
const report={version:163,passed:true,baseCommit:manifest.baseCommit,
  scope:'Additive south architectural faces; generic camera defaults, simulation identities and historical destinations retained.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:changedDefaults,addedViews,currentDefaultSelection,
  partialArchitectureFaces:{subjects:addedViews.map(entry=>entry.subjectId),count:addedViews.length,wallEdges:[4],otherFaces:'procedural_fallback'},
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  entries,limitations:['Only the authored south wall face is added; north/east/west faces and corners retain their existing render paths.',
    'Modular cutaway elevations do not certify surveyed film-set height, topology or 1:1 approval.',
    'The transparent recess is a visual opening only; the original collision wall remains solid.']};
mkdirSync(root+'docs/art/v163',{recursive:true});
writeFileSync(root+'docs/art/v163/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:163,passed:true,...totals,totalAssetPngCount,partialArchitectureFaces:added,enemyCoverage:[usable.length,roster.length]}));
