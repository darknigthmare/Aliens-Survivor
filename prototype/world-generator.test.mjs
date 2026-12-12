// BL-LORE-25 — générateur principal de la base de Hadley.
import {test} from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {beginWorld,blocked,getZone,encodeWorld,decodeWorld,stepWorld,interact,nearbyAction} from "./world-engine.mjs";
import {CAREER_KEY,startCareer,advanceCareer,writeCareer} from "./world-career.mjs";
import {atBase,baseAction} from "./world-base.mjs";
import {launchCampaign} from "./world-progression.mjs";
import {ENDING_SOURCES,endingFacts,endingUnlocked,endingTerminal,endingClosed,finalReview} from "./world-ending.mjs";
import {GENERATOR,newGenerator,generatorState,generatorDestroyed,restoreGenerator,inheritGenerator,stepGenerator,
  nearbyGenerator,generatorAction,generatorPercent,generatorStatus,generatorReadout,generatorBlocked,generatorLure,generatorImpact} from "./world-generator.mjs";
import {drawGenerator} from "./world-generator-art.mjs";
import {campaignReadout} from "./expedition-briefing.mjs";
import {fifthDebrief,frontierTour} from "../scripts/sim_frontier_v140.mjs";

const reload=s=>decodeWorld(encodeWorld(s),world);
const storage=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)};};
function career(){
  const s=startCareer(world);
  assert.ok(launchCampaign(s,"normal","colonial"));
  return s;
}
// Chef de détachement à pied, à deux mètres du générateur.
function beside(s){
  Object.assign(s.player,{x:GENERATOR.x+2,y:GENERATOR.y});
  return s;
}
const contact=(kind,dx=GENERATOR.radius+.3,id=1)=>({id,kind,zone:GENERATOR.zone,x:GENERATOR.x-dx,y:GENERATOR.y,hp:30,
  heading:0,moving:false,elite:kind==="elite"});

test("un générateur unique, fixe, sur un sol dégagé de la base, distinct des défenses posées",()=>{
  const zone=getZone(world,GENERATOR.zone);
  assert.ok(zone);
  assert.equal(blocked(zone,GENERATOR.x,GENERATOR.y,GENERATOR.radius+GENERATOR.reach),false);
  assert.equal(GENERATOR.zone,world.extraction.zone);
  const away=Math.hypot(GENERATOR.x-world.extraction.x,GENERATOR.y-world.extraction.y);
  assert.ok(away>4&&away<12,"près de la plateforme, sans la recouvrir");
  for(const v of world.vehicles)assert.ok(Math.hypot(v.x-GENERATOR.x,v.y-GENERATOR.y)>6);
  const s=career();
  assert.deepEqual(generatorState(s),{version:1,hp:GENERATOR.maxHp});
  assert.equal(generatorDestroyed(s),false);
  assert.equal(s.defense.items.length,0);
  assert.equal(generatorState(beginWorld(world)),null,"aucun générateur principal hors campagne");
  assert.equal(generatorReadout(s),"");assert.equal(campaignReadout(s),"");
  assert.equal(generatorStatus(s),"100 % · Intact");
});

test("les contacts à portée l'abîment ; hors de portée ou dans un autre secteur, rien",()=>{
  const s=career();
  s.horde.enemies.push(contact("warrior"));
  stepGenerator(world,s,.05);
  assert.ok(Math.abs(s.generator.hp-(GENERATOR.maxHp-GENERATOR.harm.warrior*.05))<1e-9);
  // Les trois gabarits s'additionnent.
  s.generator.hp=GENERATOR.maxHp;
  s.horde.enemies.push(contact("hugger",1,2),contact("elite",-1.5,3));
  stepGenerator(world,s,.05);
  const sum=GENERATOR.harm.warrior+GENERATOR.harm.hugger+GENERATOR.harm.elite;
  assert.ok(Math.abs(s.generator.hp-(GENERATOR.maxHp-sum*.05))<1e-9);
  // Hors de portée.
  const far=career();
  far.horde.enemies.push(contact("warrior",GENERATOR.radius+GENERATOR.reach+.1));
  stepGenerator(world,far,.05);
  assert.equal(far.generator.hp,GENERATOR.maxHp);
  // Contact mort, pas nul ou négatif, autre secteur.
  far.horde.enemies[0].x=GENERATOR.x-1;far.horde.enemies[0].hp=0;
  stepGenerator(world,far,.05);
  far.horde.enemies[0].hp=30;
  stepGenerator(world,far,0);stepGenerator(world,far,-1);stepGenerator(world,far,NaN);
  far.zone="operations";
  stepGenerator(world,far,.05);
  assert.equal(far.generator.hp,GENERATOR.maxHp);
  // Le pas est borné comme celui du moteur.
  far.zone=GENERATOR.zone;
  stepGenerator(world,far,10);
  assert.ok(Math.abs(far.generator.hp-(GENERATOR.maxHp-GENERATOR.harm.warrior*.05))<1e-9);
});

