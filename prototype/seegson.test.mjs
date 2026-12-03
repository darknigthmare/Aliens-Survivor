import test from "node:test";
import assert from "node:assert/strict";
import {create,step,choose,canExtract,center,deploy,interactDoor,interactCache,equipWeapon,fits} from "./core.mjs";
import {BATON,STATION,SEEGSON_MISSION,SEEGSON_UPGRADES,batonStrikeTick,empRadius,empDuration,stationGoal} from "./seegson-contract.mjs";
import {restoreRun,serializeRun,savedContractState,savedQueenState} from "./save.mjs";
import {observeField,consumeField} from "./field-cues.mjs";

const fresh=()=>create(2137,"weapon_m41a",SEEGSON_MISSION);
function walk(run,...points) {
  for (const point of points) {
    let reached=false;
    for (let tick=0;tick<600;tick++) {
      const dx=point.x-run.p.x,dy=point.y-run.p.y,length=Math.hypot(dx,dy);
      if (length<3) {reached=true;break;}
      assert.equal(run.state,"run");
      step(run,{x:dx/length,y:dy/length});
    }
    assert.ok(reached,"Destination inaccessible "+JSON.stringify(point));
  }
}
function resume(run) {
  const raw=serializeRun(run),restored=restoreRun(raw);
  assert.equal(serializeRun(restored),raw);
  return restored;
}
function collectParts(run) {
  walk(run,center(21,21),center(21,13),STATION.lockers[0]);
  step(run,{interact:true});
  step(run,{interact:true});
  assert.equal(run.p.xp,4);
  assert.deepEqual(run.station.parts,["relay"]);
  walk(run,center(21,14),center(21,21),center(27,21),center(27,28),STATION.lockers[1]);
  step(run,{interact:true});
  assert.equal(run.state,"upgrade");
}
function returnToBench(run) {
  walk(run,center(27,28),center(27,21),center(13,21),STATION.bench);
  step(run,{interact:true});
  assert.equal(run.station.device,"held");
}

test("three maintenance builds can escape Sevastopol with every Joe active, using normal inputs",()=>{
  for (const upgrade of Object.keys(SEEGSON_UPGRADES)) {
    let s=fresh();
    assert.equal(s.weaponId,BATON);
    assert.equal(s.enemies.length,3);
    assert.equal(canExtract(s),false);
    assert.equal(interactDoor(s),false);
    assert.equal(interactCache(s),false);
    assert.equal(deploy(s),false);
    assert.equal(equipWeapon(s,"weapon_m41a"),false);
    assert.equal(fits(s.grid,STATION.gate.x,STATION.gate.y,s.p.r),false);
    collectParts(s);
    assert.equal(s.p.level,2);
    assert.equal(s.p.xp,0);
    s=resume(s);
    assert.deepEqual(s.offers,Object.keys(SEEGSON_UPGRADES));
    const beforeChoice=s.tick;
    step(s,{x:1,interact:true});
    assert.equal(s.tick,beforeChoice);
    assert.equal(choose(s,"damage"),false);
    assert.ok(choose(s,upgrade));
    assert.equal(s.station.upgrade,upgrade);
    assert.equal(empRadius(s),upgrade==="seegson:capacitor"?172:112);

    returnToBench(s);
    if (upgrade==="seegson:capacitor") {
      // The wrong location spends a module. Its components can recharge it repeatedly.
      step(s,{deploy:true});
      for (let i=0;i<60;i++) step(s);
      assert.equal(s.station.unlocked,false);
      assert.equal(s.station.device,"spent");
      assert.deepEqual(stationGoal(s).point,STATION.bench);
      step(s,{interact:true});
      assert.equal(s.station.device,"held");
    }
    walk(s,center(14,21),center(39,21),STATION.terminal);
    step(s,{deploy:true});
    assert.equal(s.station.device,"placed");
    s=resume(s);
    for (let i=0;i<32;i++) step(s);
    assert.equal(s.station.device,"armed");
    s=resume(s);
    for (let i=0;i<28;i++) step(s);
    assert.equal(s.station.device,"spent");
    assert.equal(s.station.unlocked,true);
    // The nearby Joe is just beyond the standard field on this route.
    const stunned=s.enemies.filter(e=>e.motion.phase==="stunned");
    assert.equal(stunned.length,upgrade==="seegson:capacitor"?1:0);
    for (const joe of stunned) assert.equal(joe.motion.until,s.tick+empDuration(s));
    assert.equal(canExtract(s),false);
    step(s,{interact:true});
    assert.equal(canExtract(s),true);
    assert.ok(fits(s.grid,STATION.gate.x,STATION.gate.y,s.p.r));
    s=resume(s);
    walk(s,center(42,19),STATION.exit);
    step(s,{interact:true});
    assert.equal(s.state,"won");
    assert.equal(s.kills,0);
    assert.equal(s.sentries.length,0);
    assert.equal(savedQueenState(serializeRun(s)),null);
    assert.equal(savedContractState(serializeRun(s),SEEGSON_MISSION),"complete");
  }
});

