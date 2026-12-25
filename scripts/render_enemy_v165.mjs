// Native renderer evidence for V165 Lethe / W-Y PMC enemies. Staged real Archives seed 5,
// not browser gameplay. Usage: node scripts/render_enemy_v165.mjs [output-dir]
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
const root=fileURLToPath(new URL("../",import.meta.url)),out=resolve(process.argv[2]??root+"docs/art/v165/")+"/";
const V164_BASELINE="607a8c64649855f79eeccdd66ef9d6f4439d8c60";
const CULTIST="fr_lethe_cultist",PMC="fr_wy_pmc",DARWIN="fr_dd_cultist",MEDIC="pnj_medecin_colonie",TECH="pnj_technicien_poste";
const subjects=[CULTIST,PMC],facings=["east","west"];
const oblique=(id,facing="east")=>id+"__three_quarter"+(facing==="west"?"_west":"");
const dorsal=id=>id+"__topdown_revised";
const npcPose=(id,facing)=>id+"__three_quarter_"+facing;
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
const {loadIndividualSprite,individualSpriteReady,drawIndividualResource}=await mod("individual-sprites-v145.mjs");
const {drawLot3Pnj}=await mod("contenu-lot3-v142.mjs");
const {drawLot4Poste}=await mod("contenu-lot4-v143.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,addEnemy,fits,TICK,sceneOf,clearLine,canExtract}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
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
const {drawInteractivePropLabel}=await mod("interactive-prop-art-v164.mjs");
const {drawEquipmentPropLabel}=await mod("interactive-prop-art-v165.mjs");
const {FACTION_SQUADS,FACTION_SQUAD_IDS,factionSquadFor,spawnFactionSquad}=await mod("archetypes-v142.mjs");
const resources={};
for(const subject of subjects)for(const id of new Set([subject,dorsal(subject),...facings.map(facing=>oblique(subject,facing))])){
  assert.ok(INDIVIDUAL_SPRITES[id],id+" must be present in the delivered registry");
  resources[id]=loadIndividualSprite(id);
}
resources[DARWIN]=loadIndividualSprite(DARWIN);
for(const subject of [MEDIC,TECH])for(const facing of facings)resources[npcPose(subject,facing)]=loadIndividualSprite(npcPose(subject,facing));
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
    drawInteractivePropLabel,drawEquipmentPropLabel,drawFieldCase,drawFranchiseEnemy:(context,e,...args)=>{
      const pivot=point(context.getTransform(),e.x,e.y),calls=traces.get(context);calls?.push({op:"enemy-start",id:e.id,type:e.type,pivot});
      const result=drawFranchiseEnemy(context,e,...args);calls?.push({op:"enemy-end",id:e.id,type:e.type,pivot});return result;
    },drawLot3Pnj,drawLot4Poste,drawMarine,drawArmeBlockout:()=>true,boucheHerosDebout:()=>null};
  scope.circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
  for(const name of ["drawShoulderLamp","dessinerButin","dessinerGenre2","dessinerVaguesV143","drawWarriorRemains","drawCommonCrate","drawVentAlert","drawSentry","drawAcid","drawNoisemaker","drawArchiveRemains","drawSamples"])scope[name]=noop;
  return vm.runInNewContext(viewSource.slice(passStart,passEnd)+"\nctx.restore();({ox,oy,W,H,sy});",scope,{timeout:10000});
}

function alphaBounds32(image){
  const c=createCanvas(image.naturalWidth,image.naturalHeight),ctx=c.getContext("2d");ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,c.width,c.height).data,bounds=[c.width,c.height,0,0];
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(rgba[(y*c.width+x)*4+3]>=32){
    bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);bounds[2]=Math.max(bounds[2],x+1);bounds[3]=Math.max(bounds[3],y+1);
  }
  return bounds;
}
const referenceBounds=alphaBounds32(resources[reference.id].image),targetHeight=ROSTER_BY_ID.fr_colonial_agent.r*
  reference.widthFactor*(referenceBounds[3]-referenceBounds[1])/reference.dimensions[0];
