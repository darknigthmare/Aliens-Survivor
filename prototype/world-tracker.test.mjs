import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,boardOrLeave,decodeWorld,encodeWorld,stepWorld} from "./world-engine.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {toggleTracker,advanceTracker,trackerScan,trackerReadout} from "./world-tracker.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {worldContacts} from "./world-contacts.mjs";

function actorWithContacts() {
  const s=beginWorld(hadley);
  Object.assign(s.player,{x:0,y:0,heading:0});
  s.enemies=[
    {zone:s.zone,x:6,y:0,hp:45,moving:true},
    {zone:s.zone,x:10,y:10,hp:45,moving:true},
    {zone:s.zone,x:-5,y:0,hp:45,moving:true},
    {zone:s.zone,x:2,y:0,hp:45,moving:false},
    {zone:s.zone,x:31,y:0,hp:45,moving:true},
    {zone:"hive",x:3,y:0,hp:45,moving:true},
    {zone:s.zone,x:1,y:0,hp:0,moving:true}
  ];
  observeField(s);
  toggleTracker(hadley,s);
  return s;
}
function scanFor(s,seconds) {
  for(let i=0;i<Math.round(seconds*60);i++)advanceTracker(s,1/60);
}
test("a forward M314 sweep reports only moving live targets in the current sector as the wave arrives",()=>{
  const s=actorWithContacts();
  scanFor(s,.1);
  assert.deepEqual(trackerScan(s).contacts,[]);
  assert.equal(consumeField(s).length,0);
  scanFor(s,.3);
  assert.deepEqual(trackerScan(s).contacts.map(e=>e.dist),[6]);
  assert.match(trackerReadout(trackerScan(s)),/6 m · droit devant/);
  assert.deepEqual(consumeField(s).map(e=>e.id),["trackerContact"]);
  scanFor(s,.5);
  assert.equal(trackerScan(s).contacts.length,2);
  assert.equal(consumeField(s).length,0);
  const period=trackerScan(s).period;
  s.enemies.forEach(e=>e.moving=false);
  scanFor(s,.7);
  assert.ok(trackerScan(s).period<period);
  assert.deepEqual(trackerScan(s).contacts,[]);
  assert.match(trackerReadout(trackerScan(s)),/Écho précédent/);
  scanFor(s,1.5);
  assert.match(trackerReadout(trackerScan(s)),/Aucun écho/);
});
test("the scanner respects aim, resets echoes at a passage, and exposes no historical positions on restore",()=>{
  const s=actorWithContacts();
  s.player.heading=Math.PI;
  scanFor(s,.8);
  assert.deepEqual(trackerScan(s).contacts.map(e=>e.dist),[5]);
  s.zone="hive";
  assert.equal(trackerScan(s),undefined);
  s.player.heading=0;scanFor(s,.6);
  assert.deepEqual(trackerScan(s).contacts.map(e=>e.dist),[3]);
  const run=beginWorld(hadley);toggleTracker(hadley,run);
  const saved=JSON.parse(encodeWorld(run));
  assert.equal(saved.trackerOn,true);
  const reloaded=decodeWorld(JSON.stringify(saved),hadley);
  assert.equal(reloaded.trackerOn,true);
  assert.equal(trackerScan(reloaded),undefined);
  delete saved.trackerOn;
  assert.equal(decodeWorld(JSON.stringify(saved),hadley).trackerOn,false);
});
test("the rifle and APC stow the handheld instrument; a civilian survey cannot equip it",()=>{
  const s=beginWorld(hadley);
  toggleTracker(hadley,s);stepWorld(hadley,s,{fire:true},1/60);
  assert.equal(s.trackerOn,false);
  assert.equal(s.shots.length,1);
  toggleTracker(hadley,s);boardOrLeave(hadley,s);
  assert.equal(s.seat,0);assert.equal(s.trackerOn,false);
  assert.equal(toggleTracker(hadley,s),"");
  const civilian=beginWorld(hadley);
  toggleTracker({survey:true},civilian);assert.equal(civilian.trackerOn,false);
});

test("v1.32: the M314 sweeps both authored and horde contacts, filtering each by motion, bearing, sector, life and range",()=>{
  const s=actorWithContacts();
  // Deliberately give two distinct actors the same numeric ID. Sources must never be merged.
  s.enemies[0].id=1;
  s.horde={enemies:[
    {id:1,zone:s.zone,x:8,y:0,hp:30,moving:true},
    {id:2,zone:s.zone,x:-4,y:0,hp:30,moving:true},
    {id:3,zone:s.zone,x:3,y:0,hp:30,moving:false},
    {id:4,zone:s.zone,x:31,y:0,hp:30,moving:true},
    {id:5,zone:"hive",x:2,y:0,hp:30,moving:true},
    {id:6,zone:s.zone,x:2,y:0,hp:0,moving:true},
    {id:7,zone:s.zone,x:0,y:10,hp:30,moving:true}
  ]};
  scanFor(s,.1);
  assert.deepEqual(trackerScan(s).contacts,[],"neither source leaks a return before the sweep arrives");
  scanFor(s,.75);
  const echoes=trackerScan(s).contacts;
  assert.deepEqual(echoes.map(e=>e.key),["static:0","horde:1","horde:7","static:1"]);
  assert.deepEqual(echoes.map(e=>e.dist),[6,8,10,Math.hypot(10,10)]);
  assert.equal(consumeField(s).filter(e=>e.id==="trackerContact").length,1,"one audible announcement for a mixed sweep");
});

test("v1.32: namespaced contact identities survive a horde save while radar samples remain transient",()=>{
  const s=beginWorld(hadleyHorde);
  for(const e of s.enemies)e.hp=0;
  Object.assign(s.enemies[0],{id:1,x:s.player.x+6,y:s.player.y,hp:45,moving:true});
  s.horde.enemies=[{id:1,kind:"warrior",zone:s.zone,x:s.player.x+8,y:s.player.y,hp:30,
    heading:0,moving:true,elite:false}];
  s.horde.nextId=2;
  toggleTracker(hadleyHorde,s);
  scanFor(s,.8);
  assert.deepEqual(trackerScan(s).contacts.map(e=>[e.key,e.dist]),[["static:0",6],["horde:1",8]]);
  const keys=[...worldContacts(s)].map(c=>c.key);
  const restored=decodeWorld(encodeWorld(s),hadleyHorde);
  assert.ok(restored);
  assert.equal(restored.trackerOn,true);
  assert.deepEqual([...worldContacts(restored)].map(c=>c.key),keys);
  assert.equal(trackerScan(restored),undefined,"the saved run carries no old scan or last-contact sample");
  restored.horde.enemies[0].x=restored.player.x+12;
  scanFor(restored,.1);
  assert.deepEqual(trackerScan(restored).contacts,[],"restoration starts a fresh wave");
  scanFor(restored,.6);
  assert.deepEqual(trackerScan(restored).contacts.map(e=>[e.key,e.dist]),[["static:0",6],["horde:1",12]],
    "the stable horde identity reports its current position instead of its pre-save position");
});
