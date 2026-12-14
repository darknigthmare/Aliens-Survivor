// Audit catalogue truth and actual state/render calls. Native pixel evidence is
// recorded separately; this header-backed Canvas fixture is deliberately explicit.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {individualSpriteForView,individualSpriteForHeading,createProjectionIndex,loadIndividualSprite} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';
import {create,addEnemy,fits,clearLine,step,openSurvivalChest,cancelChestChoice} from '../prototype/core.mjs';
import {loadHangarSprites,drawEvolutionChest} from '../prototype/hangar-art.mjs';
import {loadFieldCaseArt,drawFieldCase} from '../prototype/field-case.mjs';
import {updateEvolutionChestPreview} from '../prototype/interactive-prop-art-v165.mjs';
import {drawFranchiseEnemy} from '../prototype/franchise-art.mjs';
import {setContextProjection} from '../prototype/mission-projection.mjs';
import {serializeRun} from '../prototype/save.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
const manifest=read('data/individual-sprites-v165.json'),previous=read('docs/art/v164/runtime-audit-current.json');
assert.equal(manifest.baseCommit,'607a8c64649855f79eeccdd66ef9d6f4439d8c60');
assert.equal(manifest.batchState,'complete','Audit final retained outputs only');
globalThis.Image=class{
  set src(value){this.source=String(value);const png=readFileSync(new URL(value));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    this.naturalWidth=png.readUInt32BE(16);this.naturalHeight=png.readUInt32BE(20);this.complete=true;this.onload?.();}
  get src(){return this.source;}
};
for(const entry of manifest.entries)assert.ok(loadIndividualSprite(entry.id));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<165).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,234);assert.equal(history.length,previous.totals.entries);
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

