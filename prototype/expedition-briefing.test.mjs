import test from "node:test";
import assert from "node:assert/strict";
import {civilianReadout,energyReadout,fieldPrompt,freightReadout,loaderTarget,logisticsPoints,passageReadout,pilotInstructions,roster,squadReadout,vehicleReadout} from "./expedition-briefing.mjs";
import {beginWorld,boardOrLeave,interact,nearbyAction,stepWorld,encodeWorld} from "./world-engine.mjs";
import {freightHint,freightCount} from "./world-freight.mjs";
import {squadSummary} from "./world-squad.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {civilianSummary,civilianTarget} from "./world-civilians.mjs";
import {startCareer} from "./world-career.mjs";
import {maintenanceAction,maintenanceStatus} from "./world-maintenance.mjs";

test("les expéditions sans groupe ne reçoivent aucun repère d’escouade ou de fret",()=>{
  for(const world of otherWorlds){
    const s=beginWorld(world),points=logisticsPoints(world,s);
    if(world.id==="fury161"||world.id==="planet4"){
      assert.equal(points.length,3);
      assert.equal(pilotInstructions(s.vehicles).includes("Cheyenne"),world.id==="planet4");
    }else assert.deepEqual(points,[]);
    assert.ok(!pilotInstructions(s.vehicles).includes("Power Loader"));
    assert.equal(loaderTarget(world,s,s.vehicles[0]),null);
  }
});

test("les équipiers embarqués disparaissent du plan et le bilan distingue les évacués",()=>{
  const s=beginWorld(hadley);
  const visible=()=>logisticsPoints(hadley,s).filter(p=>p.member);
  assert.equal(visible().length,3);
  for(let n=0;n<3;n++)interact(hadley,s);
  assert.match(squadReadout(squadSummary(s,hadley),3,false),/3\/3/);
  boardOrLeave(hadley,s);
  assert.deepEqual(visible(),[]);
  assert.match(squadReadout(squadSummary(s,hadley),3,false),/3 à bord/);
  boardOrLeave(hadley,s);s.result="complete";
  s.squad.members[0].hp=0;s.squad.members[1].x+=20;
  assert.match(squadReadout(squadSummary(s,hadley),3,true),/1 à secourir · 1 évacué$/);
});

test("le guidage du chargeur suit les pinces jusqu’au quai sans modifier les objectifs",()=>{
  for(const world of [hadley,hadleyHorde]){
    const s=beginWorld(world),v=s.vehicles.find(v=>v.kind==="loader");
    Object.assign(s.player,{x:v.x,y:v.y+1.55});
    boardOrLeave(world,s);assert.equal(s.vehicles[s.seat],v);
    const hint=()=>fieldPrompt("keyboard",v,nearbyAction(world,s),null,freightHint(world,s));
    const before=encodeWorld(s);
    assert.equal(loaderTarget(world,s,v).route,"crate-A");
    assert.match(hint(),/E · Saisir la caisse A/);
    assert.equal(encodeWorld(s),before);
    interact(world,s);
    assert.equal(loaderTarget(world,s,v).route,"dock");
    assert.ok(!logisticsPoints(world,s).some(p=>p.route==="crate-A"));
    assert.match(hint(),/E · Poser la caisse A.*Quai/);
    for(let i=0;i<270;i++)stepWorld(world,s,{forward:1},1/60);
    for(let i=0;i<30;i++)stepWorld(world,s,{brake:true},1/60);
    assert.match(hint(),/E · Livrer la caisse A/);
    interact(world,s);
    assert.equal(loaderTarget(world,s,v).route,"crate-B");
    assert.match(freightReadout(s.freight,freightCount(s)),/1\/2 · 1 soin au quai/);
    assert.deepEqual(s.checked,[]);
  }
});

