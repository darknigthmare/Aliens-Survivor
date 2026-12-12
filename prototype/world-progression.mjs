// BL-LORE-18 — Campagne de Hadley, rang 1 (bible 00 §6, 30, 175 §3 et §7) : horde continue, XP par
// élimination, niveau du joueur et choix parmi trois offres, gardés d'une sortie à l'autre.
// Module pur : ni DOM ni canvas. Aucun tirage ici : la horde garde son générateur à graine.
//
// Pourquoi ce module ne définit aucune offre : world-horde.mjs et world-rewards.mjs portent déjà la
// boucle complète dans le moteur en mètres (HORDE_UPGRADES, tir automatique, trois cartes). Les
// offres de progression.mjs et survival-offers.mjs dépendent de l'état de core.mjs (pixels,
// emplacements d'armes) et ne se branchent pas ici. Ce module ne fait donc que le raccord de
// campagne : profil de horde selon la difficulté et la sortie, report entre sorties, migration,
// mort définitive, ordre contextuel. Élites, coffres et évolutions sont ceux de world-rewards.mjs.
// Classement : mécanique ORIGINALE. Aucun visuel nouveau.
import {hordeState,hordeNeed,validHorde} from "./world-horde.mjs";
import {validChestContext} from "./world-rewards.mjs";
import {blocked,clearSight,getZone} from "./world-engine.mjs";
import {commandSquad,memberLost} from "./world-squad.mjs";
import {DIFFICULTIES,DEFAULT_DIFFICULTY} from "./difficulty.mjs";
import {freeplayProfile} from "./world-freeplay.mjs";
export {hordeNeed};

// Valeurs PROVISOIRES, à régler au playtest. La courbe d'expédition donne le niveau 6 en deux
// minutes ; celle-ci étale les 25 rangs sur une dizaine de sorties (environ 10 000 XP au total).
export const campaignNeeded=level=>40+18*level+Math.floor(level*level*.6);
// Intensité de la horde : fixée par la difficulté choisie au lancement, et croissante de la
// sortie 1 à la sortie 10. Chaque couple donne la valeur à la première puis à la dixième sortie ;
// entre les deux, l'interpolation est linéaire. « cap » est le plafond de contacts, « rate » la
// cadence d'apparition rapportée à celle de l'Expédition de survie (plafond 110, cadence 1).
// Les quatre niveaux sont ceux de difficulty.mjs. Valeurs PROVISOIRES, à régler au playtest : du
// profil réduit (les sorties ont des objectifs : escorte, fret, brancard) au profil plein.
export const CAMPAIGN_DIFFICULTY=Object.freeze({
  recruit:Object.freeze({cap:[30,60],rate:[.4,.7]}),
  colonial:Object.freeze({cap:[40,80],rate:[.5,.85]}),
  veteran:Object.freeze({cap:[50,95],rate:[.6,.95]}),
  nightmare:Object.freeze({cap:[60,110],rate:[.7,1]}) // 110 : HORDE.cap de world-horde.mjs, vérifié par test
});
export const CAMPAIGN_SORTIES=10;
export const CAMPAIGN_DIFFICULTIES=Object.freeze(DIFFICULTIES.filter(d=>Object.hasOwn(CAMPAIGN_DIFFICULTY,d.id))
  .map(({id,label})=>Object.freeze({id,label})));
const profiles=new Map();
// Pas de conduit de horde en campagne : les embuscades de world-pack.mjs gardent les leurs.
// « loaderStrike » (BL-LORE-24) : aux commandes du Power Loader, l'engin frappe avec ses pinces
// (world-loader-combat.mjs) et le pilote ne tire pas. Sans défense, la sortie 2 (obligatoirement au
// Power Loader) est injouable : un pilote scripté y tombe en 40 secondes. Les véhicules fermés ne tirent pas.
// BL-LORE-27 : « free » est le rang de la sortie libre en cours (0 hors sortie libre). Au-delà de
// la dixième sortie, la règle de world-freeplay.mjs prolonge le profil, sans toucher aux sorties 1 à 10.
export function campaignProfile(difficulty,stage,free=0){
  const id=Object.hasOwn(CAMPAIGN_DIFFICULTY,difficulty)?difficulty:DEFAULT_DIFFICULTY;
  const step=Math.min(CAMPAIGN_SORTIES-1,Math.max(0,Number.isInteger(stage)?stage:0)),key=id+":"+step;
  if(!profiles.has(key)){
    const {cap,rate}=CAMPAIGN_DIFFICULTY[id],k=step/(CAMPAIGN_SORTIES-1);
    profiles.set(key,Object.freeze({cap:Math.round(cap[0]+(cap[1]-cap[0])*k),rate:rate[0]+(rate[1]-rate[0])*k,
      vents:false,loaderStrike:true,needed:campaignNeeded}));
  }
  return freeplayProfile(profiles.get(key),free);
}
export const DEATH_MODES=Object.freeze({
  normal:{label:"Normale",effect:"Si vous tombez, la sortie est à refaire."},
  permanent:{label:"Mort définitive",effect:"Si vous tombez, la campagne s’arrête et son dossier est clos."}
});
const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));

