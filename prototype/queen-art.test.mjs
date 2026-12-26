import test from 'node:test';
import assert from 'node:assert/strict';
import {drawBroodQueen,QUEEN_PRESENTATION} from './queen-art.mjs';

const directions=['','southeast','south','southwest','west','northwest','north','northeast'];
const poses=['guard','step','coil','lunge'];
function context(){
 const calls=[];
 const ctx=new Proxy({calls},{get(target,key){return target[key]??((...args)=>{calls.push([key,...args]);});}});
 return ctx;
}
function state(heading=0,action='watch',stride=0){
 return {tick:100,queen:{phase:'escape',heading,action,stride},bossSpawned:true,bossDefeated:false,enemies:[{type:'queen',x:200,y:300}]};
}
function bank(){return Object.fromEntries(poses.flatMap(p=>directions.map(d=>{const key=p+(d?'_'+d:'');return [key,{complete:true,naturalWidth:512,id:key}];})));}

test('Queen places the authored camera floor under the actor in all 32 views without changing the state',()=>{
 const images=bank();
 for(const [pose,action,stride] of [['guard','watch',0],['step','watch',30],['coil','stagger',0],['lunge','charge',0]]){
  for(const [i,direction] of directions.entries()){
   const s=state(i*Math.PI/4,action,stride),before=structuredClone(s),ctx=context();
   drawBroodQueen(ctx,s,images);
   const draw=ctx.calls.find(c=>c[0]==='drawImage');
   assert.equal(draw[1],images[pose+(direction?'_'+direction:'')]);
   const groundY=256+1.73*Math.cos(Math.atan2(5.5,8))*512/6.35;
   assert.ok(Math.abs(draw[3]+groundY/512*draw[5])<1e-10,'camera floor stays on actor position');
   assert.equal(draw[4],163);assert.equal(draw[5],163);
   assert.ok(ctx.calls.some(c=>c[0]==='ellipse'&&c[1]===0&&c[2]===0),'contact shadow is grounded');
   assert.equal(ctx.calls.filter(c=>c[0]==='rotate').reduce((n,c)=>n+c[1],0),0,'authored direction never rolls');
   assert.deepEqual(s,before);
  }
 }
 assert.ok(Object.isFrozen(QUEEN_PRESENTATION));
});

test('a pending Queen direction uses an upright temporary mirror and hands over to its real view after decoding',()=>{
 const images=bank(),s=state(Math.PI,'charge');
 images.lunge_west.complete=false;
 const pending=context();drawBroodQueen(pending,s,images);
 assert.equal(pending.calls.find(c=>c[0]==='drawImage')[1],images.lunge);
 assert.deepEqual(pending.calls.find(c=>c[0]==='scale'),['scale',-1,1]);
 assert.equal(pending.calls.filter(c=>c[0]==='rotate').reduce((n,c)=>n+c[1],0),0);
 images.lunge_west.complete=true;
 const decoded=context();drawBroodQueen(decoded,s,images);
 assert.equal(decoded.calls.find(c=>c[0]==='drawImage')[1],images.lunge_west);
 assert.equal(decoded.calls.some(c=>c[0]==='scale'),false);
 images.lunge_west.complete=images.lunge.complete=false;
 const empty=context();drawBroodQueen(empty,s,images);
 assert.equal(empty.calls.some(c=>c[0]==='drawImage'),false);
});

test('ground placement leaves the Queen charge and tail warnings on their simulated sectors',()=>{
 for(const action of ['tailWindup','chargeWindup']){
  const ctx=context(),s=state(-Math.PI/4,action);drawBroodQueen(ctx,s,bank());
  const rotation=ctx.calls.findIndex(c=>c[0]==='rotate'&&c[1]===s.queen.heading);
  const warning=ctx.calls.findIndex(c=>c[0]===(action==='tailWindup'?'arc':'rect'));
  const unrotate=ctx.calls.findIndex(c=>c[0]==='rotate'&&c[1]===-s.queen.heading);
  assert.ok(rotation<warning&&warning<unrotate);
 }
 const gone=state();gone.bossDefeated=true;const ctx=context();drawBroodQueen(ctx,gone,bank());assert.deepEqual(ctx.calls,[]);
});
