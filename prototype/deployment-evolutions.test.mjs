import test from 'node:test';
import assert from 'node:assert/strict';
import {create,step,addEnemy,deploy,raisePassive,equipWeapon,center,fits,DOOR_DEFS,doorCenter,toggleDoor} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {DEPLOYMENTS,sentryCapacity,circuitLifetime,circuitInterval,sentryNetwork,barrageLine,sentryIntegrity} from './deployment-evolutions.mjs';
import {passiveEffectText} from './passives.mjs';

const setup=(id='weapon_sentry',evolved=true)=>{
  const s=create(132,id,'mission_extract','marine');s.nextSpawn=1e9;s.evolved=evolved;
  return s;
};
function circuits(s,n){for(let k=0;k<n;k++)assert.ok(raisePassive(s,'passive_circuits'));}
function enemy(s,x=s.p.x+100,y=s.p.y){const e=addEnemy(s,'warrior',x,y);assert.ok(e);e.hp=10000;e.speed=0;return e;}
const replay=s=>restoreRun(serializeRun(s));
function ticks(s,n,input={}){for(let k=0;k<n;k++)step(s,input);}

test('network places two separated crossfire sources for one charge, with atomic space/cap reservation',()=>{
  const s=setup();circuits(s,3);enemy(s);step(s);
  assert.equal(s.p.ammo,0);assert.equal(s.shot,1);assert.equal(s.sentries.length,2);
  assert.deepEqual(s.sentries.map(t=>t.channel),['A','B']);
  const [a,b]=s.sentries;assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=24);
  assert.notEqual(a.heading,b.heading);assert.ok(a.ammo<45&&b.ammo<45,'both crossfire sources shoot');
  assert.ok(s.sentries.every(t=>fits(s.grid,t.x,t.y,12)));
  assert.equal(a.expires-s.tick,circuitLifetime(1800,3));
  assert.equal(a.nextShot-s.tick,circuitInterval(12,3));
  const copy=replay(s);for(let k=0;k<35;k++){step(s);step(copy);}assert.equal(serializeRun(copy),serializeRun(s));

  const crowded=setup();circuits(crowded,4);assert.ok(deploy(crowded));enemy(crowded);step(crowded);
  assert.equal(crowded.sentries.length,1);assert.equal(crowded.p.ammo,1);assert.equal(crowded.shot,0);
  const wall=setup();Object.assign(wall.p,center(8,13));enemy(wall);step(wall);
  assert.equal(wall.sentries.length,0);assert.equal(wall.p.ammo,1);assert.equal(wall.shot,0);
  assert.equal(sentryNetwork({p:{x:0,y:0},sentries:[],enemies:[]},0,3,p=>p.y>0),null);
  assert.equal(sentryNetwork({p:{x:0,y:0},sentries:[],enemies:[{x:0,y:36,r:10}]},0,3,()=>true),null,'an occupied site refuses both sources');
});

test('Circuits rank5 permits exactly A/B/C; old saves retain lifetime, new wear validates and no fourth source exists',()=>{
  const s=setup();circuits(s,5);assert.ok(deploy(s));enemy(s);step(s);
  assert.equal(s.sentries.length,3);assert.deepEqual(s.sentries.map(t=>t.channel),['A','B','C']);
  s.deployReady=s.tick;assert.equal(deploy(s),false);assert.equal(sentryCapacity(4),2);assert.equal(sentryCapacity(5),3);
  assert.match(passiveEffectText('passive_circuits',5),/3 instances/);
  assert.equal(replay(s).sentries.length,3);
  const doc=JSON.parse(serializeRun(s));
  for(const t of doc.run.sentries){delete t.corrosionTicks;delete t.channel;}
  const life=doc.run.sentries.map(t=>t.expires),old=restoreRun(JSON.stringify(doc));
  assert.deepEqual(old.sentries.map(t=>t.expires),life,'migration never extends an already deployed lifetime');
  assert.deepEqual(old.sentries.map(t=>t.channel),['A','B','C']);
  assert.ok(old.sentries.every(t=>t.corrosionTicks===0));
  for(const invalid of [-1,DEPLOYMENTS.corrosionTicks+1,.5]){
    const bad=JSON.parse(serializeRun(s));bad.run.sentries[0].corrosionTicks=invalid;
    assert.throws(()=>restoreRun(JSON.stringify(bad)),/corrosion/);
  }
  const duplicate=JSON.parse(serializeRun(s));duplicate.run.sentries[2].channel='A';
  assert.throws(()=>restoreRun(JSON.stringify(duplicate)),/canal/);
  const fourth=JSON.parse(serializeRun(s));fourth.run.sentries.push({...fourth.run.sentries[0]});
  assert.throws(()=>restoreRun(JSON.stringify(fourth)),/sentries/);
});

