// Recording contexts and real state transitions verify routing and draw calls.
// Native appearance and whole-view depth evidence are recorded separately.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES} from '../prototype/individual-sprite-registry-current.mjs';
import {individualSpriteForView,createProjectionIndex,loadIndividualSprite} from '../prototype/individual-sprites-v145.mjs';
import {spriteMissionPresence,spriteDestinationHref} from '../prototype/individual-sprite-missions-v151.mjs';
import {ROSTER_BY_ID} from '../prototype/franchise-roster.mjs';
import {create,step,CONTAINMENT,FREIGHT_STACKS,TILE,COLS,canExtract} from '../prototype/core.mjs';
import {loadContainmentSprites,drawContainmentSite} from '../prototype/containment.mjs';
import {loadOutpostFixtures,drawOutpostFixtures,drawOutpostFreight} from '../prototype/outpost-fixtures.mjs';
import {environmentPropArtwork} from '../prototype/environment-prop-art-v166.mjs';
import {setContextProjection} from '../prototype/mission-projection.mjs';
import {serializeRun} from '../prototype/save.mjs';
import {activerQuartiersVue} from '../prototype/quartiers-v144.mjs';
import {activerQuartiersCartesVue} from '../prototype/quartiers-cartes-v144.mjs';
import {activerQuartiersSurviesVue} from '../prototype/quartiers-survies-v144.mjs';
import {activerQuartiersDerelictVue} from '../prototype/quartiers-derelict-v144.mjs';
import {planOfSector} from '../prototype/film-sectors.mjs';
import {isQueenSite} from '../prototype/queen-site.mjs';
import {SEEGSON_MISSION} from '../prototype/seegson-contract.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(readFileSync(root+path,'utf8'));
const hash=path=>createHash('sha256').update(readFileSync(root+path)).digest('hex');
const manifest=read('data/individual-sprites-v166.json'),previous=read('docs/art/v165/runtime-audit-current.json');
assert.equal(manifest.baseCommit,'4a279841348671de91d5dac0db514aa0b61aa743');
assert.equal(manifest.batchState,'complete');
globalThis.Image=class{
  set src(value){this.source=String(value);const png=readFileSync(new URL(value));
    assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    this.naturalWidth=png.readUInt32BE(16);this.naturalHeight=png.readUInt32BE(20);this.complete=true;this.onload?.();}
  get src(){return this.source;}
};
for(const entry of manifest.entries)assert.ok(loadIndividualSprite(entry.id));
const history=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<166).flatMap(([,batch])=>Object.values(batch));
assert.equal(history.length,244);assert.equal(history.length,previous.totals.entries);
for(const entry of history)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry);
for(const [path,digest]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),digest,path);
const before=createProjectionIndex(Object.fromEntries(history.map(entry=>[entry.id,entry])));
const subjects=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))];
for(const subject of subjects)for(const projection of ['topdown','three-quarter'])
  assert.equal(individualSpriteForView(subject,projection)?.id??null,before(subject,projection),subject+' '+projection);
