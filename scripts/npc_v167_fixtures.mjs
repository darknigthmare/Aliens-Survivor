// Deterministic presentation fixtures shared by the V167 integration checks.
// NPC identities and support positions come from real Archives seeds. Existing
// contact, supply and casualty rules advance the staged states; no RNG is used.
import assert from "node:assert/strict";
import {create,addEnemy,fits} from "../prototype/core.mjs";
import {lot3PnjStep,drawLot3Pnj} from "../prototype/contenu-lot3-v142.mjs";
import {lot4PosteStep,drawLot4Poste} from "../prototype/contenu-lot4-v143.mjs";

export const NPC_V167 = Object.freeze([
  Object.freeze({subject:"pnj_personnel_compagnie",field:"pnj",seed:7,draw:drawLot3Pnj,label:"Employée de la Compagnie",stages:["waiting","following","dead"]}),
  Object.freeze({subject:"pnj_armurier_comptoir",field:"poste",seed:9,draw:drawLot4Poste,label:"Armurier du comptoir",stages:["waiting","service","depleted"]})
]);
export const npcV167Id=(subject,facing="east")=>subject+"__three_quarter_"+facing;
export const DEPTH_ENEMY="fr_joe_hazard";
const noMotion={event:()=>{},move:()=>{throw Error("The staged contact must not relocate the NPC");}};

export function createNpcV167Scene(spec,{stage="waiting",facing="east",projection="three-quarter",health=30,depth=false}={}){
  const s=create(spec.seed,"weapon_m41a","mission_salvage"),k=s[spec.field];
  assert.equal(k.type,spec.subject,"use the original seed selection, never a forced NPC identity");
  const support={x:k.x,y:k.y},initial={pnj:structuredClone(s.pnj),poste:structuredClone(s.poste)};
  s.viewProjection=projection;
  if(stage!=="waiting"){
    Object.assign(s.p,{x:k.x+10,y:k.y});
    if(spec.field==="pnj"){
      lot3PnjStep(s,noMotion);assert.equal(k.state,"suit");
      k.hp=stage==="dead"?2:health;
      if(stage==="dead"){
        const striker=addEnemy(s,DEPTH_ENEMY,k.x,k.y);assert.ok(striker,"contact fixture must fit the original grid");
        lot3PnjStep(s,noMotion);assert.equal(k.state,"mort");assert.equal(k.hp,0);
        s.enemies.splice(s.enemies.indexOf(striker),1);
      }else assert.equal(stage,"following");
    }else{
      lot4PosteStep(s,{});assert.equal(k.state,"service");assert.equal(k.uses,3,"a full magazine consumes no service");
      const count=stage==="depleted"?3:1;
      assert.ok(stage==="depleted"||stage==="service");
      for(let i=0;i<count;i++){
        s.tick=k.next;s.p.ammo=0;lot4PosteStep(s,{});assert.equal(s.p.ammo,s.p.mag);
      }
      assert.equal(k.state,stage==="depleted"?"epuise":"service");
      assert.equal(k.uses,stage==="depleted"?0:2);
    }
  }
  assert.deepEqual({x:k.x,y:k.y},support,"staging keeps the seeded support point");
  // Player relocation chooses a camera and the observed flank; it is not a
  // simulated route or an assertion that the player walked there.
  Object.assign(s.p,{x:k.x+(facing==="west"?-100:100),y:k.y});
  const fixtures=[];
  if(depth){
    // Foreground first deliberately disagrees with painter depth. Both probes
    // are existing roster enemies, placed only where their collision fits.
    for(const side of ["front","rear"]){
      const e=addEnemy(s,DEPTH_ENEMY,k.x,k.y);assert.ok(e);
      const sign=side==="front"?1:-1;
      const offsets=[18,12,8,4,2].flatMap(dy=>[12,0,-12].map(dx=>({dx:dx*(facing==="west"?-1:1),dy:sign*dy})));
      const fit=offsets.find(p=>fits(s.grid,k.x+p.dx,k.y+p.dy,e.r));assert.ok(fit,"depth probe must fit near the native NPC support");
      Object.assign(e,{x:k.x+fit.dx,y:k.y+fit.dy});
      fixtures.push({id:e.id,type:e.type,side,x:e.x,y:e.y,r:e.r});
    }
  }
  return {s,k,spec,stage,facing,projection,support,initial,fixtures};
}