test("le moteur applique les dégâts pendant la sortie et la sauvegarde les garde",()=>{
  const s=beside(career());
  s.horde.enemies.push(contact("elite"));s.horde.nextId=2;
  stepWorld(world,s,{},1/60);
  assert.ok(s.generator.hp<GENERATOR.maxHp);
  const hp=s.generator.hp,again=reload(s);
  assert.ok(again);
  assert.equal(again.generator.hp,hp);
  assert.match(generatorReadout(again),/^Générateur principal · \d+ % · Endommagé$/);
  assert.equal(campaignReadout(again),generatorReadout(again));
});

test("réparation à pied : coût en stock, plafond, refus sans stock, rien à faire intact ou détruit",()=>{
  const s=beside(career());
  assert.equal(nearbyGenerator(world,s),null,"intact : aucune interaction");
  s.generator={version:1,hp:100};
  const action=nearbyAction(world,s);
  assert.equal(action.type,"generator");
  assert.match(action.label,/Réparer le générateur principal/);
  const stock=s.base.stock;
  assert.match(interact(world,s),/Générateur principal · \d+ %/);
  assert.equal(s.generator.hp,100+GENERATOR.repair.points);
  assert.equal(s.base.stock,stock-GENERATOR.repair.cost);
  assert.ok(reload(s));
  // Plafond.
  s.generator.hp=GENERATOR.maxHp-10;
  generatorAction(world,s);
  assert.equal(s.generator.hp,GENERATOR.maxHp);
  assert.equal(nearbyGenerator(world,s),null);
  // Sans stock : refus, rien ne change.
  s.generator.hp=100;s.base.stock=GENERATOR.repair.cost-1;
  assert.match(generatorAction(world,s),/insuffisant/);
  assert.equal(s.generator.hp,100);assert.equal(s.base.stock,GENERATOR.repair.cost-1);
  // Trop loin, ou sortie terminée.
  s.base.stock=10;s.player.x+=20;
  assert.notEqual(nearbyAction(world,s)?.type,"generator");
  s.player.x-=20;s.result="lost";
  assert.equal(generatorAction(world,s),"");
  assert.equal(s.generator.hp,100);
  // Détruit : il ne revient pas.
  s.result="playing";s.generator.hp=0;
  assert.equal(nearbyGenerator(world,s),null);
  assert.equal(generatorAction(world,s),"");
  assert.equal(s.generator.hp,0);assert.equal(s.base.stock,10);
  assert.equal(generatorStatus(s),"Détruit · irréparable");
  assert.equal(generatorPercent(s),0);
  s.generator.hp=.01;assert.equal(generatorPercent(s),1,"blessé, jamais 0 %");
});

test("détruit, il débloque le terminal par la condition « base » et reste détruit",()=>{
  assert.match(ENDING_SOURCES.base,/generator/);
  const s=beside(career());
  s.generator={version:1,hp:.05};
  s.horde.enemies.push(contact("elite"));s.horde.nextId=2;
  assert.equal(endingFacts(s).base,false);
  assert.equal(endingTerminal(s,true).visible,false);
  for(let i=0;i<3&&s.generator.hp;i++)stepWorld(world,s,{},1/60);
  assert.equal(s.generator.hp,0);
  assert.equal(generatorDestroyed(s),true);
  assert.equal(endingFacts(s).base,true);
  assert.equal(endingUnlocked(s),"base");
  assert.deepEqual(s.ending,{version:1,unlocked:"base",closed:null});
  const t=endingTerminal(s,true);
  assert.ok(t.visible&&!t.closed);assert.equal(t.cause,"base");assert.equal(t.reason,"Générateur principal détruit");
  // Les pas suivants ne le relèvent pas ; la sauvegarde non plus.
  for(let i=0;i<30;i++)stepWorld(world,s,{},1/60);
  assert.equal(s.generator.hp,0);
  const again=reload(s);
  assert.ok(again);assert.equal(again.generator.hp,0);assert.equal(endingUnlocked(again),"base");
});

