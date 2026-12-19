import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {beginWorld,stepWorld,boardOrLeave,interact,decodeWorld,encodeWorld,getZone} from "./world-engine.mjs";
import {driverAction} from "./world-driver.mjs";
import {convoyAction,convoyGoal,convoyStatus,convoyPoints,convoyInput,escortTarget,SKYPORT,newConvoy} from "./world-convoy.mjs";
import {drawConvoyRoute,drawConvoyRouteMap} from "./world-convoy-art.mjs";
import {mobilize} from "./world-specialists.mjs";
import {runConvoy} from "../scripts/pilot_convoy_v141.mjs";

const load=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const action=(s,id,arg)=>convoyAction(w,s,id,arg);
const add=(s,x,y)=>action(s,"add",{x,y,zone:s.zone});
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
function tick(s,n=1,input={}){
  for(let i=0;i<n;++i)stepWorld(w,s,input,1/60);
}
function departure(points=[[1040,420],[1080,410]],speed="cruise"){
  const s=beginWorld(w);
  interact(w,s);boardOrLeave(w,s);
  for(const [x,y] of points)add(s,x,y);
  action(s,"speed",speed);action(s,"start","marine");
  assert.equal(s.convoy.mode,"auto");
  return s;
}

test("Journaux 1.40, restauration transparente sans lancer de déplacement et sans ajouter de convoi ailleurs",()=>{
  for(const world of [w,hadleyHorde,...otherWorlds]){
    const s=beginWorld(world);
    if(world===w)boardOrLeave(w,s);
    for(const key of ["responseVersion","medevac","works","convoy","colony"])delete s[key];
    const r=load(s,world);
    assert.ok(r,world.id);
    assert.deepEqual(r.convoy,newConvoy(world));assert.deepEqual(r.vehicles,s.vehicles);
    const input={forward:.6};
    assert.equal(convoyInput(world,r,input,1/30),input);
    if(otherWorlds.includes(world)){
      assert.equal(convoyStatus(world,r),null);
      r.convoy=newConvoy(w);assert.equal(load(r,world),null);
    }
  }
});

test("La reprise rejette les itinéraires tronqués, valeurs hors carte, faux pilotes et escortes impossibles",()=>{
  for(const mutate of [
    s=>delete s.convoy,s=>s.convoy=null,s=>s.convoy.mode="other",s=>s.convoy.index=2,s=>s.convoy.path=[],
    s=>s.convoy.path.at(-1).x=-1,s=>s.convoy.memberId="scout",s=>s.convoy.speed="max",
    s=>s.convoy.formation="constructor",s=>s.convoy.points.push(null),s=>s.convoy.elapsed=-2,
    s=>s.convoy.points[0].zone="traffic",s=>s.convoy.points[0].y=4000,
    s=>s.convoy.escort.heading=12,s=>s.convoy.escort.vy=50,s=>s.convoy.escort.state="docked",
    s=>s.convoy.points=Array(9).fill(s.convoy.points[0])
  ]){
    const s=departure();tick(s,90);mutate(s);
    assert.equal(load(s),null,mutate.toString());
  }
});

test("Carte à pied, huit étapes éditables, refus des murs et des autres secteurs",()=>{
  const s=beginWorld(w);
  assert.match(add(s,1020,518),/six mètres/);
  assert.match(action(s,"add",{x:45,y:10,zone:"traffic"}),/Hadley/);
  assert.match(add(s,NaN,445),/Hadley/);
  add(s,1040,420);assert.match(add(s,1042,419),/six mètres/);
  for(let i=1;i<8;i++)add(s,1040+10*i,420);
  assert.equal(convoyPoints(s).length,8);
  assert.equal(convoyPoints(s)[7].route,"convoy-8");
  assert.match(add(s,1130,420),/maximum/);
  assert.match(convoyGoal(w,s).label,/Embarquer/);
  assert.match(action(s,"start","marine"),/Montez/);
  action(s,"undo");assert.equal(load(s).convoy.points.length,7);
  action(s,"clear");assert.deepEqual(s.convoy,newConvoy(w));
});

