import test from "node:test";
import assert from "node:assert/strict";
import {VEHICLE_TYPES,LOADER_LOAD,makeVehicle,validVehicle,vehicleDistance,boardingDistance,
  vehicleFits,stepVehicle,toggleFlight,findExit} from "./world-vehicles.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {beginWorld,stepWorld,boardOrLeave,interact,encodeWorld,decodeWorld} from "./world-engine.mjs";

const yard={id:"yard",w:500,h:300,exterior:true,walls:[]};
const vehicle=(kind,x=100,y=100,heading=0)=>makeVehicle({kind,zone:yard.id,x,y,heading});
const clear=()=>false;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+" ≠ "+b);
function drive(v,input,ticks,zone=yard,fleet=[v]) {
  for(let n=0;n<ticks;n++) assert.equal(stepVehicle(v,input,1/60,zone,clear,fleet),null);
}

test("Power Loader : pas selon la distance réelle, demi-tour sur place, marche arrière et aucune arme",()=>{
  const v=vehicle("loader");
  drive(v,{turn:1,fire:true},45);
  close(v.heading,1.5);
  assert.equal(v.speed,0);assert.equal(v.x,100);assert.equal(v.y,100);
  assert.ok(v.stride>0);
  drive(v,{turn:-1},45);
  close(v.heading,0);
  const phase=v.stride;
  drive(v,{forward:1,fire:true},90);
  close(v.speed,VEHICLE_TYPES.loader.forward);
  close(v.stride,(phase+(v.x-100)*2*Math.PI/1.6)%(2*Math.PI));
  const x=v.x;
  drive(v,{forward:-1},150);
  assert.ok(v.x<x);assert.equal(v.speed,-VEHICLE_TYPES.loader.reverse);
  assert.equal(v.cooldown,0);assert.equal(v.flash,0);
  assert.equal(toggleFlight(v,yard,clear),false);
  v.flash=.18;
  drive(v,{brake:true},15);
  assert.equal(v.flash,0);
  const still={...v};drive(v,{},20);
  assert.deepEqual(v,still);
});

test("Le frein l’emporte sur l’accélérateur, sans inversion ni glissade à l’arrêt",()=>{
  for(const kind of ["apc","dropship","loader"]) for(const direction of [1,-1]) {
    const v=vehicle(kind,200);
    if(kind==="dropship") assert.ok(toggleFlight(v,yard,clear));
    drive(v,{forward:direction},60);
    const rolling={...v},input={forward:-direction,brake:true};
    drive(rolling,{},1);drive(v,input,1);
    assert.ok(Math.abs(v.speed)<Math.abs(rolling.speed),kind);
    drive(v,input,120);
    assert.equal(v.speed,0);
    const x=v.x;
    drive(v,input,60);
    assert.equal(v.x,x);
  }
});

test("Pince chargée : vitesse réduite, charge protégée contre les murs, les autres engins et les limites",()=>{
  const v=vehicle("loader");
  drive(v,{forward:1,loaded:true},60);
  close(v.speed,VEHICLE_TYPES.loader.forward*.65);
  const wall={...yard,walls:[[110,95,.04,10]]};
  drive(v,{forward:1,loaded:true},240,wall);
  assert.equal(v.speed,0);
  const front=LOADER_LOAD.offset+LOADER_LOAD.radius;
  assert.ok(v.x<=110-front && v.x>110-front-.1);
  const phase=v.stride;
  drive(v,{forward:1,loaded:true},12,wall);
  assert.equal(v.stride,phase);
  drive(v,{forward:1},60,wall);
  assert.ok(v.x>110-front);
  assert.ok(vehicleFits(v,wall));
  assert.ok(!vehicleFits(v,wall,[v],true));
  const edge=vehicle("loader",yard.w-1.6);
  assert.ok(vehicleFits(edge,yard));
  assert.ok(!vehicleFits(edge,yard,[edge],true));
  const parked=vehicle("apc",108),other=vehicle("loader",101.6);
  assert.ok(vehicleFits(other,yard,[other,parked]));
  assert.ok(!vehicleFits(other,yard,[other,parked],true));
});

