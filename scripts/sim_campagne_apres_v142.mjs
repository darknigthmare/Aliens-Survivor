// node scripts/sim_campagne_apres_v142.mjs
// Pilote scripté de la campagne « Après » : il enchaîne les quatre sorties par les commandes du
// jeu (déplacement, Interagir, cartes de niveau, ordre de rassemblement). Aucun objectif, aucune
// position, aucune santé n'est injecté. La sauvegarde est écrite puis relue à chaque étape.
import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {chooseHorde} from "../prototype/world-horde.mjs";
import {chooseChest} from "../prototype/world-rewards.mjs";
import {interact,nearbyAction,nextGoal,routePortal,stepWorld,operationsLinked} from "../prototype/world-engine.mjs";
import {commandSquad,squadSummary} from "../prototype/world-squad.mjs";
import {APRES_WORLDS} from "../prototype/world-apres.mjs";
import {APRES_KEY,beginApres,advanceApres,apresReport,apresFinished,readApres,writeApres} from "../prototype/campagne-apres-v142.mjs";

export function memoryStorage(){
  const items=new Map();
  return {getItem:k=>items.has(k)?items.get(k):null,setItem:(k,v)=>{items.set(k,String(v));}};
}
const round=n=>+n.toFixed(2);

// « stopAfter » arrête le pilote après ce nombre de sorties accomplies (pour les tests).
export function apresTour(hz=60,{death="normal",difficulty="colonial",crew=3,stopAfter=APRES_WORLDS.length,storage=memoryStorage()}={}){
  const route={hz,death,difficulty,crew,sorties:[],restores:0};
  let s=beginApres({death,difficulty}),world,baseline=storage.getItem(APRES_KEY);
  assert.ok(s,"Lancement refusé");
  // Écrit la campagne, la relit par la clé de sauvegarde, puis continue sur l'état relu.
  function resume(){
    assert.equal(writeApres(storage,s,baseline),"saved","Sauvegarde refusée à "+s.time);
    baseline=storage.getItem(APRES_KEY);
    const loaded=readApres(storage);
    assert.ok(loaded,"Sauvegarde illisible à "+s.time);
    for(const k of ["apres","campaign","checked","zone","hp","result"])assert.deepEqual(loaded.s[k],s[k]);
    assert.deepEqual({...loaded.s.horde,enemies:0},{...s.horde,enemies:0});
    route.restores++;s=loaded.s;world=loaded.world;
  }
  function tick(input={}){
    stepWorld(world,s,input,1/hz);
    while(s.horde.offers.length)chooseHorde(s,0); // le pilote prend la première carte de niveau
    assert.equal(s.result,"playing","Chute à "+round(s.time)+" s, sortie "+(s.apres.sortie+1));
  }
  // Marche vers un point ; contourne un obstacle par un pas de côté quand il n'avance plus.
  function walk(target){
    let side=0,sign=1;
    for(let n=0;n<hz*240;n++){
      const dx=target.x-s.player.x,dy=target.y-s.player.y,d=Math.hypot(dx,dy);
      if(d<1.2)return;
      const before={...s.player};
      const [ux,uy]=side>0?[-dy/d*sign,dx/d*sign]:[dx/d,dy/d];
      tick({x:ux,y:uy,sprint:true});
      if(side>0)side--;
      else if(Math.hypot(s.player.x-before.x,s.player.y-before.y)<.2*7/hz){side=Math.ceil(hz*1.6);sign=-sign;}
      // Coffre d'élite à portée : l'ouvrir et prendre la première offre.
      if(nearbyAction(world,s)?.type==="hordeChest"&&interact(world,s)&&s.horde.rewards.pending)chooseChest(s,0);
    }
    assert.fail("Bloqué à "+JSON.stringify(s.player)+" vers "+JSON.stringify(target));
  }
  function use(type){
    for(let n=0;n<hz*4;n++){
      const action=nearbyAction(world,s);
      if(action?.type===type)return interact(world,s);
      if(action?.type==="hordeChest"){interact(world,s);if(s.horde.rewards.pending)chooseChest(s,0);}
      tick();
    }
    assert.fail("Action « "+type+" » introuvable à "+JSON.stringify(s.player));
  }
  // Point à tenir : le pilote tourne autour du point, à portée et en vue, jusqu'à la fin du décompte.
  function hold(){
    const op=world.operations,centre=world.objectives[op.objective],radius=op.range*.45;
    let linked=0,ticks=0,elites=0;
    for(;s.operations.phase==="transferring";ticks++){
      assert.ok(ticks<hz*op.duration*3,"Tenue trop longue à "+round(s.time));
      const angle=Math.atan2(s.player.y-centre.y,s.player.x-centre.x)+.35;
      const tx=centre.x+Math.cos(angle)*radius,ty=centre.y+Math.sin(angle)*radius;
      const dx=tx-s.player.x,dy=ty-s.player.y,d=Math.hypot(dx,dy)||1;
      if(operationsLinked(world,s))linked++;
      elites=Math.max(elites,s.horde.enemies.filter(e=>e.elite).length);
      tick({x:dx/d,y:dy/d,sprint:true});
      if(nearbyAction(world,s)?.type==="hordeChest"&&interact(world,s)&&s.horde.rewards.pending)chooseChest(s,0);
    }
    assert.equal(s.operations.phase,"complete");
    assert.ok(s.checked.includes(op.objective));
    return {held:round(linked/hz),waited:round(ticks/hz),elites};
  }
  function sortie(){
    resume();
    const index=s.apres.sortie,killsBefore=s.horde.kills,levelBefore=s.horde.level;
    let held=null;
    for(let i=0;i<crew;i++)interact(world,s);
    const available=s.squad.members.filter(m=>!s.apres.roster[m.id].lost).length;
    assert.equal(squadSummary(s).recruited,Math.min(crew,available));
    resume();
    for(let guard=0;guard<60;guard++){
      const goal=nextGoal(world,s);
      if(goal.zone!==s.zone){
        const door=routePortal(world,s.zone,goal.zone);
        walk(door);const zone=s.zone;use("portal");assert.notEqual(s.zone,zone);resume();
        continue;
      }
      walk(goal);
      if(s.checked.length<world.objectives.length){
        use("objective");resume();
        if(s.operations?.phase==="transferring"){held=hold();resume();}
        continue;
      }
      if(crew)commandSquad(world,s,"rally");
      // Attendre l'équipe au point de rassemblement (au plus 40 s), au moins 6 s.
      const gathered=()=>s.squad.members.every(m=>!m.recruited||!m.hp||m.zone===s.zone&&Math.hypot(m.x-s.player.x,m.y-s.player.y)<=5);
      for(let i=0;i<hz*40&&(i<hz*6||!gathered());i++)tick();
      assert.match(use("extract"),/Extraction/);
      break;
    }
    assert.equal(s.result,"complete");
    resume();
    const report=apresReport(s);
    route.sorties.push({sortie:index+1,time:round(s.time),hp:Math.round(s.hp),level:s.horde.level,levels:s.horde.level-levelBefore,
      kills:s.horde.kills-killsBefore,home:report.log.home,lost:report.log.lost,sectors:s.visited.length,
      objectives:s.checked.length,held:held?.held??0,elapsedElite:s.horde.elapsed>=world.apres.eliteAt,nextElite:s.horde.nextElite});
    return report;
  }
  for(let i=0;i<stopAfter;i++){
    const report=sortie();
    if(i===stopAfter-1)break;
    const next=advanceApres(s);
    assert.ok(next,"Sortie suivante refusée");
    assert.equal(next.horde.level,s.horde.level);
    assert.equal(next.horde.kills,s.horde.kills);
    assert.deepEqual(next.apres,report.next);
    s=next;
  }
  route.finished=apresFinished(s);
  if(route.finished)assert.equal(advanceApres(s),null);
  route.final={level:s.horde.level,kills:s.horde.kills,ranks:s.horde.ranks,evolutions:s.horde.rewards.evolutions,
    roster:s.apres.roster};
  return {route,state:s,storage};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const runs=[];
  for(const hz of [30,60])for(const options of [{difficulty:"recruit"},{},{difficulty:"veteran"},{difficulty:"nightmare"},
      {difficulty:"recruit",crew:0},{difficulty:"nightmare",crew:0},{difficulty:"nightmare",death:"permanent"}]){
    try{runs.push(apresTour(hz,options).route);}
    catch(error){runs.push({hz,...options,failed:error.message});}
  }
  console.log(JSON.stringify({version:"1.42",node:process.version,
    method:"Campagne « Après » jouée par commandes, à 30 et 60 pas par seconde, sauvegarde relue à chaque étape.",
    limits:"Le pilote connaît le plan. Aucun navigateur, appareil ni joueur humain dans cette mesure.",runs},null,1));
}
