// Sortie 4. Même itinéraire possible à pied en exploration, sans spécialiste.
import assert from "node:assert/strict";
import {interact,nearbyAction,stepWorld} from "../prototype/world-engine.mjs";
import {incidentReady} from "../prototype/world-incident.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

export function runIncident(world,s,hz){
  assert.ok(hz===30||hz===60);
  assert.equal(s.zone,"lv426");
  assert.equal(s.seat,-1);
  assert.equal(s.incident.phase,"idle");
  const p=s.player;
  function tick(input={}){
    if(s.horde?.offers.length)assert.ok(chooseHorde(s,0));
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing","Interruption du secours sur la piste");
  }
  function go(x,y,id){
    for(let n=0;n<15*hz;n++){
      const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy);
      if(d<.05){
        if(id){
          const action=nearbyAction(world,s);
          assert.equal(action?.type,"incident");
          assert.equal(action.id,id);
          interact(world,s);
        }
        return;
      }
      const scale=1/Math.max(7/hz,d);
      tick({x:dx*scale,y:dy*scale,sprint:true});
    }
    assert.fail("Trajet bloqué vers "+x+", "+y+" à "+p.x+", "+p.y);
  }
  go(1037,447);
  go(1037,477,"alert");
  // Le couloir sud donne accès aux deux vannes sans franchir les dangers.
  go(1037,482);
  go(1044,482,"valve");
  go(1053,482,"foam");
  go(1053,472);
  go(1048,472,"cover");
  go(1054,472,"power");
  go(1061,472);
  go(1061,477,"call");
  for(let n=0;n<7*hz&&s.incident.phase==="rising";n++)tick();
  go(1061,477,"open");
  go(1037,477);
  go(1037,485);
  for(let n=0;n<4*hz&&s.incident.people.some(m=>Math.hypot(m.x-1037,m.y-485)>5);n++)tick();
  go(1037,485,"shelter");
  assert.ok(incidentReady(s));
  assert.equal(s.incident.saved,3);
}