const scales=subjects.flatMap(subject=>facings.map(facing=>{
  const entry=INDIVIDUAL_SPRITES[oblique(subject,facing)],width=ROSTER_BY_ID[subject].r*entry.widthFactor;
  assert.deepEqual(alphaBounds32(resources[entry.id].image),entry.alphaBounds32);
  const alphaHeight=width*(entry.alphaBounds32[3]-entry.alphaBounds32[1])/entry.dimensions[0];close(alphaHeight,targetHeight);
  return {id:entry.id,radius:ROSTER_BY_ID[subject].r,canvasWidth:width,alphaHeight,
    alphaWidth:width*(entry.alphaBounds32[2]-entry.alphaBounds32[0])/entry.dimensions[0],anchor:entry.anchor};
}));
const routes=subjects.map(subject=>{
  const squadId=subject===CULTIST?"secte_lethe":"wy_pmc",roll=(FACTION_SQUAD_IDS.indexOf(squadId)+.5)/FACTION_SQUAD_IDS.length;
  assert.equal(factionSquadFor("mission_salvage",roll,.8),squadId);
  assert.equal(factionSquadFor("mission_salvage",roll,.79999),null);
  assert.equal(factionSquadFor("mission_extract",roll,.9),null);
  const members=[];assert.equal(spawnFactionSquad(squadId,type=>{members.push(type);return {};},type=>{members.push(type);return true;}),3);
  assert.deepEqual(members,FACTION_SQUADS[squadId].members);assert.equal(members.filter(id=>id===subject).length,2);
  return {subjectId:subject,squadId,members,sourceWork:ROSTER_BY_ID[subject].source,archiveGateSeconds:45,
    gateEvidence:"core.mjs enters archiveRolls only for mission_salvage && seconds > 45; checked independently of staged scene time"};
});
const W=900,H=520,checks=[],files=[];
function scenario(facing){
  const s=create(5,"weapon_m41a","mission_salvage");s.viewProjection="three-quarter";s.tick=60*TICK;
  assert.equal(s.pnj.type,MEDIC);assert.equal(s.poste.type,TECH);
  // Only the camera and evidence states are staged. These remain the actual
  // seed-5 NPC support positions; the encounter itself is not a recorded spawn.
  Object.assign(s.p,{x:facing==="west"?720:1104,y:448});
  Object.assign(s.pnj,{state:"suit",hp:30});Object.assign(s.poste,{state:"service",uses:3});
  const fixtures=[];
  for(const [field,k,frontSubject,rearSubject]of [["pnj",s.pnj,PMC,CULTIST],["poste",s.poste,CULTIST,PMC]]){
    // Insert the front actor first; depth order must not depend on input order.
    for(const front of [true,false]){
      const subject=front?frontSubject:rearSubject,r=ROSTER_BY_ID[subject].r;
      const candidates=[18,22,14,26,10,6,4,2].flatMap(dy=>[14,22,8,0].map(dx=>({x:k.x+(front?dx:-dx)*(facing==="west"?-1:1),y:k.y+(front?dy:-dy)})));
      const p=candidates.find(p=>fits(s.grid,p.x,p.y,r));assert.ok(p,"walkable native grid placement");
      const e=addEnemy(s,subject,p.x,p.y);assert.ok(e);fixtures.push({field,side:front?"front":"rear",id:e.id,type:e.type,x:e.x,y:e.y,r:e.r});
    }
  }
  return {s,fixtures};
}
function verify(proof,s,fixtures,facing){
  const {calls,result:camera}=proof,world=p=>({x:p.x-camera.ox,y:(p.y-camera.oy)*camera.sy});
  const bodies=calls.filter(c=>c.op==="drawImage"),details=[];
  for(const f of fixtures){
    const expected=world(f),entry=INDIVIDUAL_SPRITES[oblique(f.type,facing)],matches=bodies.filter(c=>
      c.id===entry.id&&Math.hypot(c.pivot.x-expected.x,c.pivot.y-expected.y)<.002);
    assert.equal(matches.length,1,"one authored body per enemy");const body=matches[0],[x,y,w,h]=body.destination;
    close(w,f.r*entry.widthFactor);close(h,w*entry.dimensions[1]/entry.dimensions[0]);
    close(body.matrix.a,1);close(body.matrix.d,1);close(body.matrix.b,0);close(body.matrix.c,0);
    close(body.pivot.x,expected.x);close(body.pivot.y,expected.y);
    assert.equal(calls.filter(c=>c.op==="enemy-start"&&c.id===f.id).length,1);
    assert.equal(calls.filter(c=>c.op==="enemy-end"&&c.id===f.id).length,1);
  }
  assert.equal(bodies.filter(c=>subjects.some(id=>c.id===oblique(id,facing))).length,fixtures.length);
  const opposite=facing==="east"?"west":"east";
  assert.equal(bodies.filter(c=>subjects.some(id=>c.id===oblique(id,opposite))).length,0,"no opposite-flank substitution");
  for(const [field,subject]of [["pnj",MEDIC],["poste",TECH]]){
    const k=s[field],entry=INDIVIDUAL_SPRITES[npcPose(subject,facing)],body=bodies.find(c=>c.id===entry.id),support=world(k);
    assert.ok(body);close(body.pivot.x,support.x);close(body.pivot.y,support.y);
    const pair=Object.fromEntries(fixtures.filter(f=>f.field===field).map(f=>[f.side,f]));
    const rear=calls.find(c=>c.op==="enemy-end"&&c.id===pair.rear.id),front=calls.find(c=>c.op==="enemy-start"&&c.id===pair.front.id);
    assert.ok(calls.indexOf(rear)<calls.indexOf(body)&&calls.indexOf(body)<calls.indexOf(front));
    const atSupport=c=>Math.abs(c.matrix.e-support.x)<.002&&Math.abs(c.matrix.f-support.y)<.002;
    const label=calls.find(c=>c.op==="fillText"&&atSupport(c));assert.ok(label);
    assert.ok(calls.indexOf(label)>Math.max(...calls.filter(c=>c.op==="drawImage"||c.op==="enemy-end").map(c=>calls.indexOf(c))));
    const top=point(body.matrix,body.destination[0],body.destination[1]+body.destination[3]*entry.alphaBounds32[1]/entry.dimensions[1]).y;
    const panel=calls.find(c=>c.op==="fillRect"&&c.color==="#061214ee"&&atSupport(c));assert.ok(panel);
    assert.ok(point(panel.matrix,0,panel.args[1]+panel.args[3]).y<=top-8+.002);
    const gauge=calls.find(c=>c.op==="strokeRect"&&c.color==="#e8eef2"&&atSupport(c));assert.equal(!!gauge,field==="pnj");
    details.push({field,id:entry.id,support,label,gauge:gauge??null,oneBody:true,order:[pair.rear.type,subject,pair.front.type,"NPC readout"]});
  }
  return details;
}
function missionSheet(scene,details,facing){
  const c=createCanvas(1400,730),ctx=c.getContext("2d");ctx.fillStyle="#111c20";ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle="#e4eee6";ctx.font="bold 26px sans-serif";ctx.fillText("V165 · Adepte de Lethe / PMC W-Y · flanc "+(facing==="east"?"est":"ouest"),24,39);
  ctx.fillStyle="#a6bcb5";ctx.font="15px sans-serif";
  ctx.fillText("Archives · mission_salvage · graine 5 · vue trois quarts · positions natives du médecin et du poste",24,69);
  ctx.fillText("Canvas natif · scène de contrôle à 60 s, sans avancer le temps · ennemis placés sur cellules praticables",24,93);
  ctx.drawImage(scene,24,124);ctx.strokeStyle="#58766c";ctx.strokeRect(24,124,W,H);
  const crops=[];
  for(const [i,d]of details.entries()){
    const crop={x:Math.round(d.support.x-105),y:Math.round(d.support.y-100),width:210,height:132};
    ctx.drawImage(scene,crop.x,crop.y,crop.width,crop.height,950,124+i*282,420,264);ctx.strokeRect(950,124+i*282,420,264);crops.push(crop);
  }
  ctx.fillStyle="#acc4b9";ctx.font="14px sans-serif";
  ctx.fillText("Ordre vérifié : ennemi arrière < PNJ < ennemi avant < étiquette. Quatre corps dédiés, aucune image miroir.",24,680);
  ctx.fillText("Vue de mission ×1 ; détails ×2. Hauteur utile : 62,93 px. Apparitions des pools vérifiées séparément ; aucune validation navigateur.",24,704);
  return {canvas:c,crops};
}
for(const facing of facings){
  console.log("Rendering Archives seed5 "+facing);
  const {s,fixtures}=scenario(facing),canvas=createCanvas(W,H),ctx=canvas.getContext("2d");
  missionPass(ctx,s);await decoded();const before=serializeRun(s),proof=trace(ctx,()=>missionPass(ctx,s));
  assert.equal(serializeRun(s),before,"native draw preserves save and RNG");
  const details=verify(proof,s,fixtures,facing),panel=missionSheet(canvas,details,facing),name="enemy-salvage-"+facing+".png";
  writeFileSync(out+name,panel.canvas.toBuffer("image/png"));files.push(name);
  checks.push({file:name,mission:"mission_salvage",seed:5,tick:s.tick,facing,camera:proof.result,npcSupportPositionsUnchanged:true,
    stagedEnemyInputOrder:fixtures,saveUnchanged:true,saveHash:sha(before),rng:s.rng,details,crops:panel.crops,
    enemyDraws:proof.calls.filter(c=>c.op==="drawImage"&&subjects.some(id=>c.id===oblique(id,facing)))});
}