test("sauvegarde avant et après le déclenchement du terminal par la chute de la base",()=>{
  const s=career();
  assert.ok(atBase(world,s));
  const store=storage(),before=encodeWorld(s);
  store.setItem(CAREER_KEY,before);
  assert.ok(decodeWorld(before,world));
  assert.equal(baseAction(world,structuredClone(s),"ops","ending"),null,"générateur debout : terminal verrouillé");
  const next=structuredClone(s);
  next.generator={version:1,hp:0};
  stepWorld(world,next,{},1/60);
  assert.equal(next.ending?.unlocked,"base");
  assert.match(baseAction(world,next,"ops","ending"),/close/);
  assert.equal(writeCareer(store,world,next,before),"saved");
  const after=store.getItem(CAREER_KEY);
  assert.notEqual(after,before);
  const closed=decodeWorld(after,world);
  assert.ok(closed);assert.ok(endingClosed(closed));
  assert.equal(closed.ending.closed.cause,"base");
  assert.equal(finalReview(closed).cause,"Générateur principal détruit");
  assert.equal(encodeWorld(closed),after);
});

test("migration : une sauvegarde ancienne se charge avec un générateur intact ; un état fabriqué est refusé",()=>{
  const s=career();
  for(let i=0;i<10;i++)stepWorld(world,s,{},1/60);
  const raw=JSON.parse(encodeWorld(s));
  assert.deepEqual(raw.generator,newGenerator());
  delete raw.generator;
  const old=decodeWorld(JSON.stringify(raw),world);
  assert.ok(old);
  assert.deepEqual(old.generator,newGenerator());
  assert.equal(endingFacts(old).base,false);
  // Une campagne jamais simulée n'a pas encore le champ : même lecture.
  const fresh=startCareer(world);
  assert.ok(!Object.hasOwn(fresh,"generator"));
  assert.deepEqual(reload(fresh).generator,newGenerator());
  const patches=[
    g=>{g.version=2;},g=>{g.hp=-1;},g=>{g.hp=GENERATOR.maxHp+1;},g=>{g.hp="600";},g=>{g.hp=null;},
    g=>{g.extra=1;},g=>{delete g.hp;}
  ];
  for(const [i,patch] of patches.entries()){
    const broken=structuredClone(raw);broken.generator=newGenerator();patch(broken.generator);
    assert.equal(decodeWorld(JSON.stringify(broken),world),null,"altération "+i);
  }
  for(const value of [null,[],7]){
    const broken={...structuredClone(raw),generator:value};
    assert.equal(decodeWorld(JSON.stringify(broken),world),null);
  }
  // Un terminal débloqué par la base exige un générateur réellement détruit.
  const forged={...structuredClone(raw),generator:newGenerator(),ending:{version:1,unlocked:"base",closed:null}};
  assert.equal(decodeWorld(JSON.stringify(forged),world),null);
  forged.generator.hp=0;
  assert.ok(decodeWorld(JSON.stringify(forged),world));
  // Hors campagne, le champ n'est pas admis.
  for(const site of [world,hadleyHorde]){
    const free=JSON.parse(encodeWorld(beginWorld(site)));
    assert.ok(decodeWorld(JSON.stringify(free),site));
    free.generator=newGenerator();
    assert.equal(decodeWorld(JSON.stringify(free),site),null);
    assert.equal(restoreGenerator(site,free),false);
  }
});

test("les points de vie passent d'une sortie à la suivante ; un parcours scripté le laisse debout",()=>{
  const {terminal}=fifthDebrief(30);
  assert.ok(terminal.generator.hp>0,"cinq sorties scriptées");
  const worn=decodeWorld(encodeWorld(terminal),world);
  worn.generator.hp=240;
  const next=advanceCareer(world,worn,"frontier");
  assert.ok(next);
  assert.deepEqual(next.generator,{version:1,hp:240});
  assert.notEqual(next.generator,worn.generator);
  assert.ok(reload(next));
  const copy={};
  inheritGenerator({career:{}},copy);
  assert.deepEqual(copy.generator,newGenerator());
  // Détruit, il le reste à la sortie suivante.
  worn.generator.hp=0;
  assert.equal(advanceCareer(world,worn,"frontier").generator.hp,0);
  let last=null;
  frontierTour(30,terminal,{observe(_,s){last=s;assert.ok(s.generator.hp>0);assert.ok(!Object.hasOwn(s,"ending")||s.ending.unlocked!=="base");}});
  assert.ok(last);
  assert.equal(endingFacts(last).base,false);
});

