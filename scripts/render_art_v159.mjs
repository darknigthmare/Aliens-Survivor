// Native renderer evidence: current Auriga views, retained history and fallback.
// Diagnostic canvases measure original textures; no source PNG is modified.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";

const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),pending=[],origins=new WeakMap();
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
  if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element "+type);
}};
globalThis.localStorage={getItem:key=>key==="as-reduced-fx"?"1":key==="as-volume"?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {INDIVIDUAL_SPRITES}=await mod("individual-sprite-registry-current.mjs");
const {individualSpriteForView,individualSpriteForHeading,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady,drawIndividualResource,drawIndividualWeapon}=await mod("individual-sprites-v145.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {drawMarine,loadMarineSprites}=await mod("marine.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,addEnemy,clearLine,fits}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
const {groundScale,setContextProjection}=await mod("mission-projection.mjs");
const {drawVehicle,loadVehicleArt,vehicleObliqueLayout,APC_WEST_VIEW_V157,VEHICLE_TYPES}=await mod("world-vehicles.mjs");
const {beginWorld,encodeWorld,decodeWorld}=await mod("world-engine.mjs");
const {hadley}=await mod("world-hadley.mjs");
const sha=value=>createHash("sha256").update(value).digest("hex");
const manifest=JSON.parse(readFileSync(root+"data/individual-sprites-v159.json","utf8"));
const historical=new Map([145,157,158].flatMap(version=>JSON.parse(readFileSync(root+`data/individual-sprites-v${version}.json`,"utf8")).entries.map(entry=>[entry.id,{...entry,batch:version}])));
const subject="fr_f97_auriga_soldier",dorsalId=subject+"__topdown_v159",eastId=subject+"__three_quarter_east",westId=subject+"__three_quarter_west",weaponId="weapon_auriga_pistol";
for(const id of [dorsalId,westId])assert.ok(manifest.entries.some(entry=>entry.id===id)&&INDIVIDUAL_SPRITES[id],"Assemble the V159 manifest and runtime registry before rendering "+id);
assert.equal(individualSpriteForView(subject,"topdown")?.id,dorsalId);
assert.equal(individualSpriteForView(subject,"three-quarter")?.id,eastId,"the generic oblique view remains the historical east default");
assert.equal(individualSpriteForHeading(subject,"three-quarter",0)?.id,eastId);
assert.equal(individualSpriteForHeading(subject,"three-quarter",Math.PI)?.id,westId);
assert.equal(INDIVIDUAL_SPRITES[westId].projectionDefault,false);
assert.equal(INDIVIDUAL_SPRITES[westId].runtimeUse,"authored_character_direction");

const views=[
  {key:"auriga_history",subject,entry:subject,projection:"topdown",mode:"history",heading:0,zoom:6,
    label:"AURIGA V145 · INSPECTION HISTORIQUE",caption:"Ancien PNG entier · accès direct explicite"},
  {key:"auriga_dorsal",subject,entry:dorsalId,projection:"topdown",mode:"runtime",heading:0,zoom:6,
    label:"AURIGA V159 · DESSUS ACTIF",caption:"Vrai drawFranchiseEnemy · nouveau costume"},
  {key:"auriga_east",subject,entry:eastId,projection:"three-quarter",mode:"runtime",heading:0,zoom:6,
    label:"AURIGA V158 · EST CONSERVÉ",caption:"Défaut trois quarts · même rayon 10"},
  {key:"auriga_west",subject,entry:westId,projection:"three-quarter",mode:"runtime",heading:Math.PI,zoom:6,
    label:"AURIGA V159 · OUEST DÉDIÉ",caption:"Sélection par cap · aucun miroir du flanc est"},
  {key:"auriga_pending",subject,entry:westId,projection:"three-quarter",mode:"pending",heading:Math.PI,zoom:6,
    label:"OUEST EN ATTENTE · SECOURS RÉEL",caption:"Est déjà chargé · aucun PNG emprunté"},
  {key:"call_smoke",subject:"annalee_call",entry:"annalee_call__topdown_v158",projection:"topdown",mode:"runtime",hero:true,heading:0,zoom:6,
    label:"CALL V158 · CONTRÔLE DU HÉROS",caption:"Vrais drawMarine + drawIndividualWeapon"},
  {key:"apc_smoke",subject:"vehicle_m577",entry:"vehicle_m577__three_quarter_west",projection:"three-quarter",mode:"runtime",vehicle:true,heading:Math.PI,zoom:32,
    label:"APC V157 · CONTRÔLE DU VÉHICULE",caption:"Rendu d’expédition distinct · zoom ×32 indiqué"}
];
const resources=new Map(),sourceChecks=[],marineSprites=loadMarineSprites(),vehicleArt=loadVehicleArt();
for(const id of new Set([...views.filter(view=>!view.vehicle).map(view=>view.entry),weaponId]))resources.set(id,loadIndividualSprite(id));
resources.set(APC_WEST_VIEW_V157.id,{entry:INDIVIDUAL_SPRITES[APC_WEST_VIEW_V157.id],image:vehicleArt.apcThreeQuarterWest,failed:false});
let decodedCount=0;while(decodedCount<pending.length){decodedCount=pending.length;await Promise.all(pending);}

function alphaBounds(canvas,threshold=32){
  const {width,height}=canvas,data=canvas.getContext("2d").getImageData(0,0,width,height).data;
  let left=width,top=height,right=0,bottom=0,pixels=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>=threshold){
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);pixels++;
  }
  return {threshold,bounds:pixels?[left,top,right,bottom]:null,occupiedPixels:pixels};
}
const sourceBounds=new Map();
for(const resource of resources.values()){
  const {entry,image}=resource;assert.ok(individualSpriteReady(resource),entry.id);
  const sourceSha256=sha(readFileSync(entry.src)),expected=manifest.entries.find(e=>e.id===entry.id)??historical.get(entry.id);
  assert.ok(expected,"Every measured PNG must have its existing provenance record: "+entry.id);
  assert.equal(fileURLToPath(entry.src),root+expected.path);assert.equal(sourceSha256,expected.sha256);
  assert.deepEqual([image.naturalWidth,image.naturalHeight],expected.dimensions);
  const canvas=createCanvas(image.naturalWidth,image.naturalHeight);canvas.getContext("2d").drawImage(image,0,0);
  const alpha=alphaBounds(canvas);sourceBounds.set(entry.path,alpha);
  sourceChecks.push({id:entry.id,path:entry.path,sha256:sourceSha256,dimensions:expected.dimensions,
    batch:expected.batch??159,fromV159:manifest.entries.some(e=>e.id===entry.id),selectedAttemptId:expected.selectedAttemptId??null,
    reuseOf:entry.reuseOf??null,supersedesView:entry.supersedesView??null,anchor:entry.anchor,drawWidth:entry.drawWidth??null,
    widthFactor:entry.widthFactor??null,mirrorSafe:entry.mirrorSafe??null,projectionDefault:entry.projectionDefault??true,runtimeUse:entry.runtimeUse??null,alpha});
}

