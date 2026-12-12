// BL-LORE-26 — niveau d'alerte de la campagne de Hadley (bible 177 §3 et §5).
// Création du jeu (ORI). Une jauge bornée, gardée d'une sortie à l'autre et dans
// la sauvegarde. Elle monte avec le bruit et avec chaque équipier perdu, baisse
// un peu après une sortie réussie. Au maximum, la condition « alert » du
// terminal de fin (world-ending.mjs) devient vraie.
// Le bruit est lu dans pack.noise (world-pack.mjs), l'intensité sonore du
// secteur : tirs du chef (90) et de l'escouade (72), APC (70), Cheyenne (80),
// tôles et sas forcés (76), pose d'une défense (60). pack.pressure n'est pas
// repris : il plafonne en trois secondes et retombe à chaque secteur.
// Module pur : aucun tirage, aucune horloge, aucun accès à l'affichage.
import {signalField} from "./field-cues.mjs";

// Valeurs PROVISOIRES, à régler au playtest. Le plafond par sortie interdit
// d'atteindre le maximum en une ou deux sorties : sans perte, il faut au moins
// sept sorties bruyantes perdues (7 × 15), ou dix sorties bruyantes réussies
// (10 × 15 − 9 × 5). Chaque perte rapproche l'échéance de huit points.
export const ALERT=Object.freeze({
  max:100,
  loud:60,        // intensité de pack.noise à partir de laquelle le secteur « entend »
  rate:.05,       // points par seconde de bruit fort : un point toutes les 20 s
  sortieCap:15,   // part maximale du bruit dans une même sortie
  loss:8,         // par équipier perdu définitivement
  relief:5,       // retiré après une sortie réussie
  tiers:Object.freeze([
    {at:0,label:"Calme"},{at:25,label:"Agité"},{at:50,label:"En chasse"},
    {at:75,label:"Convergence"},{at:100,label:"Maximum"}
  ].map(Object.freeze))
});

const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&
  Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const bounded=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
const clamp=n=>Math.min(ALERT.max,Math.max(0,n));

// level : niveau de campagne. heard : part due au bruit dans la sortie en cours.
export const newAlert=()=>({version:1,level:0,heard:0});
// Lecture sans écriture : une campagne dont l'état n'est pas encore créé est à
// zéro. Hors campagne, il n'y a pas de niveau d'alerte.
export const alertState=s=>s?.career?s.alert??newAlert():null;
export const alertMaxed=s=>alertState(s)?.level===ALERT.max;
export function alertTier(level){
  let index=0;
  for(const [i,t] of ALERT.tiers.entries())if(level>=t.at)index=i;
  return index;
}

// Appelé par decodeWorld. Une sauvegarde de campagne antérieure se charge avec
// une alerte à zéro. Hors campagne, le champ n'est pas admis.
export function restoreAlert(world,s){
  if(!s.career)return !Object.hasOwn(s,"alert");
  if(!Object.hasOwn(s,"alert"))s.alert=newAlert();
  const a=s.alert;
  return own(a,["version","level","heard"])&&a.version===1&&bounded(a.level,ALERT.max)&&bounded(a.heard,ALERT.sortieCap);
}

// Un pas de simulation : le bruit fort du secteur fait monter la jauge, dans
// la limite de la part de la sortie.
export function stepAlert(s,dt){
  if(!s.career||!Number.isFinite(dt)||dt<=0)return;
  const a=s.alert??=newAlert(),p=s.pack;
  if(!p||p.zone!==s.zone||p.noise<ALERT.loud)return;
  const gain=Math.min(ALERT.rate*Math.min(dt,.05),ALERT.sortieCap-a.heard,ALERT.max-a.level);
  if(!(gain>0))return;
  const tier=alertTier(a.level);
  a.heard=Math.min(ALERT.sortieCap,a.heard+gain);
  a.level=clamp(a.level+gain);
  // Un seul signal, au franchissement d'un palier.
  if(alertTier(a.level)>tier)signalField(s,"alarm",s.player.x,s.player.y);
}

// Changement de sortie. Une sortie réussie fait d'abord redescendre la jauge ;
// chaque équipier perdu pendant la sortie la fait ensuite remonter.
const fallen=s=>Object.values(s.career?.roster??{}).filter(r=>r.lost).length;
export function inheritAlert(s,next){
  const a=alertState(s)??newAlert();
  const lost=Math.max(0,fallen(next)-fallen(s));
  next.alert={version:1,level:clamp(clamp(a.level-(s.result==="complete"?ALERT.relief:0))+lost*ALERT.loss),heard:0};
}

// Textes de l'interface, sans accès au DOM. Un niveau entamé n'affiche jamais
// 0 %, et seul le maximum affiche 100 %.
export function alertPercent(s){
  const a=alertState(s);
  if(!a||!a.level)return 0;
  return a.level===ALERT.max?100:Math.min(99,Math.max(1,Math.floor(a.level/ALERT.max*100)));
}
export function alertStatus(s){
  const a=alertState(s);
  return a?"Alerte · "+ALERT.tiers[alertTier(a.level)].label+" · "+alertPercent(s)+" %":"";
}
// Ligne du HUD : rien tant que le premier palier n'est pas franchi.
export function alertReadout(s){
  const a=alertState(s);
  return a&&alertTier(a.level)>0?alertStatus(s):"";
}
