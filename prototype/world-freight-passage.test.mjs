import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {
  beginWorld,encodeWorld,decodeWorld,stepWorld,boardOrLeave,activeVehicle,interact,nearbyAction,flight
} from "./world-engine.mjs";
import {
  PASSAGE,blocksPassage,passageBlocked,heldCrate,stowedFreight,freightBlocked,freightCount,freightHint
} from "./world-freight.mjs";
import {vehicleDistance} from "./world-vehicles.mjs";

const finish=s=>{for(let i=0;i<1200&&s.dropshipTransfer;i++)stepWorld(hadley,s,{},1/60)};
const south=Math.PI/2,north=-south,west=Math.PI;
const resume=(s,w=hadley)=>decodeWorld(encodeWorld(s),w);
function run(w,s,ticks,input,hz=60){
  for(let i=0;i<ticks;i++)stepWorld(w,s,input,1/hz);
}

// Controls only. No teleports, edits to actors, or suppression of waves.
function controls(w,hz){
  const s=beginWorld(w);
  const wait=(seconds,input)=>run(w,s,Math.round(seconds*hz),input,hz);
  wait(4/3,{x:1,y:1});assert.equal(boardOrLeave(w,s),"Power Loader");
  function face(target){
    const v=activeVehicle(s),angle=target-v.heading,step=(heldCrate(s)?1.5:2)/hz;
    run(w,s,Math.floor(Math.abs(angle)/step),{turn:Math.sign(angle)},hz);
    run(w,s,1,{turn:(target-v.heading)/step},hz);
    assert.ok(Math.abs(target-v.heading)<1e-6);
  }
  function drive(seconds,forward=1){
    wait(seconds,{forward});wait(.5,{brake:true});
    assert.equal(activeVehicle(s).speed,0);
  }
  return {s,face,drive,wait};
}

test("Hadley libre à 30 et 60 Hz, trois bobines dégagées aux commandes et voie franchissable",()=>{
  for(const hz of [30,60]){
    const {s,face,drive}=controls(hadley,hz);
    assert.equal(passageBlocked(s),3);
    face(south);drive(3);
    assert.match(interact(hadley,s),/Bobine 2 saisie/);
    assert.equal(passageBlocked(s),3,"soulever sur place ne dégage pas la voie");
    drive(2,-1);face(north);drive(4.5);
    assert.match(interact(hadley,s),/Bobine 2 embarquée · APC/);
    assert.equal(stowedFreight(resume(s),s.vehicles[0]).id,"2");
    assert.equal(passageBlocked(s),2);
    drive(5.3,-1);face(west);drive(.7);face(south);drive(.8);
    assert.match(interact(hadley,s),/Bobine 1 saisie/);
    drive(1,-1);face(west);
    assert.match(interact(hadley,s),/Bobine 1 déposée/);
    assert.equal(passageBlocked(s),1);
    drive(1.8,-1);face(south);drive(.6);
    assert.match(interact(hadley,s),/Bobine 3 saisie/);
    drive(1.7,-1);face(0);drive(2);
    assert.match(interact(hadley,s),/Bobine 3 déposée/);
    assert.equal(freightCount(s),0);assert.equal(s.freight.supplies,0);
    const clear=resume(s);
    assert.equal(passageBlocked(clear),0);
    assert.equal(passageBlocked(beginWorld(hadley)),3,"aucune mutation de la carte partagée");
    for(const c of clear.freight.blockers.filter(c=>c.state==="waiting"))
      assert.equal(freightBlocked(clear,clear.zone,c.x,c.y,.43),true);

    // Compare identical approaches, lined up for the southern crossing.
    for(const state of [beginWorld(hadley),clear]){
      const open=state===clear;
      state.seat=-1;Object.assign(state.player,{x:PASSAGE.x,y:459});
      run(hadley,state,2*hz,{y:1},hz);
      assert.equal(state.player.y>PASSAGE.y,open);
      const apc=state.vehicles[state.seat=0];
      Object.assign(apc,{x:PASSAGE.x,y:455,heading:south});
      run(hadley,state,2*hz,{forward:1},hz);
      assert.equal(apc.y>PASSAGE.y,open);
      assert.ok(resume(state));
    }
  }
});