// Shared character framing reserves the complete source canvas, including alpha
// margins. The APC uses its separate expedition units and an explicit larger zoom.
const zoom=6,padding=48;let above=28,below=30,side=28;
for(const view of views.filter(view=>!view.vehicle)){
  const resource=resources.get(view.entry),entry=resource.entry;
  const geometry=individualSpriteGeometry(entry,resource.image,view.hero?{width:entry.drawWidth??56}:{radius:ROSTER_BY_ID[view.subject].r,heading:view.heading});
  above=Math.max(above,-geometry.top);below=Math.max(below,geometry.top+geometry.height);side=Math.max(side,-geometry.left,geometry.left+geometry.width);
}
const W=Math.max(620,Math.ceil(side*zoom*2+padding*2)),H=Math.ceil((above+below)*zoom+padding*2),anchor={x:W/2,y:padding+above*zoom};
const columnStride=W+20,rowHeader=84,rowStride=rowHeader+H+56,boardHeader=136;
const board=createCanvas(columnStride*2,boardHeader+rowStride*4+54),g=board.getContext("2d");
g.fillStyle="#101a1d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dfebdf";g.font="bold 26px sans-serif";
g.fillText("V159 · Auriga, costume et directions réelles",24,36);
g.fillStyle="#a9bfb7";g.font="15px sans-serif";
g.fillText("Personnages : zoom ×6 commun, rayon Auriga 10. APC : expédition, unités distinctes et zoom ×32.",24,65);
g.fillText("PNG originaux entiers · source réellement dessinée tracée · scènes préparées sauvegardables · aucun certificat artistique 1:1.",24,90);
g.fillText("Vert : collision / empreinte au sol. Jaune : pivot du jeu. Panneau historique : inspection directe du fichier conservé.",24,114);
const checks=[];

