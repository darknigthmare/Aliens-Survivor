import assert from "node:assert/strict";
import {readFileSync,writeFileSync,existsSync,readdirSync,mkdirSync} from "node:fs";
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
const {individualSpriteForView,individualSpriteForHeading,createProjectionIndex,drawIndividualSprite,loadIndividualSprite,drawIndividualHero,drawIndividualWeapon}=await import(moduleAt("prototype/individual-sprites-v145.mjs"));
const {ROSTER_BY_ID}=await import(moduleAt("prototype/franchise-roster.mjs"));
const {setContextProjection}=await import(moduleAt("prototype/mission-projection.mjs"));
const {vehicleObliqueLayout,VEHICLE_TYPES}=await import(moduleAt("prototype/world-vehicles.mjs"));
const manifest=read("data/individual-sprites-v159.json"),previous=read("docs/art/v158/runtime-audit-current.json"),reconciliation=read("data/art-runtime-reconciliation.v159.json");
const subject="fr_f97_auriga_soldier",dorsalId=subject+"__topdown_v159",eastId=subject+"__three_quarter_east",westId=subject+"__three_quarter_west";
const revisions=[{subjectId:subject,projection:"topdown",oldId:subject,newId:dorsalId,historicalPngRetained:true}],expectedIds=[dorsalId,westId];
assert.deepEqual(manifest.supersededDefaultViews,revisions,"only the declared Auriga dorsal default may change");
assert.deepEqual(manifest.entries.map(e=>e.id).sort(),[...expectedIds].sort());
assert.deepEqual(Object.keys(INDIVIDUAL_SPRITE_BATCHES[159]).sort(),[...expectedIds].sort());
const historical=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<159).flatMap(([,batch])=>Object.values(batch));
assert.equal(historical.length,209);assert.equal(previous.entries.length,209);
for(const [path,expected] of Object.entries(manifest.historicalSha256))assert.equal(hash(path),expected,`Changed pinned historical file ${path}`);
for(const entry of historical)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry,`Replaced historical definition ${entry.id}`);
const historicalIndex=createProjectionIndex(Object.fromEntries(historical.map(e=>[e.id,e])));
const subjects=[...new Set(historical.map(e=>e.subjectId??e.id))],currentDefaultSelection=[],changedDefaults=[];
for(const subjectId of subjects){
  const selection={subjectId},oldSelection=previous.currentDefaultSelection.find(e=>e.subjectId===subjectId);
  assert.ok(oldSelection,`Missing historical selection ${subjectId}`);
  for(const projection of ["topdown","three-quarter"]){
    const oldId=historicalIndex(subjectId,projection),newId=individualSpriteForView(subjectId,projection)?.id??null;
    assert.equal(oldId,oldSelection[projection],`Historical default drift ${subjectId}/${projection}`);
    selection[projection]=newId;
    if(oldId!==newId)changedDefaults.push({subjectId,projection,oldId,newId});
  }
  currentDefaultSelection.push(selection);
}
assert.deepEqual(changedDefaults,revisions.map(({historicalPngRetained,...change})=>change),"no unrelated generic camera default may change");
assert.equal(individualSpriteForView(subject,"three-quarter")?.id,eastId,"west is an alternate direction, not a new generic camera default");
assert.equal(individualSpriteForHeading(subject,"three-quarter",Math.PI)?.id,westId);
const supersededDefaults=revisions.map(change=>{
  const old=INDIVIDUAL_SPRITES[change.oldId],active=INDIVIDUAL_SPRITES[change.newId];
  assert.equal(active.subjectId,change.subjectId);assert.equal(active.supersedesView,change.oldId);
  assert.equal(active.projection,"topdown");assert.equal(active.category,old.category);
  return {...change,oldPath:old.path,activePath:active.path,historicalEntryRetained:true,oldEntrySelectedByDefault:false};
});

