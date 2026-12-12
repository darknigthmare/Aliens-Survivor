// BL-LORE-26 — niveau d'alerte de la campagne de Hadley.
import {test} from "node:test";
import assert from "node:assert/strict";
import {hadley as world} from "./world-hadley.mjs";
import {hadleyHorde} from "./world-horde.mjs";
import {beginWorld,encodeWorld,decodeWorld,stepWorld} from "./world-engine.mjs";
import {CAREER_KEY,startCareer,advanceCareer,writeCareer} from "./world-career.mjs";
import {atBase,baseAction} from "./world-base.mjs";
import {launchCampaign} from "./world-progression.mjs";
import {packNoise} from "./world-pack.mjs";
import {ENDING_SOURCES,endingFacts,endingUnlocked,endingTerminal,endingClosed,finalReview} from "./world-ending.mjs";
import {ALERT,newAlert,alertState,alertMaxed,alertTier,restoreAlert,stepAlert,inheritAlert,
  alertPercent,alertStatus,alertReadout} from "./world-alert.mjs";
import {campaignReadout} from "./expedition-briefing.mjs";
import {fifthDebrief,frontierTour} from "../scripts/sim_frontier_v140.mjs";

const reload=s=>decodeWorld(encodeWorld(s),world);
const storage=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)};};
function career(){
  const s=startCareer(world);
  assert.ok(launchCampaign(s,"normal","colonial"));
  return s;
}
const close=(a,b)=>Math.abs(a-b)<1e-9;

test("données : jauge bornée, paliers croissants, maximum hors de portée d'une ou deux sorties",()=>{
  assert.equal(ALERT.tiers[0].at,0);assert.equal(ALERT.tiers.at(-1).at,ALERT.max);
  for(let i=1;i<ALERT.tiers.length;i++)assert.ok(ALERT.tiers[i].at>ALERT.tiers[i-1].at);
  assert.ok(ALERT.sortieCap*3<ALERT.max,"pas avant plusieurs sorties bruyantes");
  assert.ok(ALERT.relief<ALERT.sortieCap,"atteignable : une sortie bruyante réussie monte plus qu'elle ne baisse");
  assert.ok(ALERT.loss>0&&ALERT.relief>0&&ALERT.rate>0);
  assert.equal(alertTier(0),0);assert.equal(alertTier(24.9),0);assert.equal(alertTier(25),1);
  assert.equal(alertTier(99.9),3);assert.equal(alertTier(100),4);
  const s=career();
  assert.deepEqual(alertState(s),newAlert());
  assert.equal(alertMaxed(s),false);
  assert.equal(alertState(beginWorld(world)),null,"aucune alerte hors campagne");
  assert.equal(alertReadout(s),"");assert.equal(campaignReadout(s),"");
  assert.equal(alertStatus(s),"Alerte · Calme · 0 %");
});

test("le bruit fort fait monter la jauge ; le bruit faible et le silence, non",()=>{
  const s=career();
  stepAlert(s,.05);
  assert.equal(s.alert.level,0,"silence");
  s.pack.noise=ALERT.loud-1;stepAlert(s,.05);
  assert.equal(s.alert.level,0,"course ou Power Loader : sous le seuil");
  s.pack.noise=90;stepAlert(s,.05);
  assert.ok(close(s.alert.level,ALERT.rate*.05));assert.ok(close(s.alert.heard,ALERT.rate*.05));
  // Pas nul, négatif ou non fini : rien. Pas trop long : borné.
  const level=s.alert.level;
  stepAlert(s,0);stepAlert(s,-1);stepAlert(s,NaN);
  assert.equal(s.alert.level,level);
  stepAlert(s,10);
  assert.ok(close(s.alert.level,level+ALERT.rate*.05));
  // Le bruit d'un autre secteur ne compte pas.
  s.pack.zone="operations";stepAlert(s,.05);
  assert.ok(close(s.alert.level,level+ALERT.rate*.05));
});

test("le moteur lit les tirs réels : une salve fait monter l'alerte, la sauvegarde la garde",()=>{
  const s=career();
  for(let i=0;i<60;i++){
    packNoise(s,s.player,90);
    stepWorld(world,s,{},1/60);
  }
  assert.ok(s.alert.level>0);
  assert.ok(s.alert.level<=ALERT.rate*1.01,"une seconde de tir : au plus un vingtième de point");
  const level=s.alert.level,again=reload(s);
  assert.ok(again);
  assert.equal(again.alert.level,level);assert.equal(again.alert.heard,s.alert.heard);
  // Le bruit s'éteint en moins d'une seconde (pack.noise perd 50 points par
  // seconde). Ensuite le silence ne fait ni monter ni redescendre la jauge.
  for(let i=0;i<60;i++)stepWorld(world,again,{},1/60);
  const settled=again.alert.level;
  assert.ok(settled>=level&&settled<=level+ALERT.rate);
  assert.ok(again.pack.noise<ALERT.loud);
  for(let i=0;i<120;i++)stepWorld(world,again,{},1/60);
  assert.equal(again.alert.level,settled);
});