function fixture(view){
  if(view.vehicle){
    const state=beginWorld(hadley);state.viewProjection=view.projection;
    const actor=state.vehicles.find(v=>v.kind==="apc");assert.ok(actor);actor.heading=view.heading;
    return {state,actor,serialize:()=>encodeWorld(state),restore:save=>decodeWorld(save,hadley),renderer:"drawVehicle",radius:null};
  }
  if(view.hero){
    const state=create(159,weaponId,"mission_survival_f97",view.subject);state.viewProjection=view.projection;
    return {state,actor:state.p,serialize:()=>serializeRun(state),restore:restoreRun,renderer:"drawMarine + drawIndividualWeapon",radius:state.p.r};
  }
  const state=create(159,"weapon_m41a","mission_salvage");state.viewProjection=view.projection;
  const def=ROSTER_BY_ID[view.subject];assert.equal(def.r,10);
  const distance=[120,96,64,48,32].find(distance=>{
    const at={x:state.p.x-Math.cos(view.heading)*distance,y:state.p.y};
    return fits(state.grid,at.x,at.y,def.r)&&clearLine(state.grid,at,state.p);
  });
  assert.ok(distance,"The staged soldier needs an unobstructed target and a free collision footprint.");
  const actor=addEnemy(state,view.subject,state.p.x-Math.cos(view.heading)*distance,state.p.y);assert.ok(actor);assert.equal(actor.r,10);
  return {state,actor,serialize:()=>serializeRun(state),restore:restoreRun,renderer:view.mode==="history"?"drawIndividualResource (explicit historical inspection)":"drawFranchiseEnemy",radius:actor.r};
}
function ground(ctx,view){
  const extent=view.vehicle?15:120,step=view.vehicle?1:10;
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(view.zoom,view.zoom*groundScale(view.projection));
  ctx.strokeStyle="#30494c";ctx.lineWidth=.6/view.zoom;
  for(let n=-extent;n<=extent;n+=step){ctx.beginPath();ctx.moveTo(-extent,n);ctx.lineTo(extent,n);ctx.moveTo(n,-extent);ctx.lineTo(n,extent);ctx.stroke();}
  ctx.strokeStyle="#637b72";ctx.lineWidth=1/view.zoom;ctx.beginPath();ctx.moveTo(-extent,0);ctx.lineTo(extent,0);ctx.stroke();ctx.restore();
}
function trace(ctx,paint){
  const draw=ctx.drawImage,scale=ctx.scale,rotate=ctx.rotate,fill=ctx.fill,dash=ctx.setLineDash;
  const draws=[],scales=[],rotations=[],dashes=[];let fills=0;
  ctx.drawImage=function(...args){
    const source=origins.get(args[0])??args[0],m=this.getTransform();
    assert.equal(args.length,5,"Every image draw uses the complete PNG canvas.");
    const path=fileURLToPath(source.src).replace(root,""),[x,y,w,h]=args.slice(-4);
    const map=([u,v])=>({x:m.a*u+m.c*v+m.e,y:m.b*u+m.d*v+m.f});
    const bounds=points=>({left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))});
    const complete=bounds([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(map));
    const sourceAlpha=sourceBounds.get(path);assert.ok(sourceAlpha?.bounds,path);
    const [left,top,right,bottom]=sourceAlpha.bounds;
    const occupied=bounds([[left,top],[right,top],[right,bottom],[left,bottom]].map(([u,v])=>map([x+w*u/source.naturalWidth,y+h*v/source.naturalHeight])));
    // Measure the exact texture/cached raster with the real draw transform on
    // a transparent diagnostic layer, excluding shadows, grid and guide marks.
    const measured=createCanvas(W,H),q=measured.getContext("2d");q.setTransform(m);
    q.globalAlpha=this.globalAlpha;q.imageSmoothingEnabled=this.imageSmoothingEnabled;q.imageSmoothingQuality=this.imageSmoothingQuality;
    q.drawImage(...args);
    draws.push({sourcePath:path,sourceSha256:sha(readFileSync(new URL(source.src))),rasterCache:source!==args[0],destination:[x,y,w,h],
      matrix:{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},determinant:m.a*m.d-m.b*m.c,bounds:complete,
      projectedSourceAlpha32Bounds:occupied,nativeTextureAlpha32:alphaBounds(measured),alphaMeasurementExcludes:"Ground shadow, tactical shapes, grid, collision and pivot guides"});
    return draw.apply(this,args);
  };
  ctx.scale=function(x,y){scales.push([x,y]);return scale.call(this,x,y);};
  ctx.rotate=function(angle){rotations.push(angle);return rotate.call(this,angle);};
  ctx.fill=function(...args){fills++;return fill.apply(this,args);};
  ctx.setLineDash=function(values){dashes.push([...values]);return dash.call(this,values);};
  let result;try{result=paint();}finally{ctx.drawImage=draw;ctx.scale=scale;ctx.rotate=rotate;ctx.fill=fill;ctx.setLineDash=dash;}
  return {result,draws,scales,rotations,dashes,fills};
}