test("Deux Hadley, chargement, déchargement puis transport de la caisse A en APC aux commandes",()=>{
  for(const w of [hadley,hadleyHorde])for(const hz of [30,60]){
    const {s,face,drive,wait}=controls(w,hz);
    assert.match(interact(w,s),/A chargée/);
    face(north);drive(1.5);
    assert.match(interact(w,s),/A embarquée · APC/);
    assert.equal(heldCrate(s),undefined);
    assert.match(interact(w,s),/A déchargée · APC/);
    assert.equal(heldCrate(resume(s,w)).id,"A");
    assert.match(interact(w,s),/A embarquée · APC/);
    assert.equal(boardOrLeave(w,s),"À pied.");
    wait(.6,{x:-1});wait(1,{y:-1});
    assert.equal(boardOrLeave(w,s),"APC M577");
    drive(1);
    const save=resume(s,w),v=activeVehicle(save),c=stowedFreight(save,v);
    assert.equal(c.id,"A");
    assert.ok(v.x>w.vehicles[0].x+5);
    assert.equal(c.x,v.x);assert.equal(c.y,v.y);
    assert.equal(save.freight.supplies,0);
  }
});

test("Cheyenne, transfert depuis la plateforme et reprise en vol au-dessus des bobines et des bâtiments",()=>{
  const {s,face,drive}=controls(hadley,60);
  interact(hadley,s);face(west);drive(8.5);face(north);drive(2.5);
  assert.match(interact(hadley,s),/Transfert.*caisse A/);assert.equal(heldCrate(s).id,'A');finish(s);assert.equal(stowedFreight(s,s.vehicles[1]).id,'A');
  assert.match(interact(hadley,s),/Transfert.*caisse A/);finish(s);assert.equal(heldCrate(s).id,'A');
  assert.match(interact(hadley,s),/Transfert.*caisse A/);finish(s);assert.equal(stowedFreight(s,s.vehicles[1]).id,'A');
  assert.equal(boardOrLeave(hadley,s),"À pied.");
  // Place the pilot on board and sample two critical points in flight.
  const v=s.vehicles[s.seat=1];
  assert.equal(flight(hadley,s),"En vol.");
  for(const [x,y] of [[PASSAGE.x,PASSAGE.y],[1018,516]]){
    Object.assign(v,{x,y});
    run(hadley,s,1,{});
    const next=resume(s);
    assert.ok(next);
    assert.equal(stowedFreight(next,v).x,x);
    assert.match(flight(hadley,s),/aire dégagée/);
    assert.ok(v.airborne);
  }
});

function positioned(x,y,heading){
  const s=beginWorld(hadley);
  const v=s.vehicles[s.seat=2];
  Object.assign(v,{x,y,heading});
  run(hadley,s,1,{});
  return s;
}

test("Pose refusée sur un civil, un coéquipier, le quai de soins ou l’extraction",()=>{
  const s=positioned(PASSAGE.x,461.5,south),v=activeVehicle(s);
  interact(hadley,s);
  for(const {x,y} of [hadley.freight.dock,hadley.extraction]){
    Object.assign(v,{x:x-2.1,y,heading:0});
    run(hadley,s,1,{});
    assert.equal(nearbyAction(hadley,s),undefined);
    assert.equal(heldCrate(s).id,"2");
    assert.equal(s.freight.supplies,0);
  }
  for(const m of [s.civilians[0],s.squad.members[0]]){
    Object.assign(v,{x:1029,y:465,heading:0});
    Object.assign(m,{x:1031.1,y:465});
    assert.equal(nearbyAction(hadley,s),undefined);
    assert.match(interact(hadley,s),/zone de pose/);
    assert.equal(heldCrate(s).id,"2");
    m.x+=5;
  }
  assert.match(interact(hadley,s),/déposée/);
  assert.equal(blocksPassage(s.freight.blockers[1]),false);
});

