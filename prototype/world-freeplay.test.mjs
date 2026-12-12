// BL-LORE-27 — sorties libres après la dixième sortie de Hadley.
import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {hadley as world} from "./world-hadley.mjs";
import {encodeWorld,decodeWorld,stepWorld,interact} from "./world-engine.mjs";
import {CAREER_KEY,MISSIONS,advanceCareer,careerFinished,careerReady,careerReport,writeCareer} from "./world-career.mjs";
import {HORDE,chooseHorde} from "./world-horde.mjs";
import {commandSquad} from "./world-squad.mjs";
import {baseAction} from "./world-base.mjs";
import {CAMPAIGN_DIFFICULTY,CAMPAIGN_SORTIES,campaignProfile,campaignTuning,campaignClosed,launchCampaign,progressionSummary} from "./world-progression.mjs";
import {TENTH_STAGE,endingTerminal,endingClosed,finalReview} from "./world-ending.mjs";
import {FREEPLAY_RULE,FREEPLAY_OFFER,freeplayProfile,canFreeplay,freeplayRecord,validFreeplay,
  freeplayCard,freeplayPanel,freeplaySummary,freeplayOutcome} from "./world-freeplay.mjs";
import {fifthDebrief,frontierTour} from "../scripts/sim_frontier_v140.mjs";

const HZ=30;
// Bilan de la dixième sortie, obtenu par les commandes du jeu, mis en cache une fois.
let tenthSave="";
function tenth(){
  if(!tenthSave){
    const {terminal}=fifthDebrief(HZ);
    frontierTour(HZ,terminal,{observe(_,s,phase){if(s.career.stage===TENTH_STAGE&&phase==="complete")tenthSave=encodeWorld(s);}});
  }
  const s=decodeWorld(tenthSave,world);
  assert.ok(s);
  return s;
}
const reload=s=>{
  const text=encodeWorld(s),loaded=decodeWorld(text,world);
  assert.ok(loaded,"sauvegarde refusée, sortie libre "+s.freeplay?.sortie+" à "+s.time);
  assert.equal(encodeWorld(loaded),text);
  return loaded;
};
const storage=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)};};

// Pilote scripté : tient sur place un moment, puis rentre à pied à la plateforme et extrait.
function tick(s,input={},n=1){
  for(let i=0;i<n&&s.result==="playing";i++){
    stepWorld(world,s,input,1/HZ);
    while(s.horde.offers.length)chooseHorde(s,0);
  }
}
function sortie(s,hold){
  for(let i=0;i<3;i++)interact(world,s);
  commandSquad(world,s,"rally");
  tick(s,{},hold*HZ);
  for(let n=0;n<HZ*25&&s.result==="playing";n++){
    const dx=world.extraction.x-s.player.x,dy=world.extraction.y-s.player.y,d=Math.hypot(dx,dy);
    if(d<.1)break;
    const scale=1/Math.max(d,7/HZ);
    tick(s,{x:dx*scale,y:dy*scale,sprint:true});
  }
  if(s.result==="playing"){
    commandSquad(world,s,"rally");
    tick(s,{},2*HZ);
  }
  if(s.result==="playing")assert.match(interact(world,s),/Extraction/);
  return s;
}
// Trois sorties libres enchaînées après la dixième sortie, sauvegarde relue à chaque étape.
function chain(count=3){
  const trace=[];
  let s=advanceCareer(world,tenth(),"free");
  for(let n=1;n<=count;n++){
    s=reload(s);
    assert.equal(s.freeplay.sortie,n);
    const tuning=campaignTuning(s);
    sortie(s,6+2*n);
    assert.equal(s.result,"complete","le pilote scripté rentre de la sortie libre "+n);
    s=reload(s);
    const r=freeplayRecord(s);
    trace.push({n,cap:tuning.cap,rate:tuning.rate,time:s.time,hp:s.hp,kills:r.kills,count:r.count,best:r.best,level:s.horde.level});
    if(n<count)s=advanceCareer(world,s,"free");
  }
  return {s,trace,text:encodeWorld(s)};
}