test("a Working Joe signals a grab, can be interrupted with the baton and can be dodged",()=>{
  const s=fresh(),joe=s.enemies[0];
  Object.assign(s.p,{x:joe.x-38,y:joe.y});
  observeField(s);
  step(s);
  assert.equal(joe.motion.phase,"reach");
  const hp=s.p.hp;
  step(s,{reload:true});
  for (let i=0;i<batonStrikeTick;i++) step(s);
  assert.equal(s.station.batonHit,true);
  assert.equal(joe.motion.phase,"stunned");
  assert.equal(joe.motion.until,s.tick+72);
  assert.equal(s.p.hp,hp);
  assert.ok(consumeField(s).some(cue=>cue.id==="batonHit"));
  // The Joe aims again after recovery, then misses when the player crosses the doorway.
  for (let i=0;i<72;i++) step(s);
  assert.equal(joe.motion.phase,"reach");
  for (let i=0;i<45;i++) step(s,{y:-1});
  assert.equal(s.p.hp,hp);
});
test("insulation reduces a grab and contact charge prolongs its interruption",()=>{
  for (const upgrade of ["seegson:insulation","seegson:charge"]) {
    const s=fresh(),joe=s.enemies[0];
    s.station.upgrade=upgrade;
    Object.assign(s.p,{x:joe.x-38,y:joe.y});
    for(let i=0;i<44;i++) step(s);
    assert.equal(s.p.hp,upgrade==="seegson:insulation"?90:78);
    step(s,{reload:true});
    for(let i=0;i<batonStrikeTick;i++) step(s);
    assert.equal(joe.motion.until,s.tick+(upgrade==="seegson:charge"?140:72));
  }
});
test("a technician who stays in reach loses the contract and restores the loss",()=>{
  const s=fresh();
  walk(s,center(21,21),center(21,15),STATION.sentries[0]);
  for(let i=0;i<700 && s.state==="run";i++) step(s);
  assert.equal(s.state,"dead");
  assert.equal(s.p.hp,0);
  assert.equal(savedContractState(serializeRun(s),SEEGSON_MISSION),"lost");
});
test("station saves reject impossible equipment, rank, EMP and Joe states",()=>{
  const s=fresh();
  for(const edit of [
    r=>r.station.parts=["cell","cell"],
    r=>r.station.upgrade="seegson:charge",
    r=>r.station.device="armed",
    r=>r.station.unlocked=true,
    r=>r.enemies[0].motion.phase="charge",
    r=>r.enemies[0].motion.heading=100,
    r=>r.weaponId="weapon_m41a",
    r=>r.terminal.activated=true
  ]) {
    const doc=JSON.parse(serializeRun(s));edit(doc.run);
    assert.throws(()=>restoreRun(JSON.stringify(doc)),/invalide/);
  }
});


test("the pulse cannot cross the electrical cabinet even inside its radius",()=>{
  const s=fresh();
  const [exposed,sheltered]=s.enemies;
  Object.assign(s.p,center(34,17));
  Object.assign(exposed,center(34,16));
  Object.assign(sheltered,center(37,17));
  s.station.device="held";
  step(s,{deploy:true});
  // Keep the test subjects on opposite sides until the tick before the pulse.
  for (let n=0;n<59;n++) step(s);
  Object.assign(exposed,center(34,16));
  Object.assign(sheltered,center(37,17));
  step(s);
  assert.equal(s.station.device,"spent");
  assert.equal(exposed.motion.phase,"stunned");
  assert.equal(exposed.motion.until,s.tick+184);
  assert.notEqual(sheltered.motion.phase,"stunned");
});
