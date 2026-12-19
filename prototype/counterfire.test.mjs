import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTERFIRE,queueCounterfire,pruneCounterfire,counterfireTarget,consumeCounterfire,validCounterfire} from './counterfire.mjs';
import {create,step,addEnemy,equipWeapon,WEAPON_DEFS,DOOR_DEFS,doorCenter,toggleDoor} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {attachHugger,attachedHugger} from './hugger-grab.mjs';
import {HUNT,HUNT_MISSION} from './hunt.mjs';

const setup=(seed=132,secondary=false,mission='mission_extract')=>{
  const s=create(seed,secondary?'weapon_motion_tracker':'weapon_pistol',mission,'marine');
  s.nextSpawn=1e9;s.enemies=[];
  if(secondary){assert.ok(equipWeapon(s,'weapon_pistol'));s.supportWeapons[0].evolved=true;}
  else s.evolved=true;
  return {s,slot:secondary?s.supportWeapons[0]:s.p};
};
const enemy=(s,x,y,type='warrior')=>{
  const e=addEnemy(s,type,x,y);assert.ok(e);e.speed=0;e.hp=1000;e.nextHit=0;return e;
};
const claw=(s,e)=>Object.assign(e.motion,{phase:'windup',remaining:1,heading:Math.atan2(s.p.y-e.y,s.p.x-e.x)});
const ticks=(s,n,input)=>{for(let i=0;i<n;i++)step(s,input);};
const copy=s=>restoreRun(serializeRun(s));

test('pure FIFO bounds, deduplicates, expires exactly, and consumes only the selected attacker',()=>{
  let queue=[];
  for(let id=1;id<=20;id++)queue=queueCounterfire(queue,id,10);
  assert.equal(queue.length,COUNTERFIRE.capacity);assert.equal(queueCounterfire(queue,1,11),queue);
  const original=JSON.stringify(queue),actors=queue.map(hit=>({id:hit.enemyId,dead:false}));
  const selected=counterfireTarget(queue,actors,e=>e.id>2);
  assert.equal(selected.target.id,3);assert.deepEqual(selected.queue,queue.slice(2));
  assert.equal(JSON.stringify(queue),original,'helpers never mutate caller state');
  assert.equal(consumeCounterfire(selected.queue,3)[0].enemyId,4);
  assert.equal(pruneCounterfire(queue,609,()=>true),queue);
  assert.deepEqual(pruneCounterfire(queue,610,()=>true),[]);
  assert.equal(validCounterfire(queue,10,21),true);
  assert.equal(validCounterfire([{enemyId:1,at:10},{enemyId:2,at:9}],10,3),false,'FIFO timestamps cannot run backwards');
  assert.equal(validCounterfire([],NaN,3),false);
  assert.deepEqual(pruneCounterfire(queue,11,id=>id!==4),queue.filter(hit=>hit.enemyId!==4));
});

test('two real claw impacts enqueue both attackers despite invulnerability and fire FIFO on ordinary cadence',()=>{
  for(const seed of [132,9132])for(const secondary of [false,true]){
    const {s,slot}=setup(seed,secondary),a=enemy(s,s.p.x,s.p.y+55),b=enemy(s,s.p.x,s.p.y-51);
    enemy(s,s.p.x+30,s.p.y);claw(s,a);claw(s,b);slot.cooldown=2;
    const hp=s.p.hp;step(s);
    assert.equal(s.p.hp,hp-a.damage,'one HP event during temporary invulnerability');
    assert.deepEqual(slot.counterfire,[{enemyId:a.id,at:1},{enemyId:b.id,at:1}]);
    const resumed=copy(s);step(s);step(resumed);
    assert.equal(slot.ammo,11);assert.equal(slot.angle,Math.PI/2);assert.equal(s.shot,1);
    assert.deepEqual(slot.counterfire,[{enemyId:b.id,at:1}]);
    assert.equal(Object.hasOwn(s.bullets[0],'pierce'),false,'evolution adds no penetration');
    for(let i=1;i<WEAPON_DEFS.weapon_pistol.interval;i++){step(s);step(resumed);assert.equal(s.shot,1);}
    step(s);step(resumed);assert.equal(s.shot,2);assert.equal(slot.ammo,10);assert.equal(slot.angle,-Math.PI/2);
    assert.equal(Object.hasOwn(slot,'counterfire'),false);
    assert.equal(serializeRun(s),serializeRun(resumed));
  }
});

