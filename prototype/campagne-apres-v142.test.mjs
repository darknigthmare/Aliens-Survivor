// BL-LORE-16/23 : campagne « Après ». Preuve de jouabilité par pilote scripté, mort, sauvegardes fabriquées.
import test from "node:test";
import assert from "node:assert/strict";
import {APRES_WORLDS} from "./world-apres.mjs";
import {APRES_KEY,beginApres,advanceApres,apresReport,apresClosed,apresFinished,decodeApres,readApres,writeApres,
  apresCard,apresOutcome,apresNextLabel,apresSummary} from "./campagne-apres-v142.mjs";
import {beginWorld,encodeWorld,decodeWorld,interact,stepWorld} from "./world-engine.mjs";
import {chooseHorde,hadleyHorde} from "./world-horde.mjs";
import {campaignTuning,campaignProfile} from "./world-progression.mjs";
import {startCareer,CAREER_KEY} from "./world-career.mjs";
import {hadley} from "./world-hadley.mjs";
import {apresTour,memoryStorage} from "../scripts/sim_campagne_apres_v142.mjs";

const load=s=>decodeApres(encodeWorld(s));
// Chute réelle : le joueur reste immobile, sans équipe, jusqu'à tomber sous la horde.
function fall(options){
  const s=beginApres(options),w=APRES_WORLDS[s.apres.sortie];
  return idle(w,s);
}
function idle(w,s){
  while(s.result==="playing"&&s.time<900){
    stepWorld(w,s,{},1/30);
    while(s.horde.offers.length)chooseHorde(s,0);
  }
  assert.equal(s.result,"lost");assert.equal(s.hp,0);
  return s;
}

test("Le pilote scripté enchaîne les trois sorties par les commandes du jeu, sauvegarde relue à chaque étape",()=>{
  for(const hz of [30,60]){
    const {route,state,storage}=apresTour(hz);
    assert.equal(route.finished,true);
    assert.deepEqual(route.sorties.map(r=>r.sortie),[1,2,3]);
    assert.ok(route.restores>=15,"relectures : "+route.restores);
    for(const r of route.sorties){assert.equal(r.home,3);assert.equal(r.lost,0);assert.ok(r.kills>0);}
    // Les trois secteurs ont été parcourus : Hadley seul, puis l'épave, puis le Sulaco.
    assert.deepEqual(route.sorties.map(r=>r.sectors),[1,2,2]);
    // La progression suit le joueur : niveau et éliminations cumulés d'une sortie à l'autre.
    assert.equal(route.final.kills,route.sorties.reduce((n,r)=>n+r.kills,0));
    assert.equal(route.final.level,1+route.sorties.reduce((n,r)=>n+r.levels,0));
    assert.ok(route.final.level>1);
    assert.equal(state.apres.sorties,2);
    assert.deepEqual(state.apres.history.map(r=>[r.sortie,r.won]),[[0,true],[1,true]]);
    const saved=readApres(storage);
    assert.equal(saved.world,APRES_WORLDS[2]);
    assert.ok(apresFinished(saved.s)&&apresClosed(saved.s));
    assert.equal(advanceApres(saved.s),null);
    assert.match(apresOutcome(saved.s),/accomplie/);
    assert.equal(apresNextLabel(saved.s),"");
  }
});

test("Le pilote passe aussi seul, et en mort définitive à la difficulté la plus haute",()=>{
  assert.equal(apresTour(60,{crew:0,difficulty:"recruit"}).route.finished,true);
  const {route}=apresTour(30,{death:"permanent",difficulty:"nightmare"});
  assert.equal(route.finished,true);
});

test("Lancement : mode de mort et difficulté fixés une fois ; horde croissante de sortie en sortie",()=>{
  assert.equal(beginApres({death:"jamais"}),null);
  assert.equal(beginApres({difficulty:"facile"}),null);
  const s=beginApres({death:"permanent",difficulty:"veteran"});
  assert.deepEqual(s.campaign,{death:"permanent",difficulty:"veteran"});
  assert.equal(s.worldId,"apres-1");assert.equal(s.horde.level,1);assert.equal(s.career,undefined);
  assert.equal(campaignTuning(s),campaignProfile("veteran",0));
  assert.match(apresCard(s).title,/^Sortie 1 \/ 3/);
  assert.match(apresSummary(s),/mort définitive · Vétéran/);
  assert.equal(apresReport(s),null);assert.equal(advanceApres(s),null);
  const caps=APRES_WORLDS.map(w=>campaignProfile("veteran",w.apres.palier).cap);
  assert.ok(caps[0]<caps[1]&&caps[1]<caps[2]);
});

