// BL-LORE-16 / BL-LORE-23 — Campagne « Après » : quatre sorties enchaînées sur la carte de
// world-apres.mjs. Module pur : ni DOM ni canvas. État propre (« s.apres ») et clé de sauvegarde
// propre ; la campagne de Hadley (world-career.mjs) n'est pas touchée.
// Réutilisé tel quel : horde, XP, cartes de niveau, coffres d'élite (world-horde.mjs,
// world-rewards.mjs), difficulté et mode de mort (world-progression.mjs), escouade (world-squad.mjs).
// Classement : mécanique ORIGINALE (ORI) sur des lieux du film et du jeu sous licence de 2013.
// Toutes les valeurs sont PROVISOIRES : aucune n'a été réglée en jeu.
import {beginWorld,encodeWorld,decodeWorld,getZone,clearSight} from "./world-engine.mjs";
import {hordeState,HORDE} from "./world-horde.mjs";
import {HORDE_UPGRADES} from "./world-rewards.mjs";
import {inheritProgression,campaignNeeded,DEATH_MODES,CAMPAIGN_DIFFICULTY,CAMPAIGN_DIFFICULTIES} from "./world-progression.mjs";
import {DEFAULT_DIFFICULTY} from "./difficulty.mjs";
import {APRES_WORLDS,APRES_SORTIES} from "./world-apres.mjs";
import {APRES_WORLDS_V1} from "./world-apres-v1.mjs";

export const APRES_KEY="aliens-survivor-campagne-apres-1";
export const APRES_HISTORY=6;
// Version du dossier « s.apres ». 1 : trois sorties à deux objectifs (première version). 2 : sorties
// à quatre objectifs, point à tenir, élite. Une sauvegarde de version 1 est MIGRÉE à la lecture.
// La quatrième sortie n'ajoute aucun champ : la version reste 2. Une campagne de version 2 achevée
// à la troisième sortie se relit telle quelle et propose la quatrième (« Sortie suivante »).
export const APRES_VERSION=2;
export const APRES_MIGRATION_NOTE="Sauvegarde d’une version précédente : les sorties ont changé. La sortie en cours repart de l’aire de pose ; niveau, équipe et réglages sont conservés.";
// Bornes de vraisemblance d'une sauvegarde : au plus 18 XP par élimination (élite), et un débit
// d'éliminations borné par la cadence maximale du directeur de horde (moins de 5 contacts par seconde).
const XP_PER_KILL=18, KILLS_PER_SECOND=6, RALLY=7, REACH=2.8;
const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const count=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const last=APRES_WORLDS.length-1;

export const apresWorld=s=>APRES_WORLDS[s?.apres?.sortie]??null;
export const apresFinished=s=>!!s?.apres&&s.apres.sortie===last&&s.result==="complete";
// Deux clôtures : la dernière sortie accomplie, ou la chute du joueur en mort définitive.
export const apresClosed=s=>!!s?.apres&&(apresFinished(s)||(s.campaign?.death==="permanent"&&s.result==="lost"));

// Départ d'une sortie : la première élite est attendue à l'heure fixée par la sortie.
function prepare(world,s){
  s.horde.nextElite=world.apres.eliteAt;
  return s;
}
// Mode de mort et difficulté se choisissent au lancement, une seule fois.
export function beginApres({death="normal",difficulty=DEFAULT_DIFFICULTY}={}){
  if(typeof death!=="string"||!Object.hasOwn(DEATH_MODES,death)||
     typeof difficulty!=="string"||!Object.hasOwn(CAMPAIGN_DIFFICULTY,difficulty))return null;
  const world=APRES_WORLDS[0],s=beginWorld(world);
  s.horde=hordeState();
  s.campaign={death,difficulty};
  prepare(world,s);
  s.apres={version:APRES_VERSION,sortie:0,palier:world.apres.palier,sorties:0,
    roster:Object.fromEntries(s.squad.members.map(m=>[m.id,{lost:false,injured:false}])),history:[]};
  return s;
}

const atRally=(world,s,m)=>m.zone===s.zone&&!m.aboard&&Math.hypot(m.x-s.player.x,m.y-s.player.y)<=RALLY&&
  clearSight(getZone(world,s.zone),s.player,m);

