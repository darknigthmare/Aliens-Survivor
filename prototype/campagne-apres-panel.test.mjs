// BL-LORE-16 : lien à l'accueil, écran de lancement et bilan de sortie de la campagne « Après ».
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {APRES_WORLDS,APRES_SQUAD} from "./world-apres.mjs";
import {beginApres,advanceApres,apresReport,apresLaunch,apresChoices,apresBilan,apresCard} from "./campagne-apres-v142.mjs";
import {stepWorld} from "./world-engine.mjs";
import {chooseHorde} from "./world-horde.mjs";
import {DEATH_MODES,CAMPAIGN_DIFFICULTY} from "./world-progression.mjs";
import {DEFAULT_DIFFICULTY} from "./difficulty.mjs";
import {FRAMES,frameOfLink} from "./mission-frame.mjs";
import {apresTour} from "../scripts/sim_campagne_apres_v142.mjs";

const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
function fall(options){
  const s=beginApres(options),w=APRES_WORLDS[s.apres.sortie];
  while(s.result==="playing"&&s.time<900){
    stepWorld(w,s,{},1/30);
    while(s.horde.offers.length)chooseHorde(s,0);
  }
  assert.equal(s.result,"lost");
  return s;
}

test("Accueil : un lien vers la campagne « Après », au cadre « Après le film »",()=>{
  const html=read("./accueil.html");
  const link=html.match(/<a data-apres="campagne" href="\.\/expedition\.html\?([^"]+)">(.*?)<\/a>/);
  assert.ok(link,"lien absent");
  const search=link[1].replaceAll("&amp;","&");
  assert.equal(new URLSearchParams(search).get("campagne"),"apres");
  assert.equal(frameOfLink(search),FRAMES.after);
  assert.match(link[2],/Après le film/);
  // Le lien suit les listes de campagne, avant l'exploration libre.
  assert.ok(html.indexOf('id="campaign"')<html.indexOf('id="campagne-apres"'));
  assert.ok(html.indexOf('id="campagne-apres"')<html.indexOf("Exploration libre · mode bonus"));
  assert.match(html,/id="campagne-apres"[\s\S]*?BLOCKOUT|BLOCKOUT[\s\S]*?id="campagne-apres"/);
});

test("Lancement : l’écran s’ouvre sans paramètre, une adresse valide lance directement",()=>{
  const q=text=>new URLSearchParams(text);
  assert.deepEqual(apresLaunch(q("campagne=apres")),{death:"normal",difficulty:DEFAULT_DIFFICULTY,direct:false});
  assert.deepEqual(apresLaunch(q("mort=permanent")),{death:"permanent",difficulty:DEFAULT_DIFFICULTY,direct:true});
  assert.deepEqual(apresLaunch(q("difficulte=nightmare")),{death:"normal",difficulty:"nightmare",direct:true});
  assert.deepEqual(apresLaunch(q("mort=permanent&difficulte=recruit")),{death:"permanent",difficulty:"recruit",direct:true});
  // Valeurs inconnues ou héritées d'Object.prototype : écran de lancement, réglages par défaut.
  for(const bad of ["mort=toString&difficulte=constructor","mort=&difficulte=","mort=PERMANENT"])
    assert.deepEqual(apresLaunch(q(bad)),{death:"normal",difficulty:DEFAULT_DIFFICULTY,direct:false},bad);
  assert.equal(apresLaunch(null).direct,false);
  // Chaque choix proposé lance une campagne valide ; tout réglage de l'écran est accepté par beginApres.
  const choices=apresChoices();
  assert.deepEqual(choices.death.map(c=>c[0]),Object.keys(DEATH_MODES));
  assert.deepEqual(choices.difficulty.map(c=>c[0]),Object.keys(CAMPAIGN_DIFFICULTY));
  for(const [death] of choices.death)for(const [difficulty,label] of choices.difficulty){
    const s=beginApres({death,difficulty});
    assert.deepEqual(s.campaign,{death,difficulty});
    assert.ok(label);
  }
  assert.ok(beginApres(apresLaunch(q("mort=permanent&difficulte=veteran"))));
});