export const campaignTuning=s=>s.campaign?campaignProfile(s.campaign.difficulty,s.career?.stage??s.apres?.palier,s.freeplay?.sortie):null;

// Une campagne neuve attend ses réglages : ils restent vides jusqu'au lancement. D'ici là, la
// horde suit la difficulté de référence.
export function beginProgression(s){
  s.horde=hordeState();
  s.campaign={death:"",difficulty:""};
  return s;
}
export const awaitingLaunch=s=>s?.campaign?.death==="";
// Mode de mort et difficulté se choisissent ensemble, une seule fois : il n'existe aucun chemin
// pour les changer ensuite.
export function launchCampaign(s,death,difficulty=DEFAULT_DIFFICULTY){
  if(!awaitingLaunch(s)||typeof death!=="string"||!Object.hasOwn(DEATH_MODES,death)||
     typeof difficulty!=="string"||!Object.hasOwn(CAMPAIGN_DIFFICULTY,difficulty))return false;
  s.campaign.death=death;s.campaign.difficulty=difficulty;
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

// Niveau, XP, rangs, évolutions, éliminations et graine suivent le joueur. L'horloge, les
// contacts, les coffres et les offres appartiennent à la sortie : la pression repart de zéro.
export function inheritProgression(s,next){
  const h=s.horde,n=hordeState();
  if(h){
    Object.assign(n,{level:h.level,levelUps:h.levelUps,kills:h.kills,rng:h.rng,ranks:{...h.ranks}});
    n.rewards.evolutions=[...h.rewards.evolutions];
    // Une sortie peut s'achever sur l'élimination qui remplit la jauge : la carte n'a pas été
    // tirée. Le reliquat est plafonné juste sous le seuil ; la prochaine élimination la déclenche.
    n.xp=Math.min(h.xp,campaignNeeded(h.level)-1);
  }
  next.horde=n;
  next.campaign={death:s.campaign?.death??"normal",difficulty:s.campaign?.difficulty??DEFAULT_DIFFICULTY};
  return next;
}

// Appelé par decodeWorld pour tout monde sans règle de horde. Hors campagne, aucun des deux
// champs n'est admis. Une sauvegarde de campagne antérieure se charge au niveau 1, en campagne
// normale, à la difficulté de référence.
export function restoreProgression(world,s){
  const has=key=>Object.hasOwn(s,key);
  // Campagne « Après » (campagne-apres-v142.mjs) : même horde et mêmes réglages, sans dossier de Hadley.
  if(!s.career&&!(world.apres&&has("horde")&&has("campaign")))return !has("horde")&&!has("campaign");
  if(!has("horde")&&!has("campaign"))inheritProgression({},s);
  const c=s.campaign,h=s.horde;
  if(!own(c,["death","difficulty"])||(c.death===""?c.difficulty!=="":
    !Object.hasOwn(DEATH_MODES,c.death)||!Object.hasOwn(CAMPAIGN_DIFFICULTY,c.difficulty)))return false;
  if(!validHorde(h,world.zones.map(z=>z.id),s.result,campaignNeeded))return false;
  // La plateforme de l'Expédition de survie n'existe pas en campagne : ni appel, ni versement.
  if(h.hold!==0||h.receipt!==null||h.ranks.heal!==0||h.enemies.length>campaignTuning(s).cap)return false;
  const zone=getZone(world,s.zone);
  return !h.rewards.chests.some(chest=>blocked(getZone(world,chest.zone),chest.x,chest.y,.01))&&
    validChestContext(s,chest=>clearSight(zone,s.player,chest));
}

// Textes de l'interface, sans accès au DOM.
export const CAMPAIGN_ORDERS=Object.freeze({holding:false,holdRemaining:0,
  instruction:"Horde continue. Tir automatique à pied, tir manuel conservé. Chaque niveau propose trois améliorations, gardées d’une sortie à l’autre. Les élites laissent un coffre."});
export const CAMPAIGN_COMMANDS=" En campagne, le tir automatique s’ajoute à pied. À chaque niveau, choisissez une amélioration avec 1–3, les flèches et Entrée ou un clic. E ouvre un coffre d’élite, Échap le referme sans le perdre. X donne l’ordre d’escouade adapté à la situation.";
export function progressionSummary(s){
  if(!s?.campaign||!s.horde)return "";
  const h=s.horde,mode=DEATH_MODES[s.campaign.death];
  const difficulty=CAMPAIGN_DIFFICULTIES.find(d=>d.id===s.campaign.difficulty);
  return "Niveau "+h.level+" · XP "+h.xp+"/"+campaignNeeded(h.level)+" · "+h.kills+" élimination"+(h.kills>1?"s":"")+
    (mode?" · Campagne "+mode.label.toLowerCase():"")+(difficulty?" · "+difficulty.label:"");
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
