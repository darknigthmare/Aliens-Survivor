import test from "node:test";
import assert from "node:assert/strict";
import {drawWarriorSevered,warmWarriorTrauma,warriorTraumaArtMetrics,clearWarriorTraumaArt} from "./warrior-trauma-art.mjs";
import {WARRIOR_PARTS} from "./warrior-trauma.mjs";
import {TRAUMA_STAGES,TRAUMA_TICKS,traumaStage,advanceTraumaClock} from "./warrior-inspection.mjs";
function canvas(){
  const calls=[],stack=[],g=new Proxy({globalAlpha:.7},{get(o,k){if(k in o)return o[k];return(...args)=>{
    assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite),k);
    if(k==="save")stack.push(o.globalAlpha);if(k==="restore")o.globalAlpha=stack.pop();calls.push([k,...args]);
  }}});return {g,calls,balanced:()=>assert.equal(stack.length,0)};
}
function images(ready,action){
  const previous=globalThis.Image,created=[];globalThis.Image=class{constructor(){this.complete=ready;this.naturalWidth=ready?320:0;created.push(this)}set src(v){this.url=String(v)}removeAttribute(){delete this.url}};
  clearWarriorTraumaArt();try{action(created)}finally{clearWarriorTraumaArt();if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
}
test("all forty cut bodies and eight piece atlases fit the retained-pixel budget without retaining old images",()=>images(true,created=>{
  for(const part of WARRIOR_PARTS)for(let i=0;i<8;i++){const a=warmWarriorTrauma(part,i*Math.PI/4);assert.ok(a.body.url.endsWith('/'+part+'/'+['east','southeast','south','southwest','west','northwest','north','northeast'][i]+'.webp'));assert.equal(a.bodyInfo.frames.length,7);assert.equal(a.pieceInfo.frames.length,35)}
  assert.equal(created.length,48);const m=warriorTraumaArtMetrics();assert.equal(m.images,48);assert.equal(m.estimatedPixelBytes,25172720);assert.ok(m.estimatedPixelBytes<m.byteLimit);
  clearWarriorTraumaArt();assert.ok(created.every(im=>!im.url));assert.equal(warriorTraumaArtMetrics().estimatedPixelBytes,0);
}));
test("five separated volumes use seven poses under eight real headings and preserve drawing/run state",()=>images(true,()=>{
  for(const part of WARRIOR_PARTS)for(let i=0;i<8;i++)for(let n=0;n<7;n++){
    const body={id:1,at:0,x:12,y:14,heading:i*Math.PI/4,sever:{part,angle:0}},before=JSON.stringify(body),c=canvas();
    assert.equal(drawWarriorSevered(c.g,body,TRAUMA_TICKS[n],TRAUMA_STAGES[n]),true);
    assert.equal(c.calls.filter(x=>x[0]==="drawImage").length,2);assert.equal(c.g.globalAlpha,.7);assert.equal(JSON.stringify(body),before);c.balanced();
    assert.equal(c.calls.filter(x=>x[0]==="drawImage").every(x=>x.length===10),true);
  }
}));
test("failed or pending atlas loads fall back as a whole; reduced effects have no acid jet and the normal body fade remains",()=>{
  images(false,()=>{assert.equal(drawWarriorSevered(canvas().g,{id:1,x:0,y:0,heading:0,sever:{part:'tail',angle:0}},0,'fall'),false)});
  images(true,()=>{const c=canvas(),body={id:1,x:0,y:0,heading:0,sever:{part:'tail',angle:0}};
    drawWarriorSevered(c.g,body,0,'grounded',true);assert.equal(c.calls.some(x=>x[0]==='quadraticCurveTo'),false);c.balanced();
    for(let i=0;i<7;i++)assert.equal(traumaStage(TRAUMA_TICKS[i]),TRAUMA_STAGES[i]);
    const before=JSON.stringify(body);drawWarriorSevered(c.g,body,419,'grounded');assert.equal(JSON.stringify(body),before);c.balanced();
  });
});
test("the gallery clock advances sixty ticks per second at 60, 90, 120 and 144 Hz independently of the range input",()=>{
  for(const hz of [60,90,120,144]){let age=0;for(let frame=0;frame<hz;frame++)age=advanceTraumaClock(age,1000/hz);assert.ok(Math.abs(age-60)<1e-8)}
  assert.equal(advanceTraumaClock(89,100),5);assert.equal(advanceTraumaClock(20,-10),20);
});
