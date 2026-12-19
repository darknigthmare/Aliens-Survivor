import test from 'node:test';
import assert from 'node:assert/strict';
import {create,step,addEnemy,equipWeapon,doorCenter,DOOR_DEFS,sceneOf,toggleDoor} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {SAS_DEFENSE,newSasDefense,isIncendiarySource,stepSasDefense,sasDefenseStatus,validSasDefense} from './success-stats.mjs';
import {earnedUnlocks,newProfile,weaponLocked,validProfile,settleRun,loadProfile,saveProfile} from './meta.mjs';
import {layFireWall} from './weapon-evolutions.mjs';

const quiet=(id='weapon_m240',mission='mission_extract')=>{
  const s=create(133,id,mission,'marine');s.nextSpawn=1e9;s.enemies=[];return s;
};
const ticks=(s,n,input)=>{for(let i=0;i<n;i++)step(s,input);};
const copy=s=>restoreRun(serializeRun(s));
const egg=(s,x=s.p.x+80,y=s.p.y)=>{const e=addEnemy(s,'egg',x,y);assert.ok(e);return e;};
function defense(mission='mission_extract'){
  const s=quiet('weapon_motion_tracker',mission),d=sceneOf(s).doors[0],c=doorCenter(d);
  Object.assign(s.p,{x:c.x-48,y:c.y});
  const e=addEnemy(s,'spitter',c.x+120,c.y);assert.ok(e);
  return {s,d,c,e};
}

test('incendiary attribution follows the existing explicit registry, never light or generic explosions',()=>{
  for(const id of ['weapon_m240','weapon_nostromo_incinerator','weapon_prometheus_flamethrower','weapon_molotov'])assert.ok(isIncendiarySource(id),id);
  for(const id of [null,undefined,'weapon_flare','weapon_m41a','weapon_grenades','weapon_fiorina_lead','acid'])assert.equal(isIncendiarySource(id),false,id);
});

test('thirty actual cone egg kills unlock M240 from primary or support; generic egg totals stay separate',()=>{
  for(const mode of ['primary','support','franchise']){
    const s=quiet(mode==='primary'?'weapon_m240':'weapon_m41a',mode==='franchise'?'mission_salvage':'mission_extract');
    if(mode==='primary')s.p.rank=8;
    else{
      assert.ok(equipWeapon(s,mode==='support'?'weapon_m240':'weapon_nostromo_incinerator'));
      s.supportWeapons[0].rank=8;s.p.cooldown=1000;
    }
    for(let i=0;i<30;i++)egg(s);
    step(s);assert.equal(s.stats.eggs,30,mode);assert.equal(s.stats.burnedEggs,30,mode);assert.equal(s.kills,30);
    assert.ok(earnedUnlocks(s).includes('weapon:weapon_m240'));
    assert.equal(earnedUnlocks(s).includes('directive:infestation'),false);
    assert.equal(serializeRun(copy(s)),serializeRun(s));step(s);assert.equal(s.stats.burnedEggs,30,'no repeated corpse credits');
  }
});

test('a nonlethal burn followed by a bullet kill is not a burned egg even with M240 equipped',()=>{
  const s=quiet();assert.ok(equipWeapon(s,'weapon_m41a'));s.supportWeapons[0].cooldown=1000;
  const e=egg(s,s.p.x+70);step(s);assert.equal(e.hp,8);assert.equal(s.stats.burnedEggs,0);
  s.p.cooldown=1000;s.supportWeapons[0].cooldown=0;ticks(s,10);
  assert.ok(e.dead);assert.equal(s.stats.eggs,1);assert.equal(s.stats.burnedEggs,0);
  const legacyTotal=quiet('weapon_m41a');legacyTotal.stats.eggs=50;legacyTotal.kills=50;
  assert.equal(earnedUnlocks(legacyTotal).includes('weapon:weapon_m240'),false);
  assert.ok(earnedUnlocks(legacyTotal).includes('directive:infestation'));
});

