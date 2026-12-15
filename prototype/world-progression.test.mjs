// BL-LORE-18 — Campagne de Hadley de rang 1 : horde continue, XP, niveaux à trois offres,
// report entre sorties, migration des sauvegardes, mort définitive et ordre contextuel.
import {test} from "node:test";
import assert from "node:assert/strict";
import {hadley} from "./world-hadley.mjs";
import {beginWorld,stepWorld,encodeWorld,decodeWorld,nearbyAction,interact} from "./world-engine.mjs";
import {chooseChest,cancelChest,rewardCards,HORDE_PROTOCOLS} from "./world-rewards.mjs";
import {DIFFICULTIES} from "./difficulty.mjs";
import {startCareer,advanceCareer,careerReport,writeCareer,CAREER_KEY} from "./world-career.mjs";
import {HORDE,HORDE_UPGRADES,hordeNeeded,hordeNeed,hordeChoosing,chooseHorde,hadleyHorde} from "./world-horde.mjs";
import {CAMPAIGN_DIFFICULTY,CAMPAIGN_DIFFICULTIES,CAMPAIGN_SORTIES,campaignProfile,DEATH_MODES,campaignNeeded,campaignTuning,
  awaitingLaunch,launchCampaign,campaignClosed,closureReason,addClosure,inheritProgression,progressionSummary,contextOrder,contextCommand,
  CONTEXT_REACH} from "./world-progression.mjs";

const reload=s=>decodeWorld(encodeWorld(s),hadley);
// Joue une sortie sans objectif : le joueur tourne autour du départ et prend la première carte.
function play(s,seconds,{choose=true}={}){
  const log={offers:[],peak:0};
  for(let i=0;i<seconds*60&&s.result==="playing";i++){
    stepWorld(hadley,s,{x:Math.sin(i/200),y:Math.cos(i/170)},1/60);
    log.peak=Math.max(log.peak,s.horde.enemies.length);
    while(choose&&s.horde.offers.length){log.offers.push([...s.horde.offers]);chooseHorde(s,0);}
    if(!choose&&s.horde.offers.length)break;
  }
  return log;
}
function campaign(mode="normal",difficulty="colonial"){
  const s=startCareer(hadley);
  assert.ok(launchCampaign(s,mode,difficulty));
  return s;
}
function fall(s){s.hp=0;s.result="lost";return s;}

test("campagne : une campagne neuve porte la horde au niveau 1 et attend son réglage",()=>{
  const s=startCareer(hadley);
  assert.equal(s.horde.level,1);
  assert.equal(s.horde.xp,0);
  assert.ok(awaitingLaunch(s));
  assert.deepEqual(s.campaign,{death:"",difficulty:""});
  assert.equal(campaignTuning(s),campaignProfile("colonial",0),"avant le lancement, difficulté de référence");
  assert.ok(reload(s),"la campagne neuve se sauvegarde avant le choix du réglage");
  // L'exploration libre reste sans horde ni progression.
  const free=beginWorld(hadley);
  assert.equal(free.horde,undefined);
  assert.equal(free.campaign,undefined);
  assert.equal(campaignTuning(free),null);
  assert.equal(decodeWorld(JSON.stringify({...free,horde:s.horde}),hadley),null);
  assert.equal(decodeWorld(JSON.stringify({...free,campaign:{death:"normal",difficulty:"colonial"}}),hadley),null);
});

test("campagne : horde continue, tir automatique, XP par élimination et trois offres",()=>{
  const s=campaign();
  const log=play(s,150);
  assert.equal(s.result,"playing");
  assert.ok(s.horde.kills>0,"le tir automatique tue sans touche de tir");
  assert.ok(s.horde.levelUps>=1,"au moins un niveau en deux minutes et demie");
  assert.ok(log.offers.every(o=>o.length===3&&new Set(o).size===3&&o.every(id=>Object.hasOwn(HORDE_UPGRADES,id))));
  assert.ok(log.peak>0&&log.peak<=campaignTuning(s).cap);
  assert.equal(s.horde.hold,0,"la plateforme d'expédition n'existe pas en campagne");
  assert.ok(reload(s),"la sortie en cours se recharge");
});

