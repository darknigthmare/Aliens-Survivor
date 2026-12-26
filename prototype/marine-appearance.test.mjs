import test from "node:test";
import assert from "node:assert/strict";
import {MARINE_UNIFORMS,drawMarinePart,drawCarriedWeaponDetails} from "./marine-appearance.mjs";

function context(){
  const calls=[];let depth=0;
  const g=new Proxy({calls,globalAlpha:1,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{
    set(o,k,v){assert.ok(typeof v!=="number"||Number.isFinite(v),k);o[k]=v;return true},
    get(o,k){if(k in o)return o[k];return(...args)=>{
      assert.ok(args.filter(v=>typeof v==="number").every(Number.isFinite),k);
      if(k==="save")depth++;if(k==="restore")depth--;assert.ok(depth>=0);
      calls.push([k,...args]);
    }}
  });
  return {g,calls,balanced:()=>assert.equal(depth,0)};
}
function withCanvas(run){
  const prior=globalThis.OffscreenCanvas,created=[];
  globalThis.OffscreenCanvas=class{
    constructor(width,height){this.width=width;this.height=height;this.c=context();created.push(this)}
    getContext(){return this.c.g}
  };
  try{run(created)}finally{if(prior===undefined)delete globalThis.OffscreenCanvas;else globalThis.OffscreenCanvas=prior}
}
test("uniform layers are cached per source and keep the original hip, recoil and alpha",()=>withCanvas(created=>{
  const source={complete:true,naturalWidth:512},ctx=context();ctx.g.globalAlpha=.55;
  for(let i=0;i<8;i++)drawMarinePart(ctx.g,source,i*Math.PI/4,56,1.3,"torso","tracker_read","bishop");
  assert.equal(created.length,1);assert.equal(created[0].width,512);
  const draws=ctx.calls.filter(c=>c[0]==="drawImage");assert.equal(draws.length,8);
  assert.ok(draws.every(c=>c[1]===created[0]&&c[2]===-29.3&&c[3]===-28&&c[4]===56&&c[5]===56));
  assert.equal(ctx.g.globalAlpha,.55);ctx.balanced();created[0].c.balanced();
  drawMarinePart(ctx.g,source,0,56,0,"legs","walk_4","bishop");
  drawMarinePart(ctx.g,source,0,56,0,"legs","walk_4","bishop");
  assert.equal(created.length,2);assert.equal(created[1].width,256);
}));
test("all ten costume adaptations are deterministic and leave source state intact",()=>withCanvas(created=>{
  assert.equal(Object.keys(MARINE_UNIFORMS).length,10);
  const source={complete:true,naturalWidth:512},before=structuredClone(source),ctx=context();
  for(const id of Object.keys(MARINE_UNIFORMS)){
    const count=created.length;
    drawMarinePart(ctx.g,source,0,56,0,"torso","unarmed",id);
    drawMarinePart(ctx.g,source,Math.PI,56,0,"torso","unarmed",id);
    assert.equal(created.length,count+1);
  }
  assert.deepEqual(source,before);ctx.balanced();for(const c of created)c.c.balanced();
}));
test("the three carried profiles stay distinct and Ripley retains her taped assembly",()=>{
  const rendered=[];
  for(const pose of ["m41a","m41a_fire","m56","m56_fire","m240","m240_brace"]){
    const ctx=context();drawCarriedWeaponDetails(ctx.g,pose,"marine");ctx.balanced();
    assert.ok(ctx.calls.some(c=>c[0]==="fillRect"));rendered.push(ctx.calls);
  }
  assert.notDeepEqual(rendered[0],rendered[2]);assert.notDeepEqual(rendered[2],rendered[4]);
  const ctx=context();drawCarriedWeaponDetails(ctx.g,"m240","ellen_ripley");assert.deepEqual(ctx.calls,[]);
});
