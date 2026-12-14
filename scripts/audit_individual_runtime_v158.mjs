import assert from "node:assert/strict";
import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve,dirname} from "node:path";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const at=path=>resolve(root,path),moduleAt=path=>pathToFileURL(at(path)).href;
const read=path=>JSON.parse(readFileSync(at(path),"utf8"));
const hash=path=>createHash("sha256").update(readFileSync(at(path))).digest("hex");
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES}=await import(moduleAt("prototype/individual-sprite-registry-current.mjs"));
const {spriteMissionPresence}=await import(moduleAt("prototype/individual-sprite-missions-v151.mjs"));
const {individualSpriteForView,createProjectionIndex,drawIndividualSprite,loadIndividualSprite,drawIndividualHero,drawIndividualWeapon}=await import(moduleAt("prototype/individual-sprites-v145.mjs"));
const {ROSTER_BY_ID}=await import(moduleAt("prototype/franchise-roster.mjs"));
const {setContextProjection}=await import(moduleAt("prototype/mission-projection.mjs"));
const {vehicleObliqueLayout,VEHICLE_TYPES}=await import(moduleAt("prototype/world-vehicles.mjs"));
const manifest=read("data/individual-sprites-v158.json"),previous=read("docs/art/v157/runtime-audit-current.json");
const revisions=["annalee_call","fr_call_copy","fr_wy_recovery_tech"].map(subjectId=>({subjectId,projection:"topdown",oldId:subjectId,newId:subjectId+"__topdown_v158",historicalPngRetained:true}));
assert.deepEqual(manifest.supersededDefaultViews,revisions,"only the three approved dorsal defaults may be replaced");
const aurigaId="fr_f97_auriga_soldier__three_quarter_east",hasAuriga=manifest.entries.some(e=>e.id===aurigaId);
const expectedIds=[...revisions.map(e=>e.newId),...(hasAuriga?[aurigaId]:[])];
assert.deepEqual(manifest.entries.map(e=>e.id).sort(),[...expectedIds].sort());
assert.deepEqual(Object.keys(INDIVIDUAL_SPRITE_BATCHES[158]).sort(),[...expectedIds].sort());
const historical=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<158).flatMap(([,batch])=>Object.values(batch));
assert.equal(historical.length,205);assert.equal(previous.entries.length,205);
for(const entry of historical)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry,`Replaced historical definition ${entry.id}`);
const historicalIndex=createProjectionIndex(Object.fromEntries(historical.map(e=>[e.id,e])));
const subjects=[...new Set(historical.map(e=>e.subjectId??e.id))],currentDefaultSelection=[],changedDefaults=[];
for(const subjectId of subjects){
  const selection={subjectId};
  for(const projection of ["topdown","three-quarter"]){
    const oldId=historicalIndex(subjectId,projection),newId=individualSpriteForView(subjectId,projection)?.id??null;
    selection[projection]=newId;
    if(oldId!==newId)changedDefaults.push({subjectId,projection,oldId,newId});
  }
  currentDefaultSelection.push(selection);
}
const expectedChanges=revisions.map(({historicalPngRetained,...change})=>change);
if(hasAuriga)expectedChanges.push({subjectId:"fr_f97_auriga_soldier",projection:"three-quarter",oldId:null,newId:aurigaId});
const byIdentity=(a,b)=>(a.subjectId+":"+a.projection).localeCompare(b.subjectId+":"+b.projection);
assert.deepEqual(changedDefaults.sort(byIdentity),expectedChanges.sort(byIdentity),"no unrelated default may change");
const supersededDefaults=revisions.map(change=>{
  const old=INDIVIDUAL_SPRITES[change.oldId],active=INDIVIDUAL_SPRITES[change.newId];
  assert.equal(active.subjectId,change.subjectId);assert.equal(active.supersedesView,change.oldId);
  assert.equal(active.projection,"topdown");assert.equal(active.category,old.category);
  return {...change,oldPath:old.path,activePath:active.path,historicalEntryRetained:true,oldEntrySelectedByDefault:false};
});

