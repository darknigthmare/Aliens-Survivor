import test from 'node:test';
import assert from 'node:assert/strict';
import {create,addEnemy,step,WARRIOR_REMAINS,snapshot} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {warriorRemainsPose,drawWarriorRemains,warriorRemainsDirection,loadWarriorRemainsSprites,warriorRemainsStage,WARRIOR_DEATH_STAGES} from './warrior.mjs';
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

test('all 24 posed death azimuths use their own image and common floor pivot without mirroring',()=>{
  const directions=['east','southeast','south','southwest','west','northwest','north','northeast'];
  const views=Object.fromEntries(directions.map(d=>[d,Object.fromEntries(['fall','collapse','grounded'].map(p=>[p,{complete:true,naturalWidth:640,id:d+'/'+p}]))]));
  const calls=[],transforms=[],alphas=[];
  const ctx={globalAlpha:.8,save(){alphas.push(this.globalAlpha)},restore(){this.globalAlpha=alphas.pop()},translate(...a){transforms.push(a)},scale(){assert.fail('authored views must never mirror')},drawImage(...a){calls.push([this.globalAlpha,...a])}};
  for(const [index,direction] of directions.entries())for(const [age,pose] of [[0,'fall'],[12,'collapse'],[26,'grounded']]){
    const body={at:0,x:1,y:2,heading:index*Math.PI/4},before=JSON.stringify(body);
    drawWarriorRemains(ctx,[body],age,{views});
    assert.equal(calls.at(-1)[1],views[direction][pose]);
    assert.deepEqual(calls.at(-1).slice(2),[-45,-72*.78,90,72]);
    assert.equal(JSON.stringify(body),before);assert.equal(ctx.globalAlpha,.8);
  }
  assert.equal(new Set(calls.map(c=>c[1].id)).size,24);
  drawWarriorRemains(ctx,[{at:0,x:1,y:2,heading:Math.PI}],419,{views},true);
  assert.equal(calls.at(-1)[0],.8/60);assert.equal(calls.at(-1)[1],views.west.grounded);
});