test("dessin : formes simples, coupé hors champ, figé en animation réduite",()=>{
  const calls=[];
  const ctx=new Proxy({},{
    get:(o,k)=>k in o?o[k]:k==="measureText"?()=>({width:80}):(...a)=>{calls.push([k,...a]);},
    set:(o,k,v)=>{o[k]=v;return true;}
  });
  const s=career(),camera={x:GENERATOR.x-20,y:GENERATOR.y-12,w:40,h:24,scale:20};
  drawGenerator(ctx,s,camera,false);
  const text=()=>calls.filter(c=>c[0]==="fillText").map(c=>c[1]);
  assert.deepEqual(text(),["GÉNÉRATEUR · 100 %"]);
  assert.equal(calls.filter(c=>c[0]==="save").length,calls.filter(c=>c[0]==="restore").length);
  assert.ok(!calls.some(c=>c[0]==="drawImage"),"aucune image : formes tracées");
  calls.length=0;s.generator={version:1,hp:0};
  drawGenerator(ctx,s,camera,true);
  assert.deepEqual(text(),["GÉNÉRATEUR · DÉTRUIT"]);
  // Animation réduite : deux instants donnent le même tracé.
  s.generator.hp=300;
  calls.length=0;s.time=1;drawGenerator(ctx,s,camera,true);const a=JSON.stringify(calls);
  calls.length=0;s.time=2.3;drawGenerator(ctx,s,camera,true);
  assert.equal(JSON.stringify(calls),a);
  // Hors champ, autre secteur, hors campagne : rien.
  calls.length=0;
  drawGenerator(ctx,s,{...camera,x:camera.x+500},false);
  s.zone="operations";drawGenerator(ctx,s,camera,false);
  drawGenerator(ctx,beginWorld(world),camera,false);
  assert.equal(calls.length,0);
});

test("obstacle solide : on ne le traverse pas, mais on peut toujours s'en dégager (BL-LORE-28)",()=>{
  const s=career(),zone=getZone(world,GENERATOR.zone),r=.32;
  assert.equal(generatorBlocked(s,zone,GENERATOR.x,GENERATOR.y,r),true);
  assert.equal(generatorBlocked(s,zone,GENERATOR.x+GENERATOR.radius+r+.01,GENERATOR.y,r),false);
  assert.equal(generatorBlocked(beginWorld(world),zone,GENERATOR.x,GENERATOR.y,r),false,"hors campagne, aucun obstacle");
  assert.equal(generatorBlocked(s,{id:"ailleurs"},GENERATOR.x,GENERATOR.y,r),false);
  // Un corps déjà dans l'emprise peut reculer, pas avancer.
  const inside={x:GENERATOR.x+.5,y:GENERATOR.y};
  assert.equal(generatorBlocked(s,zone,GENERATOR.x+.8,GENERATOR.y,r,inside),false);
  assert.equal(generatorBlocked(s,zone,GENERATOR.x+.2,GENERATOR.y,r,inside),true);
  // En jeu : le chef de détachement marche vers le centre et s'arrête au bord, debout ou détruit.
  for(const hp of [GENERATOR.maxHp,0]){
    const walk=career();
    walk.horde.nextSpawn=1e6;walk.generator={version:1,hp};
    Object.assign(walk.player,{x:GENERATOR.x+4,y:GENERATOR.y});
    for(let i=0;i<120;i++)stepWorld(world,walk,{x:-1,y:0},1/30);
    const d=Math.hypot(walk.player.x-GENERATOR.x,walk.player.y-GENERATOR.y);
    assert.ok(d>=GENERATOR.radius+r-1e-6&&d<GENERATOR.radius+r+.3,"arrêté au bord : "+d);
    assert.ok(reload(walk));
  }
  // À cette distance, la réparation reste proposée.
  const hurt=career();
  hurt.generator={version:1,hp:100};Object.assign(hurt.player,{x:GENERATOR.x+GENERATOR.radius+r,y:GENERATOR.y});
  assert.equal(nearbyAction(world,hurt)?.type,"generator");
});

