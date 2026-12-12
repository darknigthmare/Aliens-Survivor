import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {beginWorld,encodeWorld,decodeWorld,nextGoal,nearbyAction,interact,stepWorld} from "./world-engine.mjs";
import {commandSquad,nearbySquad,squadSummary} from "./world-squad.mjs";
import {CAREER_KEY,startCareer,advanceCareer,careerReady,careerReport,careerFinished,trainMember,writeCareer} from "./world-career.mjs";

const load=s=>decodeWorld(encodeWorld(s),w);
function team(){
  const s=startCareer(w);
  for(let i=0;i<3;i++)interact(w,s);
  return s;
}
function lose(s){
  s.hp=0;s.result="lost";return s;
}
// Positioned fixtures for the ledger. The full route uses only game controls
// in scripts/sim_career_v137.mjs.
function rally(s){
  Object.assign(s.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
  const {x,y}=w.extraction;
  Object.assign(s.player,{x,y});
  for(const [i,m] of s.squad.members.entries())if(m.recruited)Object.assign(m,{x:x+i+1,y});
  return s;
}
function finish(s){
  assert.equal(nearbyAction(w,s)?.type,"extract");
  interact(w,s);
  assert.equal(s.result,"complete");
  return load(s);
}

test("Le dossier de campagne est volontaire et indépendant des droits de la horde",()=>{
  assert.equal(beginWorld(w).career,undefined);
  assert.throws(()=>startCareer(hadleyHorde));
  const s=team();
  assert.equal(nextGoal(w,s).label,"Balise de Mina");
  assert.equal(advanceCareer(w,s),null);
  assert.equal(careerReport(w,s),null);
  assert.equal(trainMember(s,"marine","veteran"),false);
  assert.ok(!careerReady(s));
  Object.assign(s.player,{x:w.extraction.x,y:w.extraction.y});
  assert.notEqual(nearbyAction(w,s)?.type,"extract");
  assert.ok(load(s));
});

test("Relire un bilan ne double ni les gains ni les personnes sauvées",()=>{
  const terminal=finish(rally(team())),raw=encodeWorld(terminal);
  const a=careerReport(w,terminal),b=careerReport(w,load(terminal));
  assert.deepEqual(a,b);
  assert.equal(encodeWorld(terminal),raw);
  assert.equal(a.next.stage,1);assert.equal(a.next.kits,1);
  assert.deepEqual(a.team.map(m=>m.gain),[70,70,70]);
  const next=load(advanceCareer(w,terminal));
  assert.equal(next.civilians[0].state,"evacuated");
  assert.ok(!careerReady(next));
  assert.equal(next.career.safe,1);
  assert.equal(squadSummary(next).recruited,0);
  assert.ok(trainMember(next,"marine","veteran"));
  assert.ok(!trainMember(next,"marine","survivor"));
  assert.ok(trainMember(next,"scout","survivor"));
  assert.deepEqual(load(next).career,next.career);
});

test("Les équipiers au sol sont perdus, ceux hors de vue blessés, le groupe libre reste intact",()=>{
  const s=rally(team()),[m,h]=s.squad.members;
  m.hp=0;h.x+=12;
  assert.match(nearbyAction(w,s).label,/perte définitive/);
  const next=load(advanceCareer(w,finish(s)));
  const {marine,medic,scout}=next.career.roster;
  assert.equal(marine.lost,true);
  assert.equal(medic.injured,true);
  assert.equal(medic.xp,0);assert.equal(scout.xp,70);
  assert.equal(nearbySquad(w,next).member.id,"medic");
  commandSquad(w,next,"recruit");
  assert.equal(next.squad.members[1].hp,45);
  assert.ok(!trainMember(next,"marine","heal"));
  assert.ok(trainMember(next,"medic","heal"));
  assert.equal(next.squad.members[1].hp,75);assert.equal(next.career.kits,0);
  assert.ok(!trainMember(next,"medic","heal"));
  assert.ok(load(next));
  assert.equal(nearbySquad(w,beginWorld(w)).member.id,"marine");
});

test("Une défaite conserve les pertes, les blessures et les jauges sans faire avancer la campagne",()=>{
  const s=team();
  s.squad.members[2].hp=0;
  s.vehicles[0].maintenance.fuel=44;
  const next=load(advanceCareer(w,load(lose(s))));
  assert.equal(next.career.stage,0);
  assert.equal(next.career.roster.marine.injured,true);
  assert.equal(next.career.roster.scout.lost,true);
  assert.equal(next.vehicles[0].maintenance.fuel,44);
  assert.equal(next.career.kits,0);
  assert.ok(!trainMember(next,"marine","heal"));
  const atRest=load(advanceCareer(w,finish(rally(next))));
  assert.equal(atRest.career.roster.marine.injured,false);
  assert.equal(atRest.career.roster.scout.lost,true);
});

test("Les soins pris au quai ne deviennent pas des réserves de campagne",()=>{
  const s=rally(team());
  Object.assign(s.freight.crates[0],{x:w.freight.dock.x,y:w.freight.dock.y-1,state:"delivered"});
  const terminal=finish(s);
  assert.equal(careerReport(w,terminal).next.kits,1);
  terminal.freight.supplies=1;
  const next=advanceCareer(w,load(terminal));
  assert.equal(next.career.kits,2);
  assert.equal(next.career.roster.marine.xp,75);
});

test("La voie requiert à la fois un passage libre, une soute chargée et des pinces vides",()=>{
  const s=advanceCareer(w,finish(rally(team())));
  assert.equal(nextGoal(w,s).label,"Rejoindre le Power Loader");
  for(const c of s.freight.blockers)c.x+=10;
  assert.ok(!careerReady(s));
  const v=s.vehicles[0];
  Object.assign(s.freight.crates[0],{x:v.x,y:v.y,state:"apc"});
  s.freight.crates[1].state="held";
  assert.ok(!careerReady(s));
  s.freight.crates[1].state="waiting";
  assert.ok(careerReady(s));
  const last=load(advanceCareer(w,finish(rally(s))));
  assert.equal(last.career.stage,2);
  assert.deepEqual(nextGoal(w,last),w.operations.breaker);
  assert.ok(!careerReady(last));
  last.operations={phase:"complete",elapsed:w.operations.duration};last.checked=[0];
  const terminal=finish(rally(last));
  assert.ok(careerFinished(terminal));assert.ok(careerReport(w,terminal).finished);
  assert.equal(advanceCareer(w,terminal),null);
});

test("Le journal borne l’historique à six tentatives et préserve le registre des pertes",()=>{
  let s=team();s.squad.members[0].hp=0;
  for(let i=0;i<9;i++)s=load(advanceCareer(w,lose(s)));
  assert.equal(s.career.history.length,6);assert.equal(s.career.sorties,9);
  assert.equal(s.career.roster.marine.lost,true);
  assert.ok(load(advanceCareer(w,finish(rally(s)))));
});

test("Le décodage refuse les incohérences de progression ou de spécialité",()=>{
  const s=advanceCareer(w,finish(rally(team())));
  for(const mutate of [
    c=>c.stage++,c=>c.sorties++,c=>c.kits=-1,c=>c.safe=0,c=>c.roster=null,
    c=>c.roster.marine.xp=Infinity,c=>c.roster.medic.specialty="unknown",c=>c.roster.scout.lost=true,
    c=>c.history[0].home=4,c=>c.history[0].won=false,c=>c.history[0].rescued=2,
    c=>c.history=[null],c=>c.roster.medic.injured=1
  ]){
    const altered=structuredClone(s);
    mutate(altered.career);assert.equal(load(altered),null,mutate.toString());
  }
  s.result="complete";
  assert.equal(load(s),null);
});

test("Le dossier refuse une écriture périmée ou invalide sans écraser un autre onglet",()=>{
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const s=team();
  assert.equal(writeCareer(storage,w,s,null),"saved");
  const baseline=store.get(CAREER_KEY),a=decodeWorld(baseline,w),b=decodeWorld(baseline,w);
  stepWorld(w,a,{x:1},1/60);
  assert.equal(writeCareer(storage,w,a,baseline),"saved");
  assert.equal(writeCareer(storage,w,b,baseline),"changed");
  assert.equal(writeCareer(storage,w,beginWorld(w),store.get(CAREER_KEY)),"invalid");
  assert.equal(store.size,1);assert.equal(store.get(CAREER_KEY),encodeWorld(a));
  storage.setItem=()=>{throw Error("Quota");};
  assert.throws(()=>writeCareer(storage,w,b,store.get(CAREER_KEY)),/Quota/);
  assert.equal(store.get(CAREER_KEY),encodeWorld(a));
});
