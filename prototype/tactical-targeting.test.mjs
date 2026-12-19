import test from "node:test";
import assert from "node:assert/strict";
import {selectTacticalTarget,rememberTacticalTarget,threatTier,TARGETING} from "./tactical-targeting.mjs";
import {create,step,addEnemy,equipWeapon,raisePassive,clearLine} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {precisionRangeFactor,precisionPierce,stabilizerSpreadFactor} from "./passives.mjs";
const origin={x:0,y:0};
const contact=(id,x,y=0,extra={})=>({id,x,y,type:"warrior",...extra});
const quiet=weapon=>{const s=create(132,weapon,"mission_extract");s.enemies=[];s.nextSpawn=1e9;return s;};
const spawn=(s,dx,dy=0,type="warrior")=>{const e=addEnemy(s,type,s.p.x+dx,s.p.y+dy);assert(e);e.speed=0;e.hp=1000;return e;};
const rank=(s,id,n)=>{for(let k=0;k<n;k++)assert(raisePassive(s,id));};

test("attached parasite, leap, preparation and nearby windups interrupt ordinary targeting in that order",()=>{
  const close=contact(1,20),windup=contact(2,100,0,{windup:12});
  const coil=contact(3,80,0,{type:"hugger",motion:{phase:"coil"}});
  const leap=contact(4,90,0,{type:"hugger",motion:{phase:"leap"}});
  const attached=contact(5,0,0,{type:"hugger",motion:{phase:"attached"}});
  const slot={};rememberTacticalTarget(slot,close,1);
  for(const [pool,expected] of [[[close,windup],windup],[[close,windup,coil],coil],[[close,coil,leap],leap],[[leap,attached],attached]])
    assert.equal(selectTacticalTarget(origin,slot,pool,2),expected);
  assert.equal(threatTier(origin,contact(6,161,0,{windup:12})),4,"a remote preparation is not an immediate local threat");
});

test("fifteen-tick hysteresis expires, does not slide forever and never retains an unavailable contact",()=>{
  const a=contact(1,100),b=contact(2,110),slot={};
  rememberTacticalTarget(slot,a,10);assert.equal(slot.aimLock.until,25);
  a.x=120;b.x=90;
  assert.equal(selectTacticalTarget(origin,slot,[a,b],24),a);
  rememberTacticalTarget(slot,a,24);assert.equal(slot.aimLock.until,25);
  assert.equal(selectTacticalTarget(origin,slot,[a,b],25),b);
  assert.equal(selectTacticalTarget(origin,slot,[b],11),b,"a wall, concealment, death or range loss already filtered by caller cannot retain a lock");
});

test("flame targeting chooses a populated cone, including the angle wrap, before a solitary closer body",()=>{
  const lonely=contact(1,40),cluster=[contact(2,-100,5),contact(3,-110,-5),contact(4,-120,10)];
  assert.equal(selectTacticalTarget(origin,{},[lonely,...cluster],1,{kind:"cone"}),cluster[0]);
});

test("grenades choose a visible group and deterministic ties are independent of pool order",()=>{
  const lonely=contact(1,45),cluster=[contact(2,200,0),contact(3,200,20),contact(4,220,20)];
  assert.equal(selectTacticalTarget(origin,{},[lonely,...cluster],1,{kind:"group",radius:42}),cluster[0]);
  const blocked=(a,b)=>a.id===b.id;
  assert.equal(selectTacticalTarget(origin,{},[lonely,...cluster],1,{kind:"group",radius:42,visible:blocked}),lonely);
  const ties=[contact(9,100),contact(5,-100)];
  assert.equal(selectTacticalTarget(origin,{},ties,1).id,5);
  assert.equal(selectTacticalTarget(origin,{},ties.reverse(),1).id,5);
});

test("real primary and support weapons retain, interrupt and deterministically restore their own target",()=>{
  for(const secondary of [false,true]){
    const s=quiet(secondary?"weapon_motion_tracker":"weapon_m41a");let slot=s.p;
    if(secondary){assert(equipWeapon(s,"weapon_m41a"));slot=s.supportWeapons[0];}
    const a=spawn(s,100),b=spawn(s,130,30);step(s);assert.equal(slot.aimLock.id,a.id);
    a.x=s.p.x+145;b.x=s.p.x+90;slot.cooldown=0;step(s);assert.equal(slot.aimLock.id,a.id);
    const hugger=spawn(s,80,20,"hugger");hugger.motion.phase="coil";hugger.motion.remaining=20;
    slot.cooldown=0;step(s);assert.equal(slot.aimLock.id,hugger.id);
    const back=restoreRun(serializeRun(s));
    for(let k=0;k<40;k++){step(s);step(back);}
    assert.equal(serializeRun(back),serializeRun(s));
  }
});

test("rank-three Stabilizer alternates two contacts normally and four evolved, with one bullet per cadence",()=>{
  for(const secondary of [false,true])for(const evolved of [false,true]){
    const s=quiet(secondary?"weapon_motion_tracker":"weapon_m56");let slot=s.p;
    if(secondary){assert(equipWeapon(s,"weapon_m56"));slot=s.supportWeapons[0];slot.evolved=evolved;}else s.evolved=evolved;
    rank(s,"passive_stabilizer",3);
    const targets=[[100,0],[120,45],[145,-35],[160,30]].map(([x,y])=>spawn(s,x,y));
    const ids=[];for(let k=0;k<4;k++){slot.cooldown=0;const shots=s.shot;step(s);ids.push(slot.smartgunTarget);assert.equal(s.shot-shots,1);}
    assert.deepEqual(ids,evolved?targets.map(e=>e.id):[targets[0].id,targets[1].id,targets[0].id,targets[1].id]);
    assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
  }
  assert.equal(stabilizerSpreadFactor(5),.5);
});

test("Precision gives its linked primary or support pistol real range and rank-three penetration without evolution",()=>{
  assert.equal(precisionRangeFactor(5),1.4);assert.equal(precisionPierce(2),0);assert.equal(precisionPierce(3),1);
  for(const secondary of [false,true]){
    const s=quiet(secondary?"weapon_motion_tracker":"weapon_pistol");if(secondary)assert(equipWeapon(s,"weapon_pistol"));
    rank(s,"passive_precision",3);spawn(s,100);step(s);
    assert.equal(s.bullets.length,1);assert.equal(s.bullets[0].pierce,1);
    assert.equal(s.bullets[0].life,Math.ceil(310*1.24/8)-1);
    assert.equal(serializeRun(restoreRun(serializeRun(s))),serializeRun(s));
  }
});

test("malformed future target locks are rejected and historical saves need no fabricated target history",()=>{
  const s=quiet("weapon_m41a");spawn(s,100);step(s);const raw=serializeRun(s);
  for(const edit of [d=>d.p.aimLock.until=d.tick+TARGETING.holdTicks+1,d=>d.p.aimLock.id=d.nextId,d=>d.p.aimLock.extra=true]){
    const doc=JSON.parse(raw);edit(doc.run);assert.throws(()=>restoreRun(JSON.stringify(doc)),/cible tactique/);
  }
  const old=JSON.parse(raw);delete old.run.p.aimLock;
  assert.equal(restoreRun(JSON.stringify(old)).p.aimLock,undefined);
  assert.equal(serializeRun(s),raw,"validation never mutates the original run");
});
