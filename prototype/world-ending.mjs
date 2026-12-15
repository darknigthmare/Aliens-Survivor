// BL-LORE-15 — terminal de fin de la campagne de Hadley (bible 175 §3 et §7,
// 30). Création du jeu (ORI) : la campagne se place avant le film et se clôt
// par un événement que le joueur déclenche lui-même. Module pur : aucun
// tirage, aucune horloge, aucun accès à l'affichage.
//
// La clôture par le terminal est un motif de clôture à part entière, porté par
// `s.ending`. Elle ne dépend d'aucun autre réglage de campagne.
import {frontierEnding} from "./world-frontier.mjs";
import {generatorDestroyed,inheritGenerator} from "./world-generator.mjs";
import {alertMaxed,inheritAlert} from "./world-alert.mjs";

// Dixième sortie : index de la dernière mission (MISSIONS.length-1).
export const TENTH_STAGE=9;
// Valeurs à régler au playtest (175 §7, questions ouvertes).
export const ENDING_RULES=Object.freeze({validFloor:1,fullTeam:6});

// État réel qui porte chaque condition. `null` : la sauvegarde ne contient
// aucun état qui la porte ; la condition reste alors indéterminée et ne
// débloque jamais le terminal. Aucun état de remplacement n'est simulé.
export const ENDING_SOURCES=Object.freeze({
  tenth:"career.stage, frontier et result : dixième sortie accomplie",
  base:"generator.hp : générateur principal de la base à zéro (BL-LORE-25)",
  team:"career.roster (lost, injured) et squad.members (recruited, hp)",
  alert:"alert.level : niveau d’alerte de campagne au maximum (BL-LORE-26)"
});
export const ENDING_CAUSES=Object.freeze({
  tenth:"Dixième sortie accomplie",
  base:"Générateur principal détruit",
  team:"Équipe réduite à un seul membre valide",
  alert:"Niveau d’alerte au maximum"
});
const ORDER=["tenth","base","team","alert"];
const wired=id=>Object.hasOwn(ENDING_SOURCES,id)&&ENDING_SOURCES[id]!==null;

// Sort du matériel à la clôture (175 §3, décision du propriétaire).
export const ENDING_MATERIAL=Object.freeze([
  {id:"loader",name:"Power Loader",fate:"kept"},
  {id:"winch",name:"treuil",fate:"kept"},
  {id:"generator",name:"groupe électrogène",fate:"kept"},
  {id:"cradles",name:"berceaux du chantier",fate:"kept"},
  {id:"dropship",name:"UD-4L Cheyenne",fate:"departed"},
  {id:"apc",name:"APC M577",fate:"destroyed"},
  {id:"defenses",name:"défenses posées",fate:"destroyed"},
  {id:"posts",name:"postes de secours",fate:"destroyed"}
].map(Object.freeze));
const fates=()=>Object.fromEntries(ENDING_MATERIAL.map(m=>[m.id,m.fate]));

const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const count=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const same=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);

// Membres valides : le chef de détachement, plus chaque équipier qui n'est ni
// perdu, ni blessé, ni à terre. Le chef n'a pas de fiche dans le registre ; une
// sortie perdue est à refaire, il compte donc toujours pour un. Les
// spécialistes pas encore appelés aux Dortoirs n'ont pas de fiche non plus :
// ils restent disponibles et comptent comme valides.
export function validCrew(s){
  let valid=1+Math.max(0,ENDING_RULES.fullTeam-s.squad.members.length);
  for(const m of s.squad.members){
    const r=s.career.roster[m.id];
    if(!r.lost&&!r.injured&&!(m.recruited&&!m.hp))valid++;
  }
  return valid;
}

// Faits lus dans la sauvegarde. true ou false quand un état réel les porte,
// null sinon.
export function endingFacts(s){
  if(!s?.career||!s.squad)return null;
  return {
    tenth:!!s.frontier&&s.career.stage===TENTH_STAGE&&s.result==="complete",
    base:generatorDestroyed(s),
    team:validCrew(s)<=ENDING_RULES.validFloor,
    alert:alertMaxed(s)
  };
}

