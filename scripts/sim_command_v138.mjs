// node scripts/sim_command_v138.mjs > data/command-simulation.v138.json
import {tour} from "./sim_career_v137.mjs";
import {baseAction} from "../prototype/world-base.mjs";
import {defenseAction} from "../prototype/world-defense.mjs";
import {encodeWorld,decodeWorld} from "../prototype/world-engine.mjs";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";

function commandTour(hz){
  const shifts=[];
  let installations=[];
  function prepare(w,s){
    const commit=(room,choice)=>assert.ok(baseAction(w,s,room,choice),room+" / "+choice);
    commit("quarters","mobilize");
    if(!s.career.stage){
      commit("quarters","upgrade");
      commit("quarters","rest");
      assert.ok(s.bonds.scores.every(n=>n===20));
      commit("ops","medevac");
    }else if(s.career.stage===1){
      assert.equal(s.base.rooms.quarters,2);
      commit("ops","upgrade");
      commit("ops","logistics");
    }else{
      assert.ok(s.vehicles[2].maintenance.fuel<100);
      commit("hangar","repair");
      assert.equal(s.vehicles[2].maintenance.fuel,100);
      assert.equal(s.base.rooms.ops,2);
      commit("ops","supply");
      assert.equal(s.defense.materials,17);
    }
    assert.equal(baseAction(w,s,"ops","supply"),null);
  }
  function fortify(w,s){
    for(const kind of ["barricade","generator"]){
      const response=defenseAction(w,s,kind);
      assert.ok(s.defense.items.some(d=>d.kind===kind),response);
    }
    assert.ok(decodeWorld(encodeWorld(s),w));
    installations=s.defense.items.map(d=>({kind:d.kind,cost:d.cost}));
  }
  function observe(w,s,report){
    assert.ok(s.base.deployed);
    assert.ok(s.bonds.scores.every(n=>n>=20));
    shifts.push({stock:s.base.stock,income:report.income,rooms:s.base.rooms,
      support:s.base.prep,used:s.base.used,materials:s.defense.materials,
      bestPair:Math.max(...s.bonds.scores),remaining:s.defense.items.map(d=>d.kind)});
  }
  const route=tour(hz,{crew:6,prepare,fortify,observe});
  assert.equal(installations.length,2);
  return {...route,shifts,installations};
}

const modules=["base","defense","pack","engine","horde","specialists","squad","career","contacts","maintenance","vehicles","civilians","freight","hadley"];
const hashes=Object.fromEntries(modules.map(id=>{
  const path="prototype/world-"+id+".mjs";
  return [path,createHash("sha256").update(readFileSync(new URL("../"+path,import.meta.url))).digest("hex")];
}));
console.log(JSON.stringify({version:"1.38",hashes,
  method:"Trois sorties de Hadley à six. Ordres, repos, trois soutiens différents et entretien du Power Loader. Pose d’une barricade et d’un générateur pendant la liaison d’Opérations.",
  limits:"Itinéraire connu, commandes moteur sans modification des positions, de la santé ni des objectifs. Temps simulé, sans navigateur ni mesure du ressenti.",
  runs:[commandTour(30),commandTour(60)]},null,2));