// Bilan d'une sortie terminée : projection pure, rien n'est écrit. « next » est le dossier de la
// sortie suivante (ou de la même sortie, à refaire, après une chute en campagne normale).
export function apresReport(s){
  const world=apresWorld(s);
  if(!world||s.result==="playing")return null;
  const a=structuredClone(s.apres),won=s.result==="complete",team=[];
  const log={sortie:a.sortie,won,level:s.horde.level,kills:s.horde.kills,home:0,lost:0};
  for(const m of s.squad.members){
    const r=a.roster[m.id];
    if(r.lost)continue;
    let status="En réserve";
    if(!m.recruited){
      if(won)r.injured=false; // Une sortie complète à l'infirmerie soigne aussi une blessure.
    }else if(!m.hp){
      r.lost=true;r.injured=false;log.lost++;status="Perdu définitivement";
    }else if(won&&atRally(world,s,m)){
      log.home++;r.injured=r.injured||m.hp<m.maxHp*.5;status=r.injured?"Évacué blessé":"Évacué";
    }else{
      r.injured=true;status="Récupéré blessé";
    }
    team.push({id:m.id,name:m.name,status});
  }
  a.sorties++;a.history=[...a.history.slice(1-APRES_HISTORY),log];
  if(won&&a.sortie<last)a.sortie++;
  a.palier=APRES_WORLDS[a.sortie].apres.palier;
  return {next:a,team,log,won,finished:apresFinished(s),closed:apresClosed(s)};
}

// Sortie suivante après une réussite ; même sortie après une chute en campagne normale ; null si
// la campagne est close (dernière sortie accomplie, ou mort définitive).
export function advanceApres(s){
  const report=apresReport(s);
  if(!report||report.closed)return null;
  const next=beginWorld(APRES_WORLDS[report.next.sortie]);
  next.apres=report.next;
  // niveau, XP, rangs, évolutions, éliminations, difficulté, mode de mort
  return prepare(APRES_WORLDS[report.next.sortie],inheritProgression(s,next));
}

const cumulative=level=>{let total=0;for(let l=1;l<level;l++)total+=campaignNeeded(l);return total;};

// Appelé par decodeWorld après les validations du moteur (horde, coffres, escouade, véhicules).
// Hors des mondes « Après », le champ est refusé. Dans ces mondes, tout doit concorder.
export function validApres(world,s){
  const has=key=>Object.hasOwn(s,key);
  if(!world.apres)return !has("apres");
  const a=s.apres,h=s.horde,c=s.campaign,team=s.squad?.members;
  if(!has("horde")||!has("campaign")||!team||has("career")||!c||!Object.hasOwn(DEATH_MODES,c.death)||
     !own(a,["version","sortie","palier","sorties","roster","history"])||a.version!==world.apres.version||
     a.sortie!==world.apres.sortie||a.palier!==world.apres.palier||!count(a.sorties,1e6)||a.sorties<a.sortie||
     !own(a.roster,team.map(m=>m.id))||!Array.isArray(a.history)||a.history.length!==Math.min(a.sorties,APRES_HISTORY))return false;
  // Journal : en le remontant, chaque réussite recule d'une sortie ; niveau et éliminations ne décroissent jamais.
  let stage=a.sortie,level=h.level,kills=h.kills,lost=0;
  const prior=a.history.at(-1)?.kills??0;
  for(let i=a.history.length-1;i>=0;i--){
    const r=a.history[i];
    if(!own(r,["sortie","won","level","kills","home","lost"])||typeof r.won!=="boolean"||!count(r.sortie,last)||
       !count(r.level,level)||r.level<1||!count(r.kills,kills)||!count(r.home,team.length)||!count(r.lost,team.length-r.home)||
       (!r.won&&r.home)||(!r.won&&c.death==="permanent")||(r.won&&r.sortie===last))return false;
    if(r.won)stage--;
    if(r.sortie!==stage)return false;
    level=r.level;kills=r.kills;lost+=r.lost;
  }
  if(stage<0||(a.sorties<=APRES_HISTORY&&stage!==0))return false;
  for(const m of team){
    const r=a.roster[m.id];
    if(!own(r,["lost","injured"])||typeof r.lost!=="boolean"||typeof r.injured!=="boolean"||
       (r.lost&&(r.injured||m.recruited))||(!a.sorties&&(r.lost||r.injured)))return false;
    if(r.lost)lost--;
  }
  if(lost<0||(a.sorties<=APRES_HISTORY&&lost!==0))return false;
  // Horloge de horde et temps de sortie avancent ensemble ; éliminations et XP bornées par ce temps.
  if(h.elapsed>s.time+1e-6||h.elapsed<s.time-.051||!count(s.kills,KILLS_PER_SECOND*s.time+2)||
     h.kills<prior+s.kills||(!a.sorties&&h.kills!==s.kills)||
     cumulative(h.level)+h.xp>XP_PER_KILL*h.kills)return false;
  // Version 2 : la première élite vient à l'heure de la sortie, les suivantes au rythme de la horde.
  if(world.apres.version>=2){
    const beats=(h.nextElite-world.apres.eliteAt)/HORDE.eliteEvery;
    if(!Number.isInteger(beats)||beats<0||h.nextElite+1e-6<h.elapsed)return false;
  }
  const ranks=Object.keys(HORDE_UPGRADES).filter(id=>id!=="heal").reduce((n,id)=>n+h.ranks[id],0);
  if(ranks+h.rewards.evolutions.length>h.levelUps+h.kills)return false;
  if(s.result==="lost")return s.hp===0;
  if(s.hp<=0)return false;
  return s.result!=="complete"||(s.checked.length===world.objectives.length&&s.seat<0&&s.zone===world.extraction.zone&&
    Math.hypot(s.player.x-world.extraction.x,s.player.y-world.extraction.y)<=REACH);
}

