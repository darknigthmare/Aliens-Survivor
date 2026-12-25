// Native evidence for the actual mission draw pass and existing interactions.
// Usage: node scripts/render_interactive_props_v165.mjs [output-directory]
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
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v165/")+"/";
const V164_BASELINE="607a8c64649855f79eeccdd66ef9d6f4439d8c60";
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
const {loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj}=await mod("contenu-lot3-v142.mjs");
const {drawLot4Poste}=await mod("contenu-lot4-v143.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,step,addEnemy,openSurvivalChest,cancelChestChoice,choose,sceneOf,clearLine,canExtract,fits}=await mod("core.mjs");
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
const {loadOutpostFixtures,drawOutpostFixtures,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs");
const {extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,loadFieldCaseArt,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const {drawEvolutionProjectile}=await mod("ordnance-art.mjs");
const {drawUtilityEffect}=await mod("utility-art.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs");
const {planOfSector}=await mod("film-sectors.mjs");
const {SECTOR_MODULES}=await mod("survival-sector.mjs");
const subjects=["prop_evolution_chest","prop_field_case"],states=["closed","open","closed","open"];
const ids=states.map((s,i)=>equipmentPropId(subjects[i<2?0:1],s)),resources={};
for(const id of [...ids,"fr_bishop_copy__three_quarter_east"]){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");resources[id]=loadIndividualSprite(id);
}
const medicalSprites=loadFieldCaseArt(),hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),marineSprites=loadMarineSprites();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must be decoded");
async function baselineModule(name){
  const source=execFileSync("git",["show",V164_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const historicalHangar=await baselineModule("hangar-art.mjs"),historicalMedical=await baselineModule("field-case.mjs");
const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),oldViewSource=execFileSync("git",["show",V164_BASELINE+":prototype/view.mjs"],{cwd:root,encoding:"utf8"});
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],methods=["drawImage","fillText","fillRect","arc"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,
          pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
      }else if(name==="fillText"&&args[0]==="BOSS")calls.push({op:name,args,matrix});
      else if(name==="fillRect"&&args[3]===3&&["#112527","#99efda"].includes(this.fillStyle))calls.push({op:"treatment-gauge",args,matrix,color:this.fillStyle});
      else if(name==="arc"&&args[2]===48)calls.push({op:"medical-reach",args,matrix});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}return {calls,result};
}
function missionPass(ctx,s,cache,source=viewSource){
  const start=source.indexOf("  const {COLS,ROWS}=grilleDe(s)"),end=source.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",start);
  assert.ok(start>=0&&end>start,"the actual view pass boundaries must remain available");
  const noop=()=>{},patrol=s.missionId==="mission_hangar_patrol",historical=source===oldViewSource;
  const scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:patrol,patrol,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,planOfSector,SECTOR_MODULES,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:cache,hangarSprites,outpostFixtures,serviceStructures,marineSprites,
    warriorRemainsSprites:{},acidSprites:{},outpostContacts:{},medicalSprites,lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay:historical?historicalHangar.drawRelay:drawRelay,
    drawArchive:historical?historicalHangar.drawArchive:drawArchive,drawInteractivePropLabel,drawEquipmentPropLabel,
    drawEvolutionChest:historical?historicalHangar.drawEvolutionChest:drawEvolutionChest,drawOutpostFixtures,drawFloorZones,drawServiceStructures,drawFieldCase:historical?historicalMedical.drawFieldCase:drawFieldCase,drawEvolutionProjectile,drawUtilityEffect,
    drawFranchiseEnemy:(context,e,...args)=>{
      const pivot=point(context.getTransform(),e.x,e.y),calls=traces.get(context);calls?.push({op:"enemy-start",id:e.id,type:e.type,pivot});
      const result=drawFranchiseEnemy(context,e,...args);calls?.push({op:"enemy-end",id:e.id,type:e.type,pivot});return result;
    },drawLot3Pnj,drawLot4Poste,drawMarine,drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg"])scope[name]=noop;
  const helperStart=source.indexOf("function drawIndustrialCrate("),helperEnd=source.indexOf("\nfunction drawChamber(",helperStart);
  assert.ok(helperStart>=0&&helperEnd>helperStart);
  return vm.runInNewContext(source.slice(helperStart,helperEnd)+"\n"+source.slice(start,end)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
const W=900,H=480,checks=[],parity=[],interactions=[],files=[];
async function render(s,{cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)}),source=viewSource}={}){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);ctx.shadowColor="transparent";
  for(let i=0;i<8;i++){missionPass(ctx,s,cache,source);await decoded();if(s.viewProjection==="topdown"?cache.stats.hits>0:i>=1)break;}
  const proof=trace(ctx,()=>missionPass(ctx,s,cache,source));assert.equal(serializeRun(s),before);
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}
const authoredCalls=proof=>proof.calls.filter(c=>ids.includes(c.id));
function staged(s,focus,medical=false){
  s.viewProjection="three-quarter";Object.assign(s.p,{x:focus.x+(medical?40:104),y:focus.y+(medical?12:80)});
  assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r),"camera/player fixture stands on actual walkable ground");
  const def=ROSTER_BY_ID.fr_bishop_copy;
  s.enemies=[{id:165002,type:"fr_bishop_copy",x:focus.x+26,y:focus.y+18,r:def.r,hp:def.hp,rTicks:0,rWindup:0},
    {id:165001,type:"fr_bishop_copy",x:focus.x-26,y:focus.y-18,r:def.r,hp:def.hp,rTicks:0,rWindup:0}];
  for(const e of s.enemies)assert.ok(fits(s.grid,e.x,e.y,e.r),"depth fixtures stand on actual walkable ground");
  return s;
}
function verify(scene,s,subject,state,focus,name){
  const {calls,result:camera}=scene.proof,id=equipmentPropId(subject,state),entry=INDIVIDUAL_SPRITES[id];
  const expected={x:focus.x-camera.ox,y:(focus.y-camera.oy)*camera.sy};
  const bodies=authoredCalls(scene.proof),matches=bodies.filter(b=>b.id===id&&Math.hypot(b.pivot.x-expected.x,b.pivot.y-expected.y)<.002);
  assert.equal(matches.length,1,"one state image at the unchanged interaction point");const body=matches[0];
  close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  close(body.destination[2],entry.drawWidth);close(body.destination[3],entry.drawWidth*entry.dimensions[1]/entry.dimensions[0]);
  const rear=calls.find(c=>c.op==="enemy-end"&&c.id===165001),front=calls.find(c=>c.op==="enemy-start"&&c.id===165002);
  assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));
  const label=calls.find(c=>c.op==="fillText"&&c.args[0]==="BOSS");let labelGap=null;
  if(subject===subjects[0]){
    assert.ok(label);close(label.matrix.a,1);close(label.matrix.d,1);assert.ok(calls.indexOf(label)>calls.indexOf(front));
    const silhouetteTop=point(body.matrix,body.destination[0],body.destination[1]+body.destination[3]*entry.alphaBounds32[1]/entry.dimensions[1]).y;
    const backingBottom=point(label.matrix,0,label.args[2]+3).y;labelGap=silhouetteTop-backingBottom;close(labelGap,8);
  }else assert.equal(label,undefined);
  const gauges=calls.filter(c=>c.op==="treatment-gauge"),reach=calls.find(c=>c.op==="medical-reach");
  if(subject===subjects[1]){
    if(s.fieldCase.reserve){assert.ok(reach);close(reach.matrix.d,camera.sy);}
    if(s.fieldCase.site.progress){assert.equal(gauges.length,2);for(const g of gauges){close(g.matrix.a,1);close(g.matrix.d,1);assert.ok(calls.indexOf(g)>calls.indexOf(front));close(g.args[3],3);}}
  }
  const record={name,mission:s.missionId,seed:7,projection:s.viewProjection,state,sourceId:id,body,
    camera,focus:{x:focus.x,y:focus.y},order:["rear actor","prop","front actor",...(label?["BOSS label"]:[]),...(gauges.length?["treatment gauge"]:[])],
    label:label??null,labelGap,treatmentGauge:gauges,medicalReach:reach??null,stateUnchangedDuringRender:true,aspectPreserved:true,cacheStats:{...scene.cache.stats}};
  checks.push(record);return record;
}
async function withAvailability(mode,paint){
  const records=ids.map(id=>{const r=resources[id],saved={r,image:r.image,failed:r.failed,anchorX:r.entry.anchor[0]};
    if(mode==="pending")r.image={complete:false,naturalWidth:0,naturalHeight:0};
    if(mode==="failed")r.failed=true;if(mode==="invalid")r.entry.anchor[0]=NaN;return saved;});
  try{return await paint();}finally{for(const a of records){a.r.image=a.image;a.r.failed=a.failed;a.r.entry.anchor[0]=a.anchorX;}}
}
async function historicalParity(s,name){
  for(const mode of ["pending","failed","invalid"]){await withAvailability(mode,async()=>{
    const a=await render(s,{source:oldViewSource}),b=await render(s);assert.ok(Buffer.from(a.pixels()).equals(Buffer.from(b.pixels())),name+" "+mode+" must match V164 pixels");
    assert.equal(authoredCalls(b.proof).length,0);parity.push({name,mission:s.missionId,mode,projection:s.viewProjection,pixelsIdentical:true,sha256:sha(b.pixels())});
  });}
  const pendingFrame=await withAvailability("pending",()=>render(s)),loadedFrame=await render(s,{cache:pendingFrame.cache});
  assert.deepEqual({...pendingFrame.proof.result},{...loadedFrame.proof.result});assert.equal(authoredCalls(pendingFrame.proof).length,0);assert.ok(authoredCalls(loadedFrame.proof).length>0);
  assert.notEqual(sha(pendingFrame.pixels()),sha(loadedFrame.pixels()));
  const stationaryLoad={name,cameraUnchanged:true,pendingAuthored:0,loadedAuthored:authoredCalls(loadedFrame.proof).length};
  s.viewProjection="topdown";const a=await render(s,{source:oldViewSource}),b=await render(s);
  assert.ok(Buffer.from(a.pixels()).equals(Buffer.from(b.pixels())),name+" topdown must match V164 pixels");assert.equal(authoredCalls(b.proof).length,0);
  assert.ok(b.cache.stats.builds>0&&b.cache.stats.hits>0);parity.push({name,mission:s.missionId,mode:"ready",projection:"topdown",pixelsIdentical:true,sha256:sha(b.pixels())});
  s.viewProjection="three-quarter";return stationaryLoad;
}
function board(title,count){
  const canvas=createCanvas(1236,110+count*400),ctx=canvas.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText(title,24,38);
  ctx.fillStyle="#adc2b9";ctx.font="16px sans-serif";ctx.fillText("Vraie passe de mission, graine 7 ; états issus des interactions ; acteurs placés pour contrôle de profondeur.",24,68);
  ctx.fillText("Canvas natif · caméra 35° · scène à gauche, détail ×2 à droite · pas de validation navigateur/mobile.",24,92);return {canvas,ctx};
}
function panel(board,index,scene,record,label){
  const {ctx}=board,y=110+index*400;ctx.fillStyle="#e4eee6";ctx.font="bold 18px sans-serif";ctx.fillText(label,24,y+24);
  ctx.drawImage(scene.canvas,24,y+40,660,352);const focus=record.body.pivot;
  const crop={x:Math.round(focus.x-130),y:Math.round(focus.y-120),w:260,h:176};
  ctx.drawImage(scene.canvas,crop.x,crop.y,crop.w,crop.h,696,y+40,520,352);
  ctx.strokeStyle="#58766c";ctx.strokeRect(696,y+40,520,352);return crop;
}

