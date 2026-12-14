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
const {individualSpriteForView,createProjectionIndex,drawIndividualSprite,loadIndividualSprite}=await import(moduleAt("prototype/individual-sprites-v145.mjs"));
const {ROSTER_BY_ID}=await import(moduleAt("prototype/franchise-roster.mjs"));
const {setContextProjection}=await import(moduleAt("prototype/mission-projection.mjs"));
const {vehicleObliqueLayout,VEHICLE_TYPES}=await import(moduleAt("prototype/world-vehicles.mjs"));
const manifest=read("data/individual-sprites-v157.json"),previous=read("docs/art/v156/runtime-audit-current.json");
const expectedIds=["fr_call_copy__three_quarter_east","fr_wy_recovery_tech__three_quarter_east","fr_wy_recovery_lead__three_quarter_east","vehicle_m577__three_quarter_west","vehicle_ud4l__three_quarter_west","vehicle_ud4l__landed_three_quarter_west"];
assert.deepEqual(manifest.entries.map(e=>e.id).sort(),[...expectedIds].sort());
assert.deepEqual(Object.keys(INDIVIDUAL_SPRITE_BATCHES[157]).sort(),[...expectedIds].sort());
const historical=Object.entries(INDIVIDUAL_SPRITE_BATCHES).filter(([v])=>Number(v)<157).flatMap(([,batch])=>Object.values(batch));
assert.equal(historical.length,199);assert.equal(previous.entries.length,199);
for(const entry of historical)assert.equal(INDIVIDUAL_SPRITES[entry.id],entry,`Replaced historical definition ${entry.id}`);
const historicalIndex=createProjectionIndex(Object.fromEntries(historical.map(e=>[e.id,e])));
for(const subject of new Set(historical.map(e=>e.subjectId??e.id))){
  assert.equal(individualSpriteForView(subject,"topdown")?.id??null,historicalIndex(subject,"topdown"),`Changed historical dorsal view ${subject}`);
}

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
assert.deepEqual(totals,{entries:205,distinctSubjects:168,uniquePaths:193,runtimeEligibleEntries:198,inspectionOnlyEntries:6,briefingEntries:1,routedEntries:205,unroutedEntries:0});
const correctedRouteNotes={
  vehicle_m577__three_quarter_east:"APC M577 pilotable : flanc est en conduite ou à l’arrêt, cap est ±7,5°. Les autres directions utilisent leur pose dédiée ou le rendu dorsal.",
  vehicle_ud4l__three_quarter_east:"Cheyenne pilotable depuis la plateforme : train rentré en vol, cap est ±7,5°. Les autres directions et la pose au sol utilisent leur pose dédiée ou le rendu dorsal.",
  vehicle_ud4l__landed_three_quarter_east:"Cheyenne pilotable depuis la plateforme : train sorti au sol, cap est ±7,5°. Les autres directions et le vol utilisent leur pose dédiée ou le rendu dorsal."
};
const routeNoteCorrections=[];
for(const old of previous.entries){
  const expected=structuredClone(old),note=correctedRouteNotes[old.id];
  if(note){
    assert.equal(expected.routes.length,1);assert.notEqual(expected.routes[0].note,note);
    routeNoteCorrections.push({id:old.id,routeIndex:0,before:expected.routes[0].note,after:note,navigationUnchanged:true});
    expected.routes[0].note=note;
  }
  assert.deepEqual(rows.find(r=>r.id===old.id),expected,`Changed historical runtime record beyond the three declared route notes ${old.id}`);
}
assert.equal(routeNoteCorrections.length,3);
const oldPaths=new Set(historical.map(e=>e.path));
assert.equal(new Set(manifest.entries.filter(e=>!oldPaths.has(e.path)).map(e=>e.path)).size,5);
const reuses=manifest.entries.filter(e=>e.reuseOf);assert.equal(reuses.length,1);
const alias=reuses[0],source=INDIVIDUAL_SPRITES[alias.reuseOf];
assert.equal(alias.id,"fr_wy_recovery_lead__three_quarter_east");
assert.equal(INDIVIDUAL_SPRITES[alias.id].reuseOf,source.id);
for(const key of ["path","anchor","widthFactor","facing","mirrorSafe","directionCoverage"]){
  assert.deepEqual(INDIVIDUAL_SPRITES[alias.id][key],source[key],`Changed reused appearance ${key}`);
}
// V154 did not publish dimensions in its JS registry; compare its source manifest.
const sourceManifest=read("data/individual-sprites-v154.json").entries.find(e=>e.id===source.id);
assert.deepEqual(alias.dimensions,sourceManifest.dimensions);assert.equal(alias.sha256,sourceManifest.sha256);

