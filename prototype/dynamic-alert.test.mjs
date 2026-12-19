import test from 'node:test';
import assert from 'node:assert/strict';
import {create,step,addEnemy,interactCache,openSurvivalChest,xpNeeded} from './core.mjs';
import {serializeRun,restoreRun} from './save.mjs';
import {emptyRules,dailySeed,spawnFactor,xpFactor,initialXpFactor,enemyHpFactor} from './rules.mjs';
import {currentAlert,initialAlert,alertSummary,recordNoisyObjective,dynamicCreditUnits,enemyBirthHpFactor,newAlertState,validAlertState} from './dynamic-alert.mjs';
import {runCredits,runScore,runSignature,newProfile,settleRun} from './meta.mjs';
import {starterWeapon} from './survival.mjs';
const setup=(alert=0,mission='mission_extract',daily='')=>{
  const s=create(daily?dailySeed(daily):133,starterWeapon(mission),mission,'marine',{rules:{...emptyRules(),alert,daily}});
  s.nextSpawn=1e9;s.p.reload=10000;s.p.invuln=10000;return s;
};
const resume=s=>restoreRun(serializeRun(s));
function relay(s){Object.assign(s.p,{x:s.terminal.x,y:s.terminal.y});step(s,{interact:true});}
function cache(s,id){const c=s.cacheTerminals.find(c=>c.id===id);Object.assign(s.p,{x:c.x,y:c.y});return interactCache(s);}
function enemy(s,x=s.p.x+100,y=s.p.y){const e=addEnemy(s,'warrior',x,y);assert.ok(e);e.speed=0;e.hp=10000;return e;}
function hit(s,e,damage){s.bullets.push({x:e.x-8,y:e.y,vx:480,vy:0,life:2,damage});const before=e.hp;step(s);return before-e.hp;}

test('relay and the three authored caches raise current alert once each, cap at5 and preserve starting rules',()=>{
  const s=setup(2),rules=JSON.stringify(s.rules);relay(s);
  assert.equal(initialAlert(s),2);assert.equal(currentAlert(s),3);assert.equal(s.alertState.events[0].id,'relay');
  const count=s.alertState.events.length;relay(s);assert.equal(s.alertState.events.length,count);
  for(const id of ['cache_infirmary','cache_workshop','cache_technical']){
    assert.equal(cache(s,id),true);assert.equal(cache(s,id),false);
  }
  assert.equal(currentAlert(s),5);assert.equal(s.alertState.events.length,4);
  assert.equal(JSON.stringify(s.rules),rules);assert.deepEqual(resume(s).alertState,s.alertState);
  assert.deepEqual(alertSummary(s),{initial:2,current:5,maximum:5,objectives:4,spawn:1.6,enemyHp:1.4,xp:1.5,credits:1.75});
  s.paused=true;assert.equal(recordNoisyObjective(s,'relay'),false);assert.equal(cache(s,'cache_technical'),false);
  s.paused=false;s.state='dead';assert.equal(recordNoisyObjective(s,'relay'),false);
});

test('loot chests and common healing/magnet crates never count as authored noisy objectives',()=>{
  const s=setup(0,'mission_survival');
  s.chests.push({x:s.p.x,y:s.p.y,kind:'elite'});assert.ok(openSurvivalChest(s,0));
  s.crates.push({x:s.p.x,y:s.p.y,kind:'heal'});step(s);
  s.crates.push({x:s.p.x,y:s.p.y,kind:'magnet'});step(s);
  assert.equal(currentAlert(s),0);assert.deepEqual(s.alertState.events,[]);
});

test('dynamic scope excludes Archives, film Survivals, Operations and exercises',()=>{
  for(const mission of ['mission_salvage','mission_survival_f79','mission_queen_operation','mission_sentry_drill']){
    const s=setup(0,mission);assert.equal(s.alertState,null);assert.equal(currentAlert(s),0);
    assert.equal(recordNoisyObjective(s,'relay'),false);
    if(s.cacheTerminals.length)cache(s,s.cacheTerminals[0].id);
    assert.equal(s.alertState,null);assert.equal(resume(s).alertState,null);
  }
});

test('new contact health resistance freezes at birth; raising alert never changes existing HP or old hit damage',()=>{
  const s=setup(),start={x:s.p.x,y:s.p.y},old=enemy(s);assert.equal(old.alertAtBirth,0);
  assert.equal(hit(s,old,80),80);const wounded=old.hp;
  relay(s);assert.equal(currentAlert(s),1);assert.equal(old.hp,wounded);
  Object.assign(s.p,start);const fresh=enemy(s,start.x+145,start.y+45);
  assert.equal(fresh.alertAtBirth,1);assert.equal(enemyBirthHpFactor(s,old),1);assert.equal(enemyBirthHpFactor(s,fresh),1.08);
  assert.equal(hit(s,old,80),80);assert.equal(hit(s,fresh,80),74);
  const back=resume(s);assert.deepEqual(back.enemies.map(e=>[e.hp,e.alertAtBirth]),s.enemies.map(e=>[e.hp,e.alertAtBirth]));
});