test('corrosion accumulates once per tick, pauses and resumes, destroys at its bound; Circuits3 blocks further wear',()=>{
  const s=setup('weapon_m41a',false);s.p.reload=10000;s.p.invuln=10000;assert.ok(deploy(s));
  for(let k=0;k<5;k++)s.acid.push({x:s.p.x,y:s.p.y,r:18,until:10000});
  ticks(s,50);assert.equal(s.sentries[0].corrosionTicks,50);
  assert.equal(sentryIntegrity(s.sentries[0]),1-50/180);
  s.paused=true;const paused=serializeRun(s);ticks(s,10);assert.equal(serializeRun(s),paused);s.paused=false;
  const copy=replay(s);for(let k=0;k<129;k++){step(s);step(copy);}assert.equal(serializeRun(s),serializeRun(copy));
  assert.equal(s.sentries[0].corrosionTicks,179);step(s);assert.equal(s.sentries.length,0);

  const protectedRun=setup('weapon_m41a',false);protectedRun.p.reload=10000;protectedRun.p.invuln=10000;
  assert.ok(deploy(protectedRun));protectedRun.sentries[0].corrosionTicks=40;circuits(protectedRun,3);
  protectedRun.acid.push({x:protectedRun.p.x,y:protectedRun.p.y,r:18,until:10000});
  const expires=protectedRun.sentries[0].expires;ticks(protectedRun,200);
  assert.equal(protectedRun.sentries.length,1);assert.equal(protectedRun.sentries[0].corrosionTicks,40,'protection does not repair prior wear');
  assert.equal(protectedRun.sentries[0].expires,expires,'acquisition does not refill lifetime');
});

test('evolved mine trail needs actual movement, no target; blocked or stationary steps spend nothing',()=>{
  const s=setup('weapon_mines');step(s);assert.equal(s.mines.length,0);assert.equal(s.p.ammo,2);
  step(s,{x:1});assert.equal(s.mines.length,1);assert.equal(s.p.ammo,1);assert.equal(s.shot,1);
  s.p.cooldown=0;step(s);assert.equal(s.mines.length,1);assert.equal(s.p.ammo,1);
  step(s,{x:1});assert.equal(s.mines.length,1,'no stacking mines within 24 px');
  for(let k=0;k<15;k++){s.p.cooldown=0;step(s,{x:1});}
  assert.equal(s.mines.length,2);assert.equal(s.p.ammo,0);assert.ok(s.p.reload>0);
  const copy=replay(s);for(let k=0;k<25;k++){step(s,{x:1});step(copy,{x:1});}assert.equal(serializeRun(copy),serializeRun(s));

  const blocked=setup('weapon_mines');Object.assign(blocked.p,center(2,13));step(blocked,{x:-1});
  // Some movement towards the wall is legal; once flush against it, no newly forced shot may occur.
  ticks(blocked,20,{x:-1});blocked.mines=[];blocked.p.ammo=2;blocked.p.reload=0;blocked.p.cooldown=0;
  step(blocked,{x:-1});assert.equal(blocked.mines.length,0);assert.equal(blocked.p.ammo,2);
  const full=setup('weapon_mines');for(let k=0;k<DEPLOYMENTS.mines;k++)full.mines.push({x:100+k*25,y:600,armAt:10000,until:10000,damage:1,blast:20});
  step(full,{x:1});assert.equal(full.mines.length,12);assert.equal(full.p.ammo,2);
});

test('secondary evolved mines seed by movement independently of the primary target and cadence',()=>{
  const s=setup('weapon_motion_tracker',false);assert.ok(equipWeapon(s,'weapon_mines'));const slot=s.supportWeapons[0];slot.evolved=true;
  step(s,{y:1});assert.equal(s.mines.length,1);assert.equal(slot.ammo,1);
  assert.equal(slot.cooldown,180);assert.ok(s.radarUntil>s.tick,'primary sensor still works');
});

test('APC evolution reserves three timed line impacts atomically, obeys walls/budgets, then damages along the line',()=>{
  const s=setup('weapon_apc_support');const targets=[70,126,182].map(x=>enemy(s,s.p.x+x,s.p.y));step(s);
  assert.equal(s.strikes.length,3);assert.equal(s.p.ammo,0);assert.equal(s.shot,1);
  assert.deepEqual(s.strikes.map(a=>a.at),[91,106,121]);
  assert.equal(new Set(s.strikes.map(a=>a.y)).size,1);
  assert.equal(s.strikes[1].x-s.strikes[0].x,56);assert.equal(s.strikes[2].x-s.strikes[1].x,56);
  const copy=replay(s);for(let k=0;k<125;k++){step(s);step(copy);}assert.equal(serializeRun(copy),serializeRun(s));
  assert.ok(targets.every(e=>e.hp<10000));assert.equal(s.strikes.length,0);

  const full=setup('weapon_apc_support');enemy(full);for(let k=0;k<4;k++)full.strikes.push({x:full.p.x,y:full.p.y,at:10000,damage:1,blast:20});
  step(full);assert.equal(full.strikes.length,4);assert.equal(full.p.ammo,1);assert.equal(full.shot,0);
  assert.equal(barrageLine({p:{x:0,y:0},tick:0,strikes:[]},{x:100,y:0},0,p=>p.x<150),null,'one invalid point rejects the entire barrage');
  const wall=setup('weapon_apc_support'),door=doorCenter(DOOR_DEFS[0]);
  Object.assign(wall.p,{x:door.x-48,y:door.y});assert.ok(toggleDoor(wall,DOOR_DEFS[0].id));
  Object.assign(wall.p,{x:door.x-120,y:door.y});enemy(wall,door.x-40,door.y);step(wall);
  assert.equal(wall.strikes.length,0);assert.equal(wall.p.ammo,1,'a visible target cannot place the third impact through a closed door');
});
