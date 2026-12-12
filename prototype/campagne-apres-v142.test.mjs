// BL-LORE-16/23 : campagne « Après ». Preuve de jouabilité par pilote scripté, mort, sauvegardes fabriquées.
import test from "node:test";
import assert from "node:assert/strict";
import {APRES_WORLDS} from "./world-apres.mjs";
import {APRES_WORLDS_V1} from "./world-apres-v1.mjs";
import {APRES_KEY,beginApres,advanceApres,apresReport,apresClosed,apresFinished,decodeApres,readApres,writeApres,
  apresCard,apresOutcome,apresNextLabel,apresSummary,apresText,apresBilan,apresFinal,APRES_VERSION,APRES_MIGRATION_NOTE} from "./campagne-apres-v142.mjs";
import {beginWorld,encodeWorld,decodeWorld,interact,stepWorld,objectivePoint} from "./world-engine.mjs";
import {chooseHorde,hadleyHorde,hordeState} from "./world-horde.mjs";
import {campaignTuning,campaignProfile} from "./world-progression.mjs";
import {startCareer,CAREER_KEY} from "./world-career.mjs";
import {hadley} from "./world-hadley.mjs";
import {citesFilmCharacter} from "./mission-frame.mjs";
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

test("Le pilote scripté enchaîne les quatre sorties par les commandes du jeu, sauvegarde relue à chaque étape",()=>{
  for(const hz of [30,60]){
    const {route,state,storage}=apresTour(hz);
    assert.equal(route.finished,true);
    assert.deepEqual(route.sorties.map(r=>r.sortie),[1,2,3,4]);
    assert.ok(route.restores>=15,"relectures : "+route.restores);
    for(const r of route.sorties){
      // Sorties plus longues : un équipier peut tomber (mesuré à 60 pas par seconde). Personne n'est compté deux fois.
      assert.ok(r.home>=1&&r.lost<=1&&r.home+r.lost<=3,"équipe : "+r.home+" rentrés, "+r.lost+" perdus");assert.ok(r.kills>0);
      // Quatre objectifs, dont un tenu jusqu'au bout ; la première élite est venue ; cinq à huit minutes.
      assert.equal(r.objectives,4);
      assert.ok(r.held>=APRES_WORLDS[r.sortie-1].operations.duration-.1,"tenue : "+r.held);
      assert.equal(r.elapsedElite,true);assert.ok(r.nextElite>APRES_WORLDS[r.sortie-1].apres.eliteAt);
      assert.ok(r.time>=300&&r.time<=480,"durée : "+r.time);
    }
    // Les quatre secteurs ont été parcourus : Hadley seul, l'épave, le pont du hangar, puis la baie par ce pont.
    assert.deepEqual(route.sorties.map(r=>r.sectors),[1,2,2,3]);
    // La progression suit le joueur : niveau et éliminations cumulés d'une sortie à l'autre.
    assert.equal(route.final.kills,route.sorties.reduce((n,r)=>n+r.kills,0));
    assert.equal(route.final.level,1+route.sorties.reduce((n,r)=>n+r.levels,0));
    assert.ok(route.final.level>1);
    assert.equal(Object.values(route.final.roster).filter(m=>m.lost).length,route.sorties.slice(0,3).reduce((n,r)=>n+r.lost,0));
    assert.equal(state.apres.sorties,3);
    assert.deepEqual(state.apres.history.map(r=>[r.sortie,r.won]),[[0,true],[1,true],[2,true]]);
    const saved=readApres(storage);
    assert.equal(saved.world,APRES_WORLDS[3]);
    assert.ok(apresFinished(saved.s)&&apresClosed(saved.s));
    assert.equal(advanceApres(saved.s),null);
    assert.match(apresOutcome(saved.s),/accomplie/);
    assert.equal(apresNextLabel(saved.s),"");
  }
});

test("Le pilote termine les quatre sorties dans les quatre difficultés",()=>{
  for(const difficulty of ["recruit","colonial","veteran","nightmare"]){
    const {route}=apresTour(30,{difficulty});
    assert.equal(route.finished,true,difficulty);
    for(const r of route.sorties)assert.ok(r.time>=300&&r.time<=480,difficulty+" : "+r.time);
  }
});

