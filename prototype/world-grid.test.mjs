import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde,hordeNeeded,chooseHorde} from "./world-horde.mjs";
import {beginWorld,decodeWorld,encodeWorld,interact,nearbyAction,stepWorld} from "./world-engine.mjs";
import {startCareer} from "./world-career.mjs";
import {observeField,consumeField} from "./field-cues.mjs";
import {GRID,newGrid,gridGoal,gridReady,gridReserves,gridStatus,gridPoints,gridBlocked,gridCrosses,
  nearbyGrid,gridAction,gridFireRadius,gridLeakRadius,restoreGrid,inheritGrid,stepGrid} from "./world-grid.mjs";
import {drawGrid} from "./world-grid-art.mjs";
import {runGrid} from "../scripts/pilot_grid_v140.mjs";

const load=(s,w=world)=>decodeWorld(encodeWorld(s),w);
const at=(s,p)=>Object.assign(s.player,{x:p.x,y:p.y});
function wait(s,seconds,hz=60,w=world){
  for(let i=0;i<seconds*hz;i++)stepWorld(w,s,{},1/hz);
}
// Fixtures positionnées pour isoler les défauts. Les quatre tests du pilote
// utilisent les vraies commandes et la géométrie des deux sites.
function use(s,id,point,w=world){
  at(s,point);
  const action=nearbyAction(w,s);
  assert.equal(action?.type,"grid");
  assert.equal(action.id,id);
  return interact(w,s);
}
function alarm(w=world){
  const s=beginWorld(w);
  use(s,"start",GRID.main,w);
  return s;
}
function finish(s){
  const visited=[];
  for(let i=0;i<20&&!gridReady(s);i++){
    const goal=gridGoal(world,s);
    assert.ok(goal);
    use(s,goal.id,goal);visited.push(goal.id);
    assert.deepEqual(load(s)?.grid,s.grid);
  }
  assert.ok(gridReady(s));
  return visited;
}

for(const w of [world,hadleyHorde])for(const hz of [30,60]){
  test("Réseau • "+w.id+" à "+hz+" Hz par les commandes, trois relais et trois réserves",()=>{
    const s=beginWorld(w);
    observeField(s);
    runGrid(w,s,hz);
    assert.equal(s.hp,100);
    assert.ok(s.squad.members.every(m=>!m.recruited));
    assert.deepEqual(s.grid.cells.map(c=>c.circuit),[97,100,82]);
    assert.ok(s.grid.cells.every(c=>c.repaired&&c.pressure===100&&!c.heat));
    assert.equal(gridReserves(s),3);
    assert.ok(gridReady(load(s,w)));
    assert.deepEqual(gridPoints(s),[]);
    assert.equal(nearbyGrid(w,s),null);
    const cues=consumeField(s).filter(c=>c.id.startsWith("grid"));
    assert.deepEqual(cues.map(c=>c.id),["gridAlarm","gridReady"]);
  });
}

test("Réseau • diagnostic volontaire, missions précédentes, migration sans écraser un état",()=>{
  const s=beginWorld(world);
  assert.equal(gridStatus(s),null);
  at(s,GRID.cells[0].core);wait(s,1);
  assert.deepEqual(s.grid,newGrid(world));
  assert.equal(gridAction(world,s,"start"),"");
  assert.equal(gridGoal(world,s).route,"grid");
  const old=structuredClone(s);
  for(const key of ["frontierVersion","grid","stretcher","driver"])delete old[key];
  assert.deepEqual(load(old).grid,s.grid);
  old.grid=s.grid;
  assert.equal(load(old),null);
  const career=startCareer(world);
  at(career,GRID.main);
  assert.equal(nearbyGrid(world,career),null);
  assert.equal(gridGoal(world,career),null);
  career.grid=alarm().grid;
  assert.equal(load(career),null);
  assert.equal(newGrid({id:"elsewhere"}),undefined);
  assert.equal(restoreGrid({id:"elsewhere"},s,false),false);
});

