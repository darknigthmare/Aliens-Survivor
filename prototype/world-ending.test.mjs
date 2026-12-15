import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {hadley as world} from "./world-hadley.mjs";
import {encodeWorld,decodeWorld,stepWorld,interact,nearbyAction} from "./world-engine.mjs";
import {CAREER_KEY,MISSIONS,startCareer,advanceCareer,careerFinished,careerReport,trainMember,writeCareer} from "./world-career.mjs";
import {atBase,baseAction,baseOptions} from "./world-base.mjs";
import {frontierEnding} from "./world-frontier.mjs";
import {mobilize} from "./world-specialists.mjs";
import {TENTH_STAGE,ENDING_SOURCES,ENDING_MATERIAL,endingFacts,endingReason,endingUnlocked,endingTerminal,endingClosed,
  latchEnding,triggerEnding,validEnding,validCrew,interimReview,finalReview,INTERIM_TEXTS} from "./world-ending.mjs";
import {drawEndingTerminal} from "./world-ending-art.mjs";
import {fifthDebrief,frontierTour} from "../scripts/sim_frontier_v140.mjs";

// Instantanés obtenus par les commandes du jeu, mis en cache une fois.
const saves=new Map();
function read(tag){
  if(!saves.size){
    const {terminal}=fifthDebrief(30);
    saves.set("5complete",encodeWorld(terminal));
    frontierTour(30,terminal,{observe(_,s,phase){saves.set((s.career.stage+1)+phase,encodeWorld(s));}});
  }
  const s=decodeWorld(saves.get(tag),world);
  assert.ok(s,tag);
  return s;
}
const reload=s=>decodeWorld(encodeWorld(s),world);
const storage=()=>{const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)};};
function strained(){
  const s=startCareer(world);
  mobilize(world,s);
  assert.equal(s.squad.members.length,6);
  for(const m of s.squad.members)s.career.roster[m.id].injured=true;
  return s;
}

test("la décision est pure : une condition vraie suffit, une condition sans état ne débloque rien",()=>{
  assert.equal(TENTH_STAGE,MISSIONS.length-1);
  const none={tenth:false,base:false,team:false,alert:false};
  assert.equal(endingReason(none),"");
  assert.equal(endingReason(null),"");
  for(const id of ["tenth","base","team","alert"])assert.equal(endingReason({...none,[id]:true}),id);
  assert.equal(endingReason({tenth:false,base:null,team:false,alert:null}),"");
  assert.equal(endingReason({...none,team:true,alert:true}),"team");
  // BL-LORE-25 et 26 : le générateur principal porte la condition « base »,
  // le niveau d'alerte de campagne la condition « alert ».
  assert.match(ENDING_SOURCES.base,/generator\.hp/);assert.match(ENDING_SOURCES.alert,/alert\.level/);
  const facts=endingFacts(startCareer(world));
  assert.deepEqual(facts,{tenth:false,base:false,team:false,alert:false});
});

test("une campagne neuve ne montre aucun terminal et ne porte aucun état de fin",()=>{
  const s=startCareer(world);
  assert.equal(validCrew(s),7);
  assert.equal(endingUnlocked(s),"");
  assert.equal(endingTerminal(s,true).visible,false);
  assert.equal(triggerEnding(s,true),null);
  assert.equal(baseAction(world,s,"ops","ending"),null);
  assert.ok(!baseOptions(world,s,"ops").some(o=>o.id==="ending"));
  for(let i=0;i<120;i++)stepWorld(world,s,{},1/60);
  assert.ok(!Object.hasOwn(s,"ending"));
  assert.ok(!encodeWorld(s).includes('"ending"'));
  assert.ok(reload(s));
});

test("les quatre dénouements sont des bilans intermédiaires : même calcul, campagne ouverte",()=>{
  const s=read("10complete");
  for(const links of [1,2,3]){
    s.frontier.links=links;
    const review=interimReview(s),old=frontierEnding(s);
    assert.equal(review.id,old.id);
    // Textes réécrits : sursis et rapport militaire, sans évacuation annoncée.
    assert.equal(review.title,INTERIM_TEXTS[old.id].title);assert.equal(review.text,INTERIM_TEXTS[old.id].text);
    assert.equal(review.label,"Bilan intermédiaire");assert.equal(review.closes,false);
  }
  s.frontier.reserves=2;assert.equal(interimReview(s).id,"echo");
  assert.deepEqual(Object.keys(INTERIM_TEXTS).sort(),["dawn","echo","passage","refuge"]);
  for(const t of Object.values(INTERIM_TEXTS)){
    assert.match(t.text,/^Rapport de sortie\. /);
    assert.doesNotMatch(t.title+" "+t.text,/famill|évacu|montent à bord|sauvé/i);
  }
  s.result="lost";assert.equal(interimReview(s),null);
  const end=read("10complete");
  assert.ok(careerFinished(end));
  assert.equal(endingClosed(end),false);
  assert.ok(!Object.hasOwn(end,"ending"));
});