for(const [index,view]of views.entries()){
  const row=Math.floor(index/2),column=index%2,x=column*columnStride+10,y=boardHeader+row*rowStride;
  const resource=resources.get(view.entry),entry=resource.entry,{state,actor,serialize,restore,renderer,radius}=fixture(view);
  const before=serialize(),restored=restore(before);assert.ok(restored,"The fixture is a valid game save.");
  if(view.vehicle)assert.equal(encodeWorld(restored),before);else assert.equal(serializeRun(restored),before);
  const defaultEntry=individualSpriteForView(view.subject,view.projection)?.id??null;
  const selectedEntry=view.vehicle?vehicleObliqueLayout(actor,vehicleArt,view.projection)?.view.id:individualSpriteForHeading(view.subject,view.projection,view.heading)?.id;
  if(view.mode==="history")assert.notEqual(defaultEntry,entry.id,"Historical inspection must not impersonate a current default.");
  else assert.equal(selectedEntry,entry.id);
  if(view.subject===subject&&view.projection==="three-quarter")assert.equal(defaultEntry,eastId);
  const layer=createCanvas(W,H),ctx=layer.getContext("2d");ctx.fillStyle="#19292c";ctx.fillRect(0,0,W,H);ground(ctx,view);
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(view.zoom,view.zoom*groundScale(view.projection));ctx.translate(-actor.x,-actor.y);setContextProjection(ctx,view.projection);
  const original=resource.image;
  if(view.mode==="pending"){
    assert.ok(individualSpriteReady(resources.get(eastId)),"The east texture is already loaded in the west pending fixture.");
    resource.image=new NativeImage();assert.equal(individualSpriteReady(resource),false);
  }
  let proof;
  try{
    proof=trace(ctx,()=>{
      if(view.mode==="history")return drawIndividualResource(ctx,resource,{x:actor.x,y:actor.y,heading:view.heading,radius:actor.r});
      if(view.hero){drawMarine(ctx,state,marineSprites);assert.ok(drawIndividualWeapon(ctx,state));return true;}
      if(view.vehicle){drawVehicle(ctx,actor,vehicleArt);return true;}
      return drawFranchiseEnemy(ctx,actor,state.p,state.tick);
    });
  }finally{resource.image=original;}
  assert.equal(proof.result,true);assert.equal(serialize(),before,"Rendering must not change the save, physical actor or RNG.");
  assert.ok(proof.scales.every(([sx,sy])=>sx>0&&sy>0),"An authored image must not be mirrored.");
  if(view.mode==="pending"){
    assert.equal(proof.draws.length,0,"No opposite flank or dorsal image can replace the selected pending west PNG.");
    assert.ok(proof.rotations.some(angle=>Math.abs(angle-Math.PI)<1e-8));
    assert.ok(proof.fills>1,"The tactical body remains visible beyond the ground shadow.");
  }else{
    assert.equal(proof.draws.length,view.hero?2:1,"One body/chassis only, with the existing pistol layer for Call.");
    const draw=proof.draws[0];assert.equal(draw.sourcePath,entry.path);
    const [dx,dy,dw,dh]=draw.destination,m=draw.matrix;
    const expectedWidth=view.vehicle?VEHICLE_TYPES.apc.length/APC_WEST_VIEW_V157.opaqueWidthFraction:view.hero?entry.drawWidth:actor.r*entry.widthFactor;
    assert.ok(Math.abs(dw-expectedWidth)<1e-8);assert.ok(Math.abs(dh/dw-resource.image.naturalHeight/resource.image.naturalWidth)<1e-8);
    const px=dx+dw*entry.anchor[0],py=dy+dh*entry.anchor[1];
    proof.projectedPivot={x:m.a*px+m.c*py+m.e,y:m.b*px+m.d*py+m.f};
    proof.pivotErrorPixels=Math.hypot(proof.projectedPivot.x-anchor.x,proof.projectedPivot.y-anchor.y);
    assert.ok(proof.pivotErrorPixels<.001,"Image pivot and physical contact agree within native float precision.");
    const native=draw.nativeTextureAlpha32.bounds;assert.ok(native);
    proof.nativeOccupiedHeightPixels=native[3]-native[1];proof.nativeOccupiedHeightWorld=proof.nativeOccupiedHeightPixels/view.zoom;
    proof.projectedSourceOccupiedHeightWorld=(draw.projectedSourceAlpha32Bounds.bottom-draw.projectedSourceAlpha32Bounds.top)/view.zoom;
    if(view.projection==="three-quarter"){
      assert.ok(Math.abs(m.a-view.zoom)<1e-5&&Math.abs(m.d-view.zoom)<1e-5&&Math.abs(m.b)<1e-7&&Math.abs(m.c)<1e-7,"The authored oblique texture is upright and unsquashed.");
      if(!view.vehicle)assert.equal(proof.rotations.length,0,"The authored character is not rotated to simulate another view.");
    }
    if(view.hero){assert.equal(proof.draws[1].sourcePath,INDIVIDUAL_SPRITES[weaponId].path);assert.equal(proof.draws[1].destination[2],13);}
    if(view.vehicle){
      assert.equal(vehicleObliqueLayout(actor,vehicleArt,view.projection).view,APC_WEST_VIEW_V157);
      assert.notEqual(individualSpriteForHeading(view.subject,view.projection,view.heading)?.id,entry.id,"The character selector does not take control of the APC flank.");
      proof.vehicleSelection="Existing authored_vehicle_renderer at heading PI, independent of character alternatives";
    }
  }
  for(const draw of proof.draws){
    const b=draw.bounds;assert.ok(draw.determinant>0);
    assert.ok(b.left>=padding-1&&b.top>=padding-1&&b.right<=W-padding+1&&b.bottom<=H-padding+1,"The complete original PNG fits inside the panel.");
  }
  ctx.strokeStyle="#8ce9ad";ctx.lineWidth=1.2/view.zoom;ctx.beginPath();
  if(view.vehicle)ctx.rect(actor.x-VEHICLE_TYPES.apc.length/2,actor.y-VEHICLE_TYPES.apc.width/2,VEHICLE_TYPES.apc.length,VEHICLE_TYPES.apc.width);
  else ctx.arc(actor.x,actor.y,actor.r,0,Math.PI*2);
  ctx.stroke();ctx.strokeStyle="#ffd18e";ctx.lineWidth=1.5/view.zoom;ctx.beginPath();
  const arm=view.vehicle ? .15 : 1;ctx.moveTo(actor.x-arm,actor.y);ctx.lineTo(actor.x+arm,actor.y);ctx.moveTo(actor.x,actor.y-arm);ctx.lineTo(actor.x,actor.y+arm);ctx.stroke();ctx.restore();
  g.fillStyle="#dcebdc";g.font="bold 16px sans-serif";g.fillText(view.label,x+10,y+28);
  g.fillStyle="#93b5a8";g.font="14px sans-serif";g.fillText(view.caption,x+10,y+52);
  g.drawImage(layer,x,y+rowHeader);g.fillStyle="#b6cbbb";g.font="13px monospace";
  const metric=view.mode==="pending"?"0 PNG · secours visible · cap ouest":view.vehicle?"Empreinte 9,2 × 3,65 unités · zoom ×32":view.hero?"Corps V158 + pistolet 13 · zoom ×6":`Rayon ${radius} · facteur ${entry.widthFactor.toFixed(5)} · zoom ×6`;
  g.fillText(metric,x+10,y+rowHeader+H+24);
  if(proof.nativeOccupiedHeightPixels!=null)g.fillText(`Hauteur alpha ≥32 : ${proof.nativeOccupiedHeightPixels} px au zoom du panneau`,x+10,y+rowHeader+H+43);
  checks.push({key:view.key,subject:view.subject,entry:entry.id,renderedEntry:view.mode==="pending"?null:entry.id,mode:view.mode,renderer,
    projection:view.projection,heading:view.heading,zoom:view.zoom,radius,defaultEntry,selectedEntry,
    fromV159:manifest.entries.some(e=>e.id===entry.id),historical:view.mode==="history",inheritedRuntime:view.mode==="runtime"&&!manifest.entries.some(e=>e.id===entry.id),
    groundPivot:anchor,saveHash:sha(before),saveCodec:view.vehicle?"encodeWorld/decodeWorld":"serializeRun/restoreRun",saveValid:true,saveUnchanged:true,
    state:view.vehicle?{worldId:state.worldId,kind:actor.kind,zone:actor.zone,heading:actor.heading,airborne:actor.airborne,tick:state.tick}:
      {mission:state.missionId,crewId:state.crewId,weaponId:state.weaponId,tick:state.tick,rWindup:actor.rWindup??null,rTicks:actor.rTicks??null,rng:state.rng,enemyShots:state.enemyShots.length,effects:state.effects.length},
    noMirror:true,fullPngCanvasInsideViewport:true,...proof});
}

