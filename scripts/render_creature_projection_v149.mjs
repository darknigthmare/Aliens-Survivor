// Native Canvas evidence through the shipped renderers. Only subjects with a
// retained V149 export are staged; historical counterparts are labelled.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v149.json","utf8"));
const entries=manifest.entries;
if(!entries.length)throw Error("No retained V149 images.");
const selectedIds=new Set(entries.map(entry=>entry.id));
if(selectedIds.size!==entries.length)throw Error("Duplicate retained V149 id.");
const pending=[];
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
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
globalThis.document={createElement:type=>{if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element in native rendering proof: "+type);}};
const mod=name=>import(pathToFileURL(root+"/prototype/"+name));
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {individualSpriteForView,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {groundScale,setContextProjection,screenToWorld,worldToScreen}=await mod("mission-projection.mjs");
const {otherWorlds}=await mod("world-sites.mjs");
const {beginWorld,getZone,blocked}=await mod("world-engine.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const subjects=[...new Set(entries.map(entry=>entry.subjectId??entry.id))],modes=["topdown","three-quarter"],resources={};
for(const expected of entries){
  const actual=individualSpriteForView(expected.subjectId??expected.id,expected.projection);
  if(actual?.id!==expected.id||fileURLToPath(actual.src)!==root+"/"+expected.path)throw Error("Retained export is not selected by runtime: "+expected.id);
}
for(const subject of subjects)for(const mode of modes){
  const entry=individualSpriteForView(subject,mode);
  if(entry)resources[entry.id]=loadIndividualSprite(entry.id);
}
const world=otherWorlds.find(item=>item.id==="nostromo");
if(!world)throw Error("Staging world unavailable.");
const art=loadWorldArt(world);await Promise.all(pending);
for(const [id,resource]of Object.entries(resources))if(!individualSpriteReady(resource))throw Error("Image did not decode: "+id);
const out=root+"/docs/art/v149";mkdirSync(out,{recursive:true});

function surface(width,height,title,subtitle){
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  ctx.fillStyle="#101b1c";ctx.fillRect(0,0,width,height);ctx.fillStyle="#e0ecdf";ctx.font="bold 24px sans-serif";ctx.fillText(title,28,38);
  ctx.fillStyle="#a8beb7";ctx.font="14px sans-serif";ctx.fillText(subtitle,28,64);return{canvas,ctx};
}
function ground(ctx,mode){
  ctx.save();ctx.scale(1,groundScale(mode));ctx.strokeStyle="#355253";ctx.lineWidth=.4;
  for(let n=-140;n<=140;n+=20){ctx.beginPath();ctx.moveTo(-140,n);ctx.lineTo(140,n);ctx.moveTo(n,-140);ctx.lineTo(n,140);ctx.stroke();}ctx.restore();
}
function collider(ctx,r){
  ctx.strokeStyle="#7df2ac";ctx.lineWidth=.65;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle="#ffd18e";ctx.beginPath();ctx.moveTo(-2,0);ctx.lineTo(2,0);ctx.moveTo(0,-2);ctx.lineTo(0,2);ctx.stroke();
}
const zoom=3,padding=32,rowHeader=88,rowGap=22,boardHeader=94;
// Reserve the full PNG canvas above/below its anchor, including tall crowns.
const layouts=subjects.map(subject=>{
  const def=ROSTER_BY_ID[subject];if(!def)throw Error("Unknown gameplay subject: "+subject);
  let above=def.r*2,below=def.r*2,side=def.r*2;
  for(const mode of modes){
    const entry=individualSpriteForView(subject,mode);if(!entry)continue;
    const g=individualSpriteGeometry(entry,resources[entry.id].image,{radius:def.r,heading:0});
    above=Math.max(above,-g.top);below=Math.max(below,g.top+g.height);side=Math.max(side,-g.left,g.left+g.width);
  }
  const contentHeight=Math.max(360,Math.ceil((above+below)*zoom+padding*2));
  return{subject,above,below,side,contentHeight,height:rowHeader+contentHeight+rowGap};
});
const columnWidth=Math.max(800,...layouts.map(layout=>Math.ceil(layout.side*zoom*2+padding*2)));
const board=surface(columnWidth*2,boardHeader+layouts.reduce((sum,row)=>sum+row.height,0),"V149 · Vues retenues et appuis au sol","Même rayon de collision, zoom ×3. Les dorsaux historiques servent de comparaison ; seules les variantes retenues portent V149.");
const comparisons=[];let rowY=boardHeader;
for(const layout of layouts){
  const {subject}=layout,def=ROSTER_BY_ID[subject],y=rowY;
  board.ctx.fillStyle="#e0ecdf";board.ctx.font="bold 20px sans-serif";board.ctx.fillText(def.name+" · r="+def.r,28,y+25);
  for(const [col,mode]of modes.entries()){
    const x=col*columnWidth,entry=individualSpriteForView(subject,mode),ctx=board.ctx;
    ctx.fillStyle="#adc7bd";ctx.font="15px sans-serif";ctx.fillText(mode==="topdown"?"ZÉNITHALE":"TROIS QUARTS · 35° demandés",x+30,y+50);
    ctx.font="12px monospace";ctx.fillText(entry?entry.id+(selectedIds.has(entry.id)?" · V149 retenu":" · historique"):"Vue absente · silhouette tactique",x+30,y+71);
    ctx.save();ctx.beginPath();ctx.rect(x+15,y+rowHeader,columnWidth-30,layout.contentHeight);ctx.clip();
    ctx.translate(x+columnWidth/2,y+rowHeader+padding+layout.above*zoom);ctx.scale(zoom,zoom);ground(ctx,mode);
    ctx.scale(1,groundScale(mode));setContextProjection(ctx,mode);
    const body=Object.freeze({type:subject,id:1,x:0,y:0,r:def.r,hp:def.hp,rTicks:0,rWindup:0});
    let draws=0;const nativeDraw=ctx.drawImage;ctx.drawImage=function(...args){draws++;return nativeDraw.apply(this,args);};
    drawFranchiseEnemy(ctx,body,{x:100,y:0},0);ctx.drawImage=nativeDraw;collider(ctx,def.r);ctx.restore();
    if(entry&&!entry.displayOnly&&draws!==1)throw Error(subject+" "+mode+": expected one selected PNG, got "+draws);
    comparisons.push({subject,projection:mode,radius:def.r,entry:entry?.id??null,fromV149:selectedIds.has(entry?.id),path:entry?fileURLToPath(entry.src).replace(root+"/", ""):null,anchor:entry?.anchor??null,widthFactor:entry?.widthFactor??null,draws,fallback:!entry});
  }
  rowY+=layout.height;
}
writeFileSync(out+"/projection-creatures.png",board.canvas.toBuffer("image/png"));

const pageSize=4,pages=Array.from({length:Math.ceil(subjects.length/pageSize)},(_,i)=>subjects.slice(i*pageSize,(i+1)*pageSize));
const scene=surface(1600,100+pages.length*565,"V149 · Même scène dans le moteur Expédition","Composition d’essai sur décor existant : positions et collisions identiques. Tous les sujets retenus sont représentés, par groupes de quatre maximum.");
const worldChecks=[];
for(const [page,chosen]of pages.entries())for(const [col,mode]of modes.entries()){
  const state=beginWorld(world);state.viewProjection=mode;const zone=getZone(world,state.zone),p=state.player;
  // Spread trial specimens in both axes; adjacent corridor points can overlap
  // vertically once a tall oblique billboard rises above its ground contact.
  const offsets=[[-4,5],[2,-4],[10,0],[-4,-5]];
  state.enemies=chosen.map((type,i)=>{
    const def=ROSTER_BY_ID[type],[dx,dy]=offsets[i],x=p.x+dx,y=p.y+dy,r=def.r*.052;
    if(blocked(zone,x,y,r))throw Error("Staged contact is blocked: "+type);
    return{x,y,kind:type,r,hp:def.hp,heading:0,zone:state.zone,moving:false};
  });
  const stagedPositions=state.enemies.map(enemy=>({subject:enemy.kind,x:enemy.x,y:enemy.y,radius:enemy.r}));
  const counterpart=worldChecks.find(check=>check.page===page+1);
  if(counterpart&&JSON.stringify(counterpart.stagedPositions)!==JSON.stringify(stagedPositions))throw Error("Staged positions changed between projections.");
  const layer=createCanvas(770,520),ctx=layer.getContext("2d");
  let camera=drawScene(ctx,770,520,world,state,art,{x:p.x+30,y:p.y-20});
  await Promise.all(pending);camera=drawScene(ctx,770,520,world,state,art,{x:p.x+30,y:p.y-20});
  const anchor=worldToScreen(p,camera),restored=screenToWorld(anchor,camera);
  if(Math.abs(restored.x-p.x)>1e-8||Math.abs(restored.y-p.y)>1e-8)throw Error("Pointer inverse mismatch");
  ctx.strokeStyle="#ffd18e";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(anchor.x-6,anchor.y);ctx.lineTo(anchor.x+6,anchor.y);ctx.moveTo(anchor.x,anchor.y-6);ctx.lineTo(anchor.x,anchor.y+6);ctx.stroke();
  const y=100+page*565;scene.ctx.drawImage(layer,col*800+15,y+25);scene.ctx.fillStyle="#d4e5db";scene.ctx.font="bold 16px sans-serif";scene.ctx.fillText((mode==="topdown"?"Zénithale":"Trois quarts")+" · groupe "+(page+1),col*800+28,y+14);
  worldChecks.push({page:page+1,projection:mode,camera,playerScreen:anchor,inverseError:Math.hypot(restored.x-p.x,restored.y-p.y),stagedSubjects:chosen,stagedPositions});
}
writeFileSync(out+"/projection-world.png",scene.canvas.toBuffer("image/png"));
const report={method:"Actual drawFranchiseEnemy and drawScene on existing @napi-rs/canvas",scope:"Rendering and coordinate checks for retained V149 subjects only, with labelled historical counterparts. Staged scene is not a canonical mission or browser gameplay certification.",cameraElevationAboveGroundRequested:35,selectedIds:[...selectedIds],decodedIds:Object.keys(resources),boardDimensions:[board.canvas.width,board.canvas.height],rowLayouts:layouts,comparisons,worldDimensions:[scene.canvas.width,scene.canvas.height],worldChecks,limitations:["Three-quarter images are authored billboards; camera elevation in the generated PNG is requested, not calibrated.","East pose and explicit safe horizontal mirror do not provide north/south artwork or walk animation.","Historical scenery remains a cutaway ground footprint; no reconstructed 3D walls."],files:["projection-creatures.png","projection-world.png"],passed:true};
writeFileSync(out+"/projection-renderer-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,retained:entries.length,subjects:subjects.length,decoded:Object.keys(resources).length,dimensions:report.boardDimensions,files:report.files}));