// Décision pure : une seule condition vraie suffit. Renvoie son identifiant.
export function endingReason(facts){
  return facts?ORDER.find(id=>facts[id]===true)??"":"";
}

export const endingClosed=s=>!!s?.ending?.closed;

// Une condition précoce remplie reste acquise : le terminal demeure facultatif
// et le joueur choisit le moment. La dixième sortie se relit dans la campagne.
export function latchEnding(s){
  if(s.ending||!s.career)return;
  const reason=endingReason(endingFacts(s));
  if(reason&&reason!=="tenth")s.ending={version:1,unlocked:reason,closed:null};
}
// Les états de campagne qui portent une condition du terminal suivent la
// sauvegarde au changement de sortie, avec le verrou déjà acquis.
export function inheritEnding(s,next){
  if(s.ending&&!s.ending.closed)next.ending=structuredClone(s.ending);
  inheritGenerator(s,next);
  inheritAlert(s,next);
}
export function endingUnlocked(s){
  if(!s?.career)return "";
  return s.ending?.closed?.cause||s.ending?.unlocked||endingReason(endingFacts(s));
}

// État du terminal pour l'interface. `atBase` : le joueur est à pied à la base.
export function endingTerminal(s,atBase=false){
  const cause=endingUnlocked(s);
  if(!cause)return {visible:false,closed:false,cause:"",locked:"Terminal verrouillé."};
  const closed=endingClosed(s);
  const locked=closed?"Séquence exécutée.":
    s.result==="lost"?"Liaison perdue. Repartez avec les survivants pour rejoindre le terminal.":
    s.result==="playing"&&!atBase?"Revenez à pied à la plateforme.":"";
  return {visible:true,closed,cause,reason:ENDING_CAUSES[cause],locked};
}

// Déclenchement. Jamais appelé par la simulation : seule la confirmation du
// joueur au terminal y mène. Renvoie null si rien n'a changé.
export function triggerEnding(s,atBase=false){
  const t=endingTerminal(s,atBase);
  if(!t.visible||t.locked)return null;
  const c=s.career,ids=s.squad.members.map(m=>m.id);
  const fallen=ids.filter(id=>c.roster[id].lost);
  s.ending={version:1,unlocked:s.ending?.unlocked??"",closed:{
    cause:t.cause,stage:c.stage,sorties:c.sorties,
    dead:ids.filter(id=>!fallen.includes(id)),fallen,sheltered:c.safe,
    defenses:s.defense.items.length,passengers:0,material:fates()
  }};
  // Les défenses posées sont détruites. Une sortie en cours s'arrête là : le
  // chef de détachement ne survit pas à l'événement.
  s.defense.items=[];
  if(s.result==="playing"){s.hp=0;s.result="lost";}
  return "Séquence exécutée. La campagne est close.";
}

export function validEnding(s){
  if(!Object.hasOwn(s,"ending"))return true;
  const e=s.ending,c=s.career;
  if(!c||!s.squad||!s.defense||!own(e,["version","unlocked","closed"])||e.version!==1||
    typeof e.unlocked!=="string"||(e.unlocked&&(e.unlocked==="tenth"||!wired(e.unlocked))))return false;
  const k=e.closed;
  if(k===null)return !!e.unlocked;
  const ids=s.squad.members.map(m=>m.id),fallen=ids.filter(id=>c.roster[id]?.lost);
  if(!own(k,["cause","stage","sorties","dead","fallen","sheltered","defenses","passengers","material"])||
    s.result==="playing"||s.defense.items.length||!wired(k.cause)||
    k.stage!==c.stage||k.sorties!==c.sorties||k.sheltered!==c.safe||!count(k.defenses,6)||k.passengers!==0||
    !same(k.fallen,fallen)||!same(k.dead,ids.filter(id=>!fallen.includes(id)))||
    !own(k.material,ENDING_MATERIAL.map(m=>m.id))||ENDING_MATERIAL.some(m=>k.material[m.id]!==m.fate))return false;
  if(k.cause==="tenth")return !e.unlocked&&!!s.frontier&&c.stage===TENTH_STAGE&&s.result==="complete";
  return e.unlocked===k.cause;
}

