// Native evidence for the actual mission draw pass and existing interactions.
// Usage: node scripts/render_environment_props_v166.mjs [output-directory]
// These staged Canvas scenes are not a browser or phone playtest.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v166/")+"/";
const V165_BASELINE="4a279841348671de91d5dac0db514aa0b61aa743";
const sha=value=>createHash("sha256").update(value).digest("hex");
const close=(a,b,tolerance=.002)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
mkdirSync(out,{recursive:true});
const pending=[],origins=new WeakMap();
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);const previousError=this.onerror;
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject);};
      this.onerror=error=>{previousError?.(error);reject(error);};
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.DOMMatrix=DOMMatrix;
globalThis.OffscreenCanvas=class{constructor(w,h){
  const c=createCanvas(w,h),ctx=c.getContext("2d"),draw=ctx.drawImage;
  ctx.drawImage=function(...args){origins.set(c,origins.get(args[0])??args[0]);return draw.apply(this,args);};return c;
}};
globalThis.document={hidden:false,hasFocus:()=>true,createElement:type=>{
  if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element "+type);
}};
globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?"1":key==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {INDIVIDUAL_SPRITES}=await mod("individual-sprite-registry-current.mjs");
const {loadIndividualSprite,individualSpriteReady,drawIndividualResource}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj}=await mod("contenu-lot3-v142.mjs");
const {drawLot4Poste}=await mod("contenu-lot4-v143.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,step,CONTAINMENT,FREIGHT_STACKS,sceneOf,clearLine,canExtract,fits}=await mod("core.mjs");
const {serializeRun}=await mod("save.mjs");
const {groundScale,setContextProjection,depthSorted}=await mod("mission-projection.mjs");
const {grilleDe}=await mod("grille-v144.mjs");
const {individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {dessinerTerrain}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers}=await mod("quartiers-v144.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {loadHangarSprites,drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest}=await mod("hangar-art.mjs");
const {drawInteractivePropLabel}=await mod("interactive-prop-art-v164.mjs");
const {equipmentPropId,drawEquipmentPropLabel,updateEvolutionChestPreview}=await mod("interactive-prop-art-v165.mjs");
const {loadOutpostFixtures,drawOutpostFixtures,drawOutpostFreight,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs");
const {extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,loadFieldCaseArt,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const {drawEvolutionProjectile}=await mod("ordnance-art.mjs");
const {drawUtilityEffect}=await mod("utility-art.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs");
const {planOfSector}=await mod("film-sectors.mjs");
const {SECTOR_MODULES}=await mod("survival-sector.mjs");
const {environmentPropId,environmentPropArtwork}=await mod("environment-prop-art-v166.mjs");
const {loadContainmentSprites,drawContainmentSite,drawChestburster}=await mod("containment.mjs");
for(const [file,fn]of [["quartiers-v144.mjs","activerQuartiersVue"],["quartiers-cartes-v144.mjs","activerQuartiersCartesVue"],["quartiers-survies-v144.mjs","activerQuartiersSurviesVue"],["quartiers-derelict-v144.mjs","activerQuartiersDerelictVue"]])
  (await mod(file))[fn]({search:""});
const ids=[environmentPropId("prop_containment_vent","open"),environmentPropId("prop_containment_vent","closed"),environmentPropId("prop_freight_stack","fixed")],resources={};
for(const id of [...ids,"fr_bishop_copy__three_quarter_east"]){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");resources[id]=loadIndividualSprite(id);
}
const containmentSprites=loadContainmentSprites(),medicalSprites=loadFieldCaseArt(),hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),marineSprites=loadMarineSprites();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must be decoded");
async function baselineModule(name){
  const source=execFileSync("git",["show",V165_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const historicalContainment=await baselineModule("containment.mjs"),historicalFixtures=await baselineModule("outpost-fixtures.mjs");
const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),oldViewSource=execFileSync("git",["show",V165_BASELINE+":prototype/view.mjs"],{cwd:root,encoding:"utf8"});
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],methods=["drawImage","fillText","arc"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
        else if(source===outpostFixtures.freight_stack)calls.push({op:"legacy-freight",destination:args.slice(-4),matrix});
        else if(source===containmentSprites.open||source===containmentSprites.closed)calls.push({op:"legacy-shutter",state:source===containmentSprites.open?"open":"closed",destination:args.slice(-4),matrix});
      }else if(name==="fillText"&&/CLAPET|PLATEAU|RÉCUPÉRER|EXTRACTION|SPÉCIMEN EXTRAIT/.test(args[0]))calls.push({op:name,args,matrix});
      else if(name==="arc"&&args[2]===42)calls.push({op:"containment-reach",args,matrix});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}return {calls,result};
}
function actorDraw(name,fn){return (ctx,subject,...args)=>{
  const s=name==="player"?subject.p:subject,calls=traces.get(ctx),pivot=point(ctx.getTransform(),s.x,s.y);
  calls?.push({op:"actor-start",role:name,id:s.id??"player",type:s.type??subject.crewId,pivot});
  const result=fn(ctx,subject,...args);calls?.push({op:"actor-end",role:name,id:s.id??"player",pivot});return result;
};}
function missionPass(ctx,s,cache,source=viewSource){
  const start=source.indexOf("  const {COLS,ROWS}=grilleDe(s)"),end=source.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",start);
  assert.ok(start>=0&&end>start,"the actual view pass boundaries must remain available");
  const noop=()=>{},patrol=s.missionId==="mission_hangar_patrol",containment=s.missionId==="mission_containment",historical=source===oldViewSource;
  const scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment,drill:patrol||containment,patrol,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,planOfSector,SECTOR_MODULES,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:cache,hangarSprites,outpostFixtures,serviceStructures,marineSprites,containmentSprites,
    warriorRemainsSprites:{},acidSprites:{},outpostContacts:{},medicalSprites,lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawInteractivePropLabel,drawEquipmentPropLabel,drawEvolutionChest,
    drawOutpostFixtures:historical?historicalFixtures.drawOutpostFixtures:drawOutpostFixtures,drawOutpostFreight,environmentPropArtwork,drawFloorZones,drawServiceStructures,
    drawContainmentSite:historical?historicalContainment.drawContainmentSite:drawContainmentSite,
    drawChestburster:actorDraw("specimen",drawChestburster),drawFieldCase,drawEvolutionProjectile,drawUtilityEffect,
    drawFranchiseEnemy:actorDraw("enemy",drawFranchiseEnemy),drawLot3Pnj,drawLot4Poste,drawMarine:actorDraw("player",drawMarine),drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg"])scope[name]=noop;
  const helperStart=source.indexOf("function drawIndustrialCrate("),helperEnd=source.indexOf("\nfunction drawChamber(",helperStart);assert.ok(helperStart>=0&&helperEnd>helperStart);
  return vm.runInNewContext(source.slice(helperStart,helperEnd)+"\n"+source.slice(start,end)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
const W=900,H=480,checks=[],parity=[],interactions=[],files=[],cacheTransitions=[];
async function render(s,{cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)}),source=viewSource}={}){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);ctx.shadowColor="transparent";
  for(let i=0;i<8;i++){missionPass(ctx,s,cache,source);await decoded();if(s.viewProjection==="topdown"?cache.stats.hits>0:i>=1)break;}
  const proof=trace(ctx,()=>missionPass(ctx,s,cache,source));assert.equal(serializeRun(s),before);
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}
const authoredCalls=proof=>proof.calls.filter(c=>ids.includes(c.id));
async function withAvailability(mode,paint){
  const records=ids.map(id=>{const r=resources[id],saved={r,image:r.image,failed:r.failed,anchorX:r.entry.anchor[0]};
    if(mode==="pending")r.image={complete:false,naturalWidth:0,naturalHeight:0};if(mode==="failed")r.failed=true;if(mode==="invalid")r.entry.anchor[0]=NaN;return saved;});
  try{return await paint();}finally{for(const a of records){a.r.image=a.image;a.r.failed=a.failed;a.r.entry.anchor[0]=a.anchorX;}}
}
async function historicalParity(s,name){
  for(const mode of ["pending","failed","invalid"])await withAvailability(mode,async()=>{
    const a=await render(s,{source:oldViewSource}),b=await render(s);assert.ok(Buffer.from(a.pixels()).equals(Buffer.from(b.pixels())),name+" "+mode+" must match V165 pixels");
    assert.equal(authoredCalls(b.proof).length,0);parity.push({name,mission:s.missionId,mode,projection:s.viewProjection,pixelsIdentical:true,sha256:sha(b.pixels())});
  });
  const pendingFrame=await withAvailability("pending",()=>render(s)),loadedFrame=await render(s,{cache:pendingFrame.cache});
  assert.deepEqual({...pendingFrame.proof.result},{...loadedFrame.proof.result});assert.equal(authoredCalls(pendingFrame.proof).length,0);assert.ok(authoredCalls(loadedFrame.proof).length>0);
  assert.equal(loadedFrame.proof.calls.filter(c=>c.op==="legacy-freight").length,0);assert.notEqual(sha(pendingFrame.pixels()),sha(loadedFrame.pixels()));
  const failedFrame=await withAvailability("failed",()=>render(s,{cache:loadedFrame.cache}));assert.equal(authoredCalls(failedFrame.proof).length,0);assert.ok(Buffer.from(failedFrame.pixels()).equals(Buffer.from(pendingFrame.pixels())));
  cacheTransitions.push({name,cameraUnchanged:true,pendingAuthored:0,loadedAuthored:authoredCalls(loadedFrame.proof).length,readyLegacyFreight:0,failedMatchesPending:true,stats:{...loadedFrame.cache.stats},obliqueUsesDirectGuard:true});
  s.viewProjection="topdown";const a=await render(s,{source:oldViewSource}),b=await render(s);assert.ok(Buffer.from(a.pixels()).equals(Buffer.from(b.pixels())),name+" topdown must match V165 pixels");assert.equal(authoredCalls(b.proof).length,0);
  assert.ok(b.cache.stats.builds>0&&b.cache.stats.hits>0);parity.push({name,mission:s.missionId,mode:"ready",projection:"topdown",pixelsIdentical:true,sha256:sha(b.pixels())});s.viewProjection="three-quarter";
}
function geometryCheck(body,id,world,camera){
  const entry=INDIVIDUAL_SPRITES[id];close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  close(body.destination[2],entry.drawWidth);close(body.destination[3],entry.drawWidth*entry.dimensions[1]/entry.dimensions[0]);
  close(body.pivot.x,world.x-camera.ox);close(body.pivot.y,(world.y-camera.oy)*camera.sy);
}
function verifyContainment(scene,s,name){
  const {calls,result:camera}=scene.proof,state=s.containment.shutterClosed?"closed":"open",id=environmentPropId("prop_containment_vent",state),body=authoredCalls(scene.proof).find(c=>c.id===id);
  assert.ok(body);geometryCheck(body,id,CONTAINMENT.vent,camera);assert.equal(calls.filter(c=>c.op==="legacy-shutter").length,0);
  const actors=calls.filter(c=>c.op==="actor-start");assert.ok(actors.length);for(const actor of actors)assert.ok(calls.indexOf(body)<calls.indexOf(actor),"floor shutter stays below every actor");
  const reach=calls.find(c=>c.op==="containment-reach");assert.ok(reach);close(reach.matrix.d,camera.sy);
  const labels=calls.filter(c=>c.op==="fillText"&&(!["EXTRACTION","SPÉCIMEN EXTRAIT"].includes(c.args[0])||
    c.args[1]===s.exit.x&&c.args[2]===s.exit.y-40));assert.ok(labels.some(c=>c.args[0]==="CLAPET "+(state==="open"?"OUVERT":"FERMÉ")));
  const lastActor=calls.filter(c=>c.op==="actor-end").at(-1);for(const label of labels){close(label.matrix.d,1);assert.ok(calls.indexOf(label)>calls.indexOf(lastActor));}
  const record={name,mission:s.missionId,state,phase:s.containment.phase,sourceId:id,body,camera,focus:CONTAINMENT.vent,groundReach:reach,labels,bodyBelowActors:true,stateUnchangedDuringRender:true};checks.push(record);return record;
}
function stageFreight(mission){
  const s=create(7,"weapon_m41a",mission);s.nextSpawn=1e9;s.viewProjection="three-quarter";Object.assign(s.p,{x:300,y:650});assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r));
  const def=ROSTER_BY_ID.fr_bishop_copy;s.enemies=[{id:166001,type:"fr_bishop_copy",x:156,y:464,r:def.r,hp:def.hp,rTicks:0,rWindup:0},{id:166002,type:"fr_bishop_copy",x:196,y:592,r:def.r,hp:def.hp,rTicks:0,rWindup:0}];
  for(const e of s.enemies)assert.ok(fits(s.grid,e.x,e.y,e.r));return s;
}
function verifyFreight(scene,s,name){
  const {calls,result:camera}=scene.proof,id=environmentPropId("prop_freight_stack","fixed"),bodies=authoredCalls(scene.proof).filter(c=>c.id===id);assert.equal(bodies.length,2);assert.equal(calls.filter(c=>c.op==="legacy-freight").length,0);
  for(const z of FREIGHT_STACKS){const world={x:(z.x+z.w/2)*32,y:(z.y+z.h)*32},body=bodies.find(c=>Math.abs(c.pivot.x-(world.x-camera.ox))<.002);assert.ok(body);geometryCheck(body,id,world,camera);}
  const west=bodies.find(c=>Math.abs(c.pivot.x-(176-camera.ox))<.002),rear=calls.find(c=>c.op==="actor-end"&&c.id===166001),front=calls.find(c=>c.op==="actor-start"&&c.id===166002);assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(west)&&calls.indexOf(west)<calls.indexOf(front));
  const record={name,mission:s.missionId,sourceId:id,bodies,camera,focus:{x:176,y:504},legacyUnderlayAbsent:true,order:["rear actor","freight","front actor"],stateUnchangedDuringRender:true};checks.push(record);return record;
}
function board(title,count){const canvas=createCanvas(1236,110+count*400),ctx=canvas.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#e2eceb";ctx.font="bold 26px sans-serif";ctx.fillText(title,24,38);ctx.font="16px sans-serif";ctx.fillText("Passe de mission réelle · graine 7 · positions préparées · caméra du jeu à 35°",24,70);ctx.fillText("Vue à gauche, détail ×2 à droite · pas de validation navigateur ou téléphone",24,94);return {canvas,ctx};}
function panel(output,row,scene,record,label){const {ctx}=output,y=120+row*400;ctx.fillStyle="#e2eceb";ctx.font="bold 17px sans-serif";ctx.fillText(label,24,y+12);ctx.drawImage(scene.canvas,24,y+28,660,352);const p=record.focus,m=record.camera,cx=p.x-m.ox,cy=(p.y-m.oy)*m.sy;ctx.drawImage(scene.canvas,cx-130,cy-88,260,176,696,y+28,520,352);}

const run=create(7,"weapon_m41a","mission_containment"),states=[];
const checkpoint=()=>{interactions.push({tick:run.tick,phase:run.containment.phase,shutterClosed:run.containment.shutterClosed});states.push(structuredClone(run));};
checkpoint();step(run,{interact:true});assert.equal(run.containment.phase,"fleeing");
for(let i=0;i<500&&Math.hypot(run.p.x-CONTAINMENT.vent.x,run.p.y-CONTAINMENT.vent.y)>5;i++)step(run,{x:(CONTAINMENT.vent.x-run.p.x)/3,y:(CONTAINMENT.vent.y-run.p.y)/3});
step(run,{interact:true});assert.equal(run.containment.shutterClosed,true);checkpoint();for(let i=0;i<500&&run.containment.phase==="fleeing";i++)step(run);assert.equal(run.containment.phase,"trapped");checkpoint();step(run,{interact:true});assert.equal(run.containment.phase,"secured");assert(canExtract(run));checkpoint();
const escape=create(7,"weapon_m41a","mission_containment");step(escape,{interact:true});for(let i=0;i<500&&escape.state==="run";i++)step(escape);assert.equal(escape.containment.phase,"escaped");interactions.push({tick:escape.tick,phase:escape.containment.phase,shutterClosed:escape.containment.shutterClosed,state:escape.state});
const containmentBoard=board("V166 · clapet au sol et vraie capture",states.length);
for(const [i,s]of states.entries()){
  s.viewProjection="three-quarter";Object.assign(s.p,{x:600,y:650});assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r));
  const scene=await render(s),name="containment-"+s.containment.phase,check=verifyContainment(scene,s,name);panel(containmentBoard,i,scene,check,s.containment.phase+" · clapet "+(s.containment.shutterClosed?"fermé":"ouvert")+" · corps sous les acteurs");
  await historicalParity(s,name);check.file="environment-props-containment.png";
}
writeFileSync(out+"environment-props-containment.png",containmentBoard.canvas.toBuffer("image/png"));files.push("environment-props-containment.png");
const freightBoard=board("V166 · fret, collision et profondeur",3);
for(const [i,mission]of ["mission_extract","mission_salvage","mission_hangar_patrol"].entries()){
  const s=stageFreight(mission),scene=await render(s),check=verifyFreight(scene,s,mission+"-freight");panel(freightBoard,i,scene,check,mission+" · deux emprises 3×3 · acteur arrière < fret < acteur avant");await historicalParity(s,mission+"-freight");
  const shifted=structuredClone(s);shifted.p.x=600;const moved=await render(shifted,{cache:scene.cache});assert.notEqual(moved.proof.result.ox,scene.proof.result.ox);assert.equal(moved.proof.calls.filter(c=>c.op==="legacy-freight").length,0);assert.equal(authoredCalls(moved.proof).filter(c=>c.id===ids[2]).length,2);check.cameraPanVerified=true;check.file="environment-props-freight.png";
}
writeFileSync(out+"environment-props-freight.png",freightBoard.canvas.toBuffer("image/png"));files.push("environment-props-freight.png");
const quarters=create(7,"weapon_m41a","mission_survival");assert.ok(quarters.quartiers);quarters.viewProjection="three-quarter";
const qScene=await render(quarters),qOld=await render(quarters,{source:oldViewSource});assert.equal(authoredCalls(qScene.proof).length,0);assert.ok(Buffer.from(qScene.pixels()).equals(Buffer.from(qOld.pixels())));
parity.push({name:"current-survival-quartiers",mission:quarters.missionId,projection:quarters.viewProjection,mode:"excluded_scene",pixelsIdentical:true,sha256:sha(qScene.pixels())});
writeFileSync(out+"environment-props-quartiers.png",qScene.canvas.toBuffer("image/png"));files.push("environment-props-quartiers.png");
checks.push({name:"current-survival-quartiers",mission:quarters.missionId,quartiers:true,authoredBodies:0,stateUnchangedDuringRender:true,file:"environment-props-quartiers.png"});