const placements=JSON.parse(readFileSync(root+"docs/art/v165/prop-placements.json","utf8"));
const pairChecks=[],previewChecks=[];let pendingPreviewRun;
function quiet(mission){const s=create(7,"weapon_m41a",mission);s.nextSpawn=1e9;return s;}
function droppedChest(mission){
  const s=quiet(mission),enemy=addEnemy(s,"elite",s.p.x+100,s.p.y);
  assert.ok(enemy,"the existing elite can be staged on actual walkable terrain");
  // Only the fixture's health/speed are reduced. The live weapon hit, kill and
  // existing boss-chest drop path still create the chest and its coordinates.
  enemy.hp=1;enemy.speed=0;
  let ticks=0;while(!s.chests.length&&ticks++<150)step(s);
  assert.equal(s.chests.length,1);assert.equal(s.chests[0].kind,"boss");
  interactions.push({mission,action:"existing addEnemy elite fixture, real step weapon hit and kill/drop",fixtureHp:1,fixtureSpeed:0,elapsedTicks:ticks,chest:{...s.chests[0]}});
  s.bullets=[];s.drops=[];s.enemies=[];return s;
}
function verifyPair(subject,a,b){
  const entries=placements.entries.filter(e=>e.subjectId===subject),contacts=[];
  for(const [record,entry]of [[a,entries[0]],[b,entries[1]]]){
    const body=record.body,[x,y,w,h]=body.destination;
    contacts.push(entry.frontShellContactsPx.map(([px,py])=>point(body.matrix,x+w*px/entry.dimensions[0],y+h*py/entry.dimensions[1])));
  }
  const tolerance=placements.pairs.find(p=>p.subjectId===subject).maximumAllowedContactDriftGamePx;
  const deltas=contacts[0].map((p,i)=>({x:contacts[1][i].x-p.x,y:contacts[1][i].y-p.y}));
  for(const d of deltas){close(d.x,0,tolerance);close(d.y,0,tolerance);}
  pairChecks.push({subjectId:subject,mission:a.mission,contacts,deltas,toleranceGamePx:tolerance,uniformScalingOnly:true,pixelIdenticalBodiesClaimed:false});
}
for(const mission of ["mission_extract","mission_salvage","mission_survival"]){
  console.log("Rendering V165 props "+mission+" seed7");
  const output=board("V165 · "+mission,4),chestRun=droppedChest(mission),focus={x:chestRun.chests[0].x,y:chestRun.chests[0].y};
  const closed=structuredClone(chestRun);staged(closed,focus);
  const closedScene=await render(closed),closedCheck=verify(closedScene,closed,subjects[0],"closed",focus,mission+"-chest-closed");
  Object.assign(chestRun.p,focus);chestRun.p.rank=8;assert.ok(openSurvivalChest(chestRun,0));
  assert.equal(chestRun.pendingChest.type,"complete");assert.equal(chestRun.chests.length,0);
  interactions.push({mission,action:"openSurvivalChest",state:chestRun.state,pendingChest:{...chestRun.pendingChest},looseChests:0});
  if(!pendingPreviewRun)pendingPreviewRun=structuredClone(chestRun);
  const opened=structuredClone(chestRun);staged(opened,focus);
  const openScene=await render(opened),openCheck=verify(openScene,opened,subjects[0],"open",focus,mission+"-chest-open");
  panel(output,0,closedScene,closedCheck,"Coffre réellement largué · fermé · arrière < volume < avant");
  panel(output,1,openScene,openCheck,"Choix en cours · pendingChest ouvert · aperçu du choix vérifié séparément");
  verifyPair(subjects[0],closedCheck,openCheck);
  closedCheck.stationaryLoad=await historicalParity(closed,mission+"-chest-closed");
  openCheck.stationaryLoad=await historicalParity(opened,mission+"-chest-open");
  assert.ok(cancelChestChoice(chestRun));assert.equal(chestRun.chests.length,1);assert.equal(chestRun.pendingChest,null);
  assert.ok(openSurvivalChest(chestRun,0));assert.ok(choose(chestRun,chestRun.offers[0]));assert.equal(chestRun.pendingChest,null);assert.equal(chestRun.chests.length,0);
  interactions.push({mission,action:"cancel, reopen and choose actual reward",looseChests:0,pendingChest:null,state:chestRun.state});

  const medicalRun=quiet(mission);medicalRun.p.hp-=8;step(medicalRun,{medical:true});assert.ok(medicalRun.fieldCase.site);
  const site={x:medicalRun.fieldCase.site.x,y:medicalRun.fieldCase.site.y},first=structuredClone(medicalRun);staged(first,site,true);
  const firstScene=await render(first),firstCheck=verify(firstScene,first,subjects[1],"closed",site,mission+"-case-closed");
  while(medicalRun.tick-medicalRun.fieldCase.site.openedAt<18)step(medicalRun);
  const active=structuredClone(medicalRun);staged(active,site,true);
  const activeScene=await render(active),activeCheck=verify(activeScene,active,subjects[1],"open",site,mission+"-case-open");
  panel(output,2,firstScene,firstCheck,"Mallette posée · état fermé avant18ticks · portée au sol");
  panel(output,3,activeScene,activeCheck,"Après18ticks · ouverte · soin réel et jauge hors silhouette");
  verifyPair(subjects[1],firstCheck,activeCheck);
  firstCheck.stationaryLoad=await historicalParity(first,mission+"-case-closed");
  activeCheck.stationaryLoad=await historicalParity(active,mission+"-case-open");
  const hp=medicalRun.p.hp;while(medicalRun.fieldCase.reserve===24)step(medicalRun);
  assert.equal(medicalRun.p.hp,hp+4);assert.equal(medicalRun.fieldCase.reserve,20);
  medicalRun.fieldCase.reserve=1;medicalRun.fieldCase.site.progress=59;step(medicalRun);assert.equal(medicalRun.fieldCase.reserve,0);
  step(medicalRun,{medical:true});assert.equal(medicalRun.fieldCase.site,null);
  interactions.push({mission,action:"step medical; age18; one full treatment; staged last dose; retrieval",treatmentHealed:4,reserveAfterTreatment:20,exhaustedReserve:0,retrievedSite:null});
  const filename="interactive-props-"+mission.replace("mission_","")+".png";
  writeFileSync(out+filename,output.canvas.toBuffer("image/png"));files.push(filename);
  for(const check of checks.filter(c=>c.mission===mission))check.file=filename;
}

