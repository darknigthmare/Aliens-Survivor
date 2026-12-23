// Native renderer evidence. Staged snapshots, not browser gameplay.
// Usage: node scripts/render_generator_v161.mjs [output-directory]
// Requires @napi-rs/canvas, resolved through the shared runtime when available.
// Raw scene captures remain temporary; only the two boards and JSON are kept.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve,join} from "node:path";
import {tmpdir} from "node:os";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v161/")+"/";
const rawOut=mkdtempSync(join(tmpdir(),"aliens-generator-v161-"))+"/";
const V160_BASELINE="2161bcb61d6d17383de5e30ccb95bd47f513083f";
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
const {individualSpriteForView,loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {drawGenerator}=await mod("world-generator-art.mjs");
const {GENERATOR}=await mod("world-generator.mjs");
const {hadley}=await mod("world-hadley.mjs");
const {startCareer}=await mod("world-career.mjs");
const {launchCampaign}=await mod("world-progression.mjs");
const {encodeWorld}=await mod("world-engine.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const {groundScale,setContextProjection,depthSorted,worldToScreen}=await mod("mission-projection.mjs");
const {create,restoreGrid}=await mod("core.mjs");
const {serializeRun}=await mod("save.mjs");
const {dessinerTerrain,TERRAIN,terrainOuvrirQuartier}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers}=await mod("quartiers-v144.mjs");
const {grilleDe}=await mod("grille-v144.mjs");
const {individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {drawMarine}=await mod("marine.mjs");
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
const INTACT="prop_base_generator__three_quarter",DEAD="prop_base_generator_destroyed__three_quarter";
const actorEntry=individualSpriteForView("fr_bishop_copy","three-quarter");assert.ok(actorEntry);
const resources={};
for(const id of [INTACT,DEAD,"prop_base_generator","prop_base_generator_destroyed",actorEntry.id])resources[id]=loadIndividualSprite(id);
const art=loadWorldArt(hadley);await decoded();
for(const [id,res] of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must be decoded");
const sha=value=>createHash("sha256").update(value).digest("hex"),close=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`);
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
function trace(ctx,paint){
  const calls=[],methods=["drawImage","ellipse","fillText","fillRect"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){
          const [x,y,w,h]=args.slice(-4),pivot=point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5));
          calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,pivot,rasterCache:source!==args[0]});
        }
      }else if(name!=="fillText"||String(args[0]).startsWith("GÉNÉRATEUR"))calls.push({op:name,args,matrix,color:this.fillStyle});
      return originals[name].apply(this,args);
    };
  }
  let result;try{result=paint();}finally{for(const name of methods)ctx[name]=originals[name];}
  return {calls,result};
}
function verify(trace,id,hp,actors=false,labelExpected=true){
  const {calls}=trace,entry=INDIVIDUAL_SPRITES[id],bodies=calls.filter(c=>c.id===id);
  assert.equal(bodies.length,1,"one generator image, without duplicated paint");
  const body=bodies[0],[x,y,w,h]=body.destination;
  const silhouetteTop=point(body.matrix,x,y+h*entry.alphaBounds32[1]/entry.dimensions[1]).y;
  const label=calls.find(c=>c.op==="fillText");
  if(labelExpected){assert.ok(label);close(label.matrix.a,1);close(label.matrix.d,1);}
  else assert.equal(label,undefined);
  let light=null;
  if(id===INTACT){
    const expected=point(body.matrix,x+w*entry.statusLightUV[0],y+h*entry.statusLightUV[1]);
    light=calls.find(c=>c.op==="ellipse"&&Math.hypot(point(c.matrix,c.args[0],c.args[1]).x-expected.x,
      point(c.matrix,c.args[0],c.args[1]).y-expected.y)<.002);
    assert.ok(light,"the status tint must be attached to the measured glass");close(light.matrix.a,light.matrix.d);
  }
  let order=null;
  if(actors){
    const bodiesOfActors=calls.filter(c=>c.id===actorEntry.id);assert.equal(bodiesOfActors.length,2);
    const behind=bodiesOfActors.find(c=>c.pivot.y<body.pivot.y),front=bodiesOfActors.find(c=>c.pivot.y>body.pivot.y);
    assert.ok(behind&&front);assert.ok(calls.indexOf(behind)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));
    if(label)assert.ok(calls.indexOf(label)>calls.indexOf(front));
    order=["rear actor","generator","foreground actor",...(label?["label"]:[])];
  }
  const labelBottom=label?point(label.matrix,0,label.args[2]+(hp!==undefined?(hp>0&&hp<600?10:6):0)).y:null;
  if(label)assert.ok(labelBottom<=silhouetteTop-8+.002,"readout clears the source silhouette");
  return {id,oneDraw:true,body,silhouetteTop,statusLight:light,label:label??null,labelGap:label?silhouetteTop-labelBottom:null,order};
}
const W=900,H=480,boardW=1220,rowH=430,headerH=112;
function board(title,subtitle,rows){
  const canvas=createCanvas(boardW,headerH+rowH*rows+34),ctx=canvas.getContext("2d");
  ctx.fillStyle="#111c20";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText(title,24,38);
  ctx.fillStyle="#a6bcb5";ctx.font="15px sans-serif";ctx.fillText(subtitle,24,67);
  ctx.fillText("Images réelles · scènes mises en place pour contrôle · aucun tick simulé · pas de validation navigateur",24,91);
  return {canvas,ctx};
}
function addPanel(board,index,scene,anchor,title,note){
  const ctx=board.ctx,y=headerH+index*rowH;
  ctx.fillStyle="#e1eee6";ctx.font="bold 18px sans-serif";ctx.fillText(title,24,y+24);
  ctx.drawImage(scene,24,y+40,648,345.6);
  const crop={x:Math.round(anchor.x-130),y:Math.round(anchor.y-112),w:260,h:172};
  ctx.drawImage(scene,crop.x,crop.y,crop.w,crop.h,684,y+40,520,344);
  ctx.strokeStyle="#58766c";ctx.lineWidth=1;ctx.strokeRect(684,y+40,520,344);
  ctx.fillStyle="#acc4b9";ctx.font="13px sans-serif";ctx.fillText(note,24,y+408);
  ctx.fillText("Détail ×2 du même rendu",850,y+408);return crop;
}
function campaign(hp,withActors=false){
  const s=startCareer(hadley);assert.ok(launchCampaign(s,"normal","colonial"));
  s.viewProjection="three-quarter";s.zone=GENERATOR.zone;s.generator={version:1,hp};
  Object.assign(s.player,{x:GENERATOR.x+9,y:GENERATOR.y+2.5});
  s.enemies=[];s.pack.enemies=[];s.horde.enemies=[];s.squad.members=[];s.civilians=[];
  for(const v of s.vehicles)v.zone="not-in-scene";
  if(withActors)s.enemies=[
    {id:7002,kind:"fr_bishop_copy",zone:s.zone,x:GENERATOR.x+.85,y:GENERATOR.y+.75,r:.55,hp:80,heading:0},
    {id:7001,kind:"fr_bishop_copy",zone:s.zone,x:GENERATOR.x-.8,y:GENERATOR.y-.65,r:.55,hp:80,heading:0}
  ];
  return s;
}
const baseBoard=board("V161 · Générateur de base · Expédition","Vrai drawScene, caméra de jeu à pied 14 px/m · à gauche scène, à droite détail du même rendu",4),checks=[];
for(const [index,spec] of [{hp:600,label:"Intact · 100 %",note:"Voyant vert sur le verre"},{hp:60,label:"Critique · 10 %",note:"Voyant rouge et jauge hors silhouette"},
  {hp:0,label:"Détruit",note:"Sprite détruit sélectionné ; verre éteint"},{hp:300,actors:true,label:"Profondeur · deux copies Bishop de contrôle",note:"Arrière < corps < avant < étiquette, poses et état figés"}].entries()){
  const s=campaign(spec.hp,spec.actors),canvas=createCanvas(W,H),ctx=canvas.getContext("2d");
  drawScene(ctx,W,H,hadley,s,art,null);await decoded();
  const before=encodeWorld(s),proof=trace(ctx,()=>drawScene(ctx,W,H,hadley,s,art,null));assert.equal(encodeWorld(s),before);
  const detail=verify(proof,spec.hp?INTACT:DEAD,spec.hp,spec.actors),anchor=worldToScreen(GENERATOR,proof.result);
  const crop=addPanel(baseBoard,index,canvas,anchor,spec.label,spec.note);
  writeFileSync(rawOut+"base-scene-"+index+".png",canvas.toBuffer("image/png"));
  checks.push({scene:"campaign",hp:spec.hp,actors:!!spec.actors,camera:proof.result,saveUnchanged:true,saveHash:sha(before),crop,...detail});
}
writeFileSync(out+"generator-base-runtime.png",baseBoard.canvas.toBuffer("image/png"));

const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),passStart=viewSource.indexOf("  const {COLS,ROWS}=grilleDe(s)"),passEnd=viewSource.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",passStart);
assert.ok(passStart>=0&&passEnd>passStart);
function districtPass(ctx,s){
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:{draw:()=>false},hangarSprites:{},outpostFixtures:{},serviceStructures:{},
    marineSprites:art.marine,warriorRemainsSprites:{},outpostContacts:{},medicalSprites:{},lureSprite:{},
    medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},fieldCaseCapacity:()=>100,withinCaseReach:()=>true,clearLine:()=>true,
    individualTerrainImages,sceneOf:()=>({doors:[]}),
    canExtract:()=>false,extractionStatus:()=>({active:false}),refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawFranchiseEnemy,drawMarine,drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  for(const name of ["drawShoulderLamp","circle","drawRelay","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawLot3Pnj","drawLot4Poste","drawEvolutionChest","drawCommonCrate","drawVentAlert","drawArchive","drawSentry","drawAcid","drawFieldCase","drawNoisemaker","drawArchiveRemains","drawSamples"])scope[name]=noop;
  vm.runInNewContext(viewSource.slice(passStart,passEnd)+"\nctx.restore();",scope,{timeout:10000});
}
function district(relance=false,withActors=false){
  const s=create(7,"weapon_m41a","mission_survival",undefined,{quartiers:true,terrain:true});
  s.viewProjection="three-quarter";terrainOuvrirQuartier(s,"habitation");s.quartiers.ouverts[0]=true;restoreGrid(s);
  const generator=s.terrain.generateurs.find(g=>g.quartier==="habitation"),o={x:(generator.x+.5)*32,y:(generator.y+.5)*32};
  Object.assign(generator,{relance,charge:relance?TERRAIN.generateurTicks:TERRAIN.generateurTicks/2});
  Object.assign(s.p,{x:o.x+96,y:o.y+40});s.enemies=[];
  if(withActors)s.enemies=[{id:7002,type:"fr_bishop_copy",x:o.x+10,y:o.y+12,r:10,hp:80,rTicks:0,rWindup:0},
    {id:7001,type:"fr_bishop_copy",x:o.x-10,y:o.y-12,r:10,hp:80,rTicks:0,rWindup:0}];
  return {s,generator,o};
}
const districtBoard=board("V161 · Générateurs de quartier · Survie","Vrai passage view.mjs, plan seed 7 et tuiles livrées · quartier Habitation ouvert pour contrôle",3);
for(const [index,spec] of [{relance:false,label:"Hors service · relance à 50 %"},{relance:true,label:"Relancé · voyant vert"},{relance:false,actors:true,label:"Profondeur · deux copies Bishop de contrôle"}].entries()){
  const {s,o}=district(spec.relance,spec.actors),canvas=createCanvas(W,H),ctx=canvas.getContext("2d");
  districtPass(ctx,s);await decoded();const before=serializeRun(s),proof=trace(ctx,()=>districtPass(ctx,s));assert.equal(serializeRun(s),before);
  const detail=verify(proof,INTACT,undefined,spec.actors,!spec.relance),crop=addPanel(districtBoard,index,canvas,detail.body.pivot,spec.label,
    spec.actors?"Acteurs existants triés, anneau au sol et texte après les corps":"Largeur historique 32 px conservée ; couleur et texte suivent relance");
  writeFileSync(rawOut+"district-scene-"+index+".png",canvas.toBuffer("image/png"));
  checks.push({scene:"district",seed:7,relance:spec.relance,actors:!!spec.actors,groundAnchor:o,saveUnchanged:true,saveHash:sha(before),crop,...detail});
}
writeFileSync(out+"generator-district-runtime.png",districtBoard.canvas.toBuffer("image/png"));

// Import the pinned V160 drawing modules from a data URL with absolute
// dependencies. A later HEAD cannot silently replace the comparison baseline.
const baselineCommit=V160_BASELINE;
async function baselineModule(name){
  const source=execFileSync("git",["show",V160_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const oldBase=(await baselineModule("world-generator-art.mjs")).drawGenerator,oldDistrict=(await baselineModule("terrain-v144.mjs")).dessinerTerrain;
const parity=[];
function pixels(renderer,projection,paint){
  const canvas=createCanvas(520,360),ctx=canvas.getContext("2d");ctx.fillStyle="#213133";ctx.fillRect(0,0,520,360);
  setContextProjection(ctx,projection);paint(ctx,renderer);return canvas.getContext("2d").getImageData(0,0,520,360).data;
}
for(const projection of ["topdown","three-quarter"])for(const failed of projection==="topdown"?[false,true]:[true]){
  for(const hp of [600,60,0]){
    const id=projection==="three-quarter"?(hp?INTACT:DEAD):(hp?"prop_base_generator":"prop_base_generator_destroyed");resources[id].failed=failed;
    const s=campaign(hp);s.viewProjection=projection;const sy=groundScale(projection),c={x:GENERATOR.x-10,y:GENERATOR.y-9,w:20,h:18,scale:25,verticalScale:sy};
    const paint=(ctx,renderer)=>{ctx.scale(25,25*sy);ctx.translate(-c.x,-c.y);renderer(ctx,s,c,true);};
    const prior=pixels(oldBase,projection,paint),current=pixels(drawGenerator,projection,paint);assert.deepEqual(current,prior);
    parity.push({renderer:"base",projection,failed,hp,pixelsIdentical:true,sha256:sha(current)});resources[id].failed=false;
  }
  for(const relance of [false,true]){
    const id=projection==="three-quarter"?INTACT:"prop_base_generator";resources[id].failed=failed;
    const {s,o}=district(relance);s.viewProjection=projection;
    const paint=(ctx,renderer)=>{ctx.translate(260,180);ctx.scale(1,groundScale(projection));ctx.translate(-o.x,-o.y);renderer(ctx,s);};
    const prior=pixels(oldDistrict,projection,paint),current=pixels(dessinerTerrain,projection,paint);assert.deepEqual(current,prior);
    parity.push({renderer:"district",projection,failed,relance,pixelsIdentical:true,sha256:sha(current)});resources[id].failed=false;
  }
}
const report={version:161,passed:true,method:"Actual drawScene and actual view.mjs actor pass on @napi-rs/canvas with decoded local PNGs. Cache sources and native transforms traced.",
  sourceAssets:[INTACT,DEAD].map(id=>({id,path:INDIVIDUAL_SPRITES[id].path,sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),
  checks,parity:{baselineCommit,cases:parity,pixelsIdentical:true},
  files:["generator-base-runtime.png","generator-district-runtime.png"],
  limits:["Native staged snapshots; no browser, network, mobile or human playtest.",
    "Campaign generator and district generator use their existing scales. The displayed copies of Bishop are fixtures for depth verification, not a new mission encounter.",
    "District pass uses real terrain/actors but inert unrelated caches, effects, pickups and HUD helpers. It stops immediately after actor and label flush.",
    "Immediate recovery/convoy/stretcher accessories outside the existing actor queues retain their earlier painter order.",
    "PNG camera angle and anchor are visual placement estimates; original ORI design, no measured 3D or film 1:1 certification."]};
writeFileSync(out+"generator-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,pixelParityCases:parity.length,baselineCommit,files:report.files,out,rawScenes:rawOut}));