function surface(projection='three-quarter'){
  const calls=[],stack=[];
  const ctx=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha);calls.push(['save']);},
    restore(){assert.ok(stack.length);this.globalAlpha=stack.pop();calls.push(['restore']);},
    drawImage(image,...args){calls.push(['drawImage',image.src,...args]);},
    createRadialGradient(){return {addColorStop(){}};},createLinearGradient(){return {addColorStop(){}};},
    measureText(text){return {width:String(text).length*6};}},
    {get(target,key){return target[key]??((...args)=>{calls.push([key,...args]);});}});
  setContextProjection(ctx,projection);return {ctx,calls,stack};
}
function pointAt(run,target,radius=run.p.r,distances=[80,64,96,112]){
  for(const distance of distances)for(const [dx,dy]of [[-1,0],[1,0],[0,-1],[0,1]]){
    const point={x:target.x+distance*dx,y:target.y+distance*dy};
    if(fits(run.grid,point.x,point.y,radius)&&clearLine(run.grid,point,target))return point;
  }
  assert.fail('No legal nearby point for '+run.missionId);
}
function quietRun(missionId){
  const run=create(17,'weapon_m41a',missionId);run.enemies=[];run.nextSpawn=10**9;run.p.reload=10**9;
  return run;
}
function actualChestDrop(run){
  const point=pointAt(run,run.p,24),elite=addEnemy(run,'elite',point.x,point.y);assert.ok(elite);
  elite.finalElite=false;elite.hp=1;elite.speed=0;
  run.bullets.push({x:elite.x,y:elite.y,vx:0,vy:0,damage:5,life:3});
  step(run);assert.equal(elite.dead,true);assert.equal(run.chests.length,1);
  assert.equal(run.chests[0].kind,'elite');
  return run.chests[0];
}
const hangar=loadHangarSprites(),medical=loadFieldCaseArt(),propCases=[],interactions=[],previewCases=[];
function checkBody(run,subject,state,point,stage,draw){
  const view=surface(),saved=serializeRun(run),queued=[],overlays=[];
  const art=draw(view.ctx,(y,paint)=>queued.push({y,paint}),paint=>overlays.push(paint));
  assert.ok(art);assert.equal(queued.length,1);assert.equal(queued[0].y,point.y);
  assert.equal(view.calls.filter(row=>row[0]==='drawImage').length,0,'The new body enters the depth queue');
  queued[0].paint();for(const paint of overlays)paint();
  assert.equal(view.stack.length,0);assert.equal(serializeRun(run),saved);
  const images=view.calls.filter(row=>row[0]==='drawImage');assert.equal(images.length,1);
  const id=subject+'__three_quarter_'+state;assert.ok(images[0][1].endsWith('/'+id+'.png'));
  assert.equal(view.calls.some(row=>row[0]==='scale'&&row[1]<0),false);
  propCases.push({missionId:run.missionId,subjectId:subject,propState:state,id,stage,
    objectPoint:{x:point.x,y:point.y},queuedDepth:queued[0].y,source:INDIVIDUAL_SPRITES[id].path,
    drawWidth:images[0][4],drawHeight:images[0][5],overlayCount:overlays.length,renderPreservesSave:true});
  return art;
}
for(const missionId of ['mission_extract','mission_salvage','mission_survival']){
  const run=quietRun(missionId),chest=actualChestDrop(run);
  interactions.push({missionId,subjectId:'prop_evolution_chest',operation:'step: projectile kills an existing elite',transition:['no chest','closed'],fixture:'Spawned elite at legal nearby cell, one HP and stationary projectile; normal damage/death/drop path.'});
  checkBody(run,'prop_evolution_chest','closed',chest,'actual_elite_drop',(ctx,paint)=>drawEvolutionChest(ctx,chest,hangar,paint));
  Object.assign(run.p,pointAt(run,chest,run.p.r,[24,32,40,16]));run.p.rank=8;
  assert.equal(openSurvivalChest(run,0),true);assert.equal(run.state,'upgrade');assert.ok(run.pendingChest);assert.equal(run.chests.length,0);
  interactions.push({missionId,subjectId:'prop_evolution_chest',operation:'openSurvivalChest',transition:['closed','pending open'],fixture:'Primary weapon at rank8 without an available evolution; existing complete-reward choice.'});
  checkBody(run,'prop_evolution_chest','open',run.pendingChest,'real_pending_choice',(ctx,paint)=>drawEvolutionChest(ctx,run.pendingChest,hangar,paint,'open'));
  const preview=surface('topdown'),canvas={width:156,height:100,hidden:true,getContext:()=>preview.ctx};
  const saved=serializeRun(run);updateEvolutionChestPreview(canvas,run);assert.equal(canvas.hidden,false);
  assert.ok(preview.calls.some(row=>row[0]==='drawImage'&&row[1].endsWith('/prop_evolution_chest__three_quarter_open.png')));
  assert.equal(serializeRun(run),saved);assert.equal(preview.stack.length,0);
  previewCases.push({missionId,actualPendingChest:true,visible:true,renderPreservesSave:true});
  assert.equal(cancelChestChoice(run),true);assert.equal(run.pendingChest,null);assert.equal(run.chests.length,1);
  checkBody(run,'prop_evolution_chest','closed',run.chests[0],'cancel_restores_closed',(ctx,paint)=>drawEvolutionChest(ctx,run.chests[0],hangar,paint));
  preview.calls.length=0;updateEvolutionChestPreview(canvas,run);assert.equal(canvas.hidden,true);
  interactions.push({missionId,subjectId:'prop_evolution_chest',operation:'cancelChestChoice',transition:['pending open','closed'],previewHidden:true});
  run.p.rank=1;assert.equal(openSurvivalChest(run,0),true);assert.equal(run.pendingChest,null);assert.equal(run.chests.length,0);
  assert.equal(run.state,'run');assert.ok(run.p.rank>1);updateEvolutionChestPreview(canvas,run);assert.equal(canvas.hidden,true);
  interactions.push({missionId,subjectId:'prop_evolution_chest',operation:'openSurvivalChest with rank reward',transition:['closed','absent'],noInventedOpenChest:true});

  const med=quietRun(missionId),absent=surface();assert.ok(med.fieldCase);assert.equal(med.fieldCase.site,null);
  drawFieldCase(absent.ctx,med.fieldCase,med.tick,medical);assert.equal(absent.calls.some(row=>row[0]==='drawImage'),false);
  med.p.hp=60;step(med,{medical:true});assert.ok(med.fieldCase.site);
  const selected=(state,stage)=>checkBody(med,'prop_field_case',state,med.fieldCase.site,stage,(ctx,paint,overlay)=>drawFieldCase(ctx,med.fieldCase,med.tick,medical,paint,overlay));
  selected('closed','just_deployed');
  interactions.push({missionId,subjectId:'prop_field_case',operation:'step({medical:true})',transition:['carried','closed on ground']});
  for(let i=0;i<17;i++)step(med);assert.equal(med.tick-med.fieldCase.site.openedAt,17);selected('closed','deployed_17_ticks');
  step(med);assert.equal(med.tick-med.fieldCase.site.openedAt,18);selected('open','deployed_18_ticks');
  interactions.push({missionId,subjectId:'prop_field_case',operation:'existing 18-tick deployment threshold',transition:['closed','open']});
  const hp=med.p.hp,reserve=med.fieldCase.reserve;
  while(med.fieldCase.reserve===reserve&&med.tick<100)step(med);
  assert.equal(med.fieldCase.reserve,reserve-4);assert.equal(med.p.hp,hp+4);
  interactions.push({missionId,subjectId:'prop_field_case',operation:'existing 60-tick continuous treatment',reserveBefore:reserve,reserveAfter:med.fieldCase.reserve,hpGain:4});
  while(med.fieldCase.reserve&&med.tick<500)step(med);
  assert.equal(med.fieldCase.reserve,0);selected('closed','reserve_exhausted');
  interactions.push({missionId,subjectId:'prop_field_case',operation:'continuous treatment consumes real reserve',transition:['open','closed empty']});
  step(med,{medical:true});assert.equal(med.fieldCase.site,null);assert.equal(med.fieldCase.reserve,0);
  absent.calls.length=0;drawFieldCase(absent.ctx,med.fieldCase,med.tick,medical);assert.equal(absent.calls.some(row=>row[0]==='drawImage'),false);
  interactions.push({missionId,subjectId:'prop_field_case',operation:'step({medical:true}) retrieves case',transition:['closed empty','carried'],reservePreserved:true});
}

