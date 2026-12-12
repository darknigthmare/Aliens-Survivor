import test from "node:test";
import assert from "node:assert/strict";
import {create,step,raisePassive,passiveRank,passiveSlots,equipWeapon,upgradeOffers,xpNeeded,healPlayer,slowFor,
  addEnemy,deploy,weaponMagazine,WEAPON_DEFS,ENEMY_CAP,COLS,ROWS,TILE} from "./core.mjs";
import {serializeRun,restoreRun} from "./save.mjs";
import {maxMeta,earnedUnlocks} from "./meta.mjs";
import {requisition} from "./requisitions.mjs";
import {GENERAL_PASSIVES,GENERAL_PASSIVE_IDS,defensiveTerrainFactor,logisticsCrateFactor,ricochetChance,passiveEffectText} from "./passives.mjs";

const quiet=(weapon="weapon_m41a",mission="mission_survival")=>{
  const s=create(131,weapon,mission,"marine");s.nextSpawn=1e9;return s;
};
const rank=(s,id,n=5)=>{for(let i=0;i<n;i++)assert.ok(raisePassive(s,id),id+" "+i);};
const advance=(s,n)=>{for(let i=0;i<n;i++)step(s,{});};
const injury=(s,damage=1000)=>{
  s.p.invuln=0;s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:5,damage,kind:"kinetic"});step(s,{});
};

test("13 original passives are offered, capped at five ranks and share the six passive slots",()=>{
  assert.equal(GENERAL_PASSIVES.length,13);
  for(const id of GENERAL_PASSIVE_IDS) {
    const s=quiet();rank(s,id);
    assert.equal(passiveRank(s,id),5);assert.equal(passiveSlots(s),1);assert.equal(raisePassive(s,id),false);
    const back=restoreRun(serializeRun(s));assert.equal(passiveRank(back,id),5);
    assert.ok(passiveEffectText(id,5));
  }
  const s=quiet();for(const id of GENERAL_PASSIVE_IDS.slice(0,6))rank(s,id,1);
  assert.equal(passiveSlots(s),6);assert.equal(raisePassive(s,GENERAL_PASSIVE_IDS[6]),false);
  assert.ok(raisePassive(s,GENERAL_PASSIVE_IDS[0]),"an owned passive can still gain ranks with six occupied slots");
  const offers=new Set(),fresh=quiet();
  for(let level=2;level<=160;level++){fresh.p.level=level;for(const id of upgradeOffers(fresh))offers.add(id);}
  assert.ok(GENERAL_PASSIVE_IDS.every(id=>offers.has("passive:"+id)));
});

test("Puissance changes real bullet damage; Mentorat lowers XP needed and Ramassage collects farther samples",()=>{
  const results=[];
  for(const boosted of [false,true]) {
    const s=quiet();if(boosted)rank(s,"passive_damage");
    const e=addEnemy(s,"egg",s.p.x+80,s.p.y);assert.ok(e);
    advance(s,10);results.push(e.hp);
  }
  assert.deepEqual(results,[10,8]); // M41A 8 -> round(8*1.3)=10, egg starts at 18 HP.
  const s=quiet();s.p.level=20;const before=xpNeeded(s);rank(s,"passive_mentorship");assert.ok(xpNeeded(s)<before);
  s.drops.push({x:s.p.x+70,y:s.p.y,xp:1});step(s,{});assert.equal(s.drops.length,1);
  rank(s,"passive_pickup",3);step(s,{});assert.equal(s.drops.length,0);assert.equal(s.p.xp,1);
});

test("Mobilité and low-health Adrénaline affect movement and cadence with a strict 30% threshold",()=>{
  const s=quiet(),x=s.p.x;rank(s,"passive_mobility");rank(s,"passive_adrenaline");
  s.p.hp=30;step(s,{x:1});assert.equal(s.p.x-x,3.75,"equal to 30% is not low health");
  const old=s.p.x;s.p.hp=29;step(s,{x:1});assert.equal(s.p.x-old,4.5);
  const e=addEnemy(s,"egg",s.p.x+80,s.p.y);assert.ok(e);s.p.cooldown=0;step(s,{});
  assert.equal(s.p.cooldown,12,"14 ticks / 1.2 cadence, rounded once");
});

test("Endurance max HP accumulates with requisitions and squad directives and validates after reload",()=>{
  const s=create(131,"weapon_m41a","mission_survival","marine",{difficulty:"nightmare",meta:maxMeta(),rules:{directives:["escouade"],alert:0,daily:""}});
  const initial=s.p.maxHp;rank(s,"passive_endurance");
  assert.equal(s.p.maxHp,initial+50);assert.equal(s.p.hp,s.p.maxHp);
  assert.equal(restoreRun(serializeRun(s)).p.maxHp,s.p.maxHp);
  const bad=JSON.parse(serializeRun(s));bad.run.p.maxHp++;
  assert.throws(()=>restoreRun(JSON.stringify(bad)),/stats joueur/);
});

