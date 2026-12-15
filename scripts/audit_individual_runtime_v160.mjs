import assert from "node:assert/strict";
import {readFileSync,writeFileSync,existsSync,readdirSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve,dirname} from "node:path";

const root=resolve(dirname(fileURLToPath(import.meta.url)),".."),at=path=>resolve(root,path);
const read=path=>JSON.parse(readFileSync(at(path),"utf8"));
const hash=path=>createHash("sha256").update(readFileSync(at(path))).digest("hex");
const mod=path=>import(pathToFileURL(at("prototype/"+path)));
const {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES}=await mod("individual-sprite-registry-current.mjs");
const {spriteMissionPresence}=await mod("individual-sprite-missions-v151.mjs");
const {individualSpriteForView,individualSpriteForHeading,createProjectionIndex}=await mod("individual-sprites-v145.mjs");
const {ROSTER_BY_ID,FILM_SURVIVALS,ARCHIVE_ROSTER}=await mod("franchise-roster.mjs");
const {enemyCap}=await mod("core.mjs");
const {FILM_CREATURES,FILM_CREATURE_MOTION,filmCreatureForWorld}=await mod("film-creatures.mjs");
const {V160_RHINO,V160_ARCHIVE,V160_IDS,V160_ACTIVE_HORDE,v160ArtReady,v160Registry}=await mod("contenu-v160.mjs");
const manifest=read("data/individual-sprites-v160.json"),previous=read("docs/art/v159/runtime-audit-current.json"),reconciliation=read("data/art-runtime-reconciliation.v160.json");
const native=read("docs/art/v160/creature-runtime.json"),legacy=read("docs/art/v160/legacy-film-renderers.json");
const PANTHER="fr_panther_neca_2022",COLONIAL="fr_colonial_agent";
const expectedIds=[PANTHER,COLONIAL+"__three_quarter_east",V160_RHINO,V160_RHINO+"__three_quarter_east"];
assert.equal(manifest.version,160);assert.equal(manifest.baseCommit,"b93dbd9f7e49abf146c93a63105d04ebdcce7fdd");
assert.deepEqual([...manifest.entries.map(entry=>entry.id)].sort(),[...expectedIds].sort());
assert.deepEqual(Object.keys(INDIVIDUAL_SPRITE_BATCHES[160]).sort(),[...expectedIds].sort());
assert.deepEqual(manifest.supersededDefaultViews,[],"V160 adds a missing colonial view without replacing any historical PNG default.");
const historical=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([version])=>Number(version)<160).flatMap(([,batch])=>Object.values(batch));
assert.equal(historical.length,211);assert.equal(previous.entries.length,211);
for(const [path,expected]of Object.entries(manifest.historicalSha256))assert.equal(hash(path),expected,"Changed pinned historical file: "+path);
for(const entry of historical)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry,"Replaced historical definition: "+entry.id);
const historicalIndex=createProjectionIndex(Object.fromEntries(historical.map(entry=>[entry.id,entry])));
const historicalSubjects=[...new Set(historical.map(entry=>entry.subjectId??entry.id))],changedDefaults=[];
for(const subjectId of historicalSubjects){
  const old=previous.currentDefaultSelection.find(row=>row.subjectId===subjectId);assert.ok(old,subjectId);
  for(const projection of ["topdown","three-quarter"]){
    const oldId=historicalIndex(subjectId,projection),newId=individualSpriteForView(subjectId,projection)?.id??null;
    assert.equal(oldId,old[projection],subjectId+" historical camera default");
    if(oldId!==newId)changedDefaults.push({subjectId,projection,oldId,newId});
  }
}
assert.deepEqual(changedDefaults,[{subjectId:COLONIAL,projection:"three-quarter",oldId:null,newId:COLONIAL+"__three_quarter_east"}]);
const currentDefaultSelection=[...new Set(Object.values(INDIVIDUAL_SPRITES).map(entry=>entry.subjectId??entry.id))].map(subjectId=>({subjectId,
  topdown:individualSpriteForView(subjectId,"topdown")?.id??null,"three-quarter":individualSpriteForView(subjectId,"three-quarter")?.id??null}));