test("campagne : une carte de niveau suspend le monde jusqu'au choix",()=>{
  const s=campaign();
  s.horde.xp=campaignNeeded(1);
  stepWorld(hadley,s,{},1/60);
  assert.equal(s.horde.offers.length,3);
  assert.ok(hordeChoosing(s));
  assert.ok(reload(s),"le choix en attente se sauvegarde");
  const t=s.time,id=s.horde.offers[0];
  stepWorld(hadley,s,{x:1},1/60);
  assert.equal(s.time,t);
  assert.ok(chooseHorde(s,0));
  assert.equal(s.horde.level,2);
  if(id!=="heal")assert.equal(s.horde.ranks[id],1);
  stepWorld(hadley,s,{x:1},1/60);
  assert.ok(s.time>t);
});

test("campagne : même graine, même résultat",()=>{
  const a=campaign(),b=campaign();
  play(a,90);play(b,90);
  assert.equal(encodeWorld(a),encodeWorld(b));
});

test("campagne : courbe d'XP propre, plus raide que celle de l'expédition",()=>{
  for(let level=1;level<=26;level++){
    assert.ok(campaignNeeded(level)>hordeNeeded(level));
    assert.ok(Number.isSafeInteger(campaignNeeded(level)));
    if(level>1)assert.ok(campaignNeeded(level)>campaignNeeded(level-1));
  }
  const s=campaign(),free=beginWorld(hadleyHorde);
  assert.equal(hordeNeed(s),campaignNeeded(1));
  assert.equal(hordeNeed(free),hordeNeeded(1));
  // Le profil d'expédition n'est pas modifié par la campagne.
  assert.equal(HORDE.cap,110);
});

test("campagne : l'intensité suit la difficulté et croît de la sortie 1 à la sortie 10",()=>{
  assert.deepEqual(CAMPAIGN_DIFFICULTIES.map(d=>d.id),DIFFICULTIES.map(d=>d.id));
  assert.deepEqual(Object.keys(CAMPAIGN_DIFFICULTY),DIFFICULTIES.map(d=>d.id));
  const ids=Object.keys(CAMPAIGN_DIFFICULTY);
  for(const [i,id] of ids.entries())for(let stage=0;stage<CAMPAIGN_SORTIES;stage++){
    const p=campaignProfile(id,stage);
    assert.ok(Number.isSafeInteger(p.cap)&&p.cap>0&&p.cap<=HORDE.cap&&p.rate>0&&p.rate<=1&&!p.vents);
    assert.equal(p.needed,campaignNeeded);
    assert.equal(campaignProfile(id,stage),p,"profil stable pour une même sortie");
    if(stage)assert.ok(p.cap>campaignProfile(id,stage-1).cap&&p.rate>campaignProfile(id,stage-1).rate);
    if(i)assert.ok(p.cap>=campaignProfile(ids[i-1],stage).cap&&p.rate>=campaignProfile(ids[i-1],stage).rate);
  }
  assert.deepEqual({...campaignProfile("recruit",0)},{cap:30,rate:.4,vents:false,loaderStrike:true,needed:campaignNeeded});
  // La dixième sortie en Cauchemar atteint le profil plein de l'Expédition de survie.
  assert.deepEqual({...campaignProfile("nightmare",9)},{cap:HORDE.cap,rate:1,vents:false,loaderStrike:true,needed:campaignNeeded});
  assert.equal(campaignProfile("nightmare",40),campaignProfile("nightmare",9));
  assert.equal(campaignProfile("facile",0),campaignProfile("colonial",0));
  // En jeu : plus de contacts envoyés en Cauchemar qu'en Recrue, et à la sortie 10 qu'à la sortie 1.
  const sent=(difficulty,stage)=>{
    const s=campaign("normal",difficulty);
    s.career.stage=stage;
    assert.equal(campaignTuning(s),campaignProfile(difficulty,stage));
    play(s,120);
    return s.horde.nextId;
  };
  const low=sent("recruit",0);
  assert.ok(sent("nightmare",0)>low);
  assert.ok(sent("recruit",9)>low);
});