for(const world of [w,hadleyHorde])test(world.id+" · trois étapes, arrêt, deux contournements, retour plateforme à 30 et 60 Hz",()=>{
  const results=[30,60].map(hz=>{
    const s=beginWorld(world);
    for(let i=0;i<3;i++)interact(world,s);
    mobilize(world,s);
    const result=runConvoy(world,s,hz);
    assert.equal(result.stops,3);assert.ok(result.detours>=2);assert.equal(result.checks,6);
    assert.equal(s.seat,-1);assert.equal(s.convoy.escort.state,"docked");
    assert.ok(result.metres>290&&result.flight>result.metres);
    return result;
  });
  assert.ok(Math.abs(results[0].seconds-results[1].seconds)<.2);
  assert.ok(Math.abs(results[0].metres-results[1].metres)<1);
});

test("L’équipier doit être embarqué et le départ attend la navette physique",()=>{
  const s=beginWorld(w);add(s,1080,410);
  boardOrLeave(w,s);assert.match(action(s,"start","marine"),/équipier/);
  boardOrLeave(w,s);Object.assign(s.player,{x:1002,y:447});interact(w,s);boardOrLeave(w,s);
  assert.match(action(s,"start","marine"),/Neri/);
  const e=s.convoy.escort,v=s.vehicles[0],x=v.x;
  assert.equal(e.state,"joining");tick(s,20);
  assert.ok(distance(e,SKYPORT)>0&&distance(e,SKYPORT)<2);
  assert.equal(v.x,x);
  tick(s,160);assert.ok(v.x>x+3);
  assert.equal(e.state,"close");
});

test("Une vraie reprise en mouvement conserve les commandes, les étapes et la position des deux véhicules",()=>{
  const a=departure();tick(a,168);
  const b=load(a);
  assert.equal(b.convoy.mode,"auto");
  assert.deepEqual(b.convoy,a.convoy);
  tick(a,650);tick(b,650);
  assert.equal(a.convoy.mode,"arrived");
  assert.deepEqual(a.convoy,b.convoy);
  assert.deepEqual(a.vehicles,b.vehicles);
  assert.equal(a.convoy.index,2);
  assert.equal(convoyGoal(w,a),null);
  assert.equal(load(b).convoy.mode,"arrived");
});

test("Après un changement de formation la navette rejoint physiquement le côté demandé",()=>{
  const s=departure();tick(s,900);
  const v=s.vehicles[0],e=s.convoy.escort;
  for(const formation of ["left","right","file"]){
    const before={...e};
    action(s,"formation",formation);
    assert.deepEqual(e,before);
    tick(s,240);
    assert.ok(distance(escortTarget(v,formation),e)<.12);
  }
  assert.ok(load(s));
});

test("Obstacle ajouté sur la route après le départ, recalcul sans choc aux trois vitesses",()=>{
  for(const [speed,limit] of [["slow",7],["cruise",13],["fast",20]]){
    const s=departure([[1120,445]],speed);
    tick(s,120);
    assert.equal(s.convoy.detours,0);
    Object.assign(s.vehicles[2],{x:1060,y:445});
    let peak=0;
    for(let i=0;i<1800&&s.convoy.mode==="auto";i++){
      tick(s);peak=Math.max(peak,s.vehicles[0].speed);
    }
    assert.equal(peak,limit);assert.ok(s.convoy.detours>0);
    assert.equal(s.convoy.mode,"arrived");assert.ok(load(s));
    assert.ok(s.vehicles[0].maintenance.steering>99);
  }
});

test("Une destination occupée bloque le départ, le recalcul fonctionne après dégagement",()=>{
  const s=beginWorld(w);interact(w,s);boardOrLeave(w,s);
  add(s,1060,445);Object.assign(s.vehicles[2],{x:1060,y:445});
  action(s,"start","marine");
  assert.equal(s.convoy.mode,"blocked");assert.ok(load(s));
  assert.equal(s.vehicles[0].speed,0);
  Object.assign(s.vehicles[2],{x:1060,y:460});
  action(s,"start","marine");tick(s,600);
  assert.equal(s.convoy.mode,"arrived");
});

