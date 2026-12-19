// Sortie 7 — départ du dépôt et débarquement au poste. Aucun changement de
// position, d’ordre ou de progression hors des commandes du terrain.
import assert from "node:assert/strict";
import {boardOrLeave,stepWorld} from "../prototype/world-engine.mjs";
import {driverAction,driverReady,RAIL,STOPS} from "../prototype/world-driver.mjs";
import {VEHICLE_TYPES} from "../prototype/world-vehicles.mjs";
import {driveFactor} from "../prototype/world-maintenance.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

const rounded=n=>Number(n.toFixed(3));
export function runDriver(world,s,hz){
  assert.ok(hz===30||hz===60);
  assert.equal(s.zone,"lv426");
  assert.equal(s.seat,-1);
  assert.equal(s.driver.phase,"idle");
  const start=s.time,apc=s.vehicles.find(v=>v.kind==="apc"),spec=VEHICLE_TYPES.apc;
  assert.ok(Math.hypot(apc.x-STOPS.home.x,apc.y-STOPS.home.y)<1);
  assert.equal(boardOrLeave(world,s),spec.label);
  let peak=0;
  function tick(input={}){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    const x=apc.x,y=apc.y,rail=s.driver.flight;
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing","Convoi interrompu");
    assert.ok(Math.hypot(apc.x-x,apc.y-y)<=spec.forward/hz+1e-8);
    assert.ok(s.driver.flight>=rail&&s.driver.flight-rail<=RAIL.speed/hz+1e-8);
    peak=Math.max(peak,Math.abs(apc.speed));
  }
  const team=s.squad.members.filter(m=>m.recruited&&m.hp>0);
  for(let i=0;i<6*hz&&team.some(m=>!m.aboard);i++)tick();
  assert.ok(team.every(m=>m.aboard),"Il reste un équipier à pied au dépôt");
  const pilot=team.find(m=>m.role==="pilot")??team[0];
  driverAction(world,s,"escort");
  assert.equal(s.driver.phase,"convoy");
  if(pilot){
    driverAction(world,s,"east",pilot.id);
    assert.equal(s.driver.memberId,pilot.id);
  }
  for(let i=0;i<36*hz&&s.driver.phase!=="delivered";i++){
    const remaining=STOPS.east.x-apc.x;
    const throttle=Math.min(12,Math.sqrt(Math.max(0,20*remaining)));
    const capacity=spec.forward*driveFactor(apc.maintenance);
    tick(pilot?{}:remaining<.7?{brake:true}:{forward:Math.min(1,throttle/capacity)});
    assert.notEqual(s.driver.mode,"blocked","Obstacle sur la piste Est");
  }
  assert.equal(s.driver.phase,"delivered");
  assert.equal(s.driver.flight,RAIL.length);
  assert.ok(Math.abs(apc.speed)<=.1);
  driverAction(world,s,"unload");
  assert.ok(driverReady(s));
  assert.equal(s.seat,-1);
  assert.equal(s.driver.landed,team.length);
  assert.ok(team.every(m=>!m.aboard));
  return {pilot:pilot?.id??"manual",landed:s.driver.landed,assisted:rounded(s.driver.assisted),
    metres:s.driver.flight,seconds:rounded(s.time-start),peakSpeed:rounded(peak),
    x:rounded(apc.x),y:rounded(apc.y),fuel:rounded(apc.maintenance.fuel)};
}
