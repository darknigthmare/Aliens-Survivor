import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {beginWorld,boardOrLeave,decodeWorld,encodeWorld,interact,stepWorld} from "./world-engine.mjs";
import {startCareer,careerReady,careerGoal} from "./world-career.mjs";
import {newDriver,driverGoal,driverReady,driverPoints,driverAction,driverInput,driverStatus,STOPS,RAIL} from "./world-driver.mjs";
import {drawDriver} from "./world-driver-art.mjs";
import {mobilize} from "./world-specialists.mjs";
import {recoveryAction} from "./world-recovery.mjs";
import {runDriver} from "../scripts/pilot_driver_v140.mjs";

const load=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const order=(s,id,member="marine")=>driverAction(w,s,id,member);
function frames(s,n,input={}){
  for(let i=0;i<n;++i)stepWorld(w,s,input,1/60);
}
function squad(world=w,count=1){
  const s=beginWorld(world);
  for(let i=0;i<Math.min(3,count);i++)interact(world,s);
  if(count===6)mobilize(world,s);
  return s;
}
function departure(escort=true){
  const s=squad();
  boardOrLeave(w,s);
  if(escort)order(s,"escort");
  order(s,"east");
  return s;
}

test("Journaux 1.39 à pied et embarqués, aucune délégation implicite et aucune navette hors Hadley",()=>{
  for(const world of [w,hadleyHorde,...otherWorlds]){
    const s=beginWorld(world);
    if(world===w)boardOrLeave(w,s);
    for(const key of ["frontierVersion","driver","grid","stretcher","frontier"])delete s[key];
    const next=load(s,world);
    assert.ok(next,world.id);
    assert.deepEqual(next.driver,newDriver(world));
    assert.deepEqual(next.vehicles,s.vehicles);
    assert.deepEqual(driverPoints(next),[]);
    const input={forward:.6,turn:.3};
    assert.equal(driverInput(world,next,input,1/60),input);
    if(otherWorlds.includes(world)){
      assert.equal(driverStatus(world,next),null);
      next.driver=newDriver(w);assert.equal(load(next,world),null);
    }
  }
});

test("Refus des états partiels, pilotes absents et distances de fret fantaisistes",()=>{
  for(const alter of [
    s=>delete s.driver,s=>s.driver=null,s=>s.driver.pause=true,s=>s.driver.route="other",
    s=>s.driver.memberId="scout",s=>s.driver.mode="manual",s=>s.driver.phase="wrong",
    s=>s.driver.phase="delivered",s=>s.driver.assisted=1,s=>s.driver.velocity=15,
    s=>s.driver.elapsed=1,s=>s.driver.flight=-1,s=>s.driver.flight=104,s=>s.driver.landed=1
  ]){
    const s=departure();alter(s);
    assert.equal(load(s),null,alter.toString());
  }
  const s=squad();s.driver.mode="parked";s.driver.route="home";
  assert.equal(load(s),null);
});

for(const world of [w,hadleyHorde])for(const count of [0,1,6]){
  test(world.id+" · départ, livraison et débarquement, "+count+" recrue(s), à 30 et 60 Hz",()=>{
    const results=[30,60].map(hz=>{
      const s=squad(world,count),stats=runDriver(world,s,hz);
      assert.ok(driverReady(load(s,world)));
      assert.equal(stats.landed,count);
      assert.equal(stats.pilot,!count?"manual":count===6?"pilot":"marine");
      assert.ok(count?stats.assisted>80:stats.assisted===0);
      assert.ok(stats.peakSpeed>8&&stats.peakSpeed<=15);
      assert.ok(stats.seconds>10&&stats.seconds<14&&stats.fuel<100);
      assert.equal(driverGoal(world,s),null);
      return stats;
    });
    assert.ok(Math.abs(results[0].seconds-results[1].seconds)<.12);
    assert.ok(Math.abs(results[0].x-results[1].x)<.2);
  });
}