// Recompute historical classifications from the current metadata and routing.
// The old inspection rows retain their historical wording; their independent
// film-renderer availability is explained separately rather than rewriting them.
const categories={},rows=Object.values(INDIVIDUAL_SPRITES).map(entry=>{
  const presence=spriteMissionPresence(entry),use=presence.artUse,identity=entry.subjectId??entry.id;
  const counts=categories[entry.category]??={entries:0,runtimeEligibleEntries:0,inspectionOnlyEntries:0,briefingEntries:0,unrouted:0};
  counts.entries++;counts.runtimeEligibleEntries+=use==="runtime_pose";counts.inspectionOnlyEntries+=use==="inspection_only";
  counts.briefingEntries+=use==="briefing";counts.unrouted+=presence.routes.length===0;
  const conditions=[];
  if(use==="runtime_pose"){
    conditions.push("image_ready");
    if(entry.category==="hero"||entry.category==="weapon")conditions.push("topdown_body_weapon_pair","loadout_compatible");
    else if(["prop_derelict_floor","prop_engineer_floor"].includes(identity))conditions.push("ground_texture");
    else conditions.push("matching_projection");
    if(entry.projection==="three-quarter"&&entry.mirrorSafe===false)conditions.push("authored_direction_only");
    if(entry.id==="fr_f97_auriga_soldier__three_quarter_west")conditions.push("dedicated_character_direction_selector","west_heading_hemisphere");
    if(entry.category==="npc"&&identity.startsWith("world_civilian_"))conditions.push("civilian_standing_state");
    if(entry.projection==="topdown"&&["fr_fte_spitter","fr_facehugger_swarm"].includes(identity))conditions.push("historical_cycle_first");
    const heading=entry.facing==="west"?"west_heading_plus_minus_7_5_degrees":"east_heading_plus_minus_7_5_degrees";
    if(identity==="vehicle_ud4l")conditions.push("dedicated_vehicle_renderer",entry.landedOnly?"landed_only":"airborne_only",heading);
    if(identity==="vehicle_m577")conditions.push("dedicated_vehicle_renderer","ground_vehicle",heading);
    if(identity==="prop_aps_cooling_tower")conditions.push("existing_processor_footprint","fixed_south_heading","authored_three_quarter_only");
    if(identity==="prop_hadley_uplink")conditions.push("surveyed_hadley_location","fixed_south_heading");
    if(identity==="prop_space_jockey")conditions.push("derelict_pilot_room_open");
    if(["fr_mantis_neca_2016","fr_snake_neca_2019",V160_RHINO].includes(identity))conditions.push("archives_simulation_only","eligible_from_300_seconds");
    if(entry.id===COLONIAL+"__three_quarter_east")conditions.push("archives_simulation_only","faction_squad_from_45_seconds");
  }else if(use==="inspection_only"){
    conditions.push(...(identity===PANTHER?["inspection_gallery_only","partial_export_unplayable","no_mission_route"]:["dedicated_game_renderer"]));
  }else if(use==="briefing")conditions.push("briefing_only");
  const filePresent=existsSync(at(entry.path));assert.ok(filePresent,entry.path);
  return {id:entry.id,subjectId:identity,category:entry.category,projection:entry.projection,path:entry.path,filePresent,
    artUse:use,runtimeEligible:use==="runtime_pose",conditions,routes:presence.routes,presenceNote:presence.note};
});
for(const old of previous.entries)assert.deepEqual(rows.find(row=>row.id===old.id),old,"Changed historical classification, route, condition or note: "+old.id);
const count=use=>rows.filter(row=>row.artUse===use).length;
const totals={entries:rows.length,distinctSubjects:new Set(rows.map(row=>row.subjectId)).size,uniquePaths:new Set(rows.map(row=>row.path)).size,
  runtimeEligibleEntries:count("runtime_pose"),inspectionOnlyEntries:count("inspection_only"),briefingEntries:count("briefing"),
  routedEntries:rows.filter(row=>row.routes.length).length,unroutedEntries:rows.filter(row=>!row.routes.length).length};
