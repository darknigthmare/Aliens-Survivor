import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde,chooseHorde} from "./world-horde.mjs";
import {worldContacts,damageWorldContact} from "./world-contacts.mjs";

const zone={id:"contact-test",name:"Contact fixture",exterior:true,w:100,h:100,walls:[],portals:[],
  enemies:[{kind:"warrior",x:52,y:50},{kind:"hugger",x:80,y:80}]};
const fixture={...hadleyHorde,zones:[zone],start:{zone:zone.id,x:50,y:50},
  vehicles:[{kind:"apc",zone:zone.id,x:50,y:50,heading:0}],objectives:[],operations:undefined,
  extraction:{zone:zone.id,x:90,y:90}};
function run(world=fixture){
  const s=beginWorld(world);s.horde.nextSpawn=s.horde.nextElite=10**9;return s;
}
function contact(s,x=56,y=50.511){
  const e={id:s.horde.nextId++,kind:"warrior",zone:s.zone,x,y,hp:30,heading:0,moving:false,elite:false};
  s.horde.enemies.push(e);return e;
}
function shot(s,x,y,damage=100){s.shots.push({x,y,vx:0,vy:0,life:1,damage});}

test("automatic horde rifle targets authored static hostiles without a fire key and awards their XP once",()=>{
  const s=run(),e=s.enemies[0];e.hp=12;
  stepWorld(fixture,s,{},1/60);
  assert.equal(e.hp,0);assert.equal(s.shotAt,s.time);assert.equal(s.horde.kills,1);assert.equal(s.kills,1);assert.equal(s.horde.xp,3);
  for(let n=0;n<60;n++)stepWorld(fixture,s,{},1/60);
  assert.equal(s.kills,1);assert.equal(s.horde.xp,3);assert.equal(s.enemies.length,2,"static array slots remain available to old saves");
  assert.ok(decodeWorld(encodeWorld(s),fixture));
});

test("automatic fire chooses one nearest visible target across both pools and obeys walls",()=>{
  const s=run(),mobile=contact(s,54,50);s.enemies[0].x=58;s.enemies[0].hp=45;
  stepWorld(fixture,s,{},1/60);assert.equal(mobile.hp,18);assert.equal(s.enemies[0].hp,45);
  const wallWorld={...fixture,zones:[{...zone,walls:[[51,45,1,10]]}]},behind=run(wallWorld);
  const e=contact(behind,54,50);stepWorld(wallWorld,behind,{},1/60);
  assert.equal(e.hp,30);assert.equal(behind.enemies[0].hp,45);assert.equal(behind.shotAt,-100);
});

test("the APC cannon damages a live horde actor and kills it into a reloadable save with XP",()=>{
  const s=run();s.enemies.forEach(e=>e.hp=0);s.seat=0;const e=contact(s);
  stepWorld(fixture,s,{fire:true},1/60);assert.equal(e.hp,2,"the first real cannon round deals 28");
  for(let n=0;n<20&&s.horde.enemies.length;n++)stepWorld(fixture,s,{fire:true},1/60);
  assert.equal(e.hp,0);assert.equal(s.horde.enemies.length,0);assert.equal(s.kills,1);assert.equal(s.horde.kills,1);assert.equal(s.horde.xp,3);
  const back=decodeWorld(encodeWorld(s),fixture);assert.ok(back);assert.equal(back.horde.enemies.length,0);assert.equal(back.horde.kills,1);
  const blockedWorld={...fixture,zones:[{...zone,walls:[[56,45,1,10]]}]},blocked=run(blockedWorld);
  blocked.enemies.forEach(e=>e.hp=0);blocked.seat=0;const protectedEnemy=contact(blocked,60,50.511);
  stepWorld(blockedWorld,blocked,{fire:true},1/60);assert.equal(protectedEnemy.hp,30,"a wall still intercepts the cannon");
});

test("source keys survive equal IDs and duplicate rounds cannot award a kill twice",()=>{
  const s=run();s.horde.cooldown=100;s.enemies[0].id=1;Object.assign(s.enemies[0],{x:56,y:50.511,hp:1});
  const e=contact(s);e.hp=1;
  const keys=[...worldContacts(s)].map(c=>c.key);assert.equal(new Set(keys).size,keys.length);
  assert.ok(keys.includes("static:0")&&keys.includes("horde:1"));
  assert.deepEqual([...worldContacts(decodeWorld(encodeWorld(s),fixture))].map(c=>c.key),keys);
  for(let n=0;n<3;n++)shot(s,e.x,e.y);
  stepWorld(fixture,s,{},1/60);
  assert.equal(s.kills,2);assert.equal(s.horde.kills,2);assert.equal(s.horde.xp,6);
  assert.equal(s.enemies[0].hp,0);assert.equal(s.horde.enemies.length,0);assert.ok(decodeWorld(encodeWorld(s),fixture));
  assert.equal(damageWorldContact(s,{enemy:e,source:"horde"},100),false);assert.equal(s.kills,2);
});

test("the existing APC passenger protection remains unchanged",()=>{
  const seated=run();seated.enemies.forEach(e=>e.hp=0);seated.seat=0;contact(seated,50.5,50);
  stepWorld(fixture,seated,{},1/60);assert.equal(seated.hp,100);
  const walking=run();walking.enemies.forEach(e=>e.hp=0);walking.horde.cooldown=100;contact(walking,50.5,50);
  stepWorld(fixture,walking,{},1/60);assert.equal(walking.hp,95);
});

test("Exploration free fire keeps its original kill count without adding horde progression",()=>{
  const world={...fixture,id:"contact-exploration",horde:false},s=beginWorld(world);s.enemies[0].hp=1;
  shot(s,52,50);stepWorld(world,s,{},1/60);
  assert.equal(s.kills,1);assert.equal(s.horde,undefined);assert.equal(s.enemies[0].hp,0);
  assert.ok(decodeWorld(encodeWorld(s),world));assert.equal(beginWorld(hadley).horde,undefined);
});

test("three Hadley horde seeds preserve both contact pools and resume deterministically",()=>{
  for(const seed of [1,7920,31677]){
    const s=beginWorld(hadleyHorde);s.horde.rng=seed;
    const advance=(state,n)=>{for(let i=0;i<n;i++){if(state.horde.offers.length)chooseHorde(state,0);stepWorld(hadleyHorde,state,{},1/60);}};
    advance(s,180);assert.ok(s.horde.enemies.length,seed+" live generated contacts");
    const back=decodeWorld(encodeWorld(s),hadleyHorde);assert.ok(back);
    assert.deepEqual([...worldContacts(back)].map(c=>c.key),[...worldContacts(s)].map(c=>c.key));
    advance(s,300);advance(back,300);assert.equal(encodeWorld(back),encodeWorld(s),String(seed));
  }
});
