// node scripts/sim_response_v141.mjs > data/response-simulation.v141.json
// Only game controls. No preset health, equipment, objectives or positions.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {hadley} from "../prototype/world-hadley.mjs";
import {hadleyHorde,chooseHorde} from "../prototype/world-horde.mjs";
import {beginWorld,decodeWorld,encodeWorld,interact,stepWorld} from "../prototype/world-engine.mjs";
import {advanceCareer,careerReady,careerReport} from "../prototype/world-career.mjs";
import {commandSquad,squadSummary} from "../prototype/world-squad.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";
import {fifthDebrief} from "./sim_frontier_v140.mjs";
import {runGrid} from "./pilot_grid_v140.mjs";
import {runColony} from "./pilot_colony_v141.mjs";
import {runConvoy} from "./pilot_convoy_v141.mjs";
import {runWorks} from "./pilot_works_v141.mjs";
import {runMedevac,runAirMedevac} from "./pilot_medevac_v141.mjs";

function recruit(world,s,crew){
  for(let n=0;n<Math.min(3,crew);n++)interact(world,s);
  if(crew===6)mobilize(world,s);
  assert.equal(squadSummary(s).recruited,crew);
}
function resume(world,s){
  const loaded=decodeWorld(encodeWorld(s),world);
  assert.ok(loaded,"Cannot restore "+world.id+" at "+s.time);
  for(const key of ["works","convoy","medevac","colony","stretcher","grid","career","frontier"])
    assert.deepEqual(loaded[key],s[key],key+" at "+s.time);
  return loaded;
}
function housing(world,hz,mode,crew=0){
  let s=beginWorld(world);
  recruit(world,s,crew);
  const row={world:world.id,hz,mode,crew,checks:0};
  function observe(w,state){row.checks++;return resume(w,state);}
  if(mode==="convoy"||mode==="tour"){
    row.convoy=runConvoy(world,s,hz);s=observe(world,s);
  }
  if(mode==="grid"||mode==="linked"){
    runGrid(world,s,hz);s=observe(world,s);
  }
  if(["winch","loader","linked","tour"].includes(mode)){
    try{
      row.works=runWorks(world,s,hz,{foot:mode==="winch",observe});
    }catch(error){
      if(world!==hadleyHorde||crew||mode!=="loader"||s.result!=="lost"||s.hp!==0)throw error;
      row.interrupted=s.works.index;
    }
    s=observe(world,s);
  }
  if(s.result==="playing"&&mode!=="convoy"){
    row.colony=runColony(world,s,hz,observe);
    s=observe(world,s);
  }
  console.error(world.id,hz,mode,crew,s.result,s.hp,row.colony?.damage);
  return {...row,result:s.result,hp:s.hp,seconds:+s.time.toFixed(3)};
}
function ambulance(world,hz,terminal,crew){
  let s=advanceCareer(world,terminal,"frontier");
  recruit(world,s,crew);
  if(crew)commandSquad(world,s,"rally");
  const aid=runMedevac(world,s,hz);
  s=resume(world,s);
  assert.ok(careerReady(s));
  if(crew)commandSquad(world,s,"rally");
  // BL-LORE-18 : la campagne monte de niveau. Une carte ouverte suspend le monde et les
  // interactions, comme en Expédition de survie : le pilote la prend avant de continuer.
  const pick=()=>{while(s.horde?.offers.length)assert.ok(chooseHorde(s,0));};
  for(let i=0;i<20*hz;i++){
    const dx=world.extraction.x-s.player.x,dy=world.extraction.y-s.player.y,d=Math.hypot(dx,dy);
    if(d<.1)break;
    const scale=1/Math.max(7/hz,d);
    pick();stepWorld(world,s,{x:dx*scale,y:dy*scale,sprint:true},1/hz);
  }
  for(let i=0;i<6*hz;i++){pick();stepWorld(world,s,{},1/hz);}
  pick();
  assert.match(interact(world,s),/Extraction/);
  s=resume(world,s);
  const {log}=careerReport(world,s);
  assert.equal(log.home,crew);assert.equal(log.lost,0);
  const next=resume(world,advanceCareer(world,s));
  assert.equal(next.frontier.care,aid.care);
  console.error(hz,"medical",crew,aid.care);
  return {hz,crew,aid,home:log.home,next:next.career.stage+1,care:next.frontier.care};
}

const runs=[],medical=[],flights=[];
for(const hz of [30,60]){
  for(const mode of ["none","grid","loader","linked","winch","tour"])
    runs.push(housing(hadley,hz,mode,mode==="tour"?6:0));
  for(const [mode,crew] of [["convoy",6],["loader",0],["loader",3],["winch",0]])
    runs.push(housing(hadleyHorde,hz,mode,crew));
  for(const crew of [0,6]){
    const s=beginWorld(hadley);
    recruit(hadley,s,crew);
    const trip=runAirMedevac(hadley,s,hz);
    assert.ok(resume(hadley,s).stretcher.done);
    flights.push({hz,crew,...trip});
  }
  const {terminal}=fifthDebrief(hz);
  for(const crew of [0,6])medical.push(ambulance(hadley,hz,terminal,crew));
}
const paths=["engine","career","frontier","stretcher","driver","grid","squad","pack","morale","vehicles",
  "relief","specialists","base","maintenance","defense","recovery","medevac","convoy","colony","works",
  "freight","horde"].map(n=>"prototype/world-"+n+".mjs");
for(const name of ["colony","works","convoy","medevac"])paths.push("scripts/pilot_"+name+"_v141.mjs");
const hashes=Object.fromEntries(paths.map(p=>[p,createHash("sha256").update(readFileSync(new URL("../"+p,import.meta.url))).digest("hex")]));
console.log(JSON.stringify({version:"1.41",node:process.version,hashes,
  method:"Départs à pied à 30 et 60 Hz. Relectures aux étapes, reprise entre interventions. Deux bilans 5 rejoués, transport en APC en sortie 6 et soins relus en sortie 7.",
  limits:"Trajets connus à l’avance. Aucun joueur ni téléphone réel. Les vols partent de la plateforme en exploration libre. Le cas d’un équipier blessé utilise un état préparé dans world-medevac.test.mjs. Le pilote solitaire du Loader en Horde peut être submergé.",
  runs,medical,flights},null,2));
