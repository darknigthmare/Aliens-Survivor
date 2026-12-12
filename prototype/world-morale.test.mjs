import test from "node:test";
import assert from "node:assert/strict";
import {beginWorld,decodeWorld,encodeWorld,getZone,interact,stepWorld} from "./world-engine.mjs";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {startCareer,advanceCareer,careerReport} from "./world-career.mjs";
import {baseAction} from "./world-base.mjs";
import {commandSquad,stepSquad,orderMember,squadSummary} from "./world-squad.mjs";
import {mobilize} from "./world-specialists.mjs";
import {moraleState,moraleStatus,setStance,stepMorale} from "./world-morale.mjs";
import {incidentBlocked,INCIDENT} from "./world-incident.mjs";

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const reload=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const walk=(s,n,hz=60,world=w)=>{for(let i=0;i<n;i++)stepWorld(world,s,{},1/hz);};
function recruit(s=beginWorld(w),six=false,world=w){
  for(let i=0;i<3;i++)interact(world,s);
  if(six)mobilize(world,s);
  return s;
}
// Ces préparations isolent un contact, une perte ou une évacuation. Les
// parcours complets de horde rejouent les commandes sur le moteur intégré.
function pad(s){
  Object.assign(s.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
  Object.assign(s.player,{x:w.extraction.x,y:w.extraction.y});
  return s;
}

test("Les fiches du trio et des spécialistes reprennent les deux variantes de Hadley depuis la v1.38",()=>{
  for(const world of [w,hadleyHorde])for(const six of [false,true]){
    const s=recruit(beginWorld(world),six,world);
    for(const k of ["morale","incident","recovery","reliefVersion"])delete s[k];
    const copy=reload(s,world);
    assert.deepEqual(Object.keys(copy.morale.crew),copy.squad.members.map(m=>m.id));
    assert.deepEqual(copy.morale.crew.marine,{stress:0,morale:70});
    assert.equal(copy.morale.stance,"balanced");
    assert.deepEqual(copy.morale,reload(copy,world).morale);
  }
  for(const world of otherWorlds){
    const s=beginWorld(world);
    assert.equal(s.morale,undefined);
    s.morale=beginWorld(w).morale;
    assert.equal(reload(s,world),null);
  }
});

test("Rejet des jauges et secours incohérents. Aucun ordre en attente de niveau ou après la fin",()=>{
  const s=recruit();
  for(const corrupt of [
    t=>delete t.morale,t=>t.morale.elapsed=1,t=>t.morale.stance="toString",
    t=>t.morale.crew.marine.stress=-1,t=>t.morale.crew.medic.morale=100.1,
    t=>t.morale.crew.scout.stress=.7,t=>delete t.morale.crew.medic,
    t=>t.morale.crew.engineer={stress:0,morale:0},t=>t.morale.saved=["medic","medic"],
    t=>t.morale.saved=["missing"],t=>t.morale.rescue={helper:"marine",target:"marine",elapsed:0},
    t=>t.morale.rescue={helper:"marine",target:"scout",elapsed:0},
    t=>t.morale.rescue={helper:"marine",target:"scout",elapsed:1.5}
  ]){
    const altered=structuredClone(s);
    corrupt(altered);
    assert.equal(reload(altered),null,String(corrupt));
  }
  const h=beginWorld(hadleyHorde);
  h.horde.offers=["damage"];
  for(const [run,id] of [[h,"quiet"],[s,"toString"],[s,["quiet"]],[{...s,result:"lost"},"support"]]){
    setStance(run,id);
    assert.equal(run.morale.stance,"balanced");
  }
});

test("La pression augmente à découvert et retombe derrière une cloison, à 30 et 60 Hz",()=>{
  for(const hz of [30,60]){
    const s=beginWorld(w);
    interact(w,s);
    const [m,reserve]=s.squad.members;
    const contacts=[1,2,3].map(n=>({enemy:{x:m.x+n,y:m.y,hp:45}}));
    const z=getZone(w,s.zone),wall={...z,walls:[[m.x+.6,m.y-2,.1,4]]};
    for(let i=0;i<8*hz;i++)stepMorale(s,z,contacts,1/hz);
    assert.equal(moraleState(s,m),"strained");
    assert.equal(moraleStatus(s,m).stress,72);
    assert.equal(moraleStatus(s,reserve).stress,0);
    for(let i=0;i<10*hz;i++)stepMorale(s,wall,contacts,1/hz);
    assert.equal(moraleState(s,m),"steady");
    assert.equal(moraleStatus(s,m).stress,62);
    assert.deepEqual(reload(s).morale,s.morale);
  }
});

test("Les postures et le stress changent la portée effective. La synergie dépend du lien actif",()=>{
  function exercise(stance,stress,morale,score,range){
    const s=recruit(),[m,b,c]=s.squad.members;
    commandSquad(w,s,"hold");
    setStance(s,stance);
    b.cooldown=c.cooldown=.5;
    s.bonds.scores[0]=score;
    Object.assign(s.morale.crew.marine,{stress,morale});
    const e={zone:s.zone,x:m.x-range,y:m.y,kind:"warrior",hp:100};
    s.enemies.push(e);
    stepSquad(w,s,1/60);
    return {fired:e.hp<100,delay:m.cooldown,synergy:moraleStatus(s,m).synergy};
  }
  assert.ok(exercise("balanced",0,70,0,13).fired);
  assert.ok(!exercise("balanced",70,70,0,13).fired);
  assert.ok(!exercise("quiet",0,70,0,6).fired);
  assert.ok(exercise("quiet",0,70,0,4).fired);
  const a=exercise("balanced",0,85,0,4),b=exercise("balanced",0,85,20,4);
  assert.equal(a.synergy,false);
  assert.equal(b.synergy,true);
  assert.ok(b.delay<a.delay);
});

test("Entraide rapproche les secouristes et accélère leur disponibilité sans annuler Tenir",()=>{
  const s=recruit(beginWorld(w),true);
  const [m,medic,c,,orin]=s.squad.members;
  setStance(s,"support");
  c.x+=7;c.hp=0;
  m.hp=25;m.x-=7;
  orderMember(w,s,"marine","hold");
  orderMember(w,s,"synthetic","hold");
  const parked={...orin};
  walk(s,90);
  assert.equal(m.hp,33);
  assert.equal(c.hp,0);
  assert.equal(dist(orin,parked),0);
  orderMember(w,s,"synthetic","group");
  walk(s,120);
  assert.equal(c.hp,25);
  assert.ok(medic.aid<15&&orin.aid<35);
  assert.ok(moraleStatus(s,c).morale>70);
  assert.equal(reload(s).morale.stance,"support");
});

test("Une perte atteint davantage son partenaire. Le repos agit une fois, sans recréer la personne perdue",()=>{
  const s=pad(recruit(startCareer(w),true));
  const [m,b]=s.squad.members;
  setStance(s,"quiet");
  s.bonds.scores[0]=60;
  b.hp=0;
  interact(w,s);
  assert.equal(careerReport(w,s).log.lost,1);
  const before=encodeWorld(s),next=advanceCareer(w,s);
  assert.equal(encodeWorld(s),before);
  const [n,dead,c]=next.squad.members;
  assert.equal(moraleStatus(next,dead),null);
  assert.equal(next.morale.stance,"quiet");
  assert.ok(moraleStatus(next,n).grief);
  const f=moraleStatus(next,n);
  assert.ok(f.stress>moraleStatus(next,c).stress);
  assert.ok(f.morale<moraleStatus(next,c).morale);
  assert.ok(baseAction(w,next,"quarters","rest"));
  assert.equal(moraleStatus(next,n).grief,false);
  assert.equal(moraleStatus(next,n).stress,f.stress-10);
  assert.equal(moraleStatus(next,n).morale,f.morale+5);
  const copy=reload(next);
  assert.equal(baseAction(w,copy,"quarters","rest"),null);
  assert.deepEqual(copy.morale,next.morale);
  assert.equal(moraleStatus(s,m).grief,false);
});

test("Sous le feu, une chute inquiète les témoins. Le secours manuel rend ses 40 PV et apaise la victime",()=>{
  const s=recruit(),[m,b,c]=s.squad.members;
  commandSquad(w,s,"hold");
  m.hp=1;b.aid=18;c.x+=15;
  Object.assign(s.enemies[0],{x:m.x,y:m.y,zone:s.zone,hp:30});
  stepSquad(w,s,1/60);
  assert.equal(m.hp,0);
  assert.ok(moraleStatus(s,b).stress>moraleStatus(s,c).stress);
  const old=moraleStatus(s,m);
  interact(w,s);
  assert.equal(m.hp,40);
  assert.ok(moraleStatus(s,m).stress<old.stress);
  assert.ok(moraleStatus(s,m).morale>old.morale);
});

test("Retour de secours à pied à 29 m, reprise pendant le soin puis évacuation à trois ou six",()=>{
  for(const [hz,six,formation] of [[30,true,"file"],[30,false,"triangle"],[30,true,"triangle"],[60,false,"triangle"]]){
    const s=pad(recruit(startCareer(w),six));
    commandSquad(w,s,formation);
    const team=s.squad.members,target=team[1];
    // Isoler le secours de dernier recours quand celui d’Orin est indisponible.
    if(six)team[4].aid=36;
    Object.assign(target,{x:s.player.x+29,y:s.player.y,hp:0,aid:18});
    let prior=team.map(m=>({...m})),observed=false;
    for(let i=0;i<6*hz;i++){
      stepWorld(w,s,{},1/hz);
      for(const [j,m] of team.entries())assert.ok(dist(prior[j],m)<=9/hz+1e-8);
      prior=team.map(m=>({...m}));
      if(s.morale.rescue?.elapsed>.7){observed=true;break;}
    }
    assert.ok(observed);
    assert.equal(target.hp,0);
    const copy=reload(s);
    assert.deepEqual(copy.morale,s.morale);
    walk(copy,hz,hz);
    assert.equal(copy.squad.members[1].hp,20);
    assert.deepEqual(copy.morale.saved,[target.id]);
    walk(copy,6*hz,hz);
    for(const a of copy.squad.members){
      assert.ok(dist(a,copy.player)<2);
      assert.ok(copy.squad.members.every(b=>a===b||dist(a,b)>1));
    }
    interact(w,copy);
    assert.equal(squadSummary(copy).evacuated,six?6:3);
    assert.equal(careerReport(w,copy).log.lost,0);
    assert.equal(reload(copy).result,"complete");
  }
});

test("Secours limité à la sortie, sans détourner les gardes ni franchir les murs",()=>{
  const s=pad(recruit(startCareer(w))),[m,b,c]=s.squad.members;
  orderMember(w,s,c.id,"hold");
  const parked={...c};
  Object.assign(b,{x:s.player.x+14,y:s.player.y,hp:0,aid:18});
  const z=getZone(w,s.zone),wall={...w,zones:[{...z,walls:[[s.player.x+9,s.player.y-40,.1,80]]}]};
  for(let i=0;i<180;i++)stepSquad(wall,s,1/60);
  assert.equal(s.morale.rescue,null);
  assert.equal(b.hp,0);
  walk(s,150);
  assert.equal(s.morale.rescue.helper,m.id);
  orderMember(w,s,m.id,"hold");
  walk(s,60);
  assert.equal(s.morale.rescue,null);
  orderMember(w,s,m.id,"group");
  walk(s,300);
  assert.equal(b.hp,20);
  assert.equal(dist(c,parked),0);
  b.hp=0;
  walk(s,300);
  assert.equal(b.hp,0);
  assert.deepEqual(s.morale.saved,[b.id]);
  assert.equal(s.morale.rescue,null);
});

test("Un capot levé après l’ordre laisse ressortir l’équipier et suspend le point jusqu’au dégagement",()=>{
  const s=recruit(),[m,b]=s.squad.members,p=INCIDENT.cover;
  orderMember(w,s,m.id,"move",p);
  Object.assign(m,{x:p.x,y:p.y});
  s.incident.phase="crisis";
  orderMember(w,s,b.id,"move",p);
  assert.equal(b.task,undefined);
  assert.ok(reload(s));
  walk(s,60);
  assert.ok(!incidentBlocked(s,s.zone,m.x,m.y,.34));
  assert.equal(m.task.x,p.x);
  s.incident.broken=true;
  walk(s,60);
  assert.ok(dist(m,p)<.15);
  assert.ok(reload(s));
});