test("Seul un équipier à bord reçoit le volant, le départ de l’APC annule la délégation",()=>{
  const s=squad();
  assert.match(order(s,"east"),/Montez/);
  boardOrLeave(w,s);
  assert.equal(driverStatus(w,s).members.length,1);
  assert.match(order(s,"east","medic"),/équipier/);
  assert.match(order(s,"constructor"),/inconnue/);
  assert.match(order(s,"transfer"),/Neri/);
  assert.equal(driverPoints(s)[0],STOPS.transfer);
  frames(s,240);
  assert.equal(s.driver.mode,"parked");
  assert.ok(Math.abs(s.vehicles[0].x-STOPS.transfer.x)<.8);
  order(s,"east");boardOrLeave(w,s);
  assert.deepEqual(s.driver,newDriver(w));
  assert.ok(load(s));
});

test("APC de campagne en panne, le mode de secours suffit avec et sans équipier sans restaurer les jauges",()=>{
  for(const n of [0,1]){
    const s=squad(w,n),m=s.vehicles[0].maintenance;
    Object.assign(m,{drive:0,steering:0,fuel:0});
    const report=runDriver(w,s,60);
    assert.ok(report.seconds>19&&report.seconds<22);
    assert.ok(report.peakSpeed>5&&report.peakSpeed<6);
    assert.deepEqual(m,{drive:0,steering:0,fuel:0});
    assert.ok(driverReady(load(s)));
  }
});

test("Reprise volontaire du volant en mouvement puis reprise de route, sans saut de position",()=>{
  const s=departure(),v=s.vehicles[0];
  frames(s,180);
  const snapshot=structuredClone(v),progress=s.driver.flight;
  assert.match(order(s,"manual"),/volant/);
  assert.deepEqual(v,snapshot);
  assert.equal(s.driver.flight,progress);
  assert.equal(s.driver.mode,"manual");
  frames(s,10,{forward:.4});
  assert.ok(v.x>snapshot.x);
  order(s,"east");assert.equal(s.driver.mode,"auto");
  assert.ok(load(s));
});

test("Le frein, la direction et les gaz reprennent le volant sans supprimer le fret du convoi",()=>{
  for(const input of [{brake:true},{forward:-1},{turn:-.5}]){
    const s=departure();
    frames(s,120);
    const before=s.driver.flight;
    assert.ok(before>0&&before<RAIL.length);
    frames(s,1,input);
    assert.equal(s.driver.mode,"manual");
    assert.equal(s.driver.phase,"convoy");
    assert.equal(s.driver.memberId,"");
    assert.ok(s.driver.flight>=before);
    assert.ok(load(s));
  }
  const s=departure();
  frames(s,1,{brake:true});assert.equal(s.driver.mode,"manual");
  order(s,"east");frames(s,1,{forward:.04,turn:-.02});
  assert.equal(s.driver.mode,"auto","la dérive du stick reste sans effet");
});

test("Arrêt progressif de l’APC et de la navette, reprise par un conducteur, retour au dépôt en marche arrière",()=>{
  let s=departure();frames(s,150);
  order(s,"stop");
  assert.ok(s.vehicles[0].speed>0&&s.driver.velocity>0);
  frames(s,180);
  assert.equal(s.vehicles[0].speed,0);assert.equal(s.driver.velocity,0);
  const x=s.vehicles[0].x,progress=s.driver.flight;
  frames(s,90);
  assert.equal(s.vehicles[0].x,x);assert.equal(s.driver.flight,progress);
  assert.ok(progress>0&&progress<103);
  order(s,"east");s=load(s);
  frames(s,850);
  assert.equal(s.driver.phase,"delivered");
  assert.equal(driverReady(s),false);
  assert.match(order(s,"unload"),/confirmé/);
  boardOrLeave(w,s);order(s,"home");
  frames(s,150);
  assert.ok(s.vehicles[0].speed<0);
  s=load(s);frames(s,780);
  assert.equal(s.driver.mode,"parked");assert.equal(s.driver.phase,"complete");
  assert.ok(Math.abs(s.vehicles[0].x-STOPS.home.x)<.8);
  assert.match(order(s,"unload"),/effectué/);
  assert.ok(load(s));
});

