import test from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {startCareer,advanceCareer} from "./world-career.mjs";
import {beginWorld,boardOrLeave,stepWorld,encodeWorld,decodeWorld} from "./world-engine.mjs";
import {makeVehicle,VEHICLE_TYPES,stepVehicle,toggleFlight,findExit,drawVehicle,vehicleDistance,LOADER_LOAD} from "./world-vehicles.mjs";
import {newMaintenance,validMaintenance,restoreMaintenance,damageVehicle,maintenanceStatus,maintenanceAction,serviceVehicle} from "./world-maintenance.mjs";

const yard={id:"bay",w:4000,h:3000,exterior:true,walls:[]};
const vehicle=kind=>makeVehicle({kind,x:100,y:100,zone:yard.id});
const clear=()=>false;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" ≠ "+b);
function run(v,input,n,zone=yard,blocked=clear) {
  for(let i=0;i<n;i++) stepVehicle(v,input,1/60,zone,blocked);
}

test("Usure et dépense selon les mètres parcourus, le pivot et la charge réelle",()=>{
  const empty=vehicle("loader"),full=vehicle("loader");
  run(empty,{},60);
  assert.deepEqual(empty.maintenance,newMaintenance());
  run(empty,{forward:.5},120);
  run(full,{forward:.5/.65,loaded:true},120);
  close(full.x,empty.x);
  assert.ok(full.maintenance.fuel<empty.maintenance.fuel);
  assert.ok(full.maintenance.drive<empty.maintenance.drive);
  assert.equal(full.maintenance.steering,100);
  run(full,{brake:true},60);
  const before={...full.maintenance};
  run(full,{turn:1,loaded:true},60);
  assert.equal(full.maintenance.drive,before.drive);
  assert.ok(full.maintenance.steering<before.steering && full.maintenance.fuel<before.fuel);
  const idle={...full.maintenance};
  run(full,{forward:1},60,yard,()=>true);
  assert.deepEqual(full.maintenance,idle,"un appui bloqué à très faible vitesse ne consomme rien");
});

test("APC : l’usure est identique à 60 et à 30 images par seconde, sans débit hors simulation",()=>{
  const a=vehicle("apc"),b=vehicle("apc");
  run(a,{forward:1,turn:.3},120);
  for(let i=0;i<60;i++) stepVehicle(b,{forward:1,turn:.3},1/30,yard,clear);
  assert.deepEqual(b,a);
  assert.ok(a.maintenance.steering<100 && a.maintenance.drive<100 && a.maintenance.fuel<100);
  for(const dt of [-1,0,NaN]) stepVehicle(b,{forward:1},dt,yard,clear);
  assert.deepEqual(b,a);
});

test("Choc frontal et marche arrière localisent les dégâts sans les répéter à l’arrêt",()=>{
  for(const kind of ["apc","loader"]) for(const direction of [1,-1]) {
    const v=vehicle(kind),k=VEHICLE_TYPES[kind];
    const x=v.x+direction*(k.length/2+.01);
    const zone={...yard,walls:[[x,90,.01,20]]};
    v.speed=direction>0?k.forward:-k.reverse;
    run(v,{forward:direction},1,zone);
    assert.equal(v.speed,0);
    const hit=direction>0?"steering":"drive",intact=direction>0?"drive":"steering";
    assert.equal(v.maintenance[hit],58);
    assert.equal(v.maintenance[intact],100);
    run(v,{forward:direction},120,zone);
    assert.equal(v.maintenance[hit],58);
  }
});

test("Une attaque suit le cap du véhicule et distingue direction et motricité",()=>{
  const v=vehicle("apc");v.heading=Math.PI/2;
  assert.ok(damageVehicle(v,{x:100,y:99},17));
  assert.equal(v.maintenance.drive,83);
  assert.ok(damageVehicle(v,{x:100,y:101},125));
  assert.equal(v.maintenance.steering,0);
  assert.ok(maintenanceStatus(v).disabled);
  assert.match(maintenanceStatus(v).warning,/Direction en panne/);
  const before={...v.maintenance};
  for(const amount of [NaN,-1,0,Infinity]) assert.equal(damageVehicle(v,v,amount),false);
  assert.deepEqual(v.maintenance,before);
});

test("Les trois engins perdent vitesse et braquage, mais conservent une manœuvre de secours",()=>{
  for(const kind of ["loader","apc","dropship"]) {
    const v=vehicle(kind);
    if(kind==="dropship") assert.ok(toggleFlight(v,yard,clear));
    const base=VEHICLE_TYPES[kind];
    v.maintenance.drive=0;
    run(v,{forward:1},180);
    close(v.speed,base.forward*.28);
    v.maintenance.steering=0;
    run(v,{turn:1,forward:1},60);
    close(v.heading,base.turn*.35);
    v.maintenance.fuel=0;
    run(v,{forward:1},90);
    close(v.speed,base.forward*.18);
    run(v,{brake:true},120);
    assert.equal(v.speed,0);
    if(v.airborne) assert.ok(toggleFlight(v,yard,clear));
    assert.ok(findExit(v,yard,clear));
    assert.ok(validMaintenance(v.maintenance));
  }
});