test("Point à tenir : mise sous tension, tenue à portée, textes de la campagne ; élite à l’heure dite",()=>{
  const s=beginApres(),w=APRES_WORLDS[0],op=w.operations,centre=w.objectives[op.objective];
  assert.deepEqual(s.operations,{phase:"idle",elapsed:0});
  assert.equal(s.horde.nextElite,w.apres.eliteAt);
  // Les textes du moteur (console de Hadley) sont remplacés.
  s.player.x=op.breaker.x;s.player.y=op.breaker.y;
  const powered=interact(w,s);
  assert.equal(s.operations.phase,"powered");
  assert.notEqual(apresText(w,powered),powered);assert.doesNotMatch(apresText(w,powered),/Opérations/);
  s.player.x=centre.x+2;s.player.y=centre.y;
  const started=interact(w,s);
  assert.equal(s.operations.phase,"transferring");
  assert.notEqual(apresText(w,started),started);assert.doesNotMatch(apresText(w,started),/console/);
  assert.equal(apresText(w,objectivePoint(w,s,op.objective).label),centre.label);
  assert.equal(apresText(w,"Extraction réussie."),"Extraction réussie.");
  // Hors de portée, le décompte s'arrête ; à portée, il avance.
  stepWorld(w,s,{},1/30);
  const held=s.operations.elapsed;assert.ok(held>0);
  s.player.x=centre.x+op.range+3;
  stepWorld(w,s,{},1/30);
  assert.equal(s.operations.elapsed,held);
  assert.ok(!s.checked.includes(op.objective));
  assert.ok(load(s),"une tenue en cours se recharge");
  // Une élite décalée hors du rythme est refusée.
  const forge=(base,edit)=>{const x=JSON.parse(encodeWorld(base));edit(x);return decodeApres(JSON.stringify(x));};
  assert.equal(forge(s,x=>{x.horde.nextElite+=7;}),null);
  assert.equal(forge(s,x=>{x.horde.nextElite=1;}),null);
  // À la sortie suivante, l'heure de l'élite est celle de cette sortie.
  const {state:won}=apresTour(30,{stopAfter:1});
  assert.equal(advanceApres(won).horde.nextElite,APRES_WORLDS[1].apres.eliteAt);
});

// Sauvegarde telle que l'écrivait la première version : carte d'origine, dossier « version 1 ».
function v1Save(sortie=0,{death="normal",difficulty="veteran",seconds=20}={}){
  const w=APRES_WORLDS_V1[sortie],s=beginWorld(w);
  s.horde=hordeState();s.campaign={death,difficulty};
  s.apres={version:1,sortie,palier:w.apres.palier,sorties:0,
    roster:Object.fromEntries(s.squad.members.map(m=>[m.id,{lost:false,injured:false}])),history:[]};
  for(let i=0;i<seconds*30&&s.result==="playing";i++){stepWorld(w,s,{x:1,y:0},1/30);while(s.horde.offers.length)chooseHorde(s,0);}
  return {w,s};
}