const enemyCases=[];
for(const subject of ['fr_lethe_cultist','fr_wy_pmc']){
  const run=quietRun('mission_salvage'),definition=ROSTER_BY_ID[subject],view=surface();
  const point=pointAt(run,run.p),enemy=addEnemy(run,subject,point.x,point.y);assert.ok(enemy);
  assert.equal(enemy.r,subject==='fr_lethe_cultist'?9:10);assert.equal(definition.source,subject==='fr_lethe_cultist'?'G23':'G13');
  const routes=spriteMissionPresence(INDIVIDUAL_SPRITES[subject]).routes;
  assert.deepEqual(routes.map(route=>[route.id,route.from,route.role]),[['mission_salvage',45,'faction_squad']]);
  for(const entry of manifest.entries.filter(e=>e.subjectId===subject)){
    view.calls.length=0;setContextProjection(view.ctx,entry.projection);
    const saved=serializeRun(run),target={x:enemy.x+(entry.facing==='west'?-100:100),y:enemy.y};
    assert.equal(individualSpriteForHeading(subject,entry.projection,entry.facing==='west'?Math.PI:0).id,entry.id);
    assert.equal(drawFranchiseEnemy(view.ctx,enemy,target,run.tick),true);assert.equal(serializeRun(run),saved);assert.equal(view.stack.length,0);
    const images=view.calls.filter(row=>row[0]==='drawImage');assert.equal(images.length,1);assert.ok(images[0][1].endsWith('/'+entry.id+'.png'));
    assert.equal(view.calls.some(row=>row[0]==='scale'&&row[1]<0),false);
    assert.ok(Math.abs(images[0][4]-definition.r*entry.widthFactor)<1e-8);
    enemyCases.push({subjectId:subject,id:entry.id,missionId:'mission_salvage',projection:entry.projection,facing:entry.facing,radius:definition.r,
      rosterFromSeconds:45,role:'faction_squad',drawWidth:images[0][4],drawHeight:images[0][5],renderPreservesSave:true});
  }
}
const rangedCultist={id:'fr_dd_cultist',archetype:ROSTER_BY_ID.fr_dd_cultist.archetype,
  topdown:individualSpriteForView('fr_dd_cultist','topdown')?.id??null,
  threeQuarter:individualSpriteForView('fr_dd_cultist','three-quarter')?.id??null,
  routes:spriteMissionPresence(INDIVIDUAL_SPRITES.fr_dd_cultist).routes};