// Pin the old selector AND its old current-catalogue import. Loading just the
// historical franchise renderer with today's catalogue would falsely select
// the revised dorsals and would not be a historical-art comparison.
const historicalSources={};
function baselineURL(name,overrides={}){
  const source=execFileSync("git",["show",V164_BASELINE+":prototype/"+name],{cwd:root,encoding:"utf8"});
  historicalSources[name]=sha(source);
  const absolute=source.replace(/from\s+(["'])(\.[^"']+)\1/g,(_,quote,path)=>"from "+quote+
    (overrides[path]??String(new URL(path,pathToFileURL(root+"prototype/"+name))))+quote);
  return "data:text/javascript;base64,"+Buffer.from(absolute).toString("base64");
}
const oldRegistryURL=baselineURL("individual-sprite-registry-current.mjs"),oldIndividualURL=baselineURL("individual-sprites-v145.mjs",{
  "./individual-sprite-registry-current.mjs":oldRegistryURL});
const oldIndividual=await import(oldIndividualURL),oldRenderer=await import(baselineURL("franchise-art.mjs",{
  "./individual-sprites-v145.mjs":oldIndividualURL}));
const oldResources=Object.fromEntries([...subjects,DARWIN].map(id=>[id,oldIndividual.loadIndividualSprite(id)]));await decoded();
for(const id of [...subjects,DARWIN])assert.ok(oldIndividual.individualSpriteReady(oldResources[id]));
const oldRegistry=await import(oldRegistryURL);
for(const id of subjects)assert.equal(oldIndividual.individualSpriteForView(id,"three-quarter"),null);
const parity=[];
function patchResource(resource,mode,paint){
  const {image,failed}=resource;
  if(mode==="pending")resource.image={complete:false,naturalWidth:0,naturalHeight:0};
  if(mode==="failed")resource.failed=true;
  try{return paint();}finally{resource.image=image;resource.failed=failed;}
}
function isolated(subject,projection,heading,draw=drawFranchiseEnemy){
  const c=createCanvas(160,120),ctx=c.getContext("2d"),e={type:subject,x:0,y:0,r:ROSTER_BY_ID[subject].r,rTicks:0,rWindup:0};
  ctx.fillStyle="#213133";ctx.fillRect(0,0,c.width,c.height);ctx.translate(80,projection==="topdown"?60:92);
  setContextProjection(ctx,projection);ctx.scale(1,groundScale(projection));
  assert.equal(draw(ctx,e,{x:Math.cos(heading)*100,y:Math.sin(heading)*100},18000),true);
  return c;
}
const bytes=c=>Buffer.from(c.getContext("2d").getImageData(0,0,c.width,c.height).data);
function samePixels(a,b,label){
  const aa=bytes(a),bb=bytes(b),aHash=sha(aa),bHash=sha(bb);let differingPixels=0;const samples=[];
  if(!aa.equals(bb))for(let i=0;i<aa.length;i+=4)if(aa[i]!==bb[i]||aa[i+1]!==bb[i+1]||aa[i+2]!==bb[i+2]||aa[i+3]!==bb[i+3]){
    differingPixels++;if(samples.length<6)samples.push([i/4%a.width,Math.floor(i/4/a.width)]);
  }
  assert.equal(differingPixels,0,JSON.stringify({label,aHash,bHash,differingPixels,samples}));
  parity.push({label,pixelsIdentical:true,currentSha256:aHash,baselineSha256:bHash,differingPixels});
}
for(const subject of subjects)for(const facing of facings)for(const mode of ["pending","failed"]){
  const angle=facing==="west"?Math.PI:0;
  const current=patchResource(resources[oblique(subject,facing)],mode,()=>isolated(subject,"three-quarter",angle));
  const old=isolated(subject,"three-quarter",angle,oldRenderer.drawFranchiseEnemy);
  samePixels(current,old,subject+" "+facing+" "+mode);
}
for(const subject of subjects)for(const mode of ["pending","failed"]){
  const current=patchResource(resources[dorsal(subject)],mode,()=>isolated(subject,"topdown",0));
  const old=patchResource(oldResources[subject],mode,()=>isolated(subject,"topdown",0,oldRenderer.drawFranchiseEnemy));
  samePixels(current,old,subject+" revised dorsal "+mode+" tactical fallback");
}
function directLegacy(draw,resource,heading,radius){
  const c=createCanvas(160,120),ctx=c.getContext("2d");ctx.fillStyle="#213133";ctx.fillRect(0,0,160,120);
  setContextProjection(ctx,"topdown");assert.equal(draw(ctx,resource,{x:80,y:60,radius,heading}),true);return c;
}
for(const subject of subjects)for(const heading of [0,Math.PI])samePixels(
  directLegacy(drawIndividualResource,resources[subject],heading,ROSTER_BY_ID[subject].r),
  directLegacy(oldIndividual.drawIndividualResource,oldResources[subject],heading,ROSTER_BY_ID[subject].r),
  subject+" historical inspection "+heading);
for(const angle of [0,Math.PI/2,Math.PI,-Math.PI/2])samePixels(
  isolated(DARWIN,"topdown",angle),isolated(DARWIN,"topdown",angle,oldRenderer.drawFranchiseEnemy),
  "unchanged ranged Darwin Era dorsal "+angle);
for(const angle of [0,Math.PI])samePixels(
  isolated(DARWIN,"three-quarter",angle),isolated(DARWIN,"three-quarter",angle,oldRenderer.drawFranchiseEnemy),
  "ranged Darwin Era cannot borrow Lethe flank "+angle);
const revisions=subjects.map(subject=>{
  const old=isolated(subject,"topdown",0,oldRenderer.drawFranchiseEnemy),current=isolated(subject,"topdown",0),
    entry=INDIVIDUAL_SPRITES[dorsal(subject)],previous=oldResources[subject],bounds=alphaBounds32(previous.image),radius=ROSTER_BY_ID[subject].r;
  const oldAlphaWidth=radius*previous.entry.widthFactor*(bounds[2]-bounds[0])/previous.image.naturalWidth,
    newAlphaWidth=radius*entry.widthFactor*(entry.alphaBounds32[2]-entry.alphaBounds32[0])/entry.dimensions[0];
  close(oldAlphaWidth,newAlphaWidth);
  assert.notEqual(sha(bytes(old)),sha(bytes(current)),subject+" corrected dorsal is an intentional additive visual change");
  return {subjectId:subject,previousView:subject,activeView:entry.id,oldSha256:sha(bytes(old)),newSha256:sha(bytes(current)),
    oldAlphaWidth,newAlphaWidth,newAlphaHeight:radius*entry.widthFactor*(entry.alphaBounds32[3]-entry.alphaBounds32[1])/entry.dimensions[0],
    anchor:entry.anchor,collisionRadius:radius,oldCanvas:old,currentCanvas:current};
});
assert.equal(INDIVIDUAL_SPRITES[CULTIST].path,INDIVIDUAL_SPRITES[DARWIN].path);
assert.equal(sha(readFileSync(root+INDIVIDUAL_SPRITES[DARWIN].path)),"ae33d3d6ad6b4c1ba9b6d1481d18fa603e0f4d9b29526c9ab276ab92a1105c07");
assert.equal(oldIndividual.individualSpriteForView(DARWIN,"topdown").id,DARWIN);

// Review board combines actual-size source compositions and isotropic enlargements.
// Its ground markers are proof annotations, never part of a game asset.
const board=createCanvas(1660,1595),bc=board.getContext("2d");bc.fillStyle="#111c20";bc.fillRect(0,0,1660,1595);
bc.fillStyle="#e4eee6";bc.font="bold 28px sans-serif";bc.fillText("V165 · appuis, flancs et dorsaux révisés · Canvas natif",24,40);
bc.fillStyle="#b6c8c0";bc.font="16px sans-serif";bc.fillText("Images originales, rayons réels 9 / 10. Les agrandissements sont isotropes ; aucune retouche des PNG.",24,70);
function reviewCell(c,column,row,title,note){
  const x=24+column*412,y=112+row*490;bc.fillStyle="#e4eee6";bc.font="bold 18px sans-serif";bc.fillText(title,x,y-12);
  bc.drawImage(c,x,y,384,288);bc.strokeStyle="#58766c";bc.strokeRect(x,y,384,288);
  bc.drawImage(c,x+110,y+294);bc.fillStyle="#acc4b9";bc.font="13px sans-serif";bc.fillText(note,x,y+435);
}
const label=subject=>subject===CULTIST?"Adepte de Lethe":"PMC W-Y";
let column=0;
for(const subject of subjects)for(const facing of facings){
  const c=isolated(subject,"three-quarter",facing==="west"?Math.PI:0),ctx=c.getContext("2d");
  ctx.strokeStyle="#88c8a9";ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(4,0);ctx.moveTo(0,-4);ctx.lineTo(0,4);ctx.stroke();
  reviewCell(c,column++,0,label(subject)+" · "+(facing==="east"?"est":"ouest"),"H utile 62,93 px · appui marqué au sol");
}
for(const [i,revision]of revisions.entries()){
  reviewCell(revision.oldCanvas,i*2,1,label(revision.subjectId)+" · dorsal V145","Original consultable, PNG conservé");
  reviewCell(revision.currentCanvas,i*2+1,1,label(revision.subjectId)+" · dorsal V165","Largeur utile historique conservée");
}
for(const [i,subject]of subjects.entries()){
  const c=patchResource(resources[oblique(subject,"west")],"pending",()=>isolated(subject,"three-quarter",Math.PI));
  reviewCell(c,i,2,label(subject)+" · secours ouest","Image indisponible : secours historique");
}
reviewCell(isolated(DARWIN,"topdown",0),2,2,"Darwin Era ranged · dorsal","Ancien PNG partagé inchangé");
reviewCell(isolated(DARWIN,"three-quarter",0),3,2,"Darwin Era ranged · secours","Aucun emprunt du costume Lethe");
bc.fillStyle="#acc4b9";bc.font="14px sans-serif";bc.fillText("Grandes vignettes ×2,4 ; petites ×1. Ancres estimées aux semelles (±15 px source). Statut artistique : GENERATED_REVIEW_PENDING.",24,1570);
const poseFile="enemy-pose-review.png";writeFileSync(out+poseFile,board.toBuffer("image/png"));files.push(poseFile);

// Compositing the unmodified RGBA PNG is necessary: some source viewers show
// colour carried by nearly transparent pixels as if it were an opaque halo.
const alphaBoard=createCanvas(1500,960),ac=alphaBoard.getContext("2d");
ac.fillStyle="#111c20";ac.fillRect(0,0,alphaBoard.width,alphaBoard.height);
ac.fillStyle="#e4eee6";ac.font="bold 24px sans-serif";ac.fillText("V165 · transparence des six PNG inchangés · Canvas natif",20,35);
for(const [row,subject]of subjects.entries())for(const [column,id]of [oblique(subject,"east"),oblique(subject,"west"),dorsal(subject)].entries()){
  const entry=INDIVIDUAL_SPRITES[id],source=resources[id].image,x=20+column*500,y=78+row*430;
  ac.fillStyle="#e4eee6";ac.font="16px sans-serif";ac.fillText(label(subject)+" · "+["est","ouest","dorsal"][column],x,y-12);
  ac.save();ac.beginPath();ac.rect(x,y,460,306);ac.clip();
  for(let dy=0;dy<306;dy+=18)for(let dx=0;dx<460;dx+=18){
    ac.fillStyle=((dx/18+dy/18)%2)?"#bdc5c6":"#f1f3f1";ac.fillRect(x+dx,y+dy,18,18);
  }
  const scale=Math.min(440/source.naturalWidth,296/source.naturalHeight),w=source.naturalWidth*scale,h=source.naturalHeight*scale;
  ac.drawImage(source,x+(460-w)/2,y+(306-h)/2,w,h);ac.restore();
  ac.fillStyle="#213133";ac.fillRect(x,y+318,460,90);
  const gameWidth=ROSTER_BY_ID[subject].r*entry.widthFactor,gameHeight=gameWidth*source.naturalHeight/source.naturalWidth;
  ac.drawImage(source,x+38,y+363-gameHeight/2,gameWidth,gameHeight);
  ac.fillStyle="#b6c8c0";ac.font="13px sans-serif";ac.fillText("PNG original à taille de jeu ×1",x+133,y+352);
  ac.fillText("Aucun filtre alpha ni détourage ajouté",x+133,y+375);
}
ac.fillStyle="#acc4b9";ac.font="13px sans-serif";
ac.fillText("Damier : agrandissement isotrope. Bande sombre : dimensions de jeu. Les RGB de fond à alpha 0–1 ne constituent pas un décor livré.",20,942);
const alphaFile="enemy-alpha-review.png";writeFileSync(out+alphaFile,alphaBoard.toBuffer("image/png"));files.push(alphaFile);

const local=p=>relative(root,p).replaceAll("\\","/"),sourceNames=["franchise-art.mjs","individual-sprites-v145.mjs","view.mjs",
  "franchise-roster.mjs","archetypes-v142.mjs","core.mjs","save.mjs","individual-sprite-registry-current.mjs","individual-sprite-registry-v165.mjs","interactive-prop-art-v165.mjs"];
const addedIds=subjects.flatMap(id=>[dorsal(id),...facings.map(facing=>oblique(id,facing))]);
const report={schema:1,script:"scripts/render_enemy_v165.mjs",renderer:"@napi-rs/canvas",baselineCommit:V164_BASELINE,
  historicalSourceHashes:historicalSources,sourceHashes:Object.fromEntries(sourceNames.map(n=>["prototype/"+n,sha(readFileSync(root+"prototype/"+n))])),
  imageHashes:Object.fromEntries(addedIds.map(id=>[INDIVIDUAL_SPRITES[id].path,sha(readFileSync(root+INDIVIDUAL_SPRITES[id].path))])),
  files:files.map(name=>local(out+name)),scenes:checks,statureReference:{id:reference.id,targetHeight,scales},parity,
  intentionalDorsalRevisions:revisions.map(({oldCanvas,currentCanvas,...record})=>record),
  unchangedDarwinEra:{subjectId:DARWIN,archetype:"ranged",shot:"kinetic",sharesOnlyHistoricalPathWith:CULTIST,
    inheritedNewViews:false,legacyPath:INDIVIDUAL_SPRITES[DARWIN].path,
    legacySha256:sha(readFileSync(root+INDIVIDUAL_SPRITES[DARWIN].path))},
  routeEvidence:{mission:"mission_salvage",role:"faction_squad",fromSeconds:45,squadProofs:routes,
    dedicatedSourceGameMission:false,stagedSceneIsNotAutomaticSpawn:true},
  targetedTests:"prototype/enemy-art-v165.test.mjs",limits:[
    "Native Canvas staged snapshots, not a browser playthrough or an automatic encounter recording. Scene tick is staged at 60 seconds; actual faction membership and selection are checked separately, and the >45-second gate is read from core.mjs.",
    "Real seed-5 grid, NPC support points, terrain pass and enemy renderer. Four enemies are placed using addEnemy on verified walkable cells to test both depth orders.",
    "The view.mjs terrain/actor/annotation pass is executed without DOM bootstrap; unrelated empty effects and interface widgets are inert. Mission terrain cache is bypassed for these oblique snapshots.",
    "Historical renderer, selector and catalogue are pinned to V164. Other imported dependencies and historical sprite batch files use the checked-out project; this is a bounded pixel comparison, not a historical application rebuild.",
    "Both revised dorsals are intentional visual changes. Historical direct inspection, the ranged Darwin Era alias and loading/error tactical fallbacks have exact native pixel parity in the recorded cases.",
    "Fixed two-flank poses do not imply authored north/south views, locomotion or action animation. No mirroring, collision, saves, RNG or spawn rule is introduced.",
    "Technical support anchors and stature are approved; source gaps at shoes/back and small costume details remain. GENERATED_REVIEW_PENDING is unchanged."
  ]};
const reportFile=out+"enemy-runtime-review.json";writeFileSync(reportFile,JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({scenes:checks.length,comparisons:parity.length,files:report.files,report:local(reportFile),pixelsIdentical:parity.every(p=>p.pixelsIdentical)}));
