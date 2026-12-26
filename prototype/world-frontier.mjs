// Shifts 6 to 10 and the optional recorder flight at Hadley.
// Earlier debriefs stay readable. Nothing here changes the free-roam ledger.
import {signalField} from "./field-cues.mjs";
import {recorderCalls,initialCall,recorderPoint,recorderAction,recorderMeter,validRecorder,stepRecorder,recorderEnding} from "./world-recorder.mjs";

export const FRONTIER_SHIFTS=Object.freeze([
  {title:"À bout de bras",brief:"Sacha est à terre au sud de la piste. Appelez deux porteurs en mode Suivre ou tirez le brancard à la main. Accompagnez Sacha au poste de secours et restez à proximité pour le transfert."},
  {title:"Le rail nord",brief:"Au dépôt, montez dans l’APC et ouvrez Secours. Lancez le convoi, choisissez un conducteur et donnez le cap à l’est. Escortez le fret jusqu’au poste médical puis ordonnez le débarquement."},
  {title:"Les trois cellules",brief:"Au nord de la piste, inspectez le poste de secteur. Isolez les cellules, maîtrisez les foyers et remettez les circuits en service. Les réserves préservées alimenteront la radio."},
  {title:"Deux appels",brief:"Écoutez les appels au relais. Au nord, les pompes à air de l’abri sont à l’arrêt. À l’est, la tour peut ouvrir une route de sortie. Activez le poste prioritaire puis tentez de rejoindre l’autre avant la coupure."},
  {title:"Dernière fréquence",brief:"Activez la balise au sud-est, puis protégez la transmission à pied dans le cercle. Surveillez les arrivées signalées. Rassemblez les survivants sur la plateforme avant de partir."}
]);
const site=(id,x,y,label)=>Object.freeze({id,x,y,label,zone:"lv426",route:"frontier-"+id});
export const RADIO_SITES=Object.freeze({
  relay:site("relay",1019,418,"Écouter les deux appels"),
  shelter:site("shelter",1019,402,"Rétablir l’air de l’abri"),
  tower:site("tower",1039,418,"Rallumer la tour de guidage"),
  beacon:site("beacon",1034,459,"Activer la balise d’évacuation")
});
const calls={
  ...recorderCalls,
  aid:["Poste Est","Sacha ne peut plus marcher. Envoyez deux porteurs au sud de la piste."],
  convoy:["Dépôt","Le fret attend sur le rail nord. Nous suivrons votre APC."],
  network:["Régie","La pression tombe dans trois cellules. Rendez-vous au poste de secteur."],
  listen:["Relais","Deux appels se superposent. Rejoignez le relais pour les séparer."],
  choose:["Relais","Les pompes de l’abri sont au nord, la tour à l’est. Quelle ligne passe en premier ?"],
  shelter:["Abri","On entend les pompes. Maintenez la liaison."],
  tower:["Tour","Je reçois votre signal. Gardez cette fréquence."],
  window:["Régie","Il reste un peu de charge. Courez vers le deuxième poste."],
  air:["Abri","L’air circule de nouveau. La tour ne répond plus."],
  light:["Tour","Couloir de sortie dégagé. Nous avons perdu l’abri."],
  both:["Relais","Les deux lignes tiennent. Les familles peuvent rejoindre la piste."],
  beacon:["Navigation","Rejoignez la balise. Les circuits sauvés accéléreront notre approche."],
  hold:["Navigation","Signal reçu. Ne quittez pas la zone et surveillez les accès."],
  clear:["Navigation","Approche confirmée. Ramenez toute l’équipe sur la plateforme."]
};
const bit=id=>id==="shelter"?1:2;
const other=id=>id==="shelter"?"tower":"shelter";
const range=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const count=(n,max)=>Number.isInteger(n)&&range(n,0,max);
const foot=(s,p,r)=>s.seat<0&&s.zone===p.zone&&Math.hypot(s.player.x-p.x,s.player.y-p.y)<=r;
const records=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
function radio(s,id){
  const [speaker,text]=calls[id],f=s.frontier;
  f.message={id,speaker,text,until:s.time+5};
  f.log=[...f.log.slice(-15),id];
  return text;
}
export const frontierLog=s=>s.frontier.log.map(id=>calls[id].join(" · "));
export const frontierReady=s=>s.frontier?.phase==="done";
export const frequencyWindow=f=>6+f.reserves*1.5+(f.convoy===2?2:0);
export const holdDuration=f=>22-2*f.reserves-((f.links&2)?3:0);
export const linkDuration=f=>f.links?3:4;
export const holdRange=6;
export const relayRange=4;
const firstPhase=["aid","convoy","network","listen","beacon"];
export function inheritFrontier(s,next,reserves){
  const stage=next.career.stage;
  if(stage<5)return;
  const prior=s.frontier,from=s.career.stage;
  // A failed sortie can be retried. Never award its benefits on failure.
  const f=next.frontier={
    transferred:prior?.transferred??s.relief.rescued+1,
    condition:prior?.condition??Math.ceil(s.relief.stability),
    care:prior?.care??0,convoy:prior?.convoy??0,reserves:0,
    phase:firstPhase[stage-5],elapsed:0,links:0,first:"",log:prior?.log.slice(-15)??[],message:null
  };
  if(stage>5&&from===5)f.care=s.stretcher.care;
  if(stage>6&&from===6)f.convoy=s.driver.assisted>=55&&s.driver.landed>0?2:1;
  if(stage>=8)f.reserves=reserves;
  if(stage>=9){
    f.first=prior.first;f.links=prior.links;
    if((f.links&1)&&from===8)next.career.kits=Math.min(6,next.career.kits+1);
    if(stage===10)f.phase=initialCall(f.links);
  }
  radio(next,f.phase);
}

