// Native, staged evidence for the actual Archives terrain/actor/readout pass.
// Usage: node scripts/render_npc_v167.mjs [output-directory]
// These controlled snapshots are not a browser, phone or human playtest.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
import {NPC_V167,npcV167Id,createNpcV167Scene,DEPTH_ENEMY} from "./npc_v167_fixtures.mjs";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v167/")+"/";
const BASELINE="ba055312c23150ede1ed27e1684b66adecb3b63f",W=900,H=520;
const sha=value=>createHash("sha256").update(value).digest("hex"),close=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`);
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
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
const {loadIndividualSprite,individualSpriteReady,individualSpriteForHeading}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj}=await mod("contenu-lot3-v142.mjs"),{drawLot4Poste}=await mod("contenu-lot4-v143.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {sceneOf,clearLine,canExtract}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
const {groundScale,setContextProjection,depthSorted}=await mod("mission-projection.mjs");
const {grilleDe}=await mod("grille-v144.mjs");
const {individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {dessinerTerrain}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers}=await mod("quartiers-v144.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {loadHangarSprites,drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest}=await mod("hangar-art.mjs");
const {drawInteractivePropLabel}=await mod("interactive-prop-art-v164.mjs");
const {drawEquipmentPropLabel}=await mod("interactive-prop-art-v165.mjs");
const {loadOutpostFixtures,drawOutpostFixtures,drawOutpostFreight,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {environmentPropArtwork}=await mod("environment-prop-art-v166.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs"),{extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,loadFieldCaseArt,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const {drawEvolutionProjectile}=await mod("ordnance-art.mjs"),{drawUtilityEffect}=await mod("utility-art.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs");
const {planOfSector}=await mod("film-sectors.mjs"),{SECTOR_MODULES}=await mod("survival-sector.mjs");

const resources={},ids=NPC_V167.flatMap(({subject})=>[npcV167Id(subject),npcV167Id(subject,"west")]);
for(const id of [...ids,...NPC_V167.map(s=>s.subject),"fr_colonial_agent__three_quarter_east",
  ...[0,Math.PI].map(a=>individualSpriteForHeading(DEPTH_ENEMY,"three-quarter",a)?.id)]){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");resources[id]=loadIndividualSprite(id);
}
const hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),marineSprites=loadMarineSprites(),medicalSprites=loadFieldCaseArt();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must decode");

const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
for(const [layer,images]of Object.entries(marineSprites))for(const [pose,image]of Object.entries(images))
  bySource.set(String(image.src),{id:"marine-layer:"+layer+":"+pose,anchor:[.5,.5]});
const npcLabels=new Set(["À SECOURIR","ALLIÉ","PNJ","ARMURIER ×3","ARMURIER ×2","ARMURIER ×1","ARMURIER FERMÉ","PERDU","NEUTRE","SUR SES GARDES"]);
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],methods=["drawImage","fillText","fillRect","strokeRect","arc"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,
          pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
      }else if(name==="fillText"?npcLabels.has(String(args[0])):
        name==="arc"?args[2]===44:Math.abs(matrix.a-1)<.00001&&Math.abs(matrix.d-1)<.00001)
        calls.push({op:name,args,matrix,color:name==="strokeRect"?this.strokeStyle:this.fillStyle,lineWidth:this.lineWidth});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}
  return {calls,result};
}
function actorDraw(role,fn){return function(ctx,subject,...args){
  const p=role==="player"?subject.p:role==="pnj"?subject.pnj:role==="poste"?subject.poste:subject;
  const calls=traces.get(ctx),id=p?.id??role,pivot=p?point(ctx.getTransform(),p.x,p.y):null;
  calls?.push({op:"actor-start",role,id,pivot});const result=fn(ctx,subject,...args);
  calls?.push({op:"actor-end",role,id,pivot});return result;
};}
const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),passStart=viewSource.indexOf("  const {COLS,ROWS}=grilleDe(s)"),
  passEnd=viewSource.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",passStart),helperStart=viewSource.indexOf("function drawIndustrialCrate("),
  helperEnd=viewSource.indexOf("\nfunction drawChamber(",helperStart);
assert.ok(passStart>=0&&passEnd>passStart&&helperStart>=0&&helperEnd>helperStart);
function missionPass(ctx,s,cache){
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,planOfSector,SECTOR_MODULES,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:cache,hangarSprites,outpostFixtures,serviceStructures,marineSprites,medicalSprites,
    warriorRemainsSprites:{},acidSprites:{},outpostContacts:{},lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawInteractivePropLabel,drawEquipmentPropLabel,drawEvolutionChest,
    drawOutpostFixtures,drawOutpostFreight,environmentPropArtwork,drawFloorZones,drawServiceStructures,drawFieldCase,drawEvolutionProjectile,drawUtilityEffect,
    drawFranchiseEnemy:actorDraw("enemy",drawFranchiseEnemy),drawLot3Pnj:actorDraw("pnj",drawLot3Pnj),drawLot4Poste:actorDraw("poste",drawLot4Poste),
    drawMarine:actorDraw("player",drawMarine),drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg"])scope[name]=noop;
  return vm.runInNewContext(viewSource.slice(helperStart,helperEnd)+"\n"+viewSource.slice(passStart,passEnd)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
async function render(s,cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)})){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);
  missionPass(ctx,s,cache);await decoded();missionPass(ctx,s,cache);await decoded();
  const proof=trace(ctx,()=>missionPass(ctx,s,cache));assert.equal(serializeRun(s),before,"drawing cannot change the run, RNG, camera or save");
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}
function alphaBounds32(image){
  const c=createCanvas(image.naturalWidth,image.naturalHeight),ctx=c.getContext("2d");ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,c.width,c.height).data,bounds=[c.width,c.height,0,0];
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(rgba[(y*c.width+x)*4+3]>=32){
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x+1);bounds[3]=Math.max(bounds[3],y+1);
  }
  return bounds;
}
const reference=INDIVIDUAL_SPRITES.fr_colonial_agent__three_quarter_east,referenceBounds=alphaBounds32(resources[reference.id].image),
  targetHeight=ROSTER_BY_ID.fr_colonial_agent.r*reference.widthFactor*(referenceBounds[3]-referenceBounds[1])/reference.dimensions[0];
const scales=ids.map(id=>{
  const e=INDIVIDUAL_SPRITES[id];assert.deepEqual(alphaBounds32(resources[id].image),e.alphaBounds32,"declared bounds match the original PNG");
  const alphaHeight=e.drawWidth*(e.alphaBounds32[3]-e.alphaBounds32[1])/e.dimensions[0];close(alphaHeight,targetHeight);
  return {id,canvasWidth:e.drawWidth,alphaHeight,alphaWidth:e.drawWidth*(e.alphaBounds32[2]-e.alphaBounds32[0])/e.dimensions[0],anchor:e.anchor};
});
function verify(rendered,scene){
  const {calls,result:camera}=rendered.proof,{s,k,spec,facing,fixtures}=scene,id=npcV167Id(spec.subject,facing),entry=INDIVIDUAL_SPRITES[id],
    expected={x:k.x-camera.ox,y:(k.y-camera.oy)*camera.sy},atSupport=c=>Math.abs(c.matrix.e-expected.x)<.002&&Math.abs(c.matrix.f-expected.y)<.002;
  const bodies=calls.filter(c=>c.op==="drawImage"&&c.id===id),other=calls.filter(c=>c.op==="drawImage"&&[spec.subject,npcV167Id(spec.subject,facing==="west"?"east":"west")].includes(c.id));
  assert.equal(other.length,0,"no ready dorsal or opposite flank replaces the selected authored body");
  const label=calls.find(c=>c.op==="fillText"&&atSupport(c));assert.ok(label,"readout stays attached to its own support point");
  if(k.state==="mort"){
    assert.equal(bodies.length,0);assert.equal(label.args[0],"PERDU");
    return {id,state:k.state,hp:k.hp,support:expected,bodyCount:0,label,historicalCasualtyPreserved:true};
  }
  assert.equal(bodies.length,1);const body=bodies[0],[x,y,w,h]=body.destination;
  close(body.pivot.x,expected.x);close(body.pivot.y,expected.y);close(w,entry.drawWidth);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
  close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  const top=point(body.matrix,x,y+h*entry.alphaBounds32[1]/entry.dimensions[1]).y;
  close(label.matrix.a,1);close(label.matrix.d,1);
  const lastActor=calls.filter(c=>c.op==="actor-end").at(-1);assert.ok(lastActor);assert.ok(calls.indexOf(label)>calls.indexOf(lastActor));
  const panel=calls.find(c=>c.op==="fillRect"&&c.color==="#061214ee"&&atSupport(c));assert.ok(panel);
  assert.ok(point(panel.matrix,0,panel.args[1]+panel.args[3]).y<=top-8+.002);
  const gauge=calls.find(c=>c.op==="strokeRect"&&c.color==="#e8eef2"&&atSupport(c));assert.equal(!!gauge,spec.field==="pnj"&&k.state==="suit");
  let gap=top-point(panel.matrix,0,panel.args[1]+panel.args[3]).y;
  if(gauge){
    close(gauge.matrix.d,1);gap=top-point(gauge.matrix,0,gauge.args[1]+gauge.args[3]+gauge.lineWidth/2).y;close(gap,8);
    assert.ok(gauge.args[2]>=w*(entry.alphaBounds32[2]-entry.alphaBounds32[0])/entry.dimensions[0]+8);
  }
  const ring=calls.find(c=>c.op==="arc"&&atSupport(c)),expectsRing=k.state==="attente"||(spec.field==="poste"&&k.state==="service");
  assert.equal(!!ring,expectsRing);if(ring){close(ring.matrix.d,camera.sy);assert.ok(calls.indexOf(ring)<calls.indexOf(body));}
  let order=null;
  if(fixtures.length){
    const rear=calls.find(c=>c.op==="actor-end"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="rear").id),
      front=calls.find(c=>c.op==="actor-start"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="front").id);
    assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));
    order=["rear existing enemy","NPC","front existing enemy","readout"];
  }
  return {id,state:k.state,hp:k.hp??null,uses:k.uses??null,support:expected,bodyCount:1,body,silhouetteTop:top,label,gauge:gauge??null,outerReadoutGap:gap,groundRing:ring??null,order};
}

const checks=[],files=[];
for(const spec of NPC_V167){
  const rows=spec.field==="pnj"?[
    {stage:"waiting",facing:"east",text:"Attente · flanc est · anneau au sol"},
    {stage:"following",facing:"east",health:30,depth:true,text:"Escorte · 30/60 PV · ordre de profondeur"},
    {stage:"following",facing:"west",health:10,depth:true,text:"Escorte · flanc ouest · 10/60 PV"},
    {stage:"dead",facing:"west",text:"Mort par contact · aucune silhouette debout résiduelle"}
  ]:[
    {stage:"waiting",facing:"east",text:"Attente · trois services disponibles"},
    {stage:"service",facing:"east",depth:true,text:"Premier ravitaillement réel · deux services restants"},
    {stage:"service",facing:"west",depth:true,text:"Service · flanc ouest · anneau au sol"},
    {stage:"depleted",facing:"west",text:"Trois ravitaillements · comptoir fermé · aucun anneau de service"}
  ];
  const board=createCanvas(1400,130+rows.length*560),ctx=board.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,board.width,board.height);
  ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText("V167 · "+spec.label,24,38);
  ctx.fillStyle="#abc3b9";ctx.font="16px sans-serif";ctx.fillText("Archives · graine "+spec.seed+" · support natif conservé · passe réelle de view.mjs",24,66);
  ctx.fillText("Scène ×1, détail ×2 · contact et services existants · états préparés, sans parcours navigateur",24,91);
  for(const [index,row]of rows.entries()){
    const scene=createNpcV167Scene(spec,row),before=serializeRun(scene.s),rendered=await render(scene.s),detail=verify(rendered,scene),y=126+index*560;
    const resumed=restoreRun(before);assert.deepEqual(resumed[spec.field],scene.k);assert.equal(resumed.viewProjection,"three-quarter");
    ctx.fillStyle="#e4eee6";ctx.font="bold 17px sans-serif";ctx.fillText(row.text,24,y-10);ctx.drawImage(rendered.canvas,24,y);
    const crop={x:Math.round(detail.support.x-105),y:Math.round(detail.support.y-120),width:210,height:170};
    ctx.drawImage(rendered.canvas,crop.x,crop.y,crop.width,crop.height,950,y,420,340);ctx.strokeStyle="#58766c";ctx.strokeRect(950,y,420,340);
    ctx.fillStyle="#abc3b9";ctx.font="15px sans-serif";ctx.fillText("Support : "+scene.k.x+", "+scene.k.y,950,y+371);
    ctx.fillText("État : "+scene.k.state,950,y+397);ctx.fillText("PNG : "+(scene.k.state==="mort"?"aucun":scene.facing),950,y+423);
    checks.push({subjectId:spec.subject,mission:"mission_salvage",seed:spec.seed,stage:row.stage,facing:row.facing,camera:rendered.proof.result,
      seededInitial:scene.initial,supportUnchanged:true,saveUnchanged:true,saveHash:sha(before),resumedCameraUnchanged:true,
      playerPosition:{x:scene.s.p.x,y:scene.s.p.y},depthFixtures:scene.fixtures,crop,detail,cacheStats:{...rendered.cache.stats}});
  }
  const name=spec.field==="pnj"?"npc-company-states.png":"npc-armorer-states.png";writeFileSync(out+name,board.toBuffer("image/png"));files.push(name);
  for(const check of checks.filter(c=>c.subjectId===spec.subject))check.file=name;
}

// Pinned prior drawing modules keep the same local dependencies. Compare only
// existing overhead and unavailable-oblique paths, never claim whole-app parity.
async function baselineModule(name){
  const source=execFileSync("git",["show",BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const oldDraw={pnj:(await baselineModule("contenu-lot3-v142.mjs")).drawLot3Pnj,poste:(await baselineModule("contenu-lot4-v143.mjs")).drawLot4Poste};
async function withAvailability(id,mode,paint){
  const r=resources[id],saved={image:r.image,failed:r.failed};if(mode==="pending")r.image={complete:false,naturalWidth:0,naturalHeight:0};if(mode==="failed")r.failed=true;
  try{return await paint();}finally{Object.assign(r,saved);}
}
function isolatedPixels(draw,scene){
  const canvas=createCanvas(300,220),ctx=canvas.getContext("2d"),{s,k}=scene;ctx.fillStyle="#213133";ctx.fillRect(0,0,300,220);
  setContextProjection(ctx,s.viewProjection);ctx.translate(150,145);ctx.scale(1,groundScale(s.viewProjection));ctx.translate(-k.x,-k.y);draw(ctx,s);
  return ctx.getImageData(0,0,300,220).data;
}
const parity=[];
for(const spec of NPC_V167)for(const stage of spec.stages)for(const facing of ["east","west"])for(const mode of ["overhead","pending","failed"]){
  const scene=createNpcV167Scene(spec,{stage,facing,projection:mode==="overhead"?"topdown":"three-quarter"}),before=serializeRun(scene.s);
  await withAvailability(npcV167Id(spec.subject,facing),mode,()=>{
    const prior=isolatedPixels(oldDraw[spec.field],scene),current=isolatedPixels(spec.draw,scene);assert.ok(Buffer.from(prior).equals(Buffer.from(current)));
    assert.equal(serializeRun(scene.s),before);parity.push({subjectId:spec.subject,stage,facing,mode,pixelsIdentical:true,sha256:sha(current)});
  });
}
const transitions=[];
for(const spec of NPC_V167)for(const facing of ["east","west"]){
  const scene=createNpcV167Scene(spec,{facing}),id=npcV167Id(spec.subject,facing),frames=[];let cache;
  for(const mode of ["pending","ready","failed","ready"]){
    const rendered=await withAvailability(id,mode,()=>render(scene.s,cache));cache=rendered.cache;
    const bodies=rendered.proof.calls.filter(c=>c.op==="drawImage"&&c.id===id);assert.equal(bodies.length,mode==="ready"?1:0);
    frames.push({mode,hash:sha(rendered.pixels()),bodyCount:bodies.length,camera:{...rendered.proof.result}});
  }
  for(const frame of frames)assert.deepEqual(frame.camera,frames[0].camera);
  assert.notEqual(frames[0].hash,frames[1].hash);assert.equal(frames[0].hash,frames[2].hash);assert.equal(frames[1].hash,frames[3].hash);
  transitions.push({subjectId:spec.subject,facing,cameraUnchanged:true,failedRestoresPendingPixels:true,recoveredRestoresReadyPixels:true,frames,cacheStats:{...cache.stats},obliqueUsesDirectGuard:true});
}
const report={version:167,passed:true,method:"Actual view.mjs Archives terrain, actor and annotation pass on @napi-rs/canvas, with decoded PNGs and traced native transforms.",
  reproduction:{command:"node scripts/render_npc_v167.mjs [output-directory]",defaultOutput:"docs/art/v167/",dependency:"@napi-rs/canvas",dependencyResolution:"CODEX_PRIMARY_RUNTIME_NODE_MODULES or normal Node resolution"},
  inputs:{baselineCommit:BASELINE,scenarios:NPC_V167.map(s=>({subjectId:s.subject,seed:s.seed,field:s.field})),
    runtimeSources:["prototype/view.mjs","prototype/npc-art-v162.mjs","prototype/contenu-lot3-v142.mjs","prototype/contenu-lot4-v143.mjs","prototype/individual-sprites-v145.mjs","scripts/npc_v167_fixtures.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))}))},
  sourceAssets:ids.map(id=>{const e=INDIVIDUAL_SPRITES[id];return {id,path:e.path,sha256:sha(readFileSync(e.src))};}),
  stature:{reference:reference.id,referenceAlphaBounds32:referenceBounds,targetUsefulHeight:targetHeight,note:"Display harmonization, not a physical or canonical height.",scales},
  checks,parity:{baselineCommit:BASELINE,pixelsIdentical:true,cases:parity},transitions,files,
  limits:["Native staged snapshots; no browser, network, mobile performance or human playtest.",
    "The two selected NPCs cannot be chosen together by the current seed formulas. Seed 7 contains the Company employee and seed 9 the armorer; each keeps its actual counterpart, grid, props, doors and spawn coordinates.",
    "Player positions choose camera and flank. Contact, supply consumption and death call the existing NPC mechanisms; health, clocks and nearby control enemies are staged inputs, not a recorded navigation session.",
    "The two existing hazard Joes are deliberate collision-valid depth probes. They are inserted foreground first to test the real draw queue, without changing mission spawn rules.",
    "The real pass uses direct real terrain and actor renderers. Unrelated effects, pickups, DOM HUD, darkness and input loop are not exercised. Oblique terrain uses the existing direct-render guard; cache bitmap reuse is not claimed.",
    "Historical pixel parity imports pinned V166 drawing modules with current dependencies and compares only overhead and unavailable-oblique paths, not the whole prior application.",
    "Two static authored flanks per NPC do not provide locomotion, interactions or eight-direction animation. Camera elevation and sole support remain visual estimates, not measured 3D or certified 1:1 film reconstruction."]};
writeFileSync(out+"npc-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,pixelParityCases:parity.length,availabilitySequences:transitions.length,baselineCommit:BASELINE,files:[...files,"npc-runtime-review.json"],out}));