const categories={},rows=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry),use=presence.artUse,identity=entry.subjectId??entry.id;
  const counts=categories[entry.category]??={entries:0,runtimeEligibleEntries:0,inspectionOnlyEntries:0,briefingEntries:0,unrouted:0};
  counts.entries++;counts.runtimeEligibleEntries+=use==="runtime_pose";
  counts.inspectionOnlyEntries+=use==="inspection_only";counts.briefingEntries+=use==="briefing";counts.unrouted+=presence.routes.length===0;
  const conditions=[];
  if(use==="runtime_pose"){
    conditions.push("image_ready");
    if(entry.category==="hero"||entry.category==="weapon")conditions.push("topdown_body_weapon_pair","loadout_compatible");
    else if(["prop_derelict_floor","prop_engineer_floor"].includes(identity))conditions.push("ground_texture");
    else conditions.push("matching_projection");
    if(entry.projection==="three-quarter"&&entry.mirrorSafe===false)conditions.push("authored_direction_only");
    // Keep every historical row byte-for-byte comparable with V158. Only the
    // new explicit character flank gains these conditions in this addendum.
    if(entry.id===westId)conditions.push("dedicated_character_direction_selector","west_heading_hemisphere");
    if(entry.category==="npc"&&identity.startsWith("world_civilian_"))conditions.push("civilian_standing_state");
    if(entry.projection==="topdown"&&["fr_fte_spitter","fr_facehugger_swarm"].includes(identity))conditions.push("historical_cycle_first");
    const headingCondition=entry.facing==="west"?"west_heading_plus_minus_7_5_degrees":"east_heading_plus_minus_7_5_degrees";
    if(identity==="vehicle_ud4l")conditions.push("dedicated_vehicle_renderer",entry.landedOnly?"landed_only":"airborne_only",headingCondition);
    if(identity==="vehicle_m577")conditions.push("dedicated_vehicle_renderer","ground_vehicle",headingCondition);
    if(identity==="prop_aps_cooling_tower")conditions.push("existing_processor_footprint","fixed_south_heading","authored_three_quarter_only");
    if(identity==="prop_hadley_uplink")conditions.push("surveyed_hadley_location","fixed_south_heading");
    if(identity==="prop_space_jockey")conditions.push("derelict_pilot_room_open");
    if(["fr_mantis_neca_2016","fr_snake_neca_2019"].includes(identity))conditions.push("archives_simulation_only","eligible_from_300_seconds");
  }else if(use==="inspection_only")conditions.push("dedicated_game_renderer");
  else if(use==="briefing")conditions.push("briefing_only");
  const filePresent=existsSync(at(entry.path));assert.ok(filePresent,`Missing PNG: ${entry.path}`);
  return {id:entry.id,subjectId:identity,category:entry.category,projection:entry.projection,path:entry.path,filePresent,artUse:use,runtimeEligible:use==="runtime_pose",conditions,routes:presence.routes,presenceNote:presence.note};
});
const count=use=>rows.filter(r=>r.artUse===use).length;
const totals={entries:rows.length,distinctSubjects:new Set(rows.map(r=>r.subjectId)).size,uniquePaths:new Set(rows.map(r=>r.path)).size,runtimeEligibleEntries:count("runtime_pose"),inspectionOnlyEntries:count("inspection_only"),briefingEntries:count("briefing"),routedEntries:rows.filter(r=>r.routes.length).length,unroutedEntries:rows.filter(r=>!r.routes.length).length};
assert.deepEqual(totals,{entries:211,distinctSubjects:168,uniquePaths:198,runtimeEligibleEntries:204,inspectionOnlyEntries:6,briefingEntries:1,routedEntries:211,unroutedEntries:0});
for(const old of previous.entries)assert.deepEqual(rows.find(r=>r.id===old.id),old,`Changed historical runtime record, route or note ${old.id}`);
const oldPaths=new Set(historical.map(e=>e.path));
assert.equal(new Set(manifest.entries.filter(e=>!oldPaths.has(e.path)).map(e=>e.path)).size,2);
assert.equal(manifest.entries.filter(e=>e.reuseOf).length,0,"V159 adds two distinct PNGs, not an alias");
const pngFiles=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(item=>item.isDirectory()?pngFiles(resolve(dir,item.name)):item.name.endsWith(".png")?[resolve(dir,item.name)]:[]);
const totalAssetPngCount=pngFiles(at("assets")).length;assert.equal(totalAssetPngCount,776);
assert.equal(reconciliation.totalPngCount,totalAssetPngCount);assert.equal(reconciliation.newRuntimePngCount,2);
assert.equal(reconciliation.aliasReuseCount,0);