const entries=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry);
  return {id:entry.id,subjectId:entry.subjectId??entry.id,category:entry.category,projection:entry.projection,path:entry.path,
    artUse:presence.artUse,routes:presence.routes,presenceNote:presence.note};
});
for(const old of previous.entries){
  const current=entries.find(entry=>entry.id===old.id);assert.ok(current);
  for(const field of ['subjectId','category','projection','path','artUse','routes','presenceNote'])assert.deepEqual(current[field],old[field],old.id+' '+field);
}
for(const activate of [activerQuartiersVue,activerQuartiersCartesVue,activerQuartiersSurviesVue,activerQuartiersDerelictVue])activate({search:''});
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
const shutterSprites=loadContainmentSprites(),fixtures=loadOutpostFixtures();
const propCases=[],interactions=[],routeCases=[];
function shutterCase(run,stage){
  const view=surface(),saved=serializeRun(run),overlays=[];
  const art=drawContainmentSite(view.ctx,run,shutterSprites,paint=>overlays.push(paint));
  assert.ok(art);assert.equal(overlays.length,1);
  const state=run.containment.shutterClosed?'closed':'open',id='prop_containment_vent__three_quarter_'+state;
  const images=view.calls.filter(row=>row[0]==='drawImage');
  assert.equal(images.length,1);assert.ok(images[0][1].endsWith('/'+id+'.png'));
  assert.equal(view.calls.some(row=>row[0]==='fillText'),false,'Only labels wait for the overlay; the shutter stays on the floor');
  overlays[0]();assert.ok(view.calls.some(row=>row[0]==='fillText'));
  assert.equal(view.stack.length,0);assert.equal(serializeRun(run),saved);
  assert.equal(view.calls.some(row=>row[0]==='scale'&&row[1]<0),false);
  propCases.push({missionId:run.missionId,id,subjectId:'prop_containment_vent',propState:state,stage,
    phase:run.containment.phase,bodyPass:'ground',overlayCount:1,anchorWorld:CONTAINMENT.vent,
    drawWidth:images[0][4],drawHeight:images[0][5],renderPreservesSave:true});
}
const run=create(7,'weapon_m41a','mission_containment');
assert.equal(run.containment.phase,'ready');assert.equal(run.containment.shutterClosed,false);shutterCase(run,'initial_ready');
step(run,{interact:true});assert.equal(run.containment.phase,'fleeing');shutterCase(run,'released_open');
interactions.push({operation:'step({interact:true}) at the starting tray',transition:['ready','fleeing'],shutterClosed:false});
for(let i=0;i<500&&Math.hypot(run.p.x-CONTAINMENT.vent.x,run.p.y-CONTAINMENT.vent.y)>5;i++)
  step(run,{x:(CONTAINMENT.vent.x-run.p.x)/3,y:(CONTAINMENT.vent.y-run.p.y)/3});
step(run,{interact:true});assert.equal(run.containment.shutterClosed,true);shutterCase(run,'closed_by_interaction');
interactions.push({operation:'Normal movement to the existing vent, then step({interact:true})',transition:['open','closed'],phase:run.containment.phase});
for(let i=0;i<500&&run.containment.phase==='fleeing';i++)step(run);
assert.equal(run.containment.phase,'trapped');shutterCase(run,'trapped');
interactions.push({operation:'Existing actor movement reaches the closed vent',transition:['fleeing','trapped']});
step(run,{interact:true});assert.equal(run.containment.phase,'secured');assert.equal(canExtract(run),true);shutterCase(run,'secured');
interactions.push({operation:'step({interact:true}) retrieves the trapped specimen',transition:['trapped','secured'],extractionEligible:true});
const escape=create(7,'weapon_m41a','mission_containment');step(escape,{interact:true});
for(let i=0;i<500&&escape.state==='run';i++)step(escape);
assert.equal(escape.containment.phase,'escaped');assert.equal(escape.state,'dead');
interactions.push({operation:'Existing open-vent failure branch without closing interaction',transition:['fleeing','escaped'],runState:'dead'});