test('M240 wall keeps its source through a saved pulse; legacy unassigned walls earn no burn proof',()=>{
  for(const legacy of [false,true]){
    const s=quiet();s.evolved=true;s.p.rank=8;s.p.cooldown=1000;
    layFireWall(s,31,0,0,()=>true);assert.ok(s.zones.every(z=>z.sourceWeapon==='weapon_m240'));
    const e=egg(s,s.p.x-42,s.p.y);
    if(legacy)for(const z of s.zones)delete z.sourceWeapon;
    ticks(s,30);assert.equal(e.hp,7);assert.equal(s.stats.burnedEggs,0);
    const resumed=copy(s);ticks(s,30);ticks(resumed,30);
    assert.equal(s.stats.eggs,1);assert.equal(s.stats.burnedEggs,legacy?0:1);
    assert.equal(serializeRun(s),serializeRun(resumed));
  }
});

test('Molotov zones are attributed; flares, molten lead and ordinary projectiles are excluded',()=>{
  for(const id of ['weapon_molotov','weapon_fiorina_lead','weapon_flare','weapon_m41a']){
    const s=quiet(id,'mission_salvage');s.p.rank=8;const e=egg(s);e.hp=1;
    for(let i=0;i<35&&!e.dead;i++)step(s);
    assert.ok(e.dead,id);assert.equal(s.stats.eggs,1);assert.equal(s.stats.burnedEggs,id==='weapon_molotov'?1:0,id);
    assert.equal(serializeRun(copy(s)),serializeRun(s));
  }
});

test('cones and persistent fire do not credit eggs behind a closed wall',()=>{
  const s=quiet(),c=doorCenter(DOOR_DEFS[0]);Object.assign(s.p,{x:c.x-48,y:c.y});
  assert.ok(toggleDoor(s,DOOR_DEFS[0].id));const e=egg(s,c.x+80,c.y);ticks(s,20);
  assert.equal(e.hp,18);assert.equal(s.stats.eggs,0);assert.equal(s.stats.burnedEggs,0);
});

test('one physical sas needs exactly 3600 continuous active ticks; changing or losing conditions resets only the attempt',()=>{
  const defs=[{id:'a',x:10,y:10,w:1,h:1},{id:'b',x:20,y:10,w:1,h:1}];
  const s={missionId:'mission_extract',state:'run',paused:false,tick:0,p:{x:336,y:336,hp:100},
    enemies:[{x:400,y:336,hp:20,speed:55,damage:5}],sasDefense:newSasDefense()};
  for(let n=1;n<=3599;n++){s.tick=n;stepSasDefense(s,defs,()=>true);}
  assert.equal(sasDefenseStatus(s).complete,false);assert.equal(s.sasDefense.ticks,3599);
  s.tick++;stepSasDefense(s,defs,()=>true);assert.equal(sasDefenseStatus(s).complete,true);
  s.enemies=[];s.tick++;stepSasDefense(s,defs,()=>true);assert.deepEqual(s.sasDefense,{doorId:null,ticks:0,bestTicks:3600});
  s.enemies=[{x:700,y:336,hp:20,speed:55,damage:5}];s.p.x=656;s.tick++;stepSasDefense(s,defs,()=>true);
  assert.equal(s.sasDefense.doorId,'b');assert.equal(s.sasDefense.ticks,1);assert.equal(s.sasDefense.bestTicks,3600);
  assert.ok(validSasDefense(s.sasDefense,defs,s.tick));
});

test('an empty, occluded, immobilized or stunned threat cannot farm the sas; interaction does not advance it',()=>{
  for(const reason of ['empty','wall','egg','stationary','stun','far','outside','dead']){
    const {s,e}=defense();step(s);assert.equal(s.sasDefense.ticks,1);s.p.cooldown=1000;
    if(reason==='empty')s.enemies=[];
    if(reason==='wall')assert.ok(toggleDoor(s,DOOR_DEFS[0].id));
    if(reason==='egg'){s.enemies=[];egg(s,s.p.x+40);}
    if(reason==='stationary')e.speed=0;
    if(reason==='stun')e.stunUntil=s.tick+20;
    if(reason==='far')e.x+=500;
    if(reason==='outside')s.p.x-=100;
    if(reason==='dead'){e.dead=true;e.hp=0;}
    step(s,{interact:true});assert.equal(s.sasDefense.ticks,0,reason);assert.equal(s.sasDefense.bestTicks,1);
  }
  const {s}=defense();s.enemies=[];ticks(s,90,{interact:true});assert.equal(s.sasDefense.bestTicks,0);
});