test("Mort en campagne normale : la sortie est à refaire, la progression est gardée",()=>{
  const {state:won,storage}=apresTour(30,{stopAfter:1});
  let s=advanceApres(won);
  assert.equal(writeApres(storage,s,storage.getItem(APRES_KEY)),"saved");
  ({s}=readApres(storage));
  assert.equal(s.worldId,"apres-2");
  interact(APRES_WORLDS[1],s); // recrute un équipier, qui survivra à la chute du chef
  const lost=idle(APRES_WORLDS[1],s);
  assert.ok(load(lost),"une sortie perdue se recharge");
  assert.equal(apresClosed(lost),false);
  assert.equal(apresNextLabel(lost),"Refaire la sortie");
  const report=apresReport(lost),retry=advanceApres(lost);
  assert.equal(report.won,false);
  assert.equal(retry.worldId,"apres-2");assert.equal(retry.apres.sortie,1);assert.equal(retry.apres.sorties,2);
  assert.deepEqual(retry.apres.history.map(r=>[r.sortie,r.won]),[[0,true],[1,false]]);
  assert.equal(retry.horde.level,lost.horde.level);assert.equal(retry.horde.kills,lost.horde.kills);
  assert.equal(retry.horde.elapsed,0);assert.equal(retry.hp,100);assert.equal(retry.result,"playing");
  // L'équipier recruté revient blessé ou perdu, jamais indemne.
  const marine=retry.apres.roster.marine;
  assert.ok(marine.lost||marine.injured);
  assert.ok(load(retry));
});

test("Mort définitive : la campagne est close, son dossier reste lisible, rien ne repart",()=>{
  const lost=fall({death:"permanent"});
  assert.equal(apresClosed(lost),true);
  assert.equal(advanceApres(lost),null);
  assert.equal(apresNextLabel(lost),"");
  assert.match(apresOutcome(lost),/Mort définitive/);
  const storage=memoryStorage();
  assert.equal(writeApres(storage,lost,null),"saved");
  const again=readApres(storage);
  assert.ok(again&&apresClosed(again.s));
  assert.equal(advanceApres(again.s),null);
  // Le même état en campagne normale repart.
  assert.ok(advanceApres(fall({death:"normal"})));
});