test("la dixième sortie débloque le terminal sans jamais le déclencher",()=>{
  assert.equal(endingTerminal(read("9complete")).visible,false);
  assert.equal(endingTerminal(read("10ready")).visible,false);
  const s=read("10complete");
  assert.equal(endingFacts(s).tenth,true);
  const t=endingTerminal(s);
  assert.ok(t.visible&&!t.closed&&!t.locked);assert.equal(t.cause,"tenth");
  // Relire, sauvegarder et consulter le bilan ne ferment rien.
  const raw=encodeWorld(s);
  stepWorld(world,s,{},1/60);latchEnding(s);careerReport(world,s);finalReview(s);
  assert.equal(encodeWorld(reload(s)),raw);
  assert.equal(finalReview(s),null);
});

test("sauvegarde avant et après le déclenchement au terminal de la dixième sortie",()=>{
  const s=read("10complete"),store=storage(),before=encodeWorld(s);
  store.setItem(CAREER_KEY,before);
  assert.ok(decodeWorld(before,world));
  const next=structuredClone(s);
  next.defense.items.push({id:1,kind:"barricade",zone:"lv426",x:0,y:0,radius:1.5,heading:0,hp:120,flash:0,cost:3});
  const message=baseAction(world,next,"ops","ending");
  assert.match(message,/close/);
  assert.equal(writeCareer(store,world,next,before),"saved");
  const after=store.getItem(CAREER_KEY);
  assert.notEqual(after,before);
  const closed=decodeWorld(after,world);
  assert.ok(closed);assert.ok(endingClosed(closed));
  assert.equal(encodeWorld(closed),after);
  const k=closed.ending.closed;
  assert.equal(k.cause,"tenth");assert.equal(k.stage,9);assert.equal(k.passengers,0);assert.equal(k.defenses,1);
  assert.deepEqual(closed.defense.items,[]);
  assert.deepEqual([...k.dead,...k.fallen].sort(),closed.squad.members.map(m=>m.id).sort());
  assert.deepEqual(k.material,{loader:"kept",winch:"kept",generator:"kept",cradles:"kept",
    dropship:"departed",apc:"destroyed",defenses:"destroyed",posts:"destroyed"});
  // Une campagne close ne se reprend pas ; son bilan reste consultable.
  for(const mode of [false,true,"frontier"])assert.equal(advanceCareer(world,closed,mode),null);
  assert.equal(triggerEnding(closed,true),null);
  assert.equal(baseAction(world,closed,"ops","ending"),null);
  assert.equal(trainMember(closed,"marine","heal"),false);
  assert.equal(interact(world,closed),"");
  stepWorld(world,closed,{x:1},1/60);
  assert.equal(encodeWorld(closed),after);
  const t=endingTerminal(closed);
  assert.ok(t.visible&&t.closed&&t.locked);
  const review=finalReview(closed);
  assert.match(review.text,/La colonie reste silencieuse\. Une autre unité viendra\./);
  assert.equal(review.lines.length,4);
  assert.match(review.lines[0],/Power Loader, treuil, groupe électrogène et berceaux du chantier/);
  assert.match(review.lines[1],/Cheyenne, sans passager/);
  assert.match(review.lines[2],/APC M577, 1 défense posée et postes de secours/);
  assert.ok(Object.values(review.team).every(text=>/Mort|Perdu/.test(text)));
  assert.equal(interimReview(closed).label,"Bilan intermédiaire");
  // La sauvegarde d'avant reste lisible et ouverte.
  assert.ok(!endingClosed(decodeWorld(before,world)));
});

test("une équipe réduite à un seul membre valide débloque le terminal et le garde débloqué",()=>{
  const s=strained();
  assert.equal(validCrew(s),1);
  assert.equal(endingFacts(s).team,true);
  assert.ok(!Object.hasOwn(s,"ending"));
  stepWorld(world,s,{},1/60);
  assert.deepEqual(s.ending,{version:1,unlocked:"team",closed:null});
  for(const m of s.squad.members)s.career.roster[m.id].injured=false;
  assert.equal(validCrew(s),7);
  assert.equal(endingUnlocked(s),"team");
  const saved=reload(s);
  assert.ok(saved);assert.equal(saved.ending.unlocked,"team");
  // Le déblocage suit la campagne à la sortie suivante, sans la clore.
  saved.hp=0;saved.result="lost";
  assert.match(endingTerminal(saved,true).locked,/Liaison perdue/);
  assert.equal(triggerEnding(saved,true),null);
  const retry=advanceCareer(world,reload(saved));
  assert.deepEqual(retry.ending,{version:1,unlocked:"team",closed:null});
  assert.ok(reload(retry));
  // Trois équipiers blessés sans avoir appelé les spécialistes : pas de déblocage.
  const three=startCareer(world);
  for(const m of three.squad.members)three.career.roster[m.id].injured=true;
  assert.equal(validCrew(three),4);
  // Cinq équipiers sur six hors de combat ne suffisent pas.
  const five=strained();five.career.roster[five.squad.members[0].id].injured=false;
  stepWorld(world,five,{},1/60);
  assert.ok(!Object.hasOwn(five,"ending"));
});

