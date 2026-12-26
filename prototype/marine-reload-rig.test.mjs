import test from 'node:test';
import assert from 'node:assert/strict';
import {create,WEAPON_DEFS,reloadTicks} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {drawMarine} from './marine.mjs';
import {marineReloadFrame,drawMarineReload,solveReloadArm,prepareReloadBase} from './marine-reload-rig.mjs';

const cases=[['weapon_auriga_pistol','annalee_call','mission_survival_f97'],['weapon_covenant_rifle','walter','mission_survival_c17']];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function context(){
 const calls=[],stack=[];const values={globalAlpha:.55,globalCompositeOperation:'source-over',filter:'none'};
 const g=new Proxy(values,{
  set(o,k,v){assert.ok(typeof v!=='number'||Number.isFinite(v),k);o[k]=v;return true},
  get(o,k){if(k in o)return o[k];if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});
   return(...args)=>{assert.ok(args.filter(v=>typeof v==='number').every(Number.isFinite),k);
    if(k==='save')stack.push({...values});if(k==='restore'){assert.ok(stack.length);const old=stack.pop();Object.assign(values,old)}calls.push([k,...args]);
   };
  }
 });return{g,calls,balanced:()=>assert.equal(stack.length,0)};
}

test('both reloads keep fixed bone lengths and magazine contact throughout every real reload tick',()=>{
 for(const [weapon,crew,mission] of cases){
  const run=create(148,weapon,mission,crew),duration=reloadTicks(run,WEAPON_DEFS[weapon]);
  let holding;
  for(let tick=0;tick<duration;tick++){
   run.p.reload=duration-tick;const frame=marineReloadFrame(run);
   for(const arm of [frame.holding,frame.working]){
    assert.ok(Math.abs(distance(arm.shoulder,arm.elbow)-67)<1e-8);
    assert.ok(Math.abs(distance(arm.elbow,arm.hand)-78)<1e-8);
   }
   holding??=frame.holding;assert.deepEqual(frame.holding,holding);
   if(frame.displayProgress>=.16&&frame.displayProgress<.88)assert.ok(distance(frame.working.hand,frame.magazine.grip)<1e-8);
  }
 }
 // Degenerate targets remain finite and keep both physical segment lengths.
 for(const p of [[0,0],[1e6,-1e6]]){
  const arm=solveReloadArm([0,0],p,1);
  assert.ok(Math.abs(distance(arm.shoulder,arm.elbow)-67)<1e-8);
  assert.ok(Math.abs(distance(arm.elbow,arm.hand)-78)<1e-8);
 }
});

test('the visual clock follows effective reload modifiers and survives pause and save restoration',()=>{
 for(const [weapon,crew,mission] of cases){
  const run=create(148,weapon,mission,crew);run.tick=100;run.p.marineLastShot=-1;run.paused=true;
  for(const directives of [[],['munitions']]){
   run.rules.directives=directives;run.p.reload=reloadTicks(run,WEAPON_DEFS[weapon])/2;
   assert.equal(marineReloadFrame(run).progress,.5);
   const saved=serializeRun(run),frame=marineReloadFrame(run);
   for(let i=0;i<20;i++)assert.deepEqual(marineReloadFrame(run),frame);
   assert.equal(serializeRun(run),saved);
   if(!directives.length)assert.deepEqual(marineReloadFrame(restoreRun(saved)),frame);
  }
 }
});

test('reduced effects hold five deterministic contact poses without changing the gameplay clock',()=>{
 for(const [weapon,crew,mission] of cases){
  const run=create(148,weapon,mission,crew),duration=reloadTicks(run,WEAPON_DEFS[weapon]),poses=new Set();
  for(let i=0;i<duration;i++){
   run.p.reload=duration-i;const a=marineReloadFrame(run),b=marineReloadFrame(run,true);
   assert.equal(a.progress,b.progress);poses.add(b.displayProgress);
   if(b.magazine.visible&&b.displayProgress>=.16&&b.displayProgress<.88)assert.ok(distance(b.working.hand,b.magazine.grip)<1e-8);
  }
  assert.equal(poses.size,5);
  for(const remaining of [0,-1,NaN]){run.p.reload=remaining;assert.equal(marineReloadFrame(run),null)}
 }
 assert.equal(marineReloadFrame({weaponId:'weapon_m41a',p:{reload:30}}),null);
});

test('dynamic gestures preserve drawing state in eight headings and do not allocate torso images per frame',()=>{
 const previous=globalThis.OffscreenCanvas,created=[];
 globalThis.OffscreenCanvas=class{constructor(w,h){this.width=w;this.height=h;this.c=context();created.push(this)}getContext(){return this.c.g}};
 try{
  for(const [weapon,crew,mission] of cases){
   const source={complete:true,naturalWidth:512},before=structuredClone(source),g=context();
   const run=create(148,weapon,mission,crew);run.p.marineLastShot=-1;
   const sprites={legs:{idle:source},torso:{service_pistol:source,m41a:source},crew:{}};
   const initial=created.length;
   for(let i=0;i<8;i++)for(const progress of [0,.16,.29,.48,.61,.8,.99]){
    run.p.marineHeading=run.p.marineTravelHeading=i*Math.PI/4;run.p.reload=Math.max(1,WEAPON_DEFS[weapon].reload*(1-progress));
    const saved=serializeRun(run);drawMarine(g.g,run,sprites);assert.equal(serializeRun(run),saved);g.balanced();
   }
   assert.ok(created.length-initial<=2);assert.deepEqual(source,before);assert.equal(g.g.globalAlpha,.55);assert.equal(g.g.globalCompositeOperation,'source-over');
   const count=created.length;for(let i=0;i<10;i++)drawMarine(g.g,run,sprites);assert.equal(created.length,count);
  }
  created.forEach(c=>c.c.balanced());
 }finally{if(previous===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=previous}
 const g=context();assert.equal(prepareReloadBase(g.g,'m41a'),false);assert.equal(g.calls.length,0);
 assert.equal(prepareReloadBase(g.g,'auriga_pistol_reload'),true);g.balanced();assert.equal(g.g.globalCompositeOperation,'source-over');
 assert.equal(drawMarineReload(g.g,{weaponId:'weapon_m41a',p:{reload:0}},0),false);
});
