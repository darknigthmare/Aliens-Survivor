import test from 'node:test';
import assert from 'node:assert/strict';
import {create,step,addEnemy,equipWeapon,center,DOOR_DEFS,doorCenter,toggleDoor,WEAPON_DEFS,deploy} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {EVOLUTION_LIMITS,orbitPosition,layFireWall} from './weapon-evolutions.mjs';
import {drawEvolutionZone,drawEvolutionProjectile} from './ordnance-art.mjs';
const setup=weapon=>{const s=create(131,weapon,'mission_extract','marine');s.nextSpawn=1e9;s.evolved=true;return s;};
const enemy=(s,x,y)=>{const e=addEnemy(s,'warrior',x,y);assert.ok(e);e.hp=1000;e.speed=0;return e;};
const resume=s=>restoreRun(serializeRun(s));
function ticks(s,n,input={}){for(let k=0;k<n;k++)step(s,input);}

test('M41A fan rounds each pierce once, never hit the same body twice, and resume after the first hit',()=>{
 const s=setup('weapon_m41a'),targets=[80,125,170].map(d=>enemy(s,s.p.x+d,s.p.y));step(s);
 assert.equal(s.bullets.length,3);assert.equal(s.p.ammo,29);assert.equal(new Set(s.bullets.map(b=>b.vy)).size,3);
 assert.ok(s.bullets.every(b=>b.pierce===1&&b.hitIds.length===0));
 s.bullets=s.bullets.filter(b=>Math.abs(b.vy)<1e-8);s.p.cooldown=1000;
 while(!s.bullets[0].hitIds.length)step(s);
 assert.equal(targets[0].hp,992);const copy=resume(s);
 for(let k=0;k<30;k++){step(s);step(copy);}
 assert.equal(targets[0].hp,992);assert.equal(targets[1].hp,992);assert.equal(targets[2].hp,1000);
 assert.equal(s.bullets.length,0);assert.equal(serializeRun(copy),serializeRun(s));
});

test('M56 one cannon fires one round per cadence while alternating three contacts; secondary state is independent',()=>{
 for(const secondary of [false,true]){
  const s=setup(secondary?'weapon_motion_tracker':'weapon_m56');
  let slot=s.p;if(secondary){assert.ok(equipWeapon(s,'weapon_m56'));slot=s.supportWeapons[0];slot.evolved=true;s.evolved=false;}
  const targets=[[100,0],[120,45],[145,-35]].map(([x,y])=>enemy(s,s.p.x+x,s.p.y+y));
  const ids=[];
  for(let k=0;k<6;k++){slot.cooldown=0;const shots=s.shot;step(s);ids.push(slot.smartgunTarget);assert.equal(s.shot-shots,1,'one M56 firing source, detector uses no ballistic shot');}
  assert.deepEqual(ids,targets.map(e=>e.id).concat(targets.map(e=>e.id)));assert.equal(slot.ammo,54);
  const copy=resume(s);for(let n=0;n<40;n++){step(s);step(copy);}assert.equal(serializeRun(copy),serializeRun(s));
 }
});

test('M56 skips a dead or occluded contact without a stale lock, and old evolved saves acquire state on the next shot',()=>{
 const s=setup('weapon_m56'),one=enemy(s,s.p.x+85,s.p.y),two=enemy(s,s.p.x+130,s.p.y+42);step(s);
 assert.equal(s.p.smartgunTarget,one.id);s.enemies=s.enemies.filter(e=>e!==one);s.p.cooldown=0;step(s);assert.equal(s.p.smartgunTarget,two.id);
 const doc=JSON.parse(serializeRun(s));delete doc.run.p.smartgunTarget;const old=restoreRun(JSON.stringify(doc));old.p.cooldown=0;step(old);assert.equal(old.p.smartgunTarget,two.id);
});

test('M240 leaves bounded persistent fire behind travel, overlapping patches pulse only once per enemy',()=>{
 const s=setup('weapon_m240');enemy(s,s.p.x+90,s.p.y);step(s);s.p.cooldown=1000;
 const fires=s.zones.filter(z=>z.kind==='fire');assert.equal(fires.length,3);assert.ok(fires.every(z=>z.x<s.p.x&&z.lightRadius===100));
 const victim=enemy(s,fires[1].x,fires[1].y);const hp=victim.hp;
 ticks(s,28);assert.equal(victim.hp,hp);step(s);assert.equal(victim.hp,hp-4,'overlapping wall patches do not triple the burn');
 const copy=resume(s);for(let n=0;n<90;n++){step(s);step(copy);}assert.equal(serializeRun(copy),serializeRun(s));
 for(let n=0;n<40;n++)layFireWall(s,10,5,0,()=>true);
 assert.equal(s.zones.filter(z=>z.kind==='fire').length,EVOLUTION_LIMITS.fireZones);
});

