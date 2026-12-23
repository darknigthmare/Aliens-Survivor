// Native renderer evidence. Staged snapshots of the real Archives seed 5,
// not browser gameplay. Usage: node scripts/render_npc_v162.mjs [output-dir]
// @napi-rs/canvas is resolved through the shared runtime when available.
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
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v162/")+"/";
const V161_BASELINE="737d9081276a389dc6bc49d575c38b01e3e4c529";
const MEDIC="pnj_medecin_colonie",TECH="pnj_technicien_poste",SYNTH="fr_wy_combat_synth";
const oblique=(id,facing="east")=>id+"__three_quarter_"+facing,subjects=[SYNTH,TECH,MEDIC];
const deliveredFacings=subject=>subject===SYNTH?["east"]:["east","west"];
const sha=value=>createHash("sha256").update(value).digest("hex");
const close=(a,b)=>assert.ok(Math.abs(a-b)<.002,`${a} != ${b}`);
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
const {create,sceneOf,clearLine,canExtract}=await mod("core.mjs");
const {serializeRun}=await mod("save.mjs");
const {groundScale,setContextProjection,depthSorted}=await mod("mission-projection.mjs");
const {grilleDe}=await mod("grille-v144.mjs");
const {individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {dessinerTerrain}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers}=await mod("quartiers-v144.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {loadHangarSprites,drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest}=await mod("hangar-art.mjs");
const {loadOutpostFixtures,drawOutpostFixtures,drawFloorZones}=await mod("outpost-fixtures.mjs");
const {loadOutpostStructure,drawServiceStructures}=await mod("outpost-structure.mjs");
const {doorPressureStatus}=await mod("door-pressure.mjs");
const {extractionStatus}=await mod("extraction-hold.mjs");
const {drawFieldCase,fieldCaseCapacity,withinCaseReach}=await mod("field-case.mjs");
const resources={};
for(const subject of subjects)for(const id of [subject,...deliveredFacings(subject).map(facing=>oblique(subject,facing))]){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");
  resources[id]=loadIndividualSprite(id);
}
assert.equal(INDIVIDUAL_SPRITES[oblique(SYNTH,"west")],undefined,"no rejected synthetic west attempt may enter this proof");
const reference=INDIVIDUAL_SPRITES.fr_colonial_agent__three_quarter_east;
assert.ok(reference,"V160 stature reference must remain available");
resources[reference.id]=loadIndividualSprite(reference.id);
const hangarSprites=loadHangarSprites(),outpostFixtures=loadOutpostFixtures(),serviceStructures=loadOutpostStructure(),marineSprites=loadMarineSprites();
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();
for(const [id,res] of Object.entries(resources))assert.ok(individualSpriteReady(res),id+" must be decoded");

const bySource=new Map(Object.values(INDIVIDUAL_SPRITES).map(e=>[String(e.src),e]));
for(const [layer,images] of Object.entries(marineSprites))for(const [pose,image] of Object.entries(images))
  bySource.set(String(image.src),{id:"marine-layer:"+layer+":"+pose,anchor:[.5,.5]});
const point=(m,x,y)=>({x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f});
const npcLabels=new Set(["À SECOURIR","ALLIÉ","PNJ","ATELIER ×3","ATELIER FERMÉ"]);
const traces=new WeakMap();
function trace(ctx,paint){
  const calls=[],methods=["drawImage","fillText","fillRect","strokeRect","arc"],originals={};
  for(const name of methods){
    originals[name]=ctx[name];ctx[name]=function(...args){
      const m=this.getTransform(),matrix={a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f};
      if(name==="drawImage"){
        const source=origins.get(args[0])??args[0],entry=bySource.get(String(source?.src));
        if(entry){
          const [x,y,w,h]=args.slice(-4),pivot=point(matrix,x+w*(entry.anchor?.[0]??.5),y+h*(entry.anchor?.[1]??.5));
          calls.push({op:name,id:entry.id,destination:[x,y,w,h],matrix,pivot,rasterCache:source!==args[0]});
        }
      }else if(name==="fillText"?npcLabels.has(String(args[0])):
        name==="arc"?args[2]===44:Math.abs(matrix.a-1)<.00001&&Math.abs(matrix.d-1)<.00001)
        calls.push({op:name,args,matrix,color:name==="strokeRect"?this.strokeStyle:this.fillStyle,lineWidth:this.lineWidth});
      return originals[name].apply(this,args);
    };
  }
  traces.set(ctx,calls);
  let result;try{result=paint();}finally{traces.delete(ctx);for(const name of methods)ctx[name]=originals[name];}
  return {calls,result};
}

// Execute the actual mission terrain/actor/annotation pass, without importing
// the DOM bootstrapping at the top of view.mjs. Unrelated effects remain inert.
const viewSource=readFileSync(root+"prototype/view.mjs","utf8"),passStart=viewSource.indexOf("  const {COLS,ROWS}=grilleDe(s)"),
  passEnd=viewSource.indexOf("  drawAcidShield(ctx,s,reducedOrdnance);",passStart);
assert.ok(passStart>=0&&passEnd>passStart);
function missionPass(ctx,s){
  const noop=()=>{},scope={ctx,s,canvas:ctx.canvas,station:false,brood:false,containment:false,drill:false,patrol:false,
    groundScale,setContextProjection,depthSorted,dessinerTerrain,dessinerCaseQuartier,dessinerQuartiers,dessinerArchitectureQuartiers,TILE:32,SURVIVAL_APC_MISSION:"unused",
    grilleDe,entryParams:new URLSearchParams(),terrainCache:{draw:()=>false},hangarSprites,outpostFixtures,serviceStructures,marineSprites,
    warriorRemainsSprites:{},outpostContacts:{},medicalSprites:{},lureSprite:{},medicalButton:{setAttribute:noop},lureCount:{},lureButton:{},
    fieldCaseCapacity,withinCaseReach,clearLine,individualTerrainImages,sceneOf,doorPressureStatus,canExtract,extractionStatus,
    refreshFieldSettings:()=>true,enemyInView:()=>true,isEnemyConcealed:()=>false,
    drawDeckTile,drawBulkhead,drawRelay,drawArchive,drawEvolutionChest,drawOutpostFixtures,drawFloorZones,drawServiceStructures,
    drawFieldCase,drawFranchiseEnemy:(context,e,...args)=>{
      const pivot=point(context.getTransform(),e.x,e.y),calls=traces.get(context);calls?.push({op:"enemy-start",id:e.id,type:e.type,pivot});
      const result=drawFranchiseEnemy(context,e,...args);calls?.push({op:"enemy-end",id:e.id,type:e.type,pivot});return result;
    },drawLot3Pnj,drawLot4Poste,drawMarine,drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples"])scope[name]=noop;
  return vm.runInNewContext(viewSource.slice(passStart,passEnd)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}

const initial=create(5,"weapon_m41a","mission_salvage");
assert.equal(initial.pnj.type,MEDIC);assert.equal(initial.poste.type,TECH);
const originalPositions={medic:{x:initial.pnj.x,y:initial.pnj.y},technician:{x:initial.poste.x,y:initial.poste.y}};
function alphaBounds32(image){
  const c=createCanvas(image.naturalWidth,image.naturalHeight),ctx=c.getContext("2d");ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,c.width,c.height).data,bounds=[c.width,c.height,0,0];
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(rgba[(y*c.width+x)*4+3]>=32){
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x+1);bounds[3]=Math.max(bounds[3],y+1);
  }
  return bounds;
}
const referenceBounds=alphaBounds32(resources[reference.id].image);
const targetHeight=ROSTER_BY_ID.fr_colonial_agent.r*reference.widthFactor*(referenceBounds[3]-referenceBounds[1])/reference.dimensions[0];
const scales=subjects.flatMap(subject=>deliveredFacings(subject).map(facing=>{
  const e=INDIVIDUAL_SPRITES[oblique(subject,facing)],width=subject===SYNTH?ROSTER_BY_ID[SYNTH].r*e.widthFactor:e.drawWidth;
  assert.deepEqual(alphaBounds32(resources[e.id].image),e.alphaBounds32,"delivered alpha bounds match the original PNG");
  const height=width*(e.alphaBounds32[3]-e.alphaBounds32[1])/e.dimensions[0];close(height,targetHeight);
  return {id:e.id,canvasWidth:width,alphaHeight:height,alphaWidth:width*(e.alphaBounds32[2]-e.alphaBounds32[0])/e.dimensions[0],anchor:e.anchor};
}));
function scenario({active=false,critical=false,actors=false,facing="east"}){
  const s=create(5,"weapon_m41a","mission_salvage");s.viewProjection="three-quarter";
  // Camera position only; PNJ support points remain exactly as created by seed 5.
  Object.assign(s.p,{x:facing==="west"?720:1104,y:448});
  if(active)Object.assign(s.pnj,{state:"suit",hp:critical?10:30});
  if(active)Object.assign(s.poste,{state:critical?"epuise":"service",uses:critical?0:3});
  const fixtures=[];
  if(actors){
    for(const [field,k] of [["medic",s.pnj],["technician",s.poste]])for(const front of [true,false]){
      const enemy={id:7000+fixtures.length,type:SYNTH,x:k.x+(front?22:-22)*(facing==="west"?-1:1),y:k.y+(front?22:-22),
        r:ROSTER_BY_ID[SYNTH].r,hp:ROSTER_BY_ID[SYNTH].hp,rTicks:0,rWindup:0};
      fixtures.push({field,side:front?"front":"rear",...enemy});s.enemies.push(enemy);
    }
  }
  return {s,fixtures};
}

function verify(proof,s,fixtures,facing="east"){
  const {calls,result:camera}=proof,world=p=>({x:p.x-camera.ox,y:(p.y-camera.oy)*camera.sy});
  const actorCalls=calls.filter(c=>c.op==="drawImage"),checks=[];
  for(const [field,subject] of [["pnj",MEDIC],["poste",TECH]]){
    const k=s[field],entry=INDIVIDUAL_SPRITES[oblique(subject,facing)],bodies=actorCalls.filter(c=>c.id===entry.id);
    assert.equal(bodies.length,1,"one body per NPC, without a second painter");
    const body=bodies[0],[x,y,w,h]=body.destination,expected=world(k);
    close(body.pivot.x,expected.x);close(body.pivot.y,expected.y);close(w,entry.drawWidth);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
    close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
    const top=point(body.matrix,x,y+h*entry.alphaBounds32[1]/entry.dimensions[1]).y;
    const atSupport=c=>Math.abs(c.matrix.e-expected.x)<.002&&Math.abs(c.matrix.f-expected.y)<.002;
    const label=calls.find(c=>c.op==="fillText"&&atSupport(c));assert.ok(label,"readout belongs to this support point");
    close(label.matrix.a,1);close(label.matrix.d,1);
    assert.ok(calls.indexOf(label)>Math.max(...calls.filter(c=>c.op==="drawImage"||c.op==="enemy-end").map(c=>calls.indexOf(c))),"readouts follow every body, including procedural enemies and player layers");
    const panel=calls.find(c=>c.op==="fillRect"&&c.color==="#061214ee"&&atSupport(c));assert.ok(panel);
    assert.ok(point(panel.matrix,0,panel.args[1]+panel.args[3]).y<=top-8+.002);
    const gauge=calls.find(c=>c.op==="strokeRect"&&c.color==="#e8eef2"&&atSupport(c));
    assert.equal(!!gauge,field==="pnj"&&k.state==="suit");
    let gap=top-point(panel.matrix,0,panel.args[1]+panel.args[3]).y;
    if(gauge){
      gap=top-point(gauge.matrix,0,gauge.args[1]+gauge.args[3]+gauge.lineWidth/2).y;close(gap,8);
      assert.ok(gauge.args[2]>=w*(entry.alphaBounds32[2]-entry.alphaBounds32[0])/entry.dimensions[0]+8);
      const color=k.hp<20?"#ff5a3c":k.hp<40?"#f2c14e":"#5fe07a";
      const fill=calls.find(c=>c.op==="fillRect"&&c.color===color&&atSupport(c));assert.ok(fill);
    }
    const actors=fixtures.filter(f=>f.field===(field==="pnj"?"medic":"technician"));
    let order=null;
    if(actors.length){
      const pair=Object.fromEntries(actors.map(f=>{
        const p=world(f),start=calls.filter(c=>c.op==="enemy-start"&&c.id===f.id),end=calls.filter(c=>c.op==="enemy-end"&&c.id===f.id);
        assert.equal(start.length,1);assert.equal(end.length,1);close(start[0].pivot.x,p.x);close(start[0].pivot.y,p.y);
        const images=actorCalls.filter(c=>c.id===oblique(SYNTH,facing)&&Math.hypot(c.pivot.x-p.x,c.pivot.y-p.y)<.002);
        assert.equal(images.length,facing==="east"?1:0,"one east body, or the real absent-west fallback");return [f.side,{start:start[0],end:end[0]}];
      }));
      assert.ok(calls.indexOf(pair.rear.end)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(pair.front.start));
      order=["rear synthetic"+(facing==="west"?" tactical fallback":""),"NPC","front synthetic"+(facing==="west"?" tactical fallback":""),"readout"];
    }
    checks.push({id:entry.id,state:k.state,hp:k.hp??null,uses:k.uses??null,oneDraw:true,support:body.pivot,
      body,silhouetteTop:top,label,gauge:gauge??null,outerReadoutGap:gap,order});
  }
  assert.equal(actorCalls.filter(c=>c.id===oblique(SYNTH,facing)).length,facing==="east"?fixtures.length:0);
  const opposite=facing==="east"?"west":"east";
  for(const subject of subjects)assert.equal(actorCalls.filter(c=>c.id===oblique(subject,opposite)).length,0,"no opposite-flank substitution");
  return checks;
}

const W=900,H=520,checks=[],files=[];
function sheet(scene,details,title,note){
  const c=createCanvas(1400,730),ctx=c.getContext("2d");
  ctx.fillStyle="#111c20";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText(title,24,39);
  ctx.fillStyle="#a6bcb5";ctx.font="15px sans-serif";ctx.fillText("Archives · mission_salvage · graine 5 · vue trois quarts · positions natives des PNJ",24,69);
  ctx.fillText("Rendu Canvas natif · images livrées · états mis en place sans tick · aucune validation navigateur",24,93);
  ctx.drawImage(scene,24,124);ctx.strokeStyle="#58766c";ctx.lineWidth=1;ctx.strokeRect(24,124,W,H);
  const crops=[];
  for(const [i,detail] of details.entries()){
    const crop={x:Math.round(detail.support.x-105),y:Math.round(detail.support.y-100),width:210,height:132};
    const y=124+i*282;ctx.drawImage(scene,crop.x,crop.y,crop.width,crop.height,950,y,420,264);ctx.strokeRect(950,y,420,264);crops.push(crop);
  }
  ctx.fillStyle="#acc4b9";ctx.font="14px sans-serif";ctx.fillText(note,24,680);
  ctx.fillText("Vue de mission ×1 ; détails ×2 du même rendu. Hauteur utile harmonisée des nouveaux sprites : 62,93 px.",24,704);
  return {canvas:c,crops};
}
for(const spec of [
  {name:"npc-salvage-waiting.png",title:"V162 · Médecin et technicien · Attente",note:"Étiquettes au-dessus des silhouettes ; anneaux d’interaction conservés au sol."},
  {name:"npc-salvage-depth.png",title:"V162 · Escorte et atelier · Profondeur",active:true,actors:true,note:"Quatre synthétiques de contrôle : arrière < PNJ < avant < étiquette. Médecin à 30/60 PV."},
  {name:"npc-salvage-west.png",title:"V162 · PNJ ouest · Synthétiques de secours",active:true,critical:true,actors:true,facing:"west",note:"Deux vraies variantes PNJ ouest. Synthétiques : secours procédural ; jauge rouge et atelier fermé."}
]){
  const {s,fixtures}=scenario(spec),canvas=createCanvas(W,H),ctx=canvas.getContext("2d");
  missionPass(ctx,s);await decoded();const before=serializeRun(s),proof=trace(ctx,()=>missionPass(ctx,s));
  assert.equal(serializeRun(s),before,"drawing must not write simulation/save/RNG state");
  const details=verify(proof,s,fixtures,spec.facing),panel=sheet(canvas,details,spec.title,spec.note);
  writeFileSync(out+spec.name,panel.canvas.toBuffer("image/png"));files.push(spec.name);
  checks.push({file:spec.name,mission:"mission_salvage",seed:5,facing:spec.facing??"east",camera:proof.result,npcSpawnPointsUnchanged:true,
    saveUnchanged:true,saveHash:sha(before),playerPosition:{x:s.p.x,y:s.p.y},stagedEnemyInputOrder:fixtures,crops:panel.crops,npcs:details});
}

// Compare the previous drawing modules with the same decoded PNGs/dependencies.
// Only preexisting dorsal and unsupported/unavailable oblique paths are paired;
// this is not a comparison of the whole old application or a new-direction claim.
async function baselineModule(name){
  const source=execFileSync("git",["show",V161_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+String(new URL(path,pathToFileURL(root+"prototype/"+name)))+quote);
  return import("data:text/javascript;base64,"+Buffer.from(absolute).toString("base64"));
}
const oldMedic=(await baselineModule("contenu-lot3-v142.mjs")).drawLot3Pnj,
  oldTech=(await baselineModule("contenu-lot4-v143.mjs")).drawLot4Poste,
  oldSynth=(await baselineModule("franchise-art.mjs")).drawFranchiseEnemy;
function pixels(renderer,s,paint){
  const canvas=createCanvas(300,220),ctx=canvas.getContext("2d");ctx.fillStyle="#213133";ctx.fillRect(0,0,300,220);
  setContextProjection(ctx,s.viewProjection);ctx.translate(150,145);ctx.scale(1,groundScale(s.viewProjection));ctx.translate(-400,-400);
  paint(ctx,renderer,s);return ctx.getImageData(0,0,300,220).data;
}
const parity=[];
function compare(subject,state,mode){
  const s=create(5,"weapon_m41a","mission_salvage"),isSynth=subject===SYNTH,isMedic=subject===MEDIC;
  s.viewProjection=mode==="dorsal"?"topdown":"three-quarter";
  const actor=isSynth?{id:1,type:SYNTH,x:400,y:400,r:ROSTER_BY_ID[SYNTH].r,hp:70,rTicks:0,rWindup:0}:s[isMedic?"pnj":"poste"];
  Object.assign(actor,{x:400,y:400,state});if(isMedic)actor.hp=state==="suit"?10:60;if(!isMedic&&!isSynth)actor.uses=state==="epuise"?0:3;
  const facing=mode.startsWith("west")?"west":"east";
  Object.assign(s.p,{x:facing==="west"?300:500,y:400});
  const res=resources[oblique(subject,facing)],image=res?.image,failed=res?.failed;
  if(mode.endsWith("pending"))res.image={complete:false,naturalWidth:0,naturalHeight:0};if(mode.endsWith("failed"))res.failed=true;
  try{
    const prior=isSynth?oldSynth:isMedic?oldMedic:oldTech,current=isSynth?drawFranchiseEnemy:isMedic?drawLot3Pnj:drawLot4Poste;
    const paint=isSynth?(ctx,renderer)=>renderer(ctx,actor,s.p,s.tick):(ctx,renderer)=>renderer(ctx,s);
    const before=serializeRun(s),a=pixels(prior,s,paint),b=pixels(current,s,paint);assert.deepEqual(b,a);
    assert.equal(serializeRun(s),before);parity.push({subject,state,mode,pixelsIdentical:true,sha256:sha(b)});
  }finally{if(res){res.image=image;res.failed=failed;}}
}
for(const [subject,states] of [[MEDIC,["attente","suit"]],[TECH,["attente","service"]]])
  for(const state of states)for(const mode of ["dorsal","west-pending","east-pending"])compare(subject,state,mode);
compare(TECH,"epuise","dorsal");compare(MEDIC,"mort","dorsal");
compare(MEDIC,"suit","west-failed");compare(TECH,"service","east-failed");
for(const mode of ["dorsal","west-missing","east-pending","east-failed"])compare(SYNTH,"active",mode);

const report={version:162,passed:true,method:"Actual view.mjs mission terrain/actor/readout pass executed on @napi-rs/canvas with decoded local PNGs. Source images, raster cache origins and native transforms traced.",
  reproduction:{command:"node scripts/render_npc_v162.mjs [output-directory]",defaultOutput:"docs/art/v162/",dependency:"@napi-rs/canvas",dependencyResolution:"CODEX_PRIMARY_RUNTIME_NODE_MODULES, otherwise normal Node resolution"},
  inputs:{mission:"mission_salvage",seed:5,originalPositions,projection:"three-quarter",baselineCommit:V161_BASELINE,
    runtimeSources:["prototype/view.mjs","prototype/npc-art-v162.mjs","prototype/contenu-lot3-v142.mjs","prototype/contenu-lot4-v143.mjs","prototype/franchise-art.mjs","prototype/individual-sprites-v145.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))}))},
  sourceAssets:subjects.flatMap(subject=>deliveredFacings(subject).map(facing=>{const e=INDIVIDUAL_SPRITES[oblique(subject,facing)];return {id:e.id,path:e.path??relative(root,fileURLToPath(e.src)),sha256:sha(readFileSync(e.src))};})),
  stature:{reference:reference.id,referenceAlphaBounds32:referenceBounds,targetUsefulHeight:targetHeight,note:"Display harmonization, not a canonical physical measurement.",scales},
  checks,parity:{baselineCommit:V161_BASELINE,pixelsIdentical:true,cases:parity},files,
  limits:["Native staged snapshots; no browser, network, mobile or human playtest.",
    "The seed-5 mission grid, props, doors and original NPC support points are preserved. The player is repositioned for the camera; escort/service/critical states are staged without simulation ticks.",
    "Four existing combat synthetics are inserted solely to verify painter depth. Their input order starts with the foreground actor for each pair; no mission encounter or gameplay rule is added.",
    "The actual mission pass uses direct real terrain and actor renderers, with inert unrelated effects/pickups and no DOM HUD, darkness or input loop. It stops after the body/annotation queues.",
    "Player art retains the existing layered renderer. Each new NPC has two authored static flanks. The combat synthetic has only its delivered east flank; its west direction remains the real procedural fallback. No flank is mirrored or borrowed.",
    "Native pixel parity imports pinned V161 drawing-module sources with current dependencies and compares only dorsal and unsupported/unavailable oblique paths, not the whole old application.",
    "The PNG camera angle and sole anchors are visual estimates. These ORI designs have no measured 3D or film 1:1 certification."]};
writeFileSync(out+"npc-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,scenes:checks.length,pixelParityCases:parity.length,baselineCommit:V161_BASELINE,files:[...files,"npc-runtime-review.json"],out}));