test('only orbs created after a rise receive extra XP; existing orbs, banked XP and level threshold are unchanged',()=>{
  const s=setup(),threshold=xpNeeded(s);s.p.xp=2;
  s.drops.push({x:s.p.x+200,y:s.p.y,xp:7});const oldXp=s.drops[0].xp;
  relay(s);assert.equal(s.p.xp,2);assert.equal(xpNeeded(s),threshold);assert.equal(s.drops[0].xp,oldXp);
  assert.equal(initialXpFactor(s),1);assert.equal(xpFactor(s),1.1);
  const target=enemy(s,s.p.x+150,s.p.y);hit(s,target,20000);
  assert.equal(s.drops.at(-1).xp,3*1.1);assert.equal(resume(s).drops.at(-1).xp,3*1.1);
});

test('spawn cadence consumes the current alert factor with identical seed and no unrelated RNG draw',()=>{
  const boosted=setup(),control=setup();
  relay(boosted);relay(control);control.alertState=newAlertState(control);
  assert.equal(boosted.rng,control.rng);assert.equal(spawnFactor(boosted),1.12);assert.equal(spawnFactor(control),1);
  boosted.nextSpawn=control.nextSpawn=2;
  for(let k=0;k<1800;k++){step(boosted);step(control);}
  assert.ok(boosted.nextId>control.nextId,[boosted.nextId,control.nextId].join('/'));
  assert.equal(enemyHpFactor(boosted),1.08);
});

test('credit source checkpoints avoid retroactive multipliers and score/signature remain tied to the initial alert',()=>{
  const s=setup();s.stats.tier=500;assert.equal(runCredits(s),100);
  relay(s);assert.equal(runCredits(s),150,'relay reward itself is earned at the previous risk');
  assert.equal(dynamicCreditUnits(s),0);
  s.stats.tier=1000;assert.equal(dynamicCreditUnits(s),100);assert.equal(runCredits(s),265);
  const unraised={...s,alertState:newAlertState(s)};
  assert.equal(runSignature(s),runSignature(unraised));assert.equal(runScore(s),runScore(unraised));
  s.state='won';assert.equal(runCredits(s),530);
  const profile=newProfile();assert.equal(settleRun(profile,s).credits,530);assert.equal(settleRun(profile,s),null);

  const nonzero=setup(3);nonzero.stats.tier=500;relay(nonzero);nonzero.stats.tier=1000;
  assert.equal(runCredits(nonzero),377);assert.ok(runCredits(nonzero)<400,'old credit sources are not repriced to alert4');
});

test('legacy migration infers no completed objective and does not touch wounded contacts, drops or earned credits',()=>{
  const s=setup(2);s.terminal.activated=true;for(const c of s.cacheTerminals)c.claimed=true;
  s.stats.tier=100;s.tick=120;const e=enemy(s);e.hp=11;s.drops.push({x:s.p.x+200,y:s.p.y,xp:4});
  const credit=runCredits(s),doc=JSON.parse(serializeRun(s));delete doc.run.alertState;
  for(const contact of doc.run.enemies)delete contact.alertAtBirth;
  const old=restoreRun(JSON.stringify(doc));assert.equal(currentAlert(old),2);assert.deepEqual(old.alertState.events,[]);
  assert.equal(old.enemies[0].hp,11);assert.equal(old.enemies[0].alertAtBirth,2);assert.equal(old.drops[0].xp,4);
  relay(old);for(const c of old.cacheTerminals)assert.equal(cache(old,c.id),false);
  assert.deepEqual(old.alertState.events,[]);assert.equal(currentAlert(old),2);assert.equal(runCredits(old),credit);
});

test('strict restore rejects forged event order, duplicate/unknown objectives, unearned base and invalid enemy birth levels',()=>{
  const s=setup();relay(s);enemy(s,s.p.x+80,s.p.y);const raw=serializeRun(s);
  const edits=[
    d=>d.alertState.current=5,
    d=>d.alertState.events.push({...d.alertState.events[0]}),
    d=>d.alertState.events[0].id='boss',
    d=>d.alertState.events[0].tick=d.tick+1,
    d=>d.alertState.events[0].base=999999,
    d=>d.alertState.events[0].extra=true,
    d=>d.alertState.events[0].id='cache:cache_infirmary',
    d=>d.enemies[0].alertAtBirth=2,
    d=>delete d.enemies[0].alertAtBirth
  ];
  for(const edit of edits){const d=JSON.parse(raw);edit(d.run);assert.throws(()=>restoreRun(JSON.stringify(d)),/alerte/);}
  assert.ok(validAlertState(s));assert.equal(validAlertState({...s,alertState:null}),false);
});

test('daily changes are deterministic and preserve zero credits; Endless remains score-only with no progression',()=>{
  const a=setup(0,'mission_survival','2026-12-10'),b=setup(0,'mission_survival','2026-12-10');
  relay(a);relay(b);for(let k=0;k<60;k++){step(a,{x:1});step(b,{x:1});}
  assert.equal(serializeRun(a),serializeRun(b));assert.equal(currentAlert(a),1);assert.equal(a.rules.alert,0);
  a.stats.tier=5000;a.state='dead';assert.equal(runCredits(a),0);assert.equal(settleRun(newProfile(),a).credits,0);
  const endless=setup(0,'mission_survival_endless');relay(endless);endless.stats.tier=5000;endless.tick=180000;endless.state='dead';
  assert.ok(dynamicCreditUnits(endless)>0);const profile=newProfile(),unlocks=[...profile.unlocks];
  const settled=settleRun(profile,endless);assert.equal(settled.credits,0);assert.deepEqual(settled.unlocked,[]);assert.deepEqual(settled.dossiers,[]);
  assert.deepEqual(profile.unlocks,unlocks);assert.equal(profile.credits,0);
});
