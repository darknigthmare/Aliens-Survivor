import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {INDIVIDUAL_SPRITES as V145} from "./individual-sprite-registry-v145.mjs";
import {INDIVIDUAL_SPRITES as V146} from "./individual-sprite-registry-v146.mjs";
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from "./individual-sprite-registry-current.mjs";
import {drawFranchiseEnemy} from "./franchise-art.mjs";
import {individualSpriteDefinition} from "./individual-sprites-v145.mjs";

const manifest=JSON.parse(readFileSync(new URL("../data/individual-sprites-v146.json",import.meta.url),"utf8"));

test("the current runtime and gallery expose each additive export without changing a historical sprite",()=>{
  assert.equal(Object.keys(CURRENT).length,Object.values(INDIVIDUAL_SPRITE_BATCHES).reduce((sum,batch)=>sum+Object.keys(batch).length,0));
  assert.equal(Object.keys(V145).length+Object.keys(V146).length,Object.keys(V145).length+manifest.entries.length);
  assert.deepEqual(Object.keys(V146).sort(),manifest.entries.map(e=>e.id).sort());
  for(const [id,entry] of Object.entries(V145)) assert.equal(CURRENT[id],entry);
  for(const [id,entry] of Object.entries(V146)){
    assert.equal(V145[id],undefined);
    assert.equal(individualSpriteDefinition(id),entry);
    assert.equal(INDIVIDUAL_SPRITE_BATCHES[146][id],entry);
  }
});

test("new creature IDs use the real franchise renderer only after loading; missing or failed art preserves procedural fallback",t=>{
  const previous=globalThis.Image,requests=[];
  globalThis.Image=class{
    constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;requests.push(this);}
  };
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  let draws=0;
  const ctx=Object.fromEntries(["save","restore","translate","rotate","beginPath","ellipse","arc","moveTo","lineTo","stroke","fill","rect","closePath","setLineDash"].map(name=>[name,()=>{}]));
  ctx.drawImage=()=>draws++;
  for(const id of manifest.plannedIds){
    const enemy=Object.freeze({type:id,x:0,y:0,r:10,rTicks:0,rWindup:0,guard:false});
    const before=requests.length;
    draws=0;
    assert.equal(drawFranchiseEnemy(ctx,enemy,{x:10,y:0},0),true,id);
    assert.equal(draws,0,`${id}: pending art must leave the existing fallback active`);
    if(!V146[id]){
      assert.equal(requests.length,before,`${id}: a refusal must not enqueue a missing PNG`);
      continue;
    }
    assert.equal(requests.length,before+1,`${id}: request the individual export once`);
    const image=requests.at(-1);
    assert.ok(String(image.src).endsWith(`/assets/enemies/individual_v146/${id}.png`));
    Object.assign(image,{complete:true,naturalWidth:1024,naturalHeight:1024});
    assert.equal(drawFranchiseEnemy(ctx,enemy,{x:10,y:0},1),true);
    assert.equal(draws,1,`${id}: loaded individual art is painted by the actual game renderer`);
    image.onerror();draws=0;
    assert.equal(drawFranchiseEnemy(ctx,enemy,{x:10,y:0},2),true);
    assert.equal(draws,0,`${id}: a failed image returns to fallback`);
    assert.equal(requests.length,before+1,`${id}: no retry every frame`);
  }
});

test("a static addendum does not create historical Big Chap walk-cycle files",()=>{
  const historical=JSON.parse(readFileSync(new URL("../data/film-creature-additions.v145.json",import.meta.url),"utf8"));
  assert.equal(historical.remainingHistoricalPaths.length,4);
  for(const path of historical.remainingHistoricalPaths)assert.equal(existsSync(new URL("../"+path,import.meta.url)),false,path);
});
