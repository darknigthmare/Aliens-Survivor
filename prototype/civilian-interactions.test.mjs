import test from "node:test";
import assert from "node:assert/strict";
import {clearCivilianInteractions,civilianInteractionMetrics,warmCivilianInteraction,drawCivilianInteraction} from "./civilian-interactions.mjs";
import {recordCivilianInteraction} from "./civilian-actions.mjs";
import {create} from "./core.mjs";
import {drawMarine} from "./marine.mjs";
const costumes=["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"];
function images(run){
  const prior=globalThis.Image,created=[];globalThis.Image=class{
    complete=true;naturalWidth=384;naturalHeight=384;
    constructor(){created.push(this)}set src(value){this.url=String(value)}get src(){return this.url}
    removeAttribute(){this.discarded=true}
  };
  clearCivilianInteractions();try{run(created)}finally{clearCivilianInteractions();if(prior===undefined)delete globalThis.Image;else globalThis.Image=prior}
}
function context(){
  const calls=[];let depth=0;
  const g=new Proxy({calls,createLinearGradient:()=>({addColorStop(){}})}, {get(o,key){return key in o?o[key]:(...args)=>{
    if(key==="save")depth++;if(key==="restore")depth--;assert.ok(depth>=0);
    assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite),key);calls.push([key,...args]);
  }}});
  return {g,calls,balanced:()=>assert.equal(depth,0)};
}
test("interaction atlas demand is lazy, contains all seven poses and evicts images under both limits",()=>images(created=>{
  assert.equal(civilianInteractionMetrics().images,0);
  for(const costume of costumes)for(const kind of ["door","pickup","protect"])for(let cap=0;cap<8;cap++){
    const art=warmCivilianInteraction(costume,kind,cap*Math.PI/4);assert.match(art.image.src,/\/v150\//);
    assert.deepEqual(art.info.frames.map(f=>f.frame),[0,1,2,3,4,5,6]);
    const m=civilianInteractionMetrics();assert.ok(m.images<=12&&m.estimatedPixelBytes<=16*1024*1024);
  }
  assert.equal(created.length,96);assert.ok(created.some(im=>im.discarded));
  clearCivilianInteractions();assert.equal(civilianInteractionMetrics().estimatedPixelBytes,0);
}));
test("actual Marine draws one full-body image during gestures and preserves state/alpha without a second weapon",()=>images(()=>{
  for(const costume of costumes)for(const kind of ["door","pickup","protect"]){
    const run=create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");run.costumeId=costume;
    recordCivilianInteraction(run,kind,{x:run.p.x+30,y:run.p.y});run.tick=18;
    const before=JSON.stringify(run),c=context();drawMarine(c.g,run,{legs:{},torso:{}});
    assert.equal(c.calls.filter(x=>x[0]==="drawImage").length,1);assert.equal(c.calls.filter(x=>x[0]==="rotate").length,0);
    assert.equal(JSON.stringify(run),before);c.balanced();
  }
}));
test("reduced effects choose a stable contact pose and no-Image environments keep normal rendering available",()=>images(()=>{
  const run=create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");recordCivilianInteraction(run,"pickup",{x:run.p.x+30,y:run.p.y});
  const rects=[];
  for(const tick of [0,5,11,18,26,34,41]){run.tick=tick;const c=context();assert.equal(drawCivilianInteraction(c.g,run,"nostromo_dallas",56,true),true);rects.push(c.calls.find(x=>x[0]==="drawImage").slice(2));c.balanced()}
  assert.ok(rects.every(r=>JSON.stringify(r)===JSON.stringify(rects[0])));
  const prior=globalThis.Image;delete globalThis.Image;try{clearCivilianInteractions();assert.equal(drawCivilianInteraction(context().g,run,"nostromo_dallas"),false)}finally{globalThis.Image=prior}
}));