test("campagne : une élite laisse un coffre, qui donne un rang puis une évolution gardée",()=>{
  const s=campaign();
  const elite=(id)=>{
    s.horde.enemies.push({id,kind:"elite",zone:s.zone,x:s.player.x+3,y:s.player.y,hp:1,heading:0,moving:false,elite:true});
    s.horde.nextId=Math.max(s.horde.nextId,id+1);
    for(let i=0;i<120&&!s.horde.rewards.chests.some(c=>c.id===id);i++)stepWorld(hadley,s,{},1/60);
    const chest=s.horde.rewards.chests.find(c=>c.id===id);
    assert.ok(chest,"le tir automatique abat l'élite et le coffre tombe");
    Object.assign(s.player,{x:chest.x,y:chest.y});
    assert.equal(nearbyAction(hadley,s)?.type,"hordeChest");
    assert.match(interact(hadley,s),/Coffre d’élite/);
    assert.ok(hordeChoosing(s));
    assert.ok(reload(s),"le coffre ouvert se sauvegarde");
  };
  elite(900);
  const first=rewardCards(s)[0].id;
  assert.ok(Object.hasOwn(HORDE_UPGRADES,first),"sans recette prête, le coffre offre des rangs");
  assert.ok(cancelChest(s));
  assert.equal(s.horde.rewards.chests.length,1,"refermer ne perd pas le coffre");
  assert.match(interact(hadley,s),/Coffre d’élite/);
  assert.ok(chooseChest(s,0));
  assert.equal(s.horde.ranks[first],1);
  assert.equal(s.horde.rewards.chests.length,0);
  // Recette de l'Éventail : Munitions perforantes 2 + Second canon 1.
  Object.assign(s.horde.ranks,{damage:2,multishot:1});
  elite(901);
  assert.deepEqual(rewardCards(s).map(c=>c.id),["fan"]);
  assert.ok(chooseChest(s,0));
  assert.deepEqual(s.horde.rewards.evolutions,["fan"]);
  assert.ok(reload(s));
  // L'évolution suit le joueur ; un coffre non ramassé reste sur la sortie.
  s.horde.rewards.chests.push({id:902,zone:s.zone,x:s.player.x+10,y:s.player.y});
  s.horde.kills++;s.horde.nextId=903;
  const next=advanceCareer(hadley,fall(s));
  assert.deepEqual(next.horde.rewards,{chests:[],pending:null,evolutions:["fan"]});
  assert.equal(next.horde.ranks.damage,2);
  assert.ok(reload(next));
  assert.equal(Object.keys(HORDE_PROTOCOLS).includes("fan"),true);
});

test("campagne : la progression passe à la sortie suivante, l'horloge repart de zéro",()=>{
  const s=campaign("normal");
  play(s,150);
  const {level,levelUps,kills,xp}=s.horde,ranks={...s.horde.ranks};
  assert.ok(level>1);
  fall(s);
  assert.ok(reload(s));
  const next=advanceCareer(hadley,s);
  assert.ok(next,"en campagne normale, la sortie est à refaire");
  assert.equal(next.career.stage,s.career.stage);
  assert.deepEqual({level:next.horde.level,levelUps:next.horde.levelUps,kills:next.horde.kills,xp:next.horde.xp},{level,levelUps,kills,xp});
  assert.deepEqual(next.horde.ranks,ranks);
  assert.equal(next.horde.elapsed,0);
  assert.deepEqual(next.horde.enemies,[]);
  assert.deepEqual(next.horde.offers,[]);
  assert.deepEqual(next.campaign,{death:"normal",difficulty:"colonial"});
  assert.equal(next.hp,100);
  const again=reload(next);
  assert.ok(again);
  assert.equal(again.horde.level,level);
  // La sortie suivante continue de faire progresser le même joueur.
  play(again,60);
  assert.ok(again.horde.kills>kills);
});

