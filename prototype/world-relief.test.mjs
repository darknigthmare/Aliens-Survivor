import test from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde,HORDE} from "./world-horde.mjs";
import {decodeWorld,encodeWorld,interact,nearbyAction,clearSight,blocked,stepWorld,
  beginWorld,nextGoal,boardOrLeave,flight} from "./world-engine.mjs";
import {startCareer,careerFinished,careerReport,careerReady,advanceCareer,canExtend,missionCount,writeCareer} from "./world-career.mjs";
import {TRANSFER,TRIAGE,stepConvoy,convoyCount,transferDuration,convoyPoints,reliefSummary} from "./world-relief.mjs";

const finish=s=>{for(let i=0;i<1200&&s.dropshipTransfer;i++)stepWorld(world,s,{},1/60)};
const load=s=>decodeWorld(encodeWorld(s),world);
const place=(actor,{x,y})=>Object.assign(actor,{x,y});
const step=(s,t)=>{for(let i=0;i<Math.round(60*t);i++)stepConvoy(s,1/60);};
// Ledger fixtures isolate invalid transitions. The route pilot plays the full
// campaign without forcing any positions, objectives, status or outcomes.
function third(){
  const s=startCareer(world);
  Object.assign(s.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
  Object.assign(s.career,{stage:2,sorties:2,safe:1,history:[0,1].map(stage=>
    ({stage,won:true,home:0,lost:0,rescued:1-stage}))});
  place(s.player,world.extraction);
  s.checked=[0];s.operations={phase:"complete",elapsed:world.operations.duration};
  s.result="complete";
  assert.ok(load(s));
  return s;
}
function fourth(){
  const s=advanceCareer(world,third(),true);
  assert.ok(load(s));
  return s;
}
function saved(n){
  const s=fourth();
  Object.assign(s.incident,{phase:"clear",powered:true,broken:true,sealed:true,extinguished:true,
    exposure:(3-n)*16,saved:n});
  place(s.player,world.extraction);
  assert.match(interact(world,s),/Extraction/);
  assert.ok(load(s));return s;
}
function fifth(n=3){
  const s=advanceCareer(world,saved(n));
  assert.ok(load(s));
  return s;
}
function ready(){
  const s=fifth();s.recovery.patient="safe";
  place(s.player,s.vehicles[0]);boardOrLeave(world,s);
  park(s,TRANSFER);return s;
}
function park(s,point){
  const v=s.vehicles[s.seat];v.speed=0;
  place(v,point);place(s.player,point);
}
test("L’ancien bilan reste terminal sans acceptation et le journal empêche le double déploiement",()=>{
  const s=third();
  for(const key of ["reliefVersion","morale","recovery","incident"])delete s[key];
  const text=encodeWorld(s),old=load(s);
  assert.equal(old.reliefVersion,139);
  assert.ok(canExtend(old)&&careerFinished(old));assert.equal(missionCount(old),3);
  assert.equal(advanceCareer(world,old),null);
  const a=advanceCareer(world,old,true),b=advanceCareer(world,old,true);
  assert.deepEqual(a,b);assert.equal(a.career.stage,3);
  assert.equal(missionCount(a),5);assert.equal(a.career.history.length,3);
  assert.equal(advanceCareer(world,a,true),null);
  let current=text;
  const store={getItem:()=>current,setItem:(_,v)=>{current=v;}};
  assert.equal(writeCareer(store,world,a,text),"saved");
  assert.equal(writeCareer(store,world,b,text),"changed");
  assert.equal(current,encodeWorld(a));
});

test("La plateforme reste verrouillée tant que la cabine ou le convoi est en attente",()=>{
  for(const s of [fourth(),fifth(),ready()]){
    if(s.seat!==-1)boardOrLeave(world,s);
    place(s.player,world.extraction);
    assert.ok(!careerReady(s));
    assert.notEqual(nearbyAction(world,s)?.type,"extract");
    s.result="complete";assert.equal(load(s),null);
  }
  assert.match(nextGoal(world,fifth()).label,/Power Loader/);
});

test("La cabine change le stock, le repos et le nombre de patients au prochain départ",()=>{
  for(const n of [1,2,3]){
    const s=saved(n);s.base.stock=0;
    s.morale.crew.marine.stress=90;
    const a=advanceCareer(world,s);
    assert.equal(a.base.stock,6+n);assert.equal(convoyCount(a),n+1);
    assert.ok(a.morale.crew.marine.stress<90);
    assert.equal(a.career.safe,1);
    assert.deepEqual(load(a).relief,a.relief);
  }
});

test("Le redéploiement réinitialise la mission sans effacer le bilan du monte-charge",()=>{
  let s=fifth(2);
  for(let n=0;n<8;n++){
    s.recovery.patient="safe";s.relief.phase="transit";s.relief.carrier="apc";
    s.hp=0;s.result="lost";
    assert.ok(load(s));assert.equal(advanceCareer(world,s,true),null);
    s=advanceCareer(world,s);assert.ok(load(s));
    assert.equal(s.career.stage,4);assert.equal(s.relief.rescued,2);
    assert.equal(s.recovery.patient,"waiting");
    assert.equal(s.relief.carrier,"");assert.equal(s.relief.phase,"awaiting");
  }
  assert.equal(s.career.history.length,6);
});

test("Immobiliser le transport sans treuil. Tout départ, changement de siège ou mouvement interrompt l’embarquement",()=>{
  const s=ready(),v=s.vehicles[s.seat];
  assert.deepEqual(convoyPoints(s),[TRANSFER,TRIAGE]);
  step(s,2);assert.ok(load(s));assert.ok(s.relief.elapsed>1.9);
  v.speed=.41;step(s,1);assert.equal(s.relief.elapsed,0);
  v.speed=0;s.recovery.tow="loader";step(s,4);assert.equal(s.relief.elapsed,0);
  s.recovery.tow=null;step(s,1);
  assert.equal(boardOrLeave(world,s),"À pied.");assert.equal(s.relief.elapsed,0);
  step(s,5);assert.equal(s.relief.phase,"awaiting");
  place(s.player,v);boardOrLeave(world,s);step(s,2.5);
  assert.equal(s.relief.phase,"transit");assert.deepEqual(convoyPoints(s),[TRIAGE]);
  assert.ok(load(s));
});

test("Les rescapés restent dans le transport choisi, même en cas de changement de véhicule",()=>{
  const s=ready();step(s,2.5);
  boardOrLeave(world,s);place(s.player,s.vehicles[1]);
  assert.match(boardOrLeave(world,s),/Cheyenne/);finish(s);
  assert.match(nextGoal(world,s).label,/APC/);
  park(s,TRIAGE);step(s,8);assert.equal(s.relief.phase,"transit");
  assert.equal(s.relief.elapsed,0);assert.ok(load(s));
});

test("Le Cheyenne doit se poser. Un nouveau décollage interrompt le transfert",()=>{
  const s=fifth();s.recovery.patient="safe";
  place(s.player,s.vehicles[1]);boardOrLeave(world,s);finish(s);
  flight(world,s);const v=s.vehicles[s.seat];
  assert.ok(v.airborne);
  park(s,{x:1024,y:442});step(s,3);assert.equal(s.relief.elapsed,0);
  assert.match(nextGoal(world,s).label,/Poser/);
  flight(world,s);assert.ok(!v.airborne);step(s,1);
  assert.ok(s.relief.elapsed>.9);
  flight(world,s);assert.equal(s.relief.elapsed,0);assert.ok(load(s));
});

test("La conduite brutale prolonge le transfert, Ilyas à bord réduit les secousses",()=>{
  const s=ready();step(s,2.5);
  const v=s.vehicles[s.seat];v.speed=28;
  step(s,1);assert.ok(Math.abs(s.relief.stability-84)<1e-6);
  Object.assign(s.squad.members[1],{recruited:true,aboard:true});
  step(s,1);assert.ok(Math.abs(s.relief.stability-76)<1e-6);
  assert.equal(transferDuration(s.relief),7);
  step(s,20);assert.equal(s.relief.stability,0);assert.equal(transferDuration(s.relief),10);
  park(s,TRIAGE);place(s.squad.members[1],TRIAGE);step(s,7);
  const copy=load(s);assert.ok(copy);assert.ok(!careerReady(copy));
  step(copy,3);assert.ok(careerReady(copy));assert.equal(copy.relief.stability,0);
});

test("Le dernier bilan confirme la livraison et se relit sans changer les compteurs",()=>{
  const s=ready();step(s,2.5);park(s,TRIAGE);step(s,4);
  const copy=load(s);assert.ok(copy);step(copy,1);
  assert.deepEqual(convoyPoints(copy),[]);assert.ok(careerReady(copy));
  boardOrLeave(world,copy);place(copy.player,world.extraction);
  assert.match(interact(world,copy),/Extraction/);
  const end=load(copy);
  assert.match(reliefSummary(end),/4 personnes transférées · APC · Stable/);
  assert.equal(advanceCareer(world,end,true),null);assert.equal(advanceCareer(world,end),null);
  assert.equal(careerReport(world,end).income,0);
  assert.equal(careerReport(world,end).next.history.length,5);
  assert.deepEqual(careerReport(world,end),careerReport(world,load(end)));
});

test("Une archive incomplète ou incohérente ne peut pas attribuer une évacuation",()=>{
  for(const bad of [
    s=>delete s.reliefVersion,s=>delete s.relief,s=>delete s.morale,
    s=>delete s.career.roster,s=>s.relief.carrier="loader",s=>s.relief.extra=1,
    s=>s.relief.rescued=0,s=>s.relief.rescued=4,s=>s.relief.rescued=1.5,
    s=>s.relief.phase="delivered",s=>s.relief.elapsed=2.5,s=>s.relief.stability=0,
    s=>{s.recovery.patient="waiting";s.relief.elapsed=1;},
    s=>{s.relief.phase="transit";s.relief.carrier="apc";s.relief.elapsed=1;}
  ]){
    const s=ready();bad(s);assert.equal(load(s),null,String(bad));
  }
  const ordinary=third();ordinary.relief=fourth().relief;
  assert.equal(load(ordinary),null);
});

test("La première élite met fin à l’accalmie réservée au départ solitaire",()=>{
  function speed(crew,elapsed,kind="warrior"){
    const s=beginWorld(hadleyHorde),p=s.player,h=s.horde;
    if(crew)interact(hadleyHorde,s);
    h.elapsed=elapsed;h.nextElite=360;h.cooldown=1;
    const e={id:h.nextId++,kind,zone:s.zone,x:p.x+10,y:p.y,hp:320,elite:kind==="elite"};
    h.enemies.push(e);const x=e.x;
    stepWorld(hadleyHorde,s,{},1/60);
    return Math.round((x-e.x)*6000)/100;
  }
  assert.equal(speed(false,0),2.9);
  assert.equal(speed(false,90),3.1);
  assert.equal(speed(true,0),3.3);
  assert.equal(speed(false,HORDE.eliteEvery),3.3);
  assert.equal(speed(false,0,"elite"),2.7);
});

test("Le cache de visibilité respecte les murs, y compris les limites des cellules et les diagonales",()=>{
  const zone={w:300,h:300,walls:Array.from({length:80},(_,i)=>[i*3,20+i*3,.5,4])};
  zone.walls.push([30,31,34,2],[96,96,.1,8]);
  const each=wall=>({...zone,walls:[wall]});
  for(let x=0;x<130;x+=4)for(let y=0;y<130;y+=7){
    const a={x,y},b={x:x+45,y:y+32};
    assert.equal(clearSight(zone,a,b),zone.walls.every(w=>clearSight(each(w),a,b)));
    assert.equal(blocked(zone,x,y,.5),zone.walls.some(w=>blocked(each(w),x,y,.5)));
  }
});