assert.deepEqual(totals,{entries:215,distinctSubjects:170,uniquePaths:202,runtimeEligibleEntries:207,inspectionOnlyEntries:7,briefingEntries:1,routedEntries:214,unroutedEntries:1});
const pngFiles=directory=>readdirSync(directory,{withFileTypes:true}).flatMap(item=>item.isDirectory()?pngFiles(resolve(directory,item.name)):item.name.endsWith(".png")?[resolve(directory,item.name)]:[]);
const totalAssetPngCount=pngFiles(at("assets")).length;assert.equal(totalAssetPngCount,780);
assert.equal(reconciliation.totalPngCount,totalAssetPngCount);assert.equal(reconciliation.newPngCount,4);assert.equal(reconciliation.newRuntimePngCount,3);assert.equal(reconciliation.newInspectionPngCount,1);assert.equal(reconciliation.aliasReuseCount,0);
assert.equal(new Set(manifest.entries.map(entry=>entry.path)).size,4);
assert.equal(manifest.entries.filter(entry=>entry.reuseOf).length,0);
const oldPaths=new Set(historical.map(entry=>entry.path));assert.ok(manifest.entries.every(entry=>!oldPaths.has(entry.path)));

// Consume the independently executed native renderer proofs, checking that the
// textures, scripts and shipped modules still match those exact executions.
for(const proof of [native,legacy]){
  assert.equal(proof.version,160);assert.equal(proof.passed,true);
  assert.equal(hash("docs/art/v160/"+proof.board.filename),proof.board.sha256);
  for(const source of proof.modules)assert.equal(hash(source.path),source.sha256,"Stale native proof module: "+source.path);
}
assert.equal(native.runtimeEntries,3);assert.equal(native.inspectionEntries,1);assert.equal(native.checks.length,4);
const newPresence=manifest.entries.map(entry=>{
  const row=rows.find(value=>value.id===entry.id),subjectId=entry.subjectId??entry.id;
  const selected=individualSpriteForHeading(subjectId,entry.projection,0),proof=native.checks.find(value=>value.entryId===entry.id);
  assert.ok(proof);assert.equal(hash(entry.path),entry.sha256);assert.equal(proof.source.sha256,entry.sha256);
  assert.equal(proof.ready.draws[0].sourcePath,entry.path);assert.ok(proof.ready.pivotErrorPixels<.001);
  assert.equal(proof.pending.draws.some(draw=>draw.sourcePath===entry.path),false);
  if(entry.displayOnly){
    assert.equal(subjectId,PANTHER);assert.equal(selected,null);assert.equal(ROSTER_BY_ID[subjectId],undefined);
    assert.equal(row.runtimeEligible,false);assert.deepEqual(row.routes,[]);assert.equal(proof.ready.gameplayStateConstructed,false);
  }else{
    assert.equal(selected?.id,entry.id);assert.equal(row.runtimeEligible,true);assert.equal(proof.ready.radius,ROSTER_BY_ID[subjectId].r);
    assert.equal(proof.ready.saveUnchanged,true);assert.equal(proof.pending.saveUnchanged,true);assert.equal(proof.opposite.saveUnchanged,true);
    assert.equal(row.routes.length,1);assert.equal(row.routes[0].id,"mission_salvage");
    assert.equal(row.routes[0].from,subjectId===COLONIAL?45:300);assert.equal(row.routes[0].role,subjectId===COLONIAL?"faction_squad":"archive_pool");
    if(entry.projection==="three-quarter")assert.equal(proof.opposite.draws.length,0,"No authored west pose means the documented tactical fallback.");
  }
  const bounds=proof.ready.draws[0].projectedAlpha32Bounds,zoom=proof.ready.zoom;
  return {...row,resolvedId:selected?.id??null,genericProjectionDefaultId:individualSpriteForView(subjectId,entry.projection)?.id??null,
    fileSha256:entry.sha256,selectedAttemptId:entry.selectedAttemptId??null,reuseOf:null,mirrorSafe:entry.mirrorSafe,
    anchor:entry.anchor,widthFactor:entry.widthFactor,visualStatus:entry.visualStatus,
    nativeGeometry:{radius:proof.ready.radius,width:proof.ready.draws[0].destination[2],height:proof.ready.draws[0].destination[3],
      anchorSourcePixels:entry.anchor.map((value,index)=>value*entry.dimensions[index]),pivotErrorPixels:proof.ready.pivotErrorPixels,
      projectedAlpha32WidthAtZoom1:(bounds.right-bounds.left)/zoom,projectedAlpha32HeightAtZoom1:(bounds.bottom-bounds.top)/zoom,
      units:entry.displayOnly?"inspection gallery units; no gameplay radius":"local survival display units, not canonical metres"}};
});
assert.deepEqual(read("data/content-castes-v160.json"),JSON.parse(JSON.stringify(v160Registry())));
assert.deepEqual(V160_IDS,[V160_RHINO]);assert.deepEqual(V160_ACTIVE_HORDE,[V160_RHINO]);assert.equal(v160ArtReady(V160_RHINO),true);
assert.equal(v160ArtReady(PANTHER),false);assert.equal(ROSTER_BY_ID[PANTHER],undefined);
assert.equal(V160_ARCHIVE.from,300);assert.deepEqual(V160_ARCHIVE.bands,[{id:V160_RHINO,bandFrom:.4,bandTo:.42}]);

