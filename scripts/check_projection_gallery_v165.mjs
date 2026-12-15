// Exercise the shipped gallery with native decoded PNGs and a declared DOM fixture.
// This is an asset/control/navigation check, not CSS or browser validation.
import assert from "node:assert/strict";
import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from "node:fs";
import {createHash} from "node:crypto";
import {createRequire} from "node:module";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,Image:NativeImage}=require(dependencies?dependencies+"/@napi-rs/canvas":"@napi-rs/canvas");
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v165.json","utf8")),entries=manifest.entries;
assert.equal(manifest.version,165);assert.ok(entries.length);
const historicalEntries=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+"/"+path,"utf8")).entries);
assert.equal(historicalEntries.length,234,"V165 must retain the assembled V164 catalogue.");
const generatedEntries=entries.filter(entry=>!entry.reuseOf),reusedEntries=entries.filter(entry=>entry.reuseOf);
const digest=path=>createHash("sha256").update(readFileSync(root+"/"+path)).digest("hex");
for(const entry of entries)assert.equal(digest(entry.path),entry.sha256,entry.id+" retains its original PNG bytes.");
const newPaths=[...new Set(generatedEntries.map(entry=>entry.path))].sort();
const diskPaths=["props","characters"].flatMap(category=>{const folder="assets/"+category+"/individual_v165";return existsSync(root+"/"+folder)?readdirSync(root+"/"+folder).filter(file=>file.endsWith(".png")).map(file=>folder+"/"+file):[];}).sort();
assert.deepEqual(diskPaths,newPaths);
const assetAccounting={catalogEntriesAdded:entries.length,newUniquePngs:newPaths.length,aliasEntries:reusedEntries.length,runtimeEntries:entries.filter(e=>!e.displayOnly).length,inspectionOnlyEntries:entries.filter(e=>e.displayOnly).length,newPaths};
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
globalThis.location={search:"?lot=165"};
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
const {ROSTER_BY_ID}=await import(pathToFileURL(root+"/prototype/franchise-roster.mjs"));
assert.equal(nodes.get("batch").value,"165");
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
assert.equal(Object.keys(currentEntries).length,historicalEntries.length+entries.length);
assert.equal(new Set(Object.values(currentEntries).map(entry=>String(entry.src))).size,new Set([...historicalEntries,...entries].map(entry=>entry.path)).size);
const columns=Math.min(2,entries.length),rows=Math.ceil(entries.length/columns),boards=[],results=[];
for(const width of [620,350]){
  const boardWidth=columns*(width+20),boardHeight=94+rows*470,canvas=createCanvas(boardWidth,boardHeight),board=canvas.getContext("2d");
  board.fillStyle="#101b1c";board.fillRect(0,0,boardWidth,boardHeight);board.fillStyle="#e0ecdf";board.font="bold 20px sans-serif";board.fillText("V165 · Galerie réelle · largeur "+width+" px",24,30);
  board.font="13px sans-serif";board.fillText(entries.length+" entrées · "+newPaths.length+" nouveaux PNG · "+assetAccounting.inspectionOnlyEntries+" entrée(s) d’inspection",24,53);board.fillText("Canvas natif + DOM préparé ; ni navigateur, ni CSS, ni jeu sur téléphone.",24,75);
  nodes.get("specimen").cssWidth=nodes.get("contact-sheet").cssWidth=width;
  for(const [index,entry]of entries.entries()){
    change("sprite",entry.id);await flush();
    assert.match(nodes.get("inspection-status").textContent,/image chargée/);assert.equal(nodes.get("file-size").textContent,entry.dimensions.join(" × ")+" px");
    assert.ok(String(nodes.get("source-link").href).endsWith("/"+entry.path));assert.equal(nodes.get("projection").dataset.projection,entry.projection);
    const headingChecks=[];
    if(entry.projection==="three-quarter"){
      nodes.get("heading").value="180";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.match(nodes.get("heading-label").textContent,entry.mirrorSafe?/Miroir horizontal autorisé/:/Pose dessinée/);
      headingChecks.push({requested:180,label:nodes.get("heading-label").textContent,disabled:nodes.get("heading").disabled});
      nodes.get("heading").value="0";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      assert.equal(nodes.get("heading").disabled,!entry.mirrorSafe);
    }else{
      assert.equal(entry.projection,"topdown");assert.equal(nodes.get("projection").textContent,"Zénithale");assert.equal(nodes.get("heading").disabled,false);
      const before=createHash("sha256").update(nodes.get("specimen").raster.toBuffer("image/png")).digest("hex");
      nodes.get("heading").value="180";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
      const after=createHash("sha256").update(nodes.get("specimen").raster.toBuffer("image/png")).digest("hex");assert.notEqual(before,after);
      headingChecks.push({requested:180,label:nodes.get("heading-label").textContent,disabled:false,renderChanged:true});
      nodes.get("heading").value="0";nodes.get("heading").dispatchEvent(new Event("input"));await flush();
    }
    const coverage=nodes.get("view-coverage").textContent,runtimeUse=nodes.get("runtime-use").textContent,missionDestinations=[];
    if(entry.category==="prop"){
      assert.match(coverage,entry.subjectId==="prop_field_case"?/images V120 restent utilisées en mission/:/images V113 restent utilisées en mission/);
      assert.match(coverage,entry.subjectId==="prop_field_case"?/tant qu’il reste des soins/:/choix de récompense en attente/);
      assert.match(runtimeUse,/Objet interactif raccordé/);assert.equal(entry.projectionDefault,false);
      assert.equal(nodes.get("heading-label").textContent,"Pose dessinée · sud");
      assert.match(nodes.get("pose-caption").textContent,/État/);
    }else{
      assert.equal(entry.category,"enemy");assert.match(coverage,/Zénithale : fichier disponible/);assert.match(coverage,/Trois quarts : fichier disponible/);
      if(entry.projection==="three-quarter")assert.equal(nodes.get("heading-label").textContent,"Pose dessinée · "+(entry.facing==="west"?"ouest":"est"));
    }
    if(entry.displayOnly){
      assert.match(runtimeUse,/Galerie d’inspection/);assert.equal(nodes.get("pose-caption").textContent,"Modèle d’inspection");
      assert.equal(nodes.get("mission-destination").options.length,0,"An unimplemented collector has no invented playable route.");
      assert.equal(nodes.get("mission-destination").disabled,true);
      for(const id of ["mission-launch","world-launch"]){assert.equal(nodes.get(id).href,undefined);assert.equal(nodes.get(id).hidden,true);}
      assert.equal(ROSTER_BY_ID[entry.subjectId??entry.id],undefined,"Inspection-only Panther must remain outside the combat roster.");
    }else{
      assert.doesNotMatch(runtimeUse,/Galerie d’inspection|Vue historique conservée/);assert.ok(nodes.get("mission-destination").options.length);
      for(const option of nodes.get("mission-destination").options){
        change("mission-destination",option.value);
        const [kind,destination]=option.value.split(":"),link=nodes.get(kind==="world"?"world-launch":"mission-launch");
        assert.equal(link.hidden,false);assert.equal(link.getAttribute("aria-disabled"),"false");
        const url=new URL(link.href,pathToFileURL(root+"/prototype/galerie-individuels.html"));
        assert.equal(url.searchParams.get(kind==="world"?"monde":"contrat"),destination);assert.equal(url.searchParams.get("vue"),entry.projection);
        assert.equal(url.pathname,root+"/prototype/"+(kind==="world"?"expedition.html":"index.html"));
        missionDestinations.push({kind,destination,href:link.href,note:nodes.get("mission-presence").textContent});
      }
    }
    const x=(index%columns)*(width+20)+10,y=120+Math.floor(index/columns)*470;
    board.fillStyle="#d4e5db";board.font="14px sans-serif";board.fillText(entry.name??entry.id,x+4,y-8,width-8);board.drawImage(nodes.get("specimen").raster,x,y);
    results.push({id:entry.id,width,dimensions:entry.dimensions,path:entry.path,projection:entry.projection,facing:entry.facing,displayOnly:!!entry.displayOnly,
      requestedZoom:6,effectiveZoomLabel:nodes.get("zoom-label").textContent,headingChecks,coverage,runtimeUse,missionDestinations});
  }
  boards.push({width,boardDimensions:[boardWidth,boardHeight],filename:width===620?"gallery-oblique.png":"gallery-oblique-narrow.png",canvas});
}
assert.equal(results.length,entries.length*2);
const batchFilters=[];
for(const projection of ["topdown","three-quarter"]){
  change("view-filter",projection);await flush();const expected=entries.filter(entry=>entry.projection===projection).map(entry=>entry.id).sort();
  assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),expected);batchFilters.push({batch:"165",projection,selectedIds:expected});
}
change("view-filter","all");await flush();
const usedCategories=new Set(entries.map(entry=>entry.category)),emptyCategory=nodes.get("category").options.find(option=>option.value!=="all"&&!usedCategories.has(option.value));
const emptyFilter={tested:false};
if(emptyCategory){
  change("category",emptyCategory.value);await flush();assert.equal(nodes.get("sprite").options.length,0);assert.equal(nodes.get("source-link").href,undefined);assert.equal(nodes.get("projection").dataset.projection,"missing");
  Object.assign(emptyFilter,{tested:true,category:emptyCategory.value,clearsOldLink:true});
}
change("category","all");change("batch","all");await flush();
const sameSubjectSwitch=[];
for(const subject of new Set(entries.filter(entry=>entry.category==="enemy").map(entry=>entry.subjectId))){
  const overhead=individualSpriteForView(subject,"topdown"),oblique=individualSpriteForView(subject,"three-quarter");
  assert.ok(overhead&&oblique&&!overhead.displayOnly&&!oblique.displayOnly,"Both authored camera selections exist for "+subject);
  change("view-filter","topdown");change("sprite",overhead.id);await flush();change("view-filter","three-quarter");await flush();
  assert.equal(nodes.get("sprite").value,oblique.id);change("view-filter","topdown");await flush();assert.equal(nodes.get("sprite").value,overhead.id);
  sameSubjectSwitch.push({subjectId:subject,from:overhead.id,to:oblique.id,backTo:overhead.id});
}
const propStates=[];
for(const subject of ["prop_evolution_chest","prop_field_case"]){
  assert.equal(individualSpriteForView(subject,"topdown"),null);assert.equal(individualSpriteForView(subject,"three-quarter"),null);
  change("view-filter","three-quarter");
  for(const entry of entries.filter(e=>e.subjectId===subject)){
    change("sprite",entry.id);await flush();
    assert.equal(nodes.get("sprite").value,entry.id);assert.match(nodes.get("view-coverage").textContent,subject==="prop_field_case"?/V120/:/V113/);
    propStates.push({id:entry.id,propState:entry.propState,caption:nodes.get("pose-caption").textContent,legacyCatalogueAliasAdded:false});
  }
}
const historicalActors=[];
for(const subject of ["fr_lethe_cultist","fr_wy_pmc"]){
  if(!entries.some(e=>e.id===subject+"__topdown_revised"))continue;
  change("view-filter","topdown");change("sprite",subject);await flush();
  assert.match(nodes.get("runtime-use").textContent,/Vue historique conservée/);
  historicalActors.push({subjectId:subject,inspectable:true,label:nodes.get("runtime-use").textContent});
}
change("view-filter","topdown");change("sprite","fr_dd_cultist");await flush();
assert.doesNotMatch(nodes.get("runtime-use").textContent,/Vue historique conservée/);
const rangedCultistPreserved={id:"fr_dd_cultist",path:currentEntries.fr_dd_cultist.path,coverage:nodes.get("view-coverage").textContent};
const inspectionCases=[];
for(const entry of entries.filter(entry=>entry.displayOnly)){
  change("view-filter","all");change("batch","165");change("sprite",entry.id);await flush();
  assert.match(nodes.get("view-coverage").textContent,/Trois quarts : absente/);
  inspectionCases.push({id:entry.id,selectable:true,coverage:nodes.get("view-coverage").textContent,playableLinkPresent:false,rosterEntryPresent:false});
}
// Preserve the previously authored explicit west view when a new batch is added.
change("view-filter","three-quarter");change("batch","all");change("sprite","fr_f97_auriga_soldier__three_quarter_west");await flush();
assert.equal(nodes.get("sprite").value,"fr_f97_auriga_soldier__three_quarter_west");assert.equal(nodes.get("heading-label").textContent,"Pose dessinée · ouest");
change("category","enemy");await flush();assert.equal(nodes.get("sprite").value,"fr_f97_auriga_soldier__three_quarter_west");
change("category","all");change("view-filter","all");change("batch","165");await flush();
assert.deepEqual(nodes.get("sprite").options.map(option=>option.value).sort(),entries.map(entry=>entry.id).sort());
const catalog=nodes.get("catalog-count").textContent;assert.match(catalog,/entrées · \d+ fichiers · \d+ sujets/);
const out=root+"/docs/art/v165";mkdirSync(out,{recursive:true});for(const preview of boards)writeFileSync(out+"/"+preview.filename,preview.canvas.toBuffer("image/png"));
const previews=boards.map(({width,boardDimensions,filename})=>({width,boardDimensions,filename}));
const report={version:165,passed:true,method:"Actual galerie-individuels.mjs, declared DOM fixture, native Canvas and original local PNG decoding",
  scope:"Every selected V165 entry at620/350px, ready source, headings and controls, actor camera round trips, explicit prop states and retained historical actor inspection and distinct ranged cultist, preserved Auriga west selection and actual mission links",
  selectedIds:entries.map(entry=>entry.id),assetAccounting,catalog,results,batchFilters,emptyFilter,sameSubjectSwitch,propStates,historicalActors,rangedCultistPreserved,inspectionCases,inheritedAurigaWestPreserved:true,
  profileFixture:"Valid synthetic local profile with seven chapter victories; read-only storage fixture. No real profile accessed.",
  browserStatus:"NOT_RUN: these fixtures do not certify browser layout, CSS, HTTP, phone performance or gameplay.",previews,visualInspectionStatus:"Manual inspection is separate from this report."};
writeFileSync(out+"/gallery-dom-checks.json",JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify({version:165,passed:true,entries:entries.length,newPngs:newPaths.length,runtimeEntries:assetAccounting.runtimeEntries,inspectionOnlyEntries:assetAccounting.inspectionOnlyEntries,cases:results.length,roundTrips:sameSubjectSwitch.length,previews}));