test("Bilan : un équipier par ligne, niveau, éliminations et bouton de suite",()=>{
  assert.equal(apresBilan(beginApres()),null,"aucun bilan en cours de sortie");
  const {state:won}=apresTour(60,{stopAfter:1});
  const view=apresBilan(won),report=apresReport(won);
  assert.equal(view.next,"Sortie suivante");
  assert.equal(view.won,true);assert.equal(view.closed,false);
  assert.match(view.title,/^Sortie 1 \/ \d · .+ · accomplie$/);
  assert.equal(view.level,won.horde.level);assert.equal(view.kills,won.horde.kills);assert.equal(view.sortieKills,won.kills);
  assert.match(view.figures,new RegExp("^Niveau "+won.horde.level+" · "+won.kills+" élimination"));
  assert.deepEqual(view.team.map(m=>m.name),[...APRES_SQUAD]);
  assert.equal(view.team.filter(m=>m.state==="rentre"||m.state==="blesse").length,report.log.home+report.team.filter(t=>t.status==="Récupéré blessé").length);
  for(const m of view.team)assert.ok(["rentre","blesse","perdu","reserve"].includes(m.state)&&m.label,m.name);
  // Sans recrue : toute l'équipe reste en réserve.
  const {state:alone}=apresTour(60,{stopAfter:1,crew:0});
  assert.deepEqual(apresBilan(alone).team.map(m=>m.state),["reserve","reserve","reserve"]);
  // Chute en campagne normale : la sortie est à refaire.
  const lost=fall({death:"normal"}),again=apresBilan(lost);
  assert.equal(again.next,"Refaire la sortie");assert.equal(again.won,false);
  assert.match(again.title,/interrompue$/);
  // Mort définitive : aucun bouton de suite.
  const closed=apresBilan(fall({death:"permanent"}));
  assert.equal(closed.next,"");assert.equal(closed.closed,true);
});

test("Bilan : un équipier tombé est perdu, puis reste perdu aux sorties suivantes",()=>{
  const s=beginApres(),member=s.squad.members[0];
  member.recruited=true;member.hp=0;s.hp=0;s.result="lost";
  const view=apresBilan(s);
  assert.equal(view.team[0].state,"perdu");assert.equal(view.team[0].label,"Perdu");
  const next=advanceApres(s);
  assert.equal(next.apres.roster[member.id].lost,true);
  next.hp=0;next.result="lost";
  const later=apresBilan(next);
  assert.equal(later.team[0].state,"perdu");
  assert.match(later.team[0].label,/sortie précédente/);
});

// Document minimal : assez pour exercer le panneau sans navigateur.
function fakeDocument(){
  const nodes=new Map();
  const make=()=>({textContent:"",hidden:false,dataset:{},children:[],attributes:{},focused:false,
    setAttribute(k,v){this.attributes[k]=v;},replaceChildren(...c){this.children=c;},append(...c){this.children.push(...c);},
    focus(){this.focused=true;},open:false,showModal(){this.open=true;},close(){this.open=false;}});
  return {nodes,getElementById(id){if(!nodes.has(id))nodes.set(id,make());return nodes.get(id);},createElement:make};
}

