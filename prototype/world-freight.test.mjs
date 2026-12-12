import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {FREIGHT,freightCount,heldCrate,freightHint} from "./world-freight.mjs";
import {activeVehicle,beginWorld,boardOrLeave,stepWorld,encodeWorld,decodeWorld,nearbyAction,interact,vehicleNear} from "./world-engine.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";

const resume=(s,w=hadley)=>decodeWorld(encodeWorld(s),w);
const run=(s,ticks,input={},world=hadley,hz=60)=>{
  for(let i=0;i<ticks;i++)stepWorld(world,s,input,1/hz);
};
function mount(world=hadley,hz=60){
  const s=beginWorld(world);
  if(s.horde)s.horde.nextSpawn=1e5;
  assert.equal(vehicleNear(s).v.kind,"apc");
  run(s,4*hz/3,{x:1,y:1},world,hz);
  assert.equal(boardOrLeave(world,s),"Power Loader");
  assert.equal(activeVehicle(s).kind,"loader");
  assert.equal(nearbyAction(world,s).type,"freight");
  return s;
}

test("A free-roam cargo run uses only controls, including pickup and unloading at 30 and 60 Hz",()=>{
  for(const hz of [30,60]){
    let s=mount(hadley,hz);
    assert.match(interact(hadley,s),/A chargée/);
    run(s,hz,{forward:1,fire:true},hadley,hz);
    assert.equal(s.shots.length,0);
    assert.equal(nearbyAction(hadley,s),undefined);
    assert.match(interact(hadley,s),/Quai/);
    assert.equal(heldCrate(s).id,"A");
    s=resume(s);
    run(s,hz*3,{forward:1},hadley,hz);
    run(s,hz/2,{brake:true},hadley,hz);
    assert.equal(activeVehicle(s).speed,0);
    assert.match(freightHint(hadley,s),/Livrer/);
    assert.match(interact(hadley,s),/livrée/);
    assert.equal(s.freight.supplies,1);
    assert.equal(freightCount(s),1);
    assert.equal(heldCrate(s),undefined);
    interact(hadley,s);
    assert.equal(s.freight.supplies,1);
    assert.equal(boardOrLeave(hadley,s),"À pied.");
    run(s,hz/2,{x:1},hadley,hz);
    assert.equal(nearbyAction(hadley,s),undefined,"full health preserves the reserve");
    s=resume(s);
    s.hp=41;
    assert.equal(nearbyAction(hadley,s).type,"supply");
    assert.match(interact(hadley,s),/35 PV/);
    assert.equal(s.hp,41+FREIGHT.healing);
    interact(hadley,s);
    assert.equal(s.hp,76);
    assert.equal(resume(s).freight.supplies,0);
    assert.deepEqual(s.checked,[]);
  }
});

test("The cargo prompt rounds the remaining distance like the destination display",()=>{
  const s=mount(),v=activeVehicle(s);
  interact(hadley,s);
  const dock=hadley.freight.dock;
  for(const [distance,label] of [[10.25,"10 m"],[10.75,"11 m"]]){
    Object.assign(v,{x:dock.x-distance,y:dock.y});
    assert.ok(freightHint(hadley,s).includes("Quai · "+label+" ·"));
  }
});

test("The second crate can be carried, set down, recovered and delivered once",()=>{
  const s=mount(),v=activeVehicle(s);
  Object.assign(v,{y:456});
  assert.match(interact(hadley,s),/B chargée/);
  assert.match(interact(hadley,s),/déposée/);
  assert.equal(freightCount(s),0);
  assert.ok(resume(s));
  assert.match(interact(hadley,s),/B chargée/);
  // Supply dock checkpoint. The first crate remains independently actionable.
  Object.assign(v,{x:1017,y:451});run(s,1);
  assert.match(interact(hadley,s),/B livrée/);
  Object.assign(v,{x:1006.5,y:451});run(s,1);
  assert.match(interact(hadley,s),/A chargée/);
  Object.assign(v,{x:1017});run(s,1);
  assert.match(interact(hadley,s),/A livrée/);
  assert.equal(freightCount(s),2);
  assert.equal(resume(s).freight.supplies,2);
  assert.match(freightHint(hadley,s),/Fret livré/);
  assert.equal(nearbyAction(hadley,s),undefined);
});