test("campagne : une jauge pleine en fin de sortie reste sous le seuil et se sauvegarde",()=>{
  const s=campaign();
  s.horde.xp=campaignNeeded(1)+5;
  fall(s);
  const next=advanceCareer(hadley,s);
  assert.equal(next.horde.xp,campaignNeeded(1)-1);
  assert.ok(reload(next));
  const store=new Map([[CAREER_KEY,"ancien"]]);
  assert.equal(writeCareer({getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},hadley,next,"ancien"),"saved");
});

test("campagne : une sauvegarde antérieure se charge au niveau 1, en campagne normale",()=>{
  for(const result of ["playing","lost"]){
    const s=startCareer(hadley);
    if(result==="lost")fall(s);
    const old=JSON.parse(encodeWorld(s));
    delete old.horde;delete old.campaign;
    const restored=decodeWorld(JSON.stringify(old),hadley);
    assert.ok(restored,"sauvegarde antérieure refusée · "+result);
    assert.equal(restored.horde.level,1);
    assert.equal(restored.horde.xp,0);
    assert.deepEqual(restored.campaign,{death:"normal",difficulty:"colonial"});
    assert.ok(!awaitingLaunch(restored));
    assert.ok(!campaignClosed(restored),"une ancienne campagne perdue reste à refaire");
    assert.ok(reload(restored));
    if(result==="playing"){play(restored,30);assert.ok(reload(restored));}
    else assert.ok(advanceCareer(hadley,restored));
  }
});

test("campagne : une progression incomplète ou falsifiée est refusée",()=>{
  const s=campaign();
  play(s,60);
  const tamper=change=>{const copy=JSON.parse(encodeWorld(s));change(copy);return decodeWorld(JSON.stringify(copy),hadley);};
  assert.ok(tamper(()=>{}));
  assert.equal(tamper(c=>{delete c.horde;}),null);
  assert.equal(tamper(c=>{delete c.campaign;}),null);
  assert.equal(tamper(c=>{c.campaign.death="facile";}),null);
  assert.equal(tamper(c=>{c.campaign.closed=false;}),null);
  assert.equal(tamper(c=>{c.campaign.difficulty="facile";}),null);
  assert.equal(tamper(c=>{c.campaign.difficulty="";}),null);
  assert.equal(tamper(c=>{c.campaign.death="";}),null);
  assert.equal(tamper(c=>{delete c.campaign.difficulty;}),null);
  assert.equal(tamper(c=>{c.horde.ranks.damage=99;}),null);
  assert.equal(tamper(c=>{c.horde.ranks.heal=1;}),null);
  assert.equal(tamper(c=>{c.horde.level++;}),null);
  assert.equal(tamper(c=>{c.horde.rewards.evolutions=["fan"];}),null,"évolution sans sa recette");
  assert.equal(tamper(c=>{c.horde.hold=1;}),null);
  assert.equal(tamper(c=>{c.horde.receipt=0;}),null);
  assert.equal(tamper(c=>{c.horde.xp=campaignNeeded(c.horde.level);c.horde.offers=[];}),null);
  assert.equal(tamper(c=>{c.horde.rewards.chests=[{id:c.horde.nextId,zone:c.zone,x:c.player.x,y:c.player.y}];}),null);
  assert.equal(tamper(c=>{c.horde.rewards.chests=[{id:1,zone:c.zone,x:0,y:0}];c.horde.enemies=[];}),null,"coffre dans un mur");
  assert.equal(tamper(c=>{
    const cap=campaignProfile("colonial",0).cap;
    c.horde.enemies=Array.from({length:cap+1},(_,i)=>({id:i+1,kind:"warrior",zone:c.zone,x:c.player.x+20,y:c.player.y,hp:30,heading:0,moving:false,elite:false}));
    c.horde.nextId=cap+2;
  }),null,"plafond de la sortie dépassé");
});

