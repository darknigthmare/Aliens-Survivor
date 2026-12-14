// Actual catalogue/default/destination audit. Header-backed images exercise
// real render paths; native pixels are recorded independently by the V164 proofs.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {individualSpriteForView,individualSpriteForHeading,createProjectionIndex,loadIndividualSprite} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';
import {create,addEnemy,fits,clearLine,step,interactCache} from '../prototype/core.mjs';
import {loadHangarSprites,drawRelay,drawArchive} from '../prototype/hangar-art.mjs';
import {drawFranchiseEnemy} from '../prototype/franchise-art.mjs';
import {setContextProjection} from '../prototype/mission-projection.mjs';
import {serializeRun} from '../prototype/save.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
const manifest=read('data/individual-sprites-v164.json'),previous=read('docs/art/v163/runtime-audit-current.json');
assert.equal(manifest.baseCommit,'eb86d7f5a494b55cf3ef288bfe9c80b32eb58b48');
assert.equal(manifest.batchState,'complete','Audit the final retained outputs only');
globalThis.Image=class{
  set src(value){this.source=String(value);const png=readFileSync(new URL(value));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    this.naturalWidth=png.readUInt32BE(16);this.naturalHeight=png.readUInt32BE(20);this.complete=true;this.onload?.();}
  get src(){return this.source;}
};
for(const entry of manifest.entries)assert.ok(loadIndividualSprite(entry.id));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<164).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,225);assert.equal(history.length,previous.totals.entries);
for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
for(const [path,digest]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),digest,path);
const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
const subjects=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))];
const changedDefaults=[];
for(const subject of subjects)for(const projection of ['topdown','three-quarter']){
  const oldId=before(subject,projection),newId=individualSpriteForView(subject,projection)?.id??null;
  if(oldId!==newId)changedDefaults.push({subjectId:subject,projection,oldId,newId});
}
const expectedDefaults=manifest.entries.filter(entry=>entry.category==='enemy'&&entry.projectionDefault!==false).map(entry=>({
  subjectId:entry.subjectId,projection:entry.projection,oldId:entry.projection==='topdown'?entry.subjectId:null,newId:entry.id}));
const defaultKey=row=>row.subjectId+' '+row.projection;
assert.deepEqual(changedDefaults.sort((a,b)=>defaultKey(a).localeCompare(defaultKey(b))),expectedDefaults.sort((a,b)=>defaultKey(a).localeCompare(defaultKey(b))));
const entries=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry);
  return {id:entry.id,subjectId:entry.subjectId??entry.id,category:entry.category,projection:entry.projection,path:entry.path,
    artUse:presence.artUse,routes:presence.routes,presenceNote:presence.note};
});
for(const old of previous.entries){
  const current=entries.find(entry=>entry.id===old.id);assert.ok(current);
  for(const field of ['subjectId','category','projection','path','artUse','routes','presenceNote'])assert.deepEqual(current[field],old[field],old.id+' '+field);
}