test("Une place par soute, engins immobilisés, pinces dégagées et accès sans mur",()=>{
  const s=positioned(1006.5,451,0),v=activeVehicle(s),apc=s.vehicles[0];
  interact(hadley,s);Object.assign(v,{y:449.3,heading:north});run(hadley,s,1,{});
  const z=hadley.zones[0],walls=[...z.walls,[1004,447,.1,3],[1004,447,5,.1]];
  const w={...hadley,zones:[{...z,walls},...hadley.zones.slice(1)]};
  assert.notEqual(nearbyAction(w,s)?.op,"embark");
  apc.speed=1;assert.equal(nearbyAction(hadley,s),undefined);
  apc.speed=0;assert.equal(nearbyAction(hadley,s).op,"embark");
  interact(hadley,s);
  v.y=448.2;
  assert.equal(nearbyAction(hadley,s),undefined);
  assert.match(freightHint(hadley,s),/Reculer/);
  Object.assign(v,{y:456,heading:0});
  interact(hadley,s);
  Object.assign(v,{y:449.3,heading:north});run(hadley,s,1,{});
  assert.match(interact(hadley,s),/Soute occupée/);
  assert.equal(stowedFreight(s,apc).id,"A");
  assert.equal(heldCrate(s).id,"B");
  assert.ok(resume(s));
});

test("Migration v1.36, l’APC garé dans le passage et la caisse tenue restent en place",()=>{
  for(const w of [hadley,hadleyHorde]){
    const s=beginWorld(w);s.seat=2;interact(w,s);
    const apc=s.vehicles[0];
    Object.assign(apc,{x:PASSAGE.x,y:PASSAGE.y});
    delete s.fieldVersion;delete s.civilians;delete s.freight.blockers;
    for(const v of s.vehicles)delete v.maintenance;
    const migrated=resume(s,w);
    assert.ok(migrated);assert.equal(migrated.vehicles[0].x,apc.x);
    assert.equal(migrated.vehicles[0].y,apc.y);
    assert.deepEqual(migrated.freight.crates,s.freight.crates);
    assert.equal(migrated.freight.blockers.length,3);
    for(const c of migrated.freight.blockers)assert.ok(vehicleDistance(apc,c.x,c.y)>=.7);
    assert.deepEqual(resume(migrated,w).freight,migrated.freight);
  }
});

test("Rejet des sauvegardes sans bobines, incohérentes, superposées ou à soute dupliquée",()=>{
  const s=positioned(1006.5,451,0),v=activeVehicle(s);
  interact(hadley,s);Object.assign(v,{y:449.3,heading:north});run(hadley,s,1,{});
  interact(hadley,s);
  assert.ok(resume(s));
  for(const corrupt of [
    f=>delete f.blockers, f=>f.blockers=null, f=>f.blockers.pop(), f=>f.blockers[2]=null,
    f=>f.blockers[1].id="1", f=>f.blockers[0].zone="traffic", f=>f.blockers[0].x=-1,
    f=>f.blockers[1].x=f.blockers[0].x, f=>f.blockers[0].state="delivered",
    f=>f.blockers[0].state="held",f=>f.blockers[0].state="dropship", f=>f.crates[0].x++,
    f=>Object.assign(f.blockers[0],{x:1005,y:445,state:"apc"}),
    f=>Object.assign(f.blockers[0],hadley.freight.dock),
    f=>Object.assign(f.blockers[0],{x:1006.5,y:449.3}),
  ]){
    const current=structuredClone(s);corrupt(current.freight);
    assert.equal(resume(current),null,corrupt.toString());
  }
});