const categories={},rows=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry),use=presence.artUse,subject=entry.subjectId??entry.id;
  const counts=categories[entry.category]??={entries:0,runtimeEligibleEntries:0,inspectionOnlyEntries:0,briefingEntries:0,unrouted:0};
  counts.entries++;counts.runtimeEligibleEntries+=use==="runtime_pose";
  counts.inspectionOnlyEntries+=use==="inspection_only";counts.briefingEntries+=use==="briefing";counts.unrouted+=presence.routes.length===0;
  const conditions=[];
  if(use==="runtime_pose"){
    conditions.push("image_ready");
    if(entry.category==="hero"||entry.category==="weapon")conditions.push("topdown_body_weapon_pair","loadout_compatible");
    else if(["prop_derelict_floor","prop_engineer_floor"].includes(subject))conditions.push("ground_texture");
    else conditions.push("matching_projection");
    if(entry.projection==="three-quarter"&&entry.mirrorSafe===false)conditions.push("authored_direction_only");
    if(entry.category==="npc"&&subject.startsWith("world_civilian_"))conditions.push("civilian_standing_state");
    if(entry.projection==="topdown"&&["fr_fte_spitter","fr_facehugger_swarm"].includes(subject))conditions.push("historical_cycle_first");
    const headingCondition=entry.facing==="west"?"west_heading_plus_minus_7_5_degrees":"east_heading_plus_minus_7_5_degrees";
    if(subject==="vehicle_ud4l")conditions.push("dedicated_vehicle_renderer",entry.landedOnly?"landed_only":"airborne_only",headingCondition);
    if(subject==="vehicle_m577")conditions.push("dedicated_vehicle_renderer","ground_vehicle",headingCondition);
    if(subject==="prop_aps_cooling_tower")conditions.push("existing_processor_footprint","fixed_south_heading","authored_three_quarter_only");
    if(subject==="prop_hadley_uplink")conditions.push("surveyed_hadley_location","fixed_south_heading");
    if(subject==="prop_space_jockey")conditions.push("derelict_pilot_room_open");
    if(["fr_mantis_neca_2016","fr_snake_neca_2019"].includes(subject))conditions.push("archives_simulation_only","eligible_from_300_seconds");
  }else if(use==="inspection_only")conditions.push("dedicated_game_renderer");
  else if(use==="briefing")conditions.push("briefing_only");
  const filePresent=existsSync(at(entry.path));assert.ok(filePresent,`Missing PNG: ${entry.path}`);
  return {id:entry.id,subjectId:subject,category:entry.category,projection:entry.projection,path:entry.path,filePresent,artUse:use,runtimeEligible:use==="runtime_pose",conditions,routes:presence.routes,presenceNote:presence.note};
});
const count=use=>rows.filter(r=>r.artUse===use).length;
const totals={entries:rows.length,distinctSubjects:new Set(rows.map(r=>r.subjectId)).size,uniquePaths:new Set(rows.map(r=>r.path)).size,runtimeEligibleEntries:count("runtime_pose"),inspectionOnlyEntries:count("inspection_only"),briefingEntries:count("briefing"),routedEntries:rows.filter(r=>r.routes.length).length,unroutedEntries:rows.filter(r=>!r.routes.length).length};
assert.deepEqual(totals,{entries:previous.totals.entries+expectedIds.length,distinctSubjects:168,uniquePaths:previous.totals.uniquePaths+expectedIds.length-1,runtimeEligibleEntries:previous.totals.runtimeEligibleEntries+expectedIds.length,inspectionOnlyEntries:6,briefingEntries:1,routedEntries:previous.totals.entries+expectedIds.length,unroutedEntries:0});
for(const old of previous.entries)assert.deepEqual(rows.find(r=>r.id===old.id),old,`Changed historical runtime record, route or note ${old.id}`);
const oldPaths=new Set(historical.map(e=>e.path));
assert.equal(new Set(manifest.entries.filter(e=>!oldPaths.has(e.path)).map(e=>e.path)).size,expectedIds.length-1);
const reuses=manifest.entries.filter(e=>e.reuseOf);assert.equal(reuses.length,1);
const alias=reuses[0],source=INDIVIDUAL_SPRITES[alias.reuseOf];
assert.equal(alias.id,"fr_call_copy__topdown_v158");assert.equal(alias.reuseOf,"annalee_call__topdown_v158");
assert.equal(INDIVIDUAL_SPRITES[alias.id].reuseOf,source.id);
for(const key of ["path","dimensions","anchor","drawWidth","widthFactor","facing","mirrorSafe","directionCoverage"]){
  assert.deepEqual(INDIVIDUAL_SPRITES[alias.id][key],source[key],`Changed reused appearance ${key}`);
}
assert.equal(alias.sha256,manifest.entries.find(e=>e.id===source.id).sha256);