test("Le temps de livraison est conservé à la reprise et la simple descente ne remplace pas l’ordre de débarquer",()=>{
  let s=departure();
  for(let i=0;i<1000&&s.driver.elapsed<1;i++)frames(s,1);
  assert.ok(s.driver.elapsed>=1);
  assert.match(order(s,"unload"),/Attendez/);
  s=load(s);frames(s,100);
  assert.equal(s.driver.phase,"delivered");
  boardOrLeave(w,s);
  assert.ok(!driverReady(s));
  assert.match(driverGoal(w,s).label,/Embarquer/);
  boardOrLeave(w,s);order(s,"unload");
  assert.ok(driverReady(load(s)));
});

test("Obstacle sur la voie, arrêt avant le véhicule ou la bobine puis redémarrage après dégagement",()=>{
  for(const kind of ["loader","blocker"]){
    const s=departure(),apc=s.vehicles[0];
    const obj=kind==="loader"?s.vehicles[2]:s.freight.blockers[0];
    const initial={...obj};Object.assign(obj,{x:1050,y:445});
    frames(s,360);
    assert.equal(s.driver.mode,"blocked");
    assert.equal(apc.maintenance.steering,100);
    assert.ok(apc.x>1030&&apc.x<1044&&apc.speed===0);
    assert.ok(load(s));
    Object.assign(obj,initial);order(s,"east");frames(s,810);
    assert.equal(s.driver.phase,"delivered");
  }
});

test("Le treuil interrompt la conduite, la piste et le dépôt délimitent les ordres autorisés",()=>{
  const s=departure(false);
  recoveryAction(w,s,"tow");frames(s,1);
  assert.equal(s.driver.mode,"manual");
  assert.match(order(s,"east"),/treuil/);
  recoveryAction(w,s,"release");
  Object.assign(s.vehicles[0],{x:1050,y:480});
  assert.match(order(s,"east"),/manuellement/);
  assert.match(order(s,"escort"),/dépôt/);
});

test("La septième sortie demande le convoi même sans conducteur, les autres gardent leurs propres objectifs",()=>{
  const s=startCareer(w);
  interact(w,s);boardOrLeave(w,s);
  assert.match(order(s,"escort"),/indisponible/);
  s.career.stage=6;
  assert.equal(careerReady(s),false);
  assert.equal(careerGoal(w,s).route,"driver-home");
  assert.match(order(s,"east"),/convoi/);
  order(s,"escort");order(s,"east");
  assert.equal(careerGoal(w,s).route,"driver-east");
  frames(s,900);
  assert.equal(careerReady(s),false);
  order(s,"unload");assert.ok(careerReady(s));
});

test("Rendu du rail et des colis uniquement sur la piste active, sans effet sur la simulation",()=>{
  const s=squad(),c={x:975,y:420,w:165,h:60,scale:12};
  let depth=0,painted=0;
  const ctx=new Proxy({save(){depth++;},restore(){depth--;},fillRect(){painted++;}},
    {get:(target,key)=>target[key]??(()=>{})});
  drawDriver(ctx,s,c);assert.equal(painted,0);
  boardOrLeave(w,s);order(s,"escort");order(s,"east");
  drawDriver(ctx,s,{...c,x:100});assert.equal(painted,0);
  for(const n of [0,240,430,210]){
    frames(s,n);
    const before=encodeWorld(s);
    drawDriver(ctx,s,c);
    assert.equal(depth,0);assert.equal(encodeWorld(s),before);
    assert.ok(painted>0);painted=0;
  }
});
