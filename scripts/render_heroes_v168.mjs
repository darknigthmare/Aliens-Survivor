// Native staged evidence for the actual terrain/actor/weapon/field-FX pass.
// Usage: node scripts/render_heroes_v168.mjs [output-directory] [subject-id]
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import assert from "node:assert/strict";
import {HERO_V168,heroV168Id,createHeroV168Scene,HERO_DEPTH_ENEMY} from "./hero_v168_fixtures.mjs";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v168/")+"/";
const BASELINE="54d2b6fbed0decd1283f8351cc45505bf17fffab",W=900,H=520;
const selectedHeroes=process.argv[3]?HERO_V168.filter(s=>s.subject===process.argv[3]):HERO_V168;
assert.ok(selectedHeroes.length,"unknown hero subject");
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
const {loadIndividualSprite,individualSpriteReady,individualSpriteForHeading,drawIndividualWeapon,individualHeroMuzzle}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj,drawLot3Arme}=await mod("contenu-lot3-v142.mjs"),{drawLot4Poste,drawLot4Arme}=await mod("contenu-lot4-v143.mjs");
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
const {TerrainCache}=await mod("terrain-cache.mjs"),{planOfSector}=await mod("film-sectors.mjs"),{SECTOR_MODULES}=await mod("survival-sector.mjs");

const ids=selectedHeroes.flatMap(({subject})=>[heroV168Id(subject),heroV168Id(subject,"west")]),resources={};
for(const id of [...ids,...selectedHeroes.map(s=>s.subject),"weapon_m41a",...[0,Math.PI].map(a=>individualSpriteForHeading(HERO_DEPTH_ENEMY,"three-quarter",a)?.id)]){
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
  const calls=[],methods=["drawImage","moveTo"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,alpha:this.globalAlpha,
          pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
      }else if(args[0]===0&&args[1]===-1.2)calls.push({op:"muzzle-core",matrix,alpha:this.globalAlpha});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}
  return {calls,result};
}
function actorDraw(role,fn){return function(ctx,subject,...args){
  const p=role==="player"?subject.p:subject,calls=traces.get(ctx),id=p?.id??role;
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
    drawFranchiseEnemy:actorDraw("enemy",drawFranchiseEnemy),drawLot3Pnj,drawLot4Poste,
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
function verify(rendered,scene){
  const {s,spec,side,phase,fixtures}=scene,{calls,result:camera}=rendered.proof,id=heroV168Id(spec.subject,side),entry=INDIVIDUAL_SPRITES[id],
    expected={x:s.p.x-camera.ox,y:(s.p.y-camera.oy)*camera.sy};
  const bodies=calls.filter(c=>c.op==="drawImage"&&c.id===id);
  assert.equal(bodies.length,1);assert.equal(calls.filter(c=>c.op==="drawImage"&&(c.id.startsWith("marine-layer:")||[spec.subject,"weapon_m41a",heroV168Id(spec.subject,side==="east"?"west":"east")].includes(c.id))).length,0);
  const body=bodies[0],[, ,w,h]=body.destination;
  close(body.pivot.x,expected.x);close(body.pivot.y,expected.y);close(w,entry.drawWidth);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
  close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
  close(body.alpha,s.p.invuln&&s.tick%6<3?.55:1);
  const usefulHeight=w*(entry.alphaBounds32[3]-entry.alphaBounds32[1])/entry.dimensions[0];close(usefulHeight,62.92822966507178);
  let order=null;
  if(fixtures.length){
    const rear=calls.find(c=>c.op==="actor-end"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="rear").id),
      front=calls.find(c=>c.op==="actor-start"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="front").id);
    assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));order=["rear existing enemy","hero","front existing enemy"];
  }
  const flashes=calls.filter(c=>c.op==="muzzle-core");
  if(phase==="firing"){
    assert.equal(flashes.length,1);const socket=individualHeroMuzzle(rendered.canvas.getContext("2d"),s,{id:"pulse",angle:s.p.marineHeading,
      emitter:{kind:"player_primary",crewId:s.crewId,weaponId:s.weaponId}});assert.ok(socket);
    close(flashes[0].matrix.e,expected.x+socket.x);close(flashes[0].matrix.f,expected.y+socket.y);
    close(flashes[0].matrix.a,Math.cos(socket.angle));close(flashes[0].matrix.b,Math.sin(socket.angle));
    close(flashes[0].matrix.c,-Math.sin(socket.angle));close(flashes[0].matrix.d,Math.cos(socket.angle));
  }
  const mines=calls.filter(c=>c.op==="drawImage"&&c.id.startsWith("existing-mine:"));
  if(phase==="deployed"){
    assert.equal(mines.length,1);close(mines[0].matrix.d,camera.sy);assert.ok(calls.indexOf(mines[0])<calls.indexOf(body));
  }
  return {id,phase,state:s.state,hp:s.p.hp,ammo:s.p.ammo,reload:s.p.reload,shot:s.shot,mines:s.mines.length,bullets:s.bullets.length,
    support:expected,usefulHeight,body,order,flashes,groundMines:mines,staticPose:true};
}