// Exercise the real selector with explicit ready/pending/failed Image fixtures.
// This measures fallback decisions, not actual browser decode or visual approval.
const enemyViewChecks=[],heroViewChecks=[],priorImage=globalThis.Image;
const recordingContext=()=>{
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(name=>[name,(...args)=>{calls.push([name,...args]);}]));
  return {ctx,calls};
};
const ready=resource=>{
  const bytes=readFileSync(at(resource.entry.path));resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)});
};
try{
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  for(const entry of manifest.entries.filter(e=>e.category==="enemy")){
    const resource=loadIndividualSprite(entry.id),{ctx,calls}=recordingContext();
    setContextProjection(ctx,entry.projection);
    const options={heading:0,radius:ROSTER_BY_ID[entry.subjectId].r};
    assert.equal(drawIndividualSprite(ctx,entry.subjectId,options),false,"pending view must request fallback");
    ready(resource);assert.equal(drawIndividualSprite(ctx,entry.subjectId,options),true);
    assert.equal(calls.filter(([op])=>op==="drawImage").length,1);
    assert.equal(calls.find(([op])=>op==="drawImage")[1],resource.image);
    assert.equal(calls.some(([op,x])=>op==="scale"&&x<0),false);
    calls.length=0;const topdown=entry.projection==="topdown";
    assert.equal(drawIndividualSprite(ctx,entry.subjectId,{...options,heading:Math.PI}),topdown);
    if(topdown){
      assert.equal(calls.find(([op])=>op==="drawImage")[1],resource.image);
      assert.ok(calls.some(([op,angle])=>op==="rotate"&&Math.abs(angle-Math.PI)<1e-8),"a dorsal pose rotates without mirroring");
    }else assert.equal(calls.length,0,"unsupported oblique west must not paint or mirror the east export");
    resource.image.onerror();assert.equal(drawIndividualSprite(ctx,entry.subjectId,options),false);resource.failed=false;
    enemyViewChecks.push({subjectId:entry.subjectId,projection:entry.projection,resolvedId:entry.id,eastReadyDrawn:true,pendingRequestsFallback:true,failedRequestsFallback:true,westMode:topdown?"rotate_dorsal":"tactical_fallback",mirrored:false});
  }
  const entry=individualSpriteForView("annalee_call","topdown"),hero=loadIndividualSprite(entry.id),old=loadIndividualSprite("annalee_call"),weapon=loadIndividualSprite("weapon_m41a"),{ctx,calls}=recordingContext();
  setContextProjection(ctx,"topdown");ready(old);ready(weapon);
  const fixture={crewId:"annalee_call",weaponId:"weapon_m41a",p:{x:10,y:15,marineHeading:0}},before=JSON.stringify(fixture);
  assert.equal(drawIndividualHero(ctx,fixture),false);assert.equal(drawIndividualWeapon(ctx,fixture),false);assert.equal(calls.length,0);
  ready(hero);assert.equal(drawIndividualHero(ctx,fixture),true);assert.equal(drawIndividualWeapon(ctx,fixture),true);
  const body=calls.find(([op,image])=>op==="drawImage"&&image===hero.image);assert.ok(body);close(body[4],entry.drawWidth);
  old.image.onerror();assert.equal(drawIndividualHero(ctx,fixture),true);
  hero.image.onerror();calls.length=0;assert.equal(drawIndividualHero(ctx,fixture),false);assert.equal(drawIndividualWeapon(ctx,fixture),false);assert.equal(calls.length,0);
  assert.equal(JSON.stringify(fixture),before);
  heroViewChecks.push({subjectId:"annalee_call",resolvedId:entry.id,drawWidth:entry.drawWidth,oldBodyReadyDoesNotReleasePendingPair:true,oldBodyFailureDoesNotBlockReadyReplacement:true,activeBodyFailureRequestsPairedFallback:true,stateUnchanged:true,fixtureScope:"Renderer pair contract only; Call's playable kit remains weapon_auriga_pistol, verified separately by the V158 hero tests and native proof."});
}finally{if(priorImage===undefined)delete globalThis.Image;else globalThis.Image=priorImage;}

