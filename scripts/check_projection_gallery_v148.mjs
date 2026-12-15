// Runs the shipped gallery module against a minimal DOM interface and native
// Canvas. This proves interactions and local PNG decoding, not browser layout.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createRequire} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v148.json","utf8"));
const html=readFileSync(root+"/prototype/galerie-individuels.html","utf8"),nodes=new Map();
class Element extends EventTarget{
  constructor(){super();this.value="";this.textContent="";this.dataset={};this.style={};this.disabled=false;}
  removeAttribute(name){delete this[name];}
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
globalThis.location={search:"?lot=148"};
const change=(id,value)=>{const node=nodes.get(id);node.value=value;node.dispatchEvent(new Event("change"));};
const flush=async()=>{await Promise.all(pending);while(frames.size){const callbacks=[...frames.values()];frames.clear();for(const callback of callbacks)callback();await Promise.all(pending);}};
await import(pathToFileURL(root+"/prototype/galerie-individuels.mjs"));await flush();
assert.equal(nodes.get("batch").value,"148");
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),manifest.entries.map(entry=>entry.id).sort());
const nativeBoard=createCanvas(1280,1040),board=nativeBoard.getContext("2d");board.fillStyle="#101b1c";board.fillRect(0,0,1280,1040);
board.fillStyle="#e0ecdf";board.font="bold 22px sans-serif";board.fillText("V148 · Vues produites dans le module galerie",24,32);
board.font="13px sans-serif";board.fillText("Rendu Canvas natif et interfaces DOM de test. Capture des aperçus, sans prétendre à une capture de navigateur.",24,56);
const results=[];
for(const width of [620,350]){
  nodes.get("specimen").cssWidth=nodes.get("contact-sheet").cssWidth=width;
  let obliqueIndex=0;
  for(const entry of manifest.entries){
    change("sprite",entry.id);await flush();
    assert.match(nodes.get("inspection-status").textContent,/image chargée/);
    assert.equal(nodes.get("file-size").textContent,entry.dimensions.join(" × ")+" px");
    assert.ok(String(nodes.get("source-link").href).endsWith("/"+entry.path));
    assert.equal(nodes.get("projection").dataset.projection,entry.projection);
    if(entry.projection==="three-quarter"){
      assert.match(nodes.get("projection").textContent,/35° au-dessus du sol/);
      nodes.get("heading").value="180";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.match(nodes.get("heading-label").textContent,entry.mirrorSafe?/Miroir horizontal autorisé/:/Pose dessinée/);
      nodes.get("heading").value="0";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      if(width===620){const x=(obliqueIndex%2)*640+10,y=90+Math.floor(obliqueIndex/2)*470;board.fillStyle="#d4e5db";board.font="15px sans-serif";board.fillText(entry.name,x+10,y-8);board.drawImage(nodes.get("specimen").raster,x,y);obliqueIndex++;}
    }
    results.push({id:entry.id,width,dimensions:entry.dimensions,path:entry.path,projection:entry.projection});
  }
}
change("category","weapon");await flush();assert.equal(nodes.get("sprite").options.length,0);assert.equal(nodes.get("source-link").href,undefined);assert.equal(nodes.get("projection").dataset.projection,"missing");
change("category","enemy");change("batch","all");change("view-filter","topdown");change("sprite","fr_dd_guardian");await flush();
change("view-filter","three-quarter");await flush();assert.equal(nodes.get("sprite").value,"fr_dd_guardian__three_quarter_east","switching view keeps the same subject");
assert.ok(nodes.get("sprite").options.every(option=>option.value.includes("__three_quarter_")||!option.value.startsWith("fr_dd_")));
const count=nodes.get("catalog-count").textContent;assert.match(count,/entrées · \d+ fichiers · \d+ sujets/);
change("view-filter","topdown");change("sprite","fr_dd_crusher");await flush();assert.match(nodes.get("view-coverage").textContent,/Trois quarts : absente/);
const out=root+"/docs/art/v148";mkdirSync(out,{recursive:true});
writeFileSync(out+"/gallery-oblique.png",nativeBoard.toBuffer("image/png"));
const report={method:"Actual galerie-individuels.mjs, DOM interface fixture and native Canvas with real local PNG decoding",scope:"Batch/view/category controls, same-subject switching, safe mirror, coverage text, file links, dimensions and native preview rendering. No browser layout, HTTP/network or CSS validation.",catalog:count,results,emptyFilterClearsOldLink:true,sameSubjectViewSwitch:true,missingViewClearlyMarked:true,browserStatus:"NOT_VALIDATED: cloud browser could not reach the local HTTP server (ERR_CONNECTION_REFUSED); error-tab inspection was denied by browser URL policy. No further browser workaround attempted.",preview:"gallery-oblique.png",passed:true};
writeFileSync(out+"/gallery-dom-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,inspected:results.length,catalog:count,preview:report.preview,browserValidated:false}));
