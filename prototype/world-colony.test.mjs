import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {beginWorld,decodeWorld,encodeWorld,getZone,interact,nearbyAction} from "./world-engine.mjs";
import {defenseAction} from "./world-defense.mjs";
import {DISPATCH,ISOLATOR,HOUSING,newColony,restoreColony,stepColony,inheritColony,
  colonyAction,colonyDoorClosed,colonyGoal,colonyStatus,colonyPoints,colonySaved} from "./world-colony.mjs";
import {drawColony} from "./world-colony-art.mjs";
import {runColony} from "../scripts/pilot_colony_v141.mjs";
import {runWorks} from "../scripts/pilot_works_v141.mjs";
import {runGrid} from "../scripts/pilot_grid_v140.mjs";

const load=(s,w=world)=>decodeWorld(encodeWorld(s),w);
const [A,B,D]=HOUSING;
// Positionnement limité aux cas isolés. Les parcours complets utilisent les
// commandes du jeu sans déplacer manuellement le joueur ni les habitants.
function at(s,p){
  if(!s.visited.includes(p.zone))s.visited.push(p.zone);
  s.zone=p.zone;Object.assign(s.player,{x:p.x,y:p.y});
}
function use(s,p,id){
  at(s,p);
  const action=nearbyAction(world,s);
  assert.equal(action?.type,"colony");assert.equal(action.id,id);
  interact(world,s);
}
function alert(){
  const s=beginWorld(world);
  use(s,DISPATCH,"start");return s;
}
function wait(s,seconds){
  for(let i=0;i<30*seconds;i++)stepColony(world,s,1/30);
}

