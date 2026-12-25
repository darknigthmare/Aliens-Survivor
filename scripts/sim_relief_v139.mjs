// node scripts/sim_relief_v139.mjs > data/relief-simulation.v139.json
// Only public gameplay commands. The first three shifts share the historical pilot.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {tour} from "./sim_career_v137.mjs";
import {runIncident} from "./pilot_incident_v139.mjs";
import {flyConvoy} from "./pilot_flight_v139.mjs";
import {hadley as world} from "../prototype/world-hadley.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";
import {stepWorld,boardOrLeave,interact,encodeWorld,decodeWorld,nextGoal} from "../prototype/world-engine.mjs";
import {commandSquad,squadSummary} from "../prototype/world-squad.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";
import {recoveryAction} from "../prototype/world-recovery.mjs";
import {setStance} from "../prototype/world-morale.mjs";
import {advanceCareer,careerReady,careerFinished,careerReport,canExtend} from "../prototype/world-career.mjs";
import {convoyCount} from "../prototype/world-relief.mjs";

export function reliefTour(hz,alternate,observe){
  let s,restores=0;
  const start=tour(hz,{crew:6,prepare(w,state){mobilize(w,state);},
    observe(w,state){if(canExtend(state))s=state;}});
  assert.ok(careerFinished(s));
  assert.equal(advanceCareer(world,s),null);
  function resume(){
    const copy=decodeWorld(encodeWorld(s),world);
    assert.ok(copy,"Invalid save at "+s.time+" "+s.career.stage);
    for(const key of ["career","morale","relief","recovery","incident"])assert.deepEqual(copy[key],s[key]);
    s=copy;restores++;
  }
  function tick(input={},steps=1){
    for(let n=0;n<steps;n++){
      stepWorld(world,s,input,1/hz);
      while(s.horde?.offers.length)chooseHorde(s,0); // BL-LORE-18 : le pilote prend la première carte de niveau.
      assert.equal(s.result,"playing");
    }
  }
  function walk(x,y){
    for(let i=0;i<35*hz;i++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.12)return;
      tick({x:dx,y:dy,sprint:true});
    }
    throw Error("Blocked at "+JSON.stringify(s.player));
  }
  function recruit(){
    for(let i=0;i<3;i++)interact(world,s);
    mobilize(world,s);assert.equal(squadSummary(s).recruited,6);
    commandSquad(world,s,"rally");
  }
  function extract(){
    assert.ok(careerReady(s));
    commandSquad(world,s,"rally");
    walk(world.extraction.x,world.extraction.y);
    tick({},hz*6);
    assert.match(interact(world,s),/Extraction/);
    resume();
    const r=careerReport(world,s);
    assert.equal(r.log.home,6);assert.equal(r.log.lost,0);
    start.rows.push({stage:s.career.stage+1,seconds:+s.time.toFixed(2),hp:s.hp,
      home:r.log.home,losses:r.log.lost,stock:s.base.stock,income:r.income,experience:r.team.map(m=>m.gain),
      ...(s.career.stage===3?{sheltered:s.incident.saved,exposure:s.incident.exposure}:
        {transferred:convoyCount(s),carrier:s.relief.carrier,stability:s.relief.stability})});
  }
  s=advanceCareer(world,s,true);resume();recruit();
  assert.equal(s.career.stage,3);
  setStance(s,"support");
  recoveryAction(world,s,"mechanic","engineer");
  recoveryAction(world,s,"medic","medic");
  runIncident(world,s,hz);resume();
  walk(1037,447);extract();
  s=advanceCareer(world,s);resume();
  assert.equal(s.career.stage,4);assert.equal(s.relief.rescued,3);
  assert.equal(s.morale.stance,"support");
  assert.equal(s.recovery.stations.mechanic,"engineer");
  assert.equal(s.recovery.stations.medic,"medic");
  recruit();resume();
  function board(kind){
    const v=s.vehicles.find(v=>v.kind===kind);
    walk(v.x,v.y);boardOrLeave(world,s);
    assert.equal(s.vehicles[s.seat],v);
  }
  function drive(x,forward){
    for(let i=0;i<25*hz;i++){
      if((s.vehicles[s.seat].x-x)*forward>=0){tick({brake:true},hz);return;}
      tick({forward});
    }
    throw Error("Vehicle blocked "+JSON.stringify(s.vehicles[s.seat]));
  }
  board("loader");drive(1024.8,1);
  interact(world,s);
  assert.equal(s.recovery.patient,"carried");resume();
  drive(1019.9,-1);interact(world,s);
  assert.equal(s.recovery.patient,"safe");resume();
  assert.equal(boardOrLeave(world,s),"À pied.");
  commandSquad(world,s,"rally");
  if(alternate)start.flight=alternate(world,s,hz);
  else{
    board("apc");drive(1016,1);
    assert.ok(s.relief.elapsed>0);resume();
    tick({},3*hz);assert.equal(s.relief.phase,"transit");resume();
    assert.equal(nextGoal(world,s).route,"relief-drop");
    drive(1103,.48);tick({},hz);
    assert.ok(s.relief.elapsed>0);resume();
    tick({},5*hz);
    assert.equal(boardOrLeave(world,s),"À pied.");
  }
  assert.equal(s.relief.phase,"delivered");
  assert.equal(s.relief.stability,100);resume();
  extract();
  assert.ok(careerFinished(s));assert.ok(!canExtend(s));
  assert.equal(advanceCareer(world,s),null);
  assert.equal(advanceCareer(world,s,true),null);
  observe?.(world,s);
  return {...start,restores:restores+start.restores};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const files=["engine","career","relief","morale","incident","recovery","specialists","base","horde",
    "vehicles","squad","pack","defense","freight","maintenance"].map(name=>"prototype/world-"+name+".mjs");
  const hashes=Object.fromEntries(files.map(path=>
    [path,createHash("sha256").update(readFileSync(new URL("../"+path,import.meta.url))).digest("hex")]));
  console.log(JSON.stringify({version:"1.39",hashes,
    method:"Cinq sorties de Hadley avec six recrues, uniquement par les commandes du jeu. Itinéraire connu, posture Entraide, mécanicien et secouriste affectés, reprises de sauvegarde dont Liv sur le chargeur.",
    limits:"Pas de rendu ni de navigateur. Les temps sont simulés. Le trajet ne mesure pas la difficulté pour un joueur.",
    runs:[30,60].flatMap(hz=>[reliefTour(hz),reliefTour(hz,flyConvoy)])},null,2));
}
