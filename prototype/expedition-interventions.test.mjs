import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,nearbyAction,interact,boardOrLeave,stepWorld,encodeWorld} from "./world-engine.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {startCareer} from "./world-career.mjs";
import {RADIO_SITES} from "./world-frontier.mjs";
import {SACHA,AID_POST} from "./world-stretcher.mjs";
import {GRID,gridGoal,gridCrosses,gridReserves} from "./world-grid.mjs";
import {STOPS} from "./world-driver.mjs";
import {driverPrompt} from "./expedition-briefing.mjs";
import {atDriverDock,interventionGoal,interventionPoints,issueIntervention,sectorPassage} from "./expedition-interventions.mjs";

test("les interventions sont absentes des autres sites et la consultation ne modifie aucune sortie",()=>{
  for(const world of otherWorlds){
    const s=beginWorld(world),before=encodeWorld(s);
    assert.deepEqual(interventionPoints(s),[]);
    assert.equal(interventionGoal(world,s,"next"),undefined);
    assert.equal(atDriverDock(s),false);
    assert.equal(driverPrompt("pad",s,false),"");
    assert.equal(encodeWorld(s),before);
  }
});

test("l’itinéraire du brancard suit la prise en charge manuelle puis le poste de soins",()=>{
  for(const world of [hadley,hadleyHorde]){
    const s=beginWorld(world);
    const command=id=>issueIntervention(world,s,"stretcher",id,"sacha");
    assert.equal(interventionGoal(world,s,"next"),undefined);
    assert.equal(interventionGoal(world,s,SACHA.route).label,SACHA.label);
    command("start");
    assert.equal(s.stretcher.phase,"idle");
    Object.assign(s.player,{x:SACHA.x,y:SACHA.y});
    command("start");
    assert.equal(interventionGoal(world,s,"next").route,SACHA.route);
    assert.deepEqual(s.stretcher.carriers,[]);
    command("cancel");
    assert.equal(s.stretcher.phase,"idle");
    command("start");
    for(let i=0;i<245;i++)stepWorld(world,s,{},1/60);
    assert.equal(s.stretcher.phase,"carry");
    assert.equal(interventionGoal(world,s,"next").route,AID_POST.route);
    assert.equal(interventionGoal(world,s,SACHA.route).route,AID_POST.route);
    assert.equal(interventionPoints(s).some(p=>p.route===SACHA.route),false);
  }
});

test("le pilote cède le volant au frein et le débarquement exige la livraison au poste Est",()=>{
  const s=beginWorld(hadley);
  const command=id=>issueIntervention(hadley,s,"driver",id,"marine");
  interact(hadley,s);
  boardOrLeave(hadley,s);
  const cab=s.vehicles[s.seat];
  assert.equal(cab.kind,"apc");
  command("escort");
  assert.equal(interventionGoal(hadley,s,"next").route,STOPS.east.route);
  command("east");
  assert.equal(s.driver.mode,"auto");
  assert.match(driverPrompt("keyboard",s,false),/^Maj · Freiner/);
  assert.match(driverPrompt("pad",s,false),/^RB \/ R1 · Freiner/);
  assert.match(driverPrompt("touch",s,false),/^Freiner/);
  stepWorld(hadley,s,{brake:true},1/60);
  assert.equal(s.driver.mode,"manual");
  assert.equal(atDriverDock(s),false);
  Object.assign(cab,{x:STOPS.east.x,y:STOPS.east.y});
  assert.equal(atDriverDock(s),true);
  assert.match(command("unload"),/Attendez/);
  assert.notEqual(s.seat,-1);
  s.driver.phase="delivered";
  assert.equal(driverPrompt("keyboard",s,true),"V · Débarquer");
  assert.equal(driverPrompt("pad",s,true),"X / □ · Débarquer");
  assert.equal(driverPrompt("touch",s,true),"Débarquer");
  command("unload");
  assert.equal(s.driver.phase,"complete");
  assert.equal(atDriverDock(s),false);
});

test("les deux appels radio restent sélectionnables indépendamment avant la fin de leur mission",()=>{
  const s=startCareer(hadley);
  s.career.stage=8;
  s.frontier={phase:"choose",links:0,first:""};
  const calls=[RADIO_SITES.shelter,RADIO_SITES.tower];
  assert.deepEqual(interventionPoints(s).filter(p=>p.route.startsWith("frontier-")),calls);
  for(const p of calls)assert.deepEqual(interventionGoal(hadley,s,p.route),p);
  s.frontier.phase="done";
  for(const p of calls)assert.equal(interventionGoal(hadley,s,p.route),undefined);
});

for(const hz of [30,60])test("suivre les détours du réseau à "+hz+" Hz sauve les trois circuits sans traverser une cloison",()=>{
  const s=beginWorld(hadley),p=s.player;
  const distance=q=>Math.hypot(q.x-p.x,q.y-p.y);
  Object.assign(p,{x:GRID.main.x,y:GRID.main.y});
  const actions=[];
  let detours=0;
  for(let f=0;f<30*hz;f++){
    const goal=interventionGoal(hadley,s,"grid");
    assert.deepEqual(goal,gridGoal(hadley,s));
    if(!goal)break;
    const via=sectorPassage(s,goal);
    if(via.detour)detours++;
    assert.equal(gridCrosses(s,s.zone,p,via,.43),false);
    if(nearbyAction(hadley,s)?.id===goal.id&&distance(goal)<1.9){
      actions.push(goal.id);interact(hadley,s);continue;
    }
    const length=Math.max(distance(via),7/hz);
    stepWorld(hadley,s,{x:(via.x-p.x)/length,y:(via.y-p.y)/length,sprint:true},1/hz);
  }
  assert.ok(detours>0);
  assert.equal(s.grid.phase,"stable");
  assert.equal(gridReserves(s),3);
  assert.deepEqual(actions,["start","valve0","lock0","lock1","valve2","break2","patch2","fix2","fix1","fix0","restart"]);
  assert.ok(!interventionPoints(s).some(p=>p.route==="grid"));
});