test("La charge du chantier déborde du Power Loader, l’itinéraire la contourne et la piste fixe s’arrête avant le choc",()=>{
  for(const fixed of [false,true])for(const carrying of [false,true]){
    const s=beginWorld(w);
    interact(w,s);boardOrLeave(w,s);
    Object.assign(s.vehicles[2],{x:1047,y:fixed?448.1:451.5,heading:-Math.PI/2});
    if(carrying)Object.assign(s.works,{phase:"carry",method:"loader"});
    assert.ok(load(s));
    if(fixed)driverAction(w,s,"east","marine");
    else {add(s,1108,445);action(s,"start","marine");}
    tick(s,900);
    if(fixed)assert.equal(s.driver.mode,carrying?"blocked":"parked");
    else {
      assert.equal(s.convoy.mode,"arrived");
      assert.equal(s.convoy.detours,carrying?1:0);
    }
    assert.ok(load(s));
    assert.ok(s.vehicles[0].maintenance.steering>99);
  }
});

test("Le choix de niveau en Horde suspend simultanément l’APC et la navette",()=>{
  const s=beginWorld(hadleyHorde);
  interact(hadleyHorde,s);boardOrLeave(hadleyHorde,s);
  convoyAction(hadleyHorde,s,"add",{x:1080,y:410,zone:s.zone});
  convoyAction(hadleyHorde,s,"start","marine");
  for(let i=0;i<130;i++)stepWorld(hadleyHorde,s,{},1/60);
  assert.ok(s.vehicles[0].speed>0);
  s.horde.offers.push("pending");
  const before=encodeWorld(s);
  stepWorld(hadleyHorde,s,{brake:true},1/60);
  assert.match(convoyAction(hadleyHorde,s,"cancel"),/indisponible/);
  assert.equal(encodeWorld(s),before);
});

test("Reprise manuelle, freinage et annulation n’effacent pas un ordre avant la demande explicite",()=>{
  for(const input of [{forward:.3},{turn:-.5},{brake:true}]){
    const s=departure();tick(s,145);
    assert.match(add(s,1115,445),/Arrêtez/);
    tick(s,1,input);
    assert.equal(s.convoy.mode,"paused");assert.equal(s.convoy.points.length,2);
    action(s,"start","marine");assert.equal(s.convoy.mode,"auto");
    const last={...s.convoy.escort};
    action(s,"cancel");
    assert.equal(s.convoy.escort.state,"return");assert.equal(distance(last,s.convoy.escort),0);
    assert.deepEqual(s.convoy.points,[]);assert.ok(load(s));
    tick(s,420);assert.equal(s.convoy.escort.state,"docked");
  }
});

test("Un trajet libre et l’ancien service sur rail ne prennent pas simultanément le volant",()=>{
  const s=departure();
  driverAction(w,s,"transfer","marine");
  assert.equal(s.driver.mode,"auto");assert.equal(s.convoy.mode,"paused");
  action(s,"start","marine");
  assert.equal(s.convoy.mode,"auto");assert.equal(s.driver.mode,"manual");
  driverAction(w,s,"escort");
  assert.equal(s.convoy.mode,"paused");
  assert.match(action(s,"start","marine"),/rail/);
  driverAction(w,s,"east","marine");
  assert.ok(load(s));
  tick(s,900);assert.equal(s.driver.phase,"delivered");
});

test("Le joueur quitte le siège à l’arrêt, le pilote quitte son poste et la navette repart",()=>{
  const s=departure();tick(s,24);
  assert.match(boardOrLeave(w,s),/pied/);
  assert.equal(s.convoy.mode,"paused");
  assert.equal(s.convoy.escort.state,"return");
  assert.ok(load(s));tick(s,180);assert.equal(s.convoy.escort.state,"docked");
});

test("La carte numérote les étapes et le rendu de la navette reste sans incidence sur l’état",()=>{
  const s=departure(),z=getZone(w,s.zone),camera={x:962,y:380,w:220,h:150,scale:12};
  let depth=0;const badges=[];
  const ctx=new Proxy({save(){depth++;},restore(){depth--;},fillText(n){badges.push(n);}},
    {get:(target,key)=>target[key]??(()=>{})});
  tick(s,30);
  const before=encodeWorld(s);
  drawConvoyRoute(ctx,s,camera);
  drawConvoyRouteMap(ctx,s,z,{scale:3,ox:102,oy:49});
  assert.deepEqual(badges,["1","2","1","2"]);
  assert.equal(depth,0);assert.equal(encodeWorld(s),before);
});
