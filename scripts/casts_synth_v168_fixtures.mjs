// Deterministic presentation fixtures. Native identities and existing rules are
// retained; relocations and enemy probes are explicit, not a played route.
import assert from "node:assert/strict";
import {create,addEnemy,fits} from "../prototype/core.mjs";
import {createNpcV167Scene} from "./npc_v167_fixtures.mjs";
import {drawLot3Pnj,lot3PnjExtract,LOT3_PNJ_BY_ID} from "../prototype/contenu-lot3-v142.mjs";

export const SYNTH_V168=Object.freeze({subject:"pnj_synthetique_service",field:"pnj",seed:15,draw:drawLot3Pnj,label:"Synthétique de service"});
export const CASTS_V168=Object.freeze([
  Object.freeze({subject:"fr_snake_neca_2019",label:"Snake Alien · NECA 2019",radius:10}),
  Object.freeze({subject:"fr_rhino_neca_2020",label:"Rhino Alien · NECA 2020",radius:15})
]);
export const characterV168Id=(subject,side)=>subject+"__three_quarter_"+side;

export function createSynthV168Scene({stage="waiting",facing="east",health=60,depth=false,projection="three-quarter"}={}){
  const scene=createNpcV167Scene(SYNTH_V168,{stage:stage==="saved"?"following":stage,facing,health,depth,projection});
  const {s,k,support}=scene;
  assert.deepEqual(support,{x:1136,y:432});
  assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r),"the observation camera must also be a valid player position");
  const staged={nativeSupport:support,playerObservation:{x:s.p.x,y:s.p.y},contact:stage!=="waiting",healthInput:stage==="dead"?2:health,
    removedContactProbe:stage==="dead",extraction:null};
  if(stage==="saved"){
    const before=s.chestRewards.score;
    Object.assign(k,{x:s.exit.x,y:s.exit.y});Object.assign(s.p,{x:s.exit.x,y:s.exit.y});
    assert.ok(fits(s.grid,s.p.x,s.p.y,s.p.r));
    assert.equal(lot3PnjExtract(s),LOT3_PNJ_BY_ID[k.type].bonusScore);
    assert.equal(s.chestRewards.score-before,400);assert.equal(k.state,"sauve");
    assert.equal(lot3PnjExtract(s),0,"the saved NPC must not reward twice");
    staged.extraction={relocatedToActualExit:{...s.exit},reward:400,secondReward:0};
  }else if(stage==="dead"){
    const before=s.chestRewards.score;assert.equal(lot3PnjExtract(s),0);assert.equal(s.chestRewards.score,before);
  }
  return {...scene,stage,staged};
}

export function createCastV168Scene(spec,{side="west",projection="three-quarter"}={}){
  const s=create(168,"weapon_m41a","mission_salvage"),nativePlayer={x:s.p.x,y:s.p.y};
  s.viewProjection=projection;s.tick=300*60;
  const e=addEnemy(s,spec.subject,420,688);assert.ok(e);assert.equal(e.r,spec.radius);
  if(side==="east")Object.assign(s.p,{x:600,y:688});
  assert.ok(fits(s.grid,e.x,e.y,e.r)&&fits(s.grid,s.p.x,s.p.y,s.p.r));
  return {s,e,spec,side,projection,staged:{mission:"mission_salvage",seed:168,tick:18000,nativePlayer,playerObservation:{x:s.p.x,y:s.p.y},
    enemy:{id:e.id,type:e.type,x:e.x,y:e.y,r:e.r},note:"Existing roster probe at the 300-second threshold; no natural-spawn replay or new enemy."}};
}
