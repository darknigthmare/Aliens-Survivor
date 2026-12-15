import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {INDIVIDUAL_SPRITES as V148} from './individual-sprite-registry-v148.mjs';
import {INDIVIDUAL_SPRITES as CURRENT,INDIVIDUAL_SPRITE_BATCHES} from './individual-sprite-registry-current.mjs';
import {individualSpriteForView,individualSpriteGeometry,individualViewCoverage} from './individual-sprites-v145.mjs';
import {ROSTER_BY_ID} from './franchise-roster.mjs';
import {drawFranchiseEnemy} from './franchise-art.mjs';
import {setContextProjection,groundScale} from './mission-projection.mjs';
import {create,addEnemy} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';

const manifest=JSON.parse(readFileSync(new URL('../data/individual-sprites-v148.json',import.meta.url),'utf8'));
const context=()=>{
  const calls=[],ctx=Object.fromEntries(['save','restore','translate','rotate','scale','drawImage','beginPath','ellipse','arc','moveTo','lineTo','stroke','fill','rect','closePath','setLineDash','fillRect','strokeRect'].map(name=>[name,(...args)=>calls.push([name,...args])]));
  return {calls,ctx};
};

test('V148 adds real view files without duplicating subjects or rewriting a historical batch',()=>{
  assert.deepEqual(Object.keys(V148).sort(),manifest.entries.map(e=>e.id).sort());
  assert.equal(INDIVIDUAL_SPRITE_BATCHES[148],V148);
  for(const entry of manifest.entries){
    assert.ok(ROSTER_BY_ID[entry.subjectId],entry.subjectId);
    assert.equal(CURRENT[entry.id],V148[entry.id]);
    assert.equal(individualSpriteForView(entry.subjectId,entry.projection),V148[entry.id]);
    for(const n of [145,146,147])assert.equal(Object.hasOwn(INDIVIDUAL_SPRITE_BATCHES[n],entry.id),false);
    if(entry.id!==entry.subjectId)assert.equal(ROSTER_BY_ID[entry.id],undefined);
  }
  assert.deepEqual(individualViewCoverage('fr_dd_guardian'),{topdown:true,threeQuarter:true});
  for(const r of manifest.generationResults.filter(r=>r.status!=='generated_review_pending'))
    assert.equal(V148[r.id],undefined,r.id+' must not become a false available image');
  assert.equal(individualSpriteForView('fr_dd_titan','three-quarter'),null);
});

test('the shipped renderer loads each delivered view and preserves its native ratio under the mission projection',t=>{
  const previous=globalThis.Image,requests=[];
  globalThis.Image=class{constructor(){this.complete=false;this.naturalWidth=0;this.naturalHeight=0;requests.push(this);}};
  t.after(()=>{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous;});
  const {ctx,calls}=context();
  for(const entry of manifest.entries){
    const def=ROSTER_BY_ID[entry.subjectId],enemy={type:entry.subjectId,id:1,x:30,y:20,r:def.r,hp:def.hp,rTicks:0,rWindup:0};
    setContextProjection(ctx,entry.projection);calls.length=0;
    const before=requests.length;
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:130,y:20},0));
    assert.equal(calls.some(([op])=>op==='drawImage'),false,'pending image keeps fallback visible');
    assert.equal(requests.length,before+1);
    const image=requests.at(-1);assert.ok(String(image.src).endsWith('/'+entry.path));
    Object.assign(image,{complete:true,naturalWidth:entry.dimensions[0],naturalHeight:entry.dimensions[1]});calls.length=0;
    assert.ok(drawFranchiseEnemy(ctx,enemy,{x:130,y:20},1));
    const draws=calls.filter(([op])=>op==='drawImage');assert.equal(draws.length,1);
    const [,used,left,top,width,height]=draws[0];assert.equal(used,image);
    assert.equal(width,def.r*entry.widthFactor);
    assert.ok(Math.abs(height/width-entry.dimensions[1]/entry.dimensions[0])<1e-10);
    assert.ok(Math.abs(left+width*entry.anchor[0])<1e-10&&Math.abs(top+height*entry.anchor[1])<1e-10);
    if(entry.projection==='three-quarter'){
      assert.equal(calls.some(([op])=>op==='rotate'),false);
      assert.ok(Math.abs(calls.find(([op])=>op==='scale')[2]*groundScale('three-quarter')-1)<1e-10);
      calls.length=0;drawFranchiseEnemy(ctx,enemy,{x:-70,y:20},2);
      if(entry.mirrorSafe){
        assert.equal(calls.filter(([op])=>op==='drawImage').length,1);
        assert.equal(calls.find(([op])=>op==='scale')[1],-1);
      }else{
        assert.equal(calls.some(([op])=>op==='drawImage'),false,'asymmetric west view is missing, never a false mirror');
      }
    }
  }
});

test('the asymmetric Guardian inspection view remains fixed while its mission fallback handles unavailable west headings',()=>{
  const entry=V148.fr_dd_guardian__three_quarter_east;
  assert.equal(entry.mirrorSafe,false);assert.deepEqual(entry.directionCoverage,['east_authored']);
  const geometry=individualSpriteGeometry(entry,{naturalWidth:1024,naturalHeight:1536},{heading:Math.PI,radius:11});
  assert.equal(geometry.angle,0);assert.equal(geometry.mirror,1,'gallery keeps the authored pose');
});

test('Guardian identity, radius and chosen view survive a real save, while the unillustrated Titan stays unavailable',()=>{
  const s=create(148,'weapon_m41a','mission_salvage');s.viewProjection='three-quarter';
  const guardian=addEnemy(s,'fr_dd_guardian',s.p.x+30,s.p.y+20);assert.ok(guardian);
  assert.equal(guardian.family,'human');assert.equal(addEnemy(s,'fr_dd_titan',s.p.x+100,s.p.y),null);
  const restored=restoreRun(serializeRun(s));assert.ok(restored);
  assert.equal(restored.viewProjection,'three-quarter');
  const back=restored.enemies.find(e=>e.id===guardian.id);
  assert.equal(back.type,'fr_dd_guardian');assert.equal(back.r,guardian.r);
  assert.equal(individualSpriteForView(back.type,restored.viewProjection),V148.fr_dd_guardian__three_quarter_east);
});