// Migration d'une sauvegarde de version 1, déjà validée sur sa propre carte. Les sorties ont changé
// (objectifs, secteurs agrandis) : la sortie en cours repart de l'aire de pose. Sont conservés : le
// rang de la sortie, le journal, l'état de l'équipe, la difficulté, le mode de mort, et la
// progression (niveau, XP, rangs, évolutions, éliminations). Deux cas particuliers :
// – première sortie jamais terminée : la progression de cette sortie (moins de deux minutes) est
//   remise à zéro, car une campagne sans sortie au journal ne peut pas porter d'éliminations ;
// – campagne close par une mort définitive : elle reste close.
// Une sortie accomplie mais pas encore suivie de la suivante est à refaire dans sa nouvelle forme.
function migrateV1(old){
  const a=old.apres,world=APRES_WORLDS[a.sortie],next=beginWorld(world);
  next.apres={...structuredClone(a),version:APRES_VERSION};
  if(a.sorties)inheritProgression(old,next);
  else{next.horde=hordeState();next.campaign={...old.campaign};}
  prepare(world,next);
  if(old.campaign.death==="permanent"&&old.result==="lost"){next.hp=0;next.result="lost";}
  return decodeWorld(encodeWorld(next),world)?{world,s:next,migrated:true}:null;
}
// Lecture de la sauvegarde : la sortie en cours désigne le monde, puis le moteur valide tout.
// Une sauvegarde de version 1 est validée sur l'ancienne carte, puis migrée (« migrated: true »).
export function decodeApres(text){
  let raw;
  try{raw=JSON.parse(text);}catch{return null;}
  const legacy=raw?.apres?.version===1;
  const world=(legacy?APRES_WORLDS_V1:APRES_WORLDS).find(w=>w.id===raw?.worldId);
  const s=world?decodeWorld(text,world):null;
  if(!s)return null;
  return legacy?migrateV1(s):{world,s};
}
export function readApres(storage){
  const raw=storage.getItem(APRES_KEY);
  return raw===null?null:decodeApres(raw);
}
// Valider avant une écriture unique : l'état précédent reste lisible si le stockage est plein
// ou si un autre onglet a déjà avancé la campagne.
export function writeApres(storage,s,baseline){
  const text=encodeWorld(s);
  if(!decodeApres(text))return "invalid";
  if(storage.getItem(APRES_KEY)!==baseline)return "changed";
  storage.setItem(APRES_KEY,text);
  return "saved";
}