test("Réseau • des fronts distincts traversent une liaison par seconde, les sas les isolent",()=>{
  const a=alarm(),b=alarm();
  for(const n of [0,1])use(b,"lock"+n,GRID.locks[n]);
  wait(a,1);wait(b,1);
  const [west,middle,east]=a.grid.cells;
  assert.equal(west.pressure,100);
  assert.equal(east.heat,0);
  assert.ok(middle.pressure<100&&middle.heat>0);
  wait(a,7);wait(b,7);
  assert.ok(west.pressure<100&&east.heat>=40&&middle.circuit<100);
  assert.equal(b.grid.cells[0].pressure,100);
  assert.equal(b.grid.cells[2].heat,0);
  assert.deepEqual(b.grid.cells[1],newGrid(world).cells[1]);
  assert.equal(gridGoal(world,b).id,"valve0");
  assert.ok(gridStatus(b).danger);
});

test("Réseau • la panne électrique se propage même après extinction, sauf si le lien est coupé",()=>{
  const a=alarm();
  use(a,"lock1",GRID.locks[1]);
  wait(a,6);
  use(a,"valve0",GRID.cells[0].valve);
  use(a,"valve1",GRID.cells[1].valve);
  const b=load(a),before=a.grid.cells[1].circuit;
  use(b,"lock0",GRID.locks[0]);
  wait(a,2);wait(b,2);
  assert.equal(a.grid.cells[1].heat,0);
  assert.equal(a.grid.cells[1].circuit,before-2);
  assert.equal(b.grid.cells[1].circuit,before);
});

test("Réseau • isolation physique, galerie accessible et dégagement de la brèche avant réparation",()=>{
  const s=alarm(),z=s.zone,room=GRID.cells[2];
  const a={x:1061,y:416},b={x:1067,y:416};
  assert.equal(gridCrosses(s,z,a,b),false);
  use(s,"lock0",GRID.locks[0]);
  assert.ok(gridCrosses(s,z,a,b));
  assert.ok(!gridCrosses(s,z,GRID.cells[0].valve,room.valve));
  assert.ok(gridBlocked(s,z,room.x,416));
  at(s,a);
  for(let n=0;n<40;n++)stepWorld(world,s,{x:1,sprint:true},1/60);
  assert.ok(s.player.x<1064);
  use(s,"valve2",room.valve);
  assert.equal(gridAction(world,s,"patch2"),"");
  at(s,room.relay);assert.equal(nearbyGrid(world,s),null);
  use(s,"break2",room.debris);
  assert.ok(!gridBlocked(s,z,room.x,416));
  assert.equal(load(s).grid.cells[2].breach,"open");
  use(s,"patch2",room.debris);
  at(s,room.relay);assert.equal(nearbyGrid(world,s),null);
  use(s,"lock1",GRID.locks[1]);
  use(s,"fix2",room.relay);
  assert.equal(load(s).grid.cells[2].breach,"patched");
  assert.ok(!gridReady(s));
});

test("Réseau • brûlure, aspiration, pause pendant un choix et décès sauvegardable",()=>{
  const s=alarm(),p=s.player;
  at(s,GRID.cells[0].core);
  stepWorld(world,s,{},1/60);
  assert.equal(s.hp,92);
  at(s,{x:1085,y:416});
  stepWorld(world,s,{},1/60);
  assert.ok(p.x>1085&&p.x<1086);
  assert.equal(s.hp,92);
  wait(s,1);
  assert.equal(s.hp,88);
  const h=alarm(hadleyHorde);
  h.horde.xp=hordeNeeded(1);
  stepWorld(hadleyHorde,h,{},1/60);
  const before=structuredClone(h.grid);
  at(h,GRID.cells[0].core);
  wait(h,1,60,hadleyHorde);
  assert.deepEqual(h.grid,before);assert.equal(h.hp,100);
  assert.ok(chooseHorde(h,0));
  h.hp=5;
  stepWorld(hadleyHorde,h,{},1/60);
  assert.equal(h.result,"lost");
  assert.equal(load(h,hadleyHorde).hp,0);
});

test("Réseau • après rupture complète, évacuation du point de rupture et dérivation des trois circuits",()=>{
  const s=alarm();
  observeField(s);
  wait(s,40,30);
  assert.equal(gridReserves(s),0);
  assert.ok(s.grid.cells.every(c=>c.breach==="jammed"));
  assert.equal(consumeField(s).filter(c=>c.id==="gridBreach").length,3);
  // Le joueur qui se trouvait au point de rupture peut regagner la galerie.
  at(s,GRID.cells[0].core);
  for(let n=0;n<25;n++)stepWorld(world,s,{y:1,sprint:true},1/60);
  assert.ok(s.player.y>417.5);
  const visited=finish(s);
  assert.equal(visited.filter(id=>id.startsWith("patch")).length,3);
  assert.equal(gridReserves(s),0);
  assert.equal(gridBlocked(s,s.zone,1064,410),false);
  assert.ok(s.grid.cells.every(c=>c.repaired));
});