test("La pince reste libre pendant tout le pivot et respecte les obstacles temporaires",()=>{
  const v=vehicle("loader"),zone={...yard,walls:[[101.35,101.3,.3,.3]]};
  drive(v,{turn:1,loaded:true},60,zone);
  assert.ok(v.heading>0 && v.heading<Math.PI/4);
  assert.ok(vehicleFits(v,zone,[v],true));
  const empty=vehicle("loader");
  drive(empty,{turn:1},60,zone);
  close(empty.heading,2);
  const blocked=vehicle("loader");
  stepVehicle(blocked,{forward:1,loaded:true},.25,yard,(x,y,r)=>x+r>102.32);
  assert.equal(blocked.x,100);
  assert.equal(blocked.speed,0);
});

test("Collision entre rectangles orientés au sol, sans collision fantôme avec un autre secteur",()=>{
  const apc=vehicle("apc",60),loader=vehicle("loader",100,100,Math.PI/4);
  const fleet=[apc,loader];
  for(let i=0;i<20;i++) stepVehicle(apc,{forward:1},.25,yard,clear,fleet);
  const limit=loader.x-(VEHICLE_TYPES.loader.length+VEHICLE_TYPES.loader.width)/Math.sqrt(8)-VEHICLE_TYPES.apc.length/2;
  assert.equal(apc.speed,0);
  assert.ok(apc.x<=limit && apc.x>limit-.1);
  assert.ok(vehicleFits(apc,yard,fleet));assert.ok(vehicleFits(loader,yard,fleet));
  assert.ok(!vehicleFits({...apc,x:limit+.05},yard,[loader]));
  loader.zone="other";
  drive(apc,{forward:1},100,yard,fleet);
  assert.ok(apc.x>100);
});

test("Une charge garée arrête le coin de l’APC et le bout d’aile du Cheyenne, sans bloquer le survol",()=>{
  const apc=vehicle("apc");
  const cargo={x:105.2,y:102.3};
  const obstacles=Object.assign(()=>false,{cargo});
  const loader=vehicle("loader",cargo.x+LOADER_LOAD.offset,cargo.y,Math.PI);
  const fleet=[apc,loader];
  for(let i=0;i<60;i++) stepVehicle(apc,{forward:1},1/60,yard,obstacles,fleet);
  assert.equal(apc.speed,0);
  assert.ok(apc.x>100 && vehicleDistance(apc,cargo.x,cargo.y)>=LOADER_LOAD.radius);
  assert.ok(vehicleDistance({...apc,x:apc.x+.01},cargo.x,cargo.y)<LOADER_LOAD.radius);
  const ship=vehicle("dropship",cargo.x-12.8,cargo.y-5.3);
  ship.airborne=true;
  assert.equal(toggleFlight(ship,yard,obstacles,[ship,loader]),false);
  assert.ok(ship.airborne);
  stepVehicle(ship,{forward:1},.25,yard,obstacles,[ship,loader]);
  assert.ok(ship.speed>0);
  const parked=vehicle("apc",cargo.x,cargo.y-2.7);
  assert.ok(findExit(parked,yard,obstacles).y<parked.y);
});

test("Ancienne sauvegarde avec engins superposés : dégagement et décollage sans autoriser une nouvelle collision",()=>{
  const apc=vehicle("apc",98),ship=vehicle("dropship"),fleet=[apc,ship];
  assert.equal(vehicleFits(apc,yard,fleet),false);
  drive(apc,{forward:1},30,yard,fleet);
  assert.equal(apc.x,98);
  assert.ok(toggleFlight(ship,yard,clear,fleet));
  assert.equal(toggleFlight(ship,yard,clear,fleet),false);
  ship.airborne=false;
  drive(apc,{forward:-1},180,yard,fleet);
  assert.ok(vehicleFits(apc,yard,fleet));
  drive(apc,{forward:1},240,yard,fleet);
  assert.ok(apc.x<83);
  assert.ok(vehicleFits(apc,yard,fleet));
  assert.equal(apc.speed,0);
});

