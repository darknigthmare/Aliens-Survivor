import assert from "node:assert/strict";
import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve,dirname} from "node:path";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const at=path=>resolve(root,path),moduleAt=path=>pathToFileURL(at(path)).href;
const read=path=>JSON.parse(readFileSync(at(path),"utf8"));
const hash=path=>createHash("sha256").update(readFileSync(at(path))).digest("hex");
const {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES}=await import(moduleAt("prototype/individual-sprite-registry-current.mjs"));
const {spriteMissionPresence}=await import(moduleAt("prototype/individual-sprite-missions-v151.mjs"));
const {individualSpriteForView}=await import(moduleAt("prototype/individual-sprites-v145.mjs"));
const {ROSTER_BY_ID}=await import(moduleAt("prototype/franchise-roster.mjs"));
const manifest=read("data/individual-sprites-v155.json"),previous=read("docs/art/v154/runtime-audit-current.json");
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
    if(subject==="vehicle_ud4l")conditions.push("dedicated_vehicle_renderer","airborne_only","east_heading_plus_minus_7_5_degrees");
    if(subject==="prop_hadley_uplink")conditions.push("surveyed_hadley_location","fixed_south_heading");
    if(subject==="prop_space_jockey")conditions.push("derelict_pilot_room_open");
    if(subject==="fr_mantis_neca_2016")conditions.push("archives_simulation_only","eligible_from_300_seconds");
  }else if(use==="inspection_only")conditions.push("dedicated_game_renderer");
  else if(use==="briefing")conditions.push("briefing_only");
  const filePresent=existsSync(at(entry.path));assert.ok(filePresent,`Missing PNG: ${entry.path}`);
  return {id:entry.id,subjectId:subject,category:entry.category,projection:entry.projection,path:entry.path,filePresent,artUse:use,runtimeEligible:use==="runtime_pose",conditions,routes:presence.routes,presenceNote:presence.note};
});
const count=use=>rows.filter(r=>r.artUse===use).length;
const totals={entries:rows.length,distinctSubjects:new Set(rows.map(r=>r.subjectId)).size,uniquePaths:new Set(rows.map(r=>r.path)).size,runtimeEligibleEntries:count("runtime_pose"),inspectionOnlyEntries:count("inspection_only"),briefingEntries:count("briefing"),routedEntries:rows.filter(r=>r.routes.length).length,unroutedEntries:rows.filter(r=>!r.routes.length).length};
assert.deepEqual(totals,{entries:193,distinctSubjects:165,uniquePaths:182,runtimeEligibleEntries:186,inspectionOnlyEntries:6,briefingEntries:1,routedEntries:193,unroutedEntries:0});
assert.equal(manifest.entries.length,6);
for(const old of previous.entries){
  const row=rows.find(r=>r.id===old.id);assert.ok(row,`Lost historical entry ${old.id}`);
  assert.equal(row.path,old.path);assert.deepEqual(row.routes,old.routes,`Changed historical mission route ${old.id}`);
}
const newPresence=manifest.entries.map(entry=>{
  const row=rows.find(r=>r.id===entry.id),resolved=individualSpriteForView(entry.subjectId,entry.projection);
  assert.ok(row?.runtimeEligible&&row.routes.length);assert.equal(resolved?.id,entry.id);
  assert.equal(hash(entry.path),entry.sha256);
  return {...row,resolvedId:resolved.id,fileSha256:entry.sha256,selectedAttemptId:entry.selectedAttemptId??null,mirrorSafe:entry.mirrorSafe,anchor:entry.anchor,visualStatus:entry.visualStatus};
});
const roster=Object.keys(ROSTER_BY_ID),usable=roster.filter(id=>{
  const entry=individualSpriteForView(id,"three-quarter");return entry&&!entry.displayOnly;
});
assert.equal(roster.length,92);assert.equal(usable.length,27);
const remaining=roster.filter(id=>!usable.includes(id));
const sources=["prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v155.mjs","prototype/individual-sprite-missions-v151.mjs","prototype/franchise-roster.mjs","prototype/contenu-v155.mjs","prototype/save.mjs","prototype/individual-scenery-v145.mjs","prototype/world-render.mjs","prototype/world-vehicles.mjs","prototype/world-uplink-v155.mjs","prototype/weather-audio-v155.mjs","prototype/field-audio.mjs","prototype/field-fx.mjs","prototype/world-storm-art.mjs","data/individual-sprites-v155.json"];
const report={version:155,date:"2026-12-14",baselineCommit:manifest.baseCommit,passed:true,
  scope:"Assembled V145–V155 registry, actual mission destinations and new view resolution. Runtime eligibility is conditional and is not simultaneous visibility, immediate spawning or browser readiness.",
  totals,categories,
  projections:{declaredEntryCounts:rows.reduce((a,e)=>(a[e.projection]=(a[e.projection]??0)+1,a),{}),runtimeEnemySubjects:roster.length,usableThreeQuarterEnemySubjects:usable.length,missingThreeQuarterEnemySubjects:remaining.length,usableEnemyIds:usable,missingEnemyIds:remaining,note:"Enemy coverage is counted against the actual 92-identity runtime roster, not the smaller set of enemies with an individual PNG catalogue entry."},
  baselineComparison:{report:"docs/art/v154/runtime-audit-current.json",previousEntries:previous.totals.entries,addedEntries:totals.entries-previous.totals.entries,addedUniquePaths:totals.uniquePaths-previous.totals.uniquePaths,addedSubjects:totals.distinctSubjects-previous.totals.distinctSubjects,historicalPathsAndRoutesPreserved:true},
  method:{batchEntryCounts:Object.fromEntries(Object.entries(INDIVIDUAL_SPRITE_BATCHES).map(([v,b])=>[v,Object.keys(b).length])),allCurrentPathsExist:true,newEntryHashesVerified:true,browserImageReadinessMeasured:false},
  newV155EntryPresence:newPresence,
  distinctions:{mantis:"A newly registered licensed collectible identity, adapted as a chaser in Archives from 300 seconds; excluded from film pools and film save restoration through both type and skin.",vehicle:"The Cheyenne three-quarter PNG is selected by its dedicated renderer only in flight near an east heading. The existing topdown renderer covers other headings and landed state.",uplink:"Both views use the same surveyed 21×14 collision footprint. Three-quarter height and draw order belong to presentation only.",historicalReuse:"The Mantis oblique comes unchanged from Alien_base V10. It is not a new V155 image generation or a calibrated 35-degree view.",loading:"Unready or failed PNGs retain the existing fallback. The registry alone is not evidence that an image has decoded in a browser.",directions:"Static authored views do not provide eight-direction animation. These new images are not horizontally mirrored.",navigation:"Routes preserve progression gates and the selected camera. Opening a destination does not unlock it or force a spawn."},
  limitations:["No browser, phone, physical audio listening, balancing or performance playtest is claimed.","All selected poses remain review-pending; exact visual fidelity, camera calibration and full animation cycles are not certified."],
  sources:sources.map(path=>({path,sha256:hash(path)})),entries:rows};
writeFileSync(at("docs/art/v155/runtime-audit-current.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,totals,enemyViews:usable.length,enemyRoster:roster.length,missingEnemyViews:remaining.length}));