const placements=JSON.parse(readFileSync(root+"docs/art/v166/prop-placements.json","utf8"));
const shutterEntries=placements.entries.filter(e=>e.subjectId==="prop_containment_vent"),pair=placements.pairs.find(p=>p.subjectId==="prop_containment_vent");
const shutterRecords=checks.filter(c=>c.mission==="mission_containment"),closed=shutterRecords.find(c=>c.state==="closed"),opened=shutterRecords.find(c=>c.state==="open"),landmarks=[];
for(const key of Object.keys(shutterEntries[0].frameReferencePointsPx)){
  const points=[closed,opened].map(record=>{const e=shutterEntries.find(e=>e.propState===record.state),p=e.frameReferencePointsPx[key],[x,y,w,h]=record.body.destination;return point(record.body.matrix,x+w*p[0]/e.dimensions[0],y+h*p[1]/e.dimensions[1]);});
  const d={x:points[1].x-points[0].x,y:points[1].y-points[0].y};close(d.x,0,pair.maximumAllowedReferenceDriftGamePx);close(d.y,0,pair.maximumAllowedReferenceDriftGamePx);landmarks.push({name:key,points,delta:d});
}
// Reproduce placement and alpha evidence from the retained repository PNGs.
// These boards draw the unchanged sources; annotations belong only to evidence.
for(const entry of placements.entries){
  assert.equal(sha(readFileSync(root+entry.exportPath)),entry.sha256);
  assert.deepEqual(INDIVIDUAL_SPRITES[entry.id].anchor,entry.anchor);
  close(INDIVIDUAL_SPRITES[entry.id].drawWidth,entry.drawWidth);
}
const pairBoard=createCanvas(1120,650),pairCtx=pairBoard.getContext("2d"),sy=groundScale("three-quarter");
pairCtx.fillStyle="#19292e";pairCtx.fillRect(0,0,1120,650);pairCtx.fillStyle="#e2eceb";pairCtx.font="bold 23px sans-serif";
pairCtx.fillText("V166 · clapets : placement technique approuvé",20,35);pairCtx.font="15px sans-serif";
pairCtx.fillText("Trappe au sol · ratio natif · même ancre et même échelle · repères 2D",20,62);setContextProjection(pairCtx,"three-quarter");
for(let i=0;i<4;i++){
  const x=140+i*280,y=295,z=5,state=i<2?"closed":"open",authored=i%2===1,entry=shutterEntries.find(e=>e.propState===state),resource=resources[entry.id];
  pairCtx.fillStyle="#d5dfd9";pairCtx.font="bold 17px sans-serif";pairCtx.fillText((authored?"V166 retenu":"Historique")+" · "+state,x-105,112);
  pairCtx.save();pairCtx.translate(x,y);pairCtx.scale(z,z);pairCtx.fillStyle="#425358";pairCtx.fillRect(-25,-14,50,28);pairCtx.strokeStyle="#768785";pairCtx.lineWidth=.2;
  for(let j=-1;j<2;j++){pairCtx.beginPath();pairCtx.moveTo(-25,j*10);pairCtx.lineTo(25,j*10);pairCtx.stroke();}pairCtx.scale(1,sy);
  if(authored)drawIndividualResource(pairCtx,resource,{x:0,y:0,width:entry.drawWidth});else pairCtx.drawImage(containmentSprites[state],-27,-27,54,54);
  pairCtx.restore();pairCtx.strokeStyle="#e2c482";pairCtx.beginPath();pairCtx.moveTo(x-15,y);pairCtx.lineTo(x+15,y);pairCtx.moveTo(x,y-15);pairCtx.lineTo(x,y+15);pairCtx.stroke();
  pairCtx.font="14px sans-serif";pairCtx.fillStyle="#d5dfd9";pairCtx.fillText(authored?"Déjà projeté, sans double compression":"Zénithal projeté par la caméra",x-133,390,265);
  if(authored){pairCtx.save();pairCtx.translate(x,500);pairCtx.scale(1,sy);drawIndividualResource(pairCtx,resource,{x:0,y:0,width:entry.drawWidth});pairCtx.restore();pairCtx.fillText("Taille de jeu",x-40,550);}
}
writeFileSync(out+"shutter-placement-pair.png",pairBoard.toBuffer("image/png"));files.push("shutter-placement-pair.png");