// Render the actual canvas used by the DOM preview at its CSS desktop/mobile
// sizes. This proves readiness/state gating and pixels, not browser layout.
const preview=createCanvas(192,160);preview.hidden=true;
const previewState=structuredClone(pendingPreviewRun),previewBefore=serializeRun(previewState);
await withAvailability("pending",async()=>{assert.equal(updateEvolutionChestPreview(preview,previewState),null);assert.equal(preview.hidden,true);previewChecks.push({condition:"real pending, resource pending",hidden:true});});
assert.ok(updateEvolutionChestPreview(preview,previewState));assert.equal(preview.hidden,false);assert.equal(serializeRun(previewState),previewBefore);
previewChecks.push({condition:"same pending after resource becomes ready",hidden:false,sourceId:equipmentPropId(subjects[0],"open"),stateUnchanged:true});
const previewBoard=createCanvas(620,240),previewCtx=previewBoard.getContext("2d");previewCtx.fillStyle="#101b19";previewCtx.fillRect(0,0,620,240);
previewCtx.fillStyle="#dcebe1";previewCtx.font="bold 22px sans-serif";previewCtx.fillText("Coffre ouvert · aperçu réel du choix",20,32);
previewCtx.font="15px sans-serif";previewCtx.fillText("Canvas du helper · tailles CSS96×80 et72×60 · sans nouveau bouton",20,60);
previewCtx.drawImage(preview,80,95,96,80);previewCtx.drawImage(preview,330,105,72,60);
previewCtx.fillText("96×80",98,201);previewCtx.fillText("72×60",337,201);
writeFileSync(out+"interactive-props-choice-preview.png",previewBoard.toBuffer("image/png"));files.push("interactive-props-choice-preview.png");
await withAvailability("failed",async()=>{assert.equal(updateEvolutionChestPreview(preview,previewState),null);assert.equal(preview.hidden,true);previewChecks.push({condition:"resource failed",hidden:true});});
assert.ok(cancelChestChoice(previewState));assert.equal(updateEvolutionChestPreview(preview,previewState),null);assert.equal(preview.hidden,true);previewChecks.push({condition:"cancelled choice",hidden:true});
previewState.state="upgrade";assert.equal(updateEvolutionChestPreview(preview,previewState),null);assert.equal(preview.hidden,true);previewChecks.push({condition:"upgrade without pending chest",hidden:true});