const checks=[],files=[];
for(const spec of selectedHeroes){
  const rows=spec.subject==="class_tech"?[
    {phase:"idle",side:"east",text:"Repos · flanc est · kit Mines"},
    {phase:"moving",side:"west",text:"Déplacement réel · flanc ouest · pose statique"},
    {phase:"deployed",side:"east",depth:true,text:"Mine réellement posée au sol · profondeur des acteurs"},
    {phase:"damaged",side:"west",text:"Contact réel · clignotement de protection conservé"},
    {phase:"dead",side:"east",text:"Contact fatal · dernière pose conservée, aucun cycle de mort"}
  ]:[
    {phase:"idle",side:"east",depth:true,text:"Repos · M41A intégrée · profondeur des acteurs"},
    {phase:"firing",side:"east",reduced:false,text:"Tir automatique réel · flash au canon · effets complets"},
    {phase:"firing",side:"west",reduced:true,text:"Tir automatique réel · flanc ouest · effets réduits"},
    {phase:"reload",side:"west",text:"Recharge réelle · même pose statique"},
    {phase:"dead",side:"west",text:"Contact fatal · dernière pose conservée, aucun cycle de mort"}
  ];
  const board=createCanvas(1400,130+rows.length*560),ctx=board.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,board.width,board.height);
  ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText("V168 · "+spec.label,24,38);
  ctx.fillStyle="#abc3b9";ctx.font="16px sans-serif";ctx.fillText("Extraction · graine "+spec.seed+" · passe réelle de view.mjs · deux flancs statiques",24,66);
  ctx.fillText("Scène ×1, détail ×2 · règles existantes · scènes préparées, sans parcours navigateur",24,91);
  for(const [index,row]of rows.entries()){
    reduced=row.reduced??true;refreshFieldSettings(true);
    const scene=createHeroV168Scene(spec,row),before=serializeRun(scene.s),rendered=await render(scene.s),detail=verify(rendered,scene),y=126+index*560;
    assert.equal(serializeRun(restoreRun(before)),before);ctx.fillStyle="#e4eee6";ctx.font="bold 17px sans-serif";ctx.fillText(row.text,24,y-10);ctx.drawImage(rendered.canvas,24,y);
    const crop={x:Math.round(detail.support.x-105),y:Math.round(detail.support.y-120),width:210,height:170};
    ctx.drawImage(rendered.canvas,crop.x,crop.y,crop.width,crop.height,950,y,420,340);ctx.strokeStyle="#58766c";ctx.strokeRect(950,y,420,340);
    ctx.fillStyle="#abc3b9";ctx.font="15px sans-serif";ctx.fillText("État : "+scene.s.state+" · PV "+scene.s.p.hp,950,y+371);
    ctx.fillText("Kit : "+spec.weaponId+" · "+scene.side,950,y+397);ctx.fillText("Simulation et sauvegarde inchangées au rendu",950,y+423);
    checks.push({subjectId:spec.subject,weaponId:spec.weaponId,mission:"mission_extract",seed:spec.seed,phase:row.phase,side:row.side,reducedEffects:reduced,
      staged:scene.staged,depthFixtures:scene.fixtures,camera:rendered.proof.result,saveUnchanged:true,resumedUnchanged:true,saveHash:sha(before),crop,detail});
  }
  const name=spec.subject==="class_tech"?"hero-technician-states.png":"hero-armorer-states.png";writeFileSync(out+name,board.toBuffer("image/png"));files.push(name);
  for(const check of checks.filter(c=>c.subjectId===spec.subject))check.file=name;
}