function surface(){
  const calls=[],stack=[];
  const ctx=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha);calls.push(['save']);},
    restore(){assert.ok(stack.length);this.globalAlpha=stack.pop();calls.push(['restore']);},
    drawImage(image,...args){calls.push(['drawImage',image.src,...args]);},
    createRadialGradient(){return {addColorStop(){}};},createLinearGradient(){return {addColorStop(){}};}},
    {get(target,key){return target[key]??((...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,'three-quarter');return {ctx,calls,stack};
}
function interactionPoint(run,target){
  for(const distance of [24,32,40,16,8])for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){
    const point={x:target.x+distance*dx,y:target.y+distance*dy};
    if(fits(run.grid,point.x,point.y,run.p.r)&&clearLine(run.grid,point,target))return point;
  }
  assert.fail('No legal nearby interaction point for '+run.missionId);
}
const hangar=loadHangarSprites(),propCases=[],interactions=[];
for(const missionId of ['mission_extract','mission_salvage','mission_hangar_patrol']){
  const run=create(7,'weapon_m41a',missionId),view=surface();
  const check=(subject,state,object,draw)=>{
    view.calls.length=0;const saved=serializeRun(run),queued=[];
    const art=draw(view.ctx,object,hangar,(y,paint)=>queued.push({y,paint}));
    assert.ok(art);assert.equal(queued.length,1);assert.equal(queued[0].y,object.y);
    assert.equal(view.calls.filter(row=>row[0]==='drawImage').length,0,'New body is queued before painting');
    queued[0].paint();assert.equal(view.stack.length,0);assert.equal(serializeRun(run),saved);
    const images=view.calls.filter(row=>row[0]==='drawImage');assert.equal(images.length,1);
    const id=subject+'__three_quarter_'+state;assert.ok(images[0][1].endsWith('/'+id+'.png'));
    assert.equal(view.calls.some(row=>row[0]==='scale'&&row[1]<0),false);
    propCases.push({missionId,subjectId:subject,propState:state,id,objectPoint:{x:object.x,y:object.y},
      queuedDepth:queued[0].y,source:INDIVIDUAL_SPRITES[id].path,drawWidth:images[0][4],drawHeight:images[0][5],renderPreservesSave:true});
  };
  check('prop_colony_relay','standby',run.terminal,drawRelay);
  Object.assign(run.p,interactionPoint(run,run.terminal));step(run,{interact:true});assert.equal(run.terminal.activated,true);
  interactions.push({missionId,subjectId:'prop_colony_relay',operation:'step({interact:true})',transition:['standby','online'],legalNearbyPoint:true});
  check('prop_colony_relay','online',run.terminal,drawRelay);
  if(missionId!=='mission_hangar_patrol'){
    const cache=run.cacheTerminals[0];assert.ok(cache);check('prop_archive_case','sealed',cache,drawArchive);
    Object.assign(run.p,interactionPoint(run,cache));assert.equal(interactCache(run),true);assert.equal(cache.claimed,true);
    interactions.push({missionId,subjectId:'prop_archive_case',operation:'interactCache',transition:['sealed','open'],legalNearbyPoint:true});
    check('prop_archive_case','open',cache,drawArchive);
  }
}
assert.equal(propCases.length,10);assert.equal(interactions.length,5);
const enemyCases=[];
for(const subject of ['fr_joe_hazard','fr_seegson_marshal']){
  const run=create(5,'weapon_m41a','mission_salvage'),definition=ROSTER_BY_ID[subject],view=surface();
  const point=interactionPoint(run,run.p),enemy=addEnemy(run,subject,point.x,point.y);assert.ok(enemy);
  assert.equal(enemy.r,subject==='fr_joe_hazard'?11:10);assert.equal(definition.source,'G14');
  const routes=spriteMissionPresence(INDIVIDUAL_SPRITES[subject]).routes;
  assert.deepEqual(routes.map(route=>[route.id,route.from]),[['mission_salvage',subject==='fr_joe_hazard'?300:45]]);
  for(const facing of ['east','west']){
    const entry=manifest.entries.find(entry=>entry.subjectId===subject&&entry.projection==='three-quarter'&&entry.facing===facing);
    if(!entry)continue;
    view.calls.length=0;const saved=serializeRun(run),target={x:enemy.x+(facing==='east'?100:-100),y:enemy.y};
    assert.equal(individualSpriteForHeading(subject,'three-quarter',facing==='east'?0:Math.PI).id,entry.id);
    assert.equal(drawFranchiseEnemy(view.ctx,enemy,target,run.tick),true);assert.equal(serializeRun(run),saved);assert.equal(view.stack.length,0);
    const images=view.calls.filter(row=>row[0]==='drawImage');assert.equal(images.length,1);assert.ok(images[0][1].endsWith('/'+entry.id+'.png'));
    assert.equal(view.calls.some(row=>row[0]==='scale'&&row[1]<0),false);
    assert.ok(Math.abs(images[0][4]-definition.r*entry.widthFactor)<1e-8);
    enemyCases.push({subjectId:subject,id:entry.id,missionId:'mission_salvage',facing,radius:definition.r,
      rosterFromSeconds:routes[0].from,drawWidth:images[0][4],drawHeight:images[0][5],renderPreservesSave:true});
  }
}
const addedViews=manifest.entries.map(entry=>{
  const actual=INDIVIDUAL_SPRITES[entry.id],presence=spriteMissionPresence(actual);
  assert.equal(presence.artUse,'runtime_pose');assert.equal(actual.mirrorSafe,false);
  assert.deepEqual(actual.directionCoverage,[actual.facing+'_authored']);
  if(entry.category==='prop'){
    assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),null);
    assert.equal(individualSpriteForView(entry.subjectId,'topdown'),null);
    assert.equal(actual.runtimeUse,'authored_interactive_prop_state');assert.equal(actual.projectionDefault,false);
    const expected=entry.subjectId==='prop_colony_relay'?['mission_extract','mission_salvage','mission_hangar_patrol']:['mission_extract','mission_salvage'];
    assert.deepEqual(presence.routes.map(route=>route.id),expected);
    for(const route of presence.routes)assert.ok(propCases.some(row=>row.id===entry.id&&row.missionId===route.id));
  }else assert.deepEqual(presence.routes,spriteMissionPresence(INDIVIDUAL_SPRITES[entry.subjectId]).routes);
  return {id:entry.id,subjectId:entry.subjectId,path:entry.path,projection:entry.projection,facing:entry.facing,
    dimensions:actual.dimensions,anchor:actual.anchor,drawWidth:actual.drawWidth,
    usefulDisplayHeightPx:actual.drawWidth*(actual.alphaBounds32[3]-actual.alphaBounds32[1])/actual.dimensions[0],
    routes:presence.routes.map(route=>({...route,destination:spriteDestinationHref(route,entry.projection)}))};
});
const count=use=>entries.filter(entry=>entry.artUse===use).length;
const totals={entries:entries.length,distinctSubjects:subjects.length,uniquePaths:new Set(entries.map(entry=>entry.path)).size,
  runtimeEligibleEntries:count('runtime_pose'),inspectionOnlyEntries:count('inspection_only'),briefingEntries:count('briefing'),
  routedEntries:entries.filter(entry=>entry.routes.length).length,unroutedEntries:entries.filter(entry=>!entry.routes.length).length};
