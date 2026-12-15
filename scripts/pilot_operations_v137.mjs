// Sortie 3 de la campagne. Marche et défense par les commandes du jeu.
// L’appelant fournit la partie de campagne déjà engagée avec ses recrues.
import assert from "node:assert/strict";
import {chooseHorde} from "../prototype/world-horde.mjs";
import {getZone,interact,nearbyAction,stepWorld} from "../prototype/world-engine.mjs";
import {commandSquad} from "../prototype/world-squad.mjs";
import {atRally} from "../prototype/world-career.mjs";

export function runOperations(world,s,hz,fortify){
  assert.ok(hz===30||hz===60);
  assert.equal(s.career.stage,2);
  assert.equal(s.zone,world.start.zone);
  assert.equal(s.operations.phase,"idle");
  assert.equal(s.seat,-1);
  const p=s.player;
  const tick=input=>{
    stepWorld(world,s,{fire:true,...input},1/hz);
    while(s.horde?.offers.length)chooseHorde(s,0); // BL-LORE-18 : le pilote prend la première carte de niveau.
    assert.equal(s.result,"playing","Interruption du trajet dans "+s.zone);
  };
  function go(x,y){
    // L’axe analogique ralentit le dernier pas pour centrer le passage du sas.
    const budget=Math.ceil((Math.hypot(p.x-x,p.y-y)/7+2)*hz);
    for(let i=0;i<budget;i++){
      const dx=x-p.x,dy=y-p.y;
      if(Math.hypot(dx,dy)<.01)return;
      const scale=1/Math.max(7/hz,Math.hypot(dx,dy));
      tick({x:dx*scale,y:dy*scale,sprint:true});
    }
    assert.fail("Trajet bloqué dans "+s.zone+" vers "+x+", "+y);
  }
  function use(point,type){
    go(point.x,point.y);
    assert.equal(nearbyAction(world,s)?.type,type);
    interact(world,s);
  }
  function cross(to){
    const portal=getZone(world,s.zone).portals.find(d=>d.to===to);
    assert.ok(portal);
    use(portal,"portal");
    assert.equal(s.zone,to);
  }
  commandSquad(world,s,"file");
  // À l’ouest de la colonie, contourner les hangars et la ligne de conduites.
  const west=[[973,502],[973,548],[947,560],[947,730],[1022,822],[1202,822]];
  for(const [x,y] of west)go(x,y);
  cross("block-e");
  go(35,81.5);
  cross("operations");
  go(52.5,73);
  go(52.5,68);
  use(world.operations.breaker,"objective");
  assert.equal(s.operations.phase,"powered");
  go(35,58.5);
  go(35,81.5);
  go(28,81.5);
  use(world.objectives[world.operations.objective],"objective");
  assert.equal(s.operations.phase,"transferring");
  fortify?.(world,s);
  for(let i=0;i<(world.operations.duration+1)*hz&&s.operations.phase==="transferring";i++)tick({});
  assert.equal(s.operations.phase,"complete");
  assert.ok(s.checked.includes(world.operations.objective));

  go(28,81.5);
  go(35,81.5);
  cross("block-e");
  go(35,81.5);
  cross(world.start.zone);
  for(const [x,y] of west.toReversed())go(x,y);
  go(world.extraction.x,world.extraction.y);
  const team=s.squad.members.filter(m=>m.recruited);
  const together=()=>team.every(m=>atRally(world,s,m));
  for(let i=0;i<35*hz&&!together();i++)tick({});
  assert.ok(together(),"Escouade incomplète à la plateforme");
  use(world.extraction,"extract");
  assert.equal(s.result,"complete");
}