// Exact V167 modules, sharing current unchanged dependencies and source PNGs.
const historical=new Map();
async function baselineModule(name){
  if(historical.has(name))return historical.get(name).module;
  const source=execFileSync("git",["show",BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  let absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>{
    const prior=path==="./individual-sprites-v145.mjs"?historical.get("individual-sprites-v145.mjs")?.url:null;
    return "from "+quote+(prior??String(new URL(path,pathToFileURL(root+"prototype/"+name))))+quote;
  });
  const url="data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"),module=await import(url);historical.set(name,{url,module});return module;
}
const oldIndividual=await baselineModule("individual-sprites-v145.mjs"),oldMarine=await baselineModule("marine.mjs"),oldFx=await baselineModule("field-fx.mjs");
for(const subject of [...selectedHeroes.map(s=>s.subject),"weapon_m41a"])oldIndividual.loadIndividualSprite(subject);
await decoded();
async function withAvailability(id,mode,paint){
  const r=resources[id],saved={image:r.image,failed:r.failed};if(mode==="pending")r.image={complete:false,naturalWidth:0,naturalHeight:0};if(mode==="failed")r.failed=true;
  try{return await paint();}finally{Object.assign(r,saved);}
}
function isolatedPixels(draw,weapon,scene,fx,withCue=false){
  const s=restoreRun(serializeRun(scene.s)),canvas=createCanvas(300,220),ctx=canvas.getContext("2d");ctx.fillStyle="#213133";ctx.fillRect(0,0,300,220);
  setContextProjection(ctx,s.viewProjection);ctx.translate(150,145);ctx.scale(1,groundScale(s.viewProjection));ctx.translate(-s.p.x,-s.p.y);
  draw(ctx,s,marineSprites);weapon(ctx,s);
  if(withCue){observeField(s);signalField(s,"pulse",s.p.x,s.p.y,s.p.marineHeading);fx(ctx,s,s.p);}
  return ctx.getImageData(0,0,300,220).data;
}
const parity=[];
for(const spec of selectedHeroes)for(const side of ["east","west"])for(const mode of ["overhead","pending","failed"]){
  const scene=createHeroV168Scene(spec,{side,projection:mode==="overhead"?"topdown":"three-quarter"}),before=serializeRun(scene.s);
  await withAvailability(heroV168Id(spec.subject,side),mode,()=>{
    for(const cue of [false,...(spec.weaponId==="weapon_m41a"?[true]:[])]){
      const prior=isolatedPixels(oldMarine.drawMarine,oldIndividual.drawIndividualWeapon,scene,oldFx.drawFieldFx,cue),
        current=isolatedPixels(drawMarine,drawIndividualWeapon,scene,drawFieldFx,cue);
      assert.ok(Buffer.from(prior).equals(Buffer.from(current)),[spec.subject,side,mode,cue].join(" "));
      parity.push({subjectId:spec.subject,side,mode,muzzleCue:cue,pixelsIdentical:true,sha256:sha(current)});
    }
    assert.equal(serializeRun(scene.s),before);
  });
}
const transitions=[];
for(const spec of selectedHeroes)for(const side of ["east","west"]){
  const scene=createHeroV168Scene(spec,{side}),id=heroV168Id(spec.subject,side),frames=[];let cache;
  for(const mode of ["pending","ready","failed","ready"]){
    const rendered=await withAvailability(id,mode,()=>render(scene.s,cache));cache=rendered.cache;
    const count=rendered.proof.calls.filter(c=>c.op==="drawImage"&&c.id===id).length;assert.equal(count,mode==="ready"?1:0);
    frames.push({mode,hash:sha(rendered.pixels()),bodyCount:count,camera:{...rendered.proof.result}});
  }
  for(const frame of frames)assert.deepEqual(frame.camera,frames[0].camera);
  assert.notEqual(frames[0].hash,frames[1].hash);assert.equal(frames[0].hash,frames[2].hash);assert.equal(frames[1].hash,frames[3].hash);
  transitions.push({subjectId:spec.subject,side,cameraUnchanged:true,failedRestoresPendingPixels:true,recoveredRestoresReadyPixels:true,frames});
}
const report={version:168,passed:true,method:"Actual view.mjs Extraction terrain/actor/weapon/field-FX pass on @napi-rs/canvas, with decoded PNGs and traced native transforms.",
  selectedSubjects:selectedHeroes.map(s=>s.subject),completeHeroScope:selectedHeroes.length===HERO_V168.length,
  reproduction:{command:"node scripts/render_heroes_v168.mjs [output-directory] [subject-id]",dependency:"@napi-rs/canvas",dependencyResolution:"CODEX_PRIMARY_RUNTIME_NODE_MODULES or normal Node resolution"},
  inputs:{baselineCommit:BASELINE,runtimeSources:["prototype/view.mjs","prototype/core.mjs","prototype/field-cues.mjs","prototype/hero-art-v168.mjs","prototype/marine.mjs","prototype/individual-sprites-v145.mjs","prototype/field-fx.mjs","scripts/hero_v168_fixtures.mjs","scripts/render_heroes_v168.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))}))},
  sourceAssets:ids.map(id=>({id,path:INDIVIDUAL_SPRITES[id].path,sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),
  usefulDisplayHeight:62.92822966507178,checks,parity:{baselineCommit:BASELINE,pixelsIdentical:true,cases:parity},transitions,files,
  limits:["Native staged snapshots; no browser, network, mobile performance or human playtest.",
    "The two original heroes retain their existing kits and mission rules. Body selection is restricted to class_tech with Mines and arch_ship_armorer with M41A; other kits keep their historical renderer.",
    "Starting coordinates are native. Headings, empty magazine, one-hit health and two nearby depth probes are declared fixture inputs. Mine deployment, automatic fire, reload and damage/death transitions call core.step.",
    "The contact probe is removed after a damage/death transition solely to make the final player pose visible. The final standing pose matches the previous render contract; no death or reload animation is claimed.",
    "The M41A is baked into each static body; it is not a modular gun. Its visual flash is attached to the measured muzzle while projectiles, aiming and collision remain on their historical ground-plane trajectories.",
    "Two authored flanks do not provide eight aiming directions or locomotion. An explicitly attributed primary cue keeps its emission point and flank while the living player may move or turn. Other emitters retain their old sockets; exact ballistic-to-barrel alignment at all headings is not certified.",
    "Unrelated HUD, darkness, pickups, shoulder lamp, sentries and input loop are not exercised. Historical pixel parity compares the named rendering modules with current dependencies, not the entire prior application.",
    "Requested camera elevation, display stature and foot contacts are visual estimates, not measured 3D or canonical dimensions."]};
writeFileSync(out+"hero-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,pixelParityCases:parity.length,availabilitySequences:transitions.length,files:[...files,"hero-runtime-review.json"],out}));