test("Le Cheyenne sur réserve peut quitter un obstacle, se poser et attendre le ravitaillement",()=>{
  const ship=vehicle("dropship");
  ship.maintenance.fuel=.01;
  assert.ok(toggleFlight(ship,yard,clear));
  const zone={...yard,walls:[[99,99,2,2]]};
  run(ship,{},60,zone);
  assert.equal(ship.maintenance.fuel,0);
  assert.match(maintenanceStatus(ship).warning,/Atterrissez/);
  assert.equal(damageVehicle(ship,ship,30),false);
  assert.equal(toggleFlight(ship,zone,clear),false);
  run(ship,{forward:1},120,zone);
  run(ship,{brake:true},60,zone);
  assert.ok(toggleFlight(ship,zone,clear));
  assert.equal(toggleFlight(ship,zone,clear),false);
});

test("La commande à pied restaure une seule jauge, sans débiter les soins ni changer les objectifs",()=>{
  for(const world of [hadley,hadleyHorde]) {
    const s=beginWorld(world),v=s.vehicles[0];
    v.maintenance={fuel:35,drive:0,steering:0};
    const before=structuredClone(s);
    assert.equal(maintenanceAction(world,s).label,"Dépanner");
    assert.match(serviceVehicle(world,s),/Motricité rétablie/);
    assert.deepEqual(v.maintenance,{fuel:35,drive:100,steering:0});
    assert.match(serviceVehicle(world,s),/Direction rétablie/);
    assert.equal(maintenanceAction(world,s).label,"Ravitailler");
    assert.match(serviceVehicle(world,s),/Plein effectué/);
    assert.deepEqual(v.maintenance,newMaintenance());
    before.vehicles[0].maintenance=newMaintenance();
    assert.deepEqual(s,before);
    const loader=s.vehicles.at(-1);
    Object.assign(s.player,{x:loader.x,y:loader.y+1.6});
    loader.maintenance={fuel:25,drive:87,steering:99};
    assert.match(serviceVehicle(world,s,"refuel"),/Batterie rechargée/);
    assert.match(serviceVehicle(world,s,"repair"),/Motricité révisée/);
    assert.deepEqual(loader.maintenance,{fuel:100,drive:100,steering:99});
  }
});

test("Aucune commande au travers des murs, à distance, en cabine, en vol ou pendant un choix de horde",()=>{
  const s=beginWorld(hadleyHorde),v=s.vehicles[0];
  v.maintenance.fuel=7;
  const obstructed={...hadleyHorde,zones:hadleyHorde.zones.map(z=>z.id!==s.zone?z:{...z,walls:[[s.player.x+.7,s.player.y-2,.2,4]]})};
  assert.equal(maintenanceAction(obstructed,s),null);
  const start={...s.player};
  s.player.x+=100;
  assert.equal(maintenanceAction(hadleyHorde,s),null);
  Object.assign(s.player,start);
  s.horde.offers=["armor"];serviceVehicle(hadleyHorde,s);
  s.horde.offers=[];s.horde.rewards.pending={};serviceVehicle(hadleyHorde,s);
  s.horde.rewards.pending=null;
  boardOrLeave(hadleyHorde,s);serviceVehicle(hadleyHorde,s);
  assert.equal(v.maintenance.fuel,7);
  const ship=s.vehicles[1];
  s.seat=-1;Object.assign(s.player,{x:ship.x,y:ship.y});
  ship.airborne=true;
  assert.equal(maintenanceAction(hadleyHorde,s),null);
});

test("Les sauvegardes anciennes reçoivent des jauges séparées et toute valeur invalide est refusée",()=>{
  const old={vehicles:[{kind:"apc"},{kind:"dropship"}]};
  assert.ok(restoreMaintenance(old,true));
  assert.notEqual(old.vehicles[0].maintenance,old.vehicles[1].maintenance);
  assert.ok(restoreMaintenance(old,false));
  assert.equal(restoreMaintenance({vehicles:[{}]},false),false);
  for(const m of [null,{},[],{...newMaintenance(),fuel:-1},{...newMaintenance(),drive:101},
    {...newMaintenance(),steering:Infinity},{...newMaintenance(),drive:"3"},{...newMaintenance(),extra:100}]) {
    assert.equal(validMaintenance(m),false);
    assert.equal(restoreMaintenance({vehicles:[{maintenance:m}]},false),false);
  }
});

test("Une partie 1.36 conserve le véhicule choisi et sa position, sans réinitialiser une sauvegarde récente altérée",()=>{
  for(const world of [hadley,hadleyHorde]) {
    const old=beginWorld(world);
    boardOrLeave(world,old);
    delete old.fieldVersion;delete old.civilians;delete old.freight.blockers;
    for(const v of old.vehicles) delete v.maintenance;
    for(const m of old.squad.members) delete m.task;
    const resumed=decodeWorld(encodeWorld(old),world);
    assert.ok(resumed);
    assert.equal(resumed.seat,old.seat);
    assert.deepEqual(resumed.vehicles,old.vehicles.map(v=>({...v,maintenance:newMaintenance()})));
    delete resumed.vehicles[0].maintenance;
    assert.equal(decodeWorld(encodeWorld(resumed),world),null);
  }
});

