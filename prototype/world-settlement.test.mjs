import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {hadley} from "./world-hadley.mjs";
import {expeditionCredits,prepareExpeditionReceipt,settleExpedition} from "./world-settlement.mjs";
import {newProfile,loadProfile,saveProfile,PROFILE_KEY,PROFILE_BACKUP_KEY,validProfile} from "./meta.mjs";

const slot="aliens-survivor-expedition-1-hadley-horde";
function storage() {
  const data=new Map();
  const store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
  const p=newProfile();
  p.progression.wins.push("F86");
  assert.ok(saveProfile(store,p));
  return store;
}
function terminal(won) {
  const s=beginWorld(hadleyHorde);
  s.result=won?"complete":"lost";
  s.hp=won?55:0;
  s.time=s.horde.elapsed=930;
  s.horde.hold=won?30:0;
  s.kills=s.horde.kills=500;
  const {x,y}=hadleyHorde.extraction;
  Object.assign(s.player,{x,y});
  return s;
}
function save(store,s) {
  prepareExpeditionReceipt(store,s);
  store.setItem(slot,encodeWorld(s));
}
test("A terminal receipt survives reload, spending and a second run without duplicating mission rewards",()=>{
  const store=storage(),s=terminal(true),previous=loadProfile(store).profile;
  assert.equal(prepareExpeditionReceipt(store,beginWorld(hadleyHorde)),undefined);
  assert.equal(settleExpedition(store,s),null);
  save(store,s);
  assert.deepEqual(settleExpedition(store,s),{paid:true,credits:600});
  const recovered=decodeWorld(store.getItem(slot),hadleyHorde);
  assert.deepEqual(settleExpedition(store,recovered),{paid:false,credits:600});
  const p=loadProfile(store).profile;
  assert.equal(p.credits,600);assert.equal(p.earned,600);
  assert.equal(p.expeditionSerial,1);assert.deepEqual(p.progression,previous.progression);
  assert.equal(saveProfile(store,previous),false,"a stale tab cannot roll back a receipt");
  p.lastRun="unrelated survival";p.ranks.physique=1;p.credits-=200;
  assert.ok(saveProfile(store,p));
  assert.equal(settleExpedition(store,recovered).paid,false);
  const lost=terminal(false);save(store,lost);
  assert.equal(lost.horde.receipt,2);
  assert.deepEqual(settleExpedition(store,lost),{paid:true,credits:300});
  assert.equal(settleExpedition(store,s),null,"a replaced slot cannot pay");
  const after=loadProfile(store).profile;
  assert.equal(after.credits,700);assert.equal(after.earned,900);
  assert.equal(after.lastRun,"unrelated survival");assert.equal(after.expeditionSerial,2);
});
test("Storage failure can be retried from the saved result and never destroys the usable backup",()=>{
  const store=storage(),s=terminal(true);
  save(store,s);
  const good=store.getItem(PROFILE_KEY);
  store.setItem(PROFILE_BACKUP_KEY,good);store.setItem(PROFILE_KEY,"{");
  const full={...store,setItem(k,v){if(k===PROFILE_KEY) throw new Error("quota");store.setItem(k,v);}};
  assert.equal(settleExpedition(full,s),null);
  assert.equal(store.getItem(PROFILE_BACKUP_KEY),good);
  assert.equal(loadProfile(store).profile.credits,0);
  assert.ok(settleExpedition(store,decodeWorld(store.getItem(slot),hadleyHorde)).paid);
  assert.equal(loadProfile(store).profile.earned,600);
});
test("No progression from free exploration, historical results, unearned access or a forged receipt",()=>{
  const store=storage();
  assert.equal(expeditionCredits({...beginWorld(hadley),result:"complete"}),0);
  const s=terminal(true);s.horde.receipt=9;
  save(store,s);assert.equal(settleExpedition(store,s),null);
  s.horde.receipt=0;s.horde.hold=0;
  save(store,s);assert.deepEqual(settleExpedition(store,s),{paid:false,credits:0});
  const locked=terminal(false);save(store,locked);
  assert.ok(saveProfile(store,newProfile()));
  assert.equal(settleExpedition(store,locked),null);
  assert.equal(loadProfile(store).profile.earned,0);
  for(const n of [0,1.1,null,"1",-1])assert.equal(validProfile({...newProfile(),expeditionSerial:n}),false);
  const long=terminal(false);long.horde.elapsed=86400;
  assert.equal(expeditionCredits(long),300,"the time bonus stops at the arrival of the dropship");
});
