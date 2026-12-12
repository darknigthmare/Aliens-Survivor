// BL-LORE-18 — Campagne de Hadley, rang 1 (bible 00 §6, 30, 175 §3 et §7) : horde continue, XP par
// élimination, niveau du joueur et choix parmi trois offres, gardés d'une sortie à l'autre.
// Module pur : ni DOM ni canvas. Aucun tirage ici : la horde garde son générateur à graine.
//
// Pourquoi ce module ne définit aucune offre : world-horde.mjs et world-rewards.mjs portent déjà la
// boucle complète dans le moteur en mètres (HORDE_UPGRADES, tir automatique, trois cartes). Les
// offres de progression.mjs et survival-offers.mjs dépendent de l'état de core.mjs (pixels,
// emplacements d'armes) et ne se branchent pas ici. Ce module ne fait donc que le raccord de
// campagne : profil de horde, report entre sorties, migration, mort définitive, ordre contextuel.
// Classement : mécanique ORIGINALE. Aucun visuel nouveau.
import {HORDE_UPGRADES,hordeState,hordeNeed,validHorde} from "./world-horde.mjs";
import {commandSquad,memberLost} from "./world-squad.mjs";
export {hordeNeed};

// Valeurs PROVISOIRES, à régler au playtest. La courbe d'expédition donne le niveau 6 en deux
// minutes ; celle-ci étale les 25 rangs sur une dizaine de sorties (environ 10 000 XP au total).
export const campaignNeeded=level=>40+18*level+Math.floor(level*level*.6);
// Profil réduit : les sorties ont des objectifs (escorte, fret, brancard) que la horde d'expédition
// écraserait. Pas de conduit de horde : les embuscades de world-pack.mjs gardent les leurs.
export const CAMPAIGN_HORDE=Object.freeze({cap:40,rate:.5,vents:false,needed:campaignNeeded});
// Élites, coffres et évolutions sont hors de ce lot : l'heure de l'élite n'arrive jamais.
const NO_ELITE=Number.MAX_SAFE_INTEGER;
export const DEATH_MODES=Object.freeze({
  normal:{label:"Normale",effect:"Si vous tombez, la sortie est à refaire."},
  permanent:{label:"Mort définitive",effect:"Si vous tombez, la campagne s’arrête et son dossier est clos."}
});
const RANK_IDS=Object.keys(HORDE_UPGRADES).filter(id=>id!=="heal");
const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));

export const campaignTuning=s=>s.campaign?CAMPAIGN_HORDE:null;
export const newCampaignHorde=()=>({...hordeState(),nextElite:NO_ELITE});

// Une campagne neuve attend son réglage : « death » reste vide jusqu'au lancement.
export function beginProgression(s){
  s.horde=newCampaignHorde();
  s.campaign={death:""};
  return s;
}
export const awaitingDeathMode=s=>s?.campaign?.death==="";
// Le réglage ne se choisit qu'une fois : il n'existe aucun chemin pour le changer ensuite.
export function setDeathMode(s,mode){
  if(!awaitingDeathMode(s)||typeof mode!=="string"||!Object.hasOwn(DEATH_MODES,mode))return false;
  s.campaign.death=mode;
  return true;
}

// Motifs de clôture. Chaque motif reçoit l'état et rend un libellé, ou "" si la campagne reste
// ouverte. Un autre module (terminal de fin) ajoute le sien avec addClosure, sans réécriture ici.
const closures=[s=>s.campaign?.death==="permanent"&&s.result==="lost"?DEATH_MODES.permanent.label:""];
export function addClosure(motif){
  if(typeof motif!=="function")throw new TypeError("Motif de clôture invalide");
  if(!closures.includes(motif))closures.push(motif);
}
export function closureReason(s){
  if(!s?.career)return "";
  for(const motif of closures){
    const label=motif(s);
    if(label)return String(label);
  }
  return "";
}
export const campaignClosed=s=>closureReason(s)!=="";