test('directional remains load only on demand and retain the legacy pose on a slow or failed decode',()=>{
  const previous=globalThis.Image,loaded=[];
  class Picture{
    constructor(){this.dataset={};this.complete=false;this.naturalWidth=0}
    set src(value){this.source=String(value);loaded.push(this.source)}
    getAttribute(name){return name==='src'?this.source:null}
  }
  globalThis.Image=Picture;
  try{
    const sprites=loadWarriorRemainsSprites();assert.equal(loaded.length,3);
    sprites.fall.complete=true;sprites.fall.naturalWidth=640;
    const calls=[],scales=[],ctx={globalAlpha:1,save(){},restore(){},translate(){},scale(x){scales.push(x)},drawImage(im){calls.push(im)}};
    const body={at:0,x:1,y:2,heading:Math.PI};
    drawWarriorRemains(ctx,[body],0,sprites);
    assert.equal(loaded.length,5);assert.match(loaded.at(-2),/v146\/fall\/west\.png$/);assert.match(loaded.at(-1),/v147\/tipping\/west\.png$/);
    assert.equal(calls.at(-1),sprites.fall);assert.equal(scales.at(-1),-1);
    drawWarriorRemains(ctx,[body],0,sprites);assert.equal(loaded.length,5);
    const frame=sprites.views.west.fall;frame.complete=true;frame.naturalWidth=640;
    drawWarriorRemains(ctx,[body],0,sprites);assert.equal(calls.at(-1),frame);
    frame.naturalWidth=0;drawWarriorRemains(ctx,[body],0,sprites);assert.equal(calls.at(-1),sprites.fall);
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
});

test('seven articulated death stages keep the original three phase boundaries and reduced-motion rest',()=>{
  const expected=[[0,'fall'],[3,'fall'],[4,'tipping'],[7,'tipping'],[8,'buckling'],[11,'buckling'],[12,'collapse'],[16,'collapse'],[17,'landing'],[21,'landing'],[22,'settling'],[25,'settling'],[26,'grounded'],[419,'grounded']];
  for(const [age,stage] of expected){assert.equal(warriorRemainsStage(age),stage);assert.equal(warriorRemainsStage(age,true),'grounded')}
  assert.deepEqual([...new Set(Array.from({length:420},(_,n)=>warriorRemainsStage(n)))],WARRIOR_DEATH_STAGES);
  assert.equal(WARRIOR_REMAINS.fall,12);assert.equal(WARRIOR_REMAINS.collapse,26);assert.equal(WARRIOR_REMAINS.lifetime,420);
});

test('all 56 key and transition views use one floor pivot without rotating or modifying the body',()=>{
  const directions=['east','southeast','south','southwest','west','northwest','north','northeast'];
  const views=Object.fromEntries(directions.map(d=>[d,Object.fromEntries(WARRIOR_DEATH_STAGES.map(p=>[p,{complete:true,naturalWidth:640,id:d+'/'+p}]))]));
  const calls=[],alphas=[];
  const ctx={globalAlpha:.65,save(){alphas.push(this.globalAlpha)},restore(){this.globalAlpha=alphas.pop()},translate(){},scale(){assert.fail('3D views never mirror')},drawImage(...a){calls.push([this.globalAlpha,...a])}};
  for(const [i,d] of directions.entries())for(const [age,stage] of [[0,'fall'],[4,'tipping'],[8,'buckling'],[12,'collapse'],[17,'landing'],[22,'settling'],[26,'grounded']]){
    const body={at:5,x:42,y:17,heading:i*Math.PI/4},before=JSON.stringify(body);
    drawWarriorRemains(ctx,[body],age+5,{views});
    assert.equal(calls.at(-1)[1],views[d][stage]);assert.deepEqual(calls.at(-1).slice(2),[-45,-72*.78,90,72]);assert.equal(JSON.stringify(body),before);assert.equal(ctx.globalAlpha,.65);
  }
  assert.equal(new Set(calls.map(c=>c[1].id)).size,56);
  for(const [i,d] of directions.entries()){
    const body={at:0,x:42,y:17,heading:i*Math.PI/4};
    for(let age=0;age<28;age++){
      drawWarriorRemains(ctx,[body],age,{views});
      assert.equal(calls.at(-1)[1],views[d][warriorRemainsStage(age)]);
      assert.equal(warriorRemainsPose(age),age<12?'fall':age<26?'collapse':'grounded');
    }
    for(const age of [359,360,361,419]){
      drawWarriorRemains(ctx,[body],age,{views});
      assert.equal(calls.at(-1)[0],.65*Math.min(1,(420-age)/60));
      assert.equal(calls.at(-1)[1],views[d].grounded);
    }
    const count=calls.length;drawWarriorRemains(ctx,[body],420,{views});assert.equal(calls.length,count);
  }
});

test('transition prefetch stays on one heading and failed transitions hand off through the existing key view',()=>{
  const previous=globalThis.Image,loaded=[];
  class Picture{constructor(){this.dataset={};this.complete=false;this.naturalWidth=0}set src(v){this.source=String(v);loaded.push(this.source)}getAttribute(n){return n==='src'?this.source:null}}
  globalThis.Image=Picture;
  try{
    const art=loadWarriorRemainsSprites(),seen=[];
    for(const p of ['fall','collapse','grounded']){art[p].complete=true;art[p].naturalWidth=640}
    const ctx={globalAlpha:1,save(){},restore(){},translate(){},scale(){},drawImage(image){seen.push(image)}},body={at:0,x:1,y:2,heading:Math.PI};
    drawWarriorRemains(ctx,[body],4,art);
    assert.equal(loaded.length,6);assert.ok(loaded.slice(3).every(s=>s.endsWith('/west.png')));
    assert.ok(loaded.some(s=>s.endsWith('/buckling/west.png')));
    assert.equal(seen.at(-1),art.fall);
    art.views.west.fall.complete=true;art.views.west.fall.naturalWidth=640;
    drawWarriorRemains(ctx,[body],4,art);assert.equal(seen.at(-1),art.views.west.fall);assert.equal(loaded.length,6);
    art.views.west.tipping.complete=true;art.views.west.tipping.naturalWidth=640;
    drawWarriorRemains(ctx,[body],4,art);assert.equal(seen.at(-1),art.views.west.tipping);
    art.views.west.tipping.naturalWidth=0;
    drawWarriorRemains(ctx,[body],4,art);assert.equal(seen.at(-1),art.views.west.fall);assert.equal(loaded.length,6);
    drawWarriorRemains(ctx,[body],4,art,true);assert.equal(seen.at(-1),art.grounded);assert.equal(loaded.length,7);
    assert.match(loaded.at(-1),/v146\/grounded\/west\.png$/);
  }finally{if(previous===undefined)delete globalThis.Image;else globalThis.Image=previous}
});

test('death headings select the nearest authored view and tolerate invalid presentation input',()=>{
  for(const [angle,direction] of [[0,'east'],[Math.PI/4,'southeast'],[-Math.PI/4,'northeast'],[-Math.PI,'west'],[Math.PI*2,'east'],[Math.PI/8+.0001,'southeast'],[Math.PI/8-.0001,'east'],[NaN,'east'],[Infinity,'east']])assert.equal(warriorRemainsDirection(angle),direction);
  assert.equal(typeof warriorRemainsDirection(Number.MAX_VALUE),'string');
});
