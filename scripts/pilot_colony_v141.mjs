// Parcours à pied à travers la poste et les deux passerelles. Le joueur
// peut partir avant les groupes, qui continuent à marcher hors de son champ.
import assert from "node:assert/strict";
import {nearbyAction,interact,stepWorld} from "../prototype/world-engine.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";
import {colonySaved} from "../prototype/world-colony.mjs";

export function runColony(world,s,hz,observe){
  assert.ok(hz===30||hz===60);
  assert.equal(s.zone,"lv426");
  assert.equal(s.seat,-1);
  assert.equal(s.colony.phase,"idle");
  const visits=[];
  function tick(input={}){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing","Secours interrompu en "+s.zone);
  }
  function walk(x,y){
    for(let n=0;n<30*hz;n++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.05)return;
      const scale=1/Math.max(7/hz,d);
      tick({x:dx*scale,y:dy*scale,sprint:true});
    }
    assert.fail("Obstacle en "+s.zone+" vers "+x+", "+y);
  }
  function use(id){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    const a=nearbyAction(world,s);
    assert.equal(a?.id??a?.to,id,"Action attendue en "+s.zone+" · "+id);
    interact(world,s);visits.push(id);
    if(a.type==="portal")assert.equal(s.zone,id);
    observe?.(world,s,id);
  }
  function through(to){
    const a=nearbyAction(world,s);
    if(a?.id?.startsWith("unlock"))use(a.id);
    use(to);
  }
  function release(n){
    const b=s.colony.blocks[n];
    for(let k=0;k<11*hz&&(b.heat||b.pressure<100);k++)tick();
    if(b.damage>=75)use("care"+n);
    use("release"+n);
  }
  walk(1054,447);walk(1054,458);use("start");
  walk(1062,458);use("isolate");
  walk(1175,458);walk(1175,511);walk(1200,511);walk(1200,523);through("block-a");
  walk(29,12.67);use("fan0");walk(40,12.67);release(0);
  walk(29,12.67);walk(29,68);through("post");
  walk(14,24);through("block-b");
  walk(29,20);use("fan1");walk(29,36);walk(17,36);release(1);
  walk(55,36);through("block-d");
  walk(15,28);use("fan2");walk(30,28);release(2);
  walk(51,28.5);walk(63,28.5);walk(109,28);
  for(let k=0;k<40*hz&&s.colony.phase!=="safe";k++)tick();
  assert.equal(colonySaved(s),6);assert.equal(s.colony.phase,"safe");
  through("lv426");
  return {visits,saved:colonySaved(s),damage:s.colony.blocks.map(b=>b.damage)};
}