const missions=['mission_extract','mission_salvage','mission_hangar_patrol','mission_containment','mission_egg_drill','mission_sentry_drill','mission_warrior_drill','mission_survival'];
for(const missionId of missions){
  const scene=create(7,'weapon_m41a',missionId),view=surface(),saved=serializeRun(scene);
  const station=missionId===SEEGSON_MISSION,brood=isQueenSite(missionId);
  const film=!!(!scene.quartiers&&scene.sector&&planOfSector(missionId,scene.sector).id!=='hadley');
  const gate=!station&&!brood&&!scene.betty&&!scene.closed&&!scene.quartiers&&!film;
  assert.equal(gate,missionId!=='mission_survival');
  const queued=[],art=gate?environmentPropArtwork(view.ctx,'prop_freight_stack','fixed'):null;
  if(gate){
    assert.ok(art);drawOutpostFixtures(view.ctx,fixtures,missionId==='mission_containment',!!art);
    assert.equal(view.calls.some(row=>row[0]==='drawImage'&&row[1].endsWith('/v114/freight_stack.png')),false,'No old flat freight behind the new body');
    drawOutpostFreight(view.ctx,art,(y,paint)=>queued.push({y,paint}));assert.equal(queued.length,2);
    assert.equal(view.calls.some(row=>row[0]==='drawImage'&&row[1].endsWith('/prop_freight_stack__three_quarter_south.png')),false);
    for(let i=0;i<FREIGHT_STACKS.length;i++){
      const stack=FREIGHT_STACKS[i],item=queued[i],x=(stack.x+stack.w/2)*TILE,y=(stack.y+stack.h)*TILE;
      assert.equal(item.y,y);item.paint();
      const image=view.calls.filter(row=>row[0]==='drawImage'&&row[1].endsWith('/prop_freight_stack__three_quarter_south.png')).at(-1);
      assert.ok(image);assert.equal(image[2],art.left);assert.equal(image[3],art.top);
      assert.ok(view.calls.some(row=>row[0]==='translate'&&row[1]===x&&row[2]===y));
      const blocked=[];
      for(let dy=0;dy<stack.h;dy++)for(let dx=0;dx<stack.w;dx++)blocked.push(scene.grid[(stack.y+dy)*COLS+stack.x+dx]===0);
      assert.equal(blocked.length,9);assert.ok(blocked.every(Boolean));
      propCases.push({missionId,id:'prop_freight_stack__three_quarter_south',subjectId:'prop_freight_stack',propState:'fixed',
        stackId:stack.id,bodyPass:'actor_depth',anchorWorld:{x,y},queuedDepth:item.y,collisionRect:[stack.x*TILE,stack.y*TILE,stack.w*TILE,stack.h*TILE],blockedTiles:9,
        drawWidth:image[4],drawHeight:image[5],renderPreservesSave:true});
    }
    if(missionId==='mission_containment'){
      const grateCalls=view.calls.filter(row=>row[0]==='drawImage'&&row[1].endsWith('/v114/vent_grille.png'));
      assert.equal(grateCalls.some(row=>row[2]===CONTAINMENT.vent.x-12&&row[3]===CONTAINMENT.vent.y-7),false,'The objective has no duplicate old grate');
    }
  }else assert.equal(queued.length,0);
  assert.equal(view.stack.length,0);assert.equal(serializeRun(scene),saved);
  routeCases.push({missionId,actualFixtureBranch:gate,quartiers:!!scene.quartiers,freightBodies:queued.length,
    method:'Create the real mission with the same four default-view activators; apply the inspected terrain branch and execute its actual render functions.'});
}
const addedViews=manifest.entries.map(entry=>{
  const actual=INDIVIDUAL_SPRITES[entry.id],presence=spriteMissionPresence(actual);
  assert.equal(presence.artUse,'runtime_pose');assert.equal(actual.projectionDefault,false);assert.equal(actual.mirrorSafe,false);
  assert.equal(individualSpriteForView(entry.subjectId,'three-quarter'),null);
  assert.equal(individualSpriteForView(entry.subjectId,'topdown'),null);
  const floor=entry.subjectId==='prop_containment_vent';
  assert.equal(actual.runtimeUse,floor?'authored_floor_prop_state':'authored_static_obstacle');
  assert.deepEqual(presence.routes.map(route=>route.id),floor?['mission_containment']:['mission_extract','mission_salvage','mission_hangar_patrol']);
  for(const route of presence.routes)assert.ok(propCases.some(row=>row.id===entry.id&&row.missionId===route.id));
  return {id:entry.id,subjectId:entry.subjectId,path:entry.path,projection:entry.projection,facing:entry.facing,
    dimensions:actual.dimensions,anchor:actual.anchor,drawWidth:actual.drawWidth,
    usefulDisplayWidthPx:actual.drawWidth*(actual.alphaBounds32[2]-actual.alphaBounds32[0])/actual.dimensions[0],
    usefulDisplayHeightPx:actual.drawWidth*(actual.alphaBounds32[3]-actual.alphaBounds32[1])/actual.dimensions[0],
    routes:presence.routes.map(route=>({...route,destination:spriteDestinationHref(route,entry.projection)}))};
});
const count=use=>entries.filter(entry=>entry.artUse===use).length;
const totals={entries:entries.length,distinctSubjects:subjects.length,uniquePaths:new Set(entries.map(entry=>entry.path)).size,
  runtimeEligibleEntries:count('runtime_pose'),inspectionOnlyEntries:count('inspection_only'),briefingEntries:count('briefing'),
  routedEntries:entries.filter(entry=>entry.routes.length).length,unroutedEntries:entries.filter(entry=>!entry.routes.length).length};