const added=manifest.entries.length,newSubjects=new Set(manifest.entries.map(e=>e.subjectId).filter(id=>!history.some(e=>(e.subjectId??e.id)===id)));
assert.deepEqual([...newSubjects].sort(),['prop_archive_case','prop_colony_relay']);
assert.deepEqual(totals,{...previous.totals,entries:previous.totals.entries+added,uniquePaths:previous.totals.uniquePaths+added,
  distinctSubjects:previous.totals.distinctSubjects+2,runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+added,routedEntries:previous.totals.routedEntries+added});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const totalAssetPngCount=pngCount(root+'assets');assert.equal(totalAssetPngCount,previous.totalAssetPngCount+added);
assert.equal(read('data/art-runtime-reconciliation.v164.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id)),newEnemyIds=manifest.entries.filter(e=>e.category==='enemy'&&e.projection==='three-quarter'&&e.projectionDefault!==false).map(e=>e.subjectId);
assert.equal(roster.length,94);assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds,...newEnemyIds].sort());
const sourcePaths=['prototype/individual-sprite-registry-current.mjs','prototype/individual-sprite-missions-v151.mjs','prototype/hangar-art.mjs','prototype/interactive-prop-art-v164.mjs','prototype/franchise-art.mjs','prototype/core.mjs'];
const report={version:164,passed:true,baseCommit:manifest.baseCommit,
  scope:'Actual state transitions, explicit prop renderer depth queue, authored enemy headings and inherited mission routes; no new gameplay identities.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:changedDefaults,addedViews,newCatalogueSubjects:[...newSubjects].sort(),newGameplayIdentities:0,
  currentDefaultSelection:subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null})),
  propCases,interactions,enemyCases,sourceHashes:Object.fromEntries(sourcePaths.map(path=>[path,hash(path)])),
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  entries,limitations:['Header-backed images and recording Canvas context exercise renderer calls, not native pixel appearance or browser layout.',
    'Prop states use existing V113 entities; fixed south scene views are not generic directional or topdown catalogue defaults.',
    'The Joe dorsal revision preserves the original PNG and catalogue entry; all enemy artwork remains static with source gaps documented.',
    'Camera elevation and 2D contact placement are presentation choices, not a calibrated metric reconstruction.']};
mkdirSync(root+'docs/art/v164',{recursive:true});writeFileSync(root+'docs/art/v164/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:164,passed:true,...totals,totalAssetPngCount,propRenderCases:propCases.length,actualInteractions:interactions.length,enemyRenderCases:enemyCases.length,enemyCoverage:[usable.length,roster.length]}));