// Textes de l'interface, sans accès au DOM.
export function apresCard(s){
  const i=s?.apres?.sortie;
  return Number.isInteger(i)&&APRES_SORTIES[i]?{title:"Sortie "+(i+1)+" / "+APRES_SORTIES.length+" · "+APRES_SORTIES[i].title,brief:APRES_SORTIES[i].brief}:null;
}
export function apresOutcome(s){
  if(!s?.apres||s.result==="playing")return "";
  if(apresFinished(s))return "Campagne « Après » accomplie. Les quatre secteurs sont relevés ; le compte rendu de détachement suit.";
  if(apresClosed(s))return "Mort définitive. La campagne est close ; lancez-en une nouvelle.";
  return s.result==="complete"?"Sortie accomplie. Niveau, équipe et équipement vous suivent à la sortie suivante.":
    "Sortie interrompue. Elle est à refaire ; les équipiers à terre sont perdus.";
}
export function apresNextLabel(s){
  if(!s?.apres||s.result==="playing"||apresClosed(s))return "";
  return s.result==="complete"?"Sortie suivante":"Refaire la sortie";
}
export function apresSummary(s){
  if(!s?.apres)return "";
  const mode=DEATH_MODES[s.campaign.death],difficulty=CAMPAIGN_DIFFICULTIES.find(d=>d.id===s.campaign.difficulty);
  const lost=Object.values(s.apres.roster).filter(r=>r.lost).length;
  return "Niveau "+s.horde.level+" · "+s.horde.kills+" élimination"+(s.horde.kills>1?"s":"")+" · Campagne "+mode.label.toLowerCase()+
    (difficulty?" · "+difficulty.label:"")+(lost?" · "+lost+" perte"+(lost>1?"s":""):"");
}
// Réglages de la campagne pour le bandeau de sortie : mode de mort et difficulté, toujours visibles en jeu.
export function apresReglages(s){
  if(!s?.apres)return "";
  const mode=DEATH_MODES[s.campaign.death],difficulty=CAMPAIGN_DIFFICULTIES.find(d=>d.id===s.campaign.difficulty);
  return (s.campaign.death==="permanent"?mode.label:"Mort non définitive")+(difficulty?" · Difficulté "+difficulty.label:"");
}

// Écran de lancement. Les paramètres d'adresse « mort » et « difficulte » restent acceptés : une
// valeur valide lance la campagne sans passer par l'écran ; sinon l'écran s'ouvre sur les défauts.
export function apresLaunch(query){
  const read=key=>{const v=query?.get?.(key);return typeof v==="string"?v:"";};
  const death=read("mort"),difficulty=read("difficulte");
  const okDeath=Object.hasOwn(DEATH_MODES,death),okDifficulty=Object.hasOwn(CAMPAIGN_DIFFICULTY,difficulty);
  return {death:okDeath?death:"normal",difficulty:okDifficulty?difficulty:DEFAULT_DIFFICULTY,direct:okDeath||okDifficulty};
}
export const apresChoices=()=>({
  death:Object.entries(DEATH_MODES).map(([id,mode])=>[id,mode.label+" · "+mode.effect]),
  difficulty:CAMPAIGN_DIFFICULTIES.map(d=>[d.id,d.label])
});
// Bilan affiché en fin de sortie : un équipier par ligne (rentré, blessé, perdu, en réserve),
// niveau, éliminations, et libellé du bouton de suite ("" quand la campagne est close).
const BILAN_STATES={"Évacué":"rentre","Évacué blessé":"blesse","Récupéré blessé":"blesse","Perdu définitivement":"perdu","En réserve":"reserve"};
const BILAN_LABELS={rentre:"Rentré",blesse:"Blessé",perdu:"Perdu",reserve:"En réserve"};
export function apresBilan(s){
  const report=apresReport(s);
  if(!report)return null;
  const plural=(n,word)=>n+" "+word+(n>1?"s":"");
  const team=s.squad.members.map(m=>{
    const line=report.team.find(t=>t.id===m.id);
    const state=line?BILAN_STATES[line.status]:"perdu";
    return {id:m.id,name:m.name,state,label:line?BILAN_LABELS[state]+(state==="blesse"?" · "+line.status.toLowerCase():""):"Perdu lors d’une sortie précédente"};
  });
  return {title:apresCard(s).title+(report.won?" · accomplie":" · interrompue"),outcome:apresOutcome(s),won:report.won,
    closed:report.closed,finished:report.finished,level:s.horde.level,kills:s.horde.kills,sortieKills:s.kills,team,
    figures:"Niveau "+s.horde.level+" · "+plural(s.kills,"élimination")+" dans la sortie · "+plural(s.horde.kills,"élimination")+" en campagne",
    next:apresNextLabel(s),final:apresFinal(s)};
}