const added=manifest.entries.length,newSubjects=new Set(manifest.entries.map(e=>e.subjectId).filter(id=>!history.some(e=>(e.subjectId??e.id)===id)));
assert.deepEqual([...newSubjects].sort(),['prop_containment_vent','prop_freight_stack']);
assert.deepEqual(totals,{...previous.totals,entries:previous.totals.entries+added,uniquePaths:previous.totals.uniquePaths+added,
  distinctSubjects:previous.totals.distinctSubjects+2,runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+added,routedEntries:previous.totals.routedEntries+added});
const pngCount=folder=>readdirSync(folder,{withFileTypes:true}).reduce((sum,item)=>sum+(item.isDirectory()?pngCount(folder+'/'+item.name):item.name.endsWith('.png')?1:0),0);
const totalAssetPngCount=pngCount(root+'assets');assert.equal(totalAssetPngCount,previous.totalAssetPngCount+added);
assert.equal(read('data/art-runtime-reconciliation.v166.json').totalPngCount,totalAssetPngCount);
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const view=individualSpriteForView(id,'three-quarter');return view&&!view.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id));
assert.equal(roster.length,94);assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds].sort());
assert.equal(usable.length,40);assert.equal(missing.length,54);
const sourcePaths=['prototype/individual-sprite-registry-current.mjs','prototype/individual-sprite-missions-v151.mjs','prototype/containment.mjs','prototype/outpost-fixtures.mjs','prototype/environment-prop-art-v166.mjs','prototype/core.mjs','prototype/view.mjs'];
const report={version:166,passed:true,baseCommit:manifest.baseCommit,
  scope:'Real containment interactions and escape branch; explicit floor-shutter drawings; existing freight collision cells and queued bodies across the verified outpost routes. No new gameplay or character identity.',
  totals,totalAssetPngCount,addedHistoricalSubjectViews:[],addedViews,newCatalogueSubjects:[...newSubjects].sort(),newGameplayIdentities:0,
  currentDefaultSelection:subjects.map(subjectId=>({subjectId,topdown:individualSpriteForView(subjectId,'topdown')?.id??null,'three-quarter':individualSpriteForView(subjectId,'three-quarter')?.id??null})),
  propCases,interactions,routeCases,sourceHashes:Object.fromEntries(sourcePaths.map(path=>[path,hash(path)])),
  projections:{rosterCount:roster.length,usableEnemyCount:usable.length,missingEnemyCount:missing.length,usableEnemyIds:usable,missingEnemyIds:missing},
  entries,limitations:['Header-backed images and recording Canvas contexts verify renderer calls and state conditions, not native appearance or browser layout.',
    'Freight routes use actual mission creation and actual draw functions with the inspected view branch; the independent native proof exercises the full view renderer.',
    'The floor shutter is horizontal and stays below actors. Freight keeps its original two 96×96 collision rectangles and uses the south pallet edge for depth.',
    'The camera target and 2D anchors are authored presentation choices from ORI game designs, not calibrated film geometry or animation cycles.',
    'Three researched character candidates were deferred before any generation; enemy coverage remains 40/94.']};
mkdirSync(root+'docs/art/v166',{recursive:true});writeFileSync(root+'docs/art/v166/runtime-audit-current.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({version:166,passed:true,...totals,totalAssetPngCount,propRenderCases:propCases.length,actualTransitions:interactions.length,routeCases:routeCases.length,enemyCoverage:[usable.length,roster.length]}));
