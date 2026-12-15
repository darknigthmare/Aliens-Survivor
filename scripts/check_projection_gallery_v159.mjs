// Runs the shipped gallery against a minimal DOM interface and native Canvas.
// Every retained V159 entry is checked; this is not browser/CSS validation.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v159.json","utf8")),entries=manifest.entries;
assert.equal(entries.length,2,"Final V159 has the corrected Auriga dorsal and the authored west flank.");
const historicalEntries=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+"/"+path,"utf8")).entries);
const generatedEntries=entries.filter(entry=>!entry.reuseOf),reusedEntries=entries.filter(entry=>entry.reuseOf);
assert.equal(historicalEntries.length,209);assert.equal(generatedEntries.length,2);assert.equal(reusedEntries.length,0);
const subject="fr_f97_auriga_soldier",dorsalId=subject+"__topdown_v159",westId=subject+"__three_quarter_west",eastId=subject+"__three_quarter_east";
assert.deepEqual(entries.map(entry=>entry.id).sort(),[dorsalId,westId].sort());
assert.ok(entries.every(entry=>entry.subjectId===subject));
const dorsal=entries.find(entry=>entry.id===dorsalId),west=entries.find(entry=>entry.id===westId);
assert.equal(dorsal.projection,"topdown");assert.equal(dorsal.supersedesView,subject);
assert.equal(west.projection,"three-quarter");assert.equal(west.facing,"west");assert.equal(west.mirrorSafe,false);
assert.equal(west.projectionDefault,false);assert.equal(west.runtimeUse,"authored_character_direction");
assert.ok(west.directionCoverage.includes("west_authored"));
const digest=path=>createHash("sha256").update(readFileSync(root+"/"+path)).digest("hex");
for(const entry of entries)assert.equal(digest(entry.path),entry.sha256,entry.id+" keeps the recorded original PNG.");
const newPaths=generatedEntries.map(entry=>entry.path).sort();
const diskPaths=["characters","enemies"].flatMap(category=>{const folder="assets/"+category+"/individual_v159";return existsSync(root+"/"+folder)?readdirSync(root+"/"+folder).filter(file=>file.endsWith(".png")).map(file=>folder+"/"+file):[];}).sort();
assert.equal(new Set(newPaths).size,generatedEntries.length);assert.deepEqual(diskPaths,newPaths);
const assetAccounting={catalogEntriesAdded:entries.length,newPngs:generatedEntries.length,sameBatchAliases:0,historicalReuses:0,newPaths};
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
globalThis.location={search:"?lot=159"};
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
const {individualSpriteForView,individualSpriteForHeading}=await import(pathToFileURL(root+"/prototype/individual-sprites-v145.mjs"));
const {INDIVIDUAL_SPRITES:currentEntries}=await import(pathToFileURL(root+"/prototype/individual-sprite-registry-current.mjs"));
assert.equal(nodes.get("batch").value,"159");
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
assert.equal(Object.keys(currentEntries).length,historicalEntries.length+entries.length);
assert.equal(new Set(Object.values(currentEntries).map(entry=>String(entry.src))).size,new Set([...historicalEntries,...entries].map(entry=>entry.path)).size);
assert.equal(Object.keys(currentEntries).length,211);
assert.equal(individualSpriteForView(subject,"three-quarter")?.id,eastId,"The generic three-quarter view remains the historical east default.");
assert.equal(individualSpriteForHeading(subject,"three-quarter",Math.PI)?.id,westId,"The west flank is a separately authored runtime selection.");
const activeReplacements=[];
for(const entry of entries.filter(entry=>entry.supersedesView)){
  assert.ok(currentEntries[entry.supersedesView],"Historical entry remains addressable.");
  assert.equal(individualSpriteForView(entry.subjectId,entry.projection)?.id,entry.id,"Runtime uses the corrective view.");
  activeReplacements.push({subjectId:entry.subjectId,previous:entry.supersedesView,active:entry.id});
}
const columns=Math.min(2,entries.length),rows=Math.ceil(entries.length/columns),boards=[],results=[];
for(const width of [620,350]){
  const boardWidth=columns*(width+20),boardHeight=94+rows*470;
  const nativeBoard=createCanvas(boardWidth,boardHeight),board=nativeBoard.getContext("2d");
  board.fillStyle="#101b1c";board.fillRect(0,0,boardWidth,boardHeight);board.fillStyle="#e0ecdf";board.font="bold 20px sans-serif";board.fillText("V159 · Galerie réelle · largeur "+width+" px",24,30);
  board.font="13px sans-serif";board.fillText(entries.length+" entrées · "+generatedEntries.length+" nouveaux PNG · dessus corrigé et flanc ouest dédié",24,53);board.fillText("Canvas natif + DOM de test, sans validation du navigateur ou du CSS.",24,75);
  nodes.get("specimen").cssWidth=nodes.get("contact-sheet").cssWidth=width;
  for(const [index,entry]of entries.entries()){
    change("sprite",entry.id);await flush();
    assert.match(nodes.get("inspection-status").textContent,/image chargée/);
    assert.equal(nodes.get("file-size").textContent,entry.dimensions.join(" × ")+" px");
    assert.ok(String(nodes.get("source-link").href).endsWith("/"+entry.path));
    assert.equal(nodes.get("projection").dataset.projection,entry.projection);
    const headingChecks=[];
    if(entry.projection==="three-quarter"){
      assert.match(nodes.get("projection").textContent,Number.isFinite(entry.cameraElevation)?new RegExp(entry.cameraElevation+"° au-dessus du sol"):/angle non mesuré/);
      nodes.get("heading").value="180";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.match(nodes.get("heading-label").textContent,entry.mirrorSafe?/Miroir horizontal autorisé/:/Pose dessinée/);
      headingChecks.push({requested:180,label:nodes.get("heading-label").textContent,disabled:nodes.get("heading").disabled});
      nodes.get("heading").value="0";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.equal(nodes.get("heading").disabled,!entry.mirrorSafe);
      assert.equal(nodes.get("heading-label").textContent,"Pose dessinée · "+(entry.facing==="west"?"ouest":"est"));
    }else{
      assert.equal(entry.projection,"topdown");assert.equal(entry.cameraElevation,90);
      assert.equal(nodes.get("projection").textContent,"Zénithale");assert.equal(nodes.get("heading").disabled,false);
      const before=createHash("sha256").update(nodes.get("specimen").raster.toBuffer("image/png")).digest("hex");
      nodes.get("heading").value="180";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.equal(nodes.get("heading-label").textContent,"180°");
      const after=createHash("sha256").update(nodes.get("specimen").raster.toBuffer("image/png")).digest("hex");
      assert.notEqual(before,after,"Dorsal rotation changes the actual rendered preview.");
      headingChecks.push({requested:180,label:"180°",disabled:false,renderChanged:true});
      nodes.get("heading").value="0";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.equal(nodes.get("heading-label").textContent,"0°");
    }
    const coverage=nodes.get("view-coverage").textContent,runtimeUse=nodes.get("runtime-use").textContent;
    assert.doesNotMatch(runtimeUse,/Vue historique conservée/,"New V159 views are current, not historical.");
    const missionDestinations=[];
    assert.ok(nodes.get("mission-destination").options.length,entry.id+" has a real destination.");
    for(const option of nodes.get("mission-destination").options){
      change("mission-destination",option.value);
      const [kind,destination]=option.value.split(":"),link=nodes.get(kind==="world"?"world-launch":"mission-launch");
      assert.equal(link.hidden,false);assert.equal(link.getAttribute("aria-disabled"),"false");
      const url=new URL(link.href,pathToFileURL(root+"/prototype/galerie-individuels.html"));
      assert.equal(url.searchParams.get(kind==="world"?"monde":"contrat"),destination);
      assert.equal(url.searchParams.get("vue"),entry.projection);
      assert.equal(url.pathname,root+"/prototype/"+(kind==="world"?"expedition.html":"index.html"));
      const note=nodes.get("mission-presence").textContent;
      missionDestinations.push({kind,destination,href:link.href,note});
    }
    const x=(index%columns)*(width+20)+10,y=120+Math.floor(index/columns)*470;
    board.fillStyle="#d4e5db";board.font="14px sans-serif";board.fillText(entry.name,x+4,y-8,width-8);board.drawImage(nodes.get("specimen").raster,x,y);
    results.push({id:entry.id,width,dimensions:entry.dimensions,path:entry.path,projection:entry.projection,facing:entry.facing,projectionDefault:entry.projectionDefault!==false,sameBatchAlias:!!entry.reuseOf,requestedZoom:6,effectiveZoomLabel:nodes.get("zoom-label").textContent,headingLabel:nodes.get("heading-label").textContent,headingDisabled:nodes.get("heading").disabled,headingChecks,coverage,runtimeUse,missionDestinations});
  }
  boards.push({width,boardDimensions:[boardWidth,boardHeight],filename:width===620?"gallery-oblique.png":"gallery-oblique-narrow.png",canvas:nativeBoard});
}
assert.equal(results.length,entries.length*2,"Every V159 entry must be exercised at both widths.");
const batchFilters=[];
for(const projection of ["topdown","three-quarter"]){
  change("view-filter",projection);await flush();
  const expected=entries.filter(entry=>entry.projection===projection).map(entry=>entry.id).sort();
  assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),expected,"Projection filter stays within V159.");
  batchFilters.push({batch:"159",projection,selectedIds:expected});
}
change("view-filter","all");await flush();
const usedCategories=new Set(entries.map(entry=>entry.category));
const emptyCategory=nodes.get("category").options.find(option=>option.value!=="all"&&!usedCategories.has(option.value));
const emptyFilter={tested:false,reason:"No category absent from retained entries is available in the control."};
if(emptyCategory){
  change("category",emptyCategory.value);await flush();assert.equal(nodes.get("sprite").options.length,0);assert.equal(nodes.get("source-link").href,undefined);assert.equal(nodes.get("projection").dataset.projection,"missing");
  Object.assign(emptyFilter,{tested:true,category:emptyCategory.value,clearsOldLink:true});delete emptyFilter.reason;
}
change("category","all");change("batch","all");await flush();
// Explicit west inspection must survive controls even though generic ForView returns east.
change("view-filter","three-quarter");change("batch","159");change("sprite",westId);await flush();
assert.equal(nodes.get("sprite").value,westId);assert.ok(String(nodes.get("source-link").href).endsWith("/"+west.path));
assert.equal(nodes.get("heading-label").textContent,"Pose dessinée · ouest");
const directionalInspection={id:westId,genericDefaultId:individualSpriteForView(subject,"three-quarter")?.id,projectionDefault:west.projectionDefault,explicitlySelected:true,filterSelections:[]};
for(const [control,value] of [["batch","all"],["view-filter","all"],["category","enemy"],["view-filter","three-quarter"]]){
  change(control,value);await flush();assert.equal(nodes.get("sprite").value,westId,"An explicit west view must not collapse to the generic east default.");
  assert.ok(String(nodes.get("source-link").href).endsWith("/"+west.path));assert.doesNotMatch(nodes.get("runtime-use").textContent,/Vue historique conservée/);
  directionalInspection.filterSelections.push({control,value,selectedId:nodes.get("sprite").value});
}
change("category","all");await flush();
const subjects=[...new Set(entries.map(entry=>entry.subjectId??entry.id))];
const paired=subjects.filter(subject=>individualSpriteForView(subject,"topdown")&&individualSpriteForView(subject,"three-quarter"));
const sameSubjectSwitch=[];
for(const subject of paired){
  const overhead=individualSpriteForView(subject,"topdown"),oblique=individualSpriteForView(subject,"three-quarter");
  change("view-filter","topdown");change("sprite",overhead.id);await flush();change("view-filter","three-quarter");await flush();
  assert.equal(nodes.get("sprite").value,oblique.id,"switching view selects the active view of the same subject");
  assert.ok(nodes.get("sprite").options.every(option=>["three-quarter","high-oblique"].includes(currentEntries[option.value]?.projection)));
  change("view-filter","topdown");await flush();
  assert.equal(nodes.get("sprite").value,overhead.id,"returning from oblique must select the active dorsal, not the superseded V145 view");
  sameSubjectSwitch.push({tested:true,subject,from:overhead.id,to:oblique.id,backTo:nodes.get("sprite").value,activeOnReturn:true});
}
assert.ok(sameSubjectSwitch.some(row=>row.subject===subject),"The Auriga default-view round trip was tested.");
const historicalAccess=[];
for(const replacement of entries.filter(entry=>entry.supersedesView)){
  const historical=historicalEntries.find(entry=>entry.id===replacement.supersedesView);assert.ok(historical);
  change("view-filter",historical.projection??"topdown");change("batch","145");change("sprite",historical.id);await flush();
  assert.equal(nodes.get("sprite").value,historical.id);assert.ok(String(nodes.get("source-link").href).endsWith("/"+historical.path));
  assert.equal(nodes.get("runtime-use").textContent,"Vue historique conservée ; la mission utilise la tenue actuelle.");
  assert.equal(digest(historical.path),historical.sha256);
  change("view-filter",historical.projection??"topdown");await flush();
  assert.equal(nodes.get("sprite").value,historical.id,"An explicitly selected historical view must not be silently replaced.");
  change("batch","all");await flush();assert.equal(nodes.get("sprite").value,historical.id,"Removing the batch filter keeps an explicit historical selection.");
  historicalAccess.push({id:historical.id,path:historical.path,sha256:digest(historical.path),explicitSelectionPreserved:true,runtimeNotice:nodes.get("runtime-use").textContent});
}
const incomplete=subjects.find(subject=>!individualSpriteForView(subject,"topdown")||!individualSpriteForView(subject,"three-quarter"));
const missingView={tested:false,reason:"Every retained V159 subject has both runtime views; no unrelated subject substituted."};
if(incomplete){
  const available=individualSpriteForView(incomplete,"topdown")??individualSpriteForView(incomplete,"three-quarter");
  change("view-filter",available.projection??"topdown");change("sprite",available.id);await flush();
  assert.match(nodes.get("view-coverage").textContent,available.runtimeUse==="authored_vehicle_renderer"?/rendu dorsal du véhicule disponible/:available.runtimeUse==="authored_environment_renderer"?/décor dorsal existant/:/absente/);
  Object.assign(missingView,{tested:true,subject:incomplete,text:nodes.get("view-coverage").textContent});delete missingView.reason;
}
change("view-filter","all");change("batch","159");await flush();
const count=nodes.get("catalog-count").textContent;assert.match(count,/entrées · \d+ fichiers · \d+ sujets/);
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
const out=root+"/docs/art/v159";mkdirSync(out,{recursive:true});
for(const board of boards)writeFileSync(out+"/"+board.filename,board.canvas.toBuffer("image/png"));
const previews=boards.map(({width,boardDimensions,filename})=>({width,boardDimensions,filename}));
const report={version:159,method:"Actual galerie-individuels.mjs, DOM interface fixture and native Canvas with real local PNG decoding",scope:"Both retained V159 PNGs at 620 and 350 pixels; corrected Auriga dorsal and explicitly selected authored west flank, category/batch/projection controls, east default retained, return to the current dorsal, explicit V145 access, actual mission links, dimensions, dorsal rotation and native preview rendering. No browser layout, HTTP/network or CSS validation.",selectedIds:entries.map(entry=>entry.id),assetAccounting,catalog:count,activeReplacements,directionalInspection,results,batchFilters,emptyFilter,sameSubjectSwitch,historicalAccess,missingView,profileFixture:"Valid synthetic local profile with seven chapter victories; read-only storage fixture, no real save accessed.",browserStatus:"NOT_RUN: this script does not use a browser. Native Canvas/DOM checks do not certify browser layout or gameplay.",previews,visualInspectionStatus:"Manual inspection is separate from this automated report.",passed:true};
writeFileSync(out+"/gallery-dom-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({passed:true,retained:entries.length,newPngs:generatedEntries.length,sameBatchAliases:0,inspected:results.length,catalog:count,roundTrips:sameSubjectSwitch.length,historicalSelections:historicalAccess.length,previews,browserValidated:false}));