const east=checks.find(check=>check.key==="auriga_east"),west=checks.find(check=>check.key==="auriga_west");
const expectedHeight=10*6.4*1233/1254;
for(const check of [east,west])assert.ok(Math.abs(check.projectedSourceOccupiedHeightWorld-expectedHeight)<1e-5,"Both source silhouettes share the measured V158 reference height.");
assert.ok(Math.abs(east.nativeOccupiedHeightPixels-west.nativeOccupiedHeightPixels)<=2,"Native rasterization should differ by at most two pixels at the common zoom.");
const comparison={alphaThreshold:32,reference:"V158 east Auriga, radius 10, occupied source height 1233 of 1254, widthFactor 6.4",expectedWorldHeight:expectedHeight,
  eastProjectedSourceWorldHeight:east.projectedSourceOccupiedHeightWorld,westProjectedSourceWorldHeight:west.projectedSourceOccupiedHeightWorld,
  eastNativePixels:east.nativeOccupiedHeightPixels,westNativePixels:west.nativeOccupiedHeightPixels,nativePixelDifference:west.nativeOccupiedHeightPixels-east.nativeOccupiedHeightPixels,
  commonCharacterZoom:zoom,limit:"Local display normalization, not canonical stature, foot anatomy, calibrated camera or 1:1 certification."};
