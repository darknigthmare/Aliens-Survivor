// BL-LORE-27 — sorties libres sans fin après la dixième sortie de Hadley (bible 177 §3 et §5, 30).
// Création du jeu (ORI). Module pur : ni DOM, ni canvas, ni tirage, ni horloge. Aucun visuel.
//
// Représentation retenue : l'étape de campagne reste plafonnée à la dixième sortie
// (career.stage === TENTH_STAGE) et un champ séparé `s.freeplay` porte le compteur. Le dossier
// `career` garde l'étape, le nombre de sorties et le journal qu'il avait au bilan de la dixième
// sortie : validCareer, careerReport, validFrontier et validEnding restent donc inchangés, et le
// terminal de fin (cause « dixième sortie accomplie ») se retrouve à chaque retour de sortie libre.
// Une sortie libre est une dixième sortie dont la liaison radio est déjà établie : l'extraction est
// ouverte après un temps minimal (BL-LORE-31), puis le joueur rentre quand il le décide.
import {TENTH_STAGE} from "./world-ending.mjs";

// Règle de durcissement, en données. Valeurs PROVISOIRES, à régler au playtest.
// À chaque sortie libre accomplie, la suivante ajoute `capStep` contacts au plafond et `rateStep`
// à la cadence, à partir du profil de la dixième sortie pour la difficulté choisie.
// Bornes : `capMax` est le plafond du moteur de horde (HORDE.cap de world-horde.mjs, vérifié par
// test : au-delà, la sauvegarde serait refusée) ; `rateMax` vaut deux fois la cadence de
// l'Expédition de survie. `horizon` : rang à partir duquel plus rien ne monte, toutes difficultés
// confondues ; il borne aussi le cache des profils.
// BL-LORE-29 : une fois plafond et cadence à leur borne, les sorties suivantes alternent : rangs
// impairs au-delà du palier, `toughStep` de points de vie et de dégâts en plus pour tous les
// contacts ; rangs pairs, `eliteStep` secondes de moins entre deux élites, jusqu'à `eliteMin`.
// BL-LORE-31 : l'extraction ne s'ouvre qu'après `holdBase` secondes, `holdStep` de plus par sortie
// libre déjà accomplie, jusqu'à `holdMax`.
export const FREEPLAY_RULE=Object.freeze({capStep:5,capMax:110,rateStep:.05,rateMax:2,horizon:120,
  toughStep:.08,eliteBase:180,eliteStep:10,eliteMin:60,holdBase:120,holdStep:15,holdMax:300});

const own=(o,keys)=>!!o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const count=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const plur=(n,label)=>n+" "+label+(n>1?"s":"");
const clock=t=>Math.floor(t/60)+" min "+String(t%60).padStart(2,"0")+" s";

// Profil de horde de la n-ième sortie libre, à partir du profil de la dixième sortie. Hors sortie
// libre (n absent, nul ou invalide), rend le profil reçu tel quel : les sorties 1 à 10 ne bougent pas.
const profiles=new WeakMap();
// Rang de sortie libre où plafond et cadence atteignent tous deux leur borne.
export function freeplayPlateau(base){
  const {capStep,capMax,rateStep,rateMax}=FREEPLAY_RULE;
  return Math.max(0,Math.ceil((capMax-base.cap)/capStep),Math.ceil((rateMax-base.rate)/rateStep-1e-9));
}
export function freeplayProfile(base,sortie){
  if(!Number.isInteger(sortie)||sortie<1)return base;
  const n=Math.min(sortie,FREEPLAY_RULE.horizon);
  let table=profiles.get(base);
  if(!table)profiles.set(base,table=new Map());
  if(!table.has(n)){
    const {capStep,capMax,rateStep,rateMax,toughStep,eliteBase,eliteStep,eliteMin}=FREEPLAY_RULE;
    const over=Math.max(0,n-freeplayPlateau(base));
    table.set(n,Object.freeze({...base,
      // Une fois les élites à leur plancher, leurs rangs reviennent à la robustesse.
      tough:Math.round((1+toughStep*(Math.ceil(over/2)+Math.max(0,Math.floor(over/2)-(eliteBase-eliteMin)/eliteStep)))*100)/100,
      eliteEvery:Math.max(eliteMin,eliteBase-eliteStep*Math.floor(over/2)),
      cap:Math.max(base.cap,Math.min(capMax,base.cap+capStep*n)),
      rate:Math.max(base.rate,Math.min(rateMax,Math.round((base.rate+rateStep*n)*100)/100))}));
  }
  return table.get(n);
}

// Le bouton « Sortie libre » s'ouvre au bilan de la dixième sortie, puis au retour de chaque
// sortie libre. La clôture (terminal, mort définitive) est refusée par advanceCareer.
export const canFreeplay=s=>!!s?.frontier&&s.career?.stage===TENTH_STAGE&&s.result==="complete";

// BL-LORE-31 : temps minimal à tenir avant que l'extraction ne s'ouvre. 0 hors sortie libre.
export function freeplayHold(sortie){
  const {holdBase,holdStep,holdMax}=FREEPLAY_RULE;
  return Number.isInteger(sortie)&&sortie>=1?Math.min(holdMax,holdBase+holdStep*(sortie-1)):0;
}
export const freeplayWait=s=>s?.freeplay?Math.max(0,Math.ceil(freeplayHold(s.freeplay.sortie)-s.time)):0;
export const freeplayReady=s=>!freeplayWait(s);
export const freeplayCountdown=s=>{
  const wait=s?.result==="playing"?freeplayWait(s):0;
  return wait?"Extraction ouverte dans "+clock(wait):"";
};

