import test from 'node:test';
import assert from 'node:assert/strict';
import {beginWorld,boardOrLeave,interact,flight,stepWorld,encodeWorld,decodeWorld,getZone,actor,blocked,cancelWorldDropshipTransfer} from './world-engine.mjs';
import {drawScene} from './world-render.mjs';
import {otherWorlds} from './world-sites.mjs';
import {hadley as world} from './world-hadley.mjs';
import {dropshipRampFoot,dropshipRampLoad,rampCargoForDrawing} from './world-dropship-ramp.mjs';
import {boardingFrame} from './world-boarding-art.mjs';
import {carryFreight,useFreight} from './world-freight.mjs';
import {transferPersonPose,placeDropshipTransferActors} from './world-dropship-transfer.mjs';
import {initialWarriorMotion} from './core.mjs';
import {stretcherAction} from './world-stretcher.mjs';

const tick=(s,seconds=.1,input={},w=world)=>{for(let i=0;i<Math.ceil(seconds*60);i++)stepWorld(w,s,input,1/60)};
const finish=(s,w=world)=>{for(let i=0;i<1200&&s.dropshipTransfer;i++)stepWorld(w,s,{},1/60);assert.equal(s.dropshipTransfer,undefined)};
const reload=(s,w=world)=>{const copy=decodeWorld(encodeWorld(s),w);assert.ok(copy);return copy};
function start(kind='boarding'){
  const s=beginWorld(world),v=s.vehicles[1],foot=dropshipRampFoot(v);Object.assign(s.player,foot);
  if(kind==='medical'){
    Object.assign(s.stretcher.sacha,foot);stretcherAction(world,s,'start','sacha');
    for(let i=0;i<600&&s.stretcher.phase!=='carry';i++)stepWorld(world,s,{},1/60);
    assert.equal(s.stretcher.phase,'carry');
  }
  if(kind==='freight'){
    const loader=s.vehicles[2];Object.assign(loader,{x:v.x-15,y:v.y,heading:0});s.seat=2;
    Object.assign(s.player,{x:loader.x,y:loader.y});s.freight.crates[0].state='held';carryFreight(loader,s.freight.crates[0]);
    assert.match(useFreight(world,s),/Transfert/);
  }else assert.match(boardOrLeave(world,s),/Embarquement/);
  assert.equal(s.dropshipTransfer.kind,kind);return s;
}

test('boarding has a resumable approach before the single seat commit; repeated actions cancel then restart',()=>{
  let s=start();assert.equal(s.seat,-1);tick(s,.9);
  const before=encodeWorld(s),tr=boardingFrame(s,{scale:14,x:0,y:0,w:60,h:40},true);
  assert.ok(tr.canonical&&tr.rampT>0&&tr.rampT<1);assert.equal(encodeWorld(s),before);
  s=reload(s);assert.equal(s.seat,-1);assert.ok(s.dropshipTransfer.elapsed>.8);
  assert.match(boardOrLeave(world,s),/annulé/);assert.equal(s.seat,-1);
  assert.match(boardOrLeave(world,s),/Embarquement/);finish(s);assert.equal(s.seat,1);reload(s);
  boardOrLeave(world,s);assert.equal(s.seat,1);assert.equal(s.dropshipTransfer.enter,false);
  const unbounded=JSON.parse(encodeWorld(s));unbounded.dropshipTransfer.ground.x=1e308;unbounded.dropshipTransfer.duration=18;
  assert.equal(decodeWorld(JSON.stringify(unbounded),world),null);
  tick(s,.8);s=reload(s);finish(s);assert.equal(s.seat,-1);reload(s);
});

test('E, V, F, a driving command and a newly blocked swept path cancel before ownership changes',()=>{
  for(const action of [s=>interact(world,s),s=>boardOrLeave(world,s),s=>flight(world,s),s=>tick(s,.05,{x:1}),s=>{s.vehicles[1].rampOpen=false;tick(s,.05)}]){
    const s=start();tick(s,.7);action(s);assert.equal(s.seat,-1);assert.equal(s.dropshipTransfer,undefined);assert.equal(s.vehicles[1].airborne,false);reload(s);
  }
  const s=start(),copy=structuredClone(world),zone=getZone(copy,s.zone),foot=dropshipRampFoot(s.vehicles[1]);
  zone.walls.push([foot.x+2,foot.y-.5,.5,1]);tick(s,.05,{},copy);assert.equal(s.dropshipTransfer,undefined);assert.equal(s.seat,-1);
});

test('freight stays on the loader until the inner threshold; cancellation, restoration and unloading retain one crate',()=>{
  let s=start('freight'),crate=s.freight.crates[0];tick(s,1);
  assert.equal(crate.state,'held');assert.equal(rampCargoForDrawing(s,crate),null);assert.equal(rampCargoForDrawing(s,crate,true),null);
  s=reload(s);crate=s.freight.crates[0];assert.ok(dropshipRampLoad(s.vehicles[1],s.time).canonical);
  useFreight(world,s);assert.equal(crate.state,'held');assert.equal(rampCargoForDrawing(s,crate),crate);
  useFreight(world,s);finish(s);assert.equal(crate.state,'dropship');assert.equal(s.seat,2);
  useFreight(world,s);assert.equal(crate.state,'dropship');tick(s,.8);s=reload(s);finish(s);
  assert.equal(s.freight.crates[0].state,'held');assert.equal(s.freight.crates.filter(c=>c.id==='A').length,1);reload(s);
});

