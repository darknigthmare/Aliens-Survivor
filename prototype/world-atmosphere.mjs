// Création originale pour les deux expéditions de Hadley. Horloge de jeu
// uniquement, sans champ dans la sauvegarde ni tirage dans le moteur.
import {playFieldRadio} from "./field-audio.mjs";
import {HORDE} from "./world-horde.mjs";
import {moraleState} from "./world-morale.mjs";

const radios=new WeakMap();
const rescue={
  located:"Balise lue. Contrôlez la position.",
  down:"Civil à terre. Portez-lui secours.",
  escorted:"Escorte en route. Cap sur l’abri.",
  evacuated:"Accueil confirmé au refuge."
};
const power={
  powered:"Courant rétabli. Rejoignez la console.",
  transferring:"Liaison établie. Restez à portée.",
  complete:"Plan reçu. Vous pouvez décrocher."
};
export function radioCaption(s){
  const r=radios.get(s);
  if(!r||s.result!=="playing"||r.zone!==s.zone||s.time>=r.until||
    r.warning&&!s.pack?.warning)return null;
  return r.line;
}

// Observer les fronts et non les niveaux. Une reprise ne raconte pas à nouveau
// les secours, les mobilisations, les objectifs ou l'embarquement déjà réalisés.
export function updateRadio(s){
  if(s.result!=="playing"){radios.delete(s);return;}
  let r=radios.get(s);
  const opening=!r;
  if(!r){
    r={zone:s.zone,civilians:[],team:[],stress:[],until:0,last:-Infinity,priority:0};
    radios.set(s,r);
  }
  const warning=s.pack?.warning?.zone===s.zone?s.pack.warning:null;
  const v=s.vehicles[s.seat],low=v&&v.maintenance.fuel<=15;
  const holding=s.horde?.hold>0,ready=!s.career&&s.horde?.elapsed>=HORDE.duration;
  const phase=s.operations?.phase,items=s.defense?.items.length??0;
  const supplies=s.freight?.supplies??0;
  const patient=s.recovery?.patient,incident=s.incident?.phase;
  const message=s.frontier?.message,grid=s.grid?.phase;
  const colony=s.colony?.phase,transport=s.stretcher?.phase==="aboard";
  let jam=0;
  if(grid==="fault")for(const cell of s.grid.cells??[])if(cell.breach==="jammed")jam++;
  let priority=0,speaker,text,signal;
  function offer(level,name,message,cue){
    if(level>priority&&message){priority=level;speaker=name;text=message;signal=cue;}
  }
  if(r.zone!==s.zone||r.warning&&!warning){r.zone=s.zone;r.until=0;}
  if(warning&&warning!==r.vent)offer(4,"Veille","Mouvement dans le conduit.");
  if(!opening){
    if(colony!==r.colony){
      if(colony==="alert")offer(3,"Colonie","Feu en A, dépression en D. Fermez les sas de liaison.","gridAlarm");
      if(colony==="safe")offer(2,"Colonie","Six habitants à l’abri. La colonie respire.","sectorClear");
    }
    if(transport&&!r.transport)offer(2,"Secours","Patient à bord. Rejoignez le poste de soins.");
    if(grid==="fault"&&r.grid!=="fault")offer(3,"Réseau","Panne secteur. Rejoignez les relais.","gridAlarm");
    else if(grid==="fault"&&jam>r.jam)offer(3,"Réseau","Circuit bloqué. Vérifiez le relais.","gridBreach");
    else if(grid==="stable"&&r.grid!=="stable")offer(2,"Réseau","Courant rétabli. Réseau stable.","gridReady");
    if(incident!==r.incident){
      if(incident==="crisis")offer(3,"Piste","Cabine bloquée. Coupez la fuite et le feu.","incidentAlarm");
      if(incident==="arrived")offer(2,"Piste","Cabine à quai. Ouvrez la porte.","liftReady");
      if(incident==="clear")offer(2,"Abri","Évacuation confirmée. Secteur sécurisé.","sectorClear");
    }
    if(patient!==r.patient){
      if(patient==="carried")offer(2,"Secours","Nacelle arrimée. Ramenez Liv au quai.");
      if(patient==="safe")offer(2,"Secours","Liv prise en charge au quai.");
    }
    if(holding&&!r.holding)offer(3,"Navette","Approche engagée. Tenez la plateforme.");
    else if(ready&&!r.ready)offer(3,"Navette","Fenêtre ouverte. Appelez depuis la piste.");
    if(low&&!r.low)offer(2,"Garage","Réserve de carburant. Retour conseillé.");
    if(phase!==r.phase)offer(2,"Opérations",power[phase]);
    if(items>r.items)offer(2,"Génie","Installation en place.");
    if(supplies>r.supplies)offer(2,"Fret","Caisse reçue. Soins prêts au quai.");
    if(s.squad?.members.length>r.team.length)offer(2,"Réserve","Paz, Orin et Vale sur le terrain.");
  }
  // Un message de campagne peut attendre la fin d'un préavis plus urgent,
  // mais ne doit jamais se rejouer après sa date d'expiration.
  if(message&&s.time<message.until&&(message.id!==r.messageId||message.until!==r.messageUntil||r.pending&&s.time>0))
    offer(2,message.speaker,message.text,"fieldDispatch");
  for(const [i,p] of (s.civilians??[]).entries()){
    if(!opening&&r.civilians[i]!==p.state)offer(p.state==="down"?3:2,"Secours",rescue[p.state]);
    r.civilians[i]=p.state;
  }
  for(const [i,m] of (s.squad?.members??[]).entries()){
    const state=m.recruited?m.hp>0?"active":"down":"idle";
    const strained=state==="active"&&moraleState(s,m)==="strained";
    if(!opening&&strained&&!r.stress[i])offer(2,m.name,"Sous pression. Besoin de soutien.");
    r.stress[i]=strained;
    if(!opening&&state!==r.team[i]){
      if(state==="down")offer(3,"Escouade",m.name+" à terre. Demande de soutien.");
      if(state==="active")offer(1,m.name,r.team[i]==="down"?"De retour sur pied.":"En liaison. Je vous reçois.");
    }
    r.team[i]=state;
  }
  if(s.time>0&&s.time<2&&!r.greeted)offer(1,"Veille","Liaison ouverte. Restez groupés.");
  r.greeted=s.time>0;
  r.vent=warning;r.low=low;r.phase=phase;r.ready=ready;r.holding=holding;r.items=items;
  r.supplies=supplies;r.patient=patient;r.incident=incident;
  r.grid=grid;r.jam=jam;
  r.colony=colony;r.transport=transport;
  const dispatch=signal==="fieldDispatch",gridSignal=signal?.startsWith("grid");
  if(!priority||priority<4&&s.time<r.until&&(priority<r.priority||
     priority===r.priority&&!dispatch&&!gridSignal))return;
  r.line={speaker,text};r.priority=priority;r.warning=priority===4;
  if(dispatch){r.messageId=message.id;r.messageUntil=message.until;r.pending=s.time===0;}
  r.until=dispatch?message.until:s.time+(r.warning?warning.remaining:3.8);
  // Un préavis en cours reste lisible lors du rechargement sans rejouer le son.
  if((!opening||s.time<2&&!dispatch)&&(signal||priority>=3||s.time-r.last>=3.8)){
    const pan=r.warning?(warning.x-(v??s.player).x)/16:0;
    if(playFieldRadio(text,priority>=3,pan,signal)){
      r.last=s.time;
      return signal??true;
    }
  }
}

// Pluie et brume sont déphasées. L'intégrale du vent évite que les gouttes ne
// sautent quand une rafale arrive ou que l’horloge de jeu est déjà élevée.
export function hadleyWeather(time,reduced=false){
  const t=reduced?0:time,front=t*.039,wind=t*.107;
  const rain=.55-.36*Math.cos(front)+.09*Math.sin(wind);
  return {t,reduced,rain,mist:.54+.37*Math.sin(front-.6),cloud:.5+.5*Math.sin(t*.09+.35),
    velocity:65-34*Math.cos(front)+13*Math.sin(wind),
    drift:65*t-34/.039*Math.sin(front)+13/.107*(1-Math.cos(wind))};
}