export function validFrontier(s,reserves){
  const a=s.career?.stage,f=s.frontier;
  if(!(a>=5))return !Object.hasOwn(s,"frontier");
  if(!s.stretcher||!s.driver||!s.grid||!s.base||!s.morale||s.recovery?.patient!=="safe"||
    !records(f,["transferred","condition","care","convoy","reserves","phase","elapsed","links","first","log","message"])||
    !count(f.transferred,4)||f.transferred<2||!count(f.condition,100)||!count(f.care,100)||
    (a===5&&f.care!==0)||!count(f.convoy,2)||(a<=6)!==(f.convoy===0)||
    !count(f.reserves,3)||f.reserves!==(a>=8?reserves:0)||!count(f.links,3)||
    !range(f.elapsed,0,a===10?50:22)||!["","tower","shelter"].includes(f.first))return false;
  const m=f.message;
  if(!Array.isArray(f.log)||f.log.length<1||f.log.length>16||
    !f.log.every(id=>typeof id==="string"&&Object.hasOwn(calls,id))||
    !records(m,["id","text","speaker","until"])||m.id!==f.log.at(-1)||
    m.speaker!==calls[m.id][0]||m.text!==calls[m.id][1]||!range(m.until,0,s.time+5))return false;
  if(a<8)return f.phase===firstPhase[a-5]&&m.id===f.phase&&!f.links&&!f.first&&!f.elapsed;
  if(a===8){
    if(["listen","choose"].includes(f.phase))return m.id===f.phase&&!f.links&&!f.first&&!f.elapsed;
    if(!f.first)return false;
    if(f.phase==="link")return m.id===source(f)&&(!f.links||f.links===bit(f.first))&&f.elapsed<linkDuration(f);
    if(f.phase==="window")return m.id==="window"&&f.links===bit(f.first)&&f.elapsed<frequencyWindow(f);
    return f.phase==="done"&&m.id===(f.links===3?"both":f.links===1?"air":"light")&&
      f.elapsed===0&&(f.links===bit(f.first)||f.links===3);
  }
  if(!f.first||!(f.links&bit(f.first)))return false;
  if(a===10)return validRecorder(f);
  if(a!==9)return false;
  if(m.id!==(f.phase==="done"?"clear":f.phase))return false;
  return f.phase==="hold"?f.elapsed<holdDuration(f):["beacon","done"].includes(f.phase)&&!f.elapsed;
}

function source(f){
  return f.phase==="hold"||f.phase==="beacon"?"beacon":f.phase==="listen"?"relay":
    f.first?(f.links?other(f.first):f.first):"shelter";
}
export function frontierPoints(s){
  const f=s.frontier;
  if(!f||s.career.stage<8||frontierReady(s))return [];
  if(s.career.stage===10)return [recorderPoint(f)];
  if(f.phase==="choose")return [RADIO_SITES.shelter,RADIO_SITES.tower];
  return [RADIO_SITES[source(f)]];
}
export function frontierGoal(s){
  const f=s.frontier,p=frontierPoints(s)[0];
  const label=f.phase==="choose"?"Pompes au nord ou tour à l’est":f.phase==="link"?"Maintenir la liaison":
    f.phase==="hold"?"Défendre la balise":p.label;
  return {...p,label};
}
export function nearbyFrontier(s){
  if(s.career?.stage===10&&s.result==="playing"&&["navPatch","airPatch","launch","pickup"].includes(s.frontier.phase)){
    const p=recorderPoint(s.frontier);
    if(foot(s,p,2.8))return {...p,type:"frontier"};
  }
  if(!s.frontier||s.result!=="playing"||!["listen","choose","window","beacon"].includes(s.frontier.phase))return;
  const p=frontierPoints(s).find(pt=>foot(s,pt,2.8));
  if(p)return {...p,type:"frontier"};
}
export function frontierAction(s){
  const p=nearbyFrontier(s);
  if(!p)return "";
  if(s.career.stage===10)return recorderAction(s,radio);
  const f=s.frontier;
  f.elapsed=0;
  signalField(s,p.id==="beacon"?"alarm":"radio",p.x,p.y);
  if(p.id==="relay")f.phase="choose";
  else if(p.id==="beacon")f.phase="hold";
  else {f.first||=p.id;f.phase="link";}
  return radio(s,f.phase==="link"?p.id:f.phase);
}

