// Staged native evidence for V169, using the shipped view.mjs mission pass.
// Usage: node scripts/render_characters_v169.mjs [output-directory]
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {createHash} from "node:crypto";
import vm from "node:vm";
import assert from "node:assert/strict";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v169/")+"/",W=900,H=520;
const sha=value=>createHash("sha256").update(value).digest("hex"),close=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`);
const key=(subject,side)=>subject+"__three_quarter_"+side,point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const pending=[],origins=new WeakMap();let reduced=true;
mkdirSync(out,{recursive:true});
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
globalThis.localStorage={getItem:name=>name==="as-reduced-fx"?(reduced?"1":"0"):name==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {INDIVIDUAL_SPRITES,INDIVIDUAL_SPRITE_BATCHES}=await mod("individual-sprite-registry-current.mjs");
const {loadIndividualSprite,individualSpriteReady,individualSpriteForHeading,drawIndividualWeapon,individualHeroMuzzle}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj,drawLot3Arme,lot3PnjStep,lot3PnjExtract}=await mod("contenu-lot3-v142.mjs"),{drawLot4Poste,drawLot4Arme}=await mod("contenu-lot4-v143.mjs");
const {drawLot2Arme}=await mod("contenu-lot2-v142.mjs"),{drawArmeBlockout}=await mod("armes-v142.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {create,addEnemy,step,fits,sceneOf,clearLine,canExtract}=await mod("core.mjs");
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
const {observeField,primaryMeleeHeading}=await mod("field-cues.mjs");
const {TerrainCache}=await mod("terrain-cache.mjs"),{planOfSector}=await mod("film-sectors.mjs"),{SECTOR_MODULES}=await mod("survival-sector.mjs");
const MANTIS="fr_mantis_neca_2016",PROBE="fr_joe_hazard",batch=INDIVIDUAL_SPRITE_BATCHES[169];
const historicalMantisEast=JSON.parse(readFileSync(root+"data/individual-sprites-v155.json","utf8")).entries.find(entry=>entry.id===key(MANTIS,"east"));
assert.equal(Object.keys(batch??{}).length,7,"the complete V169 batch is required");
const ids=Object.keys(batch),resources={};
for(const id of [...ids,key(MANTIS,"east"),...new Set(Object.values(batch).map(e=>e.subjectId)),"weapon_m41a","weapon_cattle_prod",
  ...[0,Math.PI].map(a=>individualSpriteForHeading(PROBE,"three-quarter",a).id)])resources[id]=loadIndividualSprite(id);
const hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),
  marineSprites=loadMarineSprites(),medicalSprites=loadFieldCaseArt(),outpostContacts=loadOutpostContacts();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();for(const [id,res]of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must decode");
const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
for(const [layer,images]of Object.entries(marineSprites))for(const [pose,image]of Object.entries(images))
  bySource.set(String(image.src),{id:"marine-layer:"+layer+":"+pose,anchor:[.5,.5]});
const traces=new WeakMap();
function trace(ctx,s,paint){
  const calls=[],methods=["drawImage","moveTo","arc","fillText"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){const [x,y,w,h]=args.slice(-4);calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,alpha:this.globalAlpha,
          pivot:point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5)),rasterCache:source!==args[0]});}
      }else if(name==="moveTo"&&args[0]===0&&args[1]===-1.2)calls.push({op:"muzzle-core",matrix});
      else if(name==="arc"&&s.effects.some(e=>e.kind==="prod"&&args[0]===e.x&&args[1]===e.y&&args[2]===e.range))calls.push({op:"ground-prod",arc:args,matrix});
      else if(name==="fillText"&&["À SECOURIR","PNJ","PERDU"].includes(args[0]))calls.push({op:"npc-label",text:args[0],matrix});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);let result;
  try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}
  return {calls,result};
}
function actorDraw(role,fn){return function(ctx,subject,...args){
  const p=role==="player"?subject.p:role==="npc"?subject.pnj:subject,calls=traces.get(ctx),id=p?.id??role;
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
    drawFranchiseEnemy:actorDraw("enemy",drawFranchiseEnemy),drawLot3Pnj:actorDraw("npc",drawLot3Pnj),drawLot4Poste,
    drawMarine:actorDraw("player",drawMarine),boucheHerosDebout:()=>null,drawArmeBlockout,drawLot2Arme,drawLot3Arme,drawLot4Arme,drawIndividualWeapon,drawFieldFx};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples","drawEgg","drawAcidShield","drawHuggerGrab"])scope[name]=noop;
  return vm.runInNewContext(viewSource.slice(helperStart,helperEnd)+"\n"+viewSource.slice(passStart,passEnd)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}
async function render(s,cache=new TerrainCache({makeCanvas:()=>createCanvas(1,1)})){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),before=serializeRun(s);
  missionPass(ctx,s,cache);await decoded();missionPass(ctx,s,cache);await decoded();
  const proof=trace(ctx,s,()=>missionPass(ctx,s,cache));assert.equal(serializeRun(s),before,"drawing cannot change the run, RNG, camera or save");
  assert.equal(serializeRun(restoreRun(before)),before,"staged runs must remain valid saves");
  return {canvas,proof,cache,pixels:()=>ctx.getImageData(0,0,W,H).data};
}

function heroScene(subject,row){
  const weaponId=subject==="sergeant_apone"?"weapon_m41a":"weapon_cattle_prod",s=create(169,weaponId,"mission_salvage",subject);
  const direction=row.side==="west"?-1:1,heading=row.side==="west"?Math.PI:0,opposite=row.side==="west"?0:Math.PI;
  const staged={inputs:[],enemies:[],removed:[],initialSupport:{x:s.p.x,y:s.p.y}},fixtures=[];
  s.viewProjection="three-quarter";s.p.marineHeading=heading;s.p.marineTravelHeading=heading;s.p.angle=heading;observeField(s);
  let cue=null;
  if(row.phase==="moving"){for(let n=0;n<3;n++){const input={x:direction};staged.inputs.push(input);step(s,input);}assert.ok(s.p.marineStride>0);}
  if(["firing","past-shot","discharge","expired"].includes(row.phase)){
    const melee=weaponId==="weapon_cattle_prod",at={x:s.p.x+(melee?40:90)*direction,y:s.p.y};
    assert.ok(fits(s.grid,at.x,at.y,11)&&clearLine(s.grid,s.p,at));
    const enemy=addEnemy(s,PROBE,at.x,at.y);assert.ok(enemy);
    staged.enemies.push({id:enemy.id,type:PROBE,...at,hp:enemy.hp,role:"actual auto-attack target"});
    if(melee){s.p.marineHeading=opposite;staged.movementHeadingBefore=s.p.marineHeading;}
    cue={id:"pulse",x:s.p.x,y:s.p.y,angle:heading,emitter:{kind:"player_primary",crewId:subject,weaponId}};
    staged.inputs.push({});step(s,{});assert.equal(s.shot,1);
    if(melee){assert.equal(primaryMeleeHeading(s),heading);assert.ok(s.effects.some(e=>e.kind==="prod"));assert.equal(s.p.marineHeading,opposite);}
    else assert.equal(s.bullets.length,1);
    if(row.phase==="past-shot"){
      staged.postShotObserverMove={x:6,y:2,marineHeading:opposite};s.p.x+=6;s.p.y+=2;s.p.marineHeading=opposite;
    }
    if(row.phase==="expired"){
      const until=s.effects.find(e=>e.kind==="prod").until;s.enemies.splice(s.enemies.indexOf(enemy),1);staged.removed.push(enemy.id);
      while(s.tick<until){staged.inputs.push({});step(s,{});}assert.equal(primaryMeleeHeading(s),null);
    }
  }
  if(row.phase==="reload"){s.p.ammo=0;staged.magazineBefore=0;staged.inputs.push({reload:true});step(s,{reload:true});assert.ok(s.p.reload>0);}
  if(row.depth)for(const side of ["rear","front"]){
    const at={x:s.p.x+(side==="rear"?-65:65),y:s.p.y+(side==="rear"?-12:12)};assert.ok(fits(s.grid,at.x,at.y,11));
    const e=addEnemy(s,PROBE,at.x,at.y);assert.ok(e);fixtures.push({id:e.id,type:e.type,side,...at});
  }
  const bodySide=["past-shot","expired"].includes(row.phase)?row.side==="east"?"west":"east":row.side;
  return {s,subject,expectedId:key(subject,bodySide),support:s.p,staged,fixtures,cue,bodySide};
}
function colonScene(row){
  const s=create(2,"weapon_m41a","mission_extract"),k=s.pnj;assert.equal(k.type,"pnj_colon_survivant");s.viewProjection="three-quarter";
  const staged={nativeNpc:{x:k.x,y:k.y},observerMoves:[],calls:[],enemies:[]},move=(x,y)=>{assert.ok(fits(s.grid,x,y,s.p.r));Object.assign(s.p,{x,y});staged.observerMoves.push({x,y});};
  const direction=row.side==="west"?-1:1;move(k.x+100*direction,k.y);
  if(row.phase!=="waiting"){
    move(k.x+10*direction,k.y);lot3PnjStep(s,{event(){},move(){throw Error("nearby contact cannot relocate the colon");}});staged.calls.push("lot3PnjStep: nearby contact");assert.equal(k.state,"suit");
    move(k.x+100*direction,k.y);
  }
  if(row.phase==="lost"){
    k.hp=1;staged.healthBefore=1;const enemy=addEnemy(s,PROBE,k.x+1,k.y);assert.ok(enemy);
    staged.enemies.push({id:enemy.id,type:enemy.type,x:enemy.x,y:enemy.y});
    lot3PnjStep(s,{event(){},move(){}});staged.calls.push("lot3PnjStep: fatal contact");assert.equal(k.state,"mort");
    s.enemies.splice(s.enemies.indexOf(enemy),1);staged.removed=[enemy.id];
  }
  if(row.phase==="saved"){
    staged.extractionPlacement={x:s.exit.x,y:s.exit.y};Object.assign(k,staged.extractionPlacement);move(k.x-100,k.y);
    staged.bonus=lot3PnjExtract(s);staged.calls.push("lot3PnjExtract");assert.equal(staged.bonus,500);assert.equal(lot3PnjExtract(s),0);
  }
  return {s,subject:k.type,expectedId:["lost","saved"].includes(row.phase)?null:key(k.type,row.side),support:k,staged,fixtures:[],bodySide:row.side};
}
function mantisScene(row){
  const s=create(169,"weapon_m41a","mission_salvage"),at={x:s.p.x+(row.side==="west"?90:-90),y:s.p.y};s.viewProjection="three-quarter";
  assert.ok(fits(s.grid,at.x,at.y,10));const enemy=addEnemy(s,MANTIS,at.x,at.y);assert.ok(enemy);
  return {s,subject:MANTIS,expectedId:row.phase==="failed"?null:key(MANTIS,row.side),support:enemy,
    staged:{injectedCollectorProbe:{id:enemy.id,type:enemy.type,...at},nativePlayer:{x:s.p.x,y:s.p.y}},fixtures:[],bodySide:row.side};
}
function verify(rendered,scene,row){
  const {s,subject,expectedId,support,fixtures,cue}=scene,{calls,result:camera}=rendered.proof,
    projected={x:support.x-camera.ox,y:(support.y-camera.oy)*camera.sy};
  const bodies=calls.filter(c=>c.op==="drawImage"&&[subject,key(subject,"east"),key(subject,"west")].includes(c.id));
  assert.equal(bodies.length,expectedId?1:0);let body=null,usefulHeight=null;
  if(expectedId){
    body=bodies[0];assert.equal(body.id,expectedId);const entry=INDIVIDUAL_SPRITES[expectedId],[,,w,h]=body.destination;
    close(body.pivot.x,projected.x);close(body.pivot.y,projected.y);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
    close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
    if(entry.drawWidth)close(w,entry.drawWidth);else close(w,support.r*entry.widthFactor);
    const bounds=entry.alphaBounds32??(expectedId===historicalMantisEast.id?historicalMantisEast.alphaBounds32:null);assert.ok(bounds);
    usefulHeight=w*(bounds[3]-bounds[1])/entry.dimensions[0];
  }
  if(subject==="sergeant_apone"||subject==="arch_synth_2122"){
    assert.equal(calls.filter(c=>c.op==="drawImage"&&(c.id.startsWith("marine-layer:")||["weapon_m41a","weapon_cattle_prod"].includes(c.id))).length,0);
  }
  let depthOrder=null;
  if(fixtures.length){
    const rear=calls.find(c=>c.op==="actor-end"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="rear").id),
      front=calls.find(c=>c.op==="actor-start"&&c.role==="enemy"&&c.id===fixtures.find(e=>e.side==="front").id);
    assert.ok(rear&&front);assert.ok(calls.indexOf(rear)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));depthOrder=["rear existing enemy","hero","front existing enemy"];
  }
  const flashes=calls.filter(c=>c.op==="muzzle-core"),arcs=calls.filter(c=>c.op==="ground-prod");
  if(subject==="sergeant_apone"&&["firing","past-shot"].includes(row.phase)){
    assert.equal(flashes.length,1);const socket=individualHeroMuzzle(rendered.canvas.getContext("2d"),s,cue);assert.ok(socket);
    close(flashes[0].matrix.e,cue.x-camera.ox+socket.x);close(flashes[0].matrix.f,(cue.y-camera.oy)*camera.sy+socket.y);
    close(flashes[0].matrix.a,Math.cos(socket.angle));close(flashes[0].matrix.b,Math.sin(socket.angle));
  }
  if(subject==="arch_synth_2122"){
    assert.equal(flashes.length,0);
    if(row.phase==="discharge"){
      assert.equal(arcs.length,1);const effect=s.effects.find(e=>e.kind==="prod"),arc=arcs[0];
      assert.deepEqual(arc.arc,[effect.x,effect.y,effect.range,effect.angle-effect.half,effect.angle+effect.half]);
      close(arc.matrix.a,1);close(arc.matrix.d,camera.sy);assert.equal(primaryMeleeHeading(s),effect.angle);
    }else assert.equal(arcs.length,0);
  }
  const labels=calls.filter(c=>c.op==="npc-label").map(c=>c.text);
  if(subject==="pnj_colon_survivant"){
    assert.deepEqual(labels,row.phase==="waiting"?["À SECOURIR"]:row.phase==="following"?["PNJ"]:row.phase==="lost"?["PERDU"]:[]);
    if(body)assert.ok(calls.findIndex(c=>c.op==="npc-label")>calls.indexOf(body));
  }
  return {id:expectedId,projected,usefulHeight,body,depthOrder,flashes,groundArcs:arcs,labels,primaryMeleeHeading:primaryMeleeHeading(s),staticPose:true};
}

const boards=[
  {subject:"sergeant_apone",label:"Apone · kit M41A",file:"hero-apone-states.png",scene:heroScene,rows:[
    {phase:"idle",side:"east",depth:true,text:"Repos · flanc est · profondeur des acteurs"},
    {phase:"firing",side:"east",reduced:false,text:"Tir automatique réel · flash au canon · effets complets"},
    {phase:"firing",side:"west",text:"Tir automatique réel · flanc ouest · effets réduits"},
    {phase:"past-shot",side:"east",text:"Après le tir : corps tourné à l’ouest, ancien flash à son point d’émission"},
    {phase:"reload",side:"west",text:"Recharge réelle · même pose statique"}
  ]},
  {subject:"arch_synth_2122",label:"Synthétique de bord 2122 · kit Aiguillon",file:"hero-synth2122-states.png",scene:heroScene,rows:[
    {phase:"idle",side:"east",depth:true,text:"Repos · aiguillon intégré · profondeur des acteurs"},
    {phase:"moving",side:"west",text:"Déplacement réel · flanc ouest · aucun cycle de marche"},
    {phase:"discharge",side:"east",text:"Décharge primaire vers l’est · déplacement resté vers l’ouest"},
    {phase:"discharge",side:"west",text:"Décharge primaire vers l’ouest · déplacement resté vers l’est"},
    {phase:"expired",side:"east",text:"Arc terminé par la simulation · retour au flanc de déplacement ouest"}
  ]},
  {subject:"pnj_colon_survivant",label:"Colon survivant · PNJ existant",file:"colon-rescue-states.png",scene:(_,row)=>colonScene(row),rows:[
    {phase:"waiting",side:"east",text:"Attente · flanc est · contact natif, observateur placé à proximité"},
    {phase:"following",side:"west",text:"Contact de sauvetage réel · suit · flanc ouest · jauge existante"},
    {phase:"lost",side:"east",text:"Contact fatal réel · PERDU · aucun corps vivant ni prime"},
    {phase:"saved",side:"west",text:"Extraction appelée au point de sortie · 500 points une seule fois"}
  ]},
  {subject:MANTIS,label:"Mantis NECA 2016 · identité collector existante",file:"mantis-directions.png",scene:(_,row)=>mantisScene(row),rows:[
    {phase:"idle",side:"east",text:"Flanc est V155 conservé · rencontre placée pour le rendu"},
    {phase:"idle",side:"west",text:"Nouveau flanc ouest · image indépendante, sans miroir"},
    {phase:"failed",side:"west",text:"Échec de chargement ouest · fallback historique, sans image est retournée"}
  ]}
];
const checks=[],files=[];
for(const spec of boards){
  const board=createCanvas(1400,130+spec.rows.length*560),ctx=board.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,board.width,board.height);
  ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText("V169 · "+spec.label,24,38);
  ctx.fillStyle="#abc3b9";ctx.font="16px sans-serif";ctx.fillText("Passe réelle de view.mjs · scènes ×1, détails ×2 · poses statiques indépendantes",24,66);
  ctx.fillText("Scènes préparées sur les règles existantes · ce document ne représente pas un parcours navigateur",24,91);
  for(const [index,row]of spec.rows.entries()){
    reduced=row.reduced??true;refreshFieldSettings(true);const scene=spec.scene(spec.subject,row),before=serializeRun(scene.s),resource=resources[key(spec.subject,row.side)];
    let rendered;const wasFailed=resource.failed;if(row.phase==="failed")resource.failed=true;
    try{rendered=await render(scene.s);}finally{resource.failed=wasFailed;}
    const detail=verify(rendered,scene,row),y=126+index*560;ctx.fillStyle="#e4eee6";ctx.font="bold 17px sans-serif";ctx.fillText(row.text,24,y-10);ctx.drawImage(rendered.canvas,24,y);
    const crop={x:Math.round(detail.projected.x-105),y:Math.round(detail.projected.y-120),width:210,height:170};
    ctx.drawImage(rendered.canvas,crop.x,crop.y,crop.width,crop.height,950,y,420,340);ctx.strokeStyle="#58766c";ctx.strokeRect(950,y,420,340);
    ctx.fillStyle="#abc3b9";ctx.font="15px sans-serif";ctx.fillText("État : "+scene.s.state+" · tick "+scene.s.tick,950,y+371);
    ctx.fillText("Flanc du corps : "+scene.bodySide,950,y+397);ctx.fillText("Simulation et sauvegarde inchangées au rendu",950,y+423);
    checks.push({subjectId:spec.subject,file:spec.file,phase:row.phase,side:row.side,mission:scene.s.missionId,seed:spec.subject==="pnj_colon_survivant"?2:169,
      reducedEffects:reduced,staged:scene.staged,depthFixtures:scene.fixtures,camera:rendered.proof.result,saveUnchanged:true,resumedUnchanged:true,saveHash:sha(before),crop,detail});
  }
  writeFileSync(out+spec.file,board.toBuffer("image/png"));files.push(spec.file);
}
const transitions=[];
for(const subject of ["sergeant_apone","arch_synth_2122"])for(const side of ["east","west"]){
  const scene=heroScene(subject,{phase:"idle",side}),id=key(subject,side),resource=resources[id],saved={image:resource.image,failed:resource.failed},frames=[];let cache;
  for(const mode of ["pending","ready","failed","ready"]){
    Object.assign(resource,saved);if(mode==="pending")resource.image={complete:false,naturalWidth:0,naturalHeight:0};if(mode==="failed")resource.failed=true;
    try{
      const rendered=await render(scene.s,cache);cache=rendered.cache;const count=rendered.proof.calls.filter(c=>c.op==="drawImage"&&c.id===id).length;assert.equal(count,mode==="ready"?1:0);
      frames.push({mode,hash:sha(rendered.pixels()),bodyCount:count,camera:{...rendered.proof.result}});
    }finally{Object.assign(resource,saved);}
  }
  for(const frame of frames)assert.deepEqual(frame.camera,frames[0].camera);
  assert.notEqual(frames[0].hash,frames[1].hash);assert.equal(frames[0].hash,frames[2].hash);assert.equal(frames[1].hash,frames[3].hash);
  transitions.push({subjectId:subject,side,cameraUnchanged:true,failedRestoresPendingPixels:true,recoveredRestoresReadyPixels:true,frames});
}
const report={version:169,passed:true,method:"Actual view.mjs Extraction/Archives terrain, depth-sorted actors, weapons and field-FX pass on @napi-rs/canvas with decoded PNGs and traced native transforms.",
  fixtureReview:{idleDepthProbesSeparated:true,horizontalOffsets:[-65,65],verticalOffsets:[-12,12],reason:"Move the two existing depth probes away from each resting hero so its complete idle silhouette remains reviewable; runtime and attack fixtures are unchanged."},
  reproduction:{command:"node scripts/render_characters_v169.mjs [output-directory]",dependency:"@napi-rs/canvas",dependencyResolution:"CODEX_PRIMARY_RUNTIME_NODE_MODULES or normal Node resolution"},
  inputs:{baseCommit:"1e7af1d78674fe41b3b3af18d73e1fb4721b2d95",runtimeSources:["prototype/view.mjs","prototype/core.mjs","prototype/field-cues.mjs","prototype/hero-art-v168.mjs","prototype/hero-art-v169.mjs",
    "prototype/marine.mjs","prototype/individual-sprites-v145.mjs","prototype/npc-art-v162.mjs","prototype/franchise-art.mjs","prototype/field-fx.mjs","scripts/render_characters_v169.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))}))},
  sourceAssets:[...ids,key(MANTIS,"east")].map(id=>({id,path:INDIVIDUAL_SPRITES[id].path,sha256:sha(readFileSync(INDIVIDUAL_SPRITES[id].src))})),checks,transitions,files,
  limits:["Native staged snapshots; no browser, network, mobile performance or human playtest.",
    "Seven new PNGs are static authored flanks. They do not provide locomotion, reloading, death or melee-strike animation, eight directions or measured 3D geometry.",
    "Two existing heroes opt in only with their painted primary kits. Other kits and loading failures keep the existing fallback renderers.",
    "The cattle prod is baked into the synthetic body. Only its own attributed live primary effect temporarily chooses the attack-facing flank; support, old or restored effects never infer an owner. The arc, damage, stun, range, timing and player movement heading keep the existing simulation.",
    "The M41A visual muzzle follows the measured socket of the emitted body flank and world position. Existing projectiles still use the ground-plane trajectory; no arbitrary-angle ballistic-to-barrel alignment is certified.",
    "Hero positions begin at native Archives spawns. Attack targets, depth probes, empty magazine and the post-shot observer move are declared fixture inputs; firing, melee, movement, reload and effect expiry call core.step.",
    "The colon spawns naturally for Extraction seed 2. Observer moves, one-hit health and placement at the extraction point are declared fixtures. Rescue, loss and one-time bonus call the existing PNJ rules. The fatal probe is removed for legibility.",
    "Mantis contacts are deliberately placed in Archives to inspect the existing identity. These frames do not claim a naturally reached spawn or change its 300-second eligibility.",
    "Unrelated HUD, darkness, pickups, shoulder lamp, sentries and input loop are not exercised. Camera elevation, on-screen stature and foot anchors are visual estimates, not canonical measured dimensions."]};
writeFileSync(out+"characters-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,availabilitySequences:transitions.length,files:[...files,"characters-runtime-review.json"],out}));
