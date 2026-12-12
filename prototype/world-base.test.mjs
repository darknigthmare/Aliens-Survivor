import test from "node:test";
import assert from "node:assert/strict";
import {hadley as w} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {atBase,baseAction,baseOptions,newBase} from "./world-base.mjs";
import {startCareer,advanceCareer,careerReport,writeCareer} from "./world-career.mjs";
import {beginWorld,encodeWorld,decodeWorld,stepWorld,boardOrLeave,interact} from "./world-engine.mjs";
import {bondStatus} from "./world-specialists.mjs";
const fresh=()=>startCareer(w);
const load=(s,world=w)=>decodeWorld(encodeWorld(s),world);
const commit=(s,room,id)=>assert.ok(baseAction(w,s,room,id),room+" / "+id);
function old(s){
  for(const key of ["commandVersion","base","bonds","pack","defense"])delete s[key];
  return s;
}
function finish(s){
  Object.assign(s.civilians[0],{x:1021,y:434,state:"evacuated",heading:0});
  Object.assign(s.player,{x:w.extraction.x,y:w.extraction.y});
  assert.match(interact(w,s),/Extraction/);
  return s;
}

test("Migration des sauvegardes 1.37 sans changer l’historique ni offrir deux fois le stock",()=>{
  const past=old(advanceCareer(w,finish(fresh())));
  const s=load(past);
  assert.deepEqual(s.career,past.career);
  assert.equal(s.commandVersion,138);
  assert.deepEqual(s.base,newBase());
  commit(s,"ops","supply");
  const restored=load(load(s));
  assert.equal(restored.base.stock,10);
  assert.equal(restored.defense.materials,15);
  assert.equal(baseAction(w,restored,"ops","supply"),null);
  const remote=old(fresh());remote.player.x+=17;
  assert.ok(load(remote).base.deployed);
});

test("La base reste propre à la campagne, les anciens journaux libres et de survie restent valides",()=>{
  for(const world of [w,hadleyHorde,...otherWorlds]){
    const s=load(old(beginWorld(world)),world);
    assert.ok(s);
    assert.equal(s.base,undefined);
    assert.equal(baseAction(world,s,"ops","supply"),null);
    s.base=newBase();
    assert.equal(load(s,world),null);
  }
});

test("Rejet des soldes, améliorations, versions et soutiens incohérents",()=>{
  for(const mutate of [
    s=>delete s.commandVersion,s=>s.commandVersion=139,s=>delete s.base,s=>s.base=null,s=>s.base.cheat=0,
    s=>delete s.bonds,s=>delete s.defense,s=>delete s.pack,s=>s.base.stock=31,s=>s.base.stock=.5,s=>s.base.stock=-1,
    s=>s.base.rooms.clinic=0,s=>s.base.rooms.hangar=4,s=>s.base.rooms.secret=1,s=>s.base.rooms=null,
    s=>s.base.rested=1,s=>s.base.deployed="true",s=>s.base.prep="constructor",s=>s.base.tier=1,s=>s.base.used=true,
    s=>Object.assign(s.base,{prep:"supply",tier:1,used:false}),
    s=>Object.assign(s.base,{prep:"logistics",tier:2})
  ]){
    const s=fresh();mutate(s);
    assert.equal(load(s),null,mutate.toString());
  }
});

test("Niveaux et prix partagés, soutien unique au niveau choisi et refus sans dépense",()=>{
  const s=fresh();
  commit(s,"ops","upgrade");
  commit(s,"ops","supply");
  assert.equal(s.defense.materials,17);
  commit(s,"ops","upgrade");
  assert.equal(s.base.stock,0);
  assert.equal(load(s).base.tier,2);
  const before=encodeWorld(s);
  for(const [room,id] of [["ops","upgrade"],["ops","medevac"],["ops","logistics"],["clinic","upgrade"],["__proto__","supply"],["clinic","rest"]])
    assert.equal(baseAction(w,s,room,id),null);
  assert.equal(encodeWorld(s),before);
});

test("Communications en lecture seule loin de la plateforme, à bord et à la fin de la sortie",()=>{
  const s=fresh();
  assert.ok(atBase(w,s));
  boardOrLeave(w,s);assert.ok(s.seat>=0);
  assert.ok(baseOptions(w,s,"ops").every(o=>o.locked));
  boardOrLeave(w,s);
  for(let i=0;i<100;i++)stepWorld(w,s,{x:1},1/30);
  assert.ok(s.base.deployed);
  assert.equal(atBase(w,s),false);
  assert.equal(baseAction(w,s,"quarters","mobilize"),null);
  Object.assign(s.player,{x:w.start.x,y:w.start.y});
  assert.ok(atBase(w,s));
  assert.equal(baseAction(w,s,"ops","medevac"),null);
  commit(s,"quarters","rest");
  finish(s);
  assert.equal(baseAction(w,s,"clinic","upgrade"),null);
});

