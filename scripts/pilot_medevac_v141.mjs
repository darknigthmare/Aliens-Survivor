// Évacuation ORI depuis le véritable départ. Les contrôles de marche,
// d’interaction et de conduite sont les seules entrées envoyées au jeu.
import assert from "node:assert/strict";
import {boardOrLeave,interact,nearbyAction,stepWorld,flight,encodeWorld,decodeWorld} from "../prototype/world-engine.mjs";
import {SACHA,stretcherSpeed,stretcherReady} from "../prototype/world-stretcher.mjs";
import {chooseHorde} from "../prototype/world-horde.mjs";

export function runMedevac(world,s,hz){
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
  // Contourner le poste et le fret, rejoindre le marchepied avant droit.
  walk({x:1015,y:460});
  walk({x:1011.5,y:449});
  walk({x:1009.3,y:447.6});
  assert.equal(nearbyAction(world,s)?.id,"load");
  interact(world,s);
  const v=s.vehicles[s.seat];
  assert.equal(v?.kind,"apc");
  assert.equal(s.stretcher.phase,"aboard");
  const initial=s.stretcher.stability;
  for(let i=0;i<2*hz&&s.squad.members.some(m=>m.recruited&&m.hp&&!m.aboard);i++)tick();
  // Amener le nez de l’APC au poste, puis garder le frein pendant les soins.
  for(let i=0;i<hz*6&&v.y<449.6;i++){
    const heading=v.x<1012?0:1.04;
    const turn=Math.min(1,Math.max(-1,(heading-v.heading)*hz/1.3));
    tick({turn,forward:.21});
  }
  for(let i=0;i<hz*5&&!stretcherReady(s);i++)tick({brake:true});
  assert.ok(stretcherReady(s),"APC en dehors du poste de soins "+v.x+" / "+v.y);
  boardOrLeave(world,s);
  assert.equal(s.seat,-1);
  return {carriers,initial,care:s.stretcher.care};
}

// Fly from the launch pad, park with the rear ramp facing Sacha,
// board the stretcher, then reverse to the aid post and land.
export function runAirMedevac(world,s,hz){
  const v=s.vehicles.find(a=>a.kind==="dropship"),start=s.time;
  function tick(input={}){
    stepWorld(world,s,input,1/hz);
    assert.equal(s.result,"playing");
  }
  function completeTransfer(){
    for(let i=0;i<18*hz&&s.dropshipTransfer;i++)tick();
    assert.equal(s.dropshipTransfer,undefined);
  }
  function walk(x,y){
    for(let i=0;i<20*hz;i++){
      const dx=x-s.player.x,dy=y-s.player.y,d=Math.hypot(dx,dy);
      if(d<.05)return;
      const scale=1/Math.max(4.5/hz,d);
      tick({x:dx*scale,y:dy*scale});
    }
    assert.fail("Blocked at "+s.player.x+" / "+s.player.y);
  }
  function aim(angle){
    for(let i=0;i<4*hz&&Math.abs(v.heading-angle)>.0001;i++)
      tick({turn:Math.max(-1,Math.min(1,(angle-v.heading)*hz))});
    assert.ok(Math.abs(v.heading-angle)<.001);
  }
  function fly(x,y,reverse=false){
    const sign=reverse?-1:1;
    aim(Math.atan2((y-v.y)*sign,(x-v.x)*sign));
    for(let i=0;i<12*hz;i++){
      const d=Math.hypot(x-v.x,y-v.y);
      if(d<.06)break;
      const target=Math.min(16,Math.sqrt(40*d),d*4);
      tick({forward:sign*target/(reverse?16:82)});
    }
    for(let i=0;i<hz/2;i++)tick({brake:true});
    assert.ok(Math.hypot(v.x-x,v.y-y)<.12,"Missed approach "+v.x+" / "+v.y);
    aim(0);
  }
  walk(992.5,437);
  boardOrLeave(world,s);completeTransfer();
  assert.equal(s.vehicles[s.seat],v);
  for(let i=0;i<3*hz;i++)tick();
  flight(world,s);assert.ok(v.airborne);
  fly(SACHA.x+14.2,SACHA.y);
  flight(world,s);assert.ok(!v.airborne);
  boardOrLeave(world,s);completeTransfer();assert.equal(s.seat,-1);
  walk(SACHA.x,SACHA.y);interact(world,s);
  for(let i=0;i<12*hz&&s.stretcher.phase!=="carry";i++)tick();
  assert.equal(s.stretcher.phase,"carry");
  const carriers=[...s.stretcher.carriers];
  boardOrLeave(world,s);completeTransfer();
  assert.equal(s.medevac.carrier,"dropship");
  for(let i=0;i<2*hz;i++)tick();
  const initial=s.stretcher.stability;
  flight(world,s);assert.ok(v.airborne);
  fly(1033.5,461,true);
  const loaded=decodeWorld(encodeWorld(s),world);
  assert.ok(loaded?.vehicles[loaded.seat].airborne);
  assert.deepEqual(loaded.stretcher,s.stretcher);
  flight(world,s);assert.ok(!v.airborne);
  for(let i=0;i<4*hz&&!stretcherReady(s);i++)tick({brake:true});
  assert.ok(stretcherReady(s));
  boardOrLeave(world,s);completeTransfer();assert.equal(s.seat,-1);
  return {carriers,initial,care:s.stretcher.care,seconds:+(s.time-start).toFixed(3)};
}
