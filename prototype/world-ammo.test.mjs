import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {beginWorld,decodeWorld,encodeWorld,interact,getZone,stepWorld} from "./world-engine.mjs";
import {commandSquad,stepSquad,orderMember,squadVehicle} from "./world-squad.mjs";
import {mobilize} from "./world-specialists.mjs";
import {startCareer,advanceCareer} from "./world-career.mjs";
import {crewReload} from "./world-crew-motion.mjs";
import {capacity,reloadTime,magazine,toggleAmmo,orderSupply,supplyPoint,fireTeams} from "./world-ammo.mjs";

const load=s=>decodeWorld(encodeWorld(s),world);
function team(count=6,s=beginWorld(world)){
  for(let i=0;i<Math.min(3,count);i++)interact(world,s);
  toggleAmmo(s);
  if(count===6)mobilize(world,s);
  commandSquad(world,s,"hold");
  return s;
}
function target(s,hp=10000){
  const enemy=s.enemies.find(e=>e.zone===s.zone&&e.hp>0);
  return Object.assign(enemy,{x:s.player.x+5,y:s.player.y,hp});
}
function run(s,seconds,hz=60){
  for(let tick=0;tick<Math.round(seconds*hz);tick++){
    s.tick++;s.time+=1/hz;stepSquad(world,s,1/hz);
  }
  return s;
}

test("les six équipiers épuisent exactement leur dotation aux deux cadences, les contacts restent dangereux",()=>{
  for(const hz of [30,60]){
    const s=team(),e=target(s);
    run(s,45,hz);
    for(const m of s.squad.members)
      assert.deepEqual(magazine(s,m),{left:0,spares:0,reload:0});
    assert.equal(e.hp,10000-4*(6*8+5*(4+6+5+4+5)));
    const hp=e.hp;
    run(s,2,hz);
    assert.equal(e.hp,hp);
    const m=s.squad.members[0];
    e.x=m.x;e.y=m.y;
    run(s,.05,hz);
    assert.ok(m.hp<m.maxHp);
    assert.equal(e.hp,hp);
    assert.deepEqual(load(s).squad,s.squad);
  }
});

test("une recharge réelle survit à la reprise, au portage et au changement de mode",()=>{
  const s=team(1),e=target(s);
  const m=s.squad.members[0],clip=magazine(s,m);
  clip.left=1;
  stepWorld(world,s,{},1/60);
  assert.equal(clip.reload,reloadTime(m));
  run(s,1);
  assert.equal(e.hp,9992);
  assert.ok(crewReload(m,s.time,clip)>.3);
  assert.ok(!m.cooldown);
  const copy=load(s),resumed=copy.squad.members[0];
  assert.equal(crewReload(resumed,copy.time,magazine(copy,resumed)),crewReload(m,s.time,clip));
  run(copy,1);
  assert.equal(magazine(copy,resumed).left,0);
  run(copy,.25);
  assert.equal(magazine(copy,resumed).left,capacity(m)-1);
  assert.equal(magazine(copy,resumed).spares,2);
  const saved=structuredClone(clip);
  s.stretcher.carriers=[m.id];run(s,2);
  assert.deepEqual(clip,saved);
  s.stretcher.carriers=[];
  toggleAmmo(s);run(s,2);
  assert.ok(e.hp<9992);
  assert.deepEqual(clip,saved);
  assert.equal(magazine(s,m),null);
  const restored=load(s);
  assert.equal(restored.squad.ammo.active,false);
  toggleAmmo(restored);
  assert.deepEqual(magazine(restored,m),saved);
});

test("les binômes décalent leurs dernières salves et laissent la priorité à l’urgence",()=>{
  const s=team(2),[a,b]=s.squad.members,zone=getZone(world,s.zone),e=target(s);
  const ca=magazine(s,a),cb=magazine(s,b);
  ca.left=cb.left=1;
  assert.equal(fireTeams(s,zone).get(a),b);
  run(s,.5);
  assert.ok(ca.reload>0);
  assert.equal(cb.left,1);
  assert.equal(e.hp,9992);
  const saved=load(s);
  run(saved,2);
  assert.ok(saved.squad.ammo.clips.medic.reload>0);
  assert.ok(saved.squad.ammo.clips.marine.left>0);
  e.x=a.x+1.6;e.y=a.y;
  run(s,.05);
  assert.equal(e.hp,9988);
  assert.ok(cb.reload>0);
  assert.ok(b.cooldown<1);
  orderMember(world,s,b.id,"retreat");
  assert.equal(fireTeams(s,zone).size,0);
  orderMember(world,s,b.id,"group");
  const x=b.x;
  b.x+=10;
  assert.equal(fireTeams(s,zone).size,0);
  b.x=x;
  const wall={...zone,walls:[[999,448,4,.1]]};
  assert.equal(fireTeams(s,wall).size,0);
  b.hp=0;assert.equal(fireTeams(s,zone).size,0);
});

