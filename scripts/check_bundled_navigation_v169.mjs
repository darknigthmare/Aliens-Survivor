// Run with node --experimental-vm-modules, the standalone build directory,
// and optionally the web build root. This is not a browser or gameplay test.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync,openSync,readSync,closeSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
let buildArgument=null,webArgument=null;
const args=process.argv.slice(2);
for(let index=0;index<args.length;index++){
 const value=args[index];
 if(value==='--build-dir'){assert.ok(args[index+1]&&!args[index+1].startsWith('--'));buildArgument=args[++index];}
 else if(value==='--web-dir'){assert.ok(args[index+1]&&!args[index+1].startsWith('--'));webArgument=args[++index];}
 else if(!value.startsWith('--')&&!buildArgument)buildArgument=value;
 else if(!value.startsWith('--')&&!webArgument)webArgument=value;
 else assert.fail('Unexpected argument: '+value);
}
assert.ok(buildArgument,'Pass --build-dir with the directory containing all six generated standalone pages.');
const buildDir=resolve(buildArgument);
const standaloneFiles=['Aliens-Survivor-Accueil.html','Aliens-Survivor-Marine.html','Aliens-Survivor-Creatures.html','Aliens-Survivor-Individuels.html','Aliens-Survivor.html','Aliens-Survivor-Expeditions.html'];
for(const filename of standaloneFiles)assert.ok(existsSync(buildDir+'/'+filename),filename+' must exist.');
const artifact=buildDir+'/Aliens-Survivor-Individuels.html';
// The embedded PNG table can exceed hundreds of MB. Navigation needs only
// two small anchors and the module import map, not a decoded copy of that table.
const extractedSections=[];
function markerPosition(fd,marker,start=0){
 const needle=Buffer.from(marker),chunk=Buffer.alloc(1024*1024);let position=start,carry=Buffer.alloc(0);
 while(true){
  const count=readSync(fd,chunk,0,chunk.length,position);if(!count)assert.fail('Missing standalone marker: '+marker);
  const window=Buffer.concat([carry,chunk.subarray(0,count)]),index=window.indexOf(needle);
  if(index>=0)return position-carry.length+index;
  carry=Buffer.from(window.subarray(Math.max(0,window.length-needle.length+1)));position+=count;
 }
}
function sectionBetween(filename,opening,closing){
 const fd=openSync(filename,'r');
 try{
  const start=markerPosition(fd,opening)+Buffer.byteLength(opening),end=markerPosition(fd,closing,start),length=end-start;
  assert.ok(length>0&&length<128*1024*1024,'The requested navigation section must have bounded size');
  const bytes=Buffer.alloc(length);let offset=0;
  while(offset<length){const count=readSync(fd,bytes,offset,length-offset,start+offset);assert.ok(count);offset+=count;}
  extractedSections.push({opening,bytes:length});return bytes.toString('utf8');
 }finally{closeSync(fd);}
}
const attrs={};
for(const id of ['mission-launch','world-launch']){
 const match=sectionBetween(artifact,'<a id="'+id+'"','>').match(/\bhref="([^"]+)"/);
 assert.ok(match,id+' must exist in the actual standalone HTML');attrs[id]=match[1];
}
assert.equal(attrs['mission-launch'],'./Aliens-Survivor.html');
assert.equal(attrs['world-launch'],'./Aliens-Survivor-Expeditions.html');
let webNavigation=null;
if(webArgument){
 const webRoot=resolve(webArgument),webPage=webRoot+'/prototype/galerie-individuels.html',webHtml=readFileSync(webPage,'utf8'),webAnchors={};
 for(const [id,target] of [['mission-launch','index.html'],['world-launch','expedition.html']]){
  const match=webHtml.match(new RegExp('<a id="'+id+'" href="([^"]+)"'));
  assert.ok(match,id+' must exist in the actual web HTML');assert.equal(match[1],'./'+target);
  const url=new URL(match[1],'file://'+webPage);assert.equal(url.pathname,webRoot+'/prototype/'+target);assert.ok(existsSync(url));webAnchors[id]=match[1];
 }
 webNavigation={artifact:'prototype/galerie-individuels.html',anchors:webAnchors,destinationFilesExist:true,scope:'Static web anchor resolution only; bundled runtime navigation is exercised below.'};
}
const imports=JSON.parse(sectionBetween(artifact,'<script type="importmap">','</script>')).imports;
class Element extends EventTarget{
 constructor(href){super();this.attrs={};this.hidden=false;this.textContent='';if(href)this.attrs.href=href;}
 getAttribute(k){return this.attrs[k]??null;}setAttribute(k,v){this.attrs[k]=v;}removeAttribute(k){delete this.attrs[k];}
 get href(){return this.attrs.href;}set href(v){this.attrs.href=v;}
}
class Select extends Element{
 constructor(){super();this.options=[];this.value='';}
 replaceChildren(){this.options=[];this.value='';}
 add(o){this.options.push(o);if(this.options.length===1)this.value=o.value;}
}
const context=vm.createContext({URL,URLSearchParams,console,Option:class{constructor(text,value){this.text=text;this.value=value;}},survivorAssetURL:path=>'embedded-asset:'+path});
const modules=new Map(),sources=new Map();
for(const [id,url] of Object.entries(imports)){
 assert.ok(url.startsWith('data:text/javascript;base64,'));
 const source=Buffer.from(url.slice(url.indexOf(',')+1),'base64').toString('utf8');sources.set(id,source);
 modules.set(id,new vm.SourceTextModule(source,{context,identifier:id}));
}
const entry=modules.get('survivor/individual-sprite-missions-v151.mjs');assert.ok(entry);
await entry.link(specifier=>{assert.ok(modules.has(specifier),specifier);return modules.get(specifier);});
await entry.evaluate();
const {bindSpriteMissionAccess,spriteMissionPresence}=entry.namespace;
const registryModule=modules.get('survivor/individual-sprite-registry-current.mjs');assert.ok(registryModule);
if(registryModule.status==='unlinked')await registryModule.link(specifier=>{assert.ok(modules.has(specifier),specifier);return modules.get(specifier);});
if(registryModule.status==='linked')await registryModule.evaluate();
const registry=registryModule.namespace.INDIVIDUAL_SPRITES;
const manifest=JSON.parse(readFileSync(root+'/data/individual-sprites-v169.json','utf8')),newBatchIds=manifest.entries.map(entry=>entry.id);
const expectedIds=['sergeant_apone','arch_synth_2122','pnj_colon_survivant'].flatMap(subject=>['east','west'].map(side=>subject+'__three_quarter_'+side)).concat('fr_mantis_neca_2016__three_quarter_west');
assert.equal(manifest.version,169);assert.equal(manifest.batchState,'complete');
assert.deepEqual([...newBatchIds].sort(),expectedIds.sort());
const runtimeFields=['id','name','category','path','anchor','facing','projection','widthFactor','drawWidth','offset','displayOnly','sourceWork','sourceUrls','visualStatus','limitations','reuseOf','runtimeUse','subjectId','cameraElevation','cameraElevationReference','mirrorSafe','directionCoverage','pose','dimensions','alphaBounds32','projectionDefault','heroWeaponId','weaponPresentation','muzzleUV','barrelAngle','toolTipUV'];
const metadataChecks=[];
for(const item of manifest.entries){
 assert.ok(registry[item.id],item.id+' must be present in the actual bundled registry.');
 const {src,...actual}=JSON.parse(JSON.stringify(registry[item.id]));
 const expected=Object.fromEntries(runtimeFields.filter(field=>Object.hasOwn(item,field)).map(field=>[field,item[field]]));
 assert.equal(src,'embedded-asset:'+item.path);
 assert.deepEqual(actual,expected,item.id+' retains every declared runtime metadata field.');
 metadataChecks.push({id:item.id,path:item.path,fields:Object.keys(expected),metadataSha256:createHash('sha256').update(JSON.stringify(expected)).digest('hex')});
}
const history=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+'/'+path,'utf8')).entries);
const baseReportPath='docs/art/v168/navigation-bundled.json',baseReport=JSON.parse(readFileSync(root+'/'+baseReportPath,'utf8'));
assert.equal(baseReport.version,168);assert.equal(baseReport.passed,true);
assert.equal(history.length,baseReport.catalogEntries);assert.equal(Object.keys(registry).length,history.length+newBatchIds.length);
assert.equal(new Set(Object.values(registry).map(entry=>String(entry.src))).size,new Set([...history,...manifest.entries].map(entry=>entry.path)).size);
const generated=manifest.entries.filter(entry=>!entry.reuseOf),newPaths=[...new Set(generated.map(entry=>entry.path))];
assert.equal(generated.length,expectedIds.length);assert.equal(newPaths.length,expectedIds.length);
for(const entry of manifest.entries)assert.equal(createHash('sha256').update(readFileSync(root+'/'+entry.path)).digest('hex'),entry.sha256);
const assetAccounting={catalogEntriesAdded:newBatchIds.length,newUniquePngs:newPaths.length,aliasEntries:manifest.entries.filter(entry=>entry.reuseOf).length,
 runtimeEntries:manifest.entries.filter(entry=>!entry.displayOnly).length,inspectionOnlyEntries:manifest.entries.filter(entry=>entry.displayOnly).length,
 distinctCatalogFiles:new Set(Object.values(registry).map(entry=>String(entry.src))).size,newPaths};