test("la part du bruit est plafonnée par sortie ; la jauge est bornée au maximum",()=>{
  const s=career();
  s.pack.noise=90;
  const steps=Math.ceil(ALERT.sortieCap/(ALERT.rate*.05))+50;
  for(let i=0;i<steps;i++)stepAlert(s,.05);
  assert.ok(close(s.alert.level,ALERT.sortieCap));
  assert.equal(s.alert.heard,ALERT.sortieCap);
  assert.equal(alertMaxed(s),false);
  // Près du maximum, le gain s'arrête exactement au maximum.
  s.alert={version:1,level:ALERT.max-.001,heard:0};
  for(let i=0;i<10;i++)stepAlert(s,.05);
  assert.equal(s.alert.level,ALERT.max);
  assert.equal(alertMaxed(s),true);
  assert.equal(alertStatus(s),"Alerte · Maximum · 100 %");
  s.alert.level=ALERT.max-.001;assert.equal(alertPercent(s),99,"seul le maximum affiche 100 %");
  s.alert.level=.001;assert.equal(alertPercent(s),1);
  s.alert.level=30;
  assert.equal(alertReadout(s),"Alerte · Agité · 30 %");
  assert.equal(campaignReadout(s),alertReadout(s));
});

test("changement de sortie : baisse après une réussite, hausse par équipier perdu, part du bruit remise à zéro",()=>{
  const roster=lost=>({career:{roster:{a:{lost:lost>0},b:{lost:lost>1},c:{lost:false}}}});
  const from=(level,result,lostBefore=0)=>({...roster(lostBefore),result,alert:{version:1,level,heard:7}});
  let next=roster(0);
  inheritAlert(from(40,"complete"),next);
  assert.deepEqual(next.alert,{version:1,level:40-ALERT.relief,heard:0});
  next=roster(0);inheritAlert(from(40,"lost"),next);
  assert.equal(next.alert.level,40,"sortie perdue : aucune baisse");
  next=roster(2);inheritAlert(from(40,"lost"),next);
  assert.equal(next.alert.level,40+2*ALERT.loss);
  next=roster(1);inheritAlert(from(40,"complete"),next);
  assert.equal(next.alert.level,40-ALERT.relief+ALERT.loss);
  next=roster(2);inheritAlert(from(40,"complete",2),next);
  assert.equal(next.alert.level,40-ALERT.relief,"une perte ancienne ne compte qu'une fois");
  // Bornes.
  next=roster(0);inheritAlert(from(2,"complete"),next);
  assert.equal(next.alert.level,0);
  next=roster(2);inheritAlert(from(95,"lost"),next);
  assert.equal(next.alert.level,ALERT.max);
  // Une perte au maximum l'emporte sur la baisse.
  next=roster(1);inheritAlert(from(ALERT.max,"complete"),next);
  assert.equal(next.alert.level,ALERT.max);
});

test("au maximum, l'alerte débloque le terminal par la condition « alert », qui reste acquise",()=>{
  assert.match(ENDING_SOURCES.alert,/alert/);
  const s=career();
  s.alert={version:1,level:ALERT.max-.0005,heard:0};
  assert.equal(endingFacts(s).alert,false);
  assert.equal(endingTerminal(s,true).visible,false);
  for(let i=0;i<5;i++){packNoise(s,s.player,90);stepWorld(world,s,{},1/60);}
  assert.equal(s.alert.level,ALERT.max);
  assert.equal(endingFacts(s).alert,true);
  assert.equal(endingUnlocked(s),"alert");
  assert.deepEqual(s.ending,{version:1,unlocked:"alert",closed:null});
  const t=endingTerminal(s,true);
  assert.ok(t.visible&&!t.closed);assert.equal(t.cause,"alert");assert.equal(t.reason,"Niveau d’alerte au maximum");
  const again=reload(s);
  assert.ok(again);assert.equal(endingUnlocked(again),"alert");
  // La jauge peut redescendre ensuite : le terminal reste débloqué.
  again.alert.level=60;
  assert.equal(endingFacts(again).alert,false);
  assert.equal(endingUnlocked(again),"alert");
  assert.ok(reload(again));
});