test('M240 wall placement and damage respect a closed bulkhead',()=>{
 const s=setup('weapon_m240'),def=DOOR_DEFS[0],door=doorCenter(def);Object.assign(s.p,{x:door.x+48,y:door.y});
 assert.ok(toggleDoor(s,def.id));enemy(s,s.p.x+60,s.p.y);step(s);assert.equal(s.zones.filter(z=>z.kind==='fire').length,0,'fire cannot be laid through the wall behind the Marine');
});

test('evolved grenades launch three separate parents, then exactly three non-recursive fragments each',()=>{
 const s=setup('weapon_grenades');enemy(s,s.p.x+130,s.p.y);step(s);s.p.cooldown=1000;
 assert.equal(s.bullets.length,3);assert.equal(s.p.ammo,2);assert.ok(s.bullets.every(b=>b.kind==='grenade'&&b.fragments===3));
 const copy=resume(s);let fragments=0,bursts=0;
 for(let n=0;n<100;n++){
  const old=s.bullets.filter(b=>b.kind==='fragment').length;step(s);step(copy);
  const now=s.bullets.filter(b=>b.kind==='fragment').length;if(now>old)fragments+=now-old;
  bursts=Math.max(bursts,s.effects.filter(e=>e.kind==='grenade_burst').length);
  assert.ok(s.bullets.filter(b=>b.kind==='fragment').every(b=>!Object.hasOwn(b,'fragments')&&!Object.hasOwn(b,'blast')));
 }
 assert.equal(fragments,9);assert.ok(bursts<=3);assert.equal(s.bullets.length,0);assert.equal(serializeRun(copy),serializeRun(s));
});

test('grenade impact occurs once against a wall and fragments are removed by solid terrain',()=>{
 const s=setup('weapon_grenades'),door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x-80,y:door.y});enemy(s,door.x+80,door.y);step(s);s.p.cooldown=1000;
 Object.assign(s.p,{x:door.x-48,y:door.y});assert.ok(toggleDoor(s,DOOR_DEFS[0].id));
 let totalBursts=0;const seen=new Set();
 for(let n=0;n<100;n++){step(s);for(const e of s.effects)if(e.kind==='grenade_burst'&&!seen.has(e)){seen.add(e);totalBursts++;}}
 assert.equal(totalBursts,3);assert.equal(s.bullets.length,0);
});

test('flare halo has three separately positioned sources, follows the player, pauses, expires and resumes identically',()=>{
 const s=setup('weapon_flare');enemy(s,s.p.x+130,s.p.y);step(s);
 assert.equal(s.zones.length,3);assert.ok(s.zones.every(z=>z.kind==='flare_orbit'&&z.lightRadius>z.orbitRadius));assert.equal(s.p.ammo,3);
 step(s,{x:1,y:.3});for(const z of s.zones)assert.deepEqual({x:z.x,y:z.y},orbitPosition(s.p,z,s.tick));
 const copy=resume(s);s.paused=true;const stopped=serializeRun(s);ticks(s,20,{x:1});assert.equal(serializeRun(s),stopped);s.paused=false;
 for(let n=0;n<90;n++){step(s,{y:1});step(copy,{y:1});}assert.equal(serializeRun(copy),serializeRun(s));
 assert.equal(s.zones.filter(z=>z.kind==='flare_orbit').length,3);assert.equal(s.p.ammo,3,'no extra volleys while halo is active');
 s.p.reload=1000;s.p.cooldown=1000;ticks(s,100);assert.equal(s.zones.filter(z=>z.kind==='flare_orbit').length,0);
});

test('orbital sources behind a wall become inactive without damaging through it',()=>{
 const s=setup('weapon_flare'),door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x+48,y:door.y});enemy(s,s.p.x+80,s.p.y);step(s);
 assert.ok(toggleDoor(s,DOOR_DEFS[0].id));s.zones[0].orbitPhase=Math.PI;step(s);
 assert.equal(s.zones[0].active,false);assert.equal(resume(s).zones[0].active,false);
});