test('a real 60-second simulation holds an open sas, pauses and resumes identically, then retains success on death',()=>{
  const {s,d}=defense();
  // Structural fixture: only the hero's invulnerability is injected. The normal
  // Spitter moves/aims/fires; all 3600 core ticks and defense checks are executed.
  s.p.invuln=1000000;ticks(s,1500);assert.equal(s.sasDefense.ticks,1500);assert.equal(s.sasDefense.doorId,d.id);
  s.paused=true;const paused=serializeRun(s);ticks(s,60);assert.equal(serializeRun(s),paused);s.paused=false;
  s.state='upgrade';s.offers=['damage'];const upgrade=serializeRun(s);ticks(s,60);assert.equal(serializeRun(s),upgrade);
  s.state='run';s.offers=[];const resumed=copy(s);ticks(s,2099);ticks(resumed,2099);
  assert.equal(s.sasDefense.bestTicks,3599);assert.equal(earnedUnlocks(s).includes('weapon:weapon_sentry'),false);
  step(s);step(resumed);assert.equal(serializeRun(s),serializeRun(resumed));assert.equal(s.sasDefense.bestTicks,3600);
  const saved=serializeRun(s),state=JSON.stringify(s.sasDefense);serializeRun(s);assert.equal(JSON.stringify(s.sasDefense),state);assert.equal(serializeRun(copy(s)),saved);
  s.p.hp=1;s.p.invuln=0;s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:2,damage:2,kind:'kinetic'});step(s);
  assert.equal(s.state,'dead');assert.equal(s.sasDefense.ticks,0);assert.equal(s.sasDefense.bestTicks,3600);
  assert.equal(serializeRun(copy(s)),serializeRun(s));const profile=newProfile();
  assert.ok(settleRun(profile,s).unlocked.includes('weapon:weapon_sentry'));assert.equal(weaponLocked(profile,'mission_survival','weapon_sentry'),false);
});

test('switching sas and a second-wind revival cannot combine two partial defenses',()=>{
  const defs=[{id:'a',x:10,y:10,w:1,h:1},{id:'b',x:20,y:10,w:1,h:1}];
  const unit={missionId:'mission_extract',state:'run',paused:false,tick:101,p:{x:656,y:336,hp:100},
    enemies:[{x:700,y:336,hp:20,speed:55,damage:5}],sasDefense:{doorId:'a',ticks:100,bestTicks:100}};
  stepSasDefense(unit,defs,()=>true);assert.deepEqual(unit.sasDefense,{doorId:'b',ticks:1,bestTicks:100});
  for(const passive of [true,false]){
    const {s}=defense();ticks(s,10);const best=s.sasDefense.bestTicks;
    s.p.hp=1;s.p.invuln=0;
    if(passive)s.extraPassives.passive_second_wind=5;else s.meta.revive=1;
    s.enemyShots.push({x:s.p.x,y:s.p.y,vx:0,vy:0,life:2,damage:2,kind:'kinetic'});step(s);
    assert.equal(s.state,'run');assert.equal(s.sasDefense.ticks,1);assert.equal(s.sasDefense.bestTicks,best);
    assert.equal(serializeRun(copy(s)),serializeRun(s));
  }
});

test('a chest choice early return adds no defense time and clears conditions lost on its opening tick',()=>{
  for(const leave of [false,true]){
    const {s}=defense('mission_survival');step(s);assert.equal(s.sasDefense.ticks,1);
    s.p.rank=8;s.specialization=3;
    if(!s.supportWeapons.some(w=>w.weaponId==='weapon_m41a'))assert.ok(equipWeapon(s,'weapon_m41a'));
    s.supportWeapons.find(w=>w.weaponId==='weapon_m41a').rank=8;s.extraPassives.passive_cadence=3;
    if(leave)s.p.x+=168; // valid open floor outside this generated sector's barricade
    s.chests.push({x:s.p.x,y:s.p.y,kind:'elite'});step(s);
    assert.equal(s.state,'upgrade');assert.equal(s.sasDefense.ticks,leave?0:1);assert.equal(s.sasDefense.bestTicks,1);
    assert.equal(serializeRun(copy(s)),serializeRun(s));
  }
});

