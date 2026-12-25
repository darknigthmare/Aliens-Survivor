// Native Canvas evidence through the shipped renderers. Only subjects with a
// retained V154 export are staged; historical counterparts are labelled.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v154.json","utf8"));
const entries=manifest.entries;
if(!entries.length)throw Error("No retained V154 images.");
const selectedIds=new Set(entries.map(entry=>entry.id));
if(selectedIds.size!==entries.length)throw Error("Duplicate retained V154 id.");
const pending=[],textureOrigins=new WeakMap();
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
// Trace the runtime's reduced texture cache back to the decoded PNG. The
// renderer may legitimately draw this Canvas instead of the native Image.
globalThis.OffscreenCanvas=class{constructor(w,h){
  const canvas=createCanvas(w,h),ctx=canvas.getContext("2d"),nativeDraw=ctx.drawImage;
  ctx.drawImage=function(...args){textureOrigins.set(canvas,textureOrigins.get(args[0])??args[0]);return nativeDraw.apply(this,args);};
  return canvas;
}};
globalThis.document={createElement:type=>{if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element in native rendering proof: "+type);}};
const mod=name=>import(pathToFileURL(root+"/prototype/"+name));
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {individualSpriteForView,individualSpriteGeometry,loadIndividualSprite,individualSpriteReady}=await mod("individual-sprites-v145.mjs");
const {groundScale,setContextProjection,screenToWorld,worldToScreen}=await mod("mission-projection.mjs");
const {otherWorlds}=await mod("world-sites.mjs");
const {beginWorld,getZone,blocked}=await mod("world-engine.mjs");
const {loadWorldArt,drawScene,cameraFor}=await mod("world-render.mjs");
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
// Warm the runtime's own historical cycle loader before the evidence draw.
// Romulus topdown owns separate Image objects for the same feel/pass/step files.
const warm=createCanvas(8,8).getContext("2d");
for(const subject of subjects){
  const def=ROSTER_BY_ID[subject];
  drawFranchiseEnemy(warm,{type:subject,id:1,x:0,y:0,r:def.r,hp:def.hp,rTicks:0,rWindup:0},{x:100,y:0},0);
}
await Promise.all(pending);
const out=root+"/docs/art/v154";mkdirSync(out,{recursive:true});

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
const board=surface(columnWidth*2,boardHeader+layouts.reduce((sum,row)=>sum+row.height,0),"V154 · Vues retenues et appuis au sol","Même rayon de collision, zoom ×3. Les dorsaux historiques servent de comparaison ; seules les variantes retenues portent V154.");
const comparisons=[];let rowY=boardHeader;
for(const layout of layouts){
  const {subject}=layout,def=ROSTER_BY_ID[subject],y=rowY;
  board.ctx.fillStyle="#e0ecdf";board.ctx.font="bold 20px sans-serif";board.ctx.fillText(def.name+" · r="+def.r,28,y+25);
  for(const [col,mode]of modes.entries()){
    const x=col*columnWidth,entry=individualSpriteForView(subject,mode),ctx=board.ctx;
    ctx.fillStyle="#adc7bd";ctx.font="15px sans-serif";ctx.fillText(mode==="topdown"?"ZÉNITHALE":"TROIS QUARTS · 35° demandés",x+30,y+50);
    ctx.font="12px monospace";ctx.fillText(entry?entry.id+(selectedIds.has(entry.id)?" · V154 retenu":" · historique"):"Vue absente · silhouette tactique",x+30,y+71);
    ctx.save();ctx.beginPath();ctx.rect(x+15,y+rowHeader,columnWidth-30,layout.contentHeight);ctx.clip();
    ctx.translate(x+columnWidth/2,y+rowHeader+padding+layout.above*zoom);ctx.scale(zoom,zoom);ground(ctx,mode);
    ctx.scale(1,groundScale(mode));setContextProjection(ctx,mode);
    const body=Object.freeze({type:subject,id:1,x:0,y:0,r:def.r,hp:def.hp,rTicks:0,rWindup:0});
    let draws=0;const nativeDraw=ctx.drawImage;ctx.drawImage=function(...args){draws++;return nativeDraw.apply(this,args);};
    drawFranchiseEnemy(ctx,body,{x:100,y:0},0);ctx.drawImage=nativeDraw;collider(ctx,def.r);ctx.restore();
    if(entry&&!entry.displayOnly&&draws!==1)throw Error(subject+" "+mode+": expected one selected PNG, got "+draws);
    comparisons.push({subject,projection:mode,radius:def.r,entry:entry?.id??null,fromV154:selectedIds.has(entry?.id),path:entry?fileURLToPath(entry.src).replace(root+"/", ""):null,historicalCycle:subject==="fr_facehugger_swarm"&&mode==="topdown"?"feel (idle), pass/step preserved":null,anchor:entry?.anchor??null,widthFactor:entry?.widthFactor??null,draws,fallback:!entry});
  }
  rowY+=layout.height;
}
writeFileSync(out+"/projection-creatures.png",board.canvas.toBuffer("image/png"));

// Stage at most two subjects per paired scene. Placement is selected once in
// world coordinates and validated against full PNG bounds in both projections.
const pageSize=2,pages=Array.from({length:Math.ceil(subjects.length/pageSize)},(_,i)=>subjects.slice(i*pageSize,(i+1)*pageSize));
const panelWidth=900,panelHeight=620,panelStride=930,pageHeight=680;
const scene=surface(panelStride*2,100+pages.length*pageHeight,"V154 · Même scène dans le moteur Expédition","Positions et collisions identiques entre projections. Deux sujets maximum par scène, avec silhouettes entières et sans chevauchement.");
const worldChecks=[];
const overlaps=(a,b,gap=18)=>a.left<b.right+gap&&a.right+gap>b.left&&a.top<b.bottom+gap&&a.bottom+gap>b.top;
function screenBounds(type,x,y,mode,camera){
  const def=ROSTER_BY_ID[type],entry=individualSpriteForView(type,mode),point=worldToScreen({x,y},camera),radius=def.r*.052;
  if(!entry)return{left:point.x-radius*camera.scale*2,right:point.x+radius*camera.scale*2,top:point.y-radius*camera.scale*2,bottom:point.y+radius*camera.scale*2,fallback:true};
  const geometry=individualSpriteGeometry(entry,resources[entry.id].image,{radius,heading:0});
  return{left:point.x+geometry.left*camera.scale,right:point.x+(geometry.left+geometry.width)*camera.scale,top:point.y+geometry.top*camera.scale,bottom:point.y+(geometry.top+geometry.height)*camera.scale,entry:entry.id};
}
function stage(chosen){
  const state=beginWorld(world),zone=getZone(world,state.zone),p=state.player,cameras={};
  for(const mode of modes){state.viewProjection=mode;cameras[mode]=cameraFor(zone,state,panelWidth,panelHeight);}
  const staged=[],boundsByMode=Object.fromEntries(modes.map(mode=>[mode,[]]));
  for(const [index,type]of chosen.entries()){
    const def=ROSTER_BY_ID[type],radius=def.r*.052,candidates=[];
    for(let dy=-12;dy<=12;dy+=.5)for(let dx=-14;dx<=14;dx+=.5){
      const x=p.x+dx,y=p.y+dy;if(blocked(zone,x,y,radius))continue;
      const bounds={};let good=true;
      for(const mode of modes){
        const c=cameras[mode],b=screenBounds(type,x,y,mode,c),player=worldToScreen(p,c);
        bounds[mode]=b;
        if(b.left<24||b.right>panelWidth-24||b.top<24||b.bottom>panelHeight-24||boundsByMode[mode].some(prior=>overlaps(b,prior,26))||overlaps(b,{left:player.x-22,right:player.x+22,top:player.y-40,bottom:player.y+22},18)){good=false;break;}
      }
      if(!good)continue;
      const c=cameras["three-quarter"],contact=worldToScreen({x,y},c),goalX=panelWidth*(chosen.length===1?.64:index===0?.26:.75),goalY=panelHeight*.78;
      candidates.push({x,y,bounds,score:Math.hypot(contact.x-goalX,(contact.y-goalY)*1.2)});
    }
    candidates.sort((a,b)=>a.score-b.score);
    const selected=candidates[0];if(!selected)throw Error("No unclipped nonoverlapping ground contact for "+type);
    staged.push({type,x:selected.x,y:selected.y,r:radius});
    for(const mode of modes)boundsByMode[mode].push(selected.bounds[mode]);
  }
  return{staged,boundsByMode};
}
for(const [page,chosen]of pages.entries()){
  const composition=stage(chosen);
  for(const [col,mode]of modes.entries()){
    const state=beginWorld(world);state.viewProjection=mode;const p=state.player;
    state.enemies=composition.staged.map(({type,x,y,r})=>({x,y,kind:type,r,hp:ROSTER_BY_ID[type].hp,heading:0,zone:state.zone,moving:false}));
    const stagedPositions=state.enemies.map(enemy=>({subject:enemy.kind,x:enemy.x,y:enemy.y,radius:enemy.r}));
    const counterpart=worldChecks.find(check=>check.page===page+1);
    if(counterpart&&JSON.stringify(counterpart.stagedPositions)!==JSON.stringify(stagedPositions))throw Error("Staged positions changed between projections.");
    const layer=createCanvas(panelWidth,panelHeight),ctx=layer.getContext("2d");
    let camera=drawScene(ctx,panelWidth,panelHeight,world,state,art,{x:p.x+30,y:p.y-20});
    await Promise.all(pending);
    const expectedImages=new Map(chosen.map(type=>individualSpriteForView(type,mode)).filter(Boolean).map(entry=>[String(resources[entry.id].image.src),entry.id])),imageDraws={};
    const nativeDraw=ctx.drawImage;
    ctx.drawImage=function(...args){const id=expectedImages.get(String((textureOrigins.get(args[0])??args[0])?.src));if(id)imageDraws[id]=(imageDraws[id]??0)+1;return nativeDraw.apply(this,args);};
    camera=drawScene(ctx,panelWidth,panelHeight,world,state,art,{x:p.x+30,y:p.y-20});ctx.drawImage=nativeDraw;
    for(const id of expectedImages.values())if(imageDraws[id]!==1)throw Error("World renderer did not draw selected PNG exactly once: "+id);
    const anchor=worldToScreen(p,camera),restored=screenToWorld(anchor,camera);
    if(Math.abs(restored.x-p.x)>1e-8||Math.abs(restored.y-p.y)>1e-8)throw Error("Pointer inverse mismatch");
    const renderedBounds=state.enemies.map(enemy=>screenBounds(enemy.kind,enemy.x,enemy.y,mode,camera));
    for(const [index,bounds]of renderedBounds.entries()){
      if(bounds.left<24||bounds.right>panelWidth-24||bounds.top<24||bounds.bottom>panelHeight-24)throw Error("Final PNG canvas clipped: "+chosen[index]);
      if(renderedBounds.slice(0,index).some(prior=>overlaps(bounds,prior,26)))throw Error("Final specimen canvases overlap");
      const point=worldToScreen(state.enemies[index],camera);ctx.strokeStyle="#ffd18e";ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(point.x-5,point.y);ctx.lineTo(point.x+5,point.y);ctx.moveTo(point.x,point.y-5);ctx.lineTo(point.x,point.y+5);ctx.stroke();
    }
    const y=100+page*pageHeight;
    scene.ctx.drawImage(layer,col*panelStride+15,y+25);scene.ctx.fillStyle="#d4e5db";scene.ctx.font="bold 16px sans-serif";scene.ctx.fillText((mode==="topdown"?"Zénithale":"Trois quarts")+" · groupe "+(page+1),col*panelStride+28,y+14);
    scene.ctx.font="13px sans-serif";scene.ctx.fillText(chosen.map(type=>ROSTER_BY_ID[type].name).join(" / "),col*panelStride+28,y+665);
    worldChecks.push({page:page+1,projection:mode,camera,playerScreen:anchor,inverseError:Math.hypot(restored.x-p.x,restored.y-p.y),stagedSubjects:chosen,stagedPositions,renderedBounds,imageDraws,fullPngCanvasesInsideViewport:true,noSpecimenOverlap:true});
  }
}
writeFileSync(out+"/projection-world.png",scene.canvas.toBuffer("image/png"));
const report={method:"Actual drawFranchiseEnemy and drawScene on existing @napi-rs/canvas",scope:"Rendering and coordinate checks for retained V154 subjects only, with labelled historical counterparts. Staged scene is not a canonical mission or browser gameplay certification.",cameraElevationAboveGroundRequested:35,selectedIds:[...selectedIds],decodedIds:Object.keys(resources),boardDimensions:[board.canvas.width,board.canvas.height],rowLayouts:layouts,comparisons,worldDimensions:[scene.canvas.width,scene.canvas.height],worldChecks,limitations:["Three-quarter images are authored billboards; camera elevation in the generated PNG is requested, not calibrated.","East pose and explicit safe horizontal mirror do not provide north/south artwork or walk animation.","Historical scenery remains a cutaway ground footprint; no reconstructed 3D walls."],files:["projection-creatures.png","projection-world.png"],passed:true};
writeFileSync(out+"/projection-renderer-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,retained:entries.length,subjects:subjects.length,decoded:Object.keys(resources).length,dimensions:report.boardDimensions,files:report.files}));