test("Dortoirs, quinze liens réciproques et un seul repos par sortie",()=>{
  const s=fresh();
  for(let i=0;i<3;i++)interact(w,s);
  commit(s,"quarters","mobilize");
  commit(s,"quarters","upgrade");
  commit(s,"quarters","rest");
  const next=load(s);
  assert.equal(next.base.stock,6);
  assert.equal(next.bonds.scores.length,15);
  assert.ok(next.bonds.scores.every(n=>n===20));
  assert.ok(next.squad.members.every(m=>bondStatus(next,m).active));
  assert.equal(baseAction(w,next,"quarters","rest"),null);
  assert.equal(baseAction(w,next,"quarters","mobilize"),null);
});

test("Secours automatique sur un joueur vivant, sans réarmement au rechargement",()=>{
  const s=fresh();commit(s,"ops","medevac");s.hp=46;
  stepWorld(w,s,{},1/60);
  assert.equal(s.hp,46);
  s.hp=45;stepWorld(w,s,{},1/60);
  assert.equal(s.hp,75);
  const next=load(s);next.hp=25;stepWorld(w,next,{},1/60);
  assert.equal(next.hp,25);
  const dead=fresh();commit(dead,"ops","medevac");
  dead.hp=0;dead.result="lost";stepWorld(w,dead,{},1/60);
  assert.equal(dead.hp,0);
});

test("Dépannage actif une seule fois sur le premier véhicule piloté en difficulté",()=>{
  const s=fresh();commit(s,"ops","logistics");
  s.vehicles[0].maintenance.fuel=10;s.vehicles[1].maintenance.fuel=15;
  stepWorld(w,s,{},1/60);assert.equal(s.base.used,false);
  boardOrLeave(w,s);assert.equal(s.seat,0);
  stepWorld(w,s,{},1/60);
  assert.equal(s.vehicles[0].maintenance.fuel,60);
  assert.equal(s.vehicles[1].maintenance.fuel,15);
  const restored=load(s);restored.vehicles[0].maintenance.fuel=10;
  stepWorld(w,restored,{},1/60);
  assert.equal(restored.vehicles[0].maintenance.fuel,10);
});

test("Les soins du groupe ne ressuscitent ni les équipiers à terre ni les disparus",()=>{
  const s=fresh();commit(s,"quarters","mobilize");
  const [paz,orin,vale]=s.squad.members.slice(3);
  paz.hp=19;orin.hp=0;vale.hp=41;s.hp=15;
  s.career.roster.engineer.injured=true;
  commit(s,"clinic","heal");
  assert.equal(s.base.stock,8);assert.equal(s.hp,100);
  assert.equal(paz.hp,paz.maxHp);assert.equal(vale.hp,vale.maxHp);assert.equal(orin.hp,0);
  assert.equal(s.career.roster.engineer.injured,false);
  const next=load(advanceCareer(w,finish(s)));
  assert.equal(next.career.roster.synthetic.lost,true);
  commit(next,"quarters","mobilize");
  next.hp=99;commit(next,"clinic","heal");
  assert.ok(next.career.roster.synthetic.lost);
  assert.equal(next.squad.members[4].recruited,false);
});

test("Relève automatique, débriefing idempotent et continuité du parc à six",()=>{
  const s=fresh();
  commit(s,"hangar","upgrade");commit(s,"clinic","upgrade");commit(s,"quarters","mobilize");
  s.vehicles[2].maintenance.fuel=5;
  commit(s,"hangar","repair");
  assert.equal(s.vehicles[2].maintenance.fuel,75);
  s.squad.members[3].hp=12;
  finish(s);
  const before=encodeWorld(s);
  assert.equal(careerReport(w,s).income,8);
  const next=load(advanceCareer(w,s));
  assert.equal(encodeWorld(s),before);
  assert.equal(next.base.stock,9);
  assert.equal(next.vehicles[2].maintenance.fuel,90);
  assert.equal(next.career.roster.engineer.injured,false);
  assert.deepEqual(next.base.rooms,s.base.rooms);
  assert.deepEqual(next.base,advanceCareer(w,s).base);
});

test("Échec sans attribution de stock, dépenses et pertes conservées, nouveau soutien possible",()=>{
  const s=fresh();
  commit(s,"quarters","mobilize");commit(s,"ops","supply");
  s.squad.members[5].hp=0;s.hp=0;s.result="lost";
  const next=load(advanceCareer(w,s));
  assert.equal(next.base.stock,10);
  assert.ok(next.career.roster.pilot.lost);
  assert.equal(next.defense.materials,10);
  assert.equal(next.base.prep,"");
  commit(next,"ops","medevac");
});

test("Une écriture concurrente ou invalide conserve le solde de la dernière sauvegarde",()=>{
  const s=fresh(),baseline=encodeWorld(s);
  const storage={raw:baseline,getItem(){return this.raw;},setItem(_,value){this.raw=value;}};
  const a=load(s),b=load(s);
  commit(a,"ops","supply");commit(b,"ops","upgrade");
  assert.equal(writeCareer(storage,w,a,baseline),"saved");
  assert.equal(writeCareer(storage,w,b,baseline),"changed");
  b.base.stock=-1;
  assert.equal(writeCareer(storage,w,b,storage.raw),"invalid");
  assert.equal(storage.raw,encodeWorld(a));
});