const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{const entry=individualSpriteForView(id,"three-quarter");return entry&&!entry.displayOnly;});
const missing=roster.filter(id=>!usable.includes(id));
assert.equal(roster.length,94);assert.equal(usable.length,35);assert.equal(missing.length,59);
assert.deepEqual([...usable].sort(),[...previous.projections.usableEnemyIds,COLONIAL,V160_RHINO].sort());
assert.deepEqual([...missing].sort(),previous.projections.missingEnemyIds.filter(id=>id!==COLONIAL).sort());
const legacySubjects=["fr_runner","fr_protomorph","fr_isolation_drone"];
assert.deepEqual(legacy.subjects.map(row=>row.subjectId),legacySubjects);assert.equal(legacy.sources.length,12);
assert.equal(legacy.nativeViewCases,12);assert.equal(legacy.activeCycleSamples,12);assert.equal(legacy.newGeneratedPngs,0);
for(const source of legacy.sources)assert.equal(hash(source.path),source.sha256);
const legacyDetails=legacy.subjects.map(subject=>{
  const entry=INDIVIDUAL_SPRITES[subject.subjectId],definition=FILM_CREATURES[subject.creatureId],motion=FILM_CREATURE_MOTION[subject.creatureId];
  assert.equal(entry.displayOnly,true);assert.equal(entry.runtimeUse,"authored_film_renderer");assert.equal(entry.projection,"high-oblique");
  assert.equal(individualSpriteForHeading(subject.subjectId,"three-quarter",0),null);assert.ok(missing.includes(subject.subjectId));
  assert.deepEqual(subject.routes,spriteMissionPresence(entry).routes);assert.equal(subject.width,ROSTER_BY_ID[subject.subjectId].r*7);
  assert.deepEqual(subject.motion.cycle,motion.cycle);assert.deepEqual(subject.motion.excluded,motion.excluded);
  assert.ok(subject.views.every(view=>view.saveUnchanged&&view.pivotErrorPixels<.001));
  assert.equal(subject.loading.selectedPhaseUndecodedFallsBackToAlert,true);assert.equal(subject.loading.alertUndecodedFallsBackToTacticalBody,true);
  const routes=subject.routes.map(route=>{
    if(route.id==="mission_salvage"){assert.equal(route.from,45);assert.ok(ARCHIVE_ROSTER.includes(subject.subjectId));}
    else assert.equal(FILM_SURVIVALS[route.id].horde.find(row=>row.type===subject.subjectId)?.from,route.from);
    return {...route,globalEnemyCap:enemyCap(route.id),capMeaning:"Shared mission enemy ceiling, not a simultaneous count or a per-species quota"};
  });
  const east=subject.views.find(view=>view.projection==="three-quarter"&&view.heading===0),bounds=east.draws[0].projectedAlpha32Bounds;
  assert.equal(filmCreatureForWorld(definition.world,"warrior"),subject.creatureId);assert.equal(filmCreatureForWorld("hadley","warrior"),null);
  return {...subject,routes,sourceFrameCount:subject.sourcePaths.length,
    projectedAlpha32AtZoom1:{width:(bounds.right-bounds.left)/east.zoom,height:(bounds.bottom-bounds.top)/east.zoom},
    sourceReadContracts:{readiness:"complete && naturalWidth > 0",projection:"Same upright side artwork in topdown and three-quarter, without oblique sprite rotation",
      visibility:"The survival view applies viewport culling unless culling=off; no per-species renderer quota",reducedEffects:"Forces alert instead of the provisional moving cycle",
      motionReset:"Rewind, sample gap above12 ticks, width/unit change or distance >= width resets cosmetic stride",
      worldPath:{worldId:definition.world,kind:"warrior",localWidthMetres:definition.widthMetres,nativelyExercisedInThisProof:false,note:"World-render path read in source only. Local world width is not survival r×7 and is not certified biological size."}}};
});
const combined=[...usable,...legacySubjects],notCovered=roster.filter(id=>!combined.includes(id));
assert.equal(new Set(combined).size,38);assert.equal(notCovered.length,56);
const preservedRendererModules=["prototype/franchise-art.mjs","prototype/individual-sprites-v145.mjs","prototype/marine.mjs","prototype/world-render.mjs","prototype/world-vehicles.mjs","prototype/world-medevac-art.mjs"].map(path=>{
  const old=previous.sources.find(source=>source.path===path);assert.ok(old);assert.equal(hash(path),old.sha256,"Shared renderer changed without a new audit: "+path);return {path,sha256:old.sha256,unchangedFromV159:true};
});
const sources=["prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v160.mjs","prototype/individual-sprites-v145.mjs",
  "prototype/individual-sprites-v160.test.mjs","prototype/contenu-v160.mjs","prototype/contenu-v160.test.mjs","prototype/individual-sprite-missions-v151.mjs",
  "prototype/franchise-roster.mjs","prototype/franchise-art.mjs","prototype/core.mjs","prototype/save.mjs","prototype/view.mjs","prototype/survival.mjs",
  "prototype/film-creatures.mjs","prototype/film-creature-loader.mjs","prototype/world-render.mjs","data/content-castes-v160.json",
  "data/individual-sprites-v160.json","data/generation-individual-sprites-v160.json","data/art-runtime-reconciliation.v160.json",
  "docs/art/v159/runtime-audit-current.json","docs/art/v160/creature-runtime.json","docs/art/v160/legacy-film-renderers.json","scripts/audit_individual_runtime_v160.mjs"];