test("déclenchement en cours de sortie : à pied à la base seulement, et la sortie s'arrête",()=>{
  const s=strained();
  stepWorld(world,s,{},1/60);
  assert.ok(atBase(world,s));
  const away=structuredClone(s);
  away.player.x+=40;
  assert.ok(!atBase(world,away));
  assert.match(endingTerminal(away,atBase(world,away)).locked,/plateforme/);
  assert.equal(baseAction(world,away,"ops","ending"),null);
  assert.ok(!endingClosed(away));
  const before=encodeWorld(s);
  assert.ok(decodeWorld(before,world));
  assert.match(baseAction(world,s,"ops","ending"),/close/);
  assert.equal(s.result,"lost");assert.equal(s.hp,0);
  const closed=reload(s);
  assert.ok(closed);
  assert.equal(closed.ending.closed.cause,"team");
  assert.equal(closed.ending.closed.dead.length,6);
  assert.equal(advanceCareer(world,closed),null);
  assert.equal(nearbyAction(world,closed),undefined);
  assert.match(finalReview(closed).lines[3],/7 morts au terminal, 0 perte avant la fin/);
});

test("une ancienne sauvegarde se charge ; un état de fin fabriqué est refusé",()=>{
  for(const tag of ["5complete","9complete","10ready","10complete"]){
    const old=read(tag);
    assert.ok(!Object.hasOwn(old,"ending"),tag);
    assert.ok(validEnding(old));
  }
  const closed=read("10complete");
  triggerEnding(closed);
  assert.ok(reload(closed));
  const patches=[
    s=>{s.ending.version=2;},
    s=>{s.ending.extra=1;},
    s=>{s.ending.unlocked="alert";},
    s=>{s.ending.unlocked="team";},
    s=>{s.ending.closed.cause="base";},
    s=>{s.ending.closed.cause="team";},
    s=>{s.ending.closed.passengers=1;},
    s=>{s.ending.closed.material.apc="kept";},
    s=>{s.ending.closed.material.dropship="kept";},
    s=>{s.ending.closed.dead.pop();},
    s=>{s.ending.closed.sorties++;},
    s=>{s.ending.closed.defenses=7;},
    s=>{s.ending.closed=null;},
    s=>{delete s.ending.closed.material;}
  ];
  for(const [i,patch] of patches.entries()){
    const broken=structuredClone(closed);patch(broken);
    assert.equal(reload(broken),null,"cas "+i);
  }
  // Hors campagne, ou avant la dixième sortie, une clôture « dixième » est refusée.
  const nine=read("9complete");
  nine.ending=structuredClone(closed.ending);
  assert.equal(reload(nine),null);
  const fake=startCareer(world);
  fake.ending={version:1,unlocked:"",closed:null};
  assert.equal(reload(fake),null);
});

test("le bilan final ne nomme aucun personnage de film et le code reste déterministe",()=>{
  const s=read("10complete");triggerEnding(s);
  const r=finalReview(s),text=[r.title,r.cause,r.text,...r.lines,...Object.values(r.team)].join(" ");
  assert.doesNotMatch(text,/Ripley|Hicks|Newt|Burke|Bishop|Gorman|Hudson|Vasquez|Apone|Drake|Ferro|Dietrich|Frost|Spunkmeyer|Wierzbowski|Crowe|Jorden/i);
  assert.equal(ENDING_MATERIAL.filter(m=>m.fate==="kept").length,4);
  for(const file of ["world-ending.mjs","world-ending-art.mjs"]){
    const source=readFileSync(new URL("./"+file,import.meta.url),"utf8");
    assert.doesNotMatch(source,/Math\.random|Date\.now|performance\.now/);
  }
});

test("le pictogramme du terminal se dessine en formes simples, à l'identique d'un appel à l'autre",()=>{
  function paint(armed){
    const calls=[],ctx=new Proxy({},{get:(_,k)=>(...args)=>{calls.push([k,...args]);},set:(_,k,v)=>{calls.push([k,v]);return true;}});
    drawEndingTerminal(ctx,120,72,armed);
    assert.equal(calls.filter(([k])=>k==="save").length,1);
    assert.equal(calls.filter(([k])=>k==="restore").length,1);
    assert.ok(!calls.some(([k])=>k==="drawImage"||k==="fillText"));
    return calls;
  }
  assert.deepEqual(paint(false),paint(false));
  assert.notDeepEqual(paint(false),paint(true));
});
