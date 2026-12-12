import test from "node:test";
import assert from "node:assert/strict";
import {create,step,addEnemy,equipWeapon,raisePassive,DOOR_DEFS,doorCenter,toggleDoor,snapshot} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {UTILITY_EVOLUTIONS,empChain,acidShieldActive} from "./utility-evolutions.mjs";
import {drawUtilityEffect,drawAcidShield} from "./utility-art.mjs";
import {HUNT,HUNT_MISSION} from "./hunt.mjs";
const emp="weapon_em_pulse",neutral="weapon_acid_neutralizer";
function quiet(id,evolved=true,mission="mission_extract"){const s=create(132,id,mission);s.nextSpawn=1e9;s.enemies=[];s.evolved=evolved;for(const w of s.supportWeapons)w.reload=9999;return s;}
function enemy(s,type,dx){const e=addEnemy(s,type,s.p.x+dx,s.p.y);assert(e);return e;}
function protect(){const s=quiet(neutral);s.acid.push({x:s.p.x+10,y:s.p.y,r:12,until:1000});step(s);assert(acidShieldActive(s));s.p.cooldown=9999;return s;}
const shot=(s,kind)=>s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:5,damage:9,...(kind?{kind}:{})});

test("evolved IEM reaches a bounded chain beyond the initial range, with no damage or xeno effects",()=>{
  const s=quiet(emp),targets=[180,330,480,630,780,930].map(d=>enemy(s,"security_synth",d));
  const xeno=enemy(s,"warrior",250),hp=targets.map(e=>e.hp);step(s);
  assert(targets.slice(0,5).every(e=>e.stunUntil>s.tick));assert.equal(targets[5].stunUntil,undefined);
  assert.equal(xeno.stunUntil,undefined);assert.deepEqual(targets.map(e=>e.hp),hp);assert.equal(xeno.hp,34);
  assert.equal(s.effects.filter(e=>e.kind==="emp_chain").length,4);assert.equal(s.p.ammo,1);assert.equal(s.bullets.length,0);
  const back=restoreRun(serializeRun(s));for(let n=0;n<40;n++){step(s);step(back);assert.equal(snapshot(back),snapshot(s));}
});
test("chain selection is deterministic, includes the exact 160px link, and never reuses a contact",()=>{
  const a={id:1,type:"security_synth",hp:10,x:0,y:0},b={id:3,type:"security_synth",hp:10,x:160,y:0},c={id:2,type:"security_synth",hp:10,x:0,y:160};
  assert.deepEqual(empChain([b,a,c],a,()=>true).map(e=>e.id),[1,2]);
  assert.deepEqual(empChain([a,b],a,()=>true).map(e=>e.id),[1,3]);b.x+=.001;assert.equal(empChain([a,b],a,()=>true).length,1);
  b.x=20;assert.equal(empChain([a,b],a,()=>false).length,1);
  for(const count of [1,100,500]){
    const pool=Array.from({length:count},(_,id)=>({id:id+1,type:"security_synth",hp:10,x:id%10,y:Math.floor(id/10)}));
    const before=JSON.stringify(pool);assert.equal(empChain(pool,pool[0],()=>true).length,Math.min(count,5));assert.equal(JSON.stringify(pool),before);
  }
});
test("support IEM uses its own evolved state and preserves the chain through a save",()=>{
  const s=quiet("weapon_m41a",false);s.p.reload=9999;assert(equipWeapon(s,emp));const slot=s.supportWeapons.find(w=>w.weaponId===emp);slot.evolved=true;
  const first=enemy(s,"security_synth",180),second=enemy(s,"security_synth",330);step(s);
  assert(first.stunUntil>s.tick&&second.stunUntil>s.tick);assert.equal(slot.ammo,1);assert.equal(s.p.ammo,30);
  assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
});
test("synthetic roster attacks are interrupted without damaging their bodies",()=>{
  const s=quiet(emp,true,"mission_salvage"),e=enemy(s,"fr_ash",100);const hp=e.hp;
  e.rWindup=10;e.rTicks=10;step(s);assert(e.stunUntil>s.tick);assert.equal(e.rWindup,0);assert.equal(e.rTicks,0);assert.equal(e.hp,hp);
});
test("a closed bulkhead interrupts a real evolved IEM chain",()=>{
  const s=quiet(emp),door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x-80,y:door.y});assert(toggleDoor(s,DOOR_DEFS[0].id));
  const one=enemy(s,"security_synth",30),two=enemy(s,"security_synth",130);step(s);
  assert(one.stunUntil>s.tick);assert.equal(two.stunUntil,undefined);assert.equal(s.effects.filter(e=>e.kind==="emp_chain").length,0);
});
test("ordinary IEM keeps its local area, and no synthetic means no shot or ammunition used",()=>{
  const s=quiet(emp,false),one=enemy(s,"security_synth",100),two=enemy(s,"security_synth",200);step(s);
  assert(one.stunUntil>s.tick&&two.stunUntil>s.tick);assert.equal(s.effects.filter(e=>e.kind==="emp_chain").length,0);
  const empty=quiet(emp);enemy(empty,"warrior",100);step(empty);assert.equal(empty.p.ammo,2);assert.equal(empty.shot,0);assert.equal(empty.effects.length,0);
});
test("a stronger existing stun is not shortened and effect pools remain bounded",()=>{
  const s=quiet(emp),e=enemy(s,"security_synth",100);e.stunUntil=1000;
  s.effects=Array.from({length:300},()=>({x:s.p.x,y:s.p.y,angle:0,range:1,half:1,until:100}));step(s);
  assert.equal(e.stunUntil,1000);assert.equal(s.effects.length,300);
  const acid=quiet(neutral);acid.effects=structuredClone(s.effects);acid.acid.push({x:acid.p.x,y:acid.p.y,r:10,until:200});step(acid);
  assert.equal(acid.effects.length,300);assert(acidShieldActive(acid));
});
test("evolved neutralizer protects puddles and both acid shot types until the exact expiry tick",()=>{
  const s=protect();assert.equal(s.acidShieldUntil-s.tick,120);assert.equal(s.p.ammo,1);assert.equal(s.acid.length,0);
  s.acid.push({x:s.p.x,y:s.p.y,r:20,until:1000});shot(s);step(s);shot(s,"gland_acid");step(s);
  for(let n=0;n<17;n++)step(s);assert.equal(s.tick,20);assert.equal(s.p.hp,100);assert.equal(s.stats.acid,0);
  s.tick=s.acidShieldUntil-2;shot(s);step(s);assert.equal(s.p.hp,100);
  shot(s,"gland_acid");step(s);assert.equal(s.acidShieldUntil,0);assert.equal(s.p.hp,91);assert.equal(s.stats.acid,9);
});
test("the shield is acid-specific and normal or empty neutralizers grant no immunity",()=>{
  const s=protect();shot(s,"kinetic");step(s);assert.equal(s.p.hp,91);assert.equal(s.stats.acid,0);
  const basic=quiet(neutral,false);basic.acid.push({x:basic.p.x,y:basic.p.y,r:10,until:100});step(basic);assert.equal(basic.acidShieldUntil,0);
  const empty=quiet(neutral);step(empty);assert.equal(empty.p.ammo,2);assert.equal(empty.acidShieldUntil,0);
  empty.acid.push({x:empty.p.x,y:empty.p.y,r:10,until:empty.tick});step(empty);assert.equal(empty.p.ammo,2);assert.equal(empty.acidShieldUntil,0);
});
test("neutralization remains local and cannot consume acid behind a closed bulkhead",()=>{
  const s=quiet(neutral),door=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:door.x-48,y:door.y});assert(toggleDoor(s,DOOR_DEFS[0].id));
  s.acid.push({x:door.x+48,y:door.y,r:12,until:100});step(s);assert.equal(s.acid.length,1);assert.equal(s.p.ammo,2);assert.equal(s.acidShieldUntil,0);
});
test("primary and support shields resume exactly and freeze during pause or choices",()=>{
  for(const secondary of [false,true]){
    let s;
    if(secondary){s=quiet("weapon_m41a",false);s.p.reload=9999;assert(equipWeapon(s,neutral));s.supportWeapons.find(w=>w.weaponId===neutral).evolved=true;s.acid.push({x:s.p.x,y:s.p.y,r:10,until:1000});step(s);s.supportWeapons.find(w=>w.weaponId===neutral).cooldown=9999;}
    else s=protect();
    const saved=serializeRun(s),back=restoreRun(saved);assert.equal(serializeRun(back),saved);
    s.paused=true;const stopped=serializeRun(s);for(let n=0;n<5;n++)step(s);assert.equal(serializeRun(s),stopped);s.paused=false;
    s.state="upgrade";s.offers=["heal"];const choice=serializeRun(s);for(let n=0;n<5;n++)step(s);assert.equal(serializeRun(s),choice);s.state="run";s.offers=[];
    for(let n=0;n<125;n++){step(s);step(back);assert.equal(snapshot(back),snapshot(s));}
    assert.equal(s.acidShieldUntil,0);
  }
});
test("old saves migrate an inactive shield and forged timers or chain geometry are rejected",()=>{
  const s=protect(),raw=JSON.parse(serializeRun(s));delete raw.run.acidShieldUntil;assert.equal(restoreRun(JSON.stringify(raw)).acidShieldUntil,0);
  for(const change of [d=>d.acidShieldUntil=-1,d=>d.acidShieldUntil=d.tick,d=>d.acidShieldUntil=d.tick+121,d=>d.evolved=false]){
    const d=JSON.parse(serializeRun(s));change(d.run);assert.throws(()=>restoreRun(JSON.stringify(d)),/anti-acide/);
  }
  const e=quiet(emp);enemy(e,"security_synth",100);enemy(e,"security_synth",250);step(e);
  const d=JSON.parse(serializeRun(e));d.run.effects.find(x=>x.kind==="emp_chain").range=161;assert.throws(()=>restoreRun(JSON.stringify(d)),/liaison IEM/);
});
test("the exact shield boundary is cleaned before terminal or chest-choice early returns",()=>{
  const hunt=create(132,"weapon_m41a",HUNT_MISSION);assert(equipWeapon(hunt,neutral));hunt.supportWeapons.find(w=>w.weaponId===neutral).evolved=true;
  hunt.tick=HUNT.durationTicks-1;hunt.acidShieldUntil=HUNT.durationTicks;step(hunt);assert.equal(hunt.acidShieldUntil,0);assert.equal(hunt.state,"dead");assert(restoreRun(serializeRun(hunt)));
  const s=quiet(neutral,true,"mission_survival");s.p.rank=8;assert(equipWeapon(s,emp));s.supportWeapons.find(w=>w.weaponId===emp).rank=8;
  for(const id of ["passive_filter","passive_processor"])for(let n=0;n<3;n++)assert(raisePassive(s,id));
  s.evolved=false;s.p.cooldown=999;s.tick=1;s.acidShieldUntil=2;s.evolved=true; // Shield was cast before another weapon became eligible.
  assert(equipWeapon(s,"weapon_m56"));s.supportWeapons.find(w=>w.weaponId==="weapon_m56").rank=8;for(let n=0;n<3;n++)assert(raisePassive(s,"passive_stabilizer"));
  s.chests.push({x:s.p.x,y:s.p.y,kind:"elite"});step(s);assert.equal(s.acidShieldUntil,0);assert.equal(s.state,"upgrade");assert(restoreRun(serializeRun(s)));
});
test("separate original utility effects honor reduced motion and do not mutate saved gameplay",()=>{
  const calls=[],ctx=new Proxy({},{get:(_o,k)=>(...args)=>{for(const n of args)if(typeof n==='number')assert(Number.isFinite(n));calls.push(k);}});
  const s=protect(),before=snapshot(s);assert(drawAcidShield(ctx,s,true));
  const e={kind:"emp_chain",x:1,y:2,angle:0,range:100,until:20};for(const reduced of [false,true])assert(drawUtilityEffect(ctx,e,1,reduced));assert.equal(drawUtilityEffect(ctx,{...e,kind:"emp"},1),false);
  assert(calls.includes("fillText")&&calls.includes("lineTo"));assert.equal(snapshot(s),before);
});
