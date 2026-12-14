// Run with node --experimental-vm-modules and the standalone build directory.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)).replace(/\/$/,'');
assert.ok(process.argv[2],'Pass the directory containing all six generated standalone pages.');
const buildDir=resolve(process.argv[2]);
const artifact=buildDir+'/Aliens-Survivor-Individuels.html';
let html=readFileSync(artifact,'utf8');
const attrs={};
for(const id of ['mission-launch','world-launch']){
 const match=html.match(new RegExp('<a id="'+id+'" href="([^"]+)"'));
 assert.ok(match,id+' must exist in the actual standalone HTML');attrs[id]=match[1];
}
assert.equal(attrs['mission-launch'],'./Aliens-Survivor.html');
assert.equal(attrs['world-launch'],'./Aliens-Survivor-Expeditions.html');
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
assert.equal(Object.keys(registry).length,199,'V156 keeps all193 historical entries and adds6');
const newBatchIds=JSON.parse(readFileSync(root+'/data/individual-sprites-v156.json','utf8')).entries.map(e=>e.id);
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
  checks.push({spriteId:sprite.id,destination:route.id,filename,projection:url.searchParams.get('vue')});
 }
}
profile={progression:{grants:[],wins:[],colonialWins:[]},unlocks:[]};
panel.show(registry.fr_fte_pathogen_brute__three_quarter_east);
assert.equal(missionLink.href,undefined);assert.equal(missionLink.getAttribute('aria-disabled'),'true');
const newBatchDestinations=checks.filter(check=>newBatchIds.includes(check.spriteId));
assert.ok(newBatchIds.every(id=>newBatchDestinations.some(check=>check.spriteId===id&&check.projection===registry[id].projection)));
const result={version:156,passed:true,newBatchDestinations,artifact:'Aliens-Survivor-Individuels.html',method:'Read generated HTML anchors and import map, execute the actual bundled navigation module in vm.SourceTextModule with a minimal DOM interface, then resolve each emitted link against the generated file.',anchors:attrs,bundledNavigationSha256:createHash('sha256').update(sources.get('survivor/individual-sprite-missions-v151.mjs')).digest('hex'),catalogEntries:Object.keys(registry).length,destinationChecks:checks.length,allDestinationFilesExist:true,selectedCameraRetained:true,lockedArchiveLinkRemoved:true,browserValidated:false,checks};
const reportPath=root+'/docs/art/v156/build-validation.json';const report=JSON.parse(readFileSync(reportPath,'utf8'));report.bundledMissionNavigation=result;writeFileSync(reportPath,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:true,catalogEntries:result.catalogEntries,destinationChecks:result.destinationChecks,newBatchDestinationChecks:newBatchDestinations.length,anchors:attrs}));