test("Anciennes sauvegardes (version 1) : migrées à la lecture, jamais perdues ni corrompues",()=>{
  // Première sortie en cours : réglages conservés, sortie reprise au départ sur la nouvelle carte.
  const {w,s}=v1Save();
  assert.ok(decodeWorld(encodeWorld(s),w),"la sauvegarde d’origine est valide sur sa carte");
  assert.ok(s.time>10);
  const moved=decodeApres(encodeWorld(s));
  assert.ok(moved&&moved.migrated);
  assert.equal(moved.world,APRES_WORLDS[0]);
  assert.equal(moved.s.apres.version,APRES_VERSION);
  assert.deepEqual(moved.s.campaign,{death:"normal",difficulty:"veteran"});
  assert.equal(moved.s.time,0);assert.equal(moved.s.result,"playing");assert.deepEqual(moved.s.checked,[]);
  assert.deepEqual(moved.s.operations,{phase:"idle",elapsed:0});
  assert.match(APRES_MIGRATION_NOTE,/version précédente/);
  // L'état migré s'écrit, se relit sans nouvelle migration, et se joue.
  const storage=memoryStorage();storage.setItem(APRES_KEY,encodeWorld(s));
  const read=readApres(storage);
  assert.ok(read.migrated);
  assert.equal(writeApres(storage,read.s,encodeWorld(s)),"saved");
  const again=readApres(storage);
  assert.ok(again&&!again.migrated);assert.equal(again.s.apres.version,APRES_VERSION);
  stepWorld(again.world,again.s,{x:1,y:0},1/30);assert.ok(again.s.time>0);
  // Campagne avancée : rang de sortie, journal, équipe et progression conservés.
  const later=v1Save(1,{difficulty:"nightmare",seconds:0}).s;
  later.apres.sorties=1;later.apres.history=[{sortie:0,won:true,level:3,kills:40,home:1,lost:1}];
  later.apres.roster.medic.lost=true;later.apres.roster.scout.injured=true;
  Object.assign(later.horde,{level:3,levelUps:2,kills:40,xp:5});later.horde.ranks.damage=2;
  assert.ok(decodeWorld(encodeWorld(later),APRES_WORLDS_V1[1]),"sauvegarde avancée valide sur sa carte");
  const kept=decodeApres(encodeWorld(later));
  assert.ok(kept?.migrated);assert.equal(kept.world,APRES_WORLDS[1]);
  assert.deepEqual({...kept.s.apres,version:1},later.apres);
  assert.equal(kept.s.horde.level,3);assert.equal(kept.s.horde.kills,40);assert.equal(kept.s.horde.xp,5);assert.equal(kept.s.horde.ranks.damage,2);
  assert.deepEqual(kept.s.campaign,later.campaign);
  assert.equal(kept.s.horde.nextElite,APRES_WORLDS[1].apres.eliteAt);
  // Campagne close par une mort définitive : elle reste close après migration.
  const dead=v1Save(0,{death:"permanent",seconds:0}).s;
  idle(APRES_WORLDS_V1[0],dead);
  const closed=decodeApres(encodeWorld(dead));
  assert.ok(closed?.migrated&&apresClosed(closed.s));assert.equal(advanceApres(closed.s),null);
  // Une version 1 fabriquée reste refusée ; une version inconnue aussi ; un dossier version 1 sur la nouvelle carte aussi.
  const bad=JSON.parse(encodeWorld(s));bad.apres.sortie=2;
  assert.equal(decodeApres(JSON.stringify(bad)),null);
  const future=JSON.parse(encodeWorld(beginApres()));future.apres.version=3;
  assert.equal(decodeApres(JSON.stringify(future)),null);
  const mixed=JSON.parse(encodeWorld(beginApres()));mixed.apres.version=1;
  assert.equal(decodeApres(JSON.stringify(mixed)),null);
  // La clé de la campagne de Hadley n'est ni lue ni écrite.
  assert.equal(storage.getItem(CAREER_KEY),null);
});

