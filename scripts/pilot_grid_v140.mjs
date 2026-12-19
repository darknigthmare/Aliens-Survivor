// Sortie 8 de Hadley. Uniquement les commandes accessibles en partie.
import assert from "node:assert/strict";
import {interact,nearbyAction,stepWorld} from "../prototype/world-engine.mjs";
import {gridReady,gridReserves} from "../prototype/world-grid.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

export function runGrid(world,s,hz){
  assert.ok(hz===30||hz===60);
  assert.equal(s.zone,"lv426");
  assert.equal(s.seat,-1);
  assert.equal(s.grid.phase,"idle");
  function go(x,y,id){
    for(let n=0;n<16*hz;n++){
      if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.05){
        if(id){
          const action=nearbyAction(world,s);
          assert.equal(action?.type,"grid");
          assert.equal(action.id,id);
          interact(world,s);
        }
        return;
      }
      const scale=1/Math.max(7/hz,d);
      stepWorld(world,s,{x:dx*scale,y:dy*scale,sprint:true},1/hz);
      assert.equal(s.result,"playing","Interruption du circuit nord");
    }
    assert.fail("Trajet bloqué vers "+x+", "+y+" à "+s.player.x+", "+s.player.y);
  }
  go(1054,447);
  go(1054,431,"start");
  go(1056,431);
  go(1056,423,"valve0");
  go(1064,423,"lock0");
  go(1080,423,"lock1");
  go(1088,423,"valve2");
  go(1088,418.3,"break2");
  go(1088,418.3,"patch2");
  for(const [n,x] of [[2,1088],[1,1072],[0,1056]]){
    if(n!==2)go(x,423);
    if(nearbyAction(world,s)?.id==="valve"+n)go(x,423,"valve"+n);
    go(x,409,"fix"+n);
    go(x,423);
  }
  go(1056,431);
  go(1054,431,"restart");
  assert.ok(gridReady(s));
  assert.equal(gridReserves(s),3);
}