// Les quatre dénouements de la dixième sortie : même calcul, mais ce sont des
// bilans intermédiaires. Ils ne ferment pas la campagne.
// Textes des bilans intermédiaires (décision du propriétaire : sursis et rapport militaire). Le
// calcul du dénouement reste celui de frontierEnding ; seuls le titre et le texte changent. Aucun
// bilan n'annonce une évacuation réussie : la campagne se place avant le film, la colonie est perdue.
export const INTERIM_TEXTS=Object.freeze({
  refuge:Object.freeze({title:"Abri tenu",text:"Rapport de sortie. Liaison établie avec l’abri seul ; la tour est perdue. Les civils regroupés sont à couvert et l’air circule. Aucun départ n’est engagé. Ce répit dure tant que l’abri tient."}),
  passage:Object.freeze({title:"Couloir tenu",text:"Rapport de sortie. Liaison établie avec la tour seule ; l’abri ne répond plus. Le couloir de sortie est balisé et la navette peut se guider. Le détachement reste engagé : le couloir ne restera pas ouvert longtemps."}),
  dawn:Object.freeze({title:"Deux lignes, effectif complet",text:"Rapport de sortie. Tour et abri en liaison, détachement au complet, réserves pleines, matériel en état. Les civils sont à couvert et la piste est praticable. Rien n’est acquis : la colonie gagne du temps, pas une issue."}),
  echo:Object.freeze({title:"Deux lignes tenues",text:"Rapport de sortie. Tour et abri en liaison. Des pertes ou des manques sont inscrits au dossier. Les civils sont à couvert pour l’instant. Le détachement tient la base avec ce qu’il lui reste."})
});
export function interimReview(s){
  const review=frontierEnding(s);
  return review?{...review,...INTERIM_TEXTS[review.id],label:"Bilan intermédiaire",closes:false}:null;
}

const list=names=>names.length>1?names.slice(0,-1).join(", ")+" et "+names.at(-1):names[0];
const named=fate=>ENDING_MATERIAL.filter(m=>m.fate===fate&&m.id!=="defenses").map(m=>m.name);

// Bilan final, en mots du jeu. Consultable tant que la sauvegarde existe.
export function finalReview(s){
  const k=s?.ending?.closed;
  if(!k)return null;
  const team={};
  for(const m of s.squad.members)
    team[m.id]=k.fallen.includes(m.id)?"Perdu avant la fin":"Mort au déclenchement du terminal";
  const defenses=k.defenses?k.defenses+" défense"+(k.defenses>1?"s posées":" posée"):"défenses posées";
  const [apc,posts]=named("destroyed");
  return {
    title:"La colonie se tait",
    cause:ENDING_CAUSES[k.cause],
    text:"La séquence du terminal est allée à son terme. Personne n’a quitté le site : ni le détachement, "+
      "ni les personnes qui s’y abritaient encore. Les évacuations n’étaient qu’un sursis. "+
      "L’envoi du détachement n’avait jamais été déclaré, et le Cheyenne reparti à vide ne rend compte à personne. "+
      "La colonie reste silencieuse. Une autre unité viendra.",
    lines:[
      "Reste sur place · "+list(named("kept"))+" (outillage de la colonie)",
      "Reparti avant l’événement · "+named("departed")[0]+", sans passager",
      "Détruit · "+list([apc,defenses,posts]),
      "Aucun survivant · "+(k.dead.length+1)+" morts au terminal, "+k.fallen.length+" perte"+(k.fallen.length>1?"s":"")+
        " avant la fin, "+k.sheltered+" civil"+(k.sheltered>1?"s":"")+" mis à l’abri en vain"
    ],
    team
  };
}
