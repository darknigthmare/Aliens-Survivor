// Native Canvas evidence through the actual mission character renderer.
// Staged fixtures are labelled and save-valid; this is not a browser playtest.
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
const {individualSpriteForView,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {create,addEnemy,clearLine,step}=await mod("core.mjs");
const {serializeRun,restoreRun}=await mod("save.mjs");
const {groundScale,setContextProjection}=await mod("mission-projection.mjs");
const sha=value=>createHash("sha256").update(value).digest("hex");
const manifest=JSON.parse(readFileSync(root+"data/individual-sprites-v157.json","utf8"));
const subjects=[
  {id:"fr_call_copy",label:"Call copie · rôle hostile ORI",note:"Dorsal V145 : gilet kaki à grandes poches. Nouveau trois quarts : combinaison bleu marine ; aucun accord 1:1 implicite."},
  {id:"fr_wy_recovery_tech",label:"Technicien caméra · Alien³ / simulation ORI",note:"Cadrage réel : tick 16, rWindup=15. La caméra ne tire pas. Les accessoires du dorsal historique diffèrent."},
  {id:"fr_wy_recovery_lead",label:"Chef de récupération · tenue commando réemployée",note:"Même PNG que le commando V154. Le grade de chef est un rôle du jeu, pas un costume de personnage vérifié séparément."}
];
const columns=[
  {projection:"topdown",heading:0,label:"DESSUS HISTORIQUE · EST",caption:"V145 conservé · comparaison de costume"},
  {projection:"three-quarter",heading:0,label:"TROIS QUARTS · EST DISPONIBLE",caption:"V157 retenu · pose statique sans miroir"},
  {projection:"three-quarter",heading:Math.PI,label:"TROIS QUARTS · OUEST NON DESSINÉ",caption:"Silhouette tactique existante · zéro PNG inversé"}
];
const resources=new Map(),sourceChecks=[];
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
for(const subject of subjects)for(const projection of ["topdown","three-quarter"]){
  const entry=individualSpriteForView(subject.id,projection);assert.ok(entry,subject.id+" "+projection);
  resources.set(entry.id,loadIndividualSprite(entry.id));
}
await decoded();
for(const resource of resources.values()){
  const {entry,image}=resource;assert.ok(individualSpriteReady(resource),entry.id);
  const sourceSha256=sha(readFileSync(entry.src)),expected=manifest.entries.find(e=>e.id===entry.id);
  if(expected){assert.equal(fileURLToPath(entry.src),root+expected.path);assert.equal(sourceSha256,expected.sha256);}
  sourceChecks.push({id:entry.id,path:entry.path,sha256:sourceSha256,dimensions:[image.naturalWidth,image.naturalHeight],
    fromV157:!!expected,reuseOf:entry.reuseOf??null,anchor:entry.anchor,widthFactor:entry.widthFactor,mirrorSafe:entry.mirrorSafe??null});
}

// One fixed scale and ground pivot for every subject and column. The panel
// reserves the complete PNG canvas, including transparent margins; no crop.
const zoom=6,padding=48;let above=0,below=0,side=0;
for(const subject of subjects)for(const projection of ["topdown","three-quarter"]){
  const entry=individualSpriteForView(subject.id,projection),resource=resources.get(entry.id);
  const g=individualSpriteGeometry(entry,resource.image,{radius:ROSTER_BY_ID[subject.id].r,heading:0});
  assert.equal(g.angle,0,"these historical east poses need no rotation in the comparison");
  above=Math.max(above,-g.top);below=Math.max(below,g.top+g.height);side=Math.max(side,-g.left,g.left+g.width);
}
const W=Math.max(620,Math.ceil(side*zoom*2+padding*2)),H=Math.ceil((above+below)*zoom+padding*2);
const anchor={x:W/2,y:padding+above*zoom},columnStride=W+20,rowHeader=102,rowStride=rowHeader+H+42,boardHeader=122;
const board=createCanvas(columnStride*3,boardHeader+rowStride*subjects.length+60),g=board.getContext("2d");
g.fillStyle="#101a1d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dfebdf";g.font="bold 26px sans-serif";
g.fillText("V157 · Call et récupération Weyland-Yutani",24,36);
g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Vrai drawFranchiseEnemy · zoom ×6 commun · mêmes rayons de collision · aucune retouche des PNG",24,64);
g.fillText("Fixtures Archives validées par sauvegarde ; preuve de rendu native, pas un playtest. Pose 35° reconstruite, fidélité 1:1 non certifiée.",24,88);
g.fillText("Vert : collision au sol. Jaune : pivot du jeu (centre historique / appui en 3/4). À l’ouest, le secours tactique ne retourne aucun costume.",24,110);
const checks=[];

function fixture(subject,projection,heading){
  const s=create(157,"weapon_m41a","mission_salvage");s.viewProjection=projection;s.nextSpawn=1e9;s.p.reload=1e9;
  const e=addEnemy(s,subject,s.p.x-Math.cos(heading)*120,s.p.y);
  assert.ok(e&&clearLine(s.grid,e,s.p),"the staged actor has a valid target and unobstructed line");
  if(subject==="fr_wy_recovery_tech"){
    for(let i=0;i<16;i++)step(s,{x:0,y:0});
    assert.equal(e.rWindup,15);assert.equal(s.enemyShots.length,0);assert.equal(s.effects.length,0);
  }
  const decoded=restoreRun(serializeRun(s));assert.deepEqual(decoded.enemies,s.enemies);
  return {s,e};
}
function ground(ctx,projection){
  ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(zoom,zoom*groundScale(projection));
  ctx.strokeStyle="#30494c";ctx.lineWidth=.6/zoom;
  for(let n=-120;n<=120;n+=10){ctx.beginPath();ctx.moveTo(-120,n);ctx.lineTo(120,n);ctx.moveTo(n,-120);ctx.lineTo(n,120);ctx.stroke();}
  ctx.strokeStyle="#637b72";ctx.lineWidth=1/zoom;ctx.beginPath();ctx.moveTo(-120,0);ctx.lineTo(120,0);ctx.stroke();ctx.restore();
}
function trace(ctx,paint){
  const draw=ctx.drawImage,scale=ctx.scale,dash=ctx.setLineDash,rotate=ctx.rotate;
  const draws=[],scales=[],dashes=[],rotations=[];
  ctx.drawImage=function(...args){
    const source=origins.get(args[0])??args[0],m=this.getTransform();
    assert.equal(args.length,5,"the character uses the complete PNG canvas");
    const [x,y,w,h]=args.slice(-4),points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([u,v])=>({x:m.a*u+m.c*v+m.e,y:m.b*u+m.d*v+m.f}));
    draws.push({sourcePath:fileURLToPath(source.src).replace(root,""),sourceSha256:sha(readFileSync(new URL(source.src))),rasterCache:source!==args[0],
      destination:[x,y,w,h],matrix:{a:m.a,b:m.b,c:m.c,d:m.d,e:m.e,f:m.f},determinant:m.a*m.d-m.b*m.c,
      bounds:{left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))}});
    return draw.apply(this,args);
  };
  ctx.scale=function(x,y){scales.push([x,y]);return scale.call(this,x,y);};
  ctx.setLineDash=function(values){dashes.push([...values]);return dash.call(this,values);};
  ctx.rotate=function(angle){rotations.push(angle);return rotate.call(this,angle);};
  let result;try{result=paint();}finally{ctx.drawImage=draw;ctx.scale=scale;ctx.setLineDash=dash;ctx.rotate=rotate;}
  return {result,draws,scales,dashes,rotations};
}

