// Native proofs through the shipped enemy renderer. Sources remain unmodified.
// --legacy-only may be used before the V160 manifest is assembled.
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),out=root+"docs/art/v160/";
const legacyOnly=process.argv.includes("--legacy-only");
assert.ok(process.argv.slice(2).every(arg=>arg==="--legacy-only"),"Only --legacy-only is accepted.");
const sha=value=>createHash("sha256").update(value).digest("hex"),pending=[],origins=new WeakMap();
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);const previousError=this.onerror;
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject).catch(reject);};
      this.onerror=error=>{previousError?.(error);reject(error);};
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.DOMMatrix=DOMMatrix;
globalThis.OffscreenCanvas=class{constructor(w,h){
  const canvas=createCanvas(w,h),ctx=canvas.getContext("2d"),draw=ctx.drawImage;
  ctx.drawImage=function(...args){origins.set(canvas,origins.get(args[0])??args[0]);return draw.apply(this,args);};
  return canvas;
}};
globalThis.document={hidden:false,hasFocus:()=>true,createElement:type=>{
  assert.equal(type,"canvas");return createCanvas(1,1);
}};
globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?"0":key==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {INDIVIDUAL_SPRITES}=await mod("individual-sprite-registry-current.mjs");
const {individualSpriteForView,individualSpriteForHeading,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady,drawIndividualResource}=await mod("individual-sprites-v145.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {loadFilmCreature}=await mod("film-creature-loader.mjs");
const {FILM_CREATURE_MOTION,filmCreaturePivot,resetFilmCreatureMotion}=await mod("film-creatures.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,addEnemy,clearLine,fits}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
const {groundScale,setContextProjection}=await mod("mission-projection.mjs");
const {spriteMissionPresence}=await mod("individual-sprite-missions-v151.mjs");
const sources=new Map();
const decodeAll=async()=>{let length=0;while(length<pending.length){length=pending.length;await Promise.all(pending);}};
function imagePath(image){return fileURLToPath(image.src).replace(root,"");}
function alphaBounds(image,threshold=32){
  const canvas=createCanvas(image.naturalWidth,image.naturalHeight),ctx=canvas.getContext("2d");ctx.drawImage(image,0,0);
  const {width,height}=canvas,data=ctx.getImageData(0,0,width,height).data;
  let left=width,top=height,right=0,bottom=0,pixels=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>=threshold){
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);pixels++;
  }
  return {threshold,bounds:pixels?[left,top,right,bottom]:null,occupiedPixels:pixels};
}
function remember(image,extra={}){
  const path=imagePath(image);
  if(!sources.has(path)){
    const raw=readFileSync(root+path);
    assert.ok(image.complete&&image.naturalWidth>0&&image.naturalHeight>0,path+" decoded");
    assert.deepEqual([image.naturalWidth,image.naturalHeight],[raw.readUInt32BE(16),raw.readUInt32BE(20)]);
    sources.set(path,{path,sha256:sha(raw),bytes:raw.length,dimensions:[image.naturalWidth,image.naturalHeight],alpha:alphaBounds(image),...extra});
  }
  return sources.get(path);
}
function fixture(subject,heading=0,projection="three-quarter"){
  const state=create(160,"weapon_m41a","mission_salvage"),def=ROSTER_BY_ID[subject];assert.ok(def,subject);
  state.viewProjection=projection;
  const distance=[144,128,112,96,80,64,48,32].find(distance=>{
    const point={x:state.p.x-Math.cos(heading)*distance,y:state.p.y-Math.sin(heading)*distance};
    return fits(state.grid,point.x,point.y,def.r)&&clearLine(state.grid,point,state.p);
  });
  assert.ok(distance,"Free staged footprint with unobstructed target: "+subject);
  const actor=addEnemy(state,subject,state.p.x-Math.cos(heading)*distance,state.p.y-Math.sin(heading)*distance);assert.ok(actor);
  const serialized=serializeRun(state);assert.equal(serializeRun(restoreRun(serialized)),serialized,"Valid prepared save");
  return {state,actor};
}
function trace(ctx,paint){
  const originals=Object.fromEntries(["drawImage","scale","rotate","fill"].map(key=>[key,ctx[key]])),draws=[],scales=[],rotations=[];let fills=0;
  ctx.drawImage=function(...args){
    const source=origins.get(args[0])??args[0],record=remember(source),matrix=this.getTransform(),destination=args.slice(-4);
    const map=([x,y])=>({x:matrix.a*x+matrix.c*y+matrix.e,y:matrix.b*x+matrix.d*y+matrix.f});
    const bounds=points=>({left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))});
    const [x,y,w,h]=destination,[left,top,right,bottom]=record.alpha.bounds;
    draws.push({sourcePath:record.path,sourceSha256:record.sha256,destination,
      matrix:{a:matrix.a,b:matrix.b,c:matrix.c,d:matrix.d,e:matrix.e,f:matrix.f},determinant:matrix.a*matrix.d-matrix.b*matrix.c,
      fullCanvasBounds:bounds([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(map)),
      projectedAlpha32Bounds:bounds([[left,top],[right,top],[right,bottom],[left,bottom]].map(([u,v])=>map([x+w*u/source.naturalWidth,y+h*v/source.naturalHeight])))});
    return originals.drawImage.apply(this,args);
  };
  ctx.scale=function(x,y){scales.push([x,y]);return originals.scale.call(this,x,y);};
  ctx.rotate=function(angle){rotations.push(angle);return originals.rotate.call(this,angle);};
  ctx.fill=function(...args){fills++;return originals.fill.apply(this,args);};
  try{return {result:paint(),draws,scales,rotations,get fills(){return fills;}};}
  finally{for(const [key,value]of Object.entries(originals))ctx[key]=value;}
}
const close=(a,b,tolerance=1e-5)=>assert.ok(Math.abs(a-b)<tolerance,`${a} != ${b}`);
function render(subject,heading,projection,{prepared,zoom=4,width=680,height=500,anchor={x:340,y:365},tick=0}={}){
  const {state,actor}=prepared??fixture(subject,heading,projection);state.viewProjection=projection;
  const before=serializeRun(state),canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  ctx.fillStyle="#18292b";ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(zoom,zoom*groundScale(projection));ctx.translate(-actor.x,-actor.y);setContextProjection(ctx,projection);
  ctx.strokeStyle="#344d4c";ctx.lineWidth=.25;
  for(let d=-160;d<=160;d+=20){ctx.beginPath();ctx.moveTo(actor.x-160,actor.y+d);ctx.lineTo(actor.x+160,actor.y+d);ctx.moveTo(actor.x+d,actor.y-160);ctx.lineTo(actor.x+d,actor.y+160);ctx.stroke();}
  const proof=trace(ctx,()=>drawFranchiseEnemy(ctx,actor,state.p,tick));
  assert.equal(proof.result,true);assert.equal(serializeRun(state),before,"Rendering leaves simulation, RNG and save untouched.");
  ctx.strokeStyle="#8be6ac";ctx.lineWidth=.4;ctx.beginPath();ctx.arc(actor.x,actor.y,actor.r,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle="#ffd18e";ctx.beginPath();ctx.moveTo(actor.x-2,actor.y);ctx.lineTo(actor.x+2,actor.y);ctx.moveTo(actor.x,actor.y-2);ctx.lineTo(actor.x,actor.y+2);ctx.stroke();ctx.restore();
  return {canvas,proof:{subjectId:subject,projection,heading,zoom,radius:actor.r,groundPivot:anchor,saveSha256:sha(before),saveUnchanged:true,...proof}};
}
function renderInspection(entry,resource,{zoom,width,height,anchor,displayWidth}){
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  ctx.fillStyle="#18292b";ctx.fillRect(0,0,width,height);
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(zoom,zoom*groundScale(entry.projection));setContextProjection(ctx,entry.projection);
  const proof=trace(ctx,()=>drawIndividualResource(ctx,resource,{width:displayWidth,heading:0}));ctx.restore();
  return {canvas,proof:{subjectId:entry.subjectId??entry.id,projection:entry.projection,heading:0,zoom,radius:null,
    groundPivot:anchor,inspectionOnly:true,runtimeEligible:false,gameplayStateConstructed:false,
    widthBasis:"Gallery inspection width, not a gameplay radius or biological dimension",...proof}};
}
function assertBody(result,path,pivot,expectedWidth,{mirrored=false,oblique=true}={}){
  const proof=result.proof;assert.equal(proof.draws.length,1);const draw=proof.draws[0];assert.equal(draw.sourcePath,path);
  const [x,y,w,h]=draw.destination,m=draw.matrix;close(w,expectedWidth);close(h/w,sources.get(path).dimensions[1]/sources.get(path).dimensions[0]);
  const px=x+w*pivot[0],py=y+h*pivot[1],point={x:m.a*px+m.c*py+m.e,y:m.b*px+m.d*py+m.f};
  proof.pivotErrorPixels=Math.hypot(point.x-proof.groundPivot.x,point.y-proof.groundPivot.y);assert.ok(proof.pivotErrorPixels<.001);
  if(oblique){close(Math.abs(m.a),proof.zoom);close(m.d,proof.zoom);close(m.b,0);close(m.c,0);assert.equal(proof.rotations.length,0);}
  assert.equal(draw.determinant<0,mirrored);proof.mirrored=mirrored;
  const b=draw.fullCanvasBounds;assert.ok(b.left>=0&&b.top>=0&&b.right<=result.canvas.width&&b.bottom<=result.canvas.height,"Full original PNG canvas remains visible");
}
function board(title,subtitle,panels,filename){
  const width=Math.max(...panels.map(p=>p.result.canvas.width)),height=Math.max(...panels.map(p=>p.result.canvas.height));
  const strideX=width+20,strideY=height+82,canvas=createCanvas(strideX*2,110+Math.ceil(panels.length/2)*strideY+48),ctx=canvas.getContext("2d");
  ctx.fillStyle="#101b1c";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle="#dcebdc";ctx.font="bold 24px sans-serif";ctx.fillText(title,24,34);
  ctx.fillStyle="#a8bfb5";ctx.font="15px sans-serif";ctx.fillText(subtitle,24,64);ctx.fillText("Pour les sujets jouables : vert = collision, jaune = pivot. PNG complets. Contrôle natif ; aucun playtest navigateur.",24,88);
  for(const [index,panel]of panels.entries()){
    const x=(index%2)*strideX+10,y=110+Math.floor(index/2)*strideY;
    ctx.fillStyle="#dfebdc";ctx.font="bold 17px sans-serif";ctx.fillText(panel.label,x+10,y+25);
    ctx.fillStyle="#a1b9ad";ctx.font="14px sans-serif";ctx.fillText(panel.caption,x+10,y+49);ctx.drawImage(panel.result.canvas,x,y+64);
  }
  ctx.fillStyle="#a8bfb5";ctx.font="14px sans-serif";ctx.fillText("Disponibilité conditionnelle de poses statiques ou de cycles provisoires ; aucune certification 1:1, d’échelle canonique ou de huit directions.",24,canvas.height-20);
  const png=canvas.toBuffer("image/png");writeFileSync(out+filename,png);return {filename,dimensions:[canvas.width,canvas.height],sha256:sha(png),panels:panels.length};
}

mkdirSync(out,{recursive:true});
const legacy=[
  {subject:"fr_runner",creature:"runner",label:"Runner · Alien³"},
  {subject:"fr_protomorph",creature:"protomorph",label:"Protomorphe · Covenant"},
  {subject:"fr_isolation_drone",creature:"stompy",label:"Xénomorphe · Isolation"}
];
for(const item of legacy)item.frames=loadFilmCreature(item.creature);
await decodeAll();
const legacyChecks=[],legacyPanels=[];
for(const item of legacy){
  const entry=INDIVIDUAL_SPRITES[item.subject],motion=FILM_CREATURE_MOTION[item.creature],radius=ROSTER_BY_ID[item.subject].r;
  assert.equal(entry.displayOnly,true);assert.equal(entry.runtimeUse,"authored_film_renderer");assert.equal(entry.projection,"high-oblique");
  assert.equal(individualSpriteForView(item.subject,"three-quarter"),entry);
  assert.equal(individualSpriteForHeading(item.subject,"three-quarter",0),null,"Individual catalogue cannot paint its inspection-only entry.");
  for(const [pose,image]of Object.entries(item.frames))remember(image,{legacySubject:item.subject,pose,sourceBatch:"existing_before_v160"});
  const views=[];
  for(const projection of ["topdown","three-quarter"])for(const heading of [0,Math.PI]){
    const result=render(item.subject,heading,projection),path=imagePath(item.frames.alert);
    assertBody(result,path,filmCreaturePivot(item.creature,"alert"),radius*7,{mirrored:heading===Math.PI});views.push(result.proof);
    if(projection==="three-quarter")legacyPanels.push({result,label:item.label+(heading===0?" · EST HÉRITÉ":" · OUEST PAR MIROIR"),caption:`Rendu film dédié · rayon ${radius} · zoom ×4 · catalogue : inspection`});
  }
  // A prepared movement sequence exercises the renderer's real distance-driven cycle.
  const staged=fixture(item.subject),startX=staged.actor.x,width=radius*7;resetFilmCreatureMotion(staged.actor);
  render(item.subject,0,"three-quarter",{prepared:staged,tick:0});
  const cycle=[];
  for(let phase=1;phase<=4;phase++){
    staged.actor.x=startX+width*.12*1.01*phase;assert.ok(fits(staged.state.grid,staged.actor.x,staged.actor.y,radius));
    const result=render(item.subject,0,"three-quarter",{prepared:staged,tick:phase});
    const expected=motion.cycle[phase%4],path=imagePath(item.frames[expected]);
    assertBody(result,path,filmCreaturePivot(item.creature,expected),width);
    cycle.push({phase,expectedPose:expected,sourcePath:path,saveUnchanged:result.proof.saveUnchanged});
  }
  assert.ok(cycle.every(row=>!motion.excluded.includes(row.expectedPose)));
  const fallbackStage=fixture(item.subject);resetFilmCreatureMotion(fallbackStage.actor);
  render(item.subject,0,"three-quarter",{prepared:fallbackStage,tick:0});fallbackStage.actor.x+=width*.12*1.01;
  const selectedPose=motion.cycle[1],originalPhase=item.frames[selectedPose];let pendingPhase;
  try{item.frames[selectedPose]=new NativeImage();pendingPhase=render(item.subject,0,"three-quarter",{prepared:fallbackStage,tick:1});}
  finally{item.frames[selectedPose]=originalPhase;}
  assertBody(pendingPhase,imagePath(item.frames.alert),filmCreaturePivot(item.creature,"alert"),width);
  const originalAlert=item.frames.alert;let pendingAlert;
  try{item.frames.alert=new NativeImage();pendingAlert=render(item.subject,0,"three-quarter");}
  finally{item.frames.alert=originalAlert;}
  assert.equal(pendingAlert.proof.draws.length,0);assert.ok(pendingAlert.proof.fills>1,"No ready alert leaves the real tactical body visible.");
  legacyChecks.push({subjectId:item.subject,creatureId:item.creature,registryEntry:{id:entry.id,displayOnly:entry.displayOnly,runtimeUse:entry.runtimeUse,projection:entry.projection},
    routes:spriteMissionPresence(entry).routes,sourcePaths:Object.values(item.frames).map(imagePath),renderer:"drawFranchiseEnemy → drawUpright → drawFilmCreature",
    genericIndividualRendererEligible:false,legacyDedicatedRendererAvailable:true,radius,width:radius*7,
    authoredDirection:"east",westBehavior:"horizontal_mirror_of_east",northSouthBehavior:"same side pose, chosen by cos(heading), no authored north/south view",
    views,motion:{cycle:[...motion.cycle],excluded:[...motion.excluded],status:motion.status,checks:cycle,method:"Prepared position increments, real render-distance sampler; no combat simulation or approved gait inferred."},
    loading:{selectedPhaseUndecodedFallsBackToAlert:true,alertUndecodedFallsBackToTacticalBody:true,undecodedAlertProof:pendingAlert.proof,networkErrorMeasured:false}});
}
const legacyBoard=board("V160 · Trois rendus hérités, distincts du catalogue individuel","Ces images existaient avant V160. Une pose est et son miroir ouest ne constituent pas deux directions dessinées.",legacyPanels,"legacy-film-renderers.png");
const legacyReport={version:160,baselineCommit:"b93dbd9f7e49abf146c93a63105d04ebdcce7fdd",passed:true,
  method:"Actual drawFranchiseEnemy, decoded legacy PNGs, native Canvas, saved fixture state, traced source textures and matrices. No source image altered.",
  catalogueScope:"V159 classified these three individual-registry entries as inspection-only. The dedicated film renderer independently paints their existing oblique PNGs.",
  inspectedSubjects:legacy.length,registeredInspectionEntries:legacy.length,nativeViewCases:legacyChecks.reduce((n,row)=>n+row.views.length,0),
  activeCycleSamples:legacyChecks.reduce((n,row)=>n+row.motion.checks.length,0),newGeneratedPngs:0,board:legacyBoard,
  sources:[...sources.values()],subjects:legacyChecks,
  modules:["prototype/franchise-art.mjs","prototype/film-creatures.mjs","prototype/film-creature-loader.mjs","prototype/individual-sprites-v145.mjs","prototype/mission-projection.mjs","scripts/render_art_v160.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))})),
  limits:["Three existing subjects are checked separately from individual-catalogue coverage; no historical coverage report is rewritten.","The legacy renderer horizontally mirrors its single side view. These are not new drawings, eight directions, measured 35-degree cameras or complete approved animations.","The prepared movement probes only frame selection and source readiness. Loading failure is represented by an undecoded NativeImage, not an observed browser/network error.","Native rendering and unchanged valid saves do not certify browser layout, phone performance, collision gameplay, balance or visual 1:1 fidelity."]};
writeFileSync(out+"legacy-film-renderers.json",JSON.stringify(legacyReport,null,2)+"\n");

if(!legacyOnly){
  const manifest=JSON.parse(readFileSync(root+"data/individual-sprites-v160.json","utf8"));assert.equal(manifest.version,160);assert.ok(manifest.entries.length);
  const entries=manifest.entries,resources=new Map(),panels=[],checks=[];
  for(const entry of entries){assert.ok(INDIVIDUAL_SPRITES[entry.id]);resources.set(entry.id,loadIndividualSprite(entry.id));}
  await decodeAll();
  for(const entry of entries){
    const resource=resources.get(entry.id);assert.ok(individualSpriteReady(resource));
    const source=remember(resource.image,{fromV160:true,entryId:entry.id});assert.equal(source.sha256,entry.sha256);assert.deepEqual(source.dimensions,entry.dimensions);
    const heading=entry.facing==="west"?Math.PI:0,subject=entry.subjectId??entry.id;
    if(entry.displayOnly){
      assert.equal(ROSTER_BY_ID[subject],undefined,"Inspection-only Panther must not acquire a combat identity.");
      assert.equal(individualSpriteForHeading(subject,entry.projection,heading),null);
      assert.deepEqual(spriteMissionPresence(resource.entry).routes,[]);
      const displayWidth=entry.drawWidth??10*(entry.widthFactor??6),geometry=individualSpriteGeometry(resource.entry,resource.image,{width:displayWidth,heading}),zoom=4,padding=40;
      const width=Math.max(680,Math.ceil(Math.max(-geometry.left,geometry.left+geometry.width)*zoom*2+padding*2));
      const above=Math.max(36,-geometry.top),below=Math.max(24,geometry.top+geometry.height),height=Math.max(500,Math.ceil((above+below)*zoom+padding*2));
      const options={zoom,width,height,anchor:{x:width/2,y:padding+above*zoom},displayWidth},result=renderInspection(entry,resource,options);
      assert.equal(result.proof.result,true);assertBody(result,entry.path,entry.anchor,displayWidth,{oblique:entry.projection==="three-quarter"});
      const original=resource.image;let pendingInspection;
      try{resource.image=new NativeImage();pendingInspection=renderInspection(entry,resource,options);}finally{resource.image=original;}
      assert.equal(pendingInspection.proof.result,false);assert.equal(pendingInspection.proof.draws.length,0);
      checks.push({entryId:entry.id,subjectId:subject,projection:entry.projection,source,inspectionOnly:true,ready:result.proof,pending:pendingInspection.proof,opposite:null,artStatus:entry.visualStatus});
      panels.push({result,label:(entry.name??entry.id)+" · INSPECTION",caption:"Atelier seulement · échelle de galerie · aucun rayon, ennemi ou accès mission"});
      continue;
    }
    const radius=ROSTER_BY_ID[subject].r;
    assert.equal(individualSpriteForHeading(subject,entry.projection,heading)?.id,entry.id,"New view must actually be selected by the shipped renderer.");
    const geometry=individualSpriteGeometry(resource.entry,resource.image,{radius,heading}),zoom=4,padding=40;
    const width=Math.max(680,Math.ceil(Math.max(-geometry.left,geometry.left+geometry.width)*zoom*2+padding*2));
    const above=Math.max(36,-geometry.top),below=Math.max(24,geometry.top+geometry.height),height=Math.max(500,Math.ceil((above+below)*zoom+padding*2));
    const options={zoom,width,height,anchor:{x:width/2,y:padding+above*zoom}};
    const result=render(subject,heading,entry.projection,options);
    assertBody(result,entry.path,entry.anchor,radius*entry.widthFactor,{oblique:entry.projection==="three-quarter"});
    const original=resource.image;let fallback;
    try{resource.image=new NativeImage();fallback=render(subject,heading,entry.projection,options);}finally{resource.image=original;}
    assert.equal(fallback.proof.draws.some(draw=>draw.sourcePath===entry.path),false,"Undecoded selected image must not be drawn.");
    const opposite=render(subject,heading===0?Math.PI:0,entry.projection,options);
    if(entry.projection==="three-quarter"&&entry.mirrorSafe===false&&entry.directionCoverage?.includes("east_authored")&&!individualSpriteForHeading(subject,"three-quarter",Math.PI)){
      assert.equal(opposite.proof.draws.length,0,"Missing authored west uses the tactical fallback for this subject.");
    }
    checks.push({entryId:entry.id,subjectId:subject,projection:entry.projection,source,inspectionOnly:false,ready:result.proof,pending:fallback.proof,opposite:opposite.proof,artStatus:entry.visualStatus});
    panels.push({result,label:entry.name??entry.id,caption:`${entry.projection} · rayon ${radius} · zoom ×4 · pose V160`});
  }
  const image=board("V160 · Rendu du jeu et modèle d’inspection","Jeu : zoom ×4 et rayons du roster. Panther : échelle d’atelier, sans identité de combat.",panels,"creature-runtime.png");
  const report={version:160,baselineCommit:manifest.baseCommit,passed:true,method:"Playable PNGs use actual drawFranchiseEnemy, cached texture origins, real roster radius and saved prepared fixtures. Inspection-only art uses direct gallery-resource rendering without constructing gameplay state.",board:image,
    newEntryCount:entries.length,newUniquePngs:new Set(entries.map(entry=>entry.path)).size,runtimeEntries:entries.filter(entry=>!entry.displayOnly).length,inspectionEntries:entries.filter(entry=>entry.displayOnly).length,checks,legacyProof:"legacy-film-renderers.json",
    modules:["prototype/franchise-art.mjs","prototype/individual-sprites-v145.mjs","prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v160.mjs","prototype/mission-projection.mjs","scripts/render_art_v160.mjs"].map(path=>({path,sha256:sha(readFileSync(root+path))})),
    limits:["Prepared native renderer fixtures, not a browser or mobile playtest.","A source matching the manifest and appearing at the intended pivot does not certify canonical scale, calibrated perspective, anatomy or1:1 fidelity.","Panther is an inspection-only partial export, with no combat roster, mission route, runtime radius or authored three-quarter view.","New poses remain static, with direction limits explicit in the manifest. Historical film-renderer images are accounted for separately."]};
  writeFileSync(out+"creature-runtime.json",JSON.stringify(report,null,2)+"\n");
}
console.log(JSON.stringify({version:160,legacySubjects:legacy.length,legacyNativeCases:legacyReport.nativeViewCases,legacyBoard:legacyBoard.filename,newProof:!legacyOnly,passed:true}));