test('one litter and patient keep their origin and handles through loading, and their carrier through unloading',()=>{
  let s=start('medical');tick(s,.9);assert.equal(s.seat,-1);assert.equal(s.stretcher.phase,'carry');assert.equal(s.medevac.carrier,'');
  s=reload(s);assert.equal(s.dropshipTransfer.litter.patient,'sacha');finish(s);
  assert.equal(s.seat,1);assert.equal(s.stretcher.phase,'aboard');assert.equal(s.medevac.carrier,'dropship');assert.deepEqual(s.stretcher.carriers,[]);
  interact(world,s);assert.equal(s.stretcher.phase,'aboard');assert.equal(s.medevac.carrier,'dropship');tick(s,.8);s=reload(s);
  assert.match(flight(world,s),/annulé/);assert.equal(s.stretcher.phase,'aboard');assert.equal(s.seat,1);
  interact(world,s);finish(s);assert.equal(s.seat,-1);assert.equal(s.medevac.carrier,'');assert.equal(s.stretcher.phase,'carry');assert.equal(s.stretcher.patient,'sacha');reload(s);
  const critical=start('medical');critical.stretcher.stability=21;critical.hurt=1;tick(critical,.15);
  assert.equal(critical.dropshipTransfer,undefined);assert.equal(critical.seat,-1);assert.equal(critical.stretcher.phase,'stabilize');assert.equal(critical.medevac.carrier,'');reload(critical);
});

test('pause leaves the exact saved phase intact; old saves load and malformed transfer states are rejected',()=>{
  const s=start();tick(s,.8);const saved=encodeWorld(s);
  for(let i=0;i<20;i++)boardingFrame(s,{scale:14,x:0,y:0,w:60,h:40},i%2===0);
  assert.equal(encodeWorld(s),saved);
  for(const edit of [t=>t.elapsed=-1,t=>t.elapsed=t.duration,t=>t.duration=1,t=>t.kind='unknown',t=>t.vehicle=2,t=>t.seat=1,t=>t.ground.x+=1,t=>t.bad=1,t=>t.litter={},t=>t.riders=[{group:'squad',id:'missing',x:0,y:0,heading:0}],t=>t.ground=null,t=>t.origin=null,t=>t.riders=[null],t=>t.player=null,t=>t.riders=null]){
    const bad=JSON.parse(saved);edit(bad.dropshipTransfer);assert.equal(decodeWorld(JSON.stringify(bad),world),null,String(edit));
  }
  const legacy=JSON.parse(saved);delete legacy.dropshipTransfer;delete legacy.vehicles[1].rampOpen;assert.ok(decodeWorld(JSON.stringify(legacy),world));
});


test('enemies hit the moving boarding actor; interruption cannot cross a newly closed route to the origin',()=>{
  let s=start();tick(s,2.5);
  const moving=actor(s),origin={...s.player};assert.ok(Math.hypot(moving.x-origin.x,moving.y-origin.y)>2);
  const e=s.enemies.find(e=>e.zone===s.zone);Object.assign(e,{x:moving.x-.4,y:moving.y,hp:45});e.motion=initialWarriorMotion(e,moving);Object.assign(e.motion,{phase:'windup',remaining:0});
  tick(s,.05);assert.ok(s.hp<100);assert.ok(s.dropshipTransfer);s=reload(s);
  const copy=structuredClone(world),zone=getZone(copy,s.zone),foot=dropshipRampFoot(s.vehicles[1]);
  zone.walls.push([foot.x-.2,foot.y-1,.4,2]);
  const answer=cancelWorldDropshipTransfer(copy,s);assert.match(answer,/Repli/);assert.equal(s.seat,-1);assert.equal(s.dropshipTransfer,undefined);
  assert.ok(!blocked(zone,s.player.x,s.player.y));assert.ok(s.player.x>foot.x+.6);reload(s,copy);
  const fatal=start();fatal.dropshipTransfer.elapsed=fatal.dropshipTransfer.duration-1/120;fatal.hp=9;
  const last=actor(fatal),enemy=fatal.enemies.find(e=>e.zone===fatal.zone);Object.assign(enemy,{x:last.x-.4,y:last.y,hp:45});
  enemy.motion=initialWarriorMotion(enemy,last);Object.assign(enemy.motion,{phase:'windup',remaining:0});
  tick(fatal,1/60);assert.equal(fatal.result,'lost');assert.equal(fatal.seat,-1);assert.equal(fatal.dropshipTransfer,undefined);reload(fatal);
});