// The eighth cell documents scale, rather than adding an unreported image panel.
const notesX=columnStride+30,notesY=boardHeader+3*rowStride+30;
g.fillStyle="#dcebdc";g.font="bold 20px sans-serif";g.fillText("MESURES ET PORTÉE",notesX,notesY);
g.font="16px sans-serif";g.fillStyle="#a9bfb7";
const lines=[
  "Auriga est et ouest : même rayon de collision 10.",
  `Hauteur source projetée : ${expectedHeight.toFixed(5)} unités.`,
  `Raster natif ×6 : est ${east.nativeOccupiedHeightPixels} px / ouest ${west.nativeOccupiedHeightPixels} px.`,
  "Pivot contrôlé dans la transformation réellement dessinée.",
  "Le défaut générique trois quarts reste la vue est V158.",
  "La vue ouest V159 dépend du cap, sans miroir ni rotation.",
  "Un chargement ouest en attente affiche le secours tactique.",
  "Call et l’APC sont des contrôles hérités, pas de nouveaux PNG.",
  "L’APC utilise ses propres unités d’expédition et son zoom.",
  "Images sources conservées entières, sans nettoyage raster.",
  "Scènes préparées : pas un playtest navigateur ou téléphone.",
  "Costumes, angles et poses restent en revue artistique."
];
for(const [index,line]of lines.entries())g.fillText(line,notesX,notesY+42+index*30);
g.fillStyle="#9fb8ae";g.font="14px sans-serif";g.fillText("Sept panneaux de rendu, plus ce relevé. Les silhouettes générées sont statiques ; aucune animation complète ni conformité 1:1 n’est revendiquée.",24,board.height-28);
const out=root+"docs/art/v159/";mkdirSync(out,{recursive:true});
const png=board.toBuffer("image/png");writeFileSync(out+"character-runtime.png",png);
const modules=["prototype/individual-sprites-v145.mjs","prototype/marine.mjs","prototype/franchise-art.mjs","prototype/world-vehicles.mjs","prototype/individual-sprite-registry-current.mjs","prototype/individual-sprite-registry-v158.mjs","prototype/individual-sprite-registry-v159.mjs","scripts/render_art_v159.mjs"];
const report={version:159,method:"Actual drawFranchiseEnemy, drawMarine/drawIndividualWeapon and drawVehicle on @napi-rs/canvas using decoded source PNGs. The historical comparator alone uses direct drawIndividualResource. Cached texture origins, draw transforms and isolated per-draw alpha bounds are traced.",
  scope:"Two new Auriga PNGs, retained east view, pending west fallback, explicit historical dorsal inspection, and inherited Call/APC regression panels.",
  dimensions:[board.width,board.height],panelDimensions:[W,H],commonCharacterZoom:zoom,vehicleZoom:32,commonGroundPivot:anchor,boardSha256:sha(png),
  sources:sourceChecks,modules:modules.map(path=>({path,sha256:sha(readFileSync(root+path))})),checks,comparison,panels:checks.length,
  newPngCount:sourceChecks.filter(source=>source.fromV159).length,newRuntimePanels:checks.filter(check=>check.mode==="runtime"&&check.fromV159).length,
  inheritedRuntimePanels:checks.filter(check=>check.inheritedRuntime).length,historicalInspectionPanels:checks.filter(check=>check.historical).length,
  pendingFallbackPanels:checks.filter(check=>check.mode==="pending").length,passed:true,
  limits:[
    "Native prepared renderer fixtures, not a browser, mobile, gamepad, full scene collision or human gameplay validation.",
    "Only the historical panel directly inspects an old PNG; current character panels call the shipped renderer and its actual selector.",
    "The pending west resource is replaced with an undecoded NativeImage during that panel while the east image stays decoded. Rendering leaves the serialized run unchanged.",
    "Source alpha bounds and native raster bounds are separate measurements. Per-draw alpha diagnostics exclude shadows, tactical fallback shapes and guide marks; low-alpha residue is not removed.",
    "The equal east/west displayed height is a local normalization against V158, not a canonical stature or calibrated 3D camera.",
    "Call's separate pistol and APC west texture are inherited regression controls. The expedition APC uses separate world units and zoom 32; it is not a scale comparison against survival actors.",
    "Two static oblique flanks cover east/west hemispheres with north/south ties kept east; they do not supply authored north/south views, eight directions or animation.",
    "Generated images remain review-pending. Costume details, anatomy, foot support, weapon grip and 1:1 fidelity are not certified by geometry and save checks."
  ]};
writeFileSync(out+"character-runtime.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,panels:checks.length,newPngs:report.newPngCount,newRuntimePanels:report.newRuntimePanels,inheritedRuntimePanels:report.inheritedRuntimePanels,pendingFallbackPanels:report.pendingFallbackPanels,comparison,dimensions:report.dimensions,files:["character-runtime.png","character-runtime.json"]}));