test("les invites distinguent chaque commande du clavier, du tactile et de la manette",()=>{
  const recruit={type:"recruit",label:"Recruter Neri"};
  assert.equal(fieldPrompt("keyboard",null,recruit,"APC"),"E · Recruter Neri   /   V · Monter · APC");
  assert.equal(fieldPrompt("touch",null,recruit,""),"Recruter Neri");
  assert.match(fieldPrompt("pad",null,recruit,"APC"),/^A .*Recruter Neri.*X .*Monter/);
  const drop={kind:"dropship",speed:0,heading:Math.PI};
  assert.match(fieldPrompt("pad",drop),/B .*Décoller.*X .*Descendre/);
  drop.airborne=true;assert.equal(fieldPrompt("keyboard",drop),"F · Atterrir");
  drop.speed=4;assert.match(fieldPrompt("pad",drop),/RB .*Freiner/);
  assert.match(vehicleReadout(drop,true),/14 km\/h · Frein/);
  assert.match(vehicleReadout(drop,false),/Cap O/);
  drop.speed=-1;assert.match(vehicleReadout(drop,false),/Recul/);
});

test("les pertes de campagne sont retirées des effectifs et du guidage",()=>{
  const s=startCareer(hadley);
  s.career.roster.medic.lost=true;
  assert.deepEqual(roster(s).map(m=>m.id),["marine","scout"]);
  assert.deepEqual(logisticsPoints(hadley,s).filter(p=>p.member).map(p=>p.member),["marine","scout"]);
  assert.equal(s.squad.members.length,3);
});

test("le bulletin d’escorte distingue les recherches, les blessés et la mise à l’abri",()=>{
  const s=beginWorld(hadley),c=s.civilians[0],read=()=>civilianReadout(civilianSummary(s));
  assert.match(read(),/2 à localiser/);
  assert.notEqual(civilianTarget(hadley,s).x,c.x);
  c.state="located";assert.match(read(),/1 à rejoindre/);
  c.state="escorted";c.aboard=true;assert.match(read(),/1 sous escorte · 1 à bord/);
  c.aboard=false;c.state="down";assert.match(read(),/1 à relever/);
  c.state="evacuated";assert.equal(read(),"1/2 à l’abri · 1 à localiser");
});

test("le guidage du chargeur suit les bobines restantes, la zone de pose et les soutes",()=>{
  const s=beginWorld(hadley),v=s.vehicles.find(v=>v.kind==="loader");
  const point=()=>loaderTarget(hadley,s,v),reels=s.freight.blockers;
  const routes=()=>logisticsPoints(hadley,s).filter(p=>p.route.startsWith("blocker-"));
  assert.equal(routes().length,3);assert.match(passageReadout(s),/3 bobines/);
  for(const c of s.freight.crates)c.state="delivered";
  assert.match(point().route,/^blocker-/);
  reels[0].state="held";assert.equal(point().route,"clear");
  assert.match(freightReadout(s.freight,2),/bobine 1 chargée/);
  assert.equal(routes().length,2);
  reels[0].state="apc";assert.match(passageReadout(s),/2 bobines.*APC · bobine 1/);
  reels[1].x+=8;reels[2].x+=12;
  assert.match(passageReadout(s),/dégagé/);
  assert.equal(point().route,"apc");
});

test("l’entretien ne remplace ni le recrutement ni l’embarquement et précise la commande de chaque entrée",()=>{
  const s=beginWorld(hadley),v=s.vehicles[0],near=nearbyAction(hadley,s);
  const prompt=input=>fieldPrompt(input,null,near,"APC",null,maintenanceAction(hadley,s));
  assert.doesNotMatch(prompt("keyboard"),/H ·/);
  Object.assign(v.maintenance,{fuel:5.1,drive:85,steering:32.6});
  assert.equal(energyReadout(maintenanceStatus(v)),"Carburant 6 % · État 33 %");
  assert.match(prompt("keyboard"),/E · Recruter.*V · Monter.*H · Ravitailler/);
  assert.match(prompt("touch"),/Escouade · Entretien/);
  assert.match(prompt("pad"),/LT \/ L2 · Ravitailler/);
});