test("cible de la horde : un contact sur quatre, à moins de 40 m, marche sur le générateur et le frappe (BL-LORE-28)",()=>{
  const s=career(),zone=getZone(world,GENERATOR.zone);
  const lured=contact("warrior",10,GENERATOR.lure.every),other=contact("warrior",10,GENERATOR.lure.every+1);
  assert.deepEqual(generatorLure(s,zone,lured),{x:GENERATOR.x,y:GENERATOR.y,radius:GENERATOR.radius});
  assert.equal(generatorLure(s,zone,other),null);
  assert.equal(generatorLure(s,zone,contact("warrior",GENERATOR.lure.radius+1,GENERATOR.lure.every)),null,"trop loin");
  assert.equal(generatorLure(beginWorld(world),zone,lured),null,"hors campagne");
  const down=career();down.generator={version:1,hp:0};
  assert.equal(generatorLure(down,zone,lured),null,"détruit, il n'attire plus");
  // En jeu : le Marine se tient à l'opposé ; le contact détourné atteint le générateur et l'entame.
  s.horde.nextSpawn=1e6;s.horde.nextElite=1e6;
  Object.assign(s.player,{x:GENERATOR.x+30,y:GENERATOR.y});
  s.horde.nextId=GENERATOR.lure.every+2;
  s.horde.enemies.push(lured,other);
  for(let i=0;i<30*6&&s.result==="playing";i++)stepWorld(world,s,{},1/30);
  assert.equal(s.result,"playing");
  const at=s.horde.enemies.find(e=>e.id===lured.id);
  if(at){
    const d=Math.hypot(at.x-GENERATOR.x,at.y-GENERATOR.y);
    assert.ok(d>=GENERATOR.radius+.45-1e-6&&d<=GENERATOR.radius+GENERATOR.reach,"au contact du générateur sans le traverser : "+d);
    assert.ok(s.generator.hp<GENERATOR.maxHp,"le générateur est entamé");
  }
  assert.ok(at||s.generator.hp<GENERATOR.maxHp,"le contact détourné a atteint le générateur ou a été abattu en chemin");
  assert.ok(reload(s));
});

test("véhicule : le choc l'arrête et abîme le générateur ; il peut repartir en arrière (BL-LORE-32)",()=>{
  const s=career(),seat=s.vehicles.findIndex(v=>v.kind==="apc"),v=s.vehicles[seat];
  assert.ok(seat>=0);
  s.horde.nextSpawn=1e6;s.horde.nextElite=1e6;s.seat=seat;
  // L'engin est posé à l'est du générateur, cap à l'ouest, puis lancé droit dessus.
  Object.assign(v,{x:GENERATOR.x+12,y:GENERATOR.y,heading:Math.PI,speed:0});
  Object.assign(s.player,{x:v.x,y:v.y});
  let top=0;
  for(let i=0;i<30*8;i++){stepWorld(world,s,{forward:1},1/30);top=Math.max(top,Math.abs(v.speed));}
  assert.ok(top>GENERATOR.ram.minSpeed,"l'engin a pris de la vitesse : "+top);
  assert.ok(v.x>GENERATOR.x+GENERATOR.radius,"arrêté avant le centre : "+(v.x-GENERATOR.x));
  assert.ok(s.generator.hp<GENERATOR.maxHp&&s.generator.hp>0,"générateur entamé : "+s.generator.hp);
  assert.ok(reload(s));
  // Marche arrière : l'engin se dégage.
  const x=v.x;
  for(let i=0;i<30*3;i++)stepWorld(world,s,{forward:-1},1/30);
  assert.ok(v.x>x+1,"dégagé en marche arrière");
  // Règle de dégâts : rien sous la vitesse minimale, proportionnel au-delà, jamais sous zéro.
  const t=career();t.generator={version:1,hp:100};
  assert.equal(generatorImpact(t,GENERATOR.ram.minSpeed/2),0);
  assert.equal(generatorImpact(t,5),5*GENERATOR.ram.perSpeed);
  assert.equal(generatorImpact(t,100),100-5*GENERATOR.ram.perSpeed);assert.equal(t.generator.hp,0);
  assert.equal(generatorImpact(t,5),0,"détruit : plus rien à abîmer");
});
