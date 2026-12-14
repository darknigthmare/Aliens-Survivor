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
const registry=modules.get('survivor/individual-sprite-registry-current.mjs').namespace.INDIVIDUAL_SPRITES;
const manifest=JSON.parse(readFileSync(root+'/data/individual-sprites-v158.json','utf8')),newBatchIds=manifest.entries.map(e=>e.id);
const history=manifest.historicalManifests.flatMap(path=>JSON.parse(readFileSync(root+'/'+path,'utf8')).entries);
assert.equal(history.length,205);assert.equal(Object.keys(registry).length,history.length+newBatchIds.length);
assert.equal(new Set(Object.values(registry).map(entry=>String(entry.src))).size,new Set([...history,...manifest.entries].map(entry=>entry.path)).size);
assert.equal(newBatchIds.length,4);assert.ok(newBatchIds.includes('fr_f97_auriga_soldier__three_quarter_east'));
const generated=manifest.entries.filter(entry=>!entry.reuseOf),reused=manifest.entries.filter(entry=>entry.reuseOf);
assert.equal(generated.length,newBatchIds.length-1,'Call alias must not add another PNG.');assert.equal(reused.length,1);
const reuse=reused[0],reuseSource=manifest.entries.find(entry=>entry.id===reuse.reuseOf);
assert.equal(reuse.subjectId,'fr_call_copy');assert.equal(reuseSource?.subjectId,'annalee_call');
assert.equal(reuse.path,reuseSource.path);assert.equal(reuse.sha256,reuseSource.sha256);
assert.equal(String(registry[reuse.id].src),String(registry[reuse.reuseOf].src),'Playable Call and hostile alias must share exactly one PNG.');
assert.equal(createHash('sha256').update(readFileSync(root+'/'+reuse.path)).digest('hex'),reuse.sha256);
const assetAccounting={catalogEntriesAdded:newBatchIds.length,newPngs:generated.length,sameBatchAliases:1,historicalReuses:0,distinctCatalogFiles:new Set(Object.values(registry).map(entry=>String(entry.src))).size,reuse:{id:reuse.id,reuseOf:reuse.reuseOf,path:reuse.path,sha256:reuse.sha256}};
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
profile={progression:{grants:[],wins:[],colonialWins:[]},unlocks:[]};
panel.show(registry.fr_fte_pathogen_brute__three_quarter_east);
assert.equal(missionLink.href,undefined);assert.equal(missionLink.getAttribute('aria-disabled'),'true');
const newBatchDestinations=checks.filter(check=>newBatchIds.includes(check.spriteId));
assert.ok(newBatchIds.every(id=>newBatchDestinations.some(check=>check.spriteId===id&&check.projection===registry[id].projection)));
const baseReport=JSON.parse(readFileSync(root+'/docs/art/v157/build-validation.json','utf8')).bundledMissionNavigation;
const routeKey=row=>[row.spriteId,row.destination,row.filename,row.projection].join('|');
const oldIds=new Set(history.map(entry=>entry.id)),oldChecks=checks.filter(row=>oldIds.has(row.spriteId));
assert.deepEqual(oldChecks.map(routeKey).sort(),baseReport.checks.map(routeKey).sort(),'All historical destinations and projection parameters must remain unchanged from V157.');
const historicalAccess=manifest.entries.filter(entry=>entry.supersedesView).map(entry=>{
 assert.ok(registry[entry.supersedesView],'Historical sprite remains in the bundled registry.');
 assert.ok(oldChecks.some(row=>row.spriteId===entry.supersedesView),'Historical sprite retains its destination.');
 return {historicalId:entry.supersedesView,activeId:entry.id,historicalRoutePreserved:true};
});
const result={version:158,passed:true,assetAccounting,newBatchDestinations,artifact:'Aliens-Survivor-Individuels.html',standalonePagesPresent:standaloneFiles.length,method:'Read generated HTML anchors and import map, execute the actual bundled navigation module in vm.SourceTextModule with a minimal DOM interface, then resolve each emitted link against the generated file. Optional web check resolves its actual static anchors. Compare every historical destination with the retained V157 navigation report.',anchors:attrs,webNavigation,bundledNavigationSha256:createHash('sha256').update(sources.get('survivor/individual-sprite-missions-v151.mjs')).digest('hex'),catalogEntries:Object.keys(registry).length,destinationChecks:checks.length,historicalDestinationChecks:oldChecks.length,historicalDestinationsUnchanged:true,historicalAccess,allDestinationFilesExist:true,selectedCameraRetained:true,lockedArchiveLinkRemoved:true,browserValidated:false,checks};
const out=root+'/docs/art/v158';mkdirSync(out,{recursive:true});writeFileSync(out+'/navigation-bundled.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({passed:true,catalogEntries:result.catalogEntries,newPngs:generated.length,sameBatchAliases:1,destinationChecks:result.destinationChecks,historicalDestinationsUnchanged:true,newBatchDestinationChecks:newBatchDestinations.length,anchors:attrs,webAnchors:webNavigation?.anchors,browserValidated:false}));