// Reproduce the accepted placement board from repository exports, not scratch
// image-generation paths. Alpha is left unchanged throughout.
const placementCanvas=createCanvas(1100,850),pc=placementCanvas.getContext("2d");pc.fillStyle="#19292e";pc.fillRect(0,0,1100,850);
pc.fillStyle="#e3edeb";pc.font="bold 23px sans-serif";pc.fillText("V165 — paires d’états, appuis et alpha réels",24,34);pc.font="15px sans-serif";pc.fillText("PNG inchangés · placement 2D mesuré · échelle uniforme par état · détail ×6, pas une calibration 3D.",24,61);
for(const [row,subject]of subjects.entries())for(const [col,e]of placements.entries.filter(e=>e.subjectId===subject).entries()){
  const y=380+row*380,x=280+col*530,im=resources[e.id].image,scale=e.drawWidth/e.dimensions[0]*6;
  pc.fillStyle="#d9e8e4";pc.font="bold 18px sans-serif";pc.fillText((row?"Mallette":"Coffre")+" "+(col?"ouvert(e)":"fermé(e)"),x-210,y-285);
  pc.strokeStyle="#4d676d";pc.lineWidth=1;pc.beginPath();pc.moveTo(x-180,y);pc.lineTo(x+190,y);pc.moveTo(x,y-245);pc.lineTo(x,y+60);pc.stroke();
  pc.drawImage(im,x-e.anchorPx[0]*scale,y-e.anchorPx[1]*scale,im.naturalWidth*scale,im.naturalHeight*scale);
  pc.strokeStyle="#f8d78e";pc.lineWidth=2;pc.beginPath();pc.moveTo(x-5,y);pc.lineTo(x+5,y);pc.moveTo(x,y-5);pc.lineTo(x,y+5);pc.stroke();
  pc.fillStyle="#87e4c4";for(const p of e.frontShellContactsPx){pc.beginPath();pc.arc(x+(p[0]-e.anchorPx[0])*scale,y+(p[1]-e.anchorPx[1])*scale,3,0,2*Math.PI);pc.fill();}
  pc.font="14px sans-serif";pc.fillStyle="#c2d5d0";pc.fillText("Origine or ; contacts coque verts (hors loquets / poignée)",x-210,y+78);
}
writeFileSync(out+"placement-pairs.png",placementCanvas.toBuffer("image/png"));files.push("placement-pairs.png");