test("campagne : le réglage de mort se choisit une fois, au lancement",()=>{
  const s=startCareer(hadley);
  assert.deepEqual(Object.keys(DEATH_MODES),["normal","permanent"]);
  for(const bad of ["","facile",null,undefined,1,"toString"]){
    assert.equal(launchCampaign(s,bad,"colonial"),false);
    if(bad!==undefined)assert.equal(launchCampaign(s,"normal",bad),false);
  }
  assert.ok(awaitingLaunch(s));
  assert.deepEqual(s.campaign,{death:"",difficulty:""});
  assert.ok(launchCampaign(s,"permanent","veteran"));
  assert.equal(launchCampaign(s,"normal","recruit"),false,"non modifiable en cours de campagne");
  assert.deepEqual(s.campaign,{death:"permanent",difficulty:"veteran"});
  assert.deepEqual(reload(s).campaign,{death:"permanent",difficulty:"veteran"});
  assert.match(progressionSummary(s),/Niveau 1 · XP 0\/\d+ · 0 élimination · Campagne mort définitive · Vétéran/);
  assert.equal(launchCampaign(beginWorld(hadley),"normal","colonial"),false);
  // Sans difficulté précisée, celle de référence.
  const plain=startCareer(hadley);
  assert.ok(launchCampaign(plain,"normal"));
  assert.equal(plain.campaign.difficulty,"colonial");
  // Les deux réglages suivent la campagne d'une sortie à l'autre.
  assert.deepEqual(advanceCareer(hadley,fall(campaign("normal","nightmare"))).campaign,{death:"normal",difficulty:"nightmare"});
});

test("campagne : en mort définitive, la mort du joueur clôt la campagne et sa sauvegarde",()=>{
  const s=campaign("permanent");
  play(s,45);
  assert.ok(!campaignClosed(s));
  fall(s);
  assert.ok(campaignClosed(s));
  assert.equal(closureReason(s),"Mort définitive");
  assert.ok(careerReport(hadley,s),"le bilan reste consultable");
  for(const flag of [false,true,"frontier"])assert.equal(advanceCareer(hadley,s,flag),null);
  const saved=reload(s);
  assert.ok(saved,"la sauvegarde close se relit");
  assert.ok(campaignClosed(saved));
  assert.equal(advanceCareer(hadley,saved),null);
  // Aucune étape ne rouvre la sortie.
  const text=encodeWorld(saved);
  stepWorld(hadley,saved,{x:1},1/60);
  assert.equal(encodeWorld(saved),text);
  // Le réglage suit la campagne normale d'une sortie à l'autre sans jamais la clore.
  const normal=fall(campaign("normal"));
  assert.ok(!campaignClosed(normal));
  assert.equal(advanceCareer(hadley,normal).campaign.death,"normal");
  assert.ok(!campaignClosed(beginWorld(hadley)));
});

test("campagne : un second motif de clôture s'ajoute sans réécriture",()=>{
  const s=campaign("normal");
  assert.throws(()=>addClosure("terminal"),TypeError);
  const motif=state=>state.essaiTerminal?"Terminal de fin":"";
  addClosure(motif);addClosure(motif);
  assert.ok(!campaignClosed(s));
  s.essaiTerminal=true;
  assert.equal(closureReason(s),"Terminal de fin");
  fall(s);
  assert.equal(advanceCareer(hadley,s),null);
  delete s.essaiTerminal;
  assert.ok(advanceCareer(hadley,s));
  // Hors campagne, aucun motif ne s'applique.
  assert.equal(closureReason({...beginWorld(hadley),essaiTerminal:true}),"");
});

