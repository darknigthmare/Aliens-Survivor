import test from "node:test";
import assert from "node:assert/strict";
import {sampleExpeditionPad} from "./expedition-pad.mjs";
import {defensePoints,logisticsPoints,memberReadout,warningReadout} from "./expedition-briefing.mjs";
import {beginWorld,encodeWorld,interact,getZone} from "./world-engine.mjs";
import {defenseAction} from "./world-defense.mjs";
import {mobilize} from "./world-specialists.mjs";
import {hadley} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";

test("les spécialistes portent leur rôle sur le plan, une personnalité et un lien à portée",()=>{
  for(const world of [hadley,hadleyHorde]){
    const s=beginWorld(world);
    for(let i=0;i<3;i++)interact(world,s);
    mobilize(world,s);
    const team=s.squad.members;
    assert.equal(new Set(team.map(m=>memberReadout(s,m).profile)).size,6);
    const names=logisticsPoints(world,s).map(p=>p.label);
    for(const name of ["Paz · Ingénieure","Orin · Synthétique","Vale · Pilote"])assert.ok(names.includes(name));
    const read=()=>memberReadout(s,team[0]);
    assert.match(read().bond,/Lien à former/);
    s.bonds.scores[0]=10;
    assert.match(read().bond,/Ilyas · 10\/100 · Confiance à 20/);
    assert.equal(read().active,false);
    s.bonds.scores[0]=20;
    assert.match(read().bond,/Confiance · Bonus actif/);
    assert.equal(read().active,true);
    s.bonds.scores[0]=60;
    team[1].x+=8;
    assert.match(read().bond,/Binôme · Rapprochez-les/);
    assert.equal(read().active,false);
  }
});

test("une porte condamnée n’a qu’une destination et reste accessible depuis ses deux faces",()=>{
  const s=beginWorld(hadley),door=getZone(hadley,s.zone).portals[0];
  Object.assign(s.player,{x:door.x,y:door.y});
  defenseAction(hadley,s,"seal");
  const frozen=encodeWorld(s),outside=defensePoints(s),inside=defensePoints(s,door.to);
  assert.equal(outside.length,1);assert.equal(inside.length,1);
  assert.equal(outside[0].route,inside[0].route);
  assert.deepEqual([outside[0].zone,outside[0].x,outside[0].y],[s.zone,door.x,door.y]);
  assert.deepEqual([inside[0].zone,inside[0].x,inside[0].y],[door.to,door.exitX,door.exitY]);
  assert.equal(encodeWorld(s),frozen);
  defenseAction(hadley,s,"open");
  assert.deepEqual(defensePoints(s),[]);
});

test("la balise sonore indique le conduit annoncé dans le secteur et le sens par rapport au joueur",()=>{
  const s=beginWorld(hadley),p=s.player;
  assert.equal(warningReadout(s,p),"");
  s.pack.warning={zone:s.zone,x:p.x+3,y:p.y-4,remaining:2.5,kind:"ambush"};
  assert.equal(warningReadout(s,p),"Conduit · 2,5 s · NE 5 m");
  assert.match(warningReadout(s,{x:p.x+3,y:p.y+2}),/N 6 m/);
  assert.match(warningReadout(s,s.pack.warning),/Ici/);
  s.pack.warning.zone="traffic";
  assert.equal(warningReadout(s,p),"");
  for(const world of otherWorlds){
    const outside=beginWorld(world);
    assert.equal(warningReadout(outside,outside.player),"");
    assert.deepEqual(defensePoints(outside),[]);
  }
});

test("le clic R3 à la manette ouvre les fortifications une fois, même en maintien ou reconnexion",()=>{
  const pad={index:0,buttons:Array.from({length:16},()=>({pressed:false})),axes:[0,0,.7,0]};
  const resting=sampleExpeditionPad(pad);
  pad.buttons[11].pressed=true;
  const click=sampleExpeditionPad(pad,resting);
  assert.deepEqual([...click.edges],["defense"]);
  assert.equal(click.aim,0);
  assert.equal(sampleExpeditionPad(pad,click).edges.size,0);
  assert.equal(sampleExpeditionPad(pad).edges.size,0);
  assert.equal(sampleExpeditionPad({...pad,index:1},resting).edges.size,0);
  pad.buttons[4].pressed=true;
  const radio=sampleExpeditionPad(pad,click);
  assert.equal(radio.edges.has("defense"),false);
  assert.equal(radio.edges.has("squad"),true);
});
