// Preuve native par les renderers livrés. Les cadrages sont des fixtures
// déclarées ; ils ne constituent ni un playtest ni une référence de film.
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
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject);};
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
const {individualSpriteForView,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {drawIndividualScenery,individualTerrainImages}=await mod("individual-scenery-v145.mjs");
const {create,restoreGrid,TILE}=await mod("core.mjs");
const {serializeRun}=await mod("save.mjs");
const {terrainOuvrirQuartier}=await mod("terrain-v144.mjs");
const {dessinerCaseQuartier}=await mod("quartiers-v144.mjs");
const {hadley}=await mod("world-hadley.mjs");
const {beginWorld,getZone,encodeWorld,blocked}=await mod("world-engine.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const {groundScale,setContextProjection}=await mod("mission-projection.mjs");
const {coolingTowerLayout,isProcessorCooling}=await mod("world-cooling-v156.mjs");
const manifest=JSON.parse(readFileSync(root+"data/individual-sprites-v156.json","utf8"));
const retained=new Set(manifest.entries.map(e=>e.id)),resources=new Map(),modes=["topdown","three-quarter"];
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
for(const subject of ["fr_snake_neca_2019","fr_bishop_copy","prop_aps_cooling_tower"])for(const mode of modes){
  const entry=individualSpriteForView(subject,mode);if(!entry){assert.equal(subject,"prop_aps_cooling_tower");assert.equal(mode,"topdown");continue;}
  resources.set(entry.id,loadIndividualSprite(entry.id));
}
const art=loadWorldArt(hadley);await decoded();
for(const resource of resources.values()){
  assert.ok(individualSpriteReady(resource),resource.entry.id);
  const expected=manifest.entries.find(e=>e.id===resource.entry.id);
  if(expected){
    assert.equal(fileURLToPath(resource.entry.src),root+expected.path);
    assert.equal(createHash("sha256").update(readFileSync(resource.entry.src)).digest("hex"),expected.sha256);
  }
}
const W=900,H=620,stride=930,row=710;
const board=createCanvas(stride*2,112+row*3),g=board.getContext("2d");
g.fillStyle="#101a1d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dcebdc";g.font="bold 26px sans-serif";
g.fillText("V156 · Snake, Bishop et processeur atmosphérique",24,38);
g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Renderers réels · poses entières · appuis et sauvegardes contrôlés · scènes natives de contrôle, pas un playtest",24,66);
g.fillText("Snake : figurine NECA EXT, Archives seulement. Vues statiques et angles reconstruits ; fidélité 1:1 non certifiée.",24,89);
const checks=[];
const sha=text=>createHash("sha256").update(text).digest("hex");
function panel(index,title,detail){
  const canvas=createCanvas(W,H),ctx=canvas.getContext("2d"),x=index%2*stride+15,y=112+Math.floor(index/2)*row;
  ctx.fillStyle="#1a292b";ctx.fillRect(0,0,W,H);
  g.fillStyle="#dcebdc";g.font="bold 18px sans-serif";g.fillText(title,x+5,y+24);
  g.fillStyle="#9ab4ad";g.font="13px sans-serif";g.fillText(detail,x+5,y+46);
  return {canvas,ctx,finish(text){g.drawImage(canvas,x,y+58);g.fillStyle="#aac4b8";g.font="13px monospace";g.fillText(text,x+5,y+H+80);}};
}
function trace(ctx,entry,paint){
  const original=ctx.drawImage,draws=[];
  ctx.drawImage=function(...args){
    const source=origins.get(args[0])??args[0];
    if(String(source?.src)===String(entry.src)){
      const m=this.getTransform(),d=args.slice(-4),[x,y,w,h]=d;
      assert.equal(args.length,5,"Individual texture draw uses the full PNG canvas");
      const points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>({x:m.a*u+m.c*v+m.e,y:m.b*u+m.d*v+m.f}));
      const bounds={left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
      draws.push({sourcePath:fileURLToPath(entry.src).replace(root,""),sourceSha256:sha(readFileSync(entry.src)),rasterCache:source!==args[0],
        raster:[args[0].naturalWidth??args[0].width,args[0].naturalHeight??args[0].height],destination:d,
        matrix:{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},bounds});
    }
    return original.apply(this,args);
  };
  let result;try{result=paint();}finally{ctx.drawImage=original;}
  assert.equal(draws.length,1,entry.id+" must be the one selected texture");
  const b=draws[0].bounds;
  assert.ok(b.left>=24&&b.top>=24&&b.right<=W-24&&b.bottom<=H-24,entry.id+" PNG cropped: "+JSON.stringify(b));
  return {result,draws,fullPngCanvasInsideViewport:true};
}
function grid(ctx,scale,vertical,anchor){
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(scale,scale*vertical);
  ctx.strokeStyle="#3a5355";ctx.lineWidth=1/scale;
  for(let n=-100;n<=100;n+=10){ctx.beginPath();ctx.moveTo(-100,n);ctx.lineTo(100,n);ctx.moveTo(n,-100);ctx.lineTo(n,100);ctx.stroke();}
  ctx.restore();
}
function fitAnchor(geometry,zoom){return {x:W/2-(geometry.left+geometry.width/2)*zoom,y:H/2-(geometry.top+geometry.height/2)*zoom};}


for(const [subject,label,offset] of [["fr_snake_neca_2019","Snake Alien · NECA2019",0],["fr_bishop_copy","Bishop copie",2]])for(const [column,projection] of modes.entries()){
  const entry=individualSpriteForView(subject,projection),resource=resources.get(entry.id),def=ROSTER_BY_ID[subject];
  const p=panel(offset+column,label+" · "+(column?"trois quarts V156":subject==="fr_snake_neca_2019"?"dessus V156":"dessus historique V145"),
    "drawFranchiseEnemy · même rayon de collision · pose est sans miroir");
  const state=create(426,"weapon_m41a","mission_salvage"),body={id:1,type:subject,x:0,y:0,r:def.r,hp:def.hp,rTicks:0,rWindup:0,archetype:def.archetype};
  state.enemies=[body];const before=serializeRun(state),geometry=individualSpriteGeometry(entry,resource.image,{radius:def.r,heading:0});
  const zoom=Math.min(8,(W-100)/geometry.width,(H-100)/geometry.height),anchor=fitAnchor(geometry,zoom);
  grid(p.ctx,zoom,groundScale(projection),anchor);
  p.ctx.save();p.ctx.translate(anchor.x,anchor.y);p.ctx.scale(zoom,zoom*groundScale(projection));setContextProjection(p.ctx,projection);
  const proof=trace(p.ctx,entry,()=>drawFranchiseEnemy(p.ctx,body,{x:100,y:0},0));assert.equal(proof.result,true);
  p.ctx.strokeStyle="#a3e6ba";p.ctx.lineWidth=1.2/zoom;p.ctx.beginPath();p.ctx.arc(0,0,def.r,0,Math.PI*2);p.ctx.stroke();
  p.ctx.strokeStyle="#ffd18e";p.ctx.beginPath();p.ctx.moveTo(-.6,0);p.ctx.lineTo(.6,0);p.ctx.moveTo(0,-.6);p.ctx.lineTo(0,.6);p.ctx.stroke();p.ctx.restore();
  assert.equal(serializeRun(state),before);p.finish("PNG entier · sauvegarde Archives inchangée · r="+def.r);
  checks.push({subject,projection,entry:entry.id,fromV156:retained.has(entry.id),renderer:"drawFranchiseEnemy",radius:def.r,zoom,
    stagedState:"Archives fixture with registered identity; no simulation ticks advanced.",saveHash:sha(before),saveUnchanged:true,...proof});
}
const zone=getZone(hadley,"lv426"),processor=zone.props.find(isProcessorCooling);assert.ok(processor);
for(const [column,projection] of modes.entries()){
  const entry=individualSpriteForView("prop_aps_cooling_tower",projection),layout=coolingTowerLayout(processor,projection);
  const p=panel(4+column,"Hadley · refroidissement APS · "+(column?"trois quarts V156":"dessus existant"),
    "Vrai drawScene · caméra depuis le Cheyenne en vol · empreinte et entrées conservées");
  const s=beginWorld(hadley);s.zone=zone.id;s.viewProjection=projection;
  const shipIndex=s.vehicles.findIndex(v=>v.kind==="dropship"),ship=s.vehicles[shipIndex];assert.ok(ship);
  Object.assign(ship,{zone:s.zone,x:processor.x,y:processor.y-30,airborne:true,heading:0});s.seat=shipIndex;
  Object.assign(s.player,{x:ship.x,y:ship.y});
  drawScene(p.ctx,W,H,hadley,s,art,null);await decoded();const before=encodeWorld(s);
  let proof;
  if(entry)proof=trace(p.ctx,entry,()=>drawScene(p.ctx,W,H,hadley,s,art,null));
  else{
    let facadeDraws=0;const original=p.ctx.drawImage;
    p.ctx.drawImage=function(...args){const source=origins.get(args[0])??args[0];if(String(source?.src).includes("individual_v156/aps_cooling_tower"))facadeDraws++;return original.apply(this,args);};
    let camera;try{camera=drawScene(p.ctx,W,H,hadley,s,art,null);}finally{p.ctx.drawImage=original;}
    assert.equal(facadeDraws,0);proof={result:camera,draws:[],dedicatedOverheadAbsent:true,historicalRoofRetained:true};
  }
  assert.equal(blocked(zone,processor.x,processor.y),true);assert.equal(encodeWorld(s),before);
  p.finish("Empreinte146×120m du jeu inchangée · échelle et emplacement adaptés");
  checks.push({subject:"prop_aps_cooling_tower",projection,entry:entry?.id??null,fromV156:!!entry,renderer:"drawScene",
    processor:{x:processor.x,y:processor.y,w:processor.w,h:processor.h},layout,solidCenterStillBlocked:true,
    stagedState:"beginWorld(hadley); existing Cheyenne placed in flight above processor for the real wide flight camera. No simulation tick or external zoom.",
    camera:proof.result,saveHash:sha(before),saveUnchanged:true,...proof});
}
const out=root+"docs/art/v156/";mkdirSync(out,{recursive:true});
writeFileSync(out+"content-runtime.png",board.toBuffer("image/png"));
const report={version:156,method:"Actual drawFranchiseEnemy and drawScene on @napi-rs/canvas. Native image/raster-cache origins are traced at real drawImage calls.",
  dimensions:[board.width,board.height],panels:checks.length,newV156Views:[...new Set(checks.filter(c=>c.fromV156).map(c=>c.entry))],
  historicalCounterparts:checks.filter(c=>!c.fromV156).map(c=>c.entry),checks,passed:true,
  remainingV156Views:"APC and landed Cheyenne covered by the dedicated vehicle renderer proof in this folder.",
  limits:["Native staged renderer evidence; not browser, mobile, gamepad or human gameplay validation.",
    "Snake combat and scale are local adaptations. This is a licensed collectible design restricted to Archives, not a film caste.",
    "Historical Bishop topdown is a labelled comparison, not a new export or newly approved reference.",
    "Cooling structure is one reconstructed component of the APS, placed on the existing game footprint. Plant scale and complete geometry are not certified.",
    "No overhead cooling PNG is invented. Topdown retains the existing processor roof. Other surrounding architecture keeps its existing renderer.",
    "Selected images remain review-pending. Full PNG containment and unchanged saves are checked; no animation, measured 3D geometry or film fidelity certification is implied."]};
writeFileSync(out+"content-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,panels:checks.length,newViews:report.newV156Views.length,dimensions:report.dimensions}));
