import test from "node:test";
import assert from "node:assert/strict";
import {assignmentPoint,assignmentLabel,shiftAssignment} from "./expedition-assignment.mjs";
import {beginWorld,encodeWorld,getZone,interact} from "./world-engine.mjs";
import {orderMember} from "./world-squad.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";

test("la carte d’affectation prend la porte la plus proche de l’équipier et parcourt toutes les portes",()=>{
  for(const world of [hadley,hadleyHorde,...otherWorlds]){
    const s=beginWorld(world);
    if(!s.squad)continue;
    const before=encodeWorld(s);
    for(const z of world.zones){
      const first=assignmentPoint(z,"guard",s.squad.members[0]);
      const seen=new Set();
      let p=first;
      for(let i=0;i<z.portals.length;i++){
        assert.equal(p.zone,z.id);
        assert.ok(z.portals.some(door=>door.x===p.x&&door.y===p.y));
        assert.ok(assignmentLabel(p).includes(p.label));
        seen.add(p.x+"/"+p.y);
        const next=shiftAssignment(z,"guard",p,1,0,5);
        assert.deepEqual(shiftAssignment(z,"guard",next,0,-1,5),p);
        p=next;
      }
      assert.equal(seen.size,z.portals.length,z.name);
      assert.deepEqual(p,first);
    }
    assert.equal(encodeWorld(s),before);
  }
  const empty={id:"empty",w:8,h:4,portals:[]};
  assert.equal(assignmentPoint(empty,"guard"),null);
  assert.match(assignmentLabel(null),/Aucune porte/);
});

test("une désignation prévisualisée au clavier et à la manette ne donne aucun ordre avant validation",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,s.zone);
  interact(hadley,s);
  const m=s.squad.members[0];
  Object.assign(m,{x:1021,y:502});
  const guard=assignmentPoint(z,"guard",m);
  assert.equal(guard.x,1022);assert.equal(guard.y,508);
  assert.equal(m.task,undefined);
  orderMember(hadley,s,m.id,"guard",guard);
  assert.deepEqual(m.task,{zone:z.id,x:1022,y:508,order:"guard"});
  const before=encodeWorld(s);
  const initial=assignmentPoint(z,"move",m);
  const step=shiftAssignment(z,"move",initial,1,0,300);
  const longer=shiftAssignment(z,"move",initial,1,0,1.5);
  assert.equal(step.x,initial.x+.5);assert.ok(longer.x>step.x);
  assert.equal(encodeWorld(s),before);
  assert.equal(step.y,m.y);
  orderMember(hadley,s,m.id,"move",step);
  assert.deepEqual(m.task,{...step,order:"move"});
  const task=m.task;
  orderMember(hadley,s,m.id,"move",{zone:"traffic",x:12,y:14});
  assert.equal(m.task,task);
});

test("le curseur ne transporte pas les coordonnées extérieures dans un autre secteur",()=>{
  const s=beginWorld(hadley),z=getZone(hadley,"traffic");
  const p=assignmentPoint(z,"move",s.squad.members[0]);
  assert.deepEqual(p,{zone:z.id,x:z.w/2,y:z.h/2});
  assert.deepEqual(shiftAssignment(z,"move",p,-1,1,.01),{zone:z.id,x:0,y:z.h});
});
