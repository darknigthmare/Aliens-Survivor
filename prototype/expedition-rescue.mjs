import {recoveryPoints,recoveryStatus} from "./world-recovery.mjs";

const $=id=>document.getElementById(id);

function stationControl(job,members,crew,onAction){
  const block=document.createElement("label"),title=document.createElement("strong"),badge=document.createElement("span");
  const select=document.createElement("select"),hint=document.createElement("small");
  title.textContent=job.label;
  badge.textContent=job.active?"En service":job.memberId?"En attente":"Libre";
  if(job.active)block.className="active";
  select.dataset.station=job.id;
  select.setAttribute("aria-label",job.label);
  select.add(new Option(members.length||job.memberId?"Poste libre":"Aucune recrue",""));
  for(const m of members)select.add(new Option(m.name,m.id));
  // Une affectation peut survivre à la sortie, avant le prochain recrutement.
  if(job.memberId&&!members.some(m=>m.id===job.memberId)){
    const m=crew.find(m=>m.id===job.memberId);
    if(m){
      const reserve=new Option(m.name+(m.hp?" · Réserve":" · Blessé"),m.id);
      reserve.disabled=true;
      select.add(reserve);
    }
  }
  select.value=job.memberId||"";
  select.disabled=!members.length&&!job.memberId;
  // La manette parcourt les noms sans affecter l’équipier avant validation.
  const current=select.value;
  select.onblur=()=>{select.value=current;};
  select.onchange=()=>{if(!select.selectedOptions[0]?.disabled)onAction(job.id,select.value);};
  hint.textContent=job.hint;
  block.append(title,badge,select,hint);
  return block;
}

export function interventionControl(action,onAction,group="recovery"){
  const button=document.createElement("button"),title=document.createElement("strong"),hint=document.createElement("small");
  button.dataset[group]=action.id;
  if(group==="stretcher")button.dataset.patient=action.memberId||"";
  button.disabled=!action.enabled;
  title.textContent=action.label;
  hint.textContent=action.hint;
  button.append(title,hint);
  button.onclick=()=>onAction(action.id,action.memberId);
  return button;
}

export function renderRecovery(world,s,pad,message,onAction,onRoute){
  const status=recoveryStatus(world,s);
  if(!status)return;
  $("recovery-summary").textContent=status.summary;
  $("recovery-hint").textContent=status.hint;
  $("recovery-feedback").textContent=message;
  const stations=$("recovery-stations"),actions=$("recovery-actions"),previous=document.activeElement?.dataset;
  stations.replaceChildren(...status.stations.map(job=>stationControl(job,status.members,s.squad.members,onAction)));
  actions.replaceChildren(...status.actions.map(a=>interventionControl(a,onAction)));
  $("station-help").textContent=!status.members.length?"Recrutez un équipier à pied pour lui confier un poste.":
    pad?"Haut et bas · Poste   /   Gauche et droite · Équipier   /   A ou Croix · Affecter":
    "Un poste par équipier. Choisissez « Poste libre » pour annuler une affectation.";
  const [patient]=recoveryPoints(world,s),guide=$("recovery-guide");
  guide.hidden=!patient;
  guide.textContent=patient?"Guider · "+patient.label:"";
  guide.onclick=patient?()=>onRoute(patient.route):null;
  $("recovery-controls").textContent=(world.id==="hadley"&&!s.career?
    "Remorque · Montez dans le Power Loader et arrêtez-le à 1,6 à 6 m de la coque de l’APC vide. Attelez, tirez sur 6 m puis freinez pour dépanner. ":"")+
    "Treuil · Immobilisez l’APC ou le Cheyenne à moins de 18 m d’un engin sans charge."+
    (patient?" À bord du Power Loader, freinez près de Liv puis au quai et interagissez à chaque arrêt.":"");
  const controls=[...$("recovery-panel").querySelectorAll("[data-station]:enabled,[data-recovery]:enabled")];
  const focus=controls.find(b=>previous?.station&&b.dataset.station===previous.station||
    previous?.recovery&&b.dataset.recovery===previous.recovery);
  (focus??controls[0]??$("recovery-back")).focus();
}