const freight=placements.entries.find(e=>e.subjectId==="prop_freight_stack"),freightImage=resources[freight.id].image;
const freightScale=freight.drawWidth/freight.dimensions[0],freightHeight=freight.drawWidth*freight.dimensions[1]/freight.dimensions[0];
const freightPixels=createCanvas(...freight.dimensions),freightPixelCtx=freightPixels.getContext("2d");freightPixelCtx.drawImage(freightImage,0,0);
const rgba=freightPixelCtx.getImageData(0,0,...freight.dimensions).data;
function alphaBounds(threshold){const [w,h]=freight.dimensions,b=[w,h,0,0];for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>=threshold){b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x+1);b[3]=Math.max(b[3],y+1);}return b;}
const freightAlpha4=alphaBounds(4),freightAlpha32=alphaBounds(32);assert.deepEqual(freightAlpha32,freight.alphaBounds32);
const alphaBoard=createCanvas(1140,760),alphaCtx=alphaBoard.getContext("2d");alphaCtx.fillStyle="#18252b";alphaCtx.fillRect(0,0,1140,760);alphaCtx.fillStyle="#e2eceb";alphaCtx.font="bold 22px sans-serif";
alphaCtx.fillText("V166 · fret retenu : composition RGBA native",20,32);alphaCtx.font="15px sans-serif";alphaCtx.fillText("PNG inchangé · placement technique approuvé · trois fonds et deux tailles",20,59);
const alphaMetrics=[];
for(const [row,zoom]of [1,3].entries())for(const [col,theme]of ["Damier","Sol clair","Sol sombre"].entries()){
  const px=20+col*374,py=82+row*334,w=354,h=310;
  alphaCtx.fillStyle=theme==="Sol sombre"?"#24363b":theme==="Sol clair"?"#aab4b6":"#b0b0b0";alphaCtx.fillRect(px,py,w,h);
  if(theme==="Damier"){alphaCtx.fillStyle="#e4e4e4";for(let y=0;y<h;y+=18)for(let x=0;x<w;x+=18)if(((x/18+y/18)&1)===0)alphaCtx.fillRect(px+x,py+y,Math.min(18,w-x),Math.min(18,h-y));}
  alphaCtx.fillStyle=theme==="Sol sombre"?"#e7eeed":"#152b30";alphaCtx.font="bold 15px sans-serif";alphaCtx.fillText(theme+" · "+(zoom===1?"taille de jeu":"détail ×3"),px+12,py+23);
  const ww=freight.drawWidth*zoom,hh=freightHeight*zoom,dx=px+(w-ww)/2,dy=py+38+(h-38-hh)/2,before=alphaCtx.getImageData(px,py,w,h).data;
  alphaCtx.drawImage(freightImage,dx,dy,ww,hh);const after=alphaCtx.getImageData(px,py,w,h).data;
  const b=[dx+freightAlpha4[0]*freightScale*zoom-1,dy+freightAlpha4[1]*freightScale*zoom-1,dx+freightAlpha4[2]*freightScale*zoom+1,dy+freightAlpha4[3]*freightScale*zoom+1];let maximum=0,changed=0,samples=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px+x<b[0]||px+x>b[2]||py+y<b[1]||py+y>b[3]){
    const i=4*(y*w+x);let d=0;for(let c=0;c<3;c++)d=Math.max(d,Math.abs(after[i+c]-before[i+c]));maximum=Math.max(maximum,d);if(d)changed++;samples++;
  }
  assert.ok(maximum<=1,"retained freight exterior has at most one RGB level of residual change");
  alphaMetrics.push({theme,zoom,exteriorAfterOnePixelPadding:{samples,changedPixels:changed,maxRGBChannelDelta:maximum}});
}
writeFileSync(out+"freight-alpha-native-probe.png",alphaBoard.toBuffer("image/png"));files.push("freight-alpha-native-probe.png");
const freightBoardPlacement=createCanvas(1160,590),fctx=freightBoardPlacement.getContext("2d");fctx.fillStyle="#17282c";fctx.fillRect(0,0,1160,590);fctx.fillStyle="#dae5df";fctx.font="bold 24px sans-serif";
fctx.fillText("V166 · fret : placement technique approuvé",20,36);fctx.font="15px sans-serif";fctx.fillText("Collision 3×3 · 96×55,06 px projetés · ancre au bord sud · PNG uniforme",20,63);fctx.fillText("Repères de placement ; les planches de mission vérifient le véritable ordre de rendu.",20,87);
const actorResource=resources.fr_bishop_copy__three_quarter_east,actorEntry=actorResource.entry;
function placementGround(x,y,z){
  fctx.save();fctx.translate(x,y);fctx.scale(z,z);fctx.fillStyle="#4b595c";fctx.fillRect(-48,-96*sy,96,96*sy);fctx.strokeStyle="#b9ccae";fctx.lineWidth=1/z;
  for(let i=0;i<4;i++){fctx.beginPath();fctx.moveTo(-48+i*32,-96*sy);fctx.lineTo(-48+i*32,0);fctx.stroke();fctx.beginPath();fctx.moveTo(-48,-i*32*sy);fctx.lineTo(48,-i*32*sy);fctx.stroke();}fctx.restore();
}
function placementSprite(x,y,z){fctx.drawImage(freightImage,x-freight.anchorPx[0]*freightScale*z,y-freight.anchorPx[1]*freightScale*z,freight.drawWidth*z,freightHeight*z);}
function placementActor(x,y,z){const w=actorEntry.drawWidth??56,h=w*actorResource.image.naturalHeight/actorResource.image.naturalWidth;fctx.drawImage(actorResource.image,x-actorEntry.anchor[0]*w*z,y-actorEntry.anchor[1]*h*z,w*z,h*z);}
for(const [i,x]of [285,865].entries()){
  const y=450,z=3;placementGround(x,y,z);if(i===1)placementActor(x-20*z,y-108*sy*z,z);placementSprite(x,y,z);if(i===1)placementActor(x+28*z,y+16*sy*z,z);
  fctx.strokeStyle="#8fe2ba";fctx.lineWidth=2;fctx.strokeRect(x-48*z,y-96*sy*z,96*z,96*sy*z);fctx.fillStyle="#e0dfba";fctx.font="17px sans-serif";fctx.fillText(i===0?"Contour de collision superposé":"Repères d’acteurs arrière/avant",x-190,550);
  fctx.fillStyle="#ffdb83";fctx.beginPath();fctx.arc(x,y,4,0,2*Math.PI);fctx.fill();
}
writeFileSync(out+"freight-placement-review.png",freightBoardPlacement.toBuffer("image/png"));files.push("freight-placement-review.png");
const alphaReport={schemaVersion:1,version:166,source:freight.exportPath,sourceSha256:freight.sha256,sourcePixelsEdited:false,renderer:"@napi-rs/canvas",status:"technical_placement_approved",
 dimensions:freight.dimensions,alphaBounds4:freightAlpha4,alphaBounds32:freightAlpha32,drawWidth:freight.drawWidth,drawHeight:freightHeight,anchorPx:freight.anchorPx,
 groundFootprintWorld:freight.footprintWorld,groundFootprintScreen:[96,96*sy],alphaMetrics,topPlaneReferencePx:freight.topPlaneReferencePx,
 images:["freight-alpha-native-probe.png","freight-placement-review.png"],limitations:["RGB-only previews do not show the actual transparent composition.","The approximate top-plane landmarks are 2D visual estimates, not a certified camera angle.","The source PNG is unchanged; native resampling and annotations are evidence, not sprite retouch, warp or an image-generation output."]};