test("Les sauvegardes fabriquées sont refusées",()=>{
  const {state:won}=apresTour(30,{stopAfter:1});
  const second=advanceApres(won);
  assert.ok(load(won)&&load(second));
  const forge=(base,edit)=>{const s=JSON.parse(encodeWorld(base));edit(s);return decodeApres(JSON.stringify(s));};
  const fresh=beginApres();
  const cases={
    "sortie avancée sans journal":s=>{s.apres.sortie=2;},
    "monde d’une autre sortie":s=>{s.worldId="apres-3";},
    "palier abaissé":s=>{s.apres.palier=0;},
    "journal sans réussite":s=>{s.apres.history[0].won=false;},
    "journal tronqué":s=>{s.apres.history=[];},
    "compteur de sorties":s=>{s.apres.sorties=5;},
    "niveau sans éliminations":s=>{s.horde.level=20;s.horde.levelUps=19;},
    "niveau inférieur au journal":s=>{s.apres.history[0].level=9;},
    "éliminations inférieures au journal":s=>{s.apres.history[0].kills=s.horde.kills+1;},
    "rangs sans niveau":s=>{s.horde.ranks.damage=6;s.horde.ranks.cadence=5;s.horde.ranks.range=4;s.horde.kills=3;s.apres.history[0].kills=3;},
    "équipier perdu sans perte au journal":s=>{s.apres.roster.medic.lost=true;},
    "équipier perdu et blessé":s=>{s.apres.roster.medic={lost:true,injured:true};s.apres.history[0].lost=1;s.apres.history[0].home=2;},
    "dossier sans équipier":s=>{delete s.apres.roster.scout;},
    "champ en trop":s=>{s.apres.bonus=1;},
    "mode de mort inconnu":s=>{s.campaign.death="immortel";},
    "mode de mort vide":s=>{s.campaign.death="";s.campaign.difficulty="";},
    "difficulté inconnue":s=>{s.campaign.difficulty="facile";},
    "sans horde":s=>{delete s.horde;},
    "sans réglages":s=>{delete s.campaign;},
    "sans dossier":s=>{delete s.apres;},
    "dossier de Hadley greffé":s=>{s.career=startCareer(hadley).career;},
    "horloge de horde en avance":s=>{s.horde.elapsed=600;},
    "horloge de horde en retard":s=>{s.time=600;},
    "objectif coché d’un autre monde":s=>{s.checked=[0,1,2];},
    "PV hors bornes":s=>{s.hp=500;},
    "extraction sans objectif":s=>{s.result="complete";},
    "chute avec des PV":s=>{s.result="lost";},
    "secteur inconnu":s=>{s.zone="lv426";}
  };
  for(const [name,edit] of Object.entries(cases))assert.equal(forge(second,edit),null,name);
  assert.equal(forge(fresh,s=>{s.horde.kills=5000;s.horde.level=12;s.horde.levelUps=11;}),null,"éliminations sans temps écoulé");
  assert.equal(forge(fresh,s=>{s.kills=40;s.horde.kills=40;}),null,"éliminations à l’instant zéro");
  assert.equal(forge(fresh,s=>{s.apres.roster.marine.injured=true;}),null,"blessé avant la première sortie");
  assert.equal(forge(won,s=>{s.player.x=120;}),null,"extraction loin de l’aire de pose");
  assert.equal(forge(won,s=>{s.checked=[0];}),null,"extraction avec un objectif manquant");
  // Mort définitive : un journal ne peut pas contenir de sortie perdue.
  const retry=advanceApres(fall({death:"normal"}));
  assert.ok(load(retry));
  assert.equal(forge(retry,s=>{s.campaign.death="permanent";}),null,"mort définitive après une chute");
  assert.equal(decodeApres("{"),null);assert.equal(decodeApres("null"),null);
  assert.equal(decodeApres(JSON.stringify({worldId:"hadley"})),null);
});

test("Écriture : état invalide ou sauvegarde changée ailleurs, rien n’est écrit",()=>{
  const storage=memoryStorage(),s=beginApres();
  assert.equal(readApres(storage),null);
  assert.equal(writeApres(storage,s,null),"saved");
  const text=storage.getItem(APRES_KEY);
  assert.equal(writeApres(storage,s,null),"changed");
  const bad=structuredClone(s);bad.apres.sortie=2;
  assert.equal(writeApres(storage,bad,text),"invalid");
  assert.equal(storage.getItem(APRES_KEY),text);
  storage.setItem(APRES_KEY,"{}");
  assert.equal(readApres(storage),null);
});

test("La campagne de Hadley et les autres mondes ne sont pas touchés",()=>{
  assert.notEqual(APRES_KEY,CAREER_KEY);
  // Le champ « apres » est refusé partout ailleurs.
  for(const [world,s] of [[hadley,beginWorld(hadley)],[hadley,startCareer(hadley)],[hadleyHorde,beginWorld(hadleyHorde)]]){
    assert.ok(decodeWorld(encodeWorld(s),world));
    const forged=JSON.parse(encodeWorld(s));forged.apres=beginApres().apres;
    assert.equal(decodeWorld(JSON.stringify(forged),world),null);
  }
  // Une exploration libre de Hadley ne reçoit ni horde ni réglages de campagne.
  const free=JSON.parse(encodeWorld(beginWorld(hadley)));free.horde=beginApres().horde;free.campaign={death:"normal",difficulty:"colonial"};
  assert.equal(decodeWorld(JSON.stringify(free),hadley),null);
  // Une sauvegarde « Après » n'est pas lisible comme monde de Hadley, et inversement.
  assert.equal(decodeWorld(encodeWorld(beginApres()),hadley),null);
  assert.equal(decodeApres(encodeWorld(startCareer(hadley))),null);
  const career=startCareer(hadley);
  assert.equal(campaignTuning(career),campaignProfile(career.campaign.difficulty,0));
  assert.equal(campaignTuning(beginWorld(hadley)),null);
});