test("la règle prolonge le profil au-delà de la dixième sortie sans toucher aux sorties 1 à 10",()=>{
  assert.equal(TENTH_STAGE,CAMPAIGN_SORTIES-1);
  assert.equal(FREEPLAY_RULE.capMax,HORDE.cap,"plafond borné par le moteur de horde");
  assert.ok(FREEPLAY_RULE.capStep>0&&FREEPLAY_RULE.rateStep>0&&FREEPLAY_RULE.rateMax>=1);
  for(const id of Object.keys(CAMPAIGN_DIFFICULTY)){
    const base=campaignProfile(id,TENTH_STAGE);
    // Sans rang de sortie libre, rien ne change, y compris pour une étape hors table.
    for(let stage=0;stage<CAMPAIGN_SORTIES;stage++)assert.equal(campaignProfile(id,stage,0),campaignProfile(id,stage));
    assert.equal(campaignProfile(id,40),base);
    for(const bad of [0,-1,1.5,NaN,undefined,null,"2"])assert.equal(freeplayProfile(base,bad),base);
    let prior=base;
    for(let n=1;n<=FREEPLAY_RULE.horizon+5;n++){
      const p=campaignProfile(id,TENTH_STAGE,n);
      assert.equal(p,campaignProfile(id,TENTH_STAGE,n),"profil stable pour un même rang");
      assert.ok(Object.isFrozen(p));
      assert.ok(p.cap>=prior.cap&&p.rate>=prior.rate,"jamais plus facile");
      assert.ok(p.cap<=HORDE.cap&&p.rate<=FREEPLAY_RULE.rateMax,"borné");
      if(prior.cap<FREEPLAY_RULE.capMax||prior.rate<FREEPLAY_RULE.rateMax)
        assert.ok(p.cap>prior.cap||p.rate>prior.rate,"plus dur tant qu'une borne n'est pas atteinte, rang "+n);
      assert.deepEqual({...p,cap:0,rate:0},{...base,cap:0,rate:0},"seuls plafond et cadence changent");
      prior=p;
    }
    assert.equal(prior.cap,FREEPLAY_RULE.capMax);assert.equal(prior.rate,FREEPLAY_RULE.rateMax);
    assert.equal(campaignProfile(id,TENTH_STAGE,1e6),prior);
  }
  assert.deepEqual([1,2,3].map(n=>campaignProfile("colonial",TENTH_STAGE,n).cap),[85,90,95]);
  assert.deepEqual([1,2,3].map(n=>campaignProfile("colonial",TENTH_STAGE,n).rate),[.9,.95,1]);
  assert.equal(campaignProfile("nightmare",TENTH_STAGE,1).cap,HORDE.cap);
});

test("avant la dixième sortie, aucune sortie libre ; une sauvegarde ancienne vaut un compteur à zéro",()=>{
  const s=tenth();
  assert.ok(!Object.hasOwn(s,"freeplay"));
  assert.ok(canFreeplay(s));
  assert.deepEqual(freeplayRecord(s),{count:0,sortie:0,kills:0,time:0,best:{kills:0,time:0}});
  assert.equal(freeplaySummary(s),"Sorties libres : 0");
  assert.equal(freeplayCard(s),null);assert.equal(freeplayPanel(s),null);
  assert.match(freeplayOutcome(s),/Dixième sortie accomplie.*terminal de fin.*sortie libre/);
  assert.equal(campaignTuning(s),campaignProfile(s.campaign.difficulty,TENTH_STAGE));
  // Les autres voies restent fermées au dixième bilan ; la sortie libre ne s'ouvre pas ailleurs.
  for(const mode of [false,true,"frontier","libre"])assert.equal(advanceCareer(world,s,mode),null);
  const {terminal}=fifthDebrief(HZ);
  assert.ok(!canFreeplay(terminal));
  assert.equal(advanceCareer(world,terminal,"free"),null);
  const early=advanceCareer(world,terminal,"frontier");
  assert.ok(!canFreeplay(early));assert.equal(advanceCareer(world,early,"free"),null);
  assert.ok(!Object.hasOwn(early,"freeplay"));
  // Un compteur fabriqué hors de la dixième étape est refusé.
  early.freeplay={version:1,sortie:1,start:0,best:{kills:0,time:0}};
  assert.equal(validFreeplay(early),false);
  assert.equal(decodeWorld(encodeWorld(early),world),null);
});