test("campagne : inheritProgression ne tire aucun nombre et n'emporte rien de la sortie",()=>{
  const s=campaign("permanent");
  play(s,60);
  const before=encodeWorld(s),next=inheritProgression(s,{});
  assert.equal(encodeWorld(s),before);
  assert.equal(next.horde.rng,s.horde.rng);
  assert.equal(next.horde.nextId,1);
  assert.equal(next.horde.cooldown,0);
  assert.deepEqual(next.horde.rewards,{chests:[],pending:null,evolutions:[]});
  assert.notEqual(next.horde.ranks,s.horde.ranks);
});

test("escouade : l'ordre contextuel rassemble, sinon bascule suivre et tenir",()=>{
  const s=campaign();
  assert.equal(contextOrder(s),"");
  assert.match(contextCommand(hadley,s),/Recrutez/);
  const team=s.squad.members;
  for(const m of team)Object.assign(m,{recruited:true,zone:s.zone,x:s.player.x+1,y:s.player.y});
  assert.equal(s.squad.order,"follow");
  assert.equal(contextOrder(s),"hold");
  assert.match(contextCommand(hadley,s),/Tenir la position/);
  assert.equal(s.squad.order,"hold");
  assert.equal(contextOrder(s),"follow");
  assert.match(contextCommand(hadley,s),/Suivre/);
  // Un équipier trop loin ou affecté : rassemblement.
  team[0].x=s.player.x+CONTEXT_REACH+1;
  assert.equal(contextOrder(s),"rally");
  team[0].x=s.player.x+1;
  team[1].task={order:"hold"};
  assert.equal(contextOrder(s),"rally");
  assert.match(contextCommand(hadley,s),/Rassemblement/);
  assert.equal(team[1].task,undefined);
  assert.equal(s.squad.order,"follow");
  // Un équipier à terre ou perdu ne compte pas.
  team[2].hp=0;team[2].x=s.player.x+50;
  assert.equal(contextOrder(s),"hold");
  s.career.roster[team[0].id].lost=true;team[0].x=s.player.x+50;
  assert.equal(contextOrder(s),"hold");
  assert.equal(contextCommand(hadley,{...beginWorld(hadley),squad:undefined}),"");
});

test("campagne : aux commandes du Power Loader, le pilote ne tire pas et l'engin frappe (BL-LORE-24)",()=>{
  // La sortie 2 se joue au Power Loader : l'engin se défend avec ses pinces, à courte portée.
  const seated=(world,s,kind,distance)=>{
    const seat=s.vehicles.findIndex(v=>v.kind===kind),v=s.vehicles[seat];
    s.seat=seat;Object.assign(s.player,{x:v.x,y:v.y});
    s.horde.nextSpawn=1e6;
    s.horde.enemies.push({id:1,kind:"warrior",zone:s.zone,x:v.x+Math.cos(v.heading)*distance,y:v.y+Math.sin(v.heading)*distance,
      hp:1,heading:0,moving:false,elite:false});
    s.horde.nextId=2;
    stepWorld(world,s,{},1/60);
    return s.horde.kills;
  };
  assert.equal(campaignProfile("colonial",0).loaderStrike,true);
  assert.equal(seated(hadley,campaign(),"loader",6),0,"hors de portée des pinces : le pilote ne tire pas");
  assert.equal(seated(hadley,campaign(),"loader",2.5),1,"à portée : l'engin frappe");
  assert.equal(seated(hadley,campaign(),"apc",2.5),0,"véhicule fermé : ni tir ni frappe");
  assert.equal(seated(hadleyHorde,beginWorld(hadleyHorde),"loader",2.5),0,"l'Expédition de survie garde sa règle");
});