assert.equal(rangedCultist.archetype,'ranged');assert.equal(rangedCultist.topdown,'fr_dd_cultist');assert.equal(rangedCultist.threeQuarter,before('fr_dd_cultist','three-quarter'));
assert.deepEqual(rangedCultist.routes.map(r=>[r.id,r.from,r.role]),[['mission_salvage',300,'archive_pool']]);
const addedViews=manifest.entries.map(entry=>{
  const actual=INDIVIDUAL_SPRITES[entry.id],presence=spriteMissionPresence(actual);
  assert.equal(presence.artUse,'runtime_pose');assert.equal(actual.mirrorSafe,false);
  assert.deepEqual(actual.directionCoverage,[actual.facing+'_authored']);
  if(entry.category==='prop'){
    assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),null);
    assert.equal(individualSpriteForView(entry.subjectId,'topdown'),null);
    assert.equal(actual.runtimeUse,'authored_interactive_prop_state');assert.equal(actual.projectionDefault,false);
    assert.deepEqual(presence.routes.map(route=>route.id),['mission_extract','mission_salvage','mission_survival']);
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
assert.deepEqual([...newSubjects].sort(),['prop_evolution_chest','prop_field_case']);
assert.deepEqual(totals,{...previous.totals,entries:previous.totals.entries+added,uniquePaths:previous.totals.uniquePaths+added,
  distinctSubjects:previous.totals.distinctSubjects+2,runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+added,routedEntries:previous.totals.routedEntries+added});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const totalAssetPngCount=pngCount(root+'assets');assert.equal(totalAssetPngCount,previous.totalAssetPngCount+added);
assert.equal(read('data/art-runtime-reconciliation.v165.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id)),newEnemyIds=manifest.entries.filter(e=>e.category==='enemy'&&e.projection==='three-quarter'&&e.projectionDefault!==false).map(e=>e.subjectId);
assert.equal(roster.length,94);assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds,...newEnemyIds].sort());
const sourcePaths=['prototype/individual-sprite-registry-current.mjs','prototype/individual-sprite-missions-v151.mjs','prototype/hangar-art.mjs','prototype/field-case.mjs','prototype/interactive-prop-art-v165.mjs','prototype/franchise-art.mjs','prototype/core.mjs','prototype/view.mjs','prototype/index.html','prototype/combat-console.css'];
const report={version:165,passed:true,baseCommit:manifest.baseCommit,
  scope:'Actual elite death/drop and reward transitions; real field-case deployment, healing, exhaustion and retrieval; queued authored bodies and distinct enemy view selection. No gameplay identities added.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:changedDefaults,addedViews,newCatalogueSubjects:[...newSubjects].sort(),newGameplayIdentities:0,
  currentDefaultSelection:subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null})),
  propCases,interactions,previewCases,enemyCases,rangedCultist,sourceHashes:Object.fromEntries(sourcePaths.map(path=>[path,hash(path)])),
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  entries,limitations:['Header-backed images and recording Canvas contexts verify renderer calls and state conditions, not native appearance or browser layout.',
    'Elite drops use a declared controlled combat fixture. Mission routes are reachable conditions, not guaranteed spawns at launch.',
    'Existing V113/V120 renderers remain the topdown and unavailable-image fallbacks; explicit prop states do not become generic camera defaults.',
    'Revised Lethe views apply only to the contact role. The old shared PNG, ranged fr_dd_cultist and its later Archives threshold remain intact.',
    'The enemy art is static and the camera/2D placements are presentation choices, with incomplete source turnarounds documented separately.']};
mkdirSync(root+'docs/art/v165',{recursive:true});writeFileSync(root+'docs/art/v165/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:165,passed:true,...totals,totalAssetPngCount,propRenderCases:propCases.length,actualInteractions:interactions.length,previewCases:previewCases.length,enemyRenderCases:enemyCases.length,enemyCoverage:[usable.length,roster.length]}));