test("la sortie libre garde équipe, niveau, base et matériel, sans objectif autre que rentrer",()=>{
  const s=tenth(),report=careerReport(world,s);
  const next=advanceCareer(world,s,"free");
  assert.ok(next);
  assert.deepEqual(next.freeplay,{version:1,sortie:1,start:s.horde.kills,best:{kills:0,time:0}});
  // Étape plafonnée : le dossier garde l'étape, le compte et le journal de la campagne.
  assert.equal(next.career.stage,TENTH_STAGE);
  assert.equal(next.career.sorties,s.career.sorties);
  assert.deepEqual(next.career.history,s.career.history);
  assert.equal(next.career.kits,report.next.kits);
  for(const [id,r] of Object.entries(next.career.roster)){
    const {xp,...rest}=report.next.roster[id];
    assert.deepEqual({...r,xp:0},{...rest,xp:0});
    assert.equal(r.xp,Math.min(xp,100*TENTH_STAGE));
    assert.ok(r.xp>=s.career.roster[id].xp);
  }
  // Niveau, rangs, évolutions et éliminations suivent ; la base et l'usure des engins aussi.
  for(const k of ["level","levelUps","kills","ranks"])assert.deepEqual(next.horde[k],s.horde[k]);
  assert.deepEqual(next.horde.rewards.evolutions,s.horde.rewards.evolutions);
  assert.deepEqual(next.campaign,s.campaign);
  assert.deepEqual(next.base.rooms,s.base.rooms);
  assert.ok(next.base.stock>=s.base.stock);
  assert.deepEqual(next.vehicles.map(v=>v.maintenance),s.vehicles.map(v=>v.maintenance));
  assert.deepEqual(next.squad.members.map(m=>m.id),s.squad.members.map(m=>m.id));
  // Même carte, extraction ouverte dès le départ, plus aucun objectif radio.
  assert.equal(next.worldId,"hadley");assert.equal(next.result,"playing");assert.equal(next.time,0);
  assert.equal(next.frontier.phase,"done");assert.ok(careerReady(next));
  assert.deepEqual(next.frontier.log,s.frontier.log);
  assert.equal(endingTerminal(next,true).visible,false,"en cours de sortie, le terminal attend le retour");
  assert.equal(campaignTuning(next),campaignProfile(next.campaign.difficulty,TENTH_STAGE,1));
  assert.ok(campaignTuning(next).cap>campaignTuning(s).cap&&campaignTuning(next).rate>campaignTuning(s).rate);
  assert.equal(freeplayCard(next).title,"Sortie libre n° 1");
  assert.notEqual(freeplayCard(next).title,MISSIONS[TENTH_STAGE].title);
  assert.equal(freeplaySummary(next),"Sorties libres : 0 accomplie");
  const loaded=reload(next);
  assert.deepEqual(loaded.freeplay,next.freeplay);
  const store=storage(),before=encodeWorld(s);
  store.setItem(CAREER_KEY,before);
  assert.equal(writeCareer(store,world,next,before),"saved");
  // Un compteur incohérent est refusé au chargement.
  for(const patch of [{sortie:0},{sortie:1.5},{version:2},{start:-1},{start:next.horde.kills+1},{best:{kills:1,time:0}},
    {best:{kills:0,time:5}},{best:null},{extra:1}]){
    const bad=structuredClone(next);
    Object.assign(bad.freeplay,patch);
    assert.equal(decodeWorld(encodeWorld(bad),world),null,JSON.stringify(patch));
  }
  const bad=structuredClone(next);
  bad.frontier.phase="beacon";
  assert.equal(decodeWorld(encodeWorld(bad),world),null);
});

test("trois sorties libres enchaînées après dix sorties : identiques d'une exécution à l'autre",()=>{
  const a=chain(3),b=chain(3);
  assert.equal(a.text,b.text);
  assert.deepEqual(a.trace,b.trace);
  assert.deepEqual(a.trace.map(t=>t.n),[1,2,3]);
  assert.deepEqual(a.trace.map(t=>t.count),[1,2,3]);
  for(let i=1;i<a.trace.length;i++){
    assert.ok(a.trace[i].cap>a.trace[i-1].cap&&a.trace[i].rate>a.trace[i-1].rate,"chaque sortie libre est plus dure");
    assert.ok(a.trace[i].best.kills>=a.trace[i-1].best.kills&&a.trace[i].best.time>=a.trace[i-1].best.time);
    assert.ok(a.trace[i].level>=a.trace[i-1].level);
  }
  assert.ok(a.trace.some(t=>t.kills>0),"la horde est bien active en sortie libre");
  const s=a.s,r=freeplayRecord(s);
  assert.equal(s.career.stage,TENTH_STAGE);assert.ok(careerFinished(s));
  assert.equal(r.count,3);assert.equal(r.best.kills,Math.max(...a.trace.map(t=>t.kills)));
  assert.equal(r.best.time,Math.max(...a.trace.map(t=>Math.floor(t.time))));
  assert.match(freeplaySummary(s),/^Sorties libres : 3 accomplies · Meilleur résultat : \d+ éliminations? en une sortie, plus longue sortie \d+ min \d\d s$/);
  assert.match(freeplayPanel(s).title,/^Sortie libre n° 3 · Extraction réussie$/);
  assert.match(freeplayOutcome(s),/^Sortie libre n° 3 accomplie/);
  assert.ok(progressionSummary(s).startsWith("Niveau "));
  // Le terminal reste accessible entre deux sorties libres, et la sortie suivante aussi.
  const t=endingTerminal(s);
  assert.ok(t.visible&&!t.closed&&!t.locked);assert.equal(t.cause,"tenth");
  assert.ok(canFreeplay(s));
  for(const mode of [false,true,"frontier"])assert.equal(advanceCareer(world,s,mode),null);
  const fourth=advanceCareer(world,s,"free");
  assert.equal(fourth.freeplay.sortie,4);assert.deepEqual(fourth.freeplay.best,r.best);
  assert.equal(fourth.freeplay.start,s.horde.kills);
  reload(fourth);
  // Le terminal clôt la campagne : plus aucune sortie libre, compteur conservé au bilan.
  const store=storage(),before=encodeWorld(s);
  store.setItem(CAREER_KEY,before);
  const closing=structuredClone(s);
  assert.match(baseAction(world,closing,"ops","ending"),/close/);
  assert.equal(writeCareer(store,world,closing,before),"saved");
  const closed=decodeWorld(store.getItem(CAREER_KEY),world);
  assert.ok(endingClosed(closed)&&finalReview(closed));
  for(const mode of [false,"free"])assert.equal(advanceCareer(world,closed,mode),null);
  assert.equal(freeplayRecord(closed).count,3);
});