test('reload and manual reload retain pending retaliation without free ammunition',()=>{
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);claw(s,a);
  slot.ammo=0;slot.reload=3;step(s);assert.equal(s.shot,0);assert.equal(slot.counterfire.length,1);
  const resumed=copy(s);step(s);step(resumed);assert.equal(s.shot,0);
  step(s);step(resumed);assert.equal(s.shot,1);assert.equal(slot.ammo,11);
  assert.equal(serializeRun(s),serializeRun(resumed));
  claw(s,a);slot.cooldown=2;slot.ammo=4;step(s);const before=slot.ammo;
  step(s,{reload:true});assert.equal(slot.ammo,before);assert.ok(slot.reload>0);assert.equal(slot.counterfire.length,1);
});

test('a grip takes absolute priority over queued attackers; its shot is one normal round',()=>{
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);claw(s,a);slot.cooldown=2;step(s);
  const hugger=enemy(s,s.p.x+50,s.p.y,'hugger');assert.ok(attachHugger(s,hugger));
  step(s);assert.equal(attachedHugger(s),null);assert.equal(s.shot,1);assert.equal(slot.ammo,11);
  assert.equal(hugger.hp,986);assert.equal(a.hp,1000);assert.equal(slot.counterfire[0].enemyId,a.id);
  ticks(s,24);assert.equal(s.shot,2);assert.equal(slot.ammo,10);assert.equal(Object.hasOwn(slot,'counterfire'),false);
});

test('a real leaping Facehugger queues its source once; the grip-priority shot fulfils that pending reaction',()=>{
  const {s,slot}=setup(),hugger=enemy(s,s.p.x+20,s.p.y,'hugger');slot.cooldown=2;
  Object.assign(hugger.motion,{phase:'leap',remaining:14,heading:Math.PI});step(s);
  assert.equal(attachedHugger(s),hugger);assert.deepEqual(slot.counterfire,[{enemyId:hugger.id,at:1}]);
  step(s);assert.equal(s.shot,1);assert.equal(slot.ammo,11);assert.equal(hugger.hp,986);
  assert.equal(attachedHugger(s),null);assert.equal(Object.hasOwn(slot,'counterfire'),false);
  assert.equal(serializeRun(copy(s)),serializeRun(s));
});

test('pause and upgrade freeze the queue, projectiles, ammo and timers; resume is deterministic',()=>{
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);claw(s,a);slot.cooldown=2;step(s);
  s.paused=true;const paused=serializeRun(s);ticks(s,80,{reload:true});assert.equal(serializeRun(s),paused);
  s.paused=false;s.state='upgrade';s.offers=['damage'];const panel=serializeRun(s);
  ticks(s,80);assert.equal(serializeRun(s),panel);s.state='run';s.offers=[];
  const resumed=copy(s);for(let i=0;i<90;i++){step(s);step(resumed);}assert.equal(serializeRun(s),serializeRun(resumed));
});

test('full projectile budget defers an eligible reaction without consuming its queue or ammunition',()=>{
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);claw(s,a);slot.cooldown=2;step(s);
  s.bullets=Array.from({length:1500},()=>({x:s.p.x,y:s.p.y,vx:0,vy:0,damage:0,life:10}));
  step(s);assert.equal(s.shot,0);assert.equal(slot.ammo,12);assert.equal(slot.counterfire.length,1);assert.equal(s.bullets.length,1500);
  s.bullets=[];step(s);assert.equal(s.shot,1);assert.equal(slot.ammo,11);
});

test('dead, out-of-range and wall-occluded attackers never authorize a wall-bypassing shot',()=>{
  for(const reason of ['dead','range','wall']){
    const {s,slot}=setup(),door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x-48,y:door.y});
    const a=enemy(s,s.p.x-55,s.p.y);claw(s,a);slot.cooldown=2;step(s);assert.equal(slot.counterfire.length,1);
    if(reason==='dead'){a.dead=true;a.hp=0;}
    if(reason==='range')a.x=s.p.x+500;
    if(reason==='wall'){Object.assign(a,{x:door.x+80,y:door.y});assert.ok(toggleDoor(s,DOOR_DEFS[0].id));}
    step(s);assert.equal(s.shot,0,reason);assert.equal(slot.ammo,12);assert.equal(Object.hasOwn(slot,'counterfire'),false);
  }
});

test('contact sources include ordinary melee, ORI charges and roster melee; enemy shots and acid do not retaliate',()=>{
  for(const type of ['spitter','ori_pressure_hunter','fr_raven','fr_runner']){
    const {s,slot}=setup();slot.cooldown=100;
    const e=enemy(s,s.p.x+20,s.p.y,type);
    if(type==='ori_pressure_hunter')Object.assign(e,{chargeTicks:2,chargeAngle:Math.PI});
    if(type==='fr_runner')Object.assign(e,{rTicks:2,rAngle:Math.PI});
    step(s);assert.equal(slot.counterfire?.[0].enemyId,e.id,type);
  }
  const {s,slot}=setup();slot.cooldown=100;s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,damage:2,life:5,kind:'kinetic'});
  step(s);assert.equal(s.p.hp,98);assert.equal(Object.hasOwn(slot,'counterfire'),false);
  s.tick=19;s.p.invuln=0;s.acid.push({x:s.p.x,y:s.p.y,r:16,until:100});step(s);
  assert.equal(s.p.hp,95);assert.equal(Object.hasOwn(slot,'counterfire'),false);
});

