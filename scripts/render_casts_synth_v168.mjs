// Native staged evidence for the service synth and two existing collectible variants.
// Usage: node scripts/render_casts_synth_v168.mjs [output-directory] [service]
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
import {SYNTH_V168,CASTS_V168,characterV168Id,createSynthV168Scene,createCastV168Scene} from "./casts_synth_v168_fixtures.mjs";
import {DEPTH_ENEMY} from "./npc_v167_fixtures.mjs";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v168/")+"/";
const BASELINE="54d2b6fbed0decd1283f8351cc45505bf17fffab",W=900,H=520;
const serviceOnly=process.argv[3]==="service";
assert.ok(!process.argv[3]||serviceOnly,"unknown scope");
const sha=value=>createHash("sha256").update(value).digest("hex"),close=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`);
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
mkdirSync(out,{recursive:true});
const pending=[],origins=new WeakMap();let reduced=true;
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);const previousError=this.onerror;
    pending.push(new Promise((done,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();done();},reject);};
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
globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?(reduced?"1":"0"):key==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {INDIVIDUAL_SPRITES}=await mod("individual-sprite-registry-current.mjs");
const {loadIndividualSprite,individualSpriteReady,individualSpriteForHeading,drawIndividualWeapon}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj,drawLot3Arme,jaugePnj}=await mod("contenu-lot3-v142.mjs"),{drawLot4Poste,drawLot4Arme}=await mod("contenu-lot4-v143.mjs");
const {drawLot2Arme}=await mod("contenu-lot2-v142.mjs"),{drawArmeBlockout}=await mod("armes-v142.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {sceneOf,clearLine,canExtract}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
const {groundScale,setContextProjection,depthSorted}=await mod("mission-projection.mjs");
const {grilleDe}=await mod("grille-v144.mjs"),{individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {dessinerTerrain}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers}=await mod("quartiers-v144.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {loadHangarSprites,drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest}=await mod("hangar-art.mjs");
const {drawInteractivePropLabel}=await mod("interactive-prop-art-v164.mjs"),{drawEquipmentPropLabel}=await mod("interactive-prop-art-v165.mjs");
const {loadOutpostFixtures,drawOutpostFixtures,drawOutpostFreight,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {loadOutpostContacts,drawOutpostMine}=await mod("outpost-contacts.mjs");
const {environmentPropArtwork}=await mod("environment-prop-art-v166.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs"),{extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,loadFieldCaseArt,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const {drawEvolutionProjectile}=await mod("ordnance-art.mjs"),{drawUtilityEffect}=await mod("utility-art.mjs");
const {drawFieldFx}=await mod("field-fx.mjs"),{refreshFieldSettings}=await mod("field-audio.mjs");
const {observeField,signalField}=await mod("field-cues.mjs");
const {npcObliqueArtwork,npcReadoutLayout}=await mod("npc-art-v162.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs"),{planOfSector}=await mod("film-sectors.mjs"),{SECTOR_MODULES}=await mod("survival-sector.mjs");

const subjects=[SYNTH_V168.subject,...(serviceOnly?[]:CASTS_V168.map(s=>s.subject))];
const ids=subjects.flatMap(subject=>[subject,...[0,Math.PI].map(a=>individualSpriteForHeading(subject,"three-quarter",a)?.id)]);
const resources={};
for(const id of new Set([...ids,"weapon_m41a",...[0,Math.PI].map(a=>individualSpriteForHeading(DEPTH_ENEMY,"three-quarter",a)?.id)])){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");resources[id]=loadIndividualSprite(id);
}
const hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),
  marineSprites=loadMarineSprites(),medicalSprites=loadFieldCaseArt(),outpostContacts=loadOutpostContacts();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must decode");
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
for(const [layer,images]of Object.entries(marineSprites))for(const [pose,image]of Object.entries(images))
  bySource.set(String(image.src),{id:"marine-layer:"+layer+":"+pose,anchor:[.5,.5]});
for(const pose of ["armed","arming"])bySource.set(String(outpostContacts[pose].src),{id:"existing-mine:"+pose,anchor:[.5,.5]});
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],methods=["drawImage","fillText","fillRect","strokeRect","arc"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,alpha:this.globalAlpha,
          pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
      }else calls.push({op:name,args,matrix,alpha:this.globalAlpha,fill:String(this.fillStyle),stroke:String(this.strokeStyle)});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}
  return {calls,result};
}
function actorDraw(role,fn){return function(ctx,subject,...args){
  const p=role==="player"?subject.p:role==="npc"?subject.pnj:role==="poste"?subject.poste:subject,calls=traces.get(ctx),id=p?.id??role;
  calls?.push({op:"actor-start",role,id});const result=fn(ctx,subject,...args);calls?.push({op:"actor-end",role,id});return result;
};}
const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),passStart=viewSource.indexOf("  const {COLS,ROWS}=grilleDe(s)"),
  passEnd=viewSource.indexOf("  fieldBed(",passStart),helperStart=viewSource.indexOf("function drawIndustrialCrate("),helperEnd=viewSource.indexOf("\nfunction drawChamber(",helperStart);
assert.ok(passStart>=0&&passEnd>passStart&&helperStart>=0&&helperEnd>helperStart);
function missionPass(ctx,s,cache){
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,planOfSector,SECTOR_MODULES,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:cache,hangarSprites,outpostFixtures,serviceStructures,marineSprites,medicalSprites,outpostContacts,
    warriorRemainsSprites:{},acidSprites:{},facehuggerSprites:{},lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawInteractivePropLabel,drawEquipmentPropLabel,drawEvolutionChest,
    drawOutpostFixtures,drawOutpostFreight,environmentPropArtwork,drawFloorZones,drawServiceStructures,drawFieldCase,drawEvolutionProjectile,drawUtilityEffect,drawOutpostMine,
    drawFranchiseEnemy:actorDraw("enemy",drawFranchiseEnemy),drawLot3Pnj:actorDraw("npc",drawLot3Pnj),drawLot4Poste:actorDraw("poste",drawLot4Poste),
    drawMarine:actorDraw("player",drawMarine),boucheHerosDebout:()=>null,drawArmeBlockout,drawLot2Arme,drawLot3Arme,drawLot4Arme,drawIndividualWeapon,drawFieldFx};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg","drawAcidShield","drawHuggerGrab"])scope[name]=noop;
  return vm.runInNewContext(viewSource.slice(helperStart,helperEnd)+"\n"+viewSource.slice(passStart,passEnd)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
async function render(s,cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)})){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);
  missionPass(ctx,s,cache);await decoded();missionPass(ctx,s,cache);await decoded();
  const proof=trace(ctx,()=>missionPass(ctx,s,cache));assert.equal(serializeRun(s),before,"drawing cannot change the run, RNG, camera or save");
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}

const screenSupport=(camera,actor)=>({x:actor.x-camera.ox,y:(actor.y-camera.oy)*camera.sy});
function verifyBody(rendered,actor,id,width){
  const {calls,result:camera}=rendered.proof,entry=INDIVIDUAL_SPRITES[id],expected=screenSupport(camera,actor);
  const bodies=calls.filter(c=>c.op==="drawImage"&&c.id===id);assert.equal(bodies.length,1,id+" draws once");
  const body=bodies[0],[,,w,h]=body.destination;
  close(body.pivot.x,expected.x);close(body.pivot.y,expected.y);close(w,width);
  close(h,width*resources[id].image.naturalHeight/resources[id].image.naturalWidth);
  close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  return {body,support:expected,usefulHeight:entry.alphaBounds32?width*(entry.alphaBounds32[3]-entry.alphaBounds32[1])/entry.dimensions[0]:null};
}
function verifySynth(rendered,scene){
  const {s,k,stage,facing,fixtures}=scene,{calls,result:camera}=rendered.proof,id=characterV168Id(k.type,facing);
  const subjectDraws=calls.filter(c=>c.op==="drawImage"&&(c.id===k.type||c.id.startsWith(k.type+"__")));
  const expected=screenSupport(camera,k),live=stage!=="dead"&&stage!=="saved";
  let detail={support:expected,body:null,gauge:null,order:null,ring:null};
  if(live){
    assert.equal(subjectDraws.length,1);detail={...detail,...verifyBody(rendered,k,id,INDIVIDUAL_SPRITES[id].drawWidth)};
    close(detail.usefulHeight,62.92822966507178);
    const label=stage==="waiting"?"À SECOURIR":"PNJ";
    const readout=calls.find(c=>c.op==="fillText"&&c.args[0]===label&&Math.abs(c.matrix.e-expected.x)<.002);assert.ok(readout);
    close(readout.matrix.d,1);close(readout.matrix.a,1);
    const lastActor=calls.findLastIndex(c=>c.op==="actor-end");assert.ok(calls.indexOf(readout)>lastActor,"NPC overlays follow all depth-sorted actors");
    const art=npcObliqueArtwork(rendered.canvas.getContext("2d"),k.type,facing==="west"?Math.PI:0),gauge=stage==="following"?jaugePnj(k.hp,60):null;
    const layout=npcReadoutLayout(art,gauge);close(readout.args[2],layout.labelY);
    if(gauge){
      const painted=calls.find(c=>c.op==="fillRect"&&c.fill===gauge.couleur&&Math.abs(c.matrix.e-expected.x)<.002);assert.ok(painted);
      close(painted.args[2],Math.round(layout.gauge.largeur*gauge.ratio));close(painted.matrix.d,1);
      detail.gauge={hp:k.hp,maximum:60,ratio:gauge.ratio,color:gauge.couleur,layout:layout.gauge,painted};
    }
    const ring=calls.find(c=>c.op==="arc"&&c.args[2]===44&&Math.abs(c.matrix.e-expected.x)<.002&&Math.abs(c.matrix.f-expected.y)<.002);
    if(stage==="waiting"){assert.ok(ring);close(ring.matrix.d,camera.sy);detail.ring=ring;}else assert.equal(ring,undefined);
    if(fixtures.length){
      const rear=calls.find(c=>c.op==="actor-end"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="rear").id),
        front=calls.find(c=>c.op==="actor-start"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="front").id);
      assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(detail.body)&&calls.indexOf(detail.body)<calls.indexOf(front));
      detail.order=["rear existing enemy","service synth","front existing enemy","deferred label and health gauge"];
    }
  }else{
    assert.equal(subjectDraws.length,0,"dead or saved synth must not leave a standing sprite");
    const lost=calls.filter(c=>c.op==="fillText"&&c.args[0]==="PERDU");assert.equal(lost.length,stage==="dead"?1:0);
    if(stage==="dead")assert.equal(k.hp,0);else assert.equal(k.state,"sauve");
  }
  return {...detail,id,state:k.state,hp:k.hp,score:s.chestRewards.score};
}
function board(title,subtitle,count){
  const canvas=createCanvas(1400,130+count*560),ctx=canvas.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText(title,24,38);
  ctx.fillStyle="#abc3b9";ctx.font="16px sans-serif";ctx.fillText(subtitle,24,66);
  ctx.fillText("Scène ×1, détail ×2 · passe réelle de view.mjs · scènes préparées, sans parcours navigateur",24,91);
  return {canvas,ctx};
}
function rowOnBoard(b,index,rendered,detail,title,lines){
  const {ctx}=b,y=126+index*560;ctx.fillStyle="#e4eee6";ctx.font="bold 17px sans-serif";ctx.fillText(title,24,y-10);ctx.drawImage(rendered.canvas,24,y);
  const crop={x:Math.round(detail.support.x-105),y:Math.round(detail.support.y-135),width:210,height:180};
  ctx.drawImage(rendered.canvas,crop.x,crop.y,crop.width,crop.height,950,y,420,360);ctx.strokeStyle="#58766c";ctx.strokeRect(950,y,420,360);
  ctx.fillStyle="#abc3b9";ctx.font="15px sans-serif";for(const [i,line]of lines.entries())ctx.fillText(line,950,y+389+i*26);
  return crop;
}
const synthRows=[
  {stage:"waiting",facing:"east",text:"Attente · flanc est · anneau de contact au sol"},
  {stage:"waiting",facing:"west",text:"Attente · flanc ouest · image distincte, aucun miroir"},
  {stage:"following",facing:"east",health:60,depth:true,text:"Contact réel · suivi · PV 60/60 · profondeur et lecture au-dessus des acteurs"},
  {stage:"following",facing:"west",health:30,text:"Suivi · flanc ouest · PV préparés à 30/60, jauge liée à l’état"},
  {stage:"dead",facing:"west",text:"Contact fatal réel · marque PERDU historique · aucune prime"},
  {stage:"saved",facing:"east",text:"Placement déclaré à la vraie sortie · extraction réelle · prime unique de 400 points"}
];
const checks=[],files=[],synthBoard=board("V168 · Synthétique de service","Archives · graine native 15 · synthétique original non armé · pose statique",synthRows.length);
for(const [index,row]of synthRows.entries()){
  const scene=createSynthV168Scene(row),before=serializeRun(scene.s),rendered=await render(scene.s),detail=verifySynth(rendered,scene);
  assert.equal(serializeRun(restoreRun(before)),before);
  const crop=rowOnBoard(synthBoard,index,rendered,detail,row.text,["État : "+scene.k.state+" · PV "+scene.k.hp+"/60",row.stage==="saved"?"Support replacé à la sortie réelle":"Identité et support issus de la graine 15","Sauvegarde et RNG inchangés au rendu"]);
  checks.push({subjectId:SYNTH_V168.subject,kind:"npc",mission:"mission_salvage",seed:15,stage:row.stage,facing:row.facing,staged:scene.staged,
    depthFixtures:scene.fixtures,camera:rendered.proof.result,saveUnchanged:true,resumedUnchanged:true,saveHash:sha(before),crop,detail,file:"service-synth-states.png"});
}
writeFileSync(out+"service-synth-states.png",synthBoard.canvas.toBuffer("image/png"));files.push("service-synth-states.png");

if(!serviceOnly){
  const castsBoard=board("V168 · Deux flancs ouest de variantes NECA","Archives · deux identités déjà présentes · aucun nouvel ennemi ni changement de caractéristiques",CASTS_V168.length);
  for(const [index,spec]of CASTS_V168.entries())for(const [side,projection]of [["west","three-quarter"],["east","three-quarter"],["west","topdown"]]){
    const scene=createCastV168Scene(spec,{side,projection}),before=serializeRun(scene.s),rendered=await render(scene.s),entry=individualSpriteForHeading(spec.subject,projection,side==="west"?Math.PI:0);
    assert.ok(entry);assert.equal(serializeRun(restoreRun(before)),before);
    let detail={id:entry.id,support:screenSupport(rendered.proof.result,scene.e)};
    if(projection==="three-quarter"){
      detail={...detail,...verifyBody(rendered,scene.e,entry.id,scene.e.r*entry.widthFactor)};
      assert.equal(rendered.proof.calls.filter(c=>c.op==="drawImage"&&c.id.startsWith(spec.subject)&&c.id!==entry.id).length,0);
      if(side==="west"){
        assert.equal(entry.mirrorSafe,false);assert.equal(entry.runtimeUse,"authored_character_direction");
        detail.crop=rowOnBoard(castsBoard,index,rendered,detail,spec.label+" · flanc ouest indépendant",["Rayon de collision inchangé : "+scene.e.r,"Hauteur utile : "+detail.usefulHeight.toFixed(2)+" px","Est et vue du dessus conservés"]);
      }
    }
    checks.push({subjectId:spec.subject,kind:"enemy",side,projection,staged:scene.staged,camera:rendered.proof.result,saveUnchanged:true,resumedUnchanged:true,saveHash:sha(before),detail,
      ...(side==="west"&&projection==="three-quarter"?{file:"caste-west-states.png"}:{})});
  }
  writeFileSync(out+"caste-west-states.png",castsBoard.canvas.toBuffer("image/png"));files.push("caste-west-states.png");
}

// Reuse the exact V167 registry and renderer modules, with historical source
// art still on disk. Other dependencies are shared and named in the receipt.
const historical=new Map();
async function baselineModule(name){
  if(historical.has(name))return historical.get(name).module;
  const source=execFileSync("git",["show",BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+(historical.get(path.slice(2))?.url??String(new URL(path,pathToFileURL(root+"prototype/"+name))))+quote);
  const url="data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"),module=await import(url);historical.set(name,{url,module});return module;
}
await baselineModule("individual-sprite-registry-current.mjs");
const oldIndividual=await baselineModule("individual-sprites-v145.mjs");
await baselineModule("npc-art-v162.mjs");
const oldNpc=await baselineModule("contenu-lot3-v142.mjs"),oldEnemy=await baselineModule("franchise-art.mjs");
for(const subject of subjects){oldIndividual.loadIndividualSprite(subject);const east=oldIndividual.individualSpriteForHeading(subject,"three-quarter",0);if(east)oldIndividual.loadIndividualSprite(east.id);}
await decoded();
async function withAvailability(id,mode,paint){
  const r=resources[id],saved={image:r.image,failed:r.failed};if(mode==="pending")r.image={complete:false,naturalWidth:0,naturalHeight:0};if(mode==="failed")r.failed=true;
  try{return await paint();}finally{Object.assign(r,saved);}
}
function isolatedPixels(scene,draw){
  const s=scene.s,p=scene.k??scene.e,canvas=createCanvas(300,220),ctx=canvas.getContext("2d");ctx.fillStyle="#213133";ctx.fillRect(0,0,300,220);
  setContextProjection(ctx,scene.projection);ctx.translate(150,145);ctx.scale(1,groundScale(scene.projection));ctx.translate(-p.x,-p.y);
  if(scene.k)draw(ctx,s);else draw(ctx,p,s.p,s.tick);return ctx.getImageData(0,0,300,220).data;
}
const parity=[];
for(const facing of ["east","west"])for(const mode of ["overhead","pending","failed"]){
  const scene=createSynthV168Scene({stage:"following",facing,health:30,projection:mode==="overhead"?"topdown":"three-quarter"}),id=characterV168Id(SYNTH_V168.subject,facing);
  await withAvailability(id,mode,()=>{
    const prior=isolatedPixels(scene,oldNpc.drawLot3Pnj),current=isolatedPixels(scene,drawLot3Pnj);assert.ok(Buffer.from(prior).equals(Buffer.from(current)),[SYNTH_V168.subject,facing,mode].join(" "));
    parity.push({subjectId:SYNTH_V168.subject,facing,mode,pixelsIdentical:true,sha256:sha(current)});
  });
}
if(!serviceOnly)for(const spec of CASTS_V168)for(const mode of ["east","overhead","pending","failed"]){
  const scene=createCastV168Scene(spec,{side:mode==="east"?"east":"west",projection:mode==="overhead"?"topdown":"three-quarter"}),id=characterV168Id(spec.subject,"west");
  await withAvailability(id,mode,()=>{
    const prior=isolatedPixels(scene,oldEnemy.drawFranchiseEnemy),current=isolatedPixels(scene,drawFranchiseEnemy);assert.ok(Buffer.from(prior).equals(Buffer.from(current)),[spec.subject,mode].join(" "));
    parity.push({subjectId:spec.subject,mode,pixelsIdentical:true,sha256:sha(current)});
  });
}
const transitions=[];
for(const subject of subjects){
  const npc=subject===SYNTH_V168.subject,scene=npc?createSynthV168Scene({facing:"west"}):createCastV168Scene(CASTS_V168.find(s=>s.subject===subject)),
    id=characterV168Id(subject,"west"),frames=[];let cache;
  for(const mode of ["pending","ready","failed","ready"]){
    const rendered=await withAvailability(id,mode,()=>render(scene.s,cache));cache=rendered.cache;
    const count=rendered.proof.calls.filter(c=>c.op==="drawImage"&&c.id===id).length;assert.equal(count,mode==="ready"?1:0);
    assert.equal(rendered.proof.calls.filter(c=>c.op==="drawImage"&&c.id===characterV168Id(subject,"east")).length,0,"west unavailability never borrows or mirrors east");
    frames.push({mode,hash:sha(rendered.pixels()),bodyCount:count,camera:{...rendered.proof.result}});
  }
  for(const frame of frames)assert.deepEqual(frame.camera,frames[0].camera);
  assert.notEqual(frames[0].hash,frames[1].hash);assert.equal(frames[0].hash,frames[2].hash);assert.equal(frames[1].hash,frames[3].hash);
  transitions.push({subjectId:subject,side:"west",cameraUnchanged:true,failedRestoresPendingPixels:true,recoveredRestoresReadyPixels:true,frames});
}
const report={version:168,passed:true,method:"Actual view.mjs Archives terrain and actor pass on @napi-rs/canvas, with decoded PNGs and traced native transforms.",completeScope:!serviceOnly,
  reproduction:{command:"node scripts/render_casts_synth_v168.mjs [output-directory] [service]",dependency:"@napi-rs/canvas",dependencyResolution:"CODEX_PRIMARY_RUNTIME_NODE_MODULES or normal Node resolution"},
  inputs:{baselineCommit:BASELINE,runtimeSources:["prototype/view.mjs","prototype/core.mjs","prototype/contenu-lot3-v142.mjs","prototype/npc-art-v162.mjs","prototype/franchise-art.mjs","prototype/individual-sprites-v145.mjs","scripts/npc_v167_fixtures.mjs","scripts/casts_synth_v168_fixtures.mjs","scripts/render_casts_synth_v168.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))}))},
  sourceAssets:[...new Set(ids)].map(id=>({id,path:INDIVIDUAL_SPRITES[id].path,sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),checks,parity:{baselineCommit:BASELINE,pixelsIdentical:true,cases:parity},transitions,files,
  limits:["Native staged snapshots; no browser, network, mobile performance or human playtest.",
    "The service synth is selected by the real Archives seed 15 and retains its native support except for the explicitly declared extraction fixture. Camera relocations are collision-valid but are not a walked route.",
    "Contact and casualty use existing PNJ rules. Full and half health are declared inputs, not a narrated damage sequence; the contact probe is removed after death for legibility. Extraction relocates the following NPC to the actual exit and invokes the real one-time reward rule.",
    "Snake and Rhino are two existing licensed collectible variants. Enemies are inserted as roster probes at 300 seconds, not replayed natural spawns. No roster, collision, stats or spawn rule is changed.",
    "Each new flank remains a static authored view. There is no mirror, complete cycle or eight-direction claim; stature and foot contacts are visual estimates, not measured 3D dimensions.",
    "Historical pixel checks use exact V167 registry/rendering modules and existing source assets, with shared current dependencies. They do not compare the entire prior application.",
    "Unrelated HUD, darkness, pickups, shoulder lamp, sentries and the input loop are not exercised."]};
writeFileSync(out+"casts-synth-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,pixelParityCases:parity.length,availabilitySequences:transitions.length,files:[...files,"casts-synth-runtime-review.json"],out}));
