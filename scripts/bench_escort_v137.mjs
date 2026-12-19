// node scripts/bench_escort_v137.mjs > data/escort-cost.v137.json
// Isolate follower logic. Synthetic, stationary contacts, no spawns or rendering.
import {performance} from "node:perf_hooks";
import {beginWorld,interact} from "../prototype/world-engine.mjs";
import {hadley} from "../prototype/world-hadley.mjs";
import {stepSquad,commandSquad} from "../prototype/world-squad.mjs";
import {stepCivilians} from "../prototype/world-civilians.mjs";

function run(contacts,formation,hz){
  const s=beginWorld(hadley);
  for(let i=0;i<3;i++)interact(hadley,s);
  commandSquad(hadley,s,formation);
  for(const [index,c] of s.civilians.entries()){
    Object.assign(c,{x:s.player.x+index,y:s.player.y-3,zone:s.zone,state:"escorted"});
  }
  s.enemies=Array.from({length:contacts},(_,id)=>{
    const angle=id*2.399963,range=10+id%23;
    return {kind:"warrior",hp:10000,zone:s.zone,x:s.player.x+Math.cos(angle)*range,y:s.player.y+Math.sin(angle)*range};
  });
  const samples=[],dt=1/hz;
  function tick(){
    s.time+=dt;
    stepSquad(hadley,s,dt);
    stepCivilians(hadley,s,dt);
  }
  for(let i=0;i<hz;i++)tick();
  const cpu=process.cpuUsage();
  for(let i=0;i<240;i++){
    const start=performance.now();
    tick();
    samples.push(performance.now()-start);
  }
  const elapsed=process.cpuUsage(cpu);
  samples.sort((a,b)=>a-b);
  return {contacts,formation,hz,medianMs:+samples[120].toFixed(4),p95Ms:+samples[227].toFixed(4),
    cpuMs:+((elapsed.user+elapsed.system)/1000).toFixed(2),rssMiB:+(process.memoryUsage().rss/1048576).toFixed(2)};
}

const rows=[];
for(const contacts of [1,100,500,1500])for(const formation of ["file","line","triangle"])for(const hz of [30,60]){
  rows.push(run(contacts,formation,hz));
}
console.log(JSON.stringify({version:"1.37",node:process.version,
  scope:"Temps des équipiers et de deux civils en escorte dans Node. Une seconde de chauffe puis 240 pas. Contacts de test immobiles. CPU et mémoire du processus entier sur machine partagée.",
  limits:"Les charges de 500 et 1 500 contacts dépassent le plafond en jeu. Aucun rendu, déplacement ennemi, contrôle sur appareil physique ou mesure de fréquence d’affichage.",
  rows},null,2));
