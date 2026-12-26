import {test} from "node:test";
import assert from "node:assert/strict";
import {makeVehicle, stepVehicle, toggleFlight, findExit, VEHICLE_TYPES, drawVehicle} from "./world-vehicles.mjs";

const exterior={id:"yard",w:500,h:500,exterior:true,walls:[]};
const clear=()=>false;
const make=(kind,x=50,y=50)=>makeVehicle({kind,zone:"yard",x,y,heading:0});

test("the APC accelerates, stops, reverses and turns in the opposite direction in reverse",()=>{
  const v=make("apc");
  for(let i=0;i<60;i++)stepVehicle(v,{forward:1},1/60,exterior,clear);
  assert.ok(v.x>54 && v.speed>9);
  assert.equal(findExit(v,exterior,clear),null);
  stepVehicle(v,{forward:1,turn:1},.1,exterior,clear);
  assert.ok(v.heading>0);
  for(let i=0;i<180;i++)stepVehicle(v,{forward:-1},1/60,exterior,clear);
  const angle=v.heading, x=v.x;
  stepVehicle(v,{forward:-1,turn:1},.15,exterior,clear);
  assert.ok(v.x<x && v.heading<angle && v.speed<0);
  for(let i=0;i<60;i++)stepVehicle(v,{},1/60,exterior,clear);
  assert.equal(v.speed,0);
  assert.ok(findExit(v,exterior,clear));
});

test("an APC nose cannot cross a thin wall or tunnel through a corner during a long frame",()=>{
  const v=make("apc");
  const zone={...exterior,walls:[[62,20,.08,90]]};
  for(let i=0;i<40;i++)stepVehicle(v,{forward:1},.25,zone,clear);
  assert.ok(v.x<=62-VEHICLE_TYPES.apc.length/2);
  assert.equal(v.speed,0);
  const rotated=make("apc",58,100);
  for(let i=0;i<45;i++)stepVehicle(rotated,{forward:1,turn:1},1/60,zone,clear);
  assert.ok(rotated.x<62);
});

test("the Cheyenne lifts, overflies solids, rejects blocked landing, lands stopped and opens its rear ramp",()=>{
  const v=make("dropship"), zone={...exterior,walls:[[75,10,7,90]]};
  assert.equal(stepVehicle(v,{fire:true,forward:1},.1,zone,clear),null);
  assert.equal(v.x,50);
  assert.ok(!toggleFlight(v,{...zone,exterior:false},clear));
  assert.ok(toggleFlight(v,zone,clear));
  assert.equal(findExit(v,zone,clear),null);
  for(let i=0;i<100;i++)stepVehicle(v,{forward:1},1/60,zone,clear);
  assert.ok(v.x>79 && v.x<86);
  assert.ok(!toggleFlight(v,zone,clear)); // moving above the structure
  v.speed=0;
  assert.ok(!toggleFlight(v,zone,clear)); // still over the structure
  for(let i=0;i<110;i++)stepVehicle(v,{forward:1},1/60,zone,clear);
  for(let i=0;i<100;i++)stepVehicle(v,{},1/60,zone,clear);
  assert.ok(toggleFlight(v,zone,clear));assert.equal(v.airborne,false);
  const exit=findExit(v,zone,clear);
  assert.ok(exit.x<v.x-VEHICLE_TYPES.dropship.length/2);
  assert.equal(findExit(v,zone,()=>true),null);
});

test("airborne map bounds respect the whole craft and both platforms can fire after cooldown",()=>{
  const v=make("dropship",478,90);
  assert.ok(toggleFlight(v,exterior,clear));
  for(let i=0;i<12;i++)stepVehicle(v,{forward:1},.25,exterior,clear);
  assert.ok(v.x<=exterior.w-VEHICLE_TYPES.dropship.length/2);
  for(const vehicle of [make("apc"),v]){
    const shot=stepVehicle(vehicle,{fire:true},1/60,exterior,clear);
    assert.ok(shot && shot.x>vehicle.x && shot.vx>0 && shot.vy===0);
    assert.ok(shot.life>0 && shot.damage>0 && vehicle.flash>0);
    assert.equal(stepVehicle(vehicle,{fire:true},1/60,exterior,clear),null);
    for(let i=0;i<30;i++)stepVehicle(vehicle,{},1/60,exterior,clear);
    assert.ok(stepVehicle(vehicle,{fire:true},1/60,exterior,clear));
  }
});

test("vehicle art uses two distinct textures, metre-sized world rectangles and rotation",()=>{
  const draw=[],angles=[];
  const ctx=new Proxy({save(){},restore(){},translate(){},rotate(a){angles.push(a);},drawImage(...args){draw.push(args);}},
    {get(target,key){return target[key]??(()=>{});}});
  const art={apc:{complete:true,naturalWidth:768},dropship:{complete:true,naturalWidth:1024}};
  for(const kind of ["apc","dropship"]){
    const v=make(kind);v.heading=1.1;
    drawVehicle(ctx,v,art);
    const k=VEHICLE_TYPES[kind];
    assert.deepEqual(draw.at(-1),[art[kind],-k.length/2,-k.width/2,k.length,k.width]);
  }
  assert.deepEqual(angles,[1.1,1.1]);
});