test("sauvegarde avant et après le déclenchement du terminal par l'alerte maximale",()=>{
  const s=career();
  assert.ok(atBase(world,s));
  const store=storage(),before=encodeWorld(s);
  store.setItem(CAREER_KEY,before);
  assert.ok(decodeWorld(before,world));
  assert.equal(baseAction(world,structuredClone(s),"ops","ending"),null,"alerte calme : terminal verrouillé");
  const next=structuredClone(s);
  next.alert={version:1,level:ALERT.max,heard:0};
  stepWorld(world,next,{},1/60);
  assert.equal(next.ending?.unlocked,"alert");
  assert.match(baseAction(world,next,"ops","ending"),/close/);
  assert.equal(writeCareer(store,world,next,before),"saved");
  const after=store.getItem(CAREER_KEY);
  assert.notEqual(after,before);
  const closed=decodeWorld(after,world);
  assert.ok(closed);assert.ok(endingClosed(closed));
  assert.equal(closed.ending.closed.cause,"alert");
  assert.equal(finalReview(closed).cause,"Niveau d’alerte au maximum");
  assert.equal(encodeWorld(closed),after);
});

test("migration : une sauvegarde ancienne se charge avec une alerte à zéro ; un état fabriqué est refusé",()=>{
  const s=career();
  for(let i=0;i<10;i++)stepWorld(world,s,{},1/60);
  const raw=JSON.parse(encodeWorld(s));
  assert.deepEqual(raw.alert,newAlert());
  delete raw.alert;delete raw.generator;
  const old=decodeWorld(JSON.stringify(raw),world);
  assert.ok(old);
  assert.deepEqual(old.alert,newAlert());
  assert.equal(endingFacts(old).alert,false);
  const fresh=startCareer(world);
  assert.ok(!Object.hasOwn(fresh,"alert"));
  assert.deepEqual(reload(fresh).alert,newAlert());
  const patches=[
    a=>{a.version=2;},a=>{a.level=-1;},a=>{a.level=ALERT.max+1;},a=>{a.level="5";},a=>{a.level=null;},
    a=>{a.heard=-1;},a=>{a.heard=ALERT.sortieCap+1;},a=>{a.extra=1;},a=>{delete a.heard;}
  ];
  for(const [i,patch] of patches.entries()){
    const broken=structuredClone(raw);broken.alert=newAlert();patch(broken.alert);
    assert.equal(decodeWorld(JSON.stringify(broken),world),null,"altération "+i);
  }
  for(const value of [null,[],7]){
    assert.equal(decodeWorld(JSON.stringify({...structuredClone(raw),alert:value}),world),null);
  }
  for(const site of [world,hadleyHorde]){
    const free=JSON.parse(encodeWorld(beginWorld(site)));
    assert.ok(decodeWorld(JSON.stringify(free),site));
    free.alert=newAlert();
    assert.equal(decodeWorld(JSON.stringify(free),site),null);
    assert.equal(restoreAlert(site,free),false);
  }
});

test("campagne réelle : la jauge suit les sorties ; un parcours scripté de dix sorties reste sous le maximum",()=>{
  const {terminal}=fifthDebrief(30);
  assert.ok(terminal.alert.level<ALERT.max,"cinq sorties scriptées");
  const loud=decodeWorld(encodeWorld(terminal),world);
  loud.alert={version:1,level:40,heard:ALERT.sortieCap};
  const next=advanceCareer(world,loud,"frontier");
  assert.ok(next);
  assert.deepEqual(next.alert,{version:1,level:40-ALERT.relief,heard:0});
  assert.ok(reload(next));
  // Un équipier à terre à l'extraction est perdu : l'alerte monte.
  const grieving=decodeWorld(encodeWorld(terminal),world);
  grieving.alert={version:1,level:40,heard:0};
  const down=grieving.squad.members.find(m=>m.recruited&&m.hp>0);
  assert.ok(down);
  down.hp=0;
  assert.equal(advanceCareer(world,grieving,"frontier").alert.level,40-ALERT.relief+ALERT.loss);
  let last=null,peak=0;
  frontierTour(30,terminal,{observe(_,s){last=s;peak=Math.max(peak,s.alert.level);
    assert.ok(!Object.hasOwn(s,"ending")||s.ending.unlocked!=="alert");}});
  assert.ok(last);
  assert.ok(peak<ALERT.max,"alerte la plus haute du parcours : "+peak);
  assert.equal(endingFacts(last).alert,false);
});
