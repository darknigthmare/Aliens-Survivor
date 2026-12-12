import {stepWorld,beginWorld,decodeWorld,encodeWorld,interact} from "../prototype/world-engine.mjs";
import {hadleyHorde as w,HORDE,chooseHorde} from "../prototype/world-horde.mjs";
import {mobilize} from "../prototype/world-specialists.mjs";
import {defenseAction} from "../prototype/world-defense.mjs";
import assert from "node:assert/strict";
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
console.log(JSON.stringify({version:"1.39",node:process.version,
  method:"Moteur de Hadley à 60 pas par seconde. Départ avec une barricade, un générateur et 110 contacts autour du joueur. Deux séquences de chauffe puis dix de 120 pas par effectif à partir de la même sauvegarde. Vérification du rechargement après chaque séquence.",
  limits:"Chronométrage Node sur machine partagée, hors rendu, réseau, audio et interface. Le nombre de contacts baisse à mesure des éliminations. Les valeurs sont des millisecondes par pas de simulation.",
  rows:report},null,2));
