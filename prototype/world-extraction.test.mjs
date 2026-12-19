import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,stepWorld,boardOrLeave,interact,nearbyAction,encodeWorld,decodeWorld,blocked} from "./world-engine.mjs";
import {hadleyHorde as world,chooseHorde,hordeNeeded,HORDE} from "./world-horde.mjs";
import {cancelChest} from "./world-rewards.mjs";
import {observeField,consumeField} from "./field-cues.mjs";

function platform() {
  const s=beginWorld(world);
  Object.assign(s.player,{x:world.extraction.x,y:world.extraction.y});
  s.time=s.horde.elapsed=900;
  s.horde.nextSpawn=s.horde.nextElite=1e6;
  return s;
}
const step=(s,n,input={})=>{for(let i=0;i<n;i++)stepWorld(world,s,input,1/60);};
const reload=s=>decodeWorld(encodeWorld(s),world);

test("A small indoor room cannot suppress the horde or a scheduled elite across a save",()=>{
  const s=beginWorld(world), zone=world.zones.find(z=>z.id==="billy");
  s.zone=zone.id;
  Object.assign(s.player,{x:zone.w/2,y:zone.h/2});
  s.time=s.horde.elapsed=180;
  s.horde.nextSpawn=0;
  s.horde.cooldown=1;
  const restored=reload(s);
  assert.ok(restored);
  step(s,1);step(restored,1);
  assert.deepEqual(restored.horde,s.horde);
  assert.ok(s.horde.enemies.some(e=>e.elite));
  assert.ok(s.horde.enemies.some(e=>!e.elite));
  for(const e of s.horde.enemies) {
    assert.ok(Math.hypot(e.x-s.player.x,e.y-s.player.y)>7.9);
    assert.equal(blocked(zone,e.x,e.y,e.elite ? .8 : e.kind==="hugger" ? .3 : .45),false);
  }
});

test("A vehicle never starts extraction, boarding and leaving the pad each break the defence",()=>{
  const s=platform(),v=s.vehicles[0];v.x=s.player.x;v.y=s.player.y+2;
  interact(world,s);
  step(s,60);
  assert.ok(Math.abs(s.horde.hold-1)<1e-8);
  boardOrLeave(world,s);
  assert.equal(s.seat,0);assert.equal(s.horde.hold,0);
  interact(world,s);step(s,30);
  assert.equal(s.result,"playing");assert.equal(s.horde.hold,0);
  boardOrLeave(world,s);assert.equal(s.seat,-1);
  Object.assign(s.player,{x:world.extraction.x,y:world.extraction.y});
  interact(world,s);step(s,120);
  s.player.x+=HORDE.extractRadius;
  step(s,1);
  assert.equal(s.horde.hold,0);
  s.player.x-=HORDE.extractRadius;
  step(s,60);assert.equal(s.horde.hold,0);
  assert.equal(nearbyAction(world,s).type,"hordeExtract");
});

test("Level and chest choices freeze the active hold. Reloading preserves the exact remaining time",()=>{
  let s=platform();
  interact(world,s);
  s.horde.xp=hordeNeeded(1);
  step(s,1);
  const held=s.horde.hold;
  step(s,30,{x:1});assert.equal(s.horde.hold,held);
  assert.ok(chooseHorde(s,0));
  s.kills=s.horde.kills=1;
  s.horde.rewards.chests.push({id:s.horde.nextId++,zone:s.zone,x:s.player.x,y:s.player.y});
  interact(world,s);
  assert.ok(s.horde.rewards.pending);
  const paused=encodeWorld(s);
  step(s,300,{x:1});assert.equal(encodeWorld(s),paused);
  s=decodeWorld(paused,world);assert.ok(cancelChest(s));
  step(s,899);
  const resumed=reload(s);
  observeField(resumed);
  step(s,900);step(resumed,900);
  assert.equal(s.result,"complete");
  assert.equal(encodeWorld(s),encodeWorld(resumed));
  assert.equal(consumeField(resumed).filter(e=>e.id==="extract").length,1);
  step(resumed,1);assert.deepEqual(consumeField(resumed),[]);
});

test("A lethal contact on the last tick wins over extraction and cannot leave a reward modal behind",()=>{
  const s=platform();
  s.horde.elapsed=s.time=929.99;s.horde.hold=29.99;s.hp=1;
  s.horde.enemies.push({id:s.horde.nextId++,zone:s.zone,kind:"hugger",x:s.player.x+.2,y:s.player.y,hp:1,heading:0,elite:false,moving:true});
  step(s,1);
  assert.equal(s.result,"lost");assert.equal(s.horde.hold,0);
  assert.equal(s.horde.kills,0);assert.ok(reload(s));
});

test("Old results are readable without fabricated defence or credits. Impossible modern states are rejected",()=>{
  const s=platform();
  for(const forged of [{hold:30},{hold:-1},{hold:1},{hold:Infinity},{receipt:1},{rewards:undefined}])
    assert.equal(reload({...s,horde:{...s.horde,...forged}}),null);
  assert.equal(reload({...s,result:"complete"}),null);
  const old=structuredClone(s);
  delete old.horde.rewards;delete old.horde.hold;delete old.horde.receipt;
  const prior=reload({...old,result:"complete"});
  assert.equal(prior.horde.receipt,0);assert.equal(prior.horde.hold,0);
  assert.ok(reload(prior));
  const active=reload(old);
  assert.equal(active.horde.receipt,null);
  interact(world,active);step(active,1);
  active.player.x+=6;assert.equal(reload(active),null);
});

test("The manual foot trigger cannot double expedition fire",()=>{
  const a=platform(),b=platform();
  for(const s of [a,b])s.horde.enemies.push({id:s.horde.nextId++,zone:s.zone,kind:"warrior",x:s.player.x+8,y:s.player.y,hp:100,elite:false,heading:0,moving:false});
  step(a,12,{fire:true});step(b,12);
  assert.equal(a.shots.length,0);
  assert.equal(a.horde.enemies[0].hp,b.horde.enemies[0].hp);
  assert.ok(a.horde.enemies[0].hp<100);
});
