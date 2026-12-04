import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,boardOrLeave,decodeWorld,encodeWorld,stepWorld} from "./world-engine.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {toggleTracker,advanceTracker,trackerScan,trackerReadout} from "./world-tracker.mjs";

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