// Current production IDs, with explicit ready/pending/error fixtures. These
// selector checks do not claim browser decode or visual approval.
const enemyViewChecks=[],heroViewChecks=[],priorImage=globalThis.Image;
const recordingContext=()=>{
  const calls=[],ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(name=>[name,(...args)=>{calls.push([name,...args]);}]));
  return {ctx,calls};
};
const pending=resource=>{resource.failed=false;Object.assign(resource.image,{complete:false,naturalWidth:0,naturalHeight:0});};
const ready=resource=>{
  const bytes=readFileSync(at(resource.entry.path));resource.failed=false;
  Object.assign(resource.image,{complete:true,naturalWidth:bytes.readUInt32BE(16),naturalHeight:bytes.readUInt32BE(20)});
};
try{
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  const art={old:loadIndividualSprite(subject),dorsal:loadIndividualSprite(dorsalId),east:loadIndividualSprite(eastId),west:loadIndividualSprite(westId)},view=recordingContext(),radius=ROSTER_BY_ID[subject].r;
  assert.equal(radius,10);ready(art.old);ready(art.east);
  const paint=(projection,heading,expected)=>{
    const {ctx,calls}=view;calls.length=0;setContextProjection(ctx,projection);
    assert.equal(drawIndividualSprite(ctx,subject,{heading,radius}),!!expected);
    assert.deepEqual(calls.filter(([op])=>op==="drawImage").map(([,image])=>image),expected?[expected.image]:[]);
    assert.equal(calls.some(([op,x])=>op==="scale"&&x<0),false);
    if(!expected)assert.equal(calls.length,0,"unready chosen pose requests fallback without borrowing another image");
    else{
      const body=calls.find(([op])=>op==="drawImage");close(body[4],radius*expected.entry.widthFactor);
      close(body[2],-body[4]*expected.entry.anchor[0]);close(body[3],-body[5]*expected.entry.anchor[1]);
      if(projection==="three-quarter")assert.equal(calls.some(([op])=>op==="rotate"),false);
    }
  };
  pending(art.dorsal);paint("topdown",0,null);ready(art.dorsal);
  paint("topdown",0,art.dorsal);paint("topdown",Math.PI,art.dorsal);
  assert.ok(view.calls.some(([op,angle])=>op==="rotate"&&Math.abs(angle-Math.PI)<1e-8));
  art.dorsal.image.onerror();paint("topdown",0,null);ready(art.dorsal);
  enemyViewChecks.push({subjectId:subject,projection:"topdown",resolvedId:dorsalId,pendingRequestsFallback:true,failedRequestsFallback:true,readyHistoricalDorsalDoesNotReleaseReplacement:true,westMode:"rotate_dorsal",mirrored:false,usesOwnAnchorAndWidth:true});
  pending(art.west);paint("three-quarter",0,art.east);paint("three-quarter",Math.PI,null);
  ready(art.west);paint("three-quarter",Math.PI,art.west);paint("three-quarter",Math.PI*.75,art.west);paint("three-quarter",-Math.PI*.75,art.west);
  for(const heading of [0,Math.PI/2,-Math.PI/2])paint("three-quarter",heading,art.east);
  art.east.image.onerror();paint("three-quarter",Math.PI,art.west);ready(art.east);
  art.west.image.onerror();paint("three-quarter",Math.PI,null);paint("three-quarter",0,art.east);ready(art.west);
  enemyViewChecks.push({subjectId:subject,projection:"three-quarter",resolvedId:westId,genericProjectionDefaultId:eastId,pendingRequestsFallback:true,failedRequestsFallback:true,eastReadyDoesNotReleasePendingWest:true,eastFailureDoesNotBlockReadyWest:true,failedWestDoesNotHideReadyEast:true,westMode:"authored_west",mirrored:false,obliqueRotated:false,usesOwnAnchorAndWidth:true,northSouthTiesKeepEast:true,headingCondition:"cos(heading)<-1e-8"});

  // Retain the V158 shared hero/weapon readiness regression contract. This is
  // renderer-only M41A input, not a change to Call's playable Auriga-pistol kit.
  const entry=individualSpriteForView("annalee_call","topdown"),hero=loadIndividualSprite(entry.id),old=loadIndividualSprite("annalee_call"),weapon=loadIndividualSprite("weapon_m41a"),{ctx,calls}=recordingContext();
  assert.equal(entry.id,"annalee_call__topdown_v158");setContextProjection(ctx,"topdown");ready(old);ready(weapon);
  const fixture={crewId:"annalee_call",weaponId:"weapon_m41a",p:{x:10,y:15,marineHeading:0}},before=JSON.stringify(fixture);
  assert.equal(drawIndividualHero(ctx,fixture),false);assert.equal(drawIndividualWeapon(ctx,fixture),false);assert.equal(calls.length,0);
  ready(hero);assert.equal(drawIndividualHero(ctx,fixture),true);assert.equal(drawIndividualWeapon(ctx,fixture),true);
  const body=calls.find(([op,image])=>op==="drawImage"&&image===hero.image);assert.ok(body);close(body[4],entry.drawWidth);
  old.image.onerror();assert.equal(drawIndividualHero(ctx,fixture),true);
  hero.image.onerror();calls.length=0;assert.equal(drawIndividualHero(ctx,fixture),false);assert.equal(drawIndividualWeapon(ctx,fixture),false);assert.equal(calls.length,0);
  assert.equal(JSON.stringify(fixture),before);
  heroViewChecks.push({subjectId:"annalee_call",resolvedId:entry.id,drawWidth:entry.drawWidth,oldBodyReadyDoesNotReleasePendingPair:true,oldBodyFailureDoesNotBlockReadyReplacement:true,activeBodyFailureRequestsPairedFallback:true,stateUnchanged:true,fixtureScope:"Renderer pair contract only; Call's playable kit remains weapon_auriga_pistol, verified separately by the unchanged V158 hero tests."});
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
  const row=rows.find(r=>r.id===entry.id),generic=individualSpriteForView(entry.subjectId,entry.projection),isWest=entry.id===westId;
  const resolved=isWest?individualSpriteForHeading(entry.subjectId,entry.projection,Math.PI):generic;
  assert.ok(row?.runtimeEligible&&row.routes.length);assert.equal(resolved?.id,entry.id);
  assert.equal(generic?.id,isWest?eastId:dorsalId);assert.equal(hash(entry.path),entry.sha256);
  assert.deepEqual(row.routes,previous.entries.find(e=>e.id===subject).routes,"new drawings retain the same Archives destination and 300-second threshold");
  return {...row,resolvedId:resolved.id,genericProjectionDefaultId:generic.id,selectionMode:isWest?"authored_character_direction":"generic_projection",heading:isWest?Math.PI:0,fileSha256:entry.sha256,selectedAttemptId:entry.selectedAttemptId??null,reuseOf:null,supersedesView:entry.supersedesView??null,mirrorSafe:entry.mirrorSafe,anchor:entry.anchor,drawWidth:entry.drawWidth??null,widthFactor:entry.widthFactor??null,visualStatus:entry.visualStatus};
});
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{
  const entry=individualSpriteForView(id,"three-quarter");return entry&&!entry.displayOnly;
});
assert.equal(roster.length,93);assert.equal(usable.length,33);
assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds].sort());
const remaining=roster.filter(id=>!usable.includes(id));assert.equal(remaining.length,60);
assert.deepEqual([...remaining].sort(),[...previous.projections.missingEnemyIds].sort());
const sources=["prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v159.mjs","prototype/individual-sprites-v145.mjs","prototype/individual-sprites-v159.test.mjs","prototype/individual-directions-v159.test.mjs","prototype/individual-sprite-missions-v151.mjs","prototype/franchise-roster.mjs","prototype/franchise-art.mjs","prototype/marine.mjs","prototype/save.mjs","prototype/world-render.mjs","prototype/world-vehicles.mjs","prototype/world-medevac-art.mjs","data/individual-sprites-v159.json","data/generation-individual-sprites-v159.json","data/art-runtime-reconciliation.v159.json","docs/art/v158/runtime-audit-current.json","scripts/audit_individual_runtime_v159.mjs"];
const report={version:159,date:"2026-12-14",baselineCommit:manifest.baseCommit,passed:true,
  scope:"Assembled V145–V159 registry, all 209 historical mission records, the one changed generic dorsal default and explicit Auriga west-heading selection. Runtime eligibility is conditional, not simultaneous visibility, immediate spawning or browser readiness.",
  totals,totalAssetPngCount,categories,
  projections:{declaredEntryCounts:rows.reduce((a,e)=>(a[e.projection]=(a[e.projection]??0)+1,a),{}),runtimeEnemySubjects:roster.length,usableThreeQuarterEnemySubjects:usable.length,missingThreeQuarterEnemySubjects:remaining.length,usableEnemyIds:usable,missingEnemyIds:remaining,note:"33 of 93 runtime enemy identities retain usable three-quarter artwork. A second flank and a corrected dorsal for an already covered identity add no new subject or three-quarter identity coverage."},
  baselineComparison:{report:"docs/art/v158/runtime-audit-current.json",previousEntries:previous.totals.entries,addedEntries:totals.entries-previous.totals.entries,addedUniquePaths:totals.uniquePaths-previous.totals.uniquePaths,addedSubjects:totals.distinctSubjects-previous.totals.distinctSubjects,historicalDefinitionsPreserved:true,historicalRuntimeRecordsPreserved:true,historicalPathsAndNavigationPreserved:true,historicalNotesPreserved:true,onlyDeclaredDefaultChanges:true,pinnedHistoricalFilesVerified:Object.keys(manifest.historicalSha256).length},
  currentDefaultSelection,supersededDefaults,
  selectionNote:"Historical artUse=runtime_pose rows retain their prior files, routes and notes; this is catalogue eligibility, not proof of current default selection. The Auriga V145 dorsal is newly superseded. Its V158 east remains the generic oblique default; current heading selection uses the separately authored west only in the west hemisphere, with the existing numerical north/south tie tolerance. Older V158 dorsal corrections remain active.",
  method:{batchEntryCounts:Object.fromEntries(Object.entries(INDIVIDUAL_SPRITE_BATCHES).map(([v,b])=>[v,Object.keys(b).length])),allCurrentPathsExist:true,newEntryHashesVerified:true,explicitImageReadinessFixtures:true,browserImageReadinessMeasured:false},
  newV159EntryPresence:newPresence,runtimeChecks:{enemyViews:enemyViewChecks,heroViews:heroViewChecks,vehicleViews:vehicleViewChecks,genericVehicleDefaults},
  distinctions:{dorsal:"The existing Auriga identity resolves its corrected overhead V159 image. The V145 definition and PNG remain available for explicit inspection.",
    auriga:"An explicit nondefault west entry extends the Auriga's heading coverage while the historical V158 east definition stays the generic three-quarter default. The two new entries are distinct original PNGs, with no alias reuse.",
    hero:"Call's V158 active-body/weapon readiness contract remains checked. This batch does not alter Call's identity, playable equipment or authored projections.",
    vehicle:"Existing east/west APC and Cheyenne ground/flight layouts retain their own 7.5-degree windows, anchors and medical roof points. Character heading selection does not consume their alternate poses.",
    loading:"A pending or failed west PNG requests the established tactical fallback despite a ready east image. A failed east does not hide a ready west, and a failed west does not hide a ready east.",
    directions:"Static east/west hemispheres are two authored poses, not eight directions or animation cycles. Oblique poses do not rotate or mirror; dorsal poses still rotate in the ground plane.",
    navigation:"All 209 historical route records and notes remain unchanged. Both new images share the Auriga Archives pool from 300 seconds; no new mission, spawn guarantee or progression unlock is introduced."},
  limitations:["No browser, phone, audio, balancing or performance playtest is claimed.","All selected poses remain review-pending; exact visual fidelity, camera calibration, weapon grips and animation cycles are not certified."],
  sources:sources.map(path=>({path,sha256:hash(path)})),entries:rows};
mkdirSync(at("docs/art/v159"),{recursive:true});
writeFileSync(at("docs/art/v159/runtime-audit-current.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,totals,totalAssetPngCount,enemyViews:usable.length,enemyRoster:roster.length,missingEnemyViews:remaining.length,checkedEnemyViews:enemyViewChecks.length,checkedHeroViews:heroViewChecks.length,checkedVehicleStates:vehicleViewChecks.length,historicalDefinitionsPreserved:previous.entries.length,supersededDefaults:supersededDefaults.length}));