// Bilan final de campagne, après la dernière sortie accomplie : projection pure du dossier.
// Par équipier, l'état en fin de campagne (rentré, rentré blessé, perdu) ; totaux de la campagne.
// Ton : compte rendu de détachement. Un sursis, ni victoire ni évacuation annoncée. Texte ORIGINAL.
const FINAL_LABELS={rentre:"Rentré",blesse:"Rentré blessé",perdu:"Perdu"};
export function apresFinal(s){
  if(!apresFinished(s))return null;
  const {next}=apresReport(s),n=(k,one,many)=>k+" "+(k>1?many:one);
  const team=s.squad.members.map(m=>{
    const r=next.roster[m.id],state=r.lost?"perdu":r.injured?"blesse":"rentre";
    return {id:m.id,name:m.name,state,label:FINAL_LABELS[state]};
  });
  const lost=team.filter(m=>m.state==="perdu").length,injured=team.filter(m=>m.state==="blesse").length;
  const home=team.length-lost,failed=next.sorties-APRES_WORLDS.length;
  const lines=[
    "Secteurs relevés : "+APRES_WORLDS.length+". Sorties engagées : "+next.sorties+(failed?", dont "+n(failed,"interrompue","interrompues"):"")+".",
    "Effectif engagé : le chef de détachement et "+n(team.length,"équipier","équipiers")+". Rentrés : "+home+(injured?", dont "+n(injured,"blessé","blessés"):"")+". Perdus : "+lost+".",
    "Contacts éliminés sur la campagne : "+s.horde.kills+". Niveau atteint : "+s.horde.level+".",
    lost===team.length?"Le chef de détachement rentre seul. Les perdus restent sur place : aucune récupération n’est prévue.":
      lost?"Les perdus restent sur place : aucune récupération n’est prévue.":"Tout l’effectif est rentré.",
    "Les relevés sont transmis. Aucun des secteurs n’est tenu : le détachement les quitte, et ce qui s’y trouve y reste. Ce compte rendu vaut sursis, pas clôture."
  ];
  return {title:"Compte rendu de détachement · fin de campagne",lines,team,home,injured,lost,
    sorties:next.sorties,failed,kills:s.horde.kills,level:s.horde.level};
}

// Point à tenir : le moteur parle de la console d'Opérations de Hadley (règle « operations »).
// Ces textes sont remplacés à l'affichage par ceux de la campagne « Après ».
const ENGINE_TEXTS=Object.freeze({
  "Courant rétabli. Rejoignez la console d’Opérations.":"Sous tension. Rejoignez le point à tenir.",
  "Transfert lancé. Restez à portée de la console.":"Tenue lancée. Restez à portée et en vue du point.",
  "Plan d’Opérations transmis. Coordonnées enregistrées.":"Position tenue. Objectif accompli.",
  "Signal interrompu. Revenez dans le périmètre de la console.":"Tenue interrompue. Revenez à portée et en vue du point.",
  "Bruit dans le conduit. Surveillez la grille ambre.":"Contact en approche sur le point tenu.",
  "Liaison établie. Couvrez les conduits.":"Tenue en cours. Restez à portée."
});
export function apresText(world,text){
  if(text==="Protéger la liaison d’Opérations"&&world?.operations)return world.objectives[world.operations.objective].label;
  return Object.hasOwn(ENGINE_TEXTS,text)?ENGINE_TEXTS[text]:text;
}
