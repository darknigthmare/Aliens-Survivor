// Runs the shipped gallery against a minimal DOM interface and native Canvas.
// Every retained V157 entry is checked; this is not browser/CSS validation.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v157.json","utf8")),entries=manifest.entries;
assert.equal(entries.length,6,"V157 exposes six entries, including one historical reuse.");
const historicalEntries=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+"/"+path,"utf8")).entries);
const generatedEntries=entries.filter(entry=>!entry.reuseOf),reusedEntries=entries.filter(entry=>entry.reuseOf);
assert.equal(generatedEntries.length,5,"V157 must contain five new PNGs, not six.");
assert.equal(reusedEntries.length,1);
const reuse=reusedEntries[0],reuseSource=historicalEntries.find(entry=>entry.id===reuse.reuseOf);
assert.equal(reuse.id,"fr_wy_recovery_lead__three_quarter_east");
assert.equal(reuse.reuseOf,"fr_wy_commando__three_quarter_east");
assert.equal(reuse.path,reuseSource.path);assert.equal(reuse.sha256,reuseSource.sha256);
const digest=path=>createHash("sha256").update(readFileSync(root+"/"+path)).digest("hex");
assert.equal(digest(reuse.path),reuseSource.sha256,"Historical commando PNG must remain unchanged.");
const newPaths=generatedEntries.map(entry=>entry.path).sort();
const diskPaths=["enemies","vehicles"].flatMap(category=>readdirSync(root+"/assets/"+category+"/individual_v157").filter(file=>file.endsWith(".png")).map(file=>"assets/"+category+"/individual_v157/"+file)).sort();
assert.equal(new Set(newPaths).size,5);assert.deepEqual(diskPaths,newPaths);
const assetAccounting={catalogEntriesAdded:6,newPngs:5,historicalReuses:1,newPaths,reuse:{id:reuse.id,reuseOf:reuse.reuseOf,path:reuse.path,sha256:digest(reuse.path)}};
const html=readFileSync(root+"/prototype/galerie-individuels.html","utf8"),nodes=new Map();
class Element extends EventTarget{
  constructor(){super();this.value="";this.textContent="";this.dataset={};this.style={};this.disabled=false;this.hidden=false;}
  getAttribute(name){return this[name]??null;}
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
for(const id of ["mission-launch","world-launch"]){const match=html.match(new RegExp('<a id="'+id+'" href="([^"]+)"'));assert.ok(match);nodes.get(id).href=match[1];}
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
globalThis.location={search:"?lot=157"};
const {newProfile,validProfile,PROFILE_KEY}=await import(pathToFileURL(root+"/prototype/meta.mjs"));
const allowedProfile=newProfile();
allowedProfile.progression.wins=["F86","F79","F92","F97","P12","C17","F24"];
allowedProfile.progression.colonialWins=[...allowedProfile.progression.wins];
assert.ok(validProfile(allowedProfile));
const profileJson=JSON.stringify(allowedProfile);
globalThis.localStorage={getItem:key=>key===PROFILE_KEY?profileJson:null,setItem(){assert.fail("The gallery must not write the profile.");},removeItem(){assert.fail("The gallery must not remove the profile.");}};
const change=(id,value)=>{const node=nodes.get(id);node.value=value;node.dispatchEvent(new Event("change"));};
const flush=async()=>{await Promise.all(pending);while(frames.size){const callbacks=[...frames.values()];frames.clear();for(const callback of callbacks)callback();await Promise.all(pending);}};
await import(pathToFileURL(root+"/prototype/galerie-individuels.mjs"));await flush();
// Exercise the real gallery's maximum zoom and its own aspect/anchor fit clamp,
// so the tall portrait candidates remain wholly visible at both tested widths.
nodes.get("zoom").value="6";nodes.get("zoom").dispatchEvent(new Event("input"));await flush();
const {individualSpriteForView}=await import(pathToFileURL(root+"/prototype/individual-sprites-v145.mjs"));
const {INDIVIDUAL_SPRITES:currentEntries}=await import(pathToFileURL(root+"/prototype/individual-sprite-registry-current.mjs"));
assert.equal(nodes.get("batch").value,"157");
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
assert.equal(Object.keys(currentEntries).length,205);
assert.equal(new Set(Object.values(currentEntries).map(entry=>String(entry.src))).size,193);
const columns=Math.min(2,entries.length),rows=Math.ceil(entries.length/columns),boards=[],results=[];
for(const width of [620,350]){
  const boardWidth=columns*(width+20),boardHeight=94+rows*470;
  const nativeBoard=createCanvas(boardWidth,boardHeight),board=nativeBoard.getContext("2d");
  board.fillStyle="#101b1c";board.fillRect(0,0,boardWidth,boardHeight);board.fillStyle="#e0ecdf";board.font="bold 20px sans-serif";board.fillText("V157 · Galerie réelle · largeur "+width+" px",24,30);
  board.font="13px sans-serif";board.fillText("6 entrées · 5 nouveaux PNG · 1 réemploi historique inchangé",24,53);board.fillText("Canvas natif + DOM de test, sans validation du navigateur ou du CSS.",24,75);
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
    assert.equal(nodes.get("heading").disabled,true,"All V157 oblique poses prohibit mirroring.");
    assert.equal(nodes.get("heading-label").textContent,"Pose dessinée · "+(entry.facing==="west"?"ouest":"est"));
    const coverage=nodes.get("view-coverage").textContent,runtimeUse=nodes.get("runtime-use").textContent;
    if(entry.category==="vehicle"){
      assert.match(coverage,/pose Ouest/);assert.match(coverage,/±7,5°/);assert.match(runtimeUse,/vue Ouest/);
      if(entry.subjectId==="vehicle_m577"){
        assert.match(coverage,/Ouest au sol/);assert.doesNotMatch(coverage+runtimeUse,/train sorti|train rentré/);
      }else if(entry.airborneOnly){assert.match(coverage,/Ouest en vol/);assert.doesNotMatch(coverage+runtimeUse,/train sorti/);}
      else {assert.equal(entry.landedOnly,true);assert.match(coverage,/Ouest au sol, train sorti/);}
    }
    const missionDestinations=[];
    assert.ok(nodes.get("mission-destination").options.length,entry.id+" has a real destination.");
    for(const option of nodes.get("mission-destination").options){
      change("mission-destination",option.value);
      const [kind,destination]=option.value.split(":"),link=nodes.get(kind==="world"?"world-launch":"mission-launch");
      assert.equal(link.hidden,false);assert.equal(link.getAttribute("aria-disabled"),"false");
      const url=new URL(link.href,pathToFileURL(root+"/prototype/galerie-individuels.html"));
      assert.equal(url.searchParams.get(kind==="world"?"monde":"contrat"),destination);
      assert.equal(url.searchParams.get("vue"),"three-quarter");
      assert.equal(url.pathname,root+"/prototype/"+(kind==="world"?"expedition.html":"index.html"));
      const note=nodes.get("mission-presence").textContent;
      if(entry.category==="vehicle"){
        assert.equal(kind,"world");assert.equal(destination,"hadley");assert.match(note,/cap ouest ±7,5°/);
        if(entry.subjectId==="vehicle_m577"){assert.match(note,/flanc ouest en conduite ou à l’arrêt/);assert.doesNotMatch(note,/train sorti|train rentré/);}
        else assert.match(note,entry.airborneOnly?/train rentré en vol/:/train sorti au sol/);
      }
      missionDestinations.push({kind,destination,href:link.href,note});
    }
    const x=(index%columns)*(width+20)+10,y=120+Math.floor(index/columns)*470;
    board.fillStyle="#d4e5db";board.font="14px sans-serif";board.fillText(entry.name,x+4,y-8,width-8);board.drawImage(nodes.get("specimen").raster,x,y);
    results.push({id:entry.id,width,dimensions:entry.dimensions,path:entry.path,projection:entry.projection,reusedHistoricalPng:!!entry.reuseOf,requestedZoom:6,effectiveZoomLabel:nodes.get("zoom-label").textContent,headingLabel:nodes.get("heading-label").textContent,headingDisabled:nodes.get("heading").disabled,coverage,runtimeUse,missionDestinations});
  }
  boards.push({width,boardDimensions:[boardWidth,boardHeight],filename:width===620?"gallery-oblique.png":"gallery-oblique-narrow.png",canvas:nativeBoard});
}
assert.equal(results.length,12,"Six V157 entries at two widths must be exercised.");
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
const missingView={tested:false,reason:"Every retained V157 subject has both runtime views; no unrelated subject substituted."};
if(incomplete){
  const available=individualSpriteForView(incomplete,"topdown")??individualSpriteForView(incomplete,"three-quarter");
  change("view-filter",available.projection??"topdown");change("sprite",available.id);await flush();
  assert.match(nodes.get("view-coverage").textContent,available.runtimeUse==="authored_vehicle_renderer"?/rendu dorsal du véhicule disponible/:available.runtimeUse==="authored_environment_renderer"?/décor dorsal existant/:/absente/);
  Object.assign(missingView,{tested:true,subject:incomplete,text:nodes.get("view-coverage").textContent});delete missingView.reason;
}
change("view-filter","all");change("batch","157");await flush();
const count=nodes.get("catalog-count").textContent;assert.match(count,/entrées · \d+ fichiers · \d+ sujets/);
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
const out=root+"/docs/art/v157";mkdirSync(out,{recursive:true});
for(const board of boards)writeFileSync(out+"/"+board.filename,board.canvas.toBuffer("image/png"));
const previews=boards.map(({width,boardDimensions,filename})=>({width,boardDimensions,filename}));
const report={version:157,method:"Actual galerie-individuels.mjs, DOM interface fixture and native Canvas with real local PNG decoding",scope:"Six V157 entries at 620 and 350 pixels: five new PNGs plus one unchanged historical reuse; batch/view/category controls, same-subject switching, unmirrored authored directions, west vehicle state and ±7.5-degree coverage text, actual mission links, dimensions and native preview rendering. No browser layout, HTTP/network or CSS validation.",selectedIds:entries.map(entry=>entry.id),assetAccounting,catalog:count,results,emptyFilter,sameSubjectSwitch,missingView,profileFixture:"Valid synthetic local profile with seven chapter victories; read-only storage fixture, no real save accessed.",browserStatus:"NOT_RUN: this script does not use a browser. Native Canvas/DOM checks do not certify browser layout or gameplay.",previews,visualInspectionStatus:"Manual inspection is separate from this automated report.",passed:true};
writeFileSync(out+"/gallery-dom-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,retained:entries.length,newPngs:5,historicalReuses:1,inspected:results.length,catalog:count,previews,browserValidated:false}));
