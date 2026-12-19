import test from 'node:test';
import assert from 'node:assert/strict';
import {create,addEnemy,step,WARRIOR_REMAINS,snapshot} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {warriorRemainsPose,drawWarriorRemains} from './warrior.mjs';
const setup=()=>{const run=create(10,'weapon_motion_tracker');run.nextSpawn=100000;return run;};
function killWarrior(run) {
  const enemy=addEnemy(run,'warrior',run.p.x+65,run.p.y);
  assert.ok(enemy);enemy.hp=1;
  run.bullets.push({x:enemy.x-1,y:enemy.y,vx:60,vy:0,damage:2,life:2});
  step(run);return enemy;
}
test('Warrior bodies preserve acid, XP and one kill; pause and saves keep the fall on the same frame',()=>{
  const run=setup(),old=JSON.parse(serializeRun(run));delete old.run.warriorRemains;
  assert.deepEqual(restoreRun(JSON.stringify(old)).warriorRemains,[]);
  killWarrior(run);
  assert.equal(run.warriorRemains.length,1);assert.equal(run.enemies.length,0);
  assert.equal(run.kills,1);assert.equal(run.drops.length,1);assert.equal(run.acid.length,1);
  run.paused=true;const before=snapshot(run);step(run);assert.equal(snapshot(run),before);run.paused=false;
  const copy=restoreRun(serializeRun(run));
  for(let n=0;n<WARRIOR_REMAINS.lifetime-1;n++){step(run);step(copy);}
  assert.equal(run.warriorRemains.length,1);
  step(run);step(copy);assert.equal(run.warriorRemains.length,0);
  assert.equal(snapshot(copy),snapshot(run));assert.equal(run.kills,1);
});
test('Warrior bodies are bounded, uniquely identified and reject invalid or expired saved poses',()=>{
  const run=setup();for(let n=0;n<28;n++)killWarrior(run);
  assert.equal(run.warriorRemains.length,WARRIOR_REMAINS.cap);
  assert.equal(restoreRun(serializeRun(run)).warriorRemains.length,24);
  const doc=JSON.parse(serializeRun(run));
  for(const mutate of [s=>s.warriorRemains.push(s.warriorRemains[0]),s=>s.warriorRemains[1].id=s.warriorRemains[0].id,
    s=>s.warriorRemains[0].at=s.tick+1,s=>s.warriorRemains[0].heading=9,s=>s.warriorRemains[0].id=s.nextId,
    s=>s.warriorRemains[0].x=-1,s=>s.warriorRemains[0].extra=true,s=>s.tick+=WARRIOR_REMAINS.lifetime]){
    const corrupt=structuredClone(doc);mutate(corrupt.run);assert.throws(()=>restoreRun(JSON.stringify(corrupt)),/Sauvegarde invalide/);
  }
});
test('only the 1986 Warrior receives the authored remains, no film variant is relabelled',()=>{
  const run=create(10,'weapon_motion_tracker','mission_salvage');run.nextSpawn=100000;const drone=addEnemy(run,'drone',run.p.x+65,run.p.y);drone.hp=1;
  run.bullets.push({x:drone.x-1,y:drone.y,vx:60,vy:0,damage:2,life:2});step(run);
  assert.equal(run.kills,1);assert.deepEqual(run.warriorRemains,[]);
});
test('fall, collapse and resting poses have a common pivot, fade out, skip missing assets and respect reduced motion',()=>{
  const sprites=Object.fromEntries(['fall','collapse','grounded'].map(pose=>[pose,{complete:true,naturalWidth:640,pose}]));
  const calls=[],scales=[],alphas=[];
  const ctx={globalAlpha:.8,save(){alphas.push(this.globalAlpha);},restore(){this.globalAlpha=alphas.pop();},translate(){},scale(x){scales.push(x);},drawImage(...a){calls.push([this.globalAlpha,...a]);}};
  for(const [age,pose] of [[0,'fall'],[11,'fall'],[12,'collapse'],[25,'collapse'],[26,'grounded'],[419,'grounded']]){
    assert.equal(warriorRemainsPose(age),pose);
    drawWarriorRemains(ctx,[{at:0,x:1,y:2,heading:Math.PI}],age,sprites);
    assert.equal(calls.at(-1)[1],sprites[pose]);assert.deepEqual(calls.at(-1).slice(2),[-45,-72*.85,90,72]);assert.equal(scales.at(-1),-1);
  }
  assert.equal(calls.at(-1)[0],.8/60);
  drawWarriorRemains(ctx,[{at:0,x:1,y:2,heading:0}],0,sprites,true);assert.equal(calls.at(-1)[1],sprites.grounded);
  const count=calls.length;drawWarriorRemains(ctx,[{at:0,x:1,y:2,heading:0}],420,sprites);assert.equal(calls.length,count);
  sprites.fall.naturalWidth=0;drawWarriorRemains(ctx,[{at:0,x:1,y:2,heading:0}],0,sprites);assert.equal(calls.length,count);
});
