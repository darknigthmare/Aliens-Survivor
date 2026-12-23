// Native evidence for the actual seed-7 architecture drawing pass, not browser gameplay.
// Usage: node scripts/render_architecture_v163.mjs [output-directory]
// Source modules stay checked out; historical comparisons are pinned to V162.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve,relative} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v163/")+"/";
const V162_BASELINE="87998f5f96b0b1ed9849f9bbd7855f77a2f130ed";

const subjects=["prop_derelict_wall","prop_engineer_pillar","prop_engineer_niche"];
const missions=[{id:"mission_survival_p12",name:"LV-223",slug:"lv223",enemy:"fr_infected_fifield"},
  {id:"mission_survival_c17",name:"Planète 4",slug:"planet4",enemy:"fr_neomorph"},
  {id:"mission_survival_derelict",name:"Derelict",slug:"derelict",enemy:"fr_burster"}];
const sha=value=>createHash("sha256").update(value).digest("hex");
const close=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`);
const samePixels=(a,b,label,width=900)=>{
  if(Buffer.from(a).equals(Buffer.from(b)))return;
  let different=0;const examples=[],bounds=[width,a.length/4/width,0,0];
  for(let i=0;i<Math.min(a.length,b.length);i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3]){
    different++;const x=(i/4)%width,y=Math.floor(i/4/width);bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
    if(examples.length<6)examples.push({x,y,a:Array.from(a.slice(i,i+4)),b:Array.from(b.slice(i,i+4))});
  }
  assert.fail(label+" pixels differ: "+JSON.stringify({sha256:[sha(a),sha(b)],different,bounds,examples}));
};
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
const {create,sceneOf,clearLine,canExtract,restoreGrid,fits}=await mod("core.mjs");
const {serializeRun}=await mod("save.mjs");
const {groundScale,setContextProjection,depthSorted}=await mod("mission-projection.mjs");
const {grilleDe}=await mod("grille-v144.mjs");
const {individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {dessinerTerrain}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,grilleDuPlan}=await mod("quartiers-v144.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {loadHangarSprites,drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest}=await mod("hangar-art.mjs");
const {loadOutpostFixtures,drawOutpostFixtures,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs");
const {extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const {starterWeapon}=await mod("survival.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs");
const {surviePlan}=await mod("quartiers-survies-v144.mjs");
const {derelictPlan}=await mod("quartiers-derelict-v144.mjs");
const {facadesDuPlan,dessinerCaseArt}=await mod("quartiers-art-v144.mjs");
const {drawIndividualWall}=await mod("individual-scenery-v145.mjs");
const {architectureArtwork,architectureGeometry,architectureFaceId,drawArchitectureFace,ARCHITECTURE_FADE_ALPHA}=await mod("architecture-art-v163.mjs");
const resources={};
for(const id of [...subjects,...subjects.map(architectureFaceId),"prop_derelict_floor","prop_engineer_floor",
  "prop_space_jockey__three_quarter_east",...missions.map(m=>m.enemy+"__three_quarter_east")]){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");resources[id]=loadIndividualSprite(id);
}
const hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),marineSprites=loadMarineSprites();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must be decoded");
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],draw=ctx.drawImage;
  ctx.drawImage=function(...args){
    const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
    if(entry){const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},[x,y,w,h]=args.slice(-4);
      calls.push({op:"drawImage",id:entry.id,destination:[x,y,w,h],matrix,alpha:this.globalAlpha,
        pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
    return draw.apply(this,args);
  };
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);ctx.drawImage=draw;}return {calls,result};
}

const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),oldViewSource=execFileSync("git",["show",V162_BASELINE+":prototype/view.mjs"],{cwd:root,encoding:"utf8"});
function missionPass(ctx,s,cache,source=viewSource){
  const start=source.indexOf("  const {COLS,ROWS}=grilleDe(s)"),end=source.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",start);
  assert.ok(start>=0&&end>start,"the actual view pass boundaries must remain available");
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:cache,hangarSprites,outpostFixtures,serviceStructures,marineSprites,
    warriorRemainsSprites:{},outpostContacts:{},medicalSprites:{},lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest,drawOutpostFixtures,drawFloorZones,drawServiceStructures,
    drawFieldCase,drawFranchiseEnemy:(context,e,...args)=>{
      const pivot=point(context.getTransform(),e.x,e.y),calls=traces.get(context);calls?.push({op:"enemy-start",id:e.id,type:e.type,pivot});
      const result=drawFranchiseEnemy(context,e,...args);calls?.push({op:"enemy-end",id:e.id,type:e.type,pivot});return result;
    },drawLot3Pnj,drawLot4Poste,drawMarine,drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg"])scope[name]=noop;
  return vm.runInNewContext(source.slice(start,end)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
function state(mission,openCount=100){
  const s=create(7,starterWeapon(mission),mission,undefined,{quartiersSurvies:true,quartiersDerelict:true,terrain:true}),
    plan=mission==="mission_survival_derelict"?derelictPlan(7):surviePlan(mission,7);
  s.viewProjection="three-quarter";s.quartiers.ouverts=s.quartiers.ouverts.map((_,k)=>k<openCount);
  for(let k=0;k<s.terrain.quartiers.length;k++)s.terrain.quartiers[k].ouvert=k===0||k<=openCount;
  restoreGrid(s);return {s,plan};
}
function placePlayer(s,plan,x,y){
  const floors=[];for(let j=0;j<plan.rows;j++)for(let i=0;i<plan.cols;i++)if(s.grid[j*plan.cols+i]){
    const p={x:(i+.5)*32,y:(j+.5)*32};if(fits(s.grid,p.x,p.y,s.p.r))floors.push(p);}
  floors.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));assert.ok(floors.length);Object.assign(s.p,floors[0]);
}
function normalScenario(mission){
  const {s,plan}=state(mission.id),faces=facadesDuPlan(plan,plan.defs,7),face=faces.find(f=>s.grid[f.index-plan.cols]&&
    f.y>8&&f.y<plan.rows-10&&(mission.slug==="derelict"||f.subject==="prop_engineer_pillar"));assert.ok(face);
  placePlayer(s,plan,(face.x+3.5)*32,face.depth+112);
  const def=ROSTER_BY_ID[mission.enemy],front={id:100001,type:mission.enemy,x:(face.x+.5)*32,y:face.depth+16,r:def.r,hp:def.hp,rTicks:0,rWindup:0},
    rear={...front,id:100002,y:face.depth-48};
  assert.ok(fits(s.grid,front.x,front.y,front.r)&&fits(s.grid,rear.x,rear.y,rear.r),"depth fixtures stand on real walkable ground");
  s.enemies=[front,rear];return {s,plan,face,fixtures:[front,rear]};
}
const W=900,H=520,checks=[],parity=[],files=[];
async function render(s,{cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)}),source=viewSource}={}){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);
  // Native Canvas reports an opaque default shadowColor even with zero blur;
  // use the browser's transparent initial shadow for the unmodified cache gate.
  ctx.shadowColor="transparent";
  // Warm only image decodes; the simulation never advances. Repaint on the same
  // context to exercise the exact stationary-camera cache path.
  for(let i=0;i<8;i++){
    missionPass(ctx,s,cache,source);await decoded();
    if(s.viewProjection==="topdown"?cache.stats.hits>0:i>=1)break;
  }
  const proof=trace(ctx,()=>missionPass(ctx,s,cache,source));assert.equal(serializeRun(s),before);
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}
const facadeCalls=proof=>proof.calls.filter(c=>subjects.some(id=>c.id===architectureFaceId(id)));
function verify(scene,s,face,fixtures=[],name){
  const {proof,cache}=scene,{result:camera,calls}=proof,bodies=facadeCalls(proof),unique=new Set();assert.ok(bodies.length>0);
  for(const b of bodies){close(b.matrix.a,1);close(b.matrix.d,1);close(b.matrix.b,0);close(b.matrix.c,0);
    const key=b.id+":"+b.pivot.x.toFixed(5)+":"+b.pivot.y.toFixed(5);assert.ok(!unique.has(key),"each facade is drawn once");unique.add(key);
    const e=INDIVIDUAL_SPRITES[b.id];close(b.destination[2],e.drawWidth);close(b.destination[3],e.drawWidth*e.dimensions[1]/e.dimensions[0]);}
  let order=null,target=null;
  if(face){
    const expected={x:(face.x+.5)*32-camera.ox,y:(face.depth-camera.oy)*camera.sy};
    target=bodies.find(b=>Math.hypot(b.pivot.x-expected.x,b.pivot.y-expected.y)<.002);assert.ok(target,"focus facade present");
    if(fixtures.length){const rear=calls.find(c=>c.op==="enemy-end"&&c.id===100002),front=calls.find(c=>c.op==="enemy-start"&&c.id===100001);
      assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(target)&&calls.indexOf(target)<calls.indexOf(front));
      order=["rear actor","facade","front actor"];}
  }
  assert.equal(cache.stats.builds,0,"oblique terrain retains the existing direct-render transform gate");
  const record={name,mission:s.missionId,seed:7,projection:s.viewProjection,camera,player:{x:s.p.x,y:s.p.y},
    gridSha256:sha(s.grid),stateUnchanged:true,facades:bodies.length,oneDrawPerSupport:true,order,target,
    actorFixtures:fixtures.map(e=>({id:e.id,type:e.type,x:e.x,y:e.y,r:e.r})),cacheStats:{...cache.stats}};
  checks.push(record);return record;
}
function panel(ctx,scene,x,y,label){ctx.fillStyle="#e4eee6";ctx.font="bold 19px sans-serif";ctx.fillText(label,x,y-13);ctx.drawImage(scene.canvas,x,y);ctx.strokeStyle="#58766c";ctx.strokeRect(x,y,W,H);}
async function withAvailability(mode,paint){
  const old=subjects.map(s=>{const r=resources[architectureFaceId(s)],record={r,image:r.image,failed:r.failed,anchor:r.entry.anchor[0]};
    if(mode==="pending")r.image={complete:false,naturalWidth:0,naturalHeight:0};
    if(mode==="failed")r.failed=true;if(mode==="invalid")r.entry.anchor[0]=NaN;return record;});
  try{return await paint();}finally{for(const r of old){r.r.image=r.image;r.r.failed=r.failed;r.r.entry.anchor[0]=r.anchor;}}
}
for(const mission of missions){
  console.log("Rendering "+mission.id+" seed7");
  const normal=normalScenario(mission),ready=await render(normal.s),normalCheck=verify(ready,normal.s,normal.face,normal.fixtures,mission.slug+"-normal");
  const originalPlayer={x:normal.s.p.x,y:normal.s.p.y};Object.assign(normal.s.p,{x:(normal.face.x+.5)*32,y:normal.face.depth-48});
  normal.s.enemies=[];const cutaway=await render(normal.s),cutawayCheck=verify(cutaway,normal.s,normal.face,[],mission.slug+"-cutaway");
  assert.ok(Math.abs(cutawayCheck.target.alpha-ARCHITECTURE_FADE_ALPHA)<=1/255,"native Canvas may quantize alpha to8bits");Object.assign(normal.s.p,originalPlayer);normal.s.enemies=normal.fixtures;
  const sas=normal.plan.sas.find(a=>a.quartier===(mission.slug==="derelict"?2:1));assert.ok(sas);
  const closed=state(mission.id,sas.quartier-1),open=state(mission.id,sas.quartier);
  Object.assign(closed.s.p,sas.point);Object.assign(open.s.p,sas.point);
  const doorClosed=await render(closed.s),doorOpen=await render(open.s);
  const doorCounts=[];
  for(const [label,scene,s]of [["closed",doorClosed,closed.s],["open",doorOpen,open.s]]){
    const camera=scene.proof.result,faces=facadeCalls(scene.proof),doorCells=[];
    const [x,y,w,h]=sas.cases;
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
      const index=j*normal.plan.cols+i;doorCells.push({x:i,y:j,walkable:!!s.grid[index]});assert.equal(!!s.grid[index],label==="open");
      assert.ok(!faces.some(b=>Math.abs(b.pivot.x-((i+.5)*32-camera.ox))<.002&&Math.abs(b.pivot.y-((j+1)*32-camera.oy)*camera.sy)<.002));
    }
    const record={name:mission.slug+"-door-"+label,mission:mission.id,seed:7,projection:s.viewProjection,doorCells,
      authoredFaceOnDoor:false,camera,facades:faces.length,gridSha256:sha(s.grid),stateUnchanged:true};checks.push(record);doorCounts.push(record);
  }
  const board=createCanvas(1872,1240),b=board.getContext("2d");b.fillStyle="#111c20";b.fillRect(0,0,board.width,board.height);
  b.fillStyle="#e4eee6";b.font="bold 28px sans-serif";b.fillText(mission.name+" · architecture sud · graine 7",24,42);
  b.fillStyle="#adc2b9";b.font="17px sans-serif";b.fillText("Rendu Canvas natif du vrai plan ; caméra35° sans yaw ; poses mises en place sans tick ; pas de validation navigateur.",24,72);
  panel(b,ready,24,112,"Passage ouvert · acteur arrière / parement / acteur avant");
  panel(b,cutaway,948,112,"Joueur derrière · parement atténué à32% · appui et collision conservés");
  panel(b,doorClosed,24,692,"Sas fermé · aucune façade dans les cellules de porte");
  panel(b,doorOpen,948,692,"Même caméra · sas ouvert · traversée visuellement libre");
  const name="architecture-"+mission.slug+".png";writeFileSync(out+name,board.toBuffer("image/png"));files.push(name);
  normalCheck.file=name;cutawayCheck.file=name;for(const d of doorCounts)d.file=name;
  for(const mode of ["pending","failed","invalid"]){await withAvailability(mode,async()=>{
    const a=await render(normal.s,{source:oldViewSource}),b=await render(normal.s);samePixels(b.pixels(),a.pixels(),mission.id+" "+mode);
    assert.equal(facadeCalls(b.proof).length,0);parity.push({mission:mission.id,projection:"three-quarter",mode,pixelsIdentical:true,sha256:sha(b.pixels())});
  });}
  const pendingFrame=await withAvailability("pending",()=>render(normal.s)),loadedFrame=await render(normal.s,{cache:pendingFrame.cache});
  assert.deepEqual({...loadedFrame.proof.result},{...pendingFrame.proof.result});assert.equal(facadeCalls(pendingFrame.proof).length,0);assert.ok(facadeCalls(loadedFrame.proof).length>0);
  assert.notEqual(sha(pendingFrame.pixels()),sha(loadedFrame.pixels()));normalCheck.stationaryLoad={cameraUnchanged:true,pendingFacades:0,loadedFacades:facadeCalls(loadedFrame.proof).length,
    before:sha(pendingFrame.pixels()),after:sha(loadedFrame.pixels()),cacheStats:{...loadedFrame.cache.stats}};
  normal.s.viewProjection="topdown";
  const historical=await render(normal.s,{source:oldViewSource}),dorsal=await render(normal.s);
  samePixels(dorsal.pixels(),historical.pixels(),mission.id+" dorsal");
  assert.equal(facadeCalls(dorsal.proof).length,0);assert.ok(dorsal.cache.stats.builds>0&&dorsal.cache.stats.hits>0,"dorsal stationary cache still builds and hits: "+JSON.stringify(dorsal.cache.stats));
  parity.push({mission:mission.id,projection:"topdown",mode:"stationary-cache",pixelsIdentical:true,sha256:sha(dorsal.pixels()),cacheStats:{...dorsal.cache.stats}});
}

async function baselineModule(name){
  const source=execFileSync("git",["show",V162_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const oldWall=(await baselineModule("individual-scenery-v145.mjs")).drawIndividualWall;
for(const [subject,gram,x]of [[subjects[0],6,64],[subjects[1],7,96],[subjects[2],7,128]])for(const edges of [4,15,240,0]){
  const paint=draw=>{const c=createCanvas(140,110),ctx=c.getContext("2d");setContextProjection(ctx,"topdown");ctx.fillStyle="#203034";ctx.fillRect(0,0,140,110);
    ctx.translate(50-x,35);assert.equal(draw(ctx,gram,x,0,edges),true);return ctx.getImageData(0,0,140,110).data;};
  const a=paint(oldWall),b=paint(drawIndividualWall);samePixels(b,a,subject+" dorsal edges"+edges,140);
  parity.push({subject,projection:"topdown",mode:"wall-tile",edges,pixelsIdentical:true,sha256:sha(b)});
}

// Reproduce the joint decision with the delivered image, including the two
// rejected mounting spans. All magnification is isotropic; the runtime itself
// always uses the source's native aspect ratio.
const source=resources[architectureFaceId(subjects[0])],jointCases=[],jointBoard=createCanvas(1000,1110),jc=jointBoard.getContext("2d");
jc.fillStyle="#172327";jc.fillRect(0,0,1000,1110);jc.fillStyle="#e2ece4";jc.font="bold 24px sans-serif";jc.fillText("Derelict · trois travées de32px · comparaison des joints",25,38);
let jy=80;
for(const [title,left,right,retained]of [["Axes des fûts / caps · RETENU",195,834,true],["Centres des pieds",229.5,793.5,false],["Enveloppe complète",113,911,false]]){
  const image=source.image,[w,h]=source.entry.dimensions,width=32*w/(right-left),entry={...source.entry,drawWidth:width,
    groundSpanUV:[[left/w,1420/h],[right/w,1420/h]],anchor:[(left+right)/(2*w),1420/h]},art={...architectureGeometry(entry,image),resource:{entry,image,failed:false}};
  assert.ok(art.width);const row=createCanvas(120,100),ctx=row.getContext("2d");ctx.fillStyle="#262330";ctx.fillRect(0,0,120,100);
  setContextProjection(ctx,"three-quarter");ctx.translate(12,88);ctx.scale(1,groundScale("three-quarter"));for(let i=0;i<3;i++)drawArchitectureFace(ctx,art,i*32,0);
  jc.fillStyle="#e2ece4";jc.font="bold 18px sans-serif";jc.fillText(title+" · span"+(right-left)+" · hauteur"+(-art.bounds.top).toFixed(2)+"px",25,jy+18);
  jc.imageSmoothingEnabled=false;jc.drawImage(row,25,jy+30,360,300);jc.imageSmoothingEnabled=true;jc.drawImage(row,790,jy+50);
  jointCases.push({title,retained,spanPx:[[left,1420],[right,1420]],drawWidth:width,visibleHeight:-art.bounds.top});jy+=340;
}
writeFileSync(out+"architecture-derelict-joints.png",jointBoard.toBuffer("image/png"));files.push("architecture-derelict-joints.png");
const sourcePaths=["prototype/view.mjs","prototype/architecture-art-v163.mjs","prototype/quartiers-art-v144.mjs","prototype/quartiers-v144.mjs","prototype/individual-scenery-v145.mjs","prototype/terrain-cache.mjs","prototype/individual-sprites-v145.mjs"];
const report={version:163,passed:true,method:"Actual view.mjs terrain and depth-sorted body pass on native Canvas with decoded delivered PNGs. Real seed-7 plans and native support coordinates; no simulation ticks.",
  reproduction:{command:"node scripts/render_architecture_v163.mjs [output-directory]",defaultOutput:"docs/art/v163/",dependency:"@napi-rs/canvas",dependencyResolution:"CODEX_PRIMARY_RUNTIME_NODE_MODULES or normal Node resolution"},
  inputs:{seed:7,missions:missions.map(m=>m.id),baselineCommit:V162_BASELINE,runtimeSources:sourcePaths.map(path=>({path,sha256:sha(readFileSync(root+path))}))},
  sourceAssets:subjects.map(subject=>{const e=INDIVIDUAL_SPRITES[architectureFaceId(subject)],art=architectureArtwork(subject);return {id:e.id,path:e.path??relative(root,fileURLToPath(e.src)),sha256:sha(readFileSync(e.src)),
    anchor:e.anchor,groundSpanUV:e.groundSpanUV,drawWidth:e.drawWidth,alphaBounds32:e.alphaBounds32,visibleBounds:art.bounds,nativeAspectPreserved:true};}),
  checks,joints:{file:"architecture-derelict-joints.png",cases:jointCases},parity:{baselineCommit:V162_BASELINE,pixelsIdentical:true,cases:parity},files,
  limits:["Native staged snapshots, not browser/mobile gameplay or an input-loop/performance benchmark.",
    "The real seed-7 maps are preserved. District opening states, camera/player and two existing franchise enemies are staged for depth checks without advancing time; these fixtures add no encounter or gameplay rule.",
    "Pillar and niche deliberately use different cutaway heights. No canonical physical measurement, film 1:1 certification or animation is claimed.",
    "Only the authored south face (edge4) is elevated. Other normals/corners retain historical low procedural geometry; no image is mirrored or rotated.",
    "Derelict mounting uses the upper rib axes, cutting outer half-ribs laterally so adjacent bays share a post. The support baseline clips below ground; source PNGs remain unedited.",
    "An overlapping rear player attenuates the face to32%; the collision cap and the actual grid remain unchanged. Other actors follow normal depth occlusion.",
    "The actual drawing slice omits DOM HUD, darkness, unrelated pickup/effect renderers and the later input loop. It retains real terrain, district masks, doors, active scenery and the actor queue.",
    "Oblique terrain is already direct-rendered by the existing cache transform guard. New elevations stay outside that bitmap; stationary pending-to-ready transitions and dorsal cache build/hit are checked.",
    "The native Canvas context is initialized with a transparent shadow to match the browser default; its native default color string would otherwise force the cache's safe direct fallback. Alpha readback is quantized to8bits.",
    "Dorsal scene comparisons wait for a stable cache hit (at most8warmup frames). Comparing a first direct frame with a later cached frame can introduce small native resampling differences; historical/current comparisons use the same stabilized path and require exact bytes.",
    "Pixel comparisons import pinned V162 source with current dependencies and cover the named dorsal and unavailable-facade cases, not every historical application frame."]};
writeFileSync(out+"architecture-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,pixelParityCases:parity.length,baselineCommit:V162_BASELINE,files:[...files,"architecture-runtime-review.json"],out}));