test("Bilan final de campagne : compte rendu de détachement après la quatrième sortie, jamais avant",()=>{
  // À 60 pas par seconde, le pilote perd un équipier à la première sortie (pertes acceptées).
  const {state,route}=apresTour(60);
  const final=apresFinal(state),view=apresBilan(state);
  assert.ok(final);assert.deepEqual(view.final,final);
  assert.equal(view.next,"");assert.equal(view.finished,true);
  const lost=Object.values(apresReport(state).next.roster).filter(r=>r.lost).length;
  assert.equal(lost,route.sorties.reduce((n,r)=>n+r.lost,0));
  assert.equal(final.lost,lost);assert.equal(final.home,3-lost);
  assert.equal(final.kills,state.horde.kills);assert.equal(final.kills,route.final.kills);
  assert.equal(final.level,state.horde.level);
  assert.equal(final.sorties,4);assert.equal(final.failed,0);
  assert.deepEqual(final.team.map(m=>m.name),state.squad.members.map(m=>m.name));
  assert.equal(final.team.filter(m=>m.state==="perdu").length,lost);
  assert.equal(final.team.filter(m=>m.state==="blesse").length,final.injured);
  for(const m of final.team)assert.ok(["rentre","blesse","perdu"].includes(m.state)&&m.label);
  assert.match(final.lines[1],new RegExp("Rentrés : "+(3-lost)+"\\b.*Perdus : "+lost+"\\."));
  assert.match(final.lines[2],new RegExp("éliminés sur la campagne : "+state.horde.kills+"\\."));
  // Ton : un sursis dit sèchement. Ni triomphe, ni évacuation heureuse, ni personnage des œuvres.
  assert.match(final.lines.at(-1),/sursis, pas clôture/);
  for(const line of [final.title,...final.lines]){
    assert.equal(citesFilmCharacter(line),null,line);
    assert.doesNotMatch(line,/victoire|triomphe|sauvé|sains et saufs|bravo|félicitations|évacuation/i,line);
  }
  // Tous perdus : le chef rentre seul ; une sortie interrompue en chemin est comptée.
  const alone=structuredClone(state);
  for(const m of alone.squad.members)if(!alone.apres.roster[m.id].lost){m.recruited=true;m.hp=0;}
  alone.apres.sorties++;
  const grim=apresFinal(alone);
  assert.equal(grim.lost,3);assert.equal(grim.home,0);assert.match(grim.lines[3],/rentre seul/);
  assert.equal(grim.failed,1);assert.match(grim.lines[0],/Sorties engagées : 5, dont 1 interrompue\./);
  // Avant la dernière sortie, en cours de sortie, ou après une chute : aucun bilan final.
  const {state:third}=apresTour(30,{stopAfter:3});
  assert.equal(apresFinal(third),null);assert.equal(apresBilan(third).final,null);
  assert.equal(apresFinal(beginApres()),null);
  assert.equal(apresFinal(fall({death:"permanent"})),null);
  // Le bilan final survit à la relecture de la sauvegarde.
  assert.deepEqual(apresFinal(load(state).s),final);
});

test("Sauvegardes de version 2 à trois sorties : lisibles telles quelles, la quatrième sortie est offerte",()=>{
  // Campagne que l'ancienne forme tenait pour achevée : troisième sortie accomplie.
  const {state,storage}=apresTour(30,{stopAfter:3});
  const text=storage.getItem(APRES_KEY);
  assert.equal(JSON.parse(text).apres.version,2);assert.equal(APRES_VERSION,2);
  const read=readApres(storage);
  assert.ok(read&&!read.migrated);assert.equal(read.world,APRES_WORLDS[2]);
  assert.equal(apresFinished(read.s),false);assert.equal(apresClosed(read.s),false);
  assert.equal(apresNextLabel(read.s),"Sortie suivante");
  const next=advanceApres(read.s);
  assert.equal(next.worldId,"apres-4");assert.equal(next.apres.sortie,3);
  assert.equal(next.horde.level,state.horde.level);assert.equal(next.horde.kills,state.horde.kills);
  assert.deepEqual(next.apres.roster,apresReport(state).next.roster);
  assert.equal(writeApres(storage,next,text),"saved");
  assert.equal(readApres(storage).world,APRES_WORLDS[3]);
  // Une sortie en cours de l'ancienne forme (deuxième sortie accomplie) se relit de même.
  const {state:second}=apresTour(30,{stopAfter:2});
  assert.equal(load(second).world,APRES_WORLDS[1]);assert.equal(advanceApres(load(second).s).worldId,"apres-3");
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
  assert.match(apresCard(s).title,/^Sortie 1 \/ 4/);
  assert.match(apresSummary(s),/mort définitive · Vétéran/);
  assert.equal(apresReport(s),null);assert.equal(advanceApres(s),null);
  const caps=APRES_WORLDS.map(w=>campaignProfile("veteran",w.apres.palier).cap);
  assert.ok(caps[0]<caps[1]&&caps[1]<caps[2]&&caps[2]<=caps[3]);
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
    "objectif coché d’un autre monde":s=>{s.checked=[0,1,4];},
    "point à tenir coché sans tenue":s=>{s.checked=[3];},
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