const alphaCanvas=createCanvas(1140,650),ac=alphaCanvas.getContext("2d"),medicalImage=resources[equipmentPropId(subjects[1],"closed")].image;
ac.fillStyle="#18252b";ac.fillRect(0,0,1140,650);ac.fillStyle="#e2eceb";ac.font="bold 22px sans-serif";ac.fillText("V165 — mallette inchangée, alpha composé par Canvas natif",20,32);
ac.font="15px sans-serif";ac.fillText("Image originale RGBA. Largeur utile 33 px ; aucun détourage ni modification de pixels.",20,59);
const alphaMetrics=[],medicalEntry=INDIVIDUAL_SPRITES[equipmentPropId(subjects[1],"closed")],dw0=medicalEntry.drawWidth,dh0=dw0*1024/1536;
for(const [row,zoom]of [1,8].entries())for(const [col,theme]of ["Damier","Sol clair","Sol sombre"].entries()){
  const px=20+col*374,py=82+row*278,w=354,h=260;
  ac.fillStyle=theme==="Sol sombre"?"#24363b":theme==="Sol clair"?"#aab4b6":"#b0b0b0";ac.fillRect(px,py,w,h);
  if(theme==="Damier"){ac.fillStyle="#e4e4e4";for(let y=0;y<h;y+=18)for(let x=0;x<w;x+=18)if(((x/18+y/18)&1)===0)ac.fillRect(px+x,py+y,Math.min(18,w-x),Math.min(18,h-y));}
  else{ac.strokeStyle=theme==="Sol sombre"?"#36474b":"#8c999d";ac.lineWidth=1;for(let x=0;x<w;x+=56){ac.beginPath();ac.moveTo(px+x,py);ac.lineTo(px+x,py+h);ac.stroke();}for(let y=0;y<h;y+=56){ac.beginPath();ac.moveTo(px,py+y);ac.lineTo(px+w,py+y);ac.stroke();}}
  ac.fillStyle=theme==="Sol sombre"?"#e7eeed":"#152b30";ac.font="bold 15px sans-serif";ac.fillText(theme+" — "+(zoom===1?"taille de jeu":"détail ×8"),px+12,py+23);
  const dw=dw0*zoom,dh=dh0*zoom,dx=px+(w-dw)/2,dy=py+38+(h-38-dh)/2,before=ac.getImageData(px,py,w,h).data;
  ac.drawImage(medicalImage,dx,dy,dw,dh);const after=ac.getImageData(px,py,w,h).data,opaque=[dx+91/1536*dw-1,dy+138/1024*dh-1,dx+1454/1536*dw+1,dy+867/1024*dh+1];let maximum=0,changed=0,samples=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px+x<opaque[0]||px+x>opaque[2]||py+y<opaque[1]||py+y>opaque[3]){
    const i=4*(y*w+x);let d=0;for(let c=0;c<3;c++)d=Math.max(d,Math.abs(after[i+c]-before[i+c]));maximum=Math.max(maximum,d);if(d)changed++;samples++;
  }
  assert.ok(maximum<=1,"no visible exterior halo in the source-over composition");alphaMetrics.push({theme,zoom,drawWidth:dw,drawHeight:dh,exteriorAfterOnePixelPadding:{samples,changedPixels:changed,maxRGBChannelDelta:maximum}});
}
writeFileSync(out+"medical-alpha-native-probe.png",alphaCanvas.toBuffer("image/png"));files.push("medical-alpha-native-probe.png");
writeFileSync(out+"medical-alpha-native-probe.json",JSON.stringify({input:placements.entries.find(e=>e.id===medicalEntry.id).exportPath,sha256:sha(readFileSync(medicalEntry.src)),sourceBytesUnchanged:true,renderer:"@napi-rs/canvas native source-over composition",usefulWidthGamePx:33,alphaMax:254,alphaBounds32:medicalEntry.alphaBounds32,metrics:alphaMetrics,scope:"Background composition probe only; full mission evidence is in interactive-props-runtime-review.json",imageEditingPerformed:false,reproduce:"node scripts/render_interactive_props_v165.mjs [output-directory]"},null,2)+"\n");

