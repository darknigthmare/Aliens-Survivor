// node scripts/bench_relief_v139.mjs --frontier > data/frontier-cost.v140.json
// node scripts/bench_relief_v139.mjs --response > data/response-cost.v141.json
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {stepWorld,beginWorld,decodeWorld,encodeWorld,interact} from "../prototype/world-engine.mjs";
import {hadleyHorde as w,HORDE,chooseHorde} from "../prototype/world-horde.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";
import {defenseAction} from "../prototype/world-defense.mjs";
import assert from "node:assert/strict";

function sample(){
  const report=[];
  for (let size of [0,3,6]){
    const start=beginWorld(w);
    defenseAction(w,start,'barricade');defenseAction(w,start,'generator');
    assert.equal(start.defense.items.length,2);
    for(let i=0;i<Math.min(3,size);i++)interact(w,start);
    if(size===6)mobilize(w,start);
    assert.equal(start.squad.members.filter(m=>m.recruited).length,size);
    const pos=start.player;
    for(let i=0;i<HORDE.cap;i++){
      const a=i/HORDE.cap*Math.PI*2,r=13+i%8;
      start.horde.enemies.push({kind:"warrior",id:start.horde.nextId++,hp:30,zone:start.zone,x:pos.x+Math.cos(a)*r,y:pos.y+Math.sin(a)*r,heading:0,moving:false,elite:false});
    }
    const times=[],saved=encodeWorld(start);
    for(let j=0;j<12;j++){
      const s=decodeWorld(saved,w);assert.ok(s);
      for(let i=0;i<120;i++){
        if(s.horde.offers.length)chooseHorde(s,0);
        const t=performance.now();stepWorld(w,s,{x:.2},1/60);
        if(j>=2)times.push(performance.now()-t);
      }
      assert.ok(decodeWorld(encodeWorld(s),w));
    }
    times.sort((a,b)=>a-b);
    report.push({size,contacts:HORDE.cap,steps:times.length,p50Ms:+times[600].toFixed(3),p95Ms:+times[1139].toFixed(3)});
  }
  return {version:"1.39",node:process.version,
    method:"Moteur de Hadley à 60 pas par seconde. Départ avec une barricade, un générateur et 110 contacts autour du joueur. Deux séquences de chauffe puis dix de 120 pas par effectif à partir de la même sauvegarde. Vérification du rechargement après chaque séquence.",
    limits:"Chronométrage Node sur machine partagée, hors rendu, réseau, audio et interface. Le nombre de contacts baisse à mesure des éliminations. Les valeurs sont des millisecondes par pas de simulation.",
    rows:report};
}

function frontierCost(response){
  const reference=response?"data/frontier-cost.v140.json":"data/relief-cost.v139.json";
  const version=response?"1.41":"1.40";
  const baseline=JSON.parse(readFileSync(new URL("../"+reference,import.meta.url),"utf8"));
  assert.equal(baseline.version,response?"1.40":"1.39");
  assert.equal(baseline.repeats,3);
  // Chaque répétition a son propre échauffement et son propre processus,
  // comme les mesures publiées en 1.39. Ne pas remesurer en tâche parallèle.
  const runs=Array.from({length:baseline.repeats},()=>JSON.parse(execFileSync(process.execPath,
    [fileURLToPath(import.meta.url)],{encoding:"utf8"})));
  const rows=baseline.rows.map(({size,contacts,steps},index)=>{
    const series=runs.map(run=>run.rows[index]);
    for(const row of series)assert.deepEqual([row.size,row.contacts,row.steps],[size,contacts,steps]);
    const median=key=>series.map(row=>row[key]).sort((a,b)=>a-b)[1];
    return {size,contacts,steps,p50Ms:median("p50Ms"),p95Ms:median("p95Ms")};
  });
  const modules=["engine","horde","squad","specialists","defense","pack","contacts","morale","recovery",
    "incident","driver","grid","stretcher","frontier","career","civilians"];
  if(response)modules.push("medevac","works","convoy","colony");
  const hashes=Object.fromEntries(modules.map(id=>["world-"+id,createHash("sha256")
    .update(readFileSync(new URL("../prototype/world-"+id+".mjs",import.meta.url))).digest("hex")]));
  return {version,node:process.version,hashes,
    method:runs[0].method+" Trois processus indépendants. Les colonnes p50 et p95 donnent la médiane des trois mesures en version "+version+".",
    limits:runs[0].limits+" Les mesures de la "+baseline.version+" proviennent du rapport publié, sur une autre session. Les variations ne sont pas attribuables au seul code.",
    rows,reference,repeats:runs.length,
    samplesByVersion:{[baseline.version]:baseline.samplesByVersion[baseline.version],[version]:runs.map(r=>r.rows)}};
}

const response=process.argv.includes("--response");
console.log(JSON.stringify(response||process.argv.includes("--frontier")?frontierCost(response):sample(),null,2));
