// Native Canvas evidence through the shipped renderers. No browser substitute
// claim: UI/layout/network checks are reported separately.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url);
const dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v148.json","utf8"));
if(!manifest.entries.length)throw Error("No delivered V148 images.");
const pending=[];
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);
    const previousError=this.onerror;
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject).catch(reject);};
      this.onerror=error=>{previousError?.(error);reject(error);};
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.DOMMatrix=DOMMatrix;
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
globalThis.document={createElement:type=>{if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element in native rendering proof: "+type);}};
const mod=name=>import(pathToFileURL(root+"/prototype/"+name));
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {individualSpriteForView,loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {groundScale,setContextProjection,screenToWorld,worldToScreen}=await mod("mission-projection.mjs");
const {otherWorlds}=await mod("world-sites.mjs");
const {beginWorld,getZone,blocked}=await mod("world-engine.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const subjects=[...new Set(manifest.entries.filter(e=>!e.reuseOf).map(e=>e.subjectId??e.id))];
const resources={};
for(const subject of subjects)for(const mode of ["topdown","three-quarter"]){
  const entry=individualSpriteForView(subject,mode);
  if(entry)resources[entry.id]=loadIndividualSprite(entry.id);
}
const world=otherWorlds.find(w=>w.id==="nostromo"),art=loadWorldArt(world);
await Promise.all(pending);
for(const [id,resource]of Object.entries(resources))if(!individualSpriteReady(resource))throw Error("Image did not decode: "+id);
const out=root+"/docs/art/v148";mkdirSync(out,{recursive:true});

function surface(width,height,title,subtitle){
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  ctx.fillStyle="#101b1c";ctx.fillRect(0,0,width,height);ctx.fillStyle="#e0ecdf";ctx.font="bold 24px sans-serif";ctx.fillText(title,28,38);
  ctx.fillStyle="#a8beb7";ctx.font="14px sans-serif";ctx.fillText(subtitle,28,64);return{canvas,ctx};
}
function ground(ctx,mode){
  const sy=groundScale(mode);ctx.save();ctx.scale(1,sy);ctx.strokeStyle="#355253";ctx.lineWidth=.4;
  for(let n=-140;n<=140;n+=20){ctx.beginPath();ctx.moveTo(-140,n);ctx.lineTo(140,n);ctx.moveTo(n,-140);ctx.lineTo(n,140);ctx.stroke();}ctx.restore();
}
function collider(ctx,r){
  ctx.strokeStyle="#7df2ac";ctx.lineWidth=.65;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle="#ffd18e";ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(2,0);ctx.moveTo(0,-2);ctx.lineTo(0,2);ctx.stroke();
}
const board=surface(1600,100+subjects.length*500,"V148 · Survie : vues réelles et appuis au sol","Même rayon de collision, zoom ×3. Sol projeté à 35° ; un PNG trois quarts garde son ratio. Croix : appui ; ellipse verte : collision projetée.");
const comparisons=[];
for(const [row,subject]of subjects.entries()){
  const def=ROSTER_BY_ID[subject];if(!def)throw Error("Unknown gameplay subject: "+subject);
  const y=95+row*500;
  board.ctx.fillStyle="#e0ecdf";board.ctx.font="bold 20px sans-serif";board.ctx.fillText(def.name+" · r="+def.r,28,y+25);
  for(const [col,mode]of ["topdown","three-quarter"].entries()){
    const x=col*800,entry=individualSpriteForView(subject,mode),ctx=board.ctx;
    ctx.fillStyle="#adc7bd";ctx.font="15px sans-serif";ctx.fillText(mode==="topdown"?"ZÉNITHALE":"TROIS QUARTS · 35°",x+30,y+53);
    ctx.font="12px monospace";ctx.fillText(entry?entry.id:"Vue absente · silhouette tactique",x+30,y+73);
    ctx.save();ctx.beginPath();ctx.rect(x+15,y+82,770,405);ctx.clip();ctx.translate(x+400,y+330);ctx.scale(3,3);ground(ctx,mode);
    ctx.scale(1,groundScale(mode));setContextProjection(ctx,mode);
    const body=Object.freeze({type:subject,id:1,x:0,y:0,r:def.r,hp:def.hp,rTicks:0,rWindup:0});
    let draws=0;const nativeDraw=ctx.drawImage;ctx.drawImage=function(...args){draws++;return nativeDraw.apply(this,args);};
    drawFranchiseEnemy(ctx,body,{x:100,y:0},0);ctx.drawImage=nativeDraw;collider(ctx,def.r);ctx.restore();
    if(entry&&!entry.displayOnly&&draws!==1)throw Error(subject+" "+mode+": expected one selected PNG, got "+draws);
    comparisons.push({subject,projection:mode,radius:def.r,entry:entry?.id??null,path:entry?.src?.pathname.replace(root+"/", "")??null,anchor:entry?.anchor??null,widthFactor:entry?.widthFactor??null,draws,fallback:!entry});
  }
}
writeFileSync(out+"/projection-creatures.png",board.canvas.toBuffer("image/png"));

const scene=surface(1600,640,"V148 · Même scène dans le moteur Expédition","Composition d’essai sur un décor existant : positions et collisions identiques. Marine historique = secours tactique au sol, sans nouvelle vue dessinée.");
const worldChecks=[];
for(const [col,mode]of ["topdown","three-quarter"].entries()){
  const state=beginWorld(world);state.viewProjection=mode;const zone=getZone(world,state.zone),p=state.player;
  const chosen=subjects.filter(subject=>individualSpriteForView(subject,"three-quarter")).slice(0,4),spots=[];
  for(let dy=-6;dy<=6;dy+=2.5)for(let dx=2;dx<=13;dx+=3)if(!blocked(zone,p.x+dx,p.y+dy,.8))spots.push({x:p.x+dx,y:p.y+dy});
  if(spots.length<chosen.length)throw Error("Not enough open floor for staged creatures.");
  state.enemies=chosen.map((type,i)=>{const def=ROSTER_BY_ID[type];return{...spots[Math.min(spots.length-1,i*2)],kind:type,r:def.r*.052,hp:def.hp,heading:0,zone:state.zone,moving:false};});
  const layer=createCanvas(770,520),ctx=layer.getContext("2d");
  let camera=drawScene(ctx,770,520,world,state,art,{x:p.x+30,y:p.y-20});
  await Promise.all(pending); // include any lazily requested art before the final frame
  camera=drawScene(ctx,770,520,world,state,art,{x:p.x+30,y:p.y-20});
  const anchor=worldToScreen(p,camera),restored=screenToWorld(anchor,camera);
  if(Math.abs(restored.x-p.x)>1e-8||Math.abs(restored.y-p.y)>1e-8)throw Error("Pointer inverse mismatch");
  ctx.strokeStyle="#ffd18e";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(anchor.x-6,anchor.y);ctx.lineTo(anchor.x+6,anchor.y);ctx.moveTo(anchor.x,anchor.y-6);ctx.lineTo(anchor.x,anchor.y+6);ctx.stroke();
  scene.ctx.drawImage(layer,col*800+15,105);scene.ctx.fillStyle="#d4e5db";scene.ctx.font="bold 16px sans-serif";scene.ctx.fillText(mode==="topdown"?"Zénithale":"Trois quarts",col*800+28,94);
  worldChecks.push({projection:mode,camera,playerScreen:anchor,inverseError:Math.hypot(restored.x-p.x,restored.y-p.y),stagedSubjects:chosen});
}
writeFileSync(out+"/projection-world.png",scene.canvas.toBuffer("image/png"));
const report={method:"Actual drawFranchiseEnemy and drawScene on existing @napi-rs/canvas",scope:"Rendering and coordinate checks only; staged scene is not a canonical mission or browser gameplay certification",cameraElevationAboveGround:35,decodedIds:Object.keys(resources),comparisons,worldChecks,limitations:["Only delivered variants are oblique billboards; missing views retain a tactical ground fallback.","East pose and explicit safe horizontal mirror do not provide north/south artwork or walk animation.","Historical scenery remains a cutaway ground footprint; no reconstructed 3D walls."],files:["projection-creatures.png","projection-world.png"],passed:true};
writeFileSync(out+"/projection-renderer-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,subjects:subjects.length,decoded:Object.keys(resources).length,files:report.files}));