export function frontierMeter(s){
  const f=s.frontier;
  if(!f||s.career.stage<8||s.result!=="playing"||f.phase==="done")return null;
  if(s.career.stage===10)return recorderMeter(s);
  const {phase,elapsed}=f,p=RADIO_SITES[source(f)],hold=phase==="hold";
  const interrupted=(phase==="link"||hold)&&!foot(s,p,hold?holdRange:relayRange);
  const title={listen:"Relais de secours",choose:"Choisissez le premier appel",link:f.links?"Seconde liaison":"Première liaison",
    window:"Deuxième appel",beacon:"Balise de départ",hold:"Transmission"}[phase];
  const duration=hold?holdDuration(f):phase==="window"?frequencyWindow(f):phase==="link"?linkDuration(f):0;
  const hint=interrupted?"Revenez à pied dans le cercle":({
    listen:"Deux lignes en détresse",choose:"Nord · air de l’abri / Est · guidage",link:"Restez à pied dans le cercle",
    window:(f.first==="tower"?"Rejoignez les pompes":"Rejoignez la tour")+" avant la coupure",
    beacon:f.reserves+" / 3 circuits · "+holdDuration(f)+" s de liaison",hold:"Couvrez les accès à pied"
  })[phase];
  return {title,hint,interrupted,duration,left:Math.max(0,duration-elapsed),fraction:duration?elapsed/duration:0};
}

export function stepFrontier(world,s,dt,warnFrontier){
  const f=s.frontier;
  if(!f||s.result!=="playing")return;
  if(s.career.stage===10)return stepRecorder(world,s,dt,warnFrontier,radio);
  if(f.phase==="window"){
    f.elapsed+=dt;
    if(f.elapsed+1e-8<frequencyWindow(f))return;
    f.elapsed=0;f.phase="done";radio(s,f.links===1?"air":"light");
  }else if(f.phase==="link"){
    const id=source(f),p=RADIO_SITES[id];
    if(!foot(s,p,relayRange))return;
    f.elapsed+=dt;
    if(f.elapsed+1e-8<linkDuration(f))return;
    f.links|=bit(id);f.elapsed=0;f.phase=f.links===3?"done":"window";
    radio(s,f.links===3?"both":"window");
    signalField(s,"power",p.x,p.y);
  }else if(f.phase==="hold"&&foot(s,RADIO_SITES.beacon,holdRange)){
    const before=f.elapsed;
    f.elapsed+=dt;
    // Warn at the actual entry point before each arrival. Existing pack cap,
    // occupation checks and evacuation rules apply throughout this sequence.
    const timings=[.5,4.5,8.5,13,17];
    for(let i=0;i<timings.length;i++)
      if(before<timings[i]&&f.elapsed>=timings[i])warnFrontier(world,s,i);
    if(f.elapsed+1e-8<holdDuration(f))return;
    f.phase="done";f.elapsed=0;
    radio(s,"clear");signalField(s,"confirm",s.player.x,s.player.y);
  }
}

export function frontierEnding(s){
  const f=s.frontier;
  if(f&&s.career.stage===10&&s.result==="complete")return recorderEnding(s);
  if(!f||s.career.stage!==9||s.result!=="complete")return null;
  if(f.links===1)return {id:"refuge",title:"À l’abri",text:"Les familles respirent à nouveau. Sans guidage, la navette attend une éclaircie. Les premières équipes reviennent chercher les blessés."};
  if(f.links===2)return {id:"passage",title:"Couloir ouvert",text:"La navette franchit le front de cendres. La tour guide les derniers véhicules. L’appel de l’abri reste sans réponse."};
  const lost=s.squad.members.some(m=>s.career.roster[m.id].lost||m.recruited&&!m.hp);
  if(!lost&&f.reserves===3&&f.care>=80&&f.condition>=80&&f.transferred===4&&f.convoy===2)
    return {id:"dawn",title:"À la première lumière",text:"Les familles montent à bord avec Sacha et Liv. Les trois cellules restent sous tension. Le dernier message du poste confirme que le convoi a ouvert la route."};
  return {id:"echo",title:"Deux voix dans la nuit",text:"La tour et l’abri répondent ensemble. Les civils embarquent pendant que la régie coupe les dernières lignes. Les noms de l’équipe restent gravés dans le journal."};
}