for(const [row,subject]of subjects.entries()){
  const y=boardHeader+row*rowStride;
  g.fillStyle="#e0ecdf";g.font="bold 20px sans-serif";g.fillText(subject.label+" · r="+ROSTER_BY_ID[subject.id].r,24,y+24);
  g.fillStyle="#a5bdb3";g.font="14px sans-serif";g.fillText(subject.note,24,y+48);
  for(const [column,view]of columns.entries()){
    const {projection,heading}=view,x=column*columnStride+10;
    const entry=individualSpriteForView(subject.id,projection),fallback=column===2,{s,e}=fixture(subject.id,projection,heading);
    const layer=createCanvas(W,H),ctx=layer.getContext("2d");ctx.fillStyle="#19292c";ctx.fillRect(0,0,W,H);ground(ctx,projection);
    ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(zoom,zoom*groundScale(projection));ctx.translate(-e.x,-e.y);setContextProjection(ctx,projection);
    const before=serializeRun(s),proof=trace(ctx,()=>drawFranchiseEnemy(ctx,e,s.p,s.tick));
    assert.equal(proof.result,true);assert.equal(serializeRun(s),before,"drawing must not mutate a save or RNG");
    assert.ok(proof.scales.every(([sx,sy])=>sx>0&&sy>0),"no horizontal or vertical image mirroring");
    if(fallback){
      assert.equal(entry.mirrorSafe,false);assert.ok(entry.directionCoverage.includes("east_authored"));
      assert.equal(proof.draws.length,0,"west falls back without drawing the east or historical PNG");
      assert.ok(proof.rotations.some(a=>Math.abs(a-Math.PI)<1e-8),"the tactical shape faces west");
    }else{
      assert.equal(proof.draws.length,1,entry.id+" must be the one selected texture");
      const draw=proof.draws[0],b=draw.bounds;assert.equal(draw.sourcePath,entry.path);assert.ok(draw.determinant>0);
      assert.ok(b.left>=padding-1&&b.top>=padding-1&&b.right<=W-padding+1&&b.bottom<=H-padding+1,"entire PNG stays inside the panel");
      const [dx,dy,dw,dh]=draw.destination,m=draw.matrix;
      const px=dx+dw*entry.anchor[0],py=dy+dh*entry.anchor[1];
      const projected={x:m.a*px+m.c*py+m.e,y:m.b*px+m.d*py+m.f};
      proof.pivotErrorPixels=Math.hypot(projected.x-anchor.x,projected.y-anchor.y);
      assert.ok(proof.pivotErrorPixels<.001,"image pivot coincides with the game contact within native float precision: "+JSON.stringify({projected,anchor,error:proof.pivotErrorPixels}));
      proof.projectedPivot=projected;
    }
    if(subject.id==="fr_wy_recovery_tech")assert.equal(proof.dashes.length,0,"framing cannot announce a weapon shot");
    ctx.strokeStyle="#8ce9ad";ctx.lineWidth=1.2/zoom;ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle="#ffd18e";ctx.lineWidth=1.5/zoom;ctx.beginPath();ctx.moveTo(e.x-1,e.y);ctx.lineTo(e.x+1,e.y);ctx.moveTo(e.x,e.y-1);ctx.lineTo(e.x,e.y+1);ctx.stroke();ctx.restore();
    g.fillStyle="#dcebdc";g.font="bold 15px sans-serif";g.fillText(view.label,x+10,y+75);
    g.fillStyle="#93b5a8";g.font="13px sans-serif";g.fillText(view.caption,x+10,y+94);
    g.drawImage(layer,x,y+rowHeader);g.fillStyle="#b6cbbb";g.font="13px monospace";
    g.fillText(fallback?"0 PNG · secours procédural · pas de miroir":"1 PNG entier · pivot commun · facteur "+entry.widthFactor,x+10,y+rowHeader+H+23);
    checks.push({subject:subject.id,projection,heading,entry:entry.id,renderedEntry:fallback?null:entry.id,renderer:"drawFranchiseEnemy",
      fromV157:!fallback&&projection==="three-quarter",historical:projection==="topdown",fallback,zoom,radius:e.r,groundPivot:anchor,
      state:{mission:s.missionId,tick:s.tick,rWindup:e.rWindup,rTicks:e.rTicks,rReady:e.rReady,rng:s.rng,enemyShots:s.enemyShots.length,effects:s.effects.length},
      saveHash:sha(before),saveValid:true,saveUnchanged:true,noMirror:true,fullPngCanvasInsideViewport:fallback?null:true,...proof});
  }
}
g.fillStyle="#9fb8ae";g.font="14px sans-serif";
g.fillText("Les différences entre vêtements et proportions des dorsaux historiques et des nouvelles poses restent visibles et ne sont pas corrigées dans cette preuve.",24,board.height-32);
const out=root+"docs/art/v157/";mkdirSync(out,{recursive:true});
writeFileSync(out+"character-runtime.png",board.toBuffer("image/png"));
const report={version:157,method:"Actual drawFranchiseEnemy on @napi-rs/canvas with decoded source PNGs; texture-cache origins and native transforms traced at drawImage calls.",
  scope:"Three retained enemy identities, labelled historical east counterparts, authored east poses and unsupported west tactical fallback. No vehicles.",
  dimensions:[board.width,board.height],panelDimensions:[W,H],commonZoom:zoom,commonGroundPivot:anchor,
  sources:sourceChecks,checks,panels:checks.length,passed:true,
  runtimeProof:"recovery-camera-runtime-proof.json",visualReview:"character-runtime-review.md",
  limits:[
    "Native staged renderer evidence; not browser, mobile, gamepad, full scene collision or human gameplay validation.",
    "One static east pose per subject. West uses existing procedural tactical geometry. No mirrored costume, opposite artwork or completed animation is asserted.",
    "The historical Call topdown has a khaki vest with large pockets; the new source-informed view has a navy jumpsuit. This discrepancy is retained and labelled.",
    "The historical camera technician differs in headwear, gloves, boots and badges. The new image does not retroactively approve its dorsal counterpart.",
    "The recovery leader reuses the V154 commando image, not a separately verified leader costume or film character.",
    "Camera framing is captured after 16 actual core ticks, rWindup=15, with no weapon telegraph. Its broader runtime correction is covered by the sibling proof.",
    "Collision radii, width factors and ground pivots are game readability choices. A shared geometric pivot does not certify sole geometry, metric scale, camera calibration or 1:1 fidelity.",
    "Generated images remain review-pending. This script checks integrity, direction selection and unmodified saves; the separate review records visual observations."
  ]};
writeFileSync(out+"character-runtime.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,panels:checks.length,newViews:checks.filter(c=>c.fromV157).length,westFallbacks:checks.filter(c=>c.fallback).length,dimensions:report.dimensions,files:["character-runtime.png","character-runtime.json"]}));