const report={schemaVersion:1,version:"V165",renderer:"@napi-rs/canvas, actual view.mjs mission pass",baselineCommit:V164_BASELINE,
  sourceHashes:Object.fromEntries(["prototype/view.mjs","prototype/hangar-art.mjs","prototype/field-case.mjs","prototype/interactive-prop-art-v165.mjs","prototype/index.html","prototype/combat-console.css"].map(p=>[p,sha(readFileSync(root+p))])),
  sourcePngs:ids.map(id=>({id,path:"assets/"+INDIVIDUAL_SPRITES[id].src.pathname.split("/assets/")[1],sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),
  checks,interactions,placement:pairChecks,previewChecks,alphaMetrics,historicalParity:parity,totals:{scenes:checks.length,interactions:interactions.length,pixelParityComparisons:parity.length,previewConditions:previewChecks.length,alphaCompositions:alphaMetrics.length},
  files:files.map(name=>({path:name,sha256:sha(readFileSync(out+name))})),
  limitations:["Scenes use genuine mission plans and interaction functions, with player/actor positions staged for inspection.",
    "A one-HP stationary elite fixture exercises the existing weapon-hit/kill/drop path. It is not a normal difficulty playthrough.",
    "Hostiles are replaced after state transitions by two stable Bishop-copy fixtures solely for depth inspection.",
    "Medical last-dose exhaustion uses a staged reserve/progress fixture; normal complete treatment is also exercised.",
    "The modal preview uses the actual canvas helper at its CSS sizes; no browser DOM layout, touch input or phone test is claimed.",
    "The ORI images are static state illustrations, not a frame-perfect hinge animation or measured 3D geometry.",
    "The medical open pose is slightly more frontal; measured contact drift remains within the root-approved 1.1-game-pixel tolerance."]};
writeFileSync(out+"interactive-props-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({scenes:checks.length,interactions:interactions.length,pixelParityComparisons:parity.length,previewConditions:previewChecks.length,files,report:out+"interactive-props-runtime-review.json"}));