test("L’embarquement mesure la distance au contour, la sortie emprunte un passage praticable",()=>{
  const ship=vehicle("dropship",100,100,Math.PI/2);
  close(boardingDistance(ship,{x:106.2,y:100}),1);
  assert.equal(boardingDistance(ship,{x:108,y:100}),Infinity);
  close(vehicleDistance(ship,106.2,113.6),Math.sqrt(2));
  ship.speed=.66;
  assert.equal(boardingDistance(ship,ship),Infinity);
  assert.equal(findExit(ship,yard,clear),null);
  ship.speed=0;
  const loader=vehicle("loader",100,85.5);
  const exit=findExit(ship,yard,clear,[ship,loader]);
  assert.ok(exit.x<100);
  assert.ok(vehicleDistance(loader,exit.x,exit.y)>.43);
  const enclosed={...yard,walls:[[93.9,98,.1,4],[106,98,.1,4]]};
  assert.equal(findExit(ship,enclosed,clear,[ship,loader]),null);
});

test("Le Cheyenne survole le parc, refuse un posé sans issue, puis dépose le pilote hors de la coque",()=>{
  const v=vehicle("dropship"),apc=vehicle("apc",140);
  const fleet=[v,apc];
  assert.ok(toggleFlight(v,yard,clear,fleet));
  assert.equal(boardingDistance(v,v),Infinity);
  drive(v,{forward:1},96,yard,fleet);
  drive(v,{brake:true},60,yard,fleet);
  assert.ok(Math.abs(v.x-apc.x)<10);
  assert.ok(!toggleFlight(v,yard,clear,fleet));
  assert.ok(v.airborne);
  apc.x=220;
  const enclosed={...yard,walls:[[v.x-14,99,1,2],[v.x-1,106,2,.1],[v.x-1,94,2,.1]]};
  assert.ok(!toggleFlight(v,enclosed,clear,fleet));
  assert.ok(v.airborne);
  assert.ok(toggleFlight(v,yard,clear,fleet));
  const exit=findExit(v,yard,clear,fleet);
  close(vehicleDistance(v,exit.x,exit.y),.9);
});

test("Validation des engins historiques, du vol et de la marche du Loader après sérialisation",()=>{
  for(const kind of ["apc","dropship","loader"]) {
    const v=vehicle(kind),def={kind,zone:yard.id};
    if(kind==="loader") v.flash=.18;
    else assert.ok(!Object.hasOwn(v,"stride"));
    assert.ok(validVehicle(JSON.parse(JSON.stringify(v)),def,yard));
    for(const bad of [{speed:Infinity},{speed:100},{x:-1},{zone:"elsewhere"},{flash:.19},{cooldown:-1}])
      assert.equal(validVehicle({...v,...bad},def,yard),false);
    if(kind==="loader") {
      for(const stride of [null,undefined,-.01,2*Math.PI]) assert.ok(!validVehicle({...v,stride},def,yard));
    }
    if(kind==="dropship") assert.ok(!validVehicle({...v,speed:1},def,yard));
    assert.equal(validVehicle({...v,airborne:true},def,yard),kind==="dropship");
  }
});

test("Hadley : marche depuis le départ, transport repris en mouvement et livraison au quai dans les deux modes",()=>{
  for(const world of [hadley,hadleyHorde]) {
    let s=beginWorld(world);
    const advance=(input,n)=>{for(let i=0;i<n;i++) stepWorld(world,s,input,1/60);};
    advance({x:1,y:1},65);
    assert.equal(boardOrLeave(world,s),"Power Loader");
    interact(world,s);
    assert.equal(s.freight.crates[0].state,"held");
    advance({forward:1},120);
    const restored=decodeWorld(encodeWorld(s),world);
    assert.ok(restored);
    assert.deepEqual(restored.vehicles,s.vehicles);
    assert.deepEqual(restored.freight,s.freight);
    s=restored;
    advance({forward:1},118);
    advance({forward:1,brake:true},15);
    assert.equal(s.vehicles[s.seat].speed,0);
    interact(world,s);
    assert.equal(s.freight.crates[0].state,"delivered");
    assert.equal(s.freight.supplies,1);
    boardOrLeave(world,s);
    assert.equal(s.seat,-1);
    assert.ok(decodeWorld(encodeWorld(s),world));
  }
});