test('boarding riders keep one origin record while contacts and healing use their progressive physical positions',()=>{
  const s=beginWorld(world),v=s.vehicles[1],foot=dropshipRampFoot(v);Object.assign(s.player,foot);
  const member=s.squad.members[0];Object.assign(member,{recruited:true,x:foot.x,y:foot.y+.4});
  const civilian=s.civilians[0];Object.assign(civilian,{state:'escorted',x:foot.x,y:foot.y+1});
  boardOrLeave(world,s);assert.equal(s.dropshipTransfer.riders.length,2);tick(s,2.4);
  for(const person of [member,civilian]){
    const at=transferPersonPose(s,person);assert.ok(Math.hypot(at.x-person.x,at.y-person.y)>2);
    const e=s.enemies.find(e=>e.zone===s.zone);Object.assign(e,{x:at.x-.4,y:at.y,hp:450});
    person.hurt=0;const before=person.hp;tick(s,.05);assert.ok(person.hp<before,person.id+' takes damage at the ramp');
    assert.equal(person.x,foot.x);assert.equal(person.aboard,false);
  }
  const medic=s.squad.members[1];Object.assign(medic,{recruited:true,x:foot.x+1,y:foot.y+2,task:{order:'hold'},aid:0});
  member.hp=50;for(const e of s.enemies)if(e.zone===s.zone)e.x+=40;
  tick(s,.05);assert.equal(member.hp,50,'a medic near the old origin cannot heal a distant moving passenger');
  reload(s);assert.equal(s.freight.crates.filter(c=>c.id==='A').length,1);
});


test('temporary projection restores origins in finally without overwriting an actual safe retreat',()=>{
  const s=start();tick(s,2.5);
  const copy=structuredClone(world),zone=getZone(copy,s.zone),foot=dropshipRampFoot(s.vehicles[1]);
  zone.walls.push([foot.x-.2,foot.y-1,.4,2]);
  const restore=placeDropshipTransferActors(s);let safe;
  try{cancelWorldDropshipTransfer(copy,s);safe={x:s.player.x,y:s.player.y}}
  finally{restore()}
  assert.deepEqual({x:s.player.x,y:s.player.y},safe);assert.ok(!blocked(zone,s.player.x,s.player.y));assert.equal(s.dropshipTransfer,undefined);reload(s,copy);
});


test('Planet 4 draws its real pending boarding transition without Hadley weather',()=>{
  const w=otherWorlds.find(w=>w.id==='planet4'),s=beginWorld(w),v=s.vehicles[0];Object.assign(s.player,dropshipRampFoot(v));
  boardOrLeave(w,s);assert.equal(s.dropshipTransfer?.kind,'boarding');tick(s,1.5,{},w);
  const sprite=id=>({id,complete:true,naturalWidth:512,naturalHeight:512});
  const marine={legs:Object.fromEntries(['idle',...Array.from({length:8},(_,i)=>'walk_'+i)].map(id=>[id,sprite(id)])),
    torso:Object.fromEntries(['unarmed','m41a','m41a_fire','m56','m56_fire','m240','m240_brace','service_pistol','service_pistol_fire','tracker_read','tracker_scan'].map(id=>[id,sprite(id)]))};
  let depth=0;const images=[],g=new Proxy({globalAlpha:1,measureText:t=>({width:t.length*7}),
    createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},
    {get(o,k){return o[k]??((...args)=>{if(k==='save')depth++;if(k==='restore')depth--;if(k==='drawImage')images.push(args[0].id);for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),k)})}});
  const before=encodeWorld(s);drawScene(g,640,390,w,s,{tiles:{},props:{},surfaces:{},vehicles:{transportViews:{dropship:{h00:sprite('hull')}}},creatures:{},marine},w.extraction);
  assert.ok(images.includes('unarmed'),'the ramp draws the unarmed boarding leader');assert.equal(depth,0);assert.equal(encodeWorld(s),before);
});


test('late squad and civilian arrivals do not invalidate saves or join a reserved transfer at commit',()=>{
  const s=beginWorld(world),v=s.vehicles[1],foot=dropshipRampFoot(v);Object.assign(s.player,foot);
  const member=s.squad.members[0];Object.assign(member,{recruited:true,x:v.x-17,y:v.y});
  const civilian=s.civilians[0];Object.assign(civilian,{state:'escorted',x:v.x-17,y:v.y+1});
  boardOrLeave(world,s);assert.deepEqual(s.dropshipTransfer.riders,[]);tick(s,.9);
  for(const p of [member,civilian])assert.ok(Math.hypot(p.x-v.x,p.y-v.y)<16,p.id+' reaches the boarding range');
  let copy=reload(s);finish(copy);assert.equal(copy.seat,1);
  for(const p of [copy.squad.members[0],copy.civilians[0]])assert.equal(p.aboard,false,'only reserved riders commit');
  boardOrLeave(world,copy);assert.equal(copy.dropshipTransfer.enter,false);tick(copy,.5);
  for(const p of [copy.squad.members[0],copy.civilians[0]])assert.equal(p.aboard,false,'late actors cannot auto-board during an exit transaction');
  reload(copy);finish(copy);assert.equal(copy.seat,-1);reload(copy);
});