writeFileSync(out+"freight-alpha-native-probe.json",JSON.stringify(alphaReport,null,2)+"\n");
const report={schemaVersion:1,version:166,renderer:"@napi-rs/canvas, actual view.mjs mission pass",baselineCommit:V165_BASELINE,
 evidenceScript:{path:"scripts/render_environment_props_v166.mjs",sha256:sha(readFileSync(fileURLToPath(import.meta.url)))},
 sourceHashes:Object.fromEntries(["prototype/view.mjs","prototype/containment.mjs","prototype/outpost-fixtures.mjs","prototype/environment-prop-art-v166.mjs"].map(p=>[p,sha(readFileSync(root+p))])),
 sourcePngs:ids.map(id=>({id,path:"assets/"+INDIVIDUAL_SPRITES[id].src.pathname.split("/assets/")[1],sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),
 checks,interactions,shutterLandmarks:landmarks,cacheTransitions,historicalParity:parity,totals:{scenes:checks.length,interactionCheckpoints:interactions.length,pixelParityComparisons:parity.length,stationaryCacheTransitions:cacheTransitions.length},files,
 proofHashes:Object.fromEntries(files.map(file=>[file,sha(readFileSync(out+file))])),alphaProbe:"freight-alpha-native-probe.json",
 limitations:["Scenes use genuine mission plans and interaction functions with positions staged for inspection; no browser, touch or phone validation is claimed.","Containment uses normal movement and existing interactions. The specimen and all capture rules are unchanged.","Two stable Bishop-copy fixtures inspect freight depth, not combat or difficulty balance.","The true oblique terrain path keeps the existing direct-render guard; cached topdown parity and a separate identity-matrix unit harness check the cache key transition.","Historical comparison uses the V165 view pass and historical containment/fixtures modules; other unchanged helpers remain current. It is not a full historical client comparison.","PNG ratios are preserved. Anchors are measured 2D references; neither photographic 1:1 fidelity nor exact camera calibration is certified."]};
writeFileSync(out+"environment-props-runtime-review.json",JSON.stringify(report,null,2)+"\n");console.log(JSON.stringify({totals:report.totals,files,report:"docs/art/v166/environment-props-runtime-review.json"},null,2));
