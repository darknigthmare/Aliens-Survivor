// Compare the actual scene's medical-transport composition before/after V157.
// Native Canvas evidence; not a browser playtest or an artistic certification.
import {createRequire} from "node:module";
import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {fileURLToPath,pathToFileURL} from "node:url";
import assert from "node:assert/strict";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage,DOMMatrix}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)),pending=[];
const baselineCommit="d76f2657b81ba265be0f8088a3ff589b157b413d";
const baselineSource=execFileSync("git",["show",baselineCommit+":prototype/world-render.mjs"],{cwd:root,encoding:"utf8"});
const rendererUrl=new URL("../prototype/world-render.mjs",import.meta.url);
const baselineModule=baselineSource.replace(/(from\s+["'])\.\/([^"']+)(["'])/g,
  (_,a,path,b)=>a+new URL(path,rendererUrl).href+b).replaceAll("import.meta.url",JSON.stringify(rendererUrl.href));
const {drawScene:drawBefore}=await import("data:text/javascript;base64,"+Buffer.from(baselineModule).toString("base64"));
globalThis.Image=class extends NativeImage{
  addEventListener(type,listener){if(type==="load")(this.loadListeners??=[]).push(listener);}
  get src(){return this.requestedSource;}
  set src(value){
    this.requestedSource=String(value);
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(()=>{for(const listener of this.loadListeners??[])listener();resolve();},reject);};
      this.onerror=reject;
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.DOMMatrix=DOMMatrix;
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
globalThis.document={hidden:false,hasFocus:()=>true,createElement:type=>{
  if(type==="canvas")return createCanvas(1,1);throw Error("Unsupported element "+type);
}};
globalThis.localStorage={getItem:key=>["as-reduced-fx","as-volume"].includes(key)?"0":null};
const mod=name=>import(pathToFileURL(root+"prototype/"+name));
const {hadley}=await mod("world-hadley.mjs");
const {beginWorld,interact,boardOrLeave,stepWorld,encodeWorld,decodeWorld,flight}=await mod("world-engine.mjs");
const {mobilize}=await mod("world-specialists.mjs");
const {SACHA,stretcherAction}=await mod("world-stretcher.mjs");
const {loadWorldArt,drawScene}=await mod("world-render.mjs");
const art=loadWorldArt(hadley);
const decoded=async()=>{let n=0;while(n<pending.length){n=pending.length;await Promise.all(pending);}};
await decoded();

function transport(kind){
  const s=beginWorld(hadley);
  for(let i=0;i<3;i++)interact(hadley,s);
  mobilize(hadley,s);
  const v=s.vehicles.find(a=>a.kind===kind);
  Object.assign(v,{x:SACHA.x+(kind==="apc"?6.2:14.2),y:SACHA.y,heading:Math.PI});
  Object.assign(s.player,{x:SACHA.x,y:SACHA.y});
  s.squad.members.forEach((m,k)=>Object.assign(m,{x:SACHA.x,y:SACHA.y+k*.1}));
  stretcherAction(hadley,s,"start","sacha");
  for(let i=0;i<420&&s.stretcher.phase!=="carry";i++)stepWorld(hadley,s,{},1/60);
  assert.equal(s.stretcher.phase,"carry");boardOrLeave(hadley,s);
  assert.equal(s.medevac.carrier,kind);
  // This evidence isolates the existing authored east artwork and paint order.
  // Rotation is an explicit scene fixture, not a claimed player route.
  v.heading=0;s.stretcher.heading=0;
  assert.ok(decodeWorld(encodeWorld(s),hadley));
  return s;
}
const width=900,height=520,cardW=900,rowH=440;
const board=createCanvas(cardW*2,120+rowH*3),g=board.getContext("2d");
g.fillStyle="#10191d";g.fillRect(0,0,board.width,board.height);g.fillStyle="#dcebdc";g.font="bold 26px sans-serif";
g.fillText("V157 · Caisson médical visible sur son véhicule",22,38);g.font="15px sans-serif";g.fillStyle="#a9bfb7";
g.fillText("Vrai drawScene · même état et mêmes images · caisson sur un repère de toit, après sa coque dans le tri de profondeur",22,66);
g.fillText("Rendus Canvas natifs, pas des captures navigateur. Positions initiales et cap est placés ; stabilisation et chargement par actions du jeu.",22,91);
const reports=[];
const specs=[{kind:"apc",label:"APC M577"},{kind:"dropship",label:"Cheyenne posé"},{kind:"dropship",airborne:true,label:"Cheyenne en vol"}];
function difference(a,b){
  const left=a.getContext("2d").getImageData(0,0,width,height).data,right=b.getContext("2d").getImageData(0,0,width,height).data;
  let changedPixels=0;
  for(let i=0;i<left.length;i+=4)if(left[i]!==right[i]||left[i+1]!==right[i+1]||left[i+2]!==right[i+2]||left[i+3]!==right[i+3])changedPixels++;
  return changedPixels;
}
function paint(render,state){
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d"),calls=[],stack=[];let fillStyle;
  const traced=new Proxy(ctx,{
    set(target,key,value){if(key==="fillStyle")fillStyle=value;target[key]=value;return true;},
    get(target,key){
      if(key==="save")return()=>{stack.push(fillStyle);target.save();};
      if(key==="restore")return()=>{fillStyle=stack.pop();target.restore();};
      if(key==="fillRect")return(...args)=>{
        if(fillStyle==="#c0caba"&&args.join(",")==="-1.1,-0.8,2.2,1.6")calls.push({type:"medical-capsule"});
        return target.fillRect(...args);
      };
      if(key==="drawImage")return(...args)=>{
        const [name]=Object.entries(art.vehicles).find(([,image])=>image===args[0])??[];
        if(name)calls.push({type:"vehicle",name});
        return target.drawImage(...args);
      };
      const value=target[key];return typeof value==="function"?value.bind(target):value;
    }
  });
  const before=encodeWorld(state),camera=render(traced,width,height,hadley,state,art,null);
  assert.equal(encodeWorld(state),before);assert.equal(stack.length,0);
  return {canvas,camera,calls};
}
for(const [row,spec] of specs.entries()){
  const state=transport(spec.kind);state.viewProjection="three-quarter";
  if(spec.airborne)assert.equal(flight(hadley,state),"En vol.");
  // Decode assets requested lazily by the scene before making the comparison.
  paint(drawScene,structuredClone(state));await decoded();
  const before=paint(drawBefore,structuredClone(state)),after=paint(drawScene,structuredClone(state)),v=state.vehicles[state.seat];
  const isHull=call=>call.type==="vehicle"&&call.name!="dropshipShadow"&&
    (spec.kind==="apc"?call.name.startsWith("apc"):call.name.startsWith("dropship"));
  const ordering=frame=>({capsule:frame.calls.findIndex(c=>c.type==="medical-capsule"),hull:frame.calls.findIndex(isHull)});
  const oldOrder=ordering(before),newOrder=ordering(after);
  assert.ok(oldOrder.capsule>=0&&oldOrder.capsule<oldOrder.hull,"the pinned old scene reproduces the defect");
  assert.ok(newOrder.capsule>newOrder.hull,"the corrected scene paints the medical roof attachment above its hull");
  const changedPixels=difference(before.canvas,after.canvas);assert.ok(changedPixels>0);
  const dorsal={...structuredClone(state),viewProjection:"topdown"};
  const dorsalChanges=difference(paint(drawBefore,structuredClone(dorsal)).canvas,paint(drawScene,structuredClone(dorsal)).canvas);
  assert.equal(dorsalChanges,0,"the dorsal scene keeps its previous pixel output");
  const c=after.camera,sx=(v.x-c.x)*c.scale,sy=(v.y-c.y)*c.scale*c.verticalScale;
  const crop={x:sx-80,y:sy-85,w:160,h:130};
  for(const [column,frame] of [before,after].entries()){
    const x=column*cardW+18,y=120+row*rowH;
    g.fillStyle="#dcebdc";g.font="bold 20px sans-serif";
    g.fillText(`${column?"APRÈS V157":"AVANT V157"} · ${spec.label}`,x,y+25);
    g.fillStyle="#a9bfb7";g.font="14px monospace";g.fillText("Vue trois quarts · même sauvegarde · cap est",x,y+50);
    g.drawImage(frame.canvas,x,y+72,432,249.6);
    g.drawImage(frame.canvas,crop.x,crop.y,crop.w,crop.h,x+450,y+72,410,333.125);
    g.fillStyle="#a9bfb7";g.font="13px monospace";
    g.fillText(`Écran jeu 900 × 520 réduit pour la planche`,x,y+346);
    g.fillText(`Détail ×2,56 · zoom jeu ${c.scale.toFixed(2)}`,x,y+369);
    g.fillText(column?`Caisson après coque · ${changedPixels} pixels modifiés`:
      "Caisson avant coque : entièrement ou partiellement masqué",x,y+392);
  }
  reports.push({...spec,viewProjection:state.viewProjection,heading:0,oldOrder,newOrder,changedPixels,
    topdownChangedPixels:dorsalChanges,camera:c,crop,saveUnchanged:true});
}
const out=root+"docs/art/v157";mkdirSync(out,{recursive:true});
writeFileSync(out+"/medical-vehicle-runtime.png",board.toBuffer("image/png"));
const sha=source=>createHash("sha256").update(source).digest("hex");
writeFileSync(out+"/medical-vehicle-runtime.json",JSON.stringify({version:157,backend:"@napi-rs/canvas, real drawScene, not browser",
  baselineCommit,baselineRendererSha256:sha(baselineSource),currentRendererSha256:sha(readFileSync(rendererUrl)),
  vehicleRendererSha256:sha(readFileSync(root+"prototype/world-vehicles.mjs")),
  medicalRendererSha256:sha(readFileSync(root+"prototype/world-medevac-art.mjs")),
  sharedDependencies:"Both scene versions import the current actor modules; these fixtures use the unchanged V155/V156 east vehicle images.",
  defect:"Medical roof capsule was drawn immediately before deferred vehicle hulls in three-quarter view.",
  fix:"Queue the capsule in its carrying vehicle's depth callback and use that decoded image's medicalRoof point and upright transform. Preserve the dorsal paint sequence and placement.",
  testsBefore:{total:3,passed:1,failed:2},reports,
  limitations:["No browser or human playtest.","Initial pickup positions and east heading are explicit fixtures; stabilization and boarding use existing game actions.",
    "Native renders isolate composition. The existing ORI case drawing gains a per-image roof support; it is not a newly referenced film prop or a measured mounting location.",
    "The gauge remains proportional to the case and keeps its aspect in the authored oblique views; it still follows the existing vehicle zoom.",
    "No final 1:1 validation, calibrated camera or new film prop is claimed."]},null,2)+"\n");
process.stdout.write(JSON.stringify({scenes:reports.length,changedPixels:reports.map(r=>r.changedPixels),topdownChangedPixels:reports.map(r=>r.topdownChangedPixels),output:"docs/art/v157/medical-vehicle-runtime.png"})+"\n");
