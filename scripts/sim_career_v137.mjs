// node scripts/sim_career_v137.mjs > data/career-simulation.v137.json
// End-to-end control inputs. No field position, objective or health is injected.
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {hadley as world} from "../prototype/world-hadley.mjs";
import {stepWorld,boardOrLeave,interact,encodeWorld,decodeWorld,nextGoal} from "../prototype/world-engine.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";
import {commandSquad,squadSummary} from "../prototype/world-squad.mjs";
import {stowedFreight,passageBlocked,heldCrate} from "../prototype/world-freight.mjs";
import {careerReady,careerReport,startCareer,advanceCareer,trainMember} from "../prototype/world-career.mjs";
import {civilianSummary} from "../prototype/world-civilians.mjs";
import {runOperations} from "./pilot_operations_v137.mjs";

export function tour(hz,{crew=3,prepare,observe,fortify}={}){
  let s=startCareer(world),restores=0;
  const rows=[];
  const tick=(input={},n=1)=>{for(let i=0;i<n;i++){stepWorld(world,s,input,1/hz);while(s.horde?.offers.length)chooseHorde(s,0); // BL-LORE-18 : le pilote prend la première carte de niveau.
  }};
  function resume(){
    const saved=encodeWorld(s);
    s=decodeWorld(saved,world);
    assert.ok(s,"Invalid checkpoint");
    restores++;
  }
  function walk(x,y){
    for(let i=0;i<30*hz;i++){
      const dx=x-s.player.x,dy=y-s.player.y;
      if(Math.hypot(dx,dy)<.15)return;
      tick({x:dx,y:dy});
    }
    throw Error("Blocked at "+JSON.stringify(s.player));
  }
  function use(re){
    const text=interact(world,s);
    assert.match(text,re);
  }
  function recruit(){
    for(let i=0;i<3;i++)interact(world,s);
    assert.equal(squadSummary(s).recruited,3);
    if(prepare){
      prepare(world,s);
      resume();
      assert.equal(squadSummary(s).recruited,crew);
    }
  }
  function extract(){
    assert.ok(careerReady(s));
    walk(world.extraction.x,world.extraction.y);tick({},hz*3);
    use(/Extraction/);
  }
  function record(){
    resume();
    const report=careerReport(world,s);
    observe?.(world,s,report);
    assert.equal(s.result,"complete");
    rows.push({stage:s.career.stage+1,seconds:+s.time.toFixed(2),hp:s.hp,
      rescued:civilianSummary(s).evacuated,aboard:stowedFreight(s,s.vehicles[0])?.id??null,
      passage:passageBlocked(s),loaderEnergy:+s.vehicles[2].maintenance.fuel.toFixed(2),
      experience:report.team.map(t=>t.gain),home:report.log.home,losses:report.log.lost});
    s=advanceCareer(world,s);
    if(s)resume();
  }
  recruit();
  for(const re of [/Mina/,/Mina/,/abri/]){
    const goal=nextGoal(world,s);
    walk(goal.x,goal.y);tick({},hz*3);use(re);resume();
  }
  extract();record();
  assert.equal(rows[0].rescued,1);
  for(const m of s.squad.members)assert.ok(trainMember(s,m.id,m.id==="scout"?"survivor":"veteran"));
  resume();recruit();
  commandSquad(world,s,"hold");
  const loader=()=>s.vehicles[2];
  walk(loader().x,loader().y);
  assert.equal(boardOrLeave(world,s),"Power Loader");
  function face(target){
    for(let i=0;i<4*hz;i++){
      const delta=target-loader().heading,a=Math.atan2(Math.sin(delta),Math.cos(delta));
      if(Math.abs(a)<.008)return;
      tick({turn:Math.max(-1,Math.min(1,a*hz/2))});
    }
    throw Error("Cannot turn at "+JSON.stringify(loader()));
  }
  function drive(x,y){
    const v=loader();
    face(Math.atan2(y-v.y,x-v.x));
    for(let i=0;i<15*hz;i++){
      const d=Math.hypot(x-v.x,y-v.y);
      if(d<.09){tick({brake:true},hz/2);return;}
      tick({forward:Math.min(1,Math.max(.15,d*.36))});
    }
    throw Error("Cannot reach "+[x,y]+" from "+JSON.stringify(v));
  }
  use(/A chargée/);drive(1006.5,449.55);use(/embarquée/);resume();
  assert.equal(stowedFreight(s,s.vehicles[0]).id,"A");
  // Work from the north edge. Move clear of the other reels before pivoting.
  for(const [x,drop] of [[1006.5,1012],[1008.15,1014.5],[1004.85,1000]]){
    drive(x,461.3);face(Math.PI/2);use(/saisie/);
    resume();assert.ok(heldCrate(s));
    tick({forward:-1},hz);tick({brake:true},hz/2);
    drive(drop,459);face(Math.PI/2);use(/déposée/);tick({forward:-1},hz/2);tick({brake:true},hz/2);
    resume();
  }
  assert.equal(boardOrLeave(world,s),"À pied.");
  commandSquad(world,s,"rally");
  extract();record();
  assert.equal(rows[1].aboard,"A");
  assert.equal(s.vehicles[2].maintenance.fuel.toFixed(2),rows[1].loaderEnergy.toFixed(2));
  assert.equal(passageBlocked(s),0);
  recruit();
  runOperations(world,s,hz,fortify);record();
  assert.equal(s,null);
  assert.ok(rows.every(r=>r.home===crew&&r.losses===0));
  return {hz,rows,restores};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
const hashes=Object.fromEntries(["world-engine","world-career","world-maintenance","world-vehicles","world-freight",
  "world-freight-passage","world-squad","world-civilians","world-hadley"].map(name=>
    [name,createHash("sha256").update(readFileSync(new URL("../prototype/"+name+".mjs",import.meta.url))).digest("hex")]));
console.log(JSON.stringify({version:"1.37",hashes,
  method:"Parcours par commandes à 30 et 60 pas par seconde. Départ avec les trois volontaires. Sauvetage de Mina, retour à pied, choix de deux vétérans et d’un survivant. Caisse A en APC, déplacement des trois bobines puis liaison de 18 s au bloc E et extraction.",
  limits:"Le pilote connaît la carte et les positions. Aucun déplacement instantané ni changement de santé ou d’objectif. Les durées correspondent au temps simulé. Le stockage navigateur et le rendu font l’objet de tests séparés.",
  runs:[tour(30),tour(60)]},null,2));
}