test("Handling is directional, respects walls, can resume parked under load, and keeps a single load",()=>{
  const s=mount(),v=activeVehicle(s);
  v.heading=Math.PI;
  assert.equal(nearbyAction(hadley,s),undefined);
  v.heading=0;
  const walls=[...hadley.zones[0].walls,[1008.3,449,.2,4]];
  const obstructed={...hadley,zones:[{...hadley.zones[0],walls},...hadley.zones.slice(1)]};
  assert.equal(nearbyAction(obstructed,s),undefined);
  assert.ok(!heldCrate(s));
  interact(hadley,s);
  run(s,35,{turn:1});
  assert.ok(Math.abs(heldCrate(s).y-v.y)>1);
  boardOrLeave(hadley,s);
  assert.equal(s.seat,-1);
  const loaded=resume(s);
  assert.equal(heldCrate(loaded).id,"A");
  assert.equal(boardOrLeave(hadley,loaded),"Power Loader");
  assert.match(interact(hadley,loaded),/déposée/);
  assert.ok(resume(loaded));
});

test("Horde modal, terminal state and foot-only extraction stay authoritative in the loader",()=>{
  const w=hadleyHorde,s=mount(w);
  s.horde.offers=["damage","range","armor"];
  const before=encodeWorld(s);
  assert.equal(interact(w,s),"");
  run(s,10,{forward:1},w);
  boardOrLeave(w,s);
  assert.equal(before,encodeWorld(s));
  s.horde.offers=[];
  const v=activeVehicle(s);
  s.horde.enemies.push({id:s.horde.nextId++,kind:"warrior",hp:30,x:v.x+.2,y:v.y,heading:0,zone:s.zone,elite:false,moving:false});
  run(s,1,{fire:true},w);
  assert.equal(s.hp,97);
  assert.equal(s.horde.enemies[0].hp,30);
  Object.assign(v,{x:w.extraction.x,y:w.extraction.y});
  s.horde.elapsed=902;
  assert.notEqual(nearbyAction(w,s)?.type,"hordeExtract");
  interact(w,s);
  assert.equal(s.horde.hold,0);
  s.result="lost";s.hp=0;
  assert.equal(nearbyAction(w,s),undefined);
  assert.equal(interact(w,s),"");
});

test("Pre-1.36 seats keep their indices and access provenance even if the old APC occupied the loader bay",()=>{
  for(const w of [hadley,hadleyHorde,...otherWorlds]){
    const s=beginWorld(w);
    delete s.soloVersion;delete s.squad;delete s.accessVersion;
    if(s.freight){
      delete s.freight;
      const loader=s.vehicles.pop();
      const p={x:loader.x,y:loader.y};
      Object.assign(s.vehicles[0],p);Object.assign(s.player,p);s.seat=0;
    }
    const restored=resume(s,w);
    assert.ok(restored,w.id);
    assert.equal(restored.accessVersion,132);
    assert.equal(restored.seat,s.seat);
    assert.equal(restored.soloVersion,136);
    assert.deepEqual(restored.vehicles.slice(0,s.vehicles.length),s.vehicles);
    assert.equal(!!restored.freight,w===hadley||w===hadleyHorde);
    if(restored.freight){
      const loader=restored.vehicles[2];
      assert.ok(vehicleDistance(restored.vehicles[0],loader.x,loader.y)>1.2);
    }
    assert.ok(resume(restored,w));
  }
});

test("Corrupt cargo, passenger, vehicle and migration inputs are rejected rather than regenerated",()=>{
  const s=mount();
  interact(hadley,s);
  for(const corrupt of [
    x=>delete x.soloVersion, x=>x.soloVersion="136",x=>delete x.squad, x=>delete x.freight,
    x=>x.vehicles.pop(), x=>x.vehicles[2].airborne=true, x=>x.vehicles[2].stride=-1,
    x=>x.freight.supplies=1, x=>x.freight.crates[1].id="A", x=>x.freight.crates[1].state="held",
    x=>x.freight.crates[0].x+=5, x=>x.freight.crates[1].state="delivered",
    x=>x.freight.crates[0].zone="traffic", x=>x.freight.crates[1].x=-1,
    x=>x.squad.members[0].aboard=true, x=>x.freight.crates=null,
  ]){
    const altered=structuredClone(s);corrupt(altered);assert.equal(resume(altered),null,corrupt.toString());
  }
});