const report={version:160,date:"2026-12-14",baselineCommit:manifest.baseCommit,passed:true,
  scope:"Assembled individual catalogue V145–V160 and unchanged211 historical classifications. Three legacy film renderers are separately inventoried and natively exercised. Eligibility is conditional, not simultaneous visibility, immediate spawning or browser readiness.",
  totals,totalAssetPngCount,categories,
  projections:{scope:"Individual-catalogue defaults for the94 survival roster identities; excludes displayOnly registry entries even when an independent dedicated renderer exists",
    declaredEntryCounts:rows.reduce((counts,row)=>(counts[row.projection]=(counts[row.projection]??0)+1,counts),{}),runtimeEnemySubjects:roster.length,
    usableThreeQuarterEnemySubjects:usable.length,missingThreeQuarterEnemySubjects:missing.length,usableEnemyIds:usable,missingEnemyIds:missing,
    note:"35 of94 identities have a non-displayOnly individual three-quarter default. The other59 include the three preexisting dedicated film renderers below. This count is not an assertion that59 identities have no artwork in the game."},
  legacyFilmRenderers:{scope:"Existing dedicated survival film rendering, separate from individual-catalogue eligibility",subjectCount:3,subjectIds:legacySubjects,
    disjointFromIndividualUsableIds:true,existingSourcePngCount:12,newGeneratedPngCount:0,nativeViewCases:12,movingCycleSamples:12,
    proof:"docs/art/v160/legacy-film-renderers.json",board:"docs/art/v160/legacy-film-renderers.png",subjects:legacyDetails},
  combinedConditionalObliqueCoverage:{denominator:roster.length,individualCatalogueSubjects:usable.length,legacyDedicatedSubjects:3,unionSubjects:combined.length,
    subjectIds:combined,notCoveredByTheseTwoAuditedMechanisms:notCovered.length,remainingIds:notCovered,
    note:"An accounting union of two distinct conditional render mechanisms. Remaining identities can still use tactical/procedural or other dedicated rendering. This is not a full visual absence count, animation count or certification of final oblique fidelity."},
  baselineComparison:{report:"docs/art/v159/runtime-audit-current.json",previousEntries:211,addedEntries:4,addedUniquePaths:4,addedSubjects:2,
    addedRosterIdentities:1,addedIndividualThreeQuarterIdentities:2,historicalDefinitionsPreserved:true,historicalRuntimeRecordsPreserved:true,
    historicalPathsAndNavigationPreserved:true,historicalNotesPreserved:true,onlyDeclaredMissingDefaultAdded:true,pinnedHistoricalFilesVerified:Object.keys(manifest.historicalSha256).length},
  currentDefaultSelection,addedHistoricalSubjectViews:changedDefaults,supersededDefaults:[],newV160EntryPresence:newPresence,
  runtimeChecks:{nativeProof:"docs/art/v160/creature-runtime.json",nativeRuntimeEntries:3,nativeInspectionEntries:1,sourceAndProofHashesVerified:true,
    nativePendingRequestsFallback:true,nativeMissingAuthoredWestRequestsFallback:true,nativeSavedGameplayUnchanged:true,preservedRendererModules,
    focusedTestFiles:["prototype/individual-sprites-v160.test.mjs","prototype/contenu-v160.test.mjs"],
    testCoverage:"Selected image readiness/error, actual renderer radius/pivot, foreign mission/type/elite-skin/kill-stat rejection, Hadley pool, free band, chase/contact push, acid, save replay and camera-independent RNG are exercised by the focused tests; this inventory does not rerun or replace the test runner."},
  distinctions:{panther:"Only the successful topdown export is inspected. Its concurrently requested oblique was refused; the subject is not in the combat roster, has no mission route and receives no partial activation.",
    rhino:"The original amber NECA2020 design has two selected static exports and reuses the local brute profile. Archives only, from300seconds in the previously free[.40,.42) band, using the existing two archive draws.",
    colonial:"The existing ORI colonial administration agent gains a missing oblique. Its faction-squad Archives eligibility stays45seconds, with unchanged combat statistics.",
    scale:"Colonial silhouette height is normalized to the prior Auriga human. Rhino uses1.4 times that displayed alpha height at its real radius15. The gallery uses widthFactor×10, so its display does not represent every enemy's gameplay radius.",
    direction:"New three-quarter east poses are static and not mirrored; missing west views leave the tactical fallback. The three historical film renderers explicitly mirror a single authored side.",
    legacy:"Runner, Protomorph and Isolation have independent film PNGs even though their individual-registry entries are inspection-only. V159's historical33/93 catalogue count is retained without claiming60 absolute visual absences."},
  method:{batchEntryCounts:Object.fromEntries(Object.entries(INDIVIDUAL_SPRITE_BATCHES).map(([version,batch])=>[version,Object.keys(batch).length])),allCurrentPathsExist:true,newEntryHashesVerified:true,nativeProofHashesVerified:true,browserImageReadinessMeasured:false},
  limitations:["No browser, phone, audio, player-balance or performance playtest is claimed.","Generated poses remain review-pending; exact anatomy, source-equivalent detail, camera angle, canonical size, complete animation and eight authored directions are not certified.",
    "The legacy motion probes exercise source selection and prepared displacement, not approved gait or combat balance. An undecoded NativeImage represents loading failure; no network-error experiment is claimed.","World rendering paths were read in source but are outside the12 survival-native cases."],
  sources:sources.map(path=>({path,sha256:hash(path)})),entries:rows};
mkdirSync(at("docs/art/v160"),{recursive:true});writeFileSync(at("docs/art/v160/runtime-audit-current.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({version:160,passed:true,totals,totalAssetPngCount,individualThreeQuarter:usable.length,roster:roster.length,missingIndividualThreeQuarter:missing.length,legacyDedicated:3,combinedConditional:combined.length,historicalRowsPreserved:211}));