test("Le parc de campagne transmet les jauges sans partager les réparations avec la sortie précédente",()=>{
  const prior=startCareer(hadley);
  prior.vehicles[0].maintenance={fuel:35,drive:0,steering:50};
  prior.vehicles[1].maintenance.fuel=8;
  prior.vehicles[2].maintenance.steering=25;
  prior.result="lost";prior.hp=0;
  const next=advanceCareer(hadley,prior);
  assert.ok(next);
  assert.deepEqual(next.vehicles.map(v=>v.maintenance),prior.vehicles.map(v=>v.maintenance));
  serviceVehicle(hadley,next);
  assert.equal(next.vehicles[0].maintenance.drive,100);
  assert.equal(prior.vehicles[0].maintenance.drive,0);
  assert.ok(decodeWorld(encodeWorld(next),hadley));
});

test("Un contact au sol marque l’engin du bon côté en exploration et dans la horde",()=>{
  const free=beginWorld(hadley);
  boardOrLeave(hadley,free);
  const apc=free.vehicles[free.seat];
  const attacker=free.enemies.find(e=>e.zone===apc.zone && e.hp>0);
  Object.assign(attacker,{x:apc.x-1,y:apc.y});
  stepWorld(hadley,free,{},1/60);
  assert.equal(apc.maintenance.drive,97);
  assert.equal(apc.maintenance.steering,100);
  const horde=beginWorld(hadleyHorde),loader=horde.vehicles.at(-1);
  Object.assign(horde.player,{x:loader.x,y:loader.y+1});
  boardOrLeave(hadleyHorde,horde);
  horde.horde.enemies.push({kind:"warrior",id:horde.horde.nextId++,x:loader.x+1,y:loader.y,zone:loader.zone,hp:30});
  stepWorld(hadleyHorde,horde,{},1/60);
  assert.equal(loader.maintenance.steering,97);
  assert.equal(loader.maintenance.drive,100);
  stepWorld(hadleyHorde,horde,{},1/60);
  assert.equal(loader.maintenance.steering,97,"pas de double application pendant l’invulnérabilité");
});

test("Une reprise conserve les dégâts et reproduit la consommation de la suite du trajet",()=>{
  const s=beginWorld(hadley);
  boardOrLeave(hadley,s);
  s.vehicles[0].maintenance={fuel:7.45,drive:22,steering:14};
  const restored=decodeWorld(encodeWorld(s),hadley);
  assert.ok(restored);
  for(const state of [s,restored]) for(let i=0;i<60;i++) stepWorld(hadley,state,{forward:1,turn:.3},1/60);
  assert.deepEqual(restored.vehicles,s.vehicles);
  const bad=JSON.parse(encodeWorld(s));
  bad.vehicles[0].maintenance.drive=-1;
  assert.equal(decodeWorld(JSON.stringify(bad),hadley),null);
});

test("Une bobine empêche un passage en coin, un posé d’aile et une sortie de cabine",()=>{
  const apc=vehicle("apc"),o={x:105.2,y:102.3};
  const blocked=Object.assign(()=>false,{obstacles:[o]});
  run(apc,{forward:1},60,yard,blocked);
  assert.equal(apc.speed,0);
  assert.ok(vehicleDistance(apc,o.x,o.y)>=LOADER_LOAD.radius);
  const ship=vehicle("dropship");
  ship.x=o.x-12.8;ship.y=o.y-5.3;ship.airborne=true;
  assert.equal(toggleFlight(ship,yard,blocked),false);
  apc.x=o.x;apc.y=o.y-2.7;
  assert.ok(findExit(apc,yard,blocked).y<apc.y);
});

test("Le marquage Canvas des pannes tourne avec l’engin sans modifier la simulation",()=>{
  const render=v=>{
    const calls=[];
    const gradient=()=>({addColorStop(){}});
    const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},
      {get:(target,key)=>target[key]??((...args)=>calls.push([key,...args]))});
    drawVehicle(ctx,v,{},{reduced:true});
    assert.equal(calls.filter(([op])=>op==="save").length,calls.filter(([op])=>op==="restore").length);
    return calls;
  };
  for(const kind of ["apc","dropship","loader"]) {
    const v=vehicle(kind);v.heading=.7;
    const pristine=render(v);
    v.maintenance={fuel:0,drive:0,steering:20};
    const before=structuredClone(v),damaged=render(v);
    assert.ok(damaged.length>pristine.length);
    assert.ok(damaged.slice(pristine.length).some(([op,a])=>op==="rotate" && a===v.heading));
    assert.deepEqual(v,before);
  }
});