const vehicleCases=[
  {id:"vehicle_m577__three_quarter_east",key:"apcThreeQuarter",kind:"apc",airborne:false,heading:0},
  {id:"vehicle_m577__three_quarter_west",key:"apcThreeQuarterWest",kind:"apc",airborne:false,heading:Math.PI},
  {id:"vehicle_ud4l__three_quarter_east",key:"dropshipThreeQuarter",kind:"dropship",airborne:true,heading:0},
  {id:"vehicle_ud4l__three_quarter_west",key:"dropshipThreeQuarterWest",kind:"dropship",airborne:true,heading:Math.PI},
  {id:"vehicle_ud4l__landed_three_quarter_east",key:"dropshipLandedThreeQuarter",kind:"dropship",airborne:false,heading:0},
  {id:"vehicle_ud4l__landed_three_quarter_west",key:"dropshipLandedThreeQuarterWest",kind:"dropship",airborne:false,heading:Math.PI}
];
const vehicleArt=Object.fromEntries(vehicleCases.map(c=>{
  const bytes=readFileSync(at(INDIVIDUAL_SPRITES[c.id].path));
  return [c.key,{complete:true,naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)}];
}));
const vehicleViewChecks=vehicleCases.map(c=>{
  const entry=INDIVIDUAL_SPRITES[c.id],vehicle={kind:c.kind,airborne:c.airborne,heading:c.heading},before=JSON.stringify(vehicle);
  const layout=vehicleObliqueLayout(vehicle,vehicleArt,"three-quarter");
  assert.equal(layout?.view.id,c.id);assert.equal(layout.image,vehicleArt[c.key]);
  assert.equal(layout.view.path,entry.path);assert.deepEqual(layout.view.anchor,entry.anchor);
  close(layout.width*layout.view.opaqueWidthFraction,VEHICLE_TYPES[c.kind].length);
  close(layout.height/layout.width,vehicleArt[c.key].naturalHeight/vehicleArt[c.key].naturalWidth);
  close(layout.angle,0);assert.ok(Number.isFinite(layout.medicalRoof.x)&&Number.isFinite(layout.medicalRoof.y));
  assert.equal(vehicleObliqueLayout(vehicle,{...vehicleArt,[c.key]:null},"three-quarter"),null);
  assert.equal(vehicleObliqueLayout(vehicle,vehicleArt,"topdown"),null);
  assert.equal(vehicleObliqueLayout({...vehicle,heading:c.heading+8*Math.PI/180},vehicleArt,"three-quarter"),null);
  assert.equal(JSON.stringify(vehicle),before);
  return {id:c.id,kind:c.kind,airborne:c.airborne,facing:entry.facing,selectedId:layout.view.id,anchor:layout.view.anchor,headingWindowDegrees:7.5,residualAngleAtAuthoredHeading:0,missingOwnImageRequestsDorsalFallback:true,outsideWindowRequestsDorsalFallback:true,physicalStateUnchanged:true};
});
const genericVehicleDefaults=["vehicle_m577","vehicle_ud4l"].map(subjectId=>{
  const expected=subjectId+"__three_quarter_east",resolved=individualSpriteForView(subjectId,"three-quarter");
  assert.equal(resolved?.id,expected);
  for(const e of Object.values(INDIVIDUAL_SPRITES).filter(e=>e.subjectId===subjectId&&e.facing==="west"))assert.equal(e.projectionDefault,false);
  return {subjectId,resolvedId:resolved.id,westVariantsExplicitOnly:true};
});
const newPresence=manifest.entries.map(entry=>{
  const row=rows.find(r=>r.id===entry.id),resolved=individualSpriteForView(entry.subjectId,entry.projection);
  assert.ok(row?.runtimeEligible&&row.routes.length);assert.equal(resolved?.id,entry.id);
  assert.equal(hash(entry.path),entry.sha256);
  return {...row,resolvedId:resolved.id,genericProjectionDefaultId:resolved.id,selectionMode:"generic_projection",fileSha256:entry.sha256,selectedAttemptId:entry.selectedAttemptId??null,reuseOf:entry.reuseOf??null,supersedesView:entry.supersedesView??null,mirrorSafe:entry.mirrorSafe,anchor:entry.anchor,drawWidth:entry.drawWidth??null,widthFactor:entry.widthFactor??null,visualStatus:entry.visualStatus};
});
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{
  const entry=individualSpriteForView(id,"three-quarter");return entry&&!entry.displayOnly;
});
assert.equal(roster.length,93);assert.equal(usable.length,previous.projections.usableThreeQuarterEnemySubjects+Number(hasAuriga));
assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds,...(hasAuriga?["fr_f97_auriga_soldier"]:[])].sort());
const remaining=roster.filter(id=>!usable.includes(id));
const sources=["prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v158.mjs","prototype/individual-sprites-v145.mjs","prototype/individual-sprite-missions-v151.mjs","prototype/franchise-roster.mjs","prototype/franchise-art.mjs","prototype/marine.mjs","prototype/save.mjs","prototype/world-render.mjs","prototype/world-vehicles.mjs","prototype/world-medevac-art.mjs","data/individual-sprites-v158.json","data/generation-individual-sprites-v158.json","data/art-runtime-reconciliation.v158.json","scripts/audit_individual_runtime_v158.mjs"];
const report={version:158,date:"2026-12-14",baselineCommit:manifest.baseCommit,passed:true,
  scope:"Assembled V145–V158 registry, historical mission destinations and current default view selection. Catalogue runtime eligibility is conditional and is not simultaneous visibility, immediate spawning or browser readiness.",
  totals,categories,
  projections:{declaredEntryCounts:rows.reduce((a,e)=>(a[e.projection]=(a[e.projection]??0)+1,a),{}),runtimeEnemySubjects:roster.length,usableThreeQuarterEnemySubjects:usable.length,missingThreeQuarterEnemySubjects:remaining.length,usableEnemyIds:usable,missingEnemyIds:remaining,note:"Enemy coverage is counted against the actual 93-identity runtime roster. Replacing a dorsal costume adds no enemy identity and no three-quarter coverage."},
  baselineComparison:{report:"docs/art/v157/runtime-audit-current.json",previousEntries:previous.totals.entries,addedEntries:totals.entries-previous.totals.entries,addedUniquePaths:totals.uniquePaths-previous.totals.uniquePaths,addedSubjects:totals.distinctSubjects-previous.totals.distinctSubjects,historicalDefinitionsPreserved:true,historicalRuntimeRecordsPreserved:true,historicalPathsAndNavigationPreserved:true,historicalNotesPreserved:true,onlyDeclaredDefaultChanges:true},
  currentDefaultSelection,supersededDefaults,
  selectionNote:"Historical artUse=runtime_pose records are retained for traceability. The three superseded dorsal entries still have files and routes but no longer supply their subjects' default game pose. currentDefaultSelection names the pose actually resolved today; direct gallery inspection may still select historical files.",
  method:{batchEntryCounts:Object.fromEntries(Object.entries(INDIVIDUAL_SPRITE_BATCHES).map(([v,b])=>[v,Object.keys(b).length])),allCurrentPathsExist:true,newEntryHashesVerified:true,explicitImageReadinessFixtures:true,browserImageReadinessMeasured:false},
  newV158EntryPresence:newPresence,runtimeChecks:{enemyViews:enemyViewChecks,heroViews:heroViewChecks,vehicleViews:vehicleViewChecks,genericVehicleDefaults},
  distinctions:{dorsal:"Call's hero body, the existing simulated Call copy and the recovery camera operator now resolve their declared V158 dorsal corrections. The Call enemy alias shares the new hero PNG and scale metadata. Historical definitions and image bytes remain retained.",
    hero:"Hero readiness and drawing resolve the same active topdown resource and its display width. An obsolete ready body cannot release a pending replacement's layered weapon; an obsolete error cannot suppress a ready replacement. Playable equipment and save identity are unchanged.",
    auriga:hasAuriga?"The existing Auriga soldier gains a dedicated east three-quarter pose. Unsupported west headings keep the tactical fallback; a dorsal rotation is not substituted for an oblique view.":"The Auriga soldier three-quarter target is not in this assembled snapshot and contributes no new coverage.",
    vehicle:"Existing east/west APC and Cheyenne ground/flight layouts remain selected only in their 7.5-degree windows. Missing matching images retain dorsal fallback; west variants do not override the generic east defaults.",
    loading:"Unready or failed PNGs request the established fallback. Readiness fixtures do not establish browser decode or playtest results.",
    directions:"Static authored views do not provide animation cycles or full oblique direction coverage. Dorsal poses rotate in the ground plane without mirroring.",
    navigation:"All 205 historical route records and notes remain unchanged. Routes retain progression gates and camera selection without forcing a spawn or unlocking content."},
  limitations:["No browser, phone, physical audio listening, balancing or performance playtest is claimed.","All selected poses remain review-pending; exact visual fidelity, camera calibration, weapon grips and full animation cycles are not certified."],
  sources:sources.map(path=>({path,sha256:hash(path)})),entries:rows};
writeFileSync(at("docs/art/v158/runtime-audit-current.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,totals,enemyViews:usable.length,enemyRoster:roster.length,missingEnemyViews:remaining.length,checkedEnemyViews:enemyViewChecks.length,checkedHeroViews:heroViewChecks.length,checkedVehicleStates:vehicleViewChecks.length,historicalDefinitionsPreserved:previous.entries.length,supersededDefaults:supersededDefaults.length}));