// Niveau, XP, rangs, éliminations et graine suivent le joueur. L'horloge, les contacts et les
// offres appartiennent à la sortie : la pression repart de zéro à chaque départ.
export function inheritProgression(s,next){
  const h=s.horde,n=newCampaignHorde();
  if(h){
    Object.assign(n,{level:h.level,levelUps:h.levelUps,kills:h.kills,rng:h.rng,ranks:{...h.ranks}});
    // Une sortie peut s'achever sur l'élimination qui remplit la jauge : la carte n'a pas été
    // tirée. Le reliquat est plafonné juste sous le seuil ; la prochaine élimination la déclenche.
    n.xp=Math.min(h.xp,campaignNeeded(h.level)-1);
  }
  next.horde=n;
  next.campaign={death:s.campaign?.death??"normal"};
  return next;
}

// Appelé par decodeWorld pour tout monde sans règle de horde. Hors campagne, aucun des deux
// champs n'est admis. Une sauvegarde de campagne antérieure se charge au niveau 1, en « normale ».
export function restoreProgression(world,s){
  const has=key=>Object.hasOwn(s,key);
  if(!s.career)return !has("horde")&&!has("campaign");
  if(!has("horde")&&!has("campaign"))inheritProgression({},s);
  const c=s.campaign,h=s.horde;
  if(!own(c,["death"])||(c.death!==""&&!Object.hasOwn(DEATH_MODES,c.death)))return false;
  if(!validHorde(h,world.zones.map(z=>z.id),s.result,campaignNeeded))return false;
  const r=h.rewards,ranks=RANK_IDS.reduce((sum,id)=>sum+h.ranks[id],0);
  return h.hold===0&&h.receipt===null&&h.nextElite===NO_ELITE&&h.enemies.length<=CAMPAIGN_HORDE.cap&&
    h.enemies.every(e=>!e.elite)&&!r.chests.length&&!r.evolutions.length&&r.pending===null&&
    ranks<=h.levelUps&&h.ranks.heal===0;
}

// Textes de l'interface, sans accès au DOM.
export const CAMPAIGN_ORDERS=Object.freeze({holding:false,holdRemaining:0,
  instruction:"Horde continue. Tir automatique à pied, tir manuel conservé. Chaque niveau propose trois améliorations, gardées d’une sortie à l’autre."});
export const CAMPAIGN_COMMANDS=" En campagne, le tir automatique s’ajoute à pied. À chaque niveau, choisissez une amélioration avec 1–3, les flèches et Entrée ou un clic. X donne l’ordre d’escouade adapté à la situation.";
export function progressionSummary(s){
  if(!s?.campaign||!s.horde)return "";
  const h=s.horde,mode=DEATH_MODES[s.campaign.death];
  return "Niveau "+h.level+" · XP "+h.xp+"/"+campaignNeeded(h.level)+" · "+h.kills+" élimination"+(h.kills>1?"s":"")+
    (mode?" · Campagne "+mode.label.toLowerCase():"");
}

// Ordre contextuel, une seule touche : rassemblement si un équipier est affecté ailleurs ou trop
// loin, sinon bascule entre « Suivre » et « Tenir la position ». Les ordres détaillés restent
// dans le panneau d'escouade.
export const CONTEXT_REACH=12;
export function contextOrder(s){
  const team=s.squad?.members.filter(m=>m.recruited&&m.hp>0&&!memberLost(s,m))??[];
  if(!team.length)return "";
  const far=m=>!m.aboard&&(m.zone!==s.zone||Math.hypot(m.x-s.player.x,m.y-s.player.y)>CONTEXT_REACH);
  if(team.some(m=>m.task||far(m)))return "rally";
  return s.squad.order==="follow"?"hold":"follow";
}
export function contextCommand(world,s){
  if(!s.squad)return "";
  return commandSquad(world,s,contextOrder(s)||"rally");
}
