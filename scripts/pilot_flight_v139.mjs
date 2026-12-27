// Sortie 5, variante aérienne. Mêmes axes analogiques et mêmes commandes que
// dans le jeu. Aucun déplacement direct ni modification de l’état du convoi.
import assert from "node:assert/strict";
import {boardOrLeave,flight,stepWorld} from "../prototype/world-engine.mjs";
import {TRANSFER,TRIAGE} from "../prototype/world-relief.mjs";
import {VEHICLE_TYPES} from "../prototype/world-vehicles.mjs";

const k=VEHICLE_TYPES.dropship;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const rounded=n=>Number(n.toFixed(3));

export function flyConvoy(world,s,hz){
  assert.ok(hz===30||hz===60);
  assert.equal(s.zone,TRANSFER.zone);
  assert.equal(s.seat,-1);
  assert.equal(s.career.stage,4);
  assert.equal(s.recovery.patient,"safe");
  assert.equal(s.relief.phase,"awaiting");
  const ship=s.vehicles.find(v=>v.kind==="dropship"),start=s.time;
  assert.ok(ship&&!ship.airborne);
  let peakSpeed=0;
  function tick(input={}){
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing","Interruption du transfert médical");
    peakSpeed=Math.max(peakSpeed,Math.abs(ship.speed));
  }
  function walk(x,y){
    for(let i=0;i<12*hz;i++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.08)return;
      const norm=Math.max(7/hz,d);
      tick({x:dx/norm,y:dy/norm,sprint:true});
    }
    assert.fail("Accès au Cheyenne bloqué à "+s.player.x+", "+s.player.y);
  }
  function face(target){
    for(let i=0;i<6*hz;i++){
      const delta=wrap(target-ship.heading);
      if(Math.abs(delta)<.0005)return;
      tick({turn:Math.max(-1,Math.min(1,delta*hz/k.turn))});
    }
    assert.fail("Virage incomplet au cap "+ship.heading);
  }
  function leg(stop,x,y,phase){
    assert.equal(flight(world,s),"En vol.");
    face(Math.atan2(y-ship.y,x-ship.x));
    for(let i=0;i<20*hz;i++){
      const distance=Math.hypot(x-ship.x,y-ship.y);
      if(distance<.08)break;
      // Consigne sous la limite patient de 42 m/s. La décélération normale
      // suffit avec une marge de 20 % et une approche lente au dernier mètre.
      const speed=Math.min(38,Math.sqrt(1.6*k.brake*distance),distance*5);
      tick({forward:speed/k.forward});
    }
    for(let i=0;i<hz&&ship.speed;i++)tick({brake:true});
    assert.ok(Math.hypot(ship.x-x,ship.y-y)<.2,"Le Cheyenne a dépassé son point de posé");
    face(0);
    assert.ok(Math.hypot(ship.x-stop.x,ship.y-stop.y)<=stop.radius);
    assert.equal(flight(world,s),"Dropship posé.");
    for(let i=0;i<Math.ceil((stop.duration+.5)*hz)&&s.relief.phase!==phase;i++)tick();
    assert.equal(s.relief.phase,phase);
    assert.equal(s.relief.carrier,"dropship");
    return {x:rounded(ship.x),y:rounded(ship.y)};
  }

  // Passer au sud de l’APC puis rejoindre le bord avant de la navette.
  walk(ship.x+k.length/2+3,451);
  walk(ship.x+k.length/2+1,ship.y+4);
  assert.match(boardOrLeave(world,s),/Cheyenne/);
  for(let i=0;i<18*hz&&s.dropshipTransfer;i++)tick();
  assert.equal(s.vehicles[s.seat],ship);
  const team=s.squad.members.filter(m=>m.recruited&&m.hp>0);
  for(let i=0;i<5*hz&&team.some(m=>!m.aboard);i++)tick();
  const aboard=team.filter(m=>m.aboard).length;
  assert.equal(aboard,team.length,"Attendre les équipiers avant de décoller");
  // Le centre de la piste laisse les ailes trop proches du chargeur et de
  // l’APC. Ce décalage garde les deux engins garés et la rampe arrière libre.
  const pickup=leg(TRANSFER,TRANSFER.x+5,TRANSFER.y-3,"transit");
  const triage=leg(TRIAGE,TRIAGE.x,TRIAGE.y-3,"delivered");
  assert.equal(s.relief.stability,100);
  assert.match(boardOrLeave(world,s),/Débarquement|À pied/);
  for(let i=0;i<18*hz&&s.dropshipTransfer;i++)tick();
  assert.equal(s.seat,-1);
  return {pickup,triage,peakSpeed:rounded(peakSpeed),aboard,seconds:rounded(s.time-start),
    fuel:rounded(ship.maintenance.fuel)};
}