test('legacy runs start unknown burn and sas histories at zero while existing M240 profiles stay unlocked',()=>{
  const s=quiet('weapon_m41a');s.tick=6000;s.kills=50;s.stats.eggs=50;
  const doc=JSON.parse(serializeRun(s));delete doc.run.stats.burnedEggs;delete doc.run.sasDefense;
  const back=restoreRun(JSON.stringify(doc));assert.equal(back.stats.burnedEggs,0);assert.deepEqual(back.sasDefense,newSasDefense());
  assert.equal(earnedUnlocks(back).includes('weapon:weapon_m240'),false);assert.equal(earnedUnlocks(back).includes('weapon:weapon_sentry'),false);
  const profile=newProfile();profile.unlocks.push('weapon:weapon_m240','directive:flamme');assert.ok(validProfile(profile));
  const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};assert.ok(saveProfile(storage,profile));
  const loaded=loadProfile(storage).profile;assert.ok(loaded.unlocks.includes('weapon:weapon_m240'));assert.ok(loaded.unlocks.includes('directive:flamme'));
  assert.equal(weaponLocked(newProfile(),'mission_survival','weapon_sentry'),true);
  assert.ok(equipWeapon(quiet('weapon_m41a'),'weapon_sentry'),'unlock only gates starter selection, never ordinary run cards');
});

test('save rejects invented burn totals, invalid sas counters/conditions and incompatible source identities',()=>{
  const {s}=defense();step(s);
  for(const mutate of [d=>d.stats.burnedEggs=-1,d=>d.stats.burnedEggs=.5,d=>d.stats.burnedEggs=1,
    d=>d.sasDefense.bestTicks=3601,d=>d.sasDefense.ticks=2,d=>d.sasDefense.doorId='invented',
    d=>d.sasDefense.doorId=null,d=>d.sasDefense.extra=1,d=>d.enemies=[],d=>d.p.x-=100,d=>d.state='dead']){
    const doc=JSON.parse(serializeRun(s));mutate(doc.run);assert.throws(()=>restoreRun(JSON.stringify(doc)),/Sauvegarde invalide/);
  }
  const fire=quiet();fire.evolved=true;layFireWall(fire,10,0,0,()=>true);
  const bad=JSON.parse(serializeRun(fire));bad.run.zones[0].sourceWeapon='weapon_m41a';assert.throws(()=>restoreRun(JSON.stringify(bad)),/origine de la zone/);
  const bullet=quiet('weapon_m41a');assert.ok(equipWeapon(bullet,'weapon_m240'));bullet.supportWeapons[0].cooldown=1000;
  egg(bullet);step(bullet);const b=JSON.parse(serializeRun(bullet));b.run.bullets[0].sourceWeapon='weapon_m240';
  assert.throws(()=>restoreRun(JSON.stringify(b)),/origine du projectile/);
});

test('Infini retains score-only settlement even with complete explicit achievement fixtures',()=>{
  for(const state of ['dead','won']){
    const s=quiet('weapon_m240','mission_survival_endless');s.tick=3600;s.state=state;s.kills=30;s.stats.eggs=30;s.stats.burnedEggs=30;s.sasDefense.bestTicks=3600;
    assert.deepEqual(earnedUnlocks(s),[]);const profile=newProfile(),before=JSON.stringify(profile.unlocks);const result=settleRun(profile,s);
    assert.equal(result.credits,0);assert.deepEqual(result.unlocked,[]);assert.equal(JSON.stringify(profile.unlocks),before);
  }
});


test('F44AA source attribution remains ballistic and reloadable for primary and support weapons',()=>{
  for(const secondary of [false,true]){
    const s=create(133,secondary?'weapon_m41a':'weapon_f44aa','mission_salvage',secondary?'marine':'rain_carradine');
    s.enemies=[];s.nextSpawn=1e9;
    if(secondary){assert.ok(equipWeapon(s,'weapon_f44aa'));s.p.reload=9999;}
    const target=addEnemy(s,'warrior',s.p.x+90,s.p.y);assert.ok(target);target.speed=0;target.hp=1000;
    step(s);assert.ok(s.bullets.some(b=>b.sourceWeapon==='weapon_f44aa'));
    const raw=serializeRun(s);assert.equal(serializeRun(restoreRun(raw)),raw);
    const forged=JSON.parse(raw);forged.run.bullets.find(b=>b.sourceWeapon==='weapon_f44aa').sourceWeapon='weapon_m240';
    assert.throws(()=>restoreRun(JSON.stringify(forged)),/origine du projectile/);
  }
});
