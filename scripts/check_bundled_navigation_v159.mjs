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
const manifest=JSON.parse(readFileSync(root+'/data/individual-sprites-v159.json','utf8')),newBatchIds=manifest.entries.map(e=>e.id);
const history=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+'/'+path,'utf8')).entries);
assert.equal(history.length,209);assert.equal(Object.keys(registry).length,history.length+newBatchIds.length);
assert.equal(Object.keys(registry).length,211);
assert.equal(new Set(Object.values(registry).map(entry=>String(entry.src))).size,new Set([...history,...manifest.entries].map(entry=>entry.path)).size);
const subject='fr_f97_auriga_soldier',dorsalId=subject+'__topdown_v159',westId=subject+'__three_quarter_west',eastId=subject+'__three_quarter_east';
assert.deepEqual(newBatchIds.slice().sort(),[dorsalId,westId].sort());
const generated=manifest.entries.filter(entry=>!entry.reuseOf),reused=manifest.entries.filter(entry=>entry.reuseOf);
assert.equal(generated.length,2);assert.equal(reused.length,0);
for(const item of manifest.entries)assert.equal(createHash('sha256').update(readFileSync(root+'/'+item.path)).digest('hex'),item.sha256);
assert.equal(registry[westId].facing,'west');assert.equal(registry[westId].projectionDefault,false);assert.equal(registry[westId].mirrorSafe,false);
assert.equal(registry[westId].runtimeUse,'authored_character_direction');
const assetAccounting={catalogEntriesAdded:newBatchIds.length,newPngs:generated.length,sameBatchAliases:0,historicalReuses:0,distinctCatalogFiles:new Set(Object.values(registry).map(entry=>String(entry.src))).size,newPaths:generated.map(item=>item.path)};
for(const id of newBatchIds){assert.ok(registry[id],id);assert.ok(['topdown','three-quarter'].includes(registry[id].projection));assert.ok(spriteMissionPresence(registry[id]).routes.length>0,id+' has a real destination');}
const select=new Select(),description=new Element(),status=new Element(),missionLink=new Element(attrs['mission-launch']),worldLink=new Element(attrs['world-launch']);
const allowed={progression:{grants:[],wins:['F86','F79','F92','F97','P12','C17','F24'],colonialWins:['F86','F79','F92','F97','P12','C17','F24']},unlocks:[]};let profile=allowed;
const panel=bindSpriteMissionAccess({select,description,status,missionLink,worldLink,getProfile:()=>profile});
const checks=[];
for(const sprite of Object.values(registry)){
 panel.show(sprite);
 for(const route of spriteMissionPresence(sprite).routes){
  select.value=route.kind+':'+route.id;select.dispatchEvent(new Event('change'));
  const link=route.kind==='world'?worldLink:missionLink;
  assert.equal(link.hidden,false);assert.equal(link.getAttribute('aria-disabled'),'false');
  const url=new URL(link.href,'file://'+artifact);
  const filename=route.kind==='world'?'Aliens-Survivor-Expeditions.html':'Aliens-Survivor.html';
  assert.equal(url.pathname,buildDir+'/'+filename);assert.ok(existsSync(url));
  assert.equal(url.searchParams.get(route.kind==='world'?'monde':'contrat'),route.id);
  assert.equal(url.searchParams.get('vue'),sprite.projection==='topdown'?'topdown':'three-quarter');
  checks.push({spriteId:sprite.id,destination:route.id,filename,projection:url.searchParams.get('vue'),...(newBatchIds.includes(sprite.id)?{note:description.textContent}:{})});
 }
}
const newBatchDestinations=checks.filter(check=>newBatchIds.includes(check.spriteId));
assert.ok(newBatchIds.every(id=>newBatchDestinations.some(check=>check.spriteId===id&&check.projection===registry[id].projection)));
const baseReportPath='docs/art/v158/navigation-bundled.json',baseReport=JSON.parse(readFileSync(root+'/'+baseReportPath,'utf8'));
assert.equal(baseReport.catalogEntries,209);assert.equal(baseReport.destinationChecks,247);
const routeKey=row=>[row.spriteId,row.destination,row.filename,row.projection].join('|');
const oldIds=new Set(history.map(item=>item.id)),oldChecks=checks.filter(row=>oldIds.has(row.spriteId));
assert.equal(oldChecks.length,247);assert.equal(checks.length,249);assert.equal(newBatchDestinations.length,2);
assert.deepEqual(oldChecks.map(routeKey).sort(),baseReport.checks.map(routeKey).sort(),'All historical destinations and projection parameters must remain unchanged from V158.');
const bundledNavigationSha256=createHash('sha256').update(sources.get('survivor/individual-sprite-missions-v151.mjs')).digest('hex');
assert.equal(bundledNavigationSha256,baseReport.bundledNavigationSha256,'Bundled navigation code retains the V158 destinations and gate adapter.');
const historicalAccess=manifest.entries.filter(item=>item.supersedesView).map(item=>{
 assert.ok(registry[item.supersedesView],'Historical sprite remains in the bundled registry.');
 assert.ok(oldChecks.some(row=>row.spriteId===item.supersedesView),'Historical sprite retains its destination.');
 return {historicalId:item.supersedesView,activeId:item.id,historicalRoutePreserved:true};
});
// Compare the actual route metadata and rendered access states for both new
// views with the historical Auriga identity, including the two-victory gate.
const historicalPresence=spriteMissionPresence(registry[subject]);
assert.equal(historicalPresence.routes.length,1);assert.equal(historicalPresence.routes[0].id,'mission_salvage');
assert.equal(historicalPresence.routes[0].from,300);assert.equal(historicalPresence.routes[0].role,'archive_pool');
const aurigaIds=[subject,eastId,...newBatchIds];
for(const id of aurigaIds)assert.deepEqual(spriteMissionPresence(registry[id]).routes,historicalPresence.routes,'Camera and facing do not change appearance timing or routes.');
const fixtures=[
 {name:'new_profile',wins:[],grants:[],allowed:false},
 {name:'one_chapter_win',wins:['F86'],grants:[],allowed:false},
 {name:'two_distinct_chapter_wins',wins:['F86','F79'],grants:[],allowed:true},
 {name:'historical_archive_permission',wins:[],grants:['mode:archives'],allowed:true}
],gateChecks=[];
for(const fixture of fixtures){
 profile={progression:{grants:fixture.grants.slice(),wins:fixture.wins.slice(),colonialWins:[]},unlocks:[]};
 const profileBefore=JSON.stringify(profile),states=[];
 for(const id of aurigaIds){
  panel.show(registry[id]);panel.refresh();
  assert.equal(select.options.length,1);assert.equal(select.value,'mission:mission_salvage');
  assert.equal(missionLink.hidden,false);assert.equal(worldLink.hidden,true);
  assert.equal(missionLink.getAttribute('aria-disabled'),String(!fixture.allowed));
  const click=new Event('click',{cancelable:true});missionLink.dispatchEvent(click);
  assert.equal(click.defaultPrevented,!fixture.allowed);
  if(fixture.allowed){
   const url=new URL(missionLink.href,'file://'+artifact);
   assert.equal(url.pathname,buildDir+'/Aliens-Survivor.html');assert.equal(url.searchParams.get('contrat'),'mission_salvage');
   assert.equal(url.searchParams.get('vue'),registry[id].projection);
  }else{
   assert.equal(missionLink.href,undefined);
   assert.equal(status.textContent,'Gagner une Survie dans deux chapitres différents pour débloquer les Archives.');
  }
  states.push({id,allowed:fixture.allowed,linkRemoved:!fixture.allowed,clickPrevented:click.defaultPrevented,projection:registry[id].projection,status:status.textContent,note:description.textContent});
 }
 assert.equal(JSON.stringify(profile),profileBefore,'The navigation fixture must not mutate progression.');
 assert.equal(new Set(states.map(row=>row.status)).size,1,'All Auriga views keep the same access state.');
 gateChecks.push({fixture:fixture.name,states});
}
const result={version:159,passed:true,assetAccounting,newBatchDestinations,artifact:'Aliens-Survivor-Individuels.html',standalonePagesPresent:standaloneFiles.length,method:'Read generated HTML anchors and import map, execute the actual bundled navigation module in vm.SourceTextModule with a minimal DOM interface, then resolve each emitted link against the generated file. Optional web check resolves its actual static anchors. Compare every historical destination and the bundled navigation module hash with the retained V158 navigation report. Test the actual Archives gate for both new Auriga views and both historical views.',anchors:attrs,webNavigation,bundledNavigationSha256,historicalReport:baseReportPath,historicalNavigationModuleUnchanged:true,catalogEntries:Object.keys(registry).length,destinationChecks:checks.length,historicalDestinationChecks:oldChecks.length,historicalDestinationsUnchanged:true,historicalAccess,aurigaAppearance:{subjectId:subject,routes:JSON.parse(JSON.stringify(historicalPresence.routes)),allFourViewsAgree:true},gateChecks,allDestinationFilesExist:true,selectedCameraRetained:true,lockedArchiveLinkRemoved:true,profileFixture:'Read-only synthetic profiles: zero wins, one chapter win, two distinct chapter wins, or retained legacy Archives permission. No real save accessed.',browserValidated:false,checks};
const out=root+'/docs/art/v159';mkdirSync(out,{recursive:true});writeFileSync(out+'/navigation-bundled.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({passed:true,catalogEntries:result.catalogEntries,newPngs:generated.length,sameBatchAliases:0,destinationChecks:result.destinationChecks,historicalDestinationChecks:oldChecks.length,historicalDestinationsUnchanged:true,newBatchDestinationChecks:newBatchDestinations.length,gateFixtures:gateChecks.length,anchors:attrs,webAnchors:webNavigation?.anchors,browserValidated:false}));