test("Panneau : le lancement transmet les deux réglages choisis, le bilan affiche l’équipe",async()=>{
  const html=read("./expedition.html");
  for(const id of ["panel","title","brief","launch","death-modes","difficulty-modes","bilan","figures","team","final","feedback","close","go"])
    assert.match(html,new RegExp('id="apres-'+id+'"'),id);
  assert.match(html,/campagne-apres-panel\.css/);assert.match(html,/id="apres-team-titre"/);
  assert.match(read("./world-view.mjs"),/apresConsole\(/);
  const doc=fakeDocument(),before=globalThis.document;
  globalThis.document=doc;
  try{
    const {apresConsole}=await import("./campagne-apres-panel.mjs");
    const calls=[],ui=apresConsole((death,difficulty)=>calls.push([death,difficulty]),()=>calls.push("next"));
    const at=id=>doc.getElementById("apres-"+id);
    ui.launch(apresCard(beginApres()),apresLaunch(new URLSearchParams("")));
    assert.equal(ui.panel.open,true);
    assert.equal(at("launch").hidden,false);assert.equal(at("bilan").hidden,true);
    assert.equal(at("go").textContent,"Commencer la campagne");
    assert.equal(at("death-modes").children.length,2);assert.equal(at("difficulty-modes").children.length,4);
    const pressed=host=>at(host).children.filter(b=>b.attributes["aria-pressed"]==="true").map(b=>b.dataset.value);
    assert.deepEqual(pressed("death-modes"),["normal"]);assert.deepEqual(pressed("difficulty-modes"),[DEFAULT_DIFFICULTY]);
    // Échap ne referme pas l'écran de lancement.
    let prevented=false;ui.panel.oncancel({preventDefault(){prevented=true;}});assert.equal(prevented,true);
    at("death-modes").children.find(b=>b.dataset.value==="permanent").onclick();
    at("difficulty-modes").children.find(b=>b.dataset.value==="nightmare").onclick();
    assert.deepEqual(pressed("death-modes"),["permanent"]);
    at("go").onclick();
    assert.deepEqual(calls,[["permanent","nightmare"]]);
    assert.ok(beginApres({death:calls[0][0],difficulty:calls[0][1]}));
    // Bilan : une ligne par équipier, bouton de suite, fermeture permise.
    const view=apresBilan(fall({death:"normal"}));
    ui.bilan(view);
    assert.equal(at("launch").hidden,true);assert.equal(at("bilan").hidden,false);
    assert.equal(at("team").children.length,3);
    assert.equal(at("go").textContent,"Refaire la sortie");assert.equal(at("go").hidden,false);
    prevented=false;ui.panel.oncancel({preventDefault(){prevented=true;}});assert.equal(prevented,false);
    at("go").onclick();assert.equal(calls.at(-1),"next");
    ui.bilan(apresBilan(fall({death:"permanent"})));
    assert.equal(at("go").hidden,true);
    ui.error("Journal indisponible.");assert.equal(at("feedback").textContent,"Journal indisponible.");
    // Bilan de sortie ordinaire : pas de compte rendu de campagne.
    assert.equal(at("final").hidden,true);assert.equal(at("final").children.length,0);
    // Dernière sortie accomplie : compte rendu de campagne (titre, lignes, état final de chaque équipier).
    const last=apresBilan(apresTour(30).state);
    assert.ok(last.final);
    ui.bilan(last);
    assert.equal(at("final").hidden,false);assert.equal(at("go").hidden,true);
    const shown=at("final").children;
    assert.equal(shown[0].textContent,last.final.title);
    assert.deepEqual(shown.slice(1,-1).map(n=>n.textContent),last.final.lines);
    assert.deepEqual(shown.at(-1).children.map(li=>li.dataset.state),last.final.team.map(m=>m.state));
    // Défaut D7 : l'équipe n'est listée qu'une fois au bilan final (liste de sortie vide et masquée).
    assert.equal(at("team").hidden,true);assert.equal(at("team-titre").hidden,true);assert.equal(at("team").children.length,0);
    const noms=[...at("team").children,...shown.at(-1).children].map(li=>li.children[0].textContent);
    assert.equal(new Set(noms).size,noms.length,"un équipier n'apparaît qu'une fois");
    ui.bilan(apresBilan(fall({death:"normal"})));
    assert.equal(at("team").hidden,false);assert.equal(at("team").children.length,3);
  }finally{globalThis.document=before;}
});