test("Récupération waits three seconds after actual damage; pause and upgrade do not heal",()=>{
  const s=quiet();rank(s,"passive_recovery");s.p.hp=80;injury(s,5);
  assert.equal(s.p.hp,75);assert.equal(s.passiveState.lastDamageAt,s.tick);
  advance(s,179);assert.equal(s.p.hp,75);
  step(s,{});assert.ok(Math.abs(s.p.hp-(75+1/60))<1e-9);
  const h=s.p.hp,tick=s.tick;s.paused=true;advance(s,60);assert.equal(s.p.hp,h);assert.equal(s.tick,tick);
  s.paused=false;s.state="upgrade";s.offers=["heal"];advance(s,60);assert.equal(s.p.hp,h);
  s.state="run";s.offers=[];const back=restoreRun(serializeRun(s));
  advance(s,60);advance(back,60);assert.equal(back.p.hp,s.p.hp);
});

test("Secourisme improves real medical treatment and ordinary healing but never resurrects or exceeds max HP",()=>{
  const s=quiet();rank(s,"passive_firstaid");s.p.hp=10;
  assert.equal(healPlayer(s,20),30);assert.equal(s.stats.healed,0,"ordinary healing does not satisfy the medical unlock");
  assert.equal(healPlayer(s,20,true),30);assert.equal(s.stats.healed,30);
  s.p.hp=98;assert.equal(healPlayer(s,20),2);assert.equal(s.p.hp,100);
  s.p.hp=0;assert.equal(healPlayer(s,20),0);
  const kit=quiet();rank(kit,"passive_firstaid");kit.p.hp=80;step(kit,{medical:true});advance(kit,59);
  assert.equal(kit.p.hp,86);assert.equal(kit.stats.healed,6);assert.equal(kit.fieldCase.reserve,20);
  assert.match(requisition(s,"passive:passive_firstaid").detail,/50 %/);
});

test("Vigilance lengthens the actual conduit warning; Sang-froid halves immobilization duration",()=>{
  const s=create(4055616968,"weapon_m41a","mission_survival","marine",{difficulty:"nightmare"});
  rank(s,"passive_awareness");rank(s,"passive_composure");
  s.tick=600*60;s.nextSpawn=s.tick+1;step(s,{});
  assert.equal(s.ventAlerts.length,1);assert.equal(s.ventAlerts[0].at-s.tick,180);
  assert.equal(slowFor(s,60),30);
  const back=restoreRun(serializeRun(s));assert.deepEqual(back.ventAlerts,s.ventAlerts);assert.equal(back.p.slow,30);
});

test("Terrain défensif slows real movement near a deployment once, with boss immunity",()=>{
  const travel=[];
  for(const boosted of [false,true]) {
    const s=quiet();s.p.reload=1e9;if(boosted)rank(s,"passive_terrain");
    assert.ok(deploy(s));s.sentries[0].nextShot=1e9;s.sentries.push({...s.sentries[0],channel:"B"});
    const e=addEnemy(s,"warrior",s.p.x+90,s.p.y);assert.ok(e);const x=e.x;
    assert.equal(defensiveTerrainFactor(s,{...e,type:"queen"}),1);
    assert.equal(defensiveTerrainFactor(s,{...e,type:"elite"}),1);
    step(s,{});travel.push(x-e.x);
  }
  assert.ok(Math.abs(travel[1]/travel[0]-.75)<1e-10);
});

test("Déviation rebounds a live ballistic round once, saves it, and does not roll RNG at rank zero",()=>{
  const setup=boosted=>{
    const s=quiet();s.p.reload=1e9;s.rng=1;if(boosted)rank(s,"passive_ricochet");
    let point;
    for(let y=1;y<ROWS-1&&!point;y++)for(let x=1;x<COLS-1&&!point;x++)if(s.grid[y*COLS+x]&&!s.grid[y*COLS+x+1])point={x:(x+1)*TILE-4,y:(y+.5)*TILE};
    assert.ok(point);s.bullets.push({...point,vx:480,vy:0,damage:5,life:20});return {s,point};
  };
  const a=setup(false);step(a.s,{});assert.equal(a.s.bullets.length,0);assert.equal(a.s.rng,1);
  const {s,point}=setup(true);assert.equal(ricochetChance(s),.25);step(s,{});
  assert.equal(s.bullets.length,1);assert.equal(s.bullets[0].ricocheted,true);assert.equal(s.bullets[0].vx,-480);
  assert.deepEqual({x:s.bullets[0].x,y:s.bullets[0].y},point);
  const back=restoreRun(serializeRun(s));assert.equal(back.bullets[0].ricocheted,true);
  advance(s,10);advance(back,10);assert.equal(serializeRun(back),serializeRun(s));
});

