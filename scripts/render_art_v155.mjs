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
const {uplinkLayout,isHadleyUplink}=await mod("world-uplink-v155.mjs");
const manifest=JSON.parse(readFileSync(root+"data/individual-sprites-v155.json","utf8"));
const retained=new Set(manifest.entries.map(e=>e.id)),resources=new Map(),modes=["topdown","three-quarter"];
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
for(const subject of ["fr_mantis_neca_2016","prop_space_jockey","prop_hadley_uplink"])for(const mode of modes){
  const entry=individualSpriteForView(subject,mode);assert.ok(entry,subject+" "+mode);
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
g.fillText("V155 · Castes, pilote fossilisé et tour de liaison",24,38);
g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Renderers réels · poses entières · appuis et sauvegardes contrôlés · scènes natives de contrôle, pas un playtest",24,66);
g.fillText("Mantis : objet de collection EXT, Archives seulement. Vues statiques et angles reconstruits ; fidélité 1:1 non certifiée.",24,89);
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

for(const [column,projection] of modes.entries()){
  const subject="fr_mantis_neca_2016",entry=individualSpriteForView(subject,projection),resource=resources.get(entry.id),def=ROSTER_BY_ID[subject];
  const p=panel(column,"Mantis Alien · "+(column?"trois quarts réutilisé":"vue de dessus V155"),
    "drawFranchiseEnemy · agrandissement ×8 · même rayon de jeu · pose est sans miroir");
  const state=create(426,"weapon_m41a","mission_salvage"),body={id:1,type:subject,x:0,y:0,r:def.r,hp:def.hp,rTicks:0,rWindup:0,archetype:def.archetype};
  state.enemies=[body];const before=serializeRun(state),geometry=individualSpriteGeometry(entry,resource.image,{radius:def.r,heading:0}),zoom=8,anchor=fitAnchor(geometry,zoom);
  grid(p.ctx,zoom,groundScale(projection),anchor);
  p.ctx.save();p.ctx.translate(anchor.x,anchor.y);p.ctx.scale(zoom,zoom*groundScale(projection));setContextProjection(p.ctx,projection);
  const proof=trace(p.ctx,entry,()=>drawFranchiseEnemy(p.ctx,body,{x:100,y:0},0));assert.equal(proof.result,true);
  p.ctx.strokeStyle="#a3e6ba";p.ctx.lineWidth=1.2/zoom;p.ctx.beginPath();p.ctx.arc(0,0,def.r,0,Math.PI*2);p.ctx.stroke();
  p.ctx.strokeStyle="#ffd18e";p.ctx.beginPath();p.ctx.moveTo(-.6,0);p.ctx.lineTo(.6,0);p.ctx.moveTo(0,-.6);p.ctx.lineTo(0,.6);p.ctx.stroke();p.ctx.restore();
  assert.equal(serializeRun(state),before);p.finish("PNG entier · sauvegarde Archives inchangée · r="+def.r);
  checks.push({subject,projection,entry:entry.id,fromV155:retained.has(entry.id),renderer:"drawFranchiseEnemy",radius:def.r,zoom,
    stagedState:"Archives fixture with the registered Mantis type; no simulation ticks advanced.",saveHash:sha(before),saveUnchanged:true,...proof});
}

const closed=create(426,"weapon_m41a","mission_survival_derelict",undefined,{quartiersDerelict:true,terrain:true});
const closedSurface=createCanvas(8,8).getContext("2d");setContextProjection(closedSurface,"three-quarter");
assert.equal(drawIndividualScenery(closedSurface,closed),false);
for(const [column,projection] of modes.entries()){
  const subject="prop_space_jockey",entry=individualSpriteForView(subject,projection),resource=resources.get(entry.id);
  const p=panel(2+column,"Space Jockey · "+(column?"trois quarts V155":"dessus historique V145"),
    "drawIndividualScenery · salle du pilote ouverte · sol et murs par dessinerCaseQuartier");
  const s=create(426,"weapon_m41a","mission_survival_derelict",undefined,{quartiersDerelict:true,terrain:true});
  s.quartiers.ouverts=[true,true,true,false];
  for(const id of ["abords","galeries","pilote"])terrainOuvrirQuartier(s,id);
  restoreGrid(s);assert.ok(s.terrain.quartiers.find(q=>q.id==="pilote").ouvert);
  individualTerrainImages(s);await decoded();
  const origin={x:114.5*TILE,y:25.5*TILE},zoom=3.6,vertical=groundScale(projection);
  const geometry=individualSpriteGeometry(entry,resource.image,{width:112,heading:0}),anchor=fitAnchor(geometry,zoom);
  const camera={x:origin.x-anchor.x/zoom,y:origin.y-anchor.y/(zoom*vertical),w:W/zoom,h:H/(zoom*vertical)};
  const before=serializeRun(s);p.ctx.save();p.ctx.translate(anchor.x,anchor.y);p.ctx.scale(zoom,zoom*vertical);p.ctx.translate(-origin.x,-origin.y);setContextProjection(p.ctx,projection);
  for(let y=Math.max(0,Math.floor(camera.y/TILE));y<Math.min(88,Math.ceil((camera.y+camera.h)/TILE));y++)
    for(let x=Math.max(0,Math.floor(camera.x/TILE));x<Math.min(128,Math.ceil((camera.x+camera.w)/TILE));x++)dessinerCaseQuartier(p.ctx,s,x,y);
  const proof=trace(p.ctx,entry,()=>drawIndividualScenery(p.ctx,s));assert.equal(proof.result,true);p.ctx.restore();
  assert.equal(serializeRun(s),before);p.finish("PNG entier · siège fixe 3×3 cases · sauvegarde Derelict inchangée");
  checks.push({subject,projection,entry:entry.id,fromV155:retained.has(entry.id),renderer:"drawIndividualScenery",terrainRenderer:"dessinerCaseQuartier",zoom,
    camera,origin,solidSeat:[113,24,3,3],pilotRoomOpen:true,closedRoomDraws:false,
    stagedState:"begin contract seed426; abords/galeries/pilote explicitly opened before rendering; no simulation ticks advanced.",
    saveHash:sha(before),saveUnchanged:true,...proof});
}

const zone=getZone(hadley,"lv426"),tower=zone.props.find(isHadleyUplink);assert.ok(tower);
for(const [column,projection] of modes.entries()){
  const entry=individualSpriteForView("prop_hadley_uplink",projection),layout=uplinkLayout(tower,projection);
  const p=panel(4+column,"Hadley · tour de liaison · "+(column?"trois quarts":"vue de dessus"),
    "Vrai drawScene · caméra 900×620 · emplacement et rectangle solides conservés");
  const s=beginWorld(hadley);s.zone=zone.id;s.viewProjection=projection;s.player.x=tower.x+5;s.player.y=tower.y-13;
  assert.equal(blocked(zone,s.player.x,s.player.y),false,"staged player must stand outside scenery collisions");
  drawScene(p.ctx,W,H,hadley,s,art,null);await decoded();
  const before=encodeWorld(s),solid=[tower.x-tower.w/2,tower.y-tower.h/2,tower.w,tower.h];
  let genericFootprintPaints=0;
  const rectMethods={fillRect:p.ctx.fillRect,strokeRect:p.ctx.strokeRect};
  for(const [name,method] of Object.entries(rectMethods))p.ctx[name]=function(...args){
    if(args.length===4&&args.every((value,i)=>value===solid[i]))genericFootprintPaints++;
    return method.apply(this,args);
  };
  let proof;
  try{proof=trace(p.ctx,entry,()=>drawScene(p.ctx,W,H,hadley,s,art,null));}
  finally{for(const [name,method] of Object.entries(rectMethods))p.ctx[name]=method;}
  assert.equal(genericFootprintPaints,0,"No generic wall fill/outline underneath the loaded tower");
  assert.equal(blocked(zone,tower.x,tower.y),true,"The tower's collision survives the presentation fix");
  assert.equal(encodeWorld(s),before);p.finish("PNG entier · joueur hors collision · sauvegarde Hadley inchangée");
  checks.push({subject:"prop_hadley_uplink",projection,entry:entry.id,fromV155:retained.has(entry.id),renderer:"drawScene",
    tower:{x:tower.x,y:tower.y,w:tower.w,h:tower.h},layout,player:{x:s.player.x,y:s.player.y},playerBlocked:false,
    genericFootprintPaints,solidCenterStillBlocked:blocked(zone,tower.x,tower.y),
    stagedState:"beginWorld(hadley), player at tower.x+5 / tower.y-13; reduced effects for clear inspection; no simulation ticks advanced.",
    camera:proof.result,saveHash:sha(before),saveUnchanged:true,...proof});
}
const out=root+"docs/art/v155/";mkdirSync(out,{recursive:true});
writeFileSync(out+"content-runtime.png",board.toBuffer("image/png"));
const report={version:155,method:"Actual drawFranchiseEnemy, drawIndividualScenery + dessinerCaseQuartier, and drawScene on @napi-rs/canvas. Native image/raster-cache origins are traced at real drawImage calls.",
  dimensions:[board.width,board.height],panels:checks.length,newV155Views:[...new Set(checks.filter(c=>c.fromV155).map(c=>c.entry))],
  historicalCounterparts:checks.filter(c=>!c.fromV155).map(c=>c.entry),checks,passed:true,
  remainingV155View:"vehicle_ud4l__three_quarter_east is covered separately in weather-runtime.png / weather-runtime-review.json.",
  resolvedPresentationIssues:[
    "The loaded three-quarter Space Jockey uses hull-floor art beneath its nine solid seat cells. Collision and the closed-room/loading fallback are preserved by the dedicated regression tests.",
    "The loaded uplink view suppresses only its matching generic wall fill/outline in either projection. The real drawScene trace records zero such calls while the center remains blocked."
  ],
  limits:["Native staged renderer evidence; not browser, mobile, gamepad or human gameplay validation.","Mantis combat/size are adaptations; this is a licensed collectible design restricted to Archives, not a film caste.","Historical Mantis oblique is reused unchanged and is not a calibrated 35-degree camera.","Historical Space Jockey topdown is a labelled comparison, not a new export or newly approved reference.","Other surrounding walls retain their historical or procedural art; this inspection does not certify their projection or film fidelity.","Full PNG canvas containment and unchanged saves are checked; no animation, 3D geometry or film fidelity certification is implied."]};
writeFileSync(out+"content-runtime-review.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,panels:checks.length,newViews:report.newV155Views.length,historicalCounterparts:report.historicalCounterparts,dimensions:report.dimensions}));