test('evolution save validators reject recursive fragments, impossible smartgun locks and excessive zone pools',()=>{
 const grenade=setup('weapon_grenades');enemy(grenade,grenade.p.x+80,grenade.p.y);step(grenade);
 const document=JSON.parse(serializeRun(grenade));document.run.bullets[0].fragments=4;assert.throws(()=>restoreRun(JSON.stringify(document)),/Sauvegarde invalide/);
 const orbit=setup('weapon_flare');enemy(orbit,orbit.p.x+100,orbit.p.y);step(orbit);const base=JSON.parse(serializeRun(orbit));
 for(const change of [d=>d.zones.push({...d.zones[0]}),d=>d.zones[0].orbitRadius=500,d=>d.zones[0].active='yes',d=>d.zones[0].bornAt=d.tick+1,d=>d.p.smartgunTarget=1]){
  const corrupt=structuredClone(base);change(corrupt.run);assert.throws(()=>restoreRun(JSON.stringify(corrupt)),/Sauvegarde invalide/);
 }
});

test('evolved ballistic volleys obey the projectile cap without consuming a partial volley',()=>{
 const s=setup('weapon_m41a');enemy(s,s.p.x+100,s.p.y);
 s.bullets=Array.from({length:1499},()=>({x:s.p.x,y:s.p.y,vx:0,vy:0,damage:0,life:100}));step(s);
 assert.equal(s.p.ammo,30);assert.equal(s.bullets.length,1499);
});

test('new VFX are separate effects, skip inactive sources and respect reduced motion without changing state',()=>{
 const calls=[],ctx=new Proxy({createRadialGradient(){return{addColorStop(){}};}},{get(o,k){return o[k]??((...args)=>{for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n));calls.push(k);});}});
 const zone={kind:'fire',x:10,y:12,r:22,lightRadius:100},before=JSON.stringify(zone);
 assert.equal(drawEvolutionZone(ctx,zone,10,null,true),true);assert.equal(JSON.stringify(zone),before);assert.ok(calls.includes('quadraticCurveTo'));
 const count=calls.length;assert.equal(drawEvolutionZone(ctx,{...zone,active:false},10,null),true);assert.equal(calls.length,count);
 const fragment={kind:'fragment',x:1,y:2,vx:260,vy:0};assert.ok(drawEvolutionProjectile(ctx,fragment));assert.equal(drawEvolutionProjectile(ctx,{...fragment,kind:'grenade'}),false);
});

test('M41A penetration never crosses a closed bulkhead',()=>{
 const s=setup('weapon_m41a'),door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x-80,y:door.y});const target=enemy(s,door.x+80,door.y);step(s);s.p.cooldown=1000;
 Object.assign(s.p,{x:door.x-48,y:door.y});assert.ok(toggleDoor(s,DOOR_DEFS[0].id));ticks(s,40);assert.equal(target.hp,1000);assert.equal(s.bullets.length,0);
});

test('grenade fragment kills count as explosive once and corrupt recursive children cannot be resumed',()=>{
 const s=setup('weapon_grenades'),e=enemy(s,s.p.x+80,s.p.y);e.hp=1;s.p.cooldown=1000;
 s.bullets.push({x:e.x,y:e.y,vx:260,vy:0,damage:2,life:24,kind:'fragment'});step(s);
 assert.equal(s.kills,1);assert.equal(s.stats.explosive,1);step(s);assert.equal(s.stats.explosive,1);
 const t=setup('weapon_grenades');enemy(t,t.p.x+100,t.p.y);step(t);t.p.cooldown=1000;
 while(!t.bullets.some(b=>b.kind==='fragment'))step(t);
 const saved=JSON.parse(serializeRun(t)),fragment=saved.run.bullets.find(b=>b.kind==='fragment');fragment.fragments=3;
 assert.throws(()=>restoreRun(JSON.stringify(saved)),/Sauvegarde invalide/);
});

test('shared projectile budget also protects secondary weapons and sentries from overflow',()=>{
 const s=setup('weapon_m41a');assert.ok(equipWeapon(s,'weapon_m56'));assert.ok(equipWeapon(s,'weapon_grenades'));
 enemy(s,s.p.x+100,s.p.y);assert.ok(deploy(s));s.bullets=Array.from({length:1500},()=>({x:s.p.x,y:s.p.y,vx:0,vy:0,damage:0,life:100}));
 step(s);assert.equal(s.bullets.length,1500);assert.equal(s.p.ammo,30);assert.equal(s.supportWeapons[0].ammo,60);assert.equal(s.supportWeapons[1].ammo,3);assert.equal(s.sentries[0].ammo,45);
});


test('a stationary M240 lays its wall behind actual aim rather than an uninitialized travel heading',()=>{
 const s=setup('weapon_m240');enemy(s,s.p.x-90,s.p.y);step(s);
 assert.equal(s.p.marineLastStep,-1);assert.equal(s.zones.filter(z=>z.kind==='fire').length,3);assert.ok(s.zones.every(z=>z.x>s.p.x));
});