for(const w of [world,hadleyHorde])for(const hz of [30,60]){
  test("Quartiers • "+w.id+" "+hz+" Hz, six habitants, trois liaisons et reprise à chaque interaction",()=>{
    const s=beginWorld(w);
    const result=runColony(w,s,hz,(world,s,id)=>{
      assert.deepEqual(load(s,world)?.colony,s.colony,id);
      if(id==="release0"){
        const g=colonyGoal(world,s);
        assert.equal(g.zone,A.zone);assert.equal(g.y,68);
      }
    });
    assert.equal(result.saved,6);
    assert.deepEqual(result.damage,[62,0,100]);
    assert.ok(result.visits.includes("care2"));
    assert.equal(s.zone,"lv426");
    assert.deepEqual(colonyPoints(s),[]);
    assert.equal(colonyStatus(s),null);
    assert.ok(s.colony.locks.every(v=>!v));
  });
}
test("Quartiers • travaux, réseau et effets cumulés en conditions de marche",()=>{
  for(const [works,grid,damage] of [[true,false,[62,0,62]],[false,true,[31,0,62]],[true,true,[31,0,30.5]]]){
    const s=beginWorld(world);
    if(works)runWorks(world,s,30);
    if(grid)runGrid(world,s,30);
    const result=runColony(world,s,30);
    assert.deepEqual(result.damage,damage);
    assert.ok(!result.visits.includes("care2"));
    assert.deepEqual(load(s)?.colony,s.colony);
  }
});
test("Quartiers • alerte uniquement volontaire sur les deux Hadley, migration v140",()=>{
  const s=beginWorld(world);
  assert.equal(colonyStatus(s),null);
  assert.equal(colonyAction(world,s,"start"),"");
  at(s,DISPATCH);wait(s,60);
  assert.deepEqual(s.colony,newColony(world));
  assert.equal(colonyGoal(world,s).route,"colony");
  const old=structuredClone(s);
  for(const k of ["responseVersion","colony","works","convoy","medevac"])delete old[k];
  assert.deepEqual(load(old)?.colony,s.colony);
  old.colony=s.colony;assert.equal(load(old),null);
  assert.equal(newColony({id:"elsewhere"}),undefined);
  assert.equal(restoreColony({id:"elsewhere"},s,false),false);
});
test("Quartiers • propagation A → poste → B et D → B, isolation et réouverture depuis chaque côté",()=>{
  const a=alert(),b=alert();
  use(b,ISOLATOR,"isolate");
  wait(a,1);wait(b,1);
  assert.equal(a.colony.post.heat,6);
  assert.equal(a.colony.blocks[1].pressure,94);
  assert.equal(a.colony.blocks[1].heat,0);
  wait(a,12);wait(b,12);
  assert.ok(a.colony.blocks[1].heat>=40&&a.colony.blocks[1].pressure<50);
  assert.equal(b.colony.post.heat,0);
  assert.deepEqual(b.colony.blocks[1],newColony(world).blocks[1]);
  const z=getZone(world,"post"),door=z.portals.find(p=>p.to===A.zone);
  assert.ok(colonyDoorClosed(b,z,door)&&colonyDoorClosed(b,A.zone,{to:z.id}));
  use(b,{zone:z.id,...door},"unlock0");
  assert.ok(!colonyDoorClosed(b,z,door)&&!colonyDoorClosed(b,A.zone,{to:z.id}));
  interact(world,b);assert.equal(b.zone,A.zone);
  wait(b,2);assert.ok(b.colony.post.heat>0);
});
test("Quartiers • une porte condamnée isole le réseau même sans fermeture générale",()=>{
  const s=alert();
  at(s,{zone:B.zone,x:55,y:36});
  defenseAction(world,s,"seal");
  assert.equal(s.defense.items.length,1);
  wait(s,5);assert.equal(s.colony.blocks[1].pressure,100);
  at(s,{zone:D.zone,x:3,y:28});
  defenseAction(world,s,"open");
  wait(s,1);assert.equal(s.colony.blocks[1].pressure,94);
});
test("Quartiers • asphyxie, aspiration et incendie blessent localement, issue fatale sauvegardable",()=>{
  const s=alert();
  at(s,{...D.source,x:D.source.x-2});
  stepColony(world,s,1/30);
  assert.ok(s.player.x>D.source.x-2);assert.equal(s.hp,96);
  assert.ok(colonyStatus(s).danger);
  at(s,A.source);stepColony(world,s,1/30);assert.equal(s.hp,96);
  s.hurt=0;stepColony(world,s,1/30);assert.equal(s.hp,89);
  s.hp=2;s.hurt=0;stepColony(world,s,1/30);
  assert.equal(s.result,"lost");assert.equal(load(s)?.result,"lost");
  const ended=structuredClone(s.colony);wait(s,10);assert.deepEqual(s.colony,ended);
});
test("Quartiers • soins requis et reprise de marche hors champ, accès condamné puis libéré",()=>{
  const s=alert();
  use(s,ISOLATOR,"isolate");wait(s,40);
  use(s,A.fan,"fan0");at(s,A.group);
  assert.equal(colonyAction(world,s,"release0"),"");wait(s,10);
  assert.equal(colonyAction(world,s,"release0"),"");
  use(s,A.group,"care0");use(s,A.group,"release0");
  const p=s.colony.blocks[0].people[0],x=p.x;
  wait(s,1);assert.ok(p.x<x&&p.moving);
  const next=beginWorld(world);
  inheritColony(world,s,next);
  assert.deepEqual(next.colony,s.colony);
  at(next,A.exit);defenseAction(world,next,"seal");
  at(next,DISPATCH);wait(next,15);
  assert.equal(colonySaved(next),0);
  assert.equal(colonyGoal(world,next).id,"cross");
  assert.equal(colonyPoints(next)[0].id,"sealed");
  assert.ok(load(next));
  at(next,A.exit);defenseAction(world,next,"open");
  wait(next,1);assert.equal(colonySaved(next),2);
  assert.equal(colonySaved(s),0);
});
test("Quartiers • refus de sauvegardes incohérentes et d’occupants déplacés",()=>{
  for(const mutate of [
    a=>a.phase="safe",a=>a.blocks.pop(),a=>a.locks[0]=true,a=>a.elapsed=1,
    a=>a.post.pressure=-1,a=>a.blocks[0].damage=.5,a=>a.blocks[2].damage=.25,
    a=>a.blocks[0].released=true,a=>a.blocks[1].treated=true,
    a=>a.blocks[1].people[1].x++,a=>a.blocks[0].people[0].leg=2,
    a=>a.extra=true,a=>a.blocks[0].people[0].via={x:-1,y:-1}
  ]){
    const s=alert();mutate(s.colony);
    assert.equal(load(s),null,String(mutate));
  }
});
test("Quartiers • rendu de l’air, du feu, des sas et des habitants sans mutation, mouvement réduit",()=>{
  const s=alert(),camera={x:0,y:0,w:120,h:80,scale:22};
  function draw(reduced){
    const calls=[];
    const ctx=new Proxy({measureText:t=>({width:t.length*6})},{get:(o,k)=>o[k]??((...args)=>{
      assert.ok(args.every(v=>typeof v!=="number"||Number.isFinite(v)));
      calls.push([k,...args]);
    })});
    drawColony(ctx,world,s,getZone(world,s.zone),camera,reduced);
    return calls;
  }
  assert.deepEqual(draw(false),[]);
  for(const room of [A,D]){
    at(s,room.group);
    const before=structuredClone(s.colony),still=draw(true),animated=draw(false);
    assert.ok(still.some(row=>row[1]==="GROUPE "+room.id));
    s.time+=.7;
    assert.deepEqual(draw(true),still);assert.notDeepEqual(draw(false),animated);
    assert.deepEqual(s.colony,before);
  }
});
