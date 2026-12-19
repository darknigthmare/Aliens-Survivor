// Sortie 6. Uniquement les entrées de marche et l’interaction de proximité.
// La trajectoire reste possible quand les pertes imposent un portage manuel.
import assert from "node:assert/strict";
import {interact,nearbyAction,stepWorld} from "../prototype/world-engine.mjs";
import {SACHA,AID_POST,stretcherSpeed,stretcherReady} from "../prototype/world-stretcher.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

export function runStretcher(world,s,hz){
  assert.ok(hz===30||hz===60);
  assert.equal(s.zone,SACHA.zone);
  assert.equal(s.seat,-1);
  assert.equal(s.stretcher.phase,"idle");
  const p=s.player;
  function tick(input={}){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing","Interruption du portage");
  }
  function walk(goal){
    for(let i=0;i<hz*25;i++){
      const dx=goal.x-p.x,dy=goal.y-p.y,d=Math.hypot(dx,dy);
      if(d<.05)return;
      const scale=1/Math.max(Math.min(4.5,stretcherSpeed(s))/hz,d);
      tick({x:dx*scale,y:dy*scale});
    }
    assert.fail("Portage interrompu vers "+goal.x+" / "+goal.y);
  }
  walk(SACHA);
  assert.equal(nearbyAction(world,s)?.type,"stretcher");
  interact(world,s);
  for(let i=0;i<12*hz&&s.stretcher.phase!=="carry";i++)tick();
  assert.equal(s.stretcher.phase,"carry");
  const carriers=[...s.stretcher.carriers];
  walk(AID_POST);
  for(let i=0;i<8*hz&&!stretcherReady(s);i++)tick();
  assert.ok(stretcherReady(s));
  return {carriers,care:s.stretcher.care};
}
