// Runs the shipped gallery against a minimal DOM interface and native Canvas.
// Every retained V156 entry is checked; this is not browser/CSS validation.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createRequire} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v156.json","utf8")),entries=manifest.entries;
assert.ok(entries.length,"No retained V156 exports.");
const html=readFileSync(root+"/prototype/galerie-individuels.html","utf8"),nodes=new Map();
class Element extends EventTarget{
  constructor(){super();this.value="";this.textContent="";this.dataset={};this.style={};this.disabled=false;}
  removeAttribute(name){delete this[name];}
  setAttribute(name,value){this[name]=String(value);}
}
class Select extends Element{
  constructor(){super();this.options=[];this.index=-1;}
  get value(){return this.options?.[this.index]?.value??"";}
  set value(value){this.index=this.options?.findIndex(option=>option.value===value)??-1;}
  get selectedIndex(){return this.index;}
  set selectedIndex(value){this.index=value;}
  add(option){this.options.push(option);if(this.index<0)this.index=0;}
  replaceChildren(){this.options=[];this.index=-1;}
}
class Surface extends Element{
  constructor(height){super();this.raster=createCanvas(620,height);this.cssWidth=620;this.cssHeight=height;}
  get width(){return this.raster.width;}set width(value){this.raster.width=value;}
  get height(){return this.raster.height;}set height(value){this.raster.height=value;}
  getBoundingClientRect(){return{width:this.cssWidth,height:this.cssHeight};}
  getContext(){return this.raster.getContext("2d");}
}
for(const match of html.matchAll(/\bid="([^"]+)"/g))nodes.set(match[1],new Element());
for(const match of html.matchAll(/<select[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){
  const select=new Select();for(const option of match[2].matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g))select.add({value:option[1],text:option[2]});nodes.set(match[1],select);
}
for(const id of ["zoom","heading"]){const match=html.match(new RegExp('<input[^>]*id="'+id+'"[^>]*value="([^"]+)"'));assert.ok(match);nodes.get(id).value=match[1];}
nodes.get("show-pivot").checked=true;
nodes.set("specimen",new Surface(420));nodes.set("contact-sheet",new Surface(210));
const pending=[],frames=new Map();let frameId=0;
globalThis.requestAnimationFrame=callback=>{frames.set(++frameId,callback);return frameId;};
globalThis.cancelAnimationFrame=id=>frames.delete(id);
globalThis.Image=class extends NativeImage{
  get src(){return this.requestedSource;}
  set src(value){this.requestedSource=String(value);const prior=this.onerror;pending.push(new Promise((resolve,reject)=>{
    this.onload=()=>{this.decode().then(resolve,reject);};this.onerror=error=>{prior?.(error);reject(error);};
  }));super.src=value instanceof URL?fileURLToPath(value):value;}
};
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};
globalThis.document={getElementById:id=>{assert.ok(nodes.has(id),id);return nodes.get(id);},createElement:type=>{assert.equal(type,"canvas");return createCanvas(1,1);}};
globalThis.window={devicePixelRatio:1,addEventListener(){}};
globalThis.location={search:"?lot=156"};
const change=(id,value)=>{const node=nodes.get(id);node.value=value;node.dispatchEvent(new Event("change"));};
const flush=async()=>{await Promise.all(pending);while(frames.size){const callbacks=[...frames.values()];frames.clear();for(const callback of callbacks)callback();await Promise.all(pending);}};
await import(pathToFileURL(root+"/prototype/galerie-individuels.mjs"));await flush();
// Exercise the real gallery's maximum zoom and its own aspect/anchor fit clamp,
// so the tall portrait candidates remain wholly visible at both tested widths.
nodes.get("zoom").value="6";nodes.get("zoom").dispatchEvent(new Event("input"));await flush();
const {individualSpriteForView}=await import(pathToFileURL(root+"/prototype/individual-sprites-v145.mjs"));
const {INDIVIDUAL_SPRITES:currentEntries}=await import(pathToFileURL(root+"/prototype/individual-sprite-registry-current.mjs"));
assert.equal(nodes.get("batch").value,"156");
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
const columns=Math.min(2,entries.length),rows=Math.ceil(entries.length/columns),boardWidth=columns*640,boardHeight=94+rows*470;
const nativeBoard=createCanvas(boardWidth,boardHeight),board=nativeBoard.getContext("2d");
board.fillStyle="#101b1c";board.fillRect(0,0,boardWidth,boardHeight);board.fillStyle="#e0ecdf";board.font="bold 22px sans-serif";board.fillText("V156 · Vues retenues dans le module galerie",24,32);
board.font="13px sans-serif";board.fillText("Canvas natif et interfaces DOM de test. Aperçus du module réel.",24,56);board.fillText("Cette planche ne constitue pas une capture de navigateur.",24,75);
const results=[];
for(const width of [620,350]){
  nodes.get("specimen").cssWidth=nodes.get("contact-sheet").cssWidth=width;
  for(const [index,entry]of entries.entries()){
    change("sprite",entry.id);await flush();
    assert.match(nodes.get("inspection-status").textContent,/image chargée/);
    assert.equal(nodes.get("file-size").textContent,entry.dimensions.join(" × ")+" px");
    assert.ok(String(nodes.get("source-link").href).endsWith("/"+entry.path));
    assert.equal(nodes.get("projection").dataset.projection,entry.projection);
    if(entry.projection==="three-quarter"){
      assert.match(nodes.get("projection").textContent,Number.isFinite(entry.cameraElevation)?/35° au-dessus du sol/:/angle non mesuré/);
      nodes.get("heading").value="180";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.match(nodes.get("heading-label").textContent,entry.mirrorSafe?/Miroir horizontal autorisé/:/Pose dessinée/);
      nodes.get("heading").value="0";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
    }
    if(width===620){
      const x=(index%columns)*640+10,y=120+Math.floor(index/columns)*470;
      board.fillStyle="#d4e5db";board.font="15px sans-serif";board.fillText(entry.name,x+10,y-8);board.drawImage(nodes.get("specimen").raster,x,y);
    }
    results.push({id:entry.id,width,dimensions:entry.dimensions,path:entry.path,projection:entry.projection,requestedZoom:6,effectiveZoomLabel:nodes.get("zoom-label").textContent});
  }
}
const usedCategories=new Set(entries.map(entry=>entry.category));
const emptyCategory=nodes.get("category").options.find(option=>option.value!=="all"&&!usedCategories.has(option.value));
const emptyFilter={tested:false,reason:"No category absent from retained entries is available in the control."};
if(emptyCategory){
  change("category",emptyCategory.value);await flush();assert.equal(nodes.get("sprite").options.length,0);assert.equal(nodes.get("source-link").href,undefined);assert.equal(nodes.get("projection").dataset.projection,"missing");
  Object.assign(emptyFilter,{tested:true,category:emptyCategory.value,clearsOldLink:true});delete emptyFilter.reason;
}
change("category","all");change("batch","all");await flush();
const subjects=[...new Set(entries.map(entry=>entry.subjectId??entry.id))];
const paired=subjects.find(subject=>individualSpriteForView(subject,"topdown")&&individualSpriteForView(subject,"three-quarter"));
const sameSubjectSwitch={tested:false,reason:"No retained subject has both runtime views."};
if(paired){
  const overhead=individualSpriteForView(paired,"topdown"),oblique=individualSpriteForView(paired,"three-quarter");
  change("view-filter","topdown");change("sprite",overhead.id);await flush();change("view-filter","three-quarter");await flush();
  assert.equal(nodes.get("sprite").value,oblique.id,"switching view keeps the same retained subject");
  assert.ok(nodes.get("sprite").options.every(option=>["three-quarter","high-oblique"].includes(currentEntries[option.value]?.projection)));
  Object.assign(sameSubjectSwitch,{tested:true,subject:paired,from:overhead.id,to:oblique.id});delete sameSubjectSwitch.reason;
}
const incomplete=subjects.find(subject=>!individualSpriteForView(subject,"topdown")||!individualSpriteForView(subject,"three-quarter"));
const missingView={tested:false,reason:"Every retained V156 subject has both runtime views; no unrelated subject substituted."};
if(incomplete){
  const available=individualSpriteForView(incomplete,"topdown")??individualSpriteForView(incomplete,"three-quarter");
  change("view-filter",available.projection??"topdown");change("sprite",available.id);await flush();
  assert.match(nodes.get("view-coverage").textContent,available.runtimeUse==="authored_vehicle_renderer"?/rendu dorsal du véhicule disponible/:available.runtimeUse==="authored_environment_renderer"?/décor dorsal existant/:/absente/);
  Object.assign(missingView,{tested:true,subject:incomplete,text:nodes.get("view-coverage").textContent});delete missingView.reason;
}
change("view-filter","all");change("batch","156");await flush();
const count=nodes.get("catalog-count").textContent;assert.match(count,/entrées · \d+ fichiers · \d+ sujets/);
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
const out=root+"/docs/art/v156";mkdirSync(out,{recursive:true});
const preview=entries.every(entry=>entry.projection==="three-quarter")?"gallery-oblique.png":"gallery-views.png";
writeFileSync(out+"/"+preview,nativeBoard.toBuffer("image/png"));
const report={method:"Actual galerie-individuels.mjs, DOM interface fixture and native Canvas with real local PNG decoding",scope:"Retained V156 entries only: batch/view/category controls, same-subject switching when a paired view exists, safe mirror, coverage text, file links, dimensions and native preview rendering. No browser layout, HTTP/network or CSS validation.",selectedIds:entries.map(entry=>entry.id),catalog:count,boardDimensions:[boardWidth,boardHeight],results,emptyFilter,sameSubjectSwitch,missingView,browserStatus:"NOT_RUN: this script does not use a browser. Native Canvas/DOM checks do not certify browser layout or gameplay.",preview,passed:true};
writeFileSync(out+"/gallery-dom-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,retained:entries.length,inspected:results.length,catalog:count,dimensions:report.boardDimensions,preview,browserValidated:false}));