test('one retaliatory projectile damages a body once and does not gain the old evolved piercing',()=>{
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55),b=enemy(s,s.p.x,s.p.y+100);claw(s,a);slot.cooldown=2;step(s);step(s);
  slot.cooldown=1000;ticks(s,25);assert.equal(a.hp,986);assert.equal(b.hp,1000);assert.equal(s.bullets.length,0);
});

test('a retaliatory bullet already in flight stops at a bulkhead closed after its launch',()=>{
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);claw(s,a);slot.cooldown=2;step(s);
  const door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x-80,y:door.y});Object.assign(a,{x:door.x+80,y:door.y});
  step(s);assert.equal(s.shot,1);assert.equal(slot.ammo,11);slot.cooldown=1000;
  Object.assign(s.p,{x:door.x-48,y:door.y});assert.ok(toggleDoor(s,DOOR_DEFS[0].id));
  ticks(s,40);assert.equal(a.hp,1000);assert.equal(s.bullets.length,0);
});

test('missed sectors and unevolved pistols create no reactions; a repeat attacker cannot duplicate pending work',()=>{
  for(const evolved of [false,true]){
    const {s,slot}=setup();s.evolved=evolved;slot.cooldown=100;
    const a=enemy(s,s.p.x,s.p.y+55);claw(s,a);
    if(evolved)a.motion.heading=Math.PI/2; // locked sector points away from the player
    const hp=s.p.hp;step(s);assert.equal(Object.hasOwn(slot,'counterfire'),false);
    assert.equal(s.p.hp,evolved?hp:hp-a.damage);
  }
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);slot.cooldown=100;claw(s,a);step(s);
  const queued=slot.counterfire;claw(s,a);step(s);assert.equal(slot.counterfire,queued);assert.deepEqual(queued,[{enemyId:a.id,at:1}]);
});

test('legacy saves invent no attacks; malformed, incompatible, expired or future queues are rejected',()=>{
  const old=setup().s;assert.equal(Object.hasOwn(copy(old).p,'counterfire'),false);
  const {s,slot}=setup(),a=enemy(s,s.p.x,s.p.y+55);claw(s,a);slot.cooldown=2;step(s);
  for(const mutate of [
    d=>d.p.counterfire[0].at++,d=>d.p.counterfire[0].enemyId=0,d=>d.p.counterfire[0].enemyId=d.nextId,
    d=>d.p.counterfire[0].extra=1,d=>d.p.counterfire.push({...d.p.counterfire[0]}),
    d=>d.p.counterfire=Array.from({length:17},(_,i)=>({enemyId:i+1,at:1})),
    d=>d.evolved=false,d=>d.state='dead',d=>d.tick+=600,d=>d.enemies=[],
    d=>{d.tick=2;d.p.counterfire[0].at=2;const id=d.nextId++;d.enemies.push({...d.enemies[0],id});d.p.counterfire.push({enemyId:id,at:1});},
    d=>{d.weaponId='weapon_m41a';d.p.mag=30;},
  ]){const doc=JSON.parse(serializeRun(s));mutate(doc.run);assert.throws(()=>restoreRun(JSON.stringify(doc)),/Sauvegarde invalide/);}
});

test('death, second wind, incompatible equipment and exact expiry clear pending reactions safely',()=>{
  for(const kind of ['death','revive','incompatible','expiry','timeout']){
    const {s,slot}=setup(132,false,kind==='timeout'?HUNT_MISSION:'mission_extract'),a=enemy(s,s.p.x,s.p.y+55);
    if(kind==='timeout')s.tick=HUNT.durationTicks-2;
    claw(s,a);slot.cooldown=1000;step(s);
    assert.equal(serializeRun(copy(s)),serializeRun(s));
    if(kind==='death'||kind==='revive'){
      s.p.hp=1;s.p.invuln=0;if(kind==='revive')s.extraPassives.passive_second_wind=5;
      s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:2,damage:2,kind:'kinetic'});
    }
    if(kind==='incompatible')s.evolved=false;
    if(kind==='expiry')s.tick=600;
    step(s);assert.equal(Object.hasOwn(slot,'counterfire'),false,kind);
    if(kind==='death'||kind==='timeout')assert.equal(s.state,'dead');
    if(kind==='revive')assert.equal(s.passiveState.secondWindUsed,true);
    assert.equal(serializeRun(copy(s)),serializeRun(s));
  }
});