const select=new Select(),description=new Element(),status=new Element(),missionLink=new Element(attrs['mission-launch']),worldLink=new Element(attrs['world-launch']);
const allowed={progression:{grants:[],wins:['F86','F79','F92','F97','P12','C17','F24'],colonialWins:['F86','F79','F92','F97','P12','C17','F24']},unlocks:[]};let profile=allowed;
const panel=bindSpriteMissionAccess({select,description,status,missionLink,worldLink,getProfile:()=>profile});
const checks=[],unrouted=[];
for(const sprite of Object.values(registry)){
 panel.show(sprite);const presence=spriteMissionPresence(sprite);
 if(!presence.routes.length){
  assert.equal(sprite.displayOnly,true,'An unrouted new subject must remain inspection-only.');
  assert.equal(select.options.length,0);assert.equal(select.disabled,true);
  for(const link of [missionLink,worldLink]){assert.equal(link.hidden,true);assert.equal(link.href,undefined);}
  unrouted.push({spriteId:sprite.id,subjectId:sprite.subjectId??sprite.id,artUse:presence.artUse,reason:presence.note,linksRemoved:true});
 }
 for(const route of presence.routes){
  select.value=route.kind+':'+route.id;select.dispatchEvent(new Event('change'));
  const link=route.kind==='world'?worldLink:missionLink;
  assert.equal(link.hidden,false);assert.equal(link.getAttribute('aria-disabled'),'false');
  const url=new URL(link.href,'file://'+artifact),filename=route.kind==='world'?'Aliens-Survivor-Expeditions.html':'Aliens-Survivor.html';
  assert.equal(url.pathname,buildDir+'/'+filename);assert.ok(existsSync(url));
  assert.equal(url.searchParams.get(route.kind==='world'?'monde':'contrat'),route.id);assert.equal(url.searchParams.get('vue'),sprite.projection==='topdown'?'topdown':'three-quarter');
  if(route.campaign)assert.equal(url.searchParams.get('campagne'),'1','Campaign scenery must launch the campaign.');
  checks.push({spriteId:sprite.id,destination:route.id,filename,projection:url.searchParams.get('vue'),...(newBatchIds.includes(sprite.id)?{note:description.textContent}:{})});
 }
}
const newBatchDestinations=checks.filter(check=>newBatchIds.includes(check.spriteId)),runtimeIds=manifest.entries.filter(entry=>!entry.displayOnly).map(entry=>entry.id);
assert.ok(runtimeIds.every(id=>newBatchDestinations.some(check=>check.spriteId===id&&check.projection===registry[id].projection)));



