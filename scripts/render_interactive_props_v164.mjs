// Native evidence for the actual mission draw pass and existing interactions.
// Usage: node scripts/render_interactive_props_v164.mjs [output-directory]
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
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v164/")+"/";
const V163_BASELINE="eb86d7f5a494b55cf3ef288bfe9c80b32eb58b48";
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
const {create,step,interactCache,sceneOf,clearLine,canExtract,fits}=await mod("core.mjs");
const {serializeRun}=await mod("save.mjs");
const {groundScale,setContextProjection,depthSorted}=await mod("mission-projection.mjs");
const {grilleDe}=await mod("grille-v144.mjs");
const {individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {dessinerTerrain}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers}=await mod("quartiers-v144.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {loadHangarSprites,drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest}=await mod("hangar-art.mjs");
const {drawInteractivePropLabel,interactivePropId}=await mod("interactive-prop-art-v164.mjs");
const {loadOutpostFixtures,drawOutpostFixtures,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs");
const {extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const {drawEvolutionProjectile}=await mod("ordnance-art.mjs");
const {drawUtilityEffect}=await mod("utility-art.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs");
const subjects=["prop_colony_relay","prop_archive_case"],states=["standby","online","sealed","open"];
const ids=states.map((s,i)=>interactivePropId(subjects[i<2?0:1],s)),resources={};
for(const id of [...ids,"fr_bishop_copy__three_quarter_east"]){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");resources[id]=loadIndividualSprite(id);
}
const hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),marineSprites=loadMarineSprites();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must be decoded");
async function baselineModule(name){
  const source=execFileSync("git",["show",V163_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const historicalHangar=await baselineModule("hangar-art.mjs");
const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),oldViewSource=execFileSync("git",["show",V163_BASELINE+":prototype/view.mjs"],{cwd:root,encoding:"utf8"});
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],methods=["drawImage","fillText"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,
          pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
      }else if(args[0]==="BALISE")calls.push({op:name,args,matrix});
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
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:cache,hangarSprites,outpostFixtures,serviceStructures,marineSprites,
    warriorRemainsSprites:{},outpostContacts:{},medicalSprites:{},lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay:historical?historicalHangar.drawRelay:drawRelay,
    drawArchive:historical?historicalHangar.drawArchive:drawArchive,drawInteractivePropLabel,
    drawEvolutionChest,drawOutpostFixtures,drawFloorZones,drawServiceStructures,drawFieldCase,drawEvolutionProjectile,drawUtilityEffect,
    drawFranchiseEnemy:(context,e,...args)=>{
      const pivot=point(context.getTransform(),e.x,e.y),calls=traces.get(context);calls?.push({op:"enemy-start",id:e.id,type:e.type,pivot});
      const result=drawFranchiseEnemy(context,e,...args);calls?.push({op:"enemy-end",id:e.id,type:e.type,pivot});return result;
    },drawLot3Pnj,drawLot4Poste,drawMarine,drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg"])scope[name]=noop;
  return vm.runInNewContext(source.slice(start,end)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
const W=900,H=480,checks=[],parity=[],interactions=[],files=[];
async function render(s,{cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)}),source=viewSource}={}){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);ctx.shadowColor="transparent";
  for(let i=0;i<8;i++){missionPass(ctx,s,cache,source);await decoded();if(s.viewProjection==="topdown"?cache.stats.hits>0:i>=1)break;}
  const proof=trace(ctx,()=>missionPass(ctx,s,cache,source));assert.equal(serializeRun(s),before);
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}
const authoredCalls=proof=>proof.calls.filter(c=>ids.includes(c.id));
function staged(s,focus){
  s.viewProjection="three-quarter";Object.assign(s.p,{x:focus.x+104,y:focus.y+80});
  assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r),"camera/player fixture stands on actual walkable ground");
  const def=ROSTER_BY_ID.fr_bishop_copy;
  s.enemies=[{id:164002,type:"fr_bishop_copy",x:focus.x+14,y:focus.y+18,r:def.r,hp:def.hp,rTicks:0,rWindup:0},
    {id:164001,type:"fr_bishop_copy",x:focus.x-14,y:focus.y-18,r:def.r,hp:def.hp,rTicks:0,rWindup:0}];
  for(const e of s.enemies)assert.ok(fits(s.grid,e.x,e.y,e.r),"depth fixtures stand on actual walkable ground");
  return s;
}
function verify(scene,s,subject,state,focus,name){
  const {calls,result:camera}=scene.proof,id=interactivePropId(subject,state),entry=INDIVIDUAL_SPRITES[id];
  const expected={x:focus.x-camera.ox,y:(focus.y-camera.oy)*camera.sy};
  const bodies=authoredCalls(scene.proof),matches=bodies.filter(b=>b.id===id&&Math.hypot(b.pivot.x-expected.x,b.pivot.y-expected.y)<.002);
  assert.equal(matches.length,1,"one state image at the unchanged interaction point");const body=matches[0];
  close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  close(body.destination[2],entry.drawWidth);close(body.destination[3],entry.drawWidth*entry.dimensions[1]/entry.dimensions[0]);
  const rear=calls.find(c=>c.op==="enemy-end"&&c.id===164001),front=calls.find(c=>c.op==="enemy-start"&&c.id===164002);
  assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));
  const label=calls.find(c=>c.op==="fillText"&&c.args[0]==="BALISE");let labelGap=null;
  if(s.missionId==="mission_hangar_patrol"){
    assert.ok(label);close(label.matrix.a,1);close(label.matrix.d,1);assert.ok(calls.indexOf(label)>calls.indexOf(front));
    const silhouetteTop=point(body.matrix,body.destination[0],body.destination[1]+body.destination[3]*entry.alphaBounds32[1]/entry.dimensions[1]).y;
    const backingBottom=point(label.matrix,0,label.args[2]+3).y;labelGap=silhouetteTop-backingBottom;close(labelGap,8);
    assert.equal(bodies.some(b=>b.id.startsWith("prop_archive_case")),false,"patrol keeps its existing no-cache rendering branch");
  }else assert.equal(label,undefined);
  const record={name,mission:s.missionId,seed:7,projection:s.viewProjection,state,sourceId:id,body,
    camera,focus:{x:focus.x,y:focus.y},order:["rear actor","prop","front actor",...(label?["BALISE label"]:[])],
    label:label??null,labelGap,stateUnchangedDuringRender:true,aspectPreserved:true,cacheStats:{...scene.cache.stats}};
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
    const a=await render(s,{source:oldViewSource}),b=await render(s);assert.ok(Buffer.from(a.pixels()).equals(Buffer.from(b.pixels())),name+" "+mode+" must match V163 pixels");
    assert.equal(authoredCalls(b.proof).length,0);parity.push({name,mission:s.missionId,mode,projection:s.viewProjection,pixelsIdentical:true,sha256:sha(b.pixels())});
  });}
  const pendingFrame=await withAvailability("pending",()=>render(s)),loadedFrame=await render(s,{cache:pendingFrame.cache});
  assert.deepEqual({...pendingFrame.proof.result},{...loadedFrame.proof.result});assert.equal(authoredCalls(pendingFrame.proof).length,0);assert.ok(authoredCalls(loadedFrame.proof).length>0);
  assert.notEqual(sha(pendingFrame.pixels()),sha(loadedFrame.pixels()));
  const stationaryLoad={name,cameraUnchanged:true,pendingAuthored:0,loadedAuthored:authoredCalls(loadedFrame.proof).length};
  s.viewProjection="topdown";const a=await render(s,{source:oldViewSource}),b=await render(s);
  assert.ok(Buffer.from(a.pixels()).equals(Buffer.from(b.pixels())),name+" topdown must match V163 pixels");assert.equal(authoredCalls(b.proof).length,0);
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
const placement=[];
for(const mission of ["mission_extract","mission_salvage","mission_hangar_patrol"]){
  console.log("Rendering interactive props "+mission+" seed7");
  const isPatrol=mission==="mission_hangar_patrol",output=board("V164 · "+mission,isPatrol?2:4);
  const relayState=create(7,"weapon_m41a",mission),relay=relayState.terminal;
  const off=structuredClone(relayState);staged(off,relay);const offScene=await render(off),offCheck=verify(offScene,off,subjects[0],"standby",relay,mission+"-standby");
  Object.assign(relayState.p,{x:relay.x,y:relay.y+20});assert.ok(clearLine(relayState.grid,relayState.p,relay));
  step(relayState,{interact:true});assert.equal(relayState.terminal.activated,true);
  interactions.push({mission,action:"step({interact:true})",terminalActivated:true,tick:relayState.tick,originalCoordinatesPreserved:relay.x===off.terminal.x&&relay.y===off.terminal.y});
  staged(relayState,relay);const onScene=await render(relayState),onCheck=verify(onScene,relayState,subjects[0],"online",relay,mission+"-online");
  close(offCheck.body.pivot.x,onCheck.body.pivot.x);close(offCheck.body.pivot.y,onCheck.body.pivot.y);
  panel(output,0,offScene,offCheck,"Relais en veille · arrière < volume < avant");panel(output,1,onScene,onCheck,"Après interaction · relais actif · même appui");
  onCheck.stationaryLoad=await historicalParity(relayState,mission+"-relay");
  if(!isPatrol){
    const archiveState=create(7,"weapon_m41a",mission),cache=archiveState.cacheTerminals[0];
    const sealed=structuredClone(archiveState);staged(sealed,cache);const sealedScene=await render(sealed),sealedCheck=verify(sealedScene,sealed,subjects[1],"sealed",cache,mission+"-sealed");
    Object.assign(archiveState.p,{x:cache.x,y:cache.y+20});assert.equal(interactCache(archiveState),true);assert.equal(cache.claimed,true);
    interactions.push({mission,action:"interactCache(run)",cacheId:cache.id,claimed:true,alarmRaised:archiveState.alarmUntil>archiveState.tick,originalCoordinatesPreserved:cache.x===sealed.cacheTerminals[0].x&&cache.y===sealed.cacheTerminals[0].y});
    staged(archiveState,cache);const openScene=await render(archiveState),openCheck=verify(openScene,archiveState,subjects[1],"open",cache,mission+"-open");
    panel(output,2,sealedScene,sealedCheck,"Archive scellée · état historique non réclamé");panel(output,3,openScene,openCheck,"Après interaction · coque et appuis réalignés, couvercle levé");
    const contacts=[];
    for(const [record,points]of [[sealedCheck,[[250,1189],[925,1189]]],[openCheck,[[250,1173],[925,1174]]]]){
      const body=record.body,[x,y,w,h]=body.destination,e=INDIVIDUAL_SPRITES[record.sourceId];
      contacts.push(points.map(([px,py])=>point(body.matrix,x+w*px/e.dimensions[0],y+h*py/e.dimensions[1])));
    }
    const deltas=contacts[0].map((p,i)=>({x:contacts[1][i].x-p.x,y:contacts[1][i].y-p.y}));
    for(const d of deltas){close(d.x,0,.1);close(d.y,0,.1);}
    placement.push({mission,meaning:"Measured front shell contacts, excluding the hanging latches; visual 2D marks with a few source pixels of uncertainty.",contacts,deltas,toleranceGamePx:.1,preservedBaseScale:true,pixelIdenticalBodiesClaimed:false});
    openCheck.stationaryLoad=await historicalParity(archiveState,mission+"-archive");
  }
  const filename="interactive-props-"+mission.replace("mission_","")+".png";writeFileSync(out+filename,output.canvas.toBuffer("image/png"));files.push(filename);
  for(const check of checks.filter(c=>c.mission===mission))check.file=filename;
}
const report={schemaVersion:1,version:"V164",renderer:"@napi-rs/canvas, actual view.mjs mission pass",baselineCommit:V163_BASELINE,
  sourceHashes:Object.fromEntries(["prototype/view.mjs","prototype/hangar-art.mjs","prototype/interactive-prop-art-v164.mjs"].map(p=>[p,sha(readFileSync(root+p))])),
  sourcePngs:ids.map(id=>({id,path:"assets/"+INDIVIDUAL_SPRITES[id].src.pathname.split("/assets/")[1],sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),
  checks,interactions,placement,historicalParity:parity,totals:{scenes:checks.length,interactions:interactions.length,pixelParityComparisons:parity.length},
  files:files.map(name=>({path:name,sha256:sha(readFileSync(out+name))})),
  limitations:["Scenes use genuine mission plans and interaction functions, with player/actor positions staged for inspection.",
    "The normal generated hostiles are replaced by two stable Bishop-copy fixtures after the interaction, solely for depth inspection.",
    "No live browser, touch input, HUD DOM or phone test is claimed.","The ORI images are static state illustrations, not animation or measured 3D geometry."]};
writeFileSync(out+"interactive-props-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({scenes:checks.length,interactions:interactions.length,pixelParityComparisons:parity.length,files,report:out+"interactive-props-runtime-review.json"}));
