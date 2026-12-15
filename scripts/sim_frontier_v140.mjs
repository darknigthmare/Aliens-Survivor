// node scripts/sim_frontier_v140.mjs > data/frontier-simulation.v140.json
// Start from the real fifth debrief. No health, objectives or positions injected.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import assert from "node:assert/strict";
import {hadley as world} from "../prototype/world-hadley.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";
import {decodeWorld,encodeWorld,interact,nearbyAction,stepWorld,boardOrLeave} from "../prototype/world-engine.mjs";
import {advanceCareer,careerReady,careerFinished,careerReport,canContinue} from "../prototype/world-career.mjs";
import {frontierEnding,RADIO_SITES,holdDuration,frequencyWindow} from "../prototype/world-frontier.mjs";
import {commandSquad,squadSummary} from "../prototype/world-squad.mjs";
import {driverAction} from "../prototype/world-driver.mjs";
import {gridReserves} from "../prototype/world-grid.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";
import {reliefTour} from "./sim_relief_v139.mjs";
import {runStretcher} from "./pilot_stretcher_v140.mjs";
import {runDriver} from "./pilot_driver_v140.mjs";
import {runGrid} from "./pilot_grid_v140.mjs";

export function fifthDebrief(hz){
  let terminal;
  const entry=reliefTour(hz,null,(_,s)=>{terminal=s;});
  assert.ok(canContinue(terminal));
  return {terminal,entry};
}
const round=n=>+n.toFixed(2);
export function frontierTour(hz,terminal,{crew=6,first="shelter",both=true,observe}={}){
  const route={hz,crew,first,both,shifts:[],restores:0,arrivals:0};
  let s=advanceCareer(world,terminal,"frontier");
  function resume(){
    const saved=encodeWorld(s),loaded=decodeWorld(saved,world);
    assert.ok(loaded,"Invalid snapshot on shift "+(s.career.stage+1)+" at "+s.time);
    for(const k of ["career","stretcher","driver","grid","frontier","pack","recovery","morale"])
      assert.deepEqual(loaded[k],s[k]);
    route.restores++;s=loaded;
  }
  function tick(input={},n=1){
    for(let i=0;i<n;i++){
      const len=s.pack.enemies.length;
      stepWorld(world,s,input,1/hz);
      while(s.horde?.offers.length)chooseHorde(s,0); // BL-LORE-18 : le pilote prend la première carte de niveau.
      if(s.pack.enemies.length>len)route.arrivals++;
      assert.equal(s.result,"playing","Failed at "+s.time);
    }
  }
  function walk(x,y){
    for(let n=0;n<hz*25;n++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.1)return;
      const scale=1/Math.max(d,7/hz);
      tick({x:dx*scale,y:dy*scale,sprint:true});
    }
    assert.fail("Blocked at "+JSON.stringify(s.player));
  }
  function prepare(){
    resume();
    observe?.(world,s,"ready");
    for(let i=0;i<Math.min(3,crew);i++)interact(world,s);
    if(crew===6)mobilize(world,s);
    assert.equal(squadSummary(s).recruited,crew);
    if(crew)commandSquad(world,s,"rally");
  }
  function extract(){
    assert.ok(careerReady(s));
    if(crew)commandSquad(world,s,"rally");
    walk(world.extraction.x,world.extraction.y);
    tick({},6*hz);
    assert.match(interact(world,s),/Extraction/);
    resume();observe?.(world,s,"complete");
    const {log}=careerReport(world,s);
    assert.equal(log.home,crew);assert.equal(log.lost,0);
    route.shifts.push({mission:log.stage+1,time:round(s.time),hp:s.hp,home:log.home,lost:log.lost,
      stock:s.base.stock,kits:s.career.kits,radio:s.frontier.message.id});
    if(!careerFinished(s))s=advanceCareer(world,s);
  }
  function activate(id){
    const p=RADIO_SITES[id];walk(p.x,p.y);
    assert.equal(nearbyAction(world,s)?.id,id);
    interact(world,s);resume();
  }
  prepare();route.aid=runStretcher(world,s,hz);resume();extract();
  assert.equal(s.frontier.care,route.aid.care);
  prepare();route.driver=runDriver(world,s,hz);resume();
  if(crew){
    boardOrLeave(world,s);assert.equal(s.vehicles[s.seat]?.kind,"apc");
    tick({},hz*3);driverAction(world,s,"home",route.driver.pilot);
    assert.equal(s.driver.mode,"auto");
    for(let i=0;i<hz*25&&s.driver.mode==="auto";i++){
      tick();if(i===3*hz)resume();
    }
    assert.equal(s.driver.mode,"parked");
    driverAction(world,s,"unload");assert.equal(s.seat,-1);
  }
  extract();prepare();
  runGrid(world,s,hz);
  route.reserves=gridReserves(s);resume();walk(1054,447);extract();
  assert.equal(s.frontier.reserves,route.reserves);
  prepare();activate("relay");activate(first);
  tick({},hz*2);resume();tick({},hz*2);
  assert.equal(s.frontier.phase,"window");
  route.window=frequencyWindow(s.frontier);resume();
  if(both){
    activate(first==="tower"?"shelter":"tower");tick({},3*hz);
  }else tick({},Math.ceil(route.window*hz));
  assert.equal(s.frontier.phase,"done");route.links=s.frontier.links;extract();
  prepare();activate("beacon");
  route.hold=holdDuration(s.frontier);
  for(let i=0;i<hz*route.hold;i++){
    tick({fire:true});
    if(i===hz||i===hz*5||i===hz*9)resume();
  }
  assert.equal(s.frontier.phase,"done");assert.ok(route.arrivals>=2);
  extract();
  assert.equal(advanceCareer(world,s),null);assert.equal(advanceCareer(world,s,"frontier"),null);
  route.ending=frontierEnding(s).id;
  return route;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const paths=["engine","career","frontier","stretcher","driver","grid","squad","pack","morale","vehicles","relief",
    "specialists","base","maintenance","defense","recovery"].map(n=>"prototype/world-"+n+".mjs");
  const hashes=Object.fromEntries(paths.map(p=>[p,createHash("sha256").update(readFileSync(new URL("../"+p,import.meta.url))).digest("hex")]));
  const starts=[],runs=[];
  for(const hz of [30,60]){
    const {terminal,entry}=fifthDebrief(hz);
    starts.push(entry);
    for(const options of [{crew:6,first:"shelter"},{crew:0,first:"tower"},{crew:3,first:"shelter",both:false},
      {crew:6,first:"tower",both:false}]){
      const r=frontierTour(hz,terminal,options);
      runs.push(r);
      console.error(hz,r.crew,r.first,r.both,r.ending,r.arrivals,r.restores);
    }
  }
  console.log(JSON.stringify({version:"1.40",node:process.version,hashes,
    method:"Deux campagnes par commandes jusqu’au bilan 5 en APC, à 30 et 60 pas par seconde. Quatre parcours depuis chaque bilan, à pied et en transport. Le pilote choisit le premier appel et tente ou laisse passer le second. Chaque état de départ est indépendant.",
    limits:"Connaissance du plan et des positions. Les essais ne préparent ni résultat, ni objectif, ni santé. Aucun navigateur, appareil ou joueur humain dans cette mesure.",
    starts,runs},null,2));
}
