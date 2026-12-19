import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {beginWorld,boardOrLeave,decodeWorld,encodeWorld,getZone,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {startCareer} from "./world-career.mjs";
import {mobilize} from "./world-specialists.mjs";
import {consumeField,observeField} from "./field-cues.mjs";
import {damageDefense,defenseAction,defenseBlocked,defenseIntegrity,defenseObstacles,
  defenseShields,defenseStatus,doorSealed,poweredDefense,restoreDefense,stepDefense} from "./world-defense.mjs";
import {defensePins,drawDefense,drawDefenseMap} from "./world-defense-art.mjs";

const surface=getZone(world,"lv426"),door=surface.portals[0];
const reload=(s,w=world)=>decodeWorld(encodeWorld(s),w);
const action=(s,id,w=world)=>defenseAction(w,s,id);
const inspect=(s,id)=>defenseStatus(world,s).actions.find(a=>a.id===id);
function stand(s,where){
  Object.assign(s.player,{x:where.x,y:where.y,heading:0});
  s.zone=where.zone??surface.id;
  if(!s.visited.includes(s.zone))s.visited.push(s.zone);
}
function site(s=beginWorld(world)){
  stand(s,{x:door.x,y:door.y-2.25});
  return s;
}
function setUp(s=site(),w=world){
  for(const id of ["barricade","generator","seal"])action(s,id,w);
  assert.deepEqual(s.defense.items.map(i=>i.kind),["barricade","generator","seal"]);
  return s;
}
function intruder(f,kind="warrior",side=1){
  return {x:f.x+(f.radius+.46)*side,y:f.y,zone:f.zone,hp:45,kind,heading:0,moving:false};
}

test("Défenses à Hadley uniquement, partie libre, horde et campagne avec stocks indépendants",()=>{
  for(const w of otherWorlds){
    const s=beginWorld(w);
    assert.equal(s.defense,undefined);
    assert.equal(defenseStatus(w,s),null);
    assert.equal(restoreDefense(w,{...s,defense:{materials:10,items:[]}}),false);
  }
  for(const [w,s] of [[world,beginWorld(world)],[hadleyHorde,beginWorld(hadleyHorde)],[world,startCareer(world)]]){
    assert.deepEqual(s.defense,{materials:10,items:[]});
    const before=structuredClone(s.base);
    setUp(site(s),w);
    assert.equal(s.defense.materials,1);
    assert.equal(defenseStatus(w,s).summary,"1 matériau · 3/6 installations");
    assert.deepEqual(reload(s,w).defense,s.defense);
    assert.deepEqual(s.base,before);
  }
});

test("La première pose évite le parc de véhicules et annonce le point de pose sans consommer d’avance",()=>{
  const s=beginWorld(world),before=structuredClone(s);
  assert.equal(inspect(s,"barricade").enabled,true);
  assert.match(inspect(s,"barricade").hint,/2,9 m/);
  assert.deepEqual(s,before);
  assert.match(action(s,"barricade"),/7 matériaux/);
  assert.equal(s.pack.noise,60);
  assert.equal(s.pack.trail.x,s.defense.items[0].x);
  assert.match(action(s,"generator"),/3 matériaux/);
  assert.equal(poweredDefense(s,s.defense.items[0]),true);
  assert.ok(reload(s));
});

test("Chaque accès de Hadley peut être rouvert à pied depuis l’autre face même avec un stock vide",()=>{
  let count=0;
  for(const z of world.zones)for(const p of z.portals){
    const s=beginWorld(world);stand(s,{...p,zone:z.id});
    s.defense.materials=2;
    assert.equal(inspect(s,"seal").enabled,true);
    action(s,"seal");
    assert.equal(s.defense.materials,0);
    assert.equal(doorSealed(s,z,p),true);
    assert.equal(nearbyAction(world,s).type,"unseal");
    assert.equal(inspect(s,"seal").enabled,false);
    const back=getZone(world,p.to).portals.find(q=>q.to===z.id&&q.x===p.exitX&&q.y===p.exitY);
    assert.ok(doorSealed(s,p.to,back));
    stand(s,{...back,zone:p.to});
    const t=reload(s);
    assert.equal(defenseObstacles(t,p.to)[0].id,s.defense.items[0].id);
    assert.match(interact(world,t),/rouverte/);
    assert.equal(t.zone,p.to);
    assert.equal(t.defense.items.length,0);
    assert.equal(nearbyAction(world,t).type,"portal");
    interact(world,t);
    assert.equal(t.zone,z.id);
    count++;
  }
  assert.ok(count>=50);
});

test("Le verrou partage son intégrité et son générateur avec l’autre face",()=>{
  const s=setUp(),lock=s.defense.items[2];
  stand(s,{zone:door.to,x:door.exitX,y:door.exitY});
  const [reverse]=defenseObstacles(s,s.zone);
  assert.ok(poweredDefense(s,reverse));
  assert.ok(defenseBlocked(s,s.zone,reverse.x,reverse.y,.32));
  s.enemies=[intruder(reverse,"elite")];
  stepDefense(world,s,.05);
  assert.equal(lock.hp,90-.75);
  assert.equal(action(s,"repair"),"Verrou · état rétabli · 0 matériau");
  assert.equal(lock.hp,90);
  damageDefense(s,lock.id,90);
  assert.equal(doorSealed(s,surface,door),false);
  assert.equal(nearbyAction(world,s).type,"portal");
});

test("L’IA ne traverse pas les panneaux, les alliés peuvent enjamber, les contacts détruisent le panneau",()=>{
  const s=site();
  action(s,"barricade");
  const [panel]=s.defense.items,e=intruder(panel);
  assert.ok(defenseBlocked(s,s.zone,panel.x,panel.y));
  assert.equal(defenseBlocked(s,"traffic",panel.x,panel.y),false);
  assert.ok(defenseShields(s,surface,e,s.player));
  assert.equal(defenseShields(s,surface,e,{x:e.x+2,y:e.y}),false);
  s.enemies=[e];
  for(let i=0;i<60;i++)stepWorld(world,s,{},1/60);
  assert.ok(e.x>=panel.x+panel.radius+.32);
  assert.ok(panel.hp<120);
  assert.equal(s.hp,100);
  s.enemies=[];
  for(let i=0;i<78;i++)stepWorld(world,s,{x:1,y:0},1/60);
  assert.ok(s.player.x>panel.x);
  s.enemies=[intruder(panel)];
  observeField(s);
  for(let i=0;i<7*60;i++)stepDefense(world,s,1/60);
  assert.equal(s.defense.items.length,0);
  assert.ok(consumeField(s).some(e=>e.id==="alarm"));
  assert.equal(defenseBlocked(s,s.zone,panel.x,panel.y),false);
  assert.equal(s.defense.materials,7);
});

test("L’assaut de la horde respecte les mêmes collisions et entame l’intégrité",()=>{
  const s=site(beginWorld(hadleyHorde));
  action(s,"barricade",hadleyHorde);
  const panel=s.defense.items[0],e={...intruder(panel),id:1};
  s.horde.nextSpawn=5;s.horde.cooldown=5;s.horde.enemies=[e];
  for(let i=0;i<40;i++)stepWorld(hadleyHorde,s,{},1/60);
  assert.ok(Math.hypot(e.x-panel.x,e.y-panel.y)>=panel.radius+.45-1e-8);
  assert.ok(panel.hp<120);
  assert.equal(s.hp,100);
});

test("Dégâts cumulés à 30 et 60 Hz, sans double comptage ni attaque à travers une paroi",()=>{
  for(const hz of [30,60]){
    const s=setUp(),[panel,gen]=s.defense.items;
    s.enemies=[intruder(panel)];
    s.pack.enemies=[intruder(panel,"hugger",-1)];
    const sep=[panel.x+1.6,panel.y-.5,.2,1];
    const isolated={...world,zones:[{...surface,walls:[...surface.walls,sep]}]};
    for(let i=0;i<hz;i++)stepDefense(isolated,s,1/hz);
    assert.ok(Math.abs(panel.hp-114)<1e-7);
    damageDefense(s,gen.id,gen.hp);
    assert.equal(poweredDefense(s,panel),false);
    for(let i=0;i<hz;i++)stepDefense(world,s,1/hz);
    assert.ok(Math.abs(panel.hp-84)<1e-7);
  }
});

test("Paz réduit le coût et Orin maintient l’alimentation près du groupe",()=>{
  const s=beginWorld(world);
  mobilize(world,s);site(s);
  const [, , ,engineer,synthetic]=s.squad.members;
  Object.assign(engineer,{x:door.x-4,y:door.y-1});
  Object.assign(synthetic,{x:door.x-4,y:door.y-2});
  assert.match(inspect(s,"barricade").label,/2$/);
  action(s,"barricade");
  const [i]=s.defense.items;
  assert.equal(i.cost,2);
  assert.ok(poweredDefense(s,i));
  assert.equal(poweredDefense(reload(s),i),true);
  engineer.hp=0;synthetic.hp=0;
  assert.match(inspect(s,"barricade").label,/3$/);
  assert.equal(poweredDefense(s,i),false);
  action(s,"recycle");
  assert.equal(s.defense.materials,9);
});

test("Réparation ciblée, recyclage partiel et refus sans dépense à vide",()=>{
  const s=setUp(),[panel,gen]=s.defense.items;
  assert.equal(inspect(s,"repair").enabled,false);
  damageDefense(s,gen.id,32);
  assert.equal(defenseIntegrity(gen),.6);
  action(s,"repair");
  assert.equal(gen.hp,80);
  assert.equal(s.defense.materials,0);
  damageDefense(s,panel.id,10);
  const snapshot=structuredClone(s);
  assert.match(action(s,"repair"),/insuffisants/);
  assert.match(action(s,"unknown"),/indisponible/);
  assert.deepEqual(s,snapshot);
  stand(s,gen);
  action(s,"recycle");
  assert.equal(s.defense.materials,2);
  assert.equal(s.defense.items.length,2);
  assert.equal(poweredDefense(s,panel),false);
  stand(s,panel);
  action(s,"repair");
  assert.equal(panel.hp,120);
  assert.ok(reload(s));
});

test("Six installations au maximum, suppression puis réemploi d’un identifiant libre",()=>{
  const s=site();
  s.defense.materials=30;
  for(let i=0;i<6;i++){
    stand(s,{x:1000+5*i,y:480});
    action(s,"barricade");
  }
  assert.equal(s.defense.items.length,6);
  assert.equal(inspect(s,"generator").enabled,false);
  stand(s,s.defense.items[2]);action(s,"recycle");
  action(s,"generator");
  assert.equal(s.defense.items.length,6);
  assert.equal(new Set(s.defense.items.map(i=>i.id)).size,6);
  assert.ok(reload(s));
});

test("À bord, pendant un choix de horde ou après le bilan, aucune intervention",()=>{
  const a=beginWorld(world);boardOrLeave(world,a);
  assert.ok(a.seat>=0);
  const b=beginWorld(hadleyHorde);b.horde.offers=["armor"];
  const c=setUp();c.result="lost";
  for(const s of [a,b,c]){
    const before=structuredClone(s);
    for(const entry of defenseStatus(world,s).actions){
      assert.equal(entry.enabled,false);
      action(s,entry.id);
    }
    assert.deepEqual(s,before);
  }
});

test("Migration v1.37 et refus d’états incompatibles, verrou inventé et doublons",()=>{
  const legacy=beginWorld(world);
  for(const k of ["defense","pack","bonds","commandVersion"])delete legacy[k];
  assert.deepEqual(reload(legacy).defense,{items:[],materials:10});
  const initial=setUp();
  for(const mutate of [
    d=>d.materials=-1,d=>d.materials=31,d=>d.materials=.5,d=>d.items.push(null),
    d=>d.items[0].cost=0,d=>d.items[0].radius=30,d=>d.items[0].zone="fury-coast",
    d=>d.items[0].hp=0,d=>d.items[1].hp=81,d=>d.items[1].flash=8,
    d=>d.items[1].id=d.items[0].id,d=>d.items[0].kind="constructor",
    d=>d.items[2].exitX++,d=>d.items[2].to="block-b",
    d=>Object.assign(d.items[0],{x:door.x,y:door.y}),
    d=>Object.assign(d.items[1],{x:d.items[0].x,y:d.items[0].y})
  ]){
    const s=structuredClone(initial);mutate(s.defense);
    assert.equal(restoreDefense(world,s),false);
    assert.equal(reload(s),null);
  }
  delete initial.defense;
  assert.equal(reload(initial),null);
});

test("Les symboles de terrain et du plan restent stables en mouvement réduit et sur la face opposée",()=>{
  const s=setUp(),before=structuredClone(s.defense);
  damageDefense(s,1,90);
  const records=[];
  const ctx=new Proxy({globalAlpha:1},{get(o,k){return o[k]??((...args)=>records.push([k,...args]));}});
  const view={x:1000,y:490,w:60,h:35,scale:18};
  drawDefense(ctx,world,s,surface,view,true);
  assert.ok(records.length);
  const still=records.splice(0);s.time+=1;
  drawDefense(ctx,world,s,surface,view,true);
  assert.deepEqual(records.splice(0),still);
  drawDefenseMap(ctx,world,s,surface,{ox:0,oy:0,scale:.1});
  assert.ok(records.splice(0).length);
  const pins=defensePins(s,surface,{ox:0,oy:0,scale:.1});
  assert.deepEqual(pins.map(p=>p.point.id),[1,2,3]);
  for(const a of pins)for(const b of pins)if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=14);
  drawDefenseMap(ctx,world,s,getZone(world,door.to),{ox:0,oy:0,scale:3});
  assert.ok(records.some(a=>a[0]==="translate"&&a[1]===door.exitX*3&&a[2]===door.exitY*3));
  assert.equal(s.defense.items[0].hp,30);
  assert.deepEqual(s.defense.items.slice(1),before.items.slice(1));
  assert.equal(records.filter(a=>a[0]==="save").length,records.filter(a=>a[0]==="restore").length);
});