// Exercise the real selector with explicit ready/pending/failed Image fixtures.
// This measures fallback decisions, not actual browser decode or visual approval.
const enemyViewChecks=[],priorImage=globalThis.Image;
try{
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;}};
  for(const entry of manifest.entries.filter(e=>e.category==="enemy")){
    const resource=loadIndividualSprite(entry.id),calls=[];
    const ctx=Object.fromEntries(["save","restore","translate","rotate","scale","drawImage"].map(name=>[name,(...args)=>{calls.push([name,...args]);}]));
    setContextProjection(ctx,"three-quarter");
    const options={heading:0,radius:ROSTER_BY_ID[entry.subjectId].r};
    assert.equal(drawIndividualSprite(ctx,entry.subjectId,options),false,"pending view must request fallback");
    Object.assign(resource.image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});
    assert.equal(drawIndividualSprite(ctx,entry.subjectId,options),true);
    assert.equal(calls.filter(([op])=>op==="drawImage").length,1);
    assert.equal(calls.find(([op])=>op==="drawImage")[1],resource.image);
    assert.equal(calls.some(([op,x])=>op==="scale"&&x<0),false);
    calls.length=0;assert.equal(drawIndividualSprite(ctx,entry.subjectId,{...options,heading:Math.PI}),false);
    assert.equal(calls.length,0,"unsupported west view must not paint or mirror the east export");
    resource.image.onerror();assert.equal(drawIndividualSprite(ctx,entry.subjectId,options),false);
    resource.failed=false;
    enemyViewChecks.push({subjectId:entry.subjectId,resolvedId:entry.id,eastReadyDrawn:true,pendingRequestsFallback:true,failedRequestsFallback:true,westRequestsFallback:true,mirrored:false});
  }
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
  for(const e of manifest.entries.filter(e=>e.subjectId===subjectId))assert.equal(INDIVIDUAL_SPRITES[e.id].projectionDefault,false);
  return {subjectId,resolvedId:resolved.id,westVariantsExplicitOnly:true};
});
const newPresence=manifest.entries.map(entry=>{
  const row=rows.find(r=>r.id===entry.id),resolved=individualSpriteForView(entry.subjectId,entry.projection);
  assert.ok(row?.runtimeEligible&&row.routes.length);
  if(entry.projectionDefault===false){
    assert.equal(resolved?.id,entry.subjectId+"__three_quarter_east");
    assert.ok(vehicleViewChecks.some(c=>c.selectedId===entry.id));
  }else assert.equal(resolved?.id,entry.id);
  assert.equal(hash(entry.path),entry.sha256);
  return {...row,resolvedId:entry.projectionDefault===false?entry.id:resolved.id,genericProjectionDefaultId:resolved.id,selectionMode:entry.projectionDefault===false?"explicit_vehicle_state":"generic_projection",fileSha256:entry.sha256,selectedAttemptId:entry.selectedAttemptId??null,reuseOf:entry.reuseOf??null,mirrorSafe:entry.mirrorSafe,anchor:entry.anchor,visualStatus:entry.visualStatus};
});
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{
  const entry=individualSpriteForView(id,"three-quarter");return entry&&!entry.displayOnly;
});
assert.equal(roster.length,93);assert.equal(usable.length,32);
const remaining=roster.filter(id=>!usable.includes(id));
const sources=["prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v157.mjs","prototype/individual-sprites-v145.mjs","prototype/individual-sprite-missions-v151.mjs","prototype/franchise-roster.mjs","prototype/franchise-art.mjs","prototype/contenu-v156.mjs","prototype/save.mjs","prototype/individual-scenery-v145.mjs","prototype/world-render.mjs","prototype/world-vehicles.mjs","prototype/world-medevac-art.mjs","prototype/world-cooling-v156.mjs","prototype/vehicle-audio-v156.mjs","prototype/world-vehicle-fx-v156.mjs","prototype/world-space-audio.mjs","prototype/field-audio.mjs","prototype/field-fx.mjs","prototype/world-storm-art.mjs","data/individual-sprites-v157.json","data/generation-individual-sprites-v157.json","data/art-runtime-reconciliation.v157.json","scripts/audit_individual_runtime_v157.mjs"];
const report={version:157,date:"2026-12-14",baselineCommit:manifest.baseCommit,passed:true,
  scope:"Assembled V145–V157 registry, actual mission destinations and new view resolution. Runtime eligibility is conditional and is not simultaneous visibility, immediate spawning or browser readiness.",
  totals,categories,
  projections:{declaredEntryCounts:rows.reduce((a,e)=>(a[e.projection]=(a[e.projection]??0)+1,a),{}),runtimeEnemySubjects:roster.length,usableThreeQuarterEnemySubjects:usable.length,missingThreeQuarterEnemySubjects:remaining.length,usableEnemyIds:usable,missingEnemyIds:remaining,note:"Enemy coverage is counted against the actual 93-identity runtime roster, not the smaller set of enemies with an individual PNG catalogue entry."},
  baselineComparison:{report:"docs/art/v156/runtime-audit-current.json",previousEntries:previous.totals.entries,addedEntries:totals.entries-previous.totals.entries,addedUniquePaths:totals.uniquePaths-previous.totals.uniquePaths,addedSubjects:totals.distinctSubjects-previous.totals.distinctSubjects,historicalDefinitionsPreserved:true,historicalRuntimeRecordsPreservedExceptDeclaredNotes:true,historicalPathsAndNavigationPreserved:true,historicalNotesPreservedExceptDeclaredCorrections:true,historicalDorsalDefaultsPreserved:true,routeNoteCorrections},
  method:{batchEntryCounts:Object.fromEntries(Object.entries(INDIVIDUAL_SPRITE_BATCHES).map(([v,b])=>[v,Object.keys(b).length])),allCurrentPathsExist:true,newEntryHashesVerified:true,explicitImageReadinessFixtures:true,browserImageReadinessMeasured:false},
  newV157EntryPresence:newPresence,runtimeChecks:{enemyViews:enemyViewChecks,vehicleViews:vehicleViewChecks,genericVehicleDefaults},
  distinctions:{enemies:"Three new eastern views resolve existing simulation identities: Call, the recovery camera operator and the recovery leader. Their existing dorsal views, roster IDs and mission destinations remain unchanged. The leader reuses the unchanged V154 commando image, without an additional generation or PNG.",
    vehicle:"APC and Cheyenne have dedicated east and west poses within 7.5 degrees of the authored heading. Cheyenne airborne and landed states select separate images. Other headings, projections or unavailable matching images retain the dorsal fallback. Explicit west variants never replace the generic east default.",
    medical:"The ORI medical attachment uses the selected vehicle roof point and carrier depth in the three-quarter renderer. Dedicated regression tests and render comparisons are recorded separately; this audit checks the shared layout and finite attachment coordinates.",
    historicalNotes:"All 199 historical definitions and navigation destinations are preserved. Exactly three east vehicle route notes now specify the 7.5-degree east window and dedicated poses or dorsal fallback for other headings/states. Each before/after text is recorded above; every other field and historical note is unchanged.",
    loading:"Unready or failed PNGs request the existing fallback. The registry and readiness fixtures do not establish that an image has decoded in a browser.",
    directions:"Static authored views do not provide eight-direction animation. New images are not horizontally mirrored.",
    navigation:"Routes preserve progression gates and the selected camera. Opening a destination does not unlock it or force a spawn."},
  limitations:["No browser, phone, physical audio listening, balancing or performance playtest is claimed.","All selected poses remain review-pending; exact visual fidelity, camera calibration and full animation cycles are not certified."],
  sources:sources.map(path=>({path,sha256:hash(path)})),entries:rows};
writeFileSync(at("docs/art/v157/runtime-audit-current.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,totals,enemyViews:usable.length,enemyRoster:roster.length,missingEnemyViews:remaining.length,checkedEnemyViews:enemyViewChecks.length,checkedVehicleStates:vehicleViewChecks.length,historicalDefinitionsPreserved:previous.entries.length,declaredRouteNoteCorrections:routeNoteCorrections.length}));