test("le ravitaillement exige deux secondes au dépôt et ne sert que les équipiers proches",()=>{
  const s=team(2),[a,b]=s.squad.members;
  const clip=magazine(s,a);
  assert.match(orderSupply(world,s),/Aucun/);
  clip.left=clip.spares=magazine(s,b).spares=0;
  b.x-=13;
  assert.match(orderSupply(world,s),/deux secondes/);
  run(s,1);
  const copy=load(s);
  assert.deepEqual(copy.squad.ammo,s.squad.ammo);
  copy.player.y+=16;run(copy,.25);
  assert.equal(copy.squad.ammo.remaining,0);
  assert.equal(magazine(copy,a).spares,0);
  run(s,1);
  assert.deepEqual(clip,{left:0,spares:3,reload:reloadTime(a)});
  assert.equal(magazine(s,b).spares,0);
  run(s,reloadTime(a));
  assert.deepEqual(clip,{left:6,spares:2,reload:0});
  orderSupply(world,s);
  assert.match(orderSupply(world,s),/annulé/);
  run(s,3);
  assert.equal(clip.spares,2);
});

test("les équipiers encore armés reforment un binôme et le dépôt joignable reste prioritaire",()=>{
  const s=team(3),[a,b,c]=s.squad.members;
  magazine(s,b).left=magazine(s,b).spares=0;
  const mates=fireTeams(s,getZone(world,s.zone));
  assert.equal(mates.get(a),c);
  assert.ok(!mates.has(b));
  b.x=s.player.x+9;
  assert.equal(supplyPoint(world,s).type,"apc");
  orderSupply(world,s);
  assert.equal(s.squad.ammo.source,"apc");
  s.vehicles.find(v=>v.kind==="apc").speed=4;
  b.x=s.player.x-1;
  run(s,.1);
  assert.equal(s.squad.ammo.remaining,0);
  assert.equal(supplyPoint(world,s).type,"pad");
});

test("le dépôt mobile exige un APC à l’arrêt, le transfert reprend à bord après chargement",()=>{
  const s=team(3),apc=s.vehicles.find(v=>v.kind==="apc"),[m]=s.squad.members;
  commandSquad(world,s,"follow");
  magazine(s,m).spares=1;
  s.seat=s.vehicles.indexOf(apc);squadVehicle(world,s);
  assert.equal(m.aboard,true);
  orderSupply(world,s);
  assert.equal(s.squad.ammo.source,"apc");
  const copy=load(run(s,.5));
  apc.speed=2;
  run(s,.2);
  assert.equal(s.squad.ammo.source,null);
  assert.equal(supplyPoint(world,s),null);
  assert.equal(magazine(s,m).spares,1);
  run(copy,1.5);
  assert.equal(magazine(copy,m).spares,3);
});

test("sauvegarde classique inchangée, stocks corrompus refusés, option conservée entre sorties",()=>{
  const old=beginWorld(world);
  assert.equal(load(old).squad.ammo,undefined);
  const s=team(6,startCareer(world)),a=s.squad.ammo;
  assert.deepEqual(load(s).squad.ammo,a);
  for(const change of [
    q=>q.ammo=null,q=>q.ammo.active="on",q=>q.ammo.clips.marine.left=7,
    q=>q.ammo.clips.medic.spares=4,q=>q.ammo.clips.scout.spares=.5,
    q=>q.ammo.clips.medic.left=0,q=>q.ammo.clips.scout.reload=1,
    q=>q.ammo.clips.pilot.reload=-2,q=>delete q.ammo.clips.pilot,
    q=>q.ammo.clips.extra={},q=>q.ammo.source="pad",q=>q.ammo.remaining=8,
    q=>q.ammo.clips.scout.typo=0
  ]){
    const copy=structuredClone(s);change(copy.squad);
    assert.equal(load(copy),null,String(change));
  }
  a.clips.medic.spares=1;
  s.hp=0;s.result="lost";
  const next=load(advanceCareer(world,load(s)));
  assert.equal(next.squad.ammo.active,true);
  assert.equal(next.squad.ammo.clips.medic.spares,3);
  assert.equal(next.squad.members.length,6);
  assert.equal(a.clips.medic.spares,1);
  next.squad.ammo.clips.medic.spares=1;
  assert.equal(load(next),null);
});