assert.deepEqual(unrouted,baseReport.inspectionOnlyWithoutDestinations,'Inspection-only Panther keeps no playable link.');
const routeKey=row=>[row.spriteId,row.destination,row.filename,row.projection].join('|'),oldIds=new Set(history.map(entry=>entry.id)),oldChecks=checks.filter(row=>oldIds.has(row.spriteId));
assert.equal(oldChecks.length,baseReport.destinationChecks);assert.equal(checks.length,oldChecks.length+newBatchDestinations.length);
assert.deepEqual(oldChecks.map(routeKey).sort(),baseReport.checks.map(routeKey).sort(),'Every historical destination and projection parameter remains unchanged.');
const bundledNavigationSha256=createHash('sha256').update(sources.get('survivor/individual-sprite-missions-v151.mjs')).digest('hex');
const appearance=[];
for(const item of manifest.entries){
 const entry=registry[item.id],presence=spriteMissionPresence(entry),subjectId=item.subjectId;
 const base=registry[subjectId];assert.ok(base&&base.id!==entry.id,"An existing identity has a historical primary entry.");
 const priorPresence=spriteMissionPresence(base);
 assert.deepEqual(JSON.parse(JSON.stringify(presence.routes)),JSON.parse(JSON.stringify(priorPresence.routes)),"Complementary view keeps all original mission routes for "+subjectId);
 assert.ok(presence.routes.length);
 if(entry.category==='hero'){
  assert.equal(entry.runtimeUse,'authored_hero_loadout');
  assert.ok(['sergeant_apone','arch_synth_2122'].includes(subjectId));
  assert.equal(entry.heroWeaponId,subjectId==='sergeant_apone'?'weapon_m41a':'weapon_cattle_prod');
  assert.equal(entry.weaponPresentation,subjectId==='sergeant_apone'?'baked':'baked_melee');
 }else if(entry.category==='npc'){
  assert.equal(subjectId,'pnj_colon_survivant');
  assert.deepEqual([...presence.routes.map(route=>route.id)],['mission_extract','mission_salvage']);
 }else{
  assert.equal(entry.category,'enemy');
  assert.equal(subjectId,'fr_mantis_neca_2016');
  assert.equal(entry.cameraElevation,null);
  assert.deepEqual([...presence.routes.map(route=>route.id)],['mission_salvage']);
 }
 if(entry.facing==='west')assert.equal(entry.projectionDefault,false);
 panel.show(entry);panel.refresh();
 for(const route of presence.routes){
  select.value=route.kind+":"+route.id;select.dispatchEvent(new Event("change"));
  const url=new URL(missionLink.href,"file://"+artifact);
  assert.equal(url.searchParams.get("vue"),entry.projection);assert.equal(url.searchParams.get("contrat"),route.id);
 }
 appearance.push({id:item.id,subjectId,category:entry.category,routes:JSON.parse(JSON.stringify(presence.routes)),historicalPrimaryEntry:base.id,unchangedFromHistoricalIdentity:true});
}
const result={version:169,passed:true,assetAccounting,newBatchDestinations,metadataChecks,inspectionOnlyWithoutDestinations:unrouted,
 artifact:'Aliens-Survivor-Individuels.html',standalonePagesPresent:standaloneFiles.length,
 standaloneReadStrategy:{fullHtmlDecoded:false,scanChunkBytes:1024*1024,artifactBytes:statSync(artifact).size,extractedSections,totalDecodedSectionBytes:extractedSections.reduce((sum,row)=>sum+row.bytes,0)},
 method:'Execute the actual generated navigation and registry modules with a declared DOM fixture; compare every V168 historical destination/projection key and verify unchanged routes for Apone, the ship synthetic, the surviving colonist and Mantis; no gameplay identity or mission is added.',
 anchors:attrs,webNavigation,bundledNavigationSha256,historicalReport:baseReportPath,
 historicalNavigationModuleUnchanged:bundledNavigationSha256===baseReport.bundledNavigationSha256,
 catalogEntries:Object.keys(registry).length,destinationChecks:checks.length,historicalDestinationChecks:oldChecks.length,
 historicalDestinationsUnchanged:true,appearance,allDestinationFilesExist:true,selectedCameraRetained:true,
 inheritedRouteParametersRetained:true,profileFixture:'Read-only synthetic profile with all chapters accessible. No real save accessed.',
 browserValidated:false,checks};
assert.equal(result.destinationChecks,baseReport.destinationChecks+newBatchDestinations.length);assert.equal(newBatchDestinations.length,manifest.entries.reduce((sum,e)=>sum+spriteMissionPresence(registry[e.id]).routes.length,0));
const out=root+'/docs/art/v169';mkdirSync(out,{recursive:true});writeFileSync(out+'/navigation-bundled.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({version:169,passed:true,catalogEntries:result.catalogEntries,destinationChecks:checks.length,historicalDestinationChecks:oldChecks.length,newBatchDestinations:newBatchDestinations.length,unroutedInspectionEntries:unrouted.length,browserValidated:false}));