// Dossier reporté sur la sortie libre suivante : équipe, expérience, blessures, pertes, soins et
// civils à l'abri suivent ; étape, nombre de sorties et journal restent ceux de la campagne.
export function freeplayCareer(s,projected,start=false){
  if(!start&&!s.freeplay)return projected;
  const c=s.career;
  for(const r of Object.values(projected.roster))r.xp=Math.min(r.xp,100*c.stage);
  return {...projected,stage:c.stage,sorties:c.sorties,history:structuredClone(c.history)};
}

// Compteur et meilleur résultat, projetés sur l'état courant. Seule une sortie libre dont
// l'équipe est rentrée compte. Une sauvegarde sans le champ vaut zéro partout.
export function freeplayRecord(s){
  const f=s?.freeplay;
  if(!f)return {count:0,sortie:0,kills:0,time:0,best:{kills:0,time:0}};
  const won=s.result==="complete";
  const kills=Math.max(0,(s.horde?.kills??f.start)-f.start),time=Math.max(0,Math.floor(s.time));
  return {count:f.sortie-1+Number(won),sortie:f.sortie,kills,time,
    best:won?{kills:Math.max(f.best.kills,kills),time:Math.max(f.best.time,time)}:{...f.best}};
}

// Appelé par advanceCareer après le report de la progression. Une sortie perdue se rejoue au même
// rang ; une sortie accomplie fait monter le rang, donc la horde.
export function inheritFreeplay(s,next,start=false){
  const prior=s.freeplay;
  if(!prior&&!start)return next;
  const record=freeplayRecord(s);
  next.freeplay={version:1,sortie:prior?record.count+1:1,start:next.horde.kills,best:record.best};
  // Liaison déjà établie : seul le temps minimal retient l'extraction. Le journal radio est repris tel quel.
  const f=next.frontier,from=s.frontier;
  f.phase="done";f.elapsed=0;f.log=[...from.log];
  f.message={...from.message,until:next.time+5};
  return next;
}

// Appelé par decodeWorld, après la progression, la campagne et le journal radio.
export function validFreeplay(s){
  if(!Object.hasOwn(s,"freeplay"))return true;
  const f=s.freeplay,b=f?.best;
  return !!s.career&&!!s.horde&&s.career.stage===TENTH_STAGE&&s.frontier?.phase==="done"&&
    own(f,["version","sortie","start","best"])&&f.version===1&&
    count(f.sortie,1e6)&&f.sortie>=1&&count(f.start,s.horde.kills)&&
    own(b,["kills","time"])&&count(b.kills,f.start)&&count(b.time,1e7)&&
    (f.sortie>1||(!b.kills&&!b.time));
}

// Textes de l'interface, sans accès au DOM.
export const FREEPLAY_OFFER=Object.freeze({
  first:"Sortie libre",next:"Sortie libre suivante",
  confirm:"Repartir en sortie libre avec cette équipe, son niveau, sa base et son matériel ? Aucun objectif : tenez le temps minimal annoncé, puis rentrez à la plateforme quand vous le décidez. Chaque sortie libre est plus dure que la précédente. Le terminal de fin reste accessible à chaque retour."
});
const title=f=>"Sortie libre n° "+f.sortie;
// Fiche de la sortie en cours, à la place de celle de la dixième mission. null hors sortie libre.
export function freeplayCard(s){
  const f=s?.freeplay;
  return f?{title:title(f),brief:"Aucun objectif scénarisé. Tenez le terrain autour de Hadley au moins "+clock(freeplayHold(f.sortie))+" : l’extraction ne s’ouvre qu’ensuite. Regagnez alors la plateforme à pied quand vous le décidez. Chaque sortie libre est plus dure que la précédente."}:null;
}
// Titre et texte du dossier pour une sortie libre, en cours ou terminée. null hors sortie libre.
export function freeplayPanel(s){
  const card=freeplayCard(s);
  if(!card||s.result==="playing")return card;
  const r=freeplayRecord(s);
  if(s.result==="lost")return {title:card.title+" · Liaison perdue",brief:"La sortie libre est perdue. "+card.brief};
  return {title:card.title+" · Extraction réussie",
    brief:plur(r.kills,"élimination")+" en "+clock(r.time)+". Vous pouvez repartir en sortie libre, plus dure, ou rejoindre le terminal de fin aux Opérations de la base : lui seul clôt la campagne."};
}
// Ligne du dossier de campagne : compteur et meilleur résultat.
export function freeplaySummary(s){
  if(!s?.career)return "";
  const r=freeplayRecord(s);
  if(!r.sortie)return "Sorties libres : 0";
  return "Sorties libres : "+r.count+" accomplie"+(r.count>1?"s":"")+
    (r.count?" · Meilleur résultat : "+plur(r.best.kills,"élimination")+" en une sortie, plus longue sortie "+clock(r.best.time):"");
}
// Message du menu de pause au retour d'une dixième sortie ou d'une sortie libre.
export const freeplayOutcome=s=>s?.freeplay?
  title(s.freeplay)+" accomplie. Repartez en sortie libre depuis le bilan, ou rejoignez le terminal de fin à la base.":
  "Dixième sortie accomplie. Bilan intermédiaire : le terminal de fin attend à la base, ou repartez en sortie libre.";