test("Second souffle de terrain unlocks only at rank five and is consumed separately after the meta revival",()=>{
  const low=quiet();rank(low,"passive_second_wind",4);injury(low);assert.equal(low.state,"dead");
  const s=create(131,"weapon_m41a","mission_survival","marine",{meta:maxMeta()});s.nextSpawn=1e9;rank(s,"passive_second_wind");
  injury(s);assert.equal(s.state,"run");assert.equal(s.passiveState.secondWindUsed,false);assert.equal(s.meta.revive,0);
  injury(s);assert.equal(s.state,"run");assert.equal(s.p.hp,Math.ceil(s.p.maxHp*.3));assert.equal(s.passiveState.secondWindUsed,true);
  const back=restoreRun(serializeRun(s));injury(back);assert.equal(back.state,"dead");
});

test("Chargeur tactique raises capacity without inventing ammunition and fills only after real reload",()=>{
  const s=quiet("weapon_grenades");s.p.ammo=1;assert.ok(equipWeapon(s,"weapon_m56"));s.supportWeapons[0].ammo=7;
  rank(s,"passive_magazine",2);
  assert.equal(s.p.mag,4);assert.equal(s.p.ammo,1);assert.equal(s.supportWeapons[0].mag,61);assert.equal(s.supportWeapons[0].ammo,7);
  rank(s,"passive_magazine",2);assert.equal(s.p.mag,5);assert.equal(s.p.ammo,1);
  s.p.reload=1;step(s,{});assert.equal(s.p.ammo,5);
  const back=restoreRun(serializeRun(s));assert.equal(back.p.mag,5);assert.equal(back.p.ammo,5);
  assert.equal(weaponMagazine(back,"weapon_m56"),62);
});

test("an acid-triggered revival retains the actual injury evidence and cannot earn the clean-Operation unlock",()=>{
  const s=quiet("weapon_m41a","mission_queen_operation");rank(s,"passive_second_wind");
  s.tick=19;s.p.hp=1;s.acid.push({x:s.p.x,y:s.p.y,r:20,until:100});step(s,{});
  assert.equal(s.state,"run");assert.equal(s.passiveState.secondWindUsed,true);
  assert.equal(s.operationStats.acid,1);
  assert.equal(restoreRun(serializeRun(s)).operationStats.acid,1);
  s.state="won";assert.ok(!earnedUnlocks(s).includes("crew:bishop"));
});

test("Logistique reduces support reloads and actually increases the same-seed crate outcome",()=>{
  const s=quiet();rank(s,"passive_logistics");assert.ok(equipWeapon(s,"weapon_grenades"));
  s.p.ammo=0;s.supportWeapons[0].ammo=0;step(s,{});
  assert.equal(s.p.reload,WEAPON_DEFS.weapon_m41a.reload,"the primary rifle keeps its normal reload");
  assert.equal(s.supportWeapons[0].reload,90);
  assert.equal(logisticsCrateFactor(5),1.25);
  const crates=[];
  for(const boosted of [false,true]) {
    const r=quiet();r.rng=26;if(boosted)rank(r,"passive_logistics");
    const e=addEnemy(r,"warrior",r.p.x+80,r.p.y);assert.ok(e);e.hp=1;advance(r,12);
    assert.equal(r.kills,1);crates.push(r.crates.length);
  }
  assert.deepEqual(crates,[0,1]);
});

test("legacy magazines gain only capacity; unknown recovery/revival history migrates conservatively",()=>{
  const s=quiet("weapon_grenades");rank(s,"passive_magazine",3);s.p.ammo=1;
  const doc=JSON.parse(serializeRun(s));delete doc.run.passiveState;doc.run.p.mag=3;doc.run.tick=100;
  const back=restoreRun(JSON.stringify(doc));assert.equal(back.p.mag,4);assert.equal(back.p.ammo,1);
  assert.equal(back.passiveState.lastDamageAt,100);
  doc.run.p.ammo=4;assert.throws(()=>restoreRun(JSON.stringify(doc)),/ancien chargeur/);
  const bad=JSON.parse(serializeRun(s));bad.run.passiveState.lastDamageAt=s.tick+1;
  assert.throws(()=>restoreRun(JSON.stringify(bad)),/état des passifs/);
  const malformed=JSON.parse(serializeRun(s));malformed.run.extraPassives.passive_damage=6;
  assert.throws(()=>restoreRun(JSON.stringify(malformed)),/passifs/);
});
