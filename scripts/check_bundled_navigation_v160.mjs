// Run with node --experimental-vm-modules, the standalone build directory,
// and optionally the web build root. This is not a browser or gameplay test.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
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
let html=readFileSync(artifact,'utf8');
const attrs={};
for(const id of ['mission-launch','world-launch']){
 const match=html.match(new RegExp('<a id="'+id+'" href="([^"]+)"'));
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
const tag='<script type="importmap">',start=html.indexOf(tag)+tag.length,end=html.indexOf('</script>',start);
assert.ok(start>=tag.length&&end>start);
const imports=JSON.parse(html.slice(start,end)).imports;
html=null;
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
const manifest=JSON.parse(readFileSync(root+'/data/individual-sprites-v160.json','utf8')),newBatchIds=manifest.entries.map(entry=>entry.id);
assert.equal(manifest.version,160);assert.ok(newBatchIds.length);
const history=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+'/'+path,'utf8')).entries);
assert.equal(history.length,211);assert.equal(Object.keys(registry).length,history.length+newBatchIds.length);
assert.equal(new Set(Object.values(registry).map(entry=>String(entry.src))).size,new Set([...history,...manifest.entries].map(entry=>entry.path)).size);
const generated=manifest.entries.filter(entry=>!entry.reuseOf),newPaths=[...new Set(generated.map(entry=>entry.path))];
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
  checks.push({spriteId:sprite.id,destination:route.id,filename,projection:url.searchParams.get('vue'),...(newBatchIds.includes(sprite.id)?{note:description.textContent}:{})});
 }
}
const newBatchDestinations=checks.filter(check=>newBatchIds.includes(check.spriteId)),runtimeIds=manifest.entries.filter(entry=>!entry.displayOnly).map(entry=>entry.id);
assert.ok(runtimeIds.every(id=>newBatchDestinations.some(check=>check.spriteId===id&&check.projection===registry[id].projection)));
assert.ok(unrouted.every(row=>newBatchIds.includes(row.spriteId)),'All historical catalogue entries keep their navigation.');
const baseReportPath='docs/art/v159/navigation-bundled.json',baseReport=JSON.parse(readFileSync(root+'/'+baseReportPath,'utf8'));
assert.equal(baseReport.catalogEntries,211);assert.equal(baseReport.destinationChecks,249);
const routeKey=row=>[row.spriteId,row.destination,row.filename,row.projection].join('|'),oldIds=new Set(history.map(entry=>entry.id)),oldChecks=checks.filter(row=>oldIds.has(row.spriteId));
assert.equal(oldChecks.length,249);assert.equal(checks.length,oldChecks.length+newBatchDestinations.length);
assert.deepEqual(oldChecks.map(routeKey).sort(),baseReport.checks.map(routeKey).sort(),'Every historical destination and projection parameter remains unchanged.');
const bundledNavigationSha256=createHash('sha256').update(sources.get('survivor/individual-sprite-missions-v151.mjs')).digest('hex');
const appearance=[];
for(const item of manifest.entries){
 const entry=registry[item.id],presence=spriteMissionPresence(entry),subjectId=item.subjectId??item.id;
 if(item.displayOnly){assert.equal(presence.routes.length,0);appearance.push({id:item.id,subjectId,inspectionOnly:true,routes:[]});continue;}
 assert.equal(presence.routes.length,1);const route=presence.routes[0];assert.equal(route.id,'mission_salvage');
 if(subjectId==='fr_colonial_agent'){assert.equal(route.from,45);assert.equal(route.role,'faction_squad');}
 else if(subjectId==='fr_rhino_neca_2020'){assert.equal(route.from,300);assert.equal(route.role,'archive_pool');}
 else assert.fail('Declare the actual appearance condition for this new V160 subject: '+subjectId);
 appearance.push({id:item.id,subjectId,inspectionOnly:false,routes:JSON.parse(JSON.stringify(presence.routes))});
}
const fixtures=[
 {name:'new_profile',wins:[],grants:[],allowed:false},
 {name:'one_chapter_win',wins:['F86'],grants:[],allowed:false},
 {name:'two_distinct_chapter_wins',wins:['F86','F79'],grants:[],allowed:true},
 {name:'historical_archive_permission',wins:[],grants:['mode:archives'],allowed:true}
],gateChecks=[];
for(const fixture of fixtures){
 profile={progression:{grants:fixture.grants.slice(),wins:fixture.wins.slice(),colonialWins:[]},unlocks:[]};const profileBefore=JSON.stringify(profile),states=[];
 for(const item of manifest.entries){
  panel.show(registry[item.id]);panel.refresh();
  if(item.displayOnly){
   assert.equal(select.options.length,0);assert.equal(select.disabled,true);assert.equal(missionLink.href,undefined);assert.equal(worldLink.href,undefined);
   states.push({id:item.id,inspectionOnly:true,linksRemoved:true});continue;
  }
  assert.equal(select.options.length,1);assert.equal(select.value,'mission:mission_salvage');assert.equal(missionLink.hidden,false);assert.equal(worldLink.hidden,true);
  assert.equal(missionLink.getAttribute('aria-disabled'),String(!fixture.allowed));const click=new Event('click',{cancelable:true});missionLink.dispatchEvent(click);
  assert.equal(click.defaultPrevented,!fixture.allowed);
  if(fixture.allowed){
   const url=new URL(missionLink.href,'file://'+artifact);assert.equal(url.pathname,buildDir+'/Aliens-Survivor.html');assert.equal(url.searchParams.get('contrat'),'mission_salvage');
   assert.equal(url.searchParams.get('vue'),registry[item.id].projection);
  }else{assert.equal(missionLink.href,undefined);assert.equal(status.textContent,'Gagner une Survie dans deux chapitres différents pour débloquer les Archives.');}
  states.push({id:item.id,inspectionOnly:false,allowed:fixture.allowed,linkRemoved:!fixture.allowed,clickPrevented:click.defaultPrevented,projection:registry[item.id].projection,status:status.textContent,note:description.textContent});
 }
 assert.equal(JSON.stringify(profile),profileBefore,'The access panel never changes the profile.');gateChecks.push({profile:fixture.name,states});
}
const result={version:160,passed:true,assetAccounting,newBatchDestinations,inspectionOnlyWithoutDestinations:unrouted,artifact:'Aliens-Survivor-Individuels.html',standalonePagesPresent:standaloneFiles.length,
 method:'Read generated HTML/import map, execute actual bundled navigation and registry modules with a declared DOM fixture, resolve each emitted link, compare249 historical destinations to V159, and test four Archives access profiles. Inspection entries never receive a fabricated mission link.',
 anchors:attrs,webNavigation,bundledNavigationSha256,historicalReport:baseReportPath,historicalNavigationModuleUnchanged:bundledNavigationSha256===baseReport.bundledNavigationSha256,
 catalogEntries:Object.keys(registry).length,destinationChecks:checks.length,historicalDestinationChecks:oldChecks.length,historicalDestinationsUnchanged:true,
 appearance,gateChecks,allDestinationFilesExist:true,selectedCameraRetained:true,lockedArchiveLinkRemoved:true,
 profileFixture:'Read-only synthetic profiles with zero/one/two distinct chapter wins or retained legacy Archives permission. No real save accessed.',browserValidated:false,checks};
const out=root+'/docs/art/v160';mkdirSync(out,{recursive:true});writeFileSync(out+'/navigation-bundled.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({version:160,passed:true,catalogEntries:result.catalogEntries,destinationChecks:checks.length,historicalDestinationChecks:oldChecks.length,newBatchDestinations:newBatchDestinations.length,unroutedInspectionEntries:unrouted.length,gateProfiles:gateChecks.length,browserValidated:false}));