test("Réseau • reprise de la propagation à la fraction de seconde, indépendance de la cadence",()=>{
  const a=alarm();
  wait(a,4.5,30);
  const b=load(a);
  assert.deepEqual(b.grid,a.grid);
  wait(a,7.5,30);wait(b,7.5,60);
  assert.deepEqual(a.grid,b.grid);
  const c=alarm();
  stepGrid(world,c,12);
  assert.deepEqual(c.grid,a.grid);
});

test("Réseau • après échec, défauts et réparations demeurent figés jusqu’au retour sur site",()=>{
  const s=alarm();
  use(s,"valve0",GRID.cells[0].valve);
  use(s,"lock0",GRID.locks[0]);
  use(s,"fix0",GRID.cells[0].relay);
  wait(s,8);
  const earlier=structuredClone(s.grid);
  // Fixtures de transmission. La simulation complète enchaîne les dix sorties.
  const next=beginWorld(world);
  next.career={stage:7};
  inheritGrid(world,s,next);
  assert.ok(restoreGrid(world,next,false));
  stepGrid(world,next,4);
  assert.deepEqual(next.grid,{...earlier,paused:true});
  at(next,GRID.main);stepGrid(world,next,1);
  assert.equal(next.grid.paused,false);
  assert.ok(next.grid.cells[2].circuit<earlier.cells[2].circuit);
  assert.deepEqual(next.grid.cells[0],earlier.cells[0]);
  assert.deepEqual(s.grid,earlier);
  use(s,"lock1",GRID.locks[1]);
  wait(s,32);
  finish(s);
  assert.equal(gridReserves(s),2);
  for(const stage of [8,9]){
    const later=beginWorld(world);
    later.career={stage};
    inheritGrid(world,s,later);
    assert.ok(restoreGrid(world,later,false));
    assert.equal(gridReserves(later),2);
    assert.equal(gridGoal(world,later),null);
    assert.equal(gridStatus(later),null);
    later.grid=newGrid(world);
    assert.equal(restoreGrid(world,later,false),false);
  }
});

test("Réseau • sauvegardes incohérentes, relance forcée et réparation de fortune falsifiée",()=>{
  const s=alarm();
  for(const edit of [
    g=>g.phase="stable",g=>g.phase="idle",g=>g.phase="hot",g=>g.paused=true,g=>g.elapsed=1,
    g=>g.cells.pop(),g=>g.cells[1]=null,g=>g.cells[1].heat=101,g=>g.cells[2].pressure=-1,
    g=>g.cells[2].breach="sound",g=>g.cells[0].circuit=.5,g=>g.cells[0].repaired=true,
    g=>g.cells[0].extra=0,g=>g.locks[0]=1,g=>g.locks.pop()
  ]){
    const t=structuredClone(s);edit(t.grid);
    assert.equal(load(t),null,String(edit));
  }
  finish(s);s.grid.cells[0].circuit=0;
  assert.equal(load(s),null);
  delete s.grid;
  assert.equal(load(s),null);
});

test("Réseau • emprises réelles, rendu réduit fixe et absence de dessin hors caméra",()=>{
  const s=alarm(),camera={x:1046,y:402,w:54,h:34,scale:14};
  const scene=(reduced,c=camera)=>{
    const ops=[];
    const ctx=new Proxy({measureText:text=>({width:text.length*6})},{
      get:(obj,key)=>obj[key]??((...args)=>ops.push([key,...args]))
    });
    const before=encodeWorld(s);
    drawGrid(ctx,s,c,reduced);
    assert.ok(ops.every(op=>op.every(v=>typeof v!=="number"||Number.isFinite(v))));
    assert.equal(encodeWorld(s),before);
    return ops;
  };
  const still=scene(true),full=scene(false);
  for(const radius of [gridFireRadius(s.grid.cells[0]),gridLeakRadius(s.grid.cells[2])])
    assert.ok(still.some(([id,x,y,r])=>id==="arc"&&r===radius));
  s.time+=1;
  assert.deepEqual(still,scene(true));
  assert.notDeepEqual(full,scene(false));
  assert.deepEqual(scene(false,{...camera,x:920}),[]);
});