test("une sortie libre perdue se rejoue au même rang en campagne normale ; la mort définitive clôt",()=>{
  const start=tenth();
  assert.ok(launchCampaign(start,"normal","veteran"));
  const first=advanceCareer(world,start,"free");
  sortie(first,6);
  assert.equal(first.result,"complete");
  const second=advanceCareer(world,first,"free");
  assert.deepEqual(second.campaign,{death:"normal",difficulty:"veteran"});
  assert.equal(campaignTuning(second),campaignProfile("veteran",TENTH_STAGE,2));
  tick(second,{},HZ);
  second.hp=0;second.result="lost";
  const lost=reload(second);
  assert.ok(!canFreeplay(lost));
  assert.equal(advanceCareer(world,lost,"free"),null);
  assert.equal(freeplayRecord(lost).count,1,"une sortie perdue ne compte pas");
  assert.deepEqual(freeplayRecord(lost).best,second.freeplay.best);
  assert.match(freeplayPanel(lost).title,/^Sortie libre n° 2 · Liaison perdue$/);
  assert.ok(!campaignClosed(lost));
  const retry=advanceCareer(world,lost);
  assert.ok(retry);
  assert.equal(retry.freeplay.sortie,2);assert.deepEqual(retry.freeplay.best,second.freeplay.best);
  assert.equal(retry.career.stage,TENTH_STAGE);assert.equal(retry.frontier.phase,"done");
  assert.deepEqual(retry.career.history,first.career.history);
  assert.equal(campaignTuning(retry),campaignTuning(second),"même rang, même horde");
  reload(retry);
  sortie(retry,4);
  assert.equal(retry.result,"complete");
  assert.equal(freeplayRecord(retry).count,2);
  // Mort définitive : la campagne est close, aucune voie ne repart.
  const fatal=structuredClone(second);
  fatal.campaign.death="permanent";
  const dead=reload(fatal);
  assert.ok(campaignClosed(dead));
  for(const mode of [false,"free"])assert.equal(advanceCareer(world,dead,mode),null);
  assert.equal(freeplayRecord(dead).count,1);
});

test("le module reste pur et le bouton est branché dans le dossier de campagne",()=>{
  const source=readFileSync(new URL("./world-freeplay.mjs",import.meta.url),"utf8");
  assert.doesNotMatch(source,/Math\.random|Date\.now|document\.|performance\./);
  const html=readFileSync(new URL("./expedition.html",import.meta.url),"utf8");
  assert.match(html,/id="career-free" hidden/);
  const panel=readFileSync(new URL("./expedition-career.mjs",import.meta.url),"utf8");
  assert.match(panel,/onAction\("free"\)/);assert.match(panel,/freeplaySummary\(s\)/);
  const view=readFileSync(new URL("./world-view.mjs",import.meta.url),"utf8");
  assert.match(view,/action==="free"\?advanceCareer\(world,s,"free"\)/);
  assert.ok(FREEPLAY_OFFER.first&&FREEPLAY_OFFER.next&&FREEPLAY_OFFER.confirm);
});
