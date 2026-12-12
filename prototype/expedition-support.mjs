import {canMobilize,roles} from "./world-specialists.mjs";
import {defenseStatus,defenseIntegrity} from "./world-defense.mjs";
import {moraleStatus,STANCES} from "./world-morale.mjs";
import {incidentStatus} from "./world-incident.mjs";
import {radioCaption} from "./world-atmosphere.mjs";
import {defensePoints,memberReadout,warningReadout} from "./expedition-briefing.mjs";

const $=id=>document.getElementById(id);
function text(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}

export function incidentReadout(s,goal){
  const alert=incidentStatus(s);
  if(!alert||goal?.route!=="incident"||!alert.hint.startsWith(goal.label))return alert;
  const phase=s.incident.phase;
  if(phase==="escort")return alert;
  const detail=alert.hint.slice(goal.label.length).replace(/^ · /,"");
  const hint=detail||({
    idle:"Activez la balise à pied",rising:"Cabine en approche",arrived:"Arrivée au palier",
    crisis:alert.danger?"Dernier occupant":s.incident.powered?"Courant rétabli":"Accès au tableau électrique"
  })[phase];
  return hint?{...alert,hint}:alert;
}

export function fieldAlerts(s,pos,goal,active){
  const live=s.result==="playing"&&!!s.pack;
  const incident=live&&active==="incident"&&incidentReadout(s,goal);
  $("incident-status").hidden=!incident;
  if(incident){
    text("incident-title",incident.title);
    text("incident-hint",incident.hint);
    $("incident-status").classList.toggle("danger",incident.danger);
  }
  const noise=live?s.pack.noise:0;
  $("noise-status").hidden=!live;
  if(live){
    text("noise-status","Bruit "+noise+" %");
    $("noise-status").style.setProperty("--noise",noise+"%");
    $("noise-status").classList.toggle("loud",noise>=70);
  }
  const warning=live?warningReadout(s,pos):"";
  $("pack-warning").hidden=!warning;
  $("pack-warning").classList.toggle("imminent",live&&s.pack.warning?.zone===s.zone);
  text("pack-warning",warning);
  const caption=live&&radioCaption(s);
  $("field-radio").hidden=!caption;
  text("radio-speaker",caption?.speaker??"");
  text("radio-caption",caption?.text??"");
}

export const stanceHint={
  balanced:"Portée normale. Chacun reste à son poste.",
  quiet:"L’équipe limite ses tirs aux menaces proches.",
  support:"Les secouristes se rapprochent et soignent plus vite."
};

function crewCondition(s,selected){
  $("stances").hidden=$("morale-controls").hidden=!s.morale;
  if(!s.morale)return;
  for(const button of $("stances").querySelectorAll("[data-stance]")){
    const id=button.dataset.stance;
    button.textContent=STANCES[id];
    button.setAttribute("aria-pressed",String(s.morale.stance===id));
  }
  text("stance-hint",stanceHint[s.morale.stance]);
  const status=selected&&moraleStatus(s,selected);
  $("member-morale").hidden=!status;
  if(!status)return;
  $("member-morale").dataset.state=status.state;
  text("morale-state",status.label);
  for(const key of ["stress","morale"]){
    const value=Math.round(status[key]);
    text(key+"-value",value+"/100");
    $(key+"-meter").value=value;
  }
  const notes=[status.grief&&"En deuil",status.synergy&&"Soutien du binôme",
    status.state==="strained"&&(s.morale.stance==="support"?"Entraide active":"Favorisez l’entraide")];
  text("morale-note",notes.filter(Boolean).join(" · "));
}

export function squadTools(world,s,members,selected,pad){
  crewCondition(s,selected);
  $("field-tools").hidden=!s.defense&&!s.bonds&&!s.recovery;
  $("recovery-open").hidden=!s.recovery;
  if(s.recovery){
    $("recovery-open").querySelector("kbd").textContent=pad?"L3":"L";
    const active=s.stretcher?.patient?"Brancard en service":s.driver?.mode==="auto"?"Conduite déléguée":
      s.career?.stage===6?"Conduite et escorte":s.recovery.patient==="carried"?"Liv · Quai médical":
      s.stretcher?"Brancard et conduite":"Postes et dépannage";
    text("recovery-brief",active);
  }
  $("defense-open").hidden=!s.defense;
  $("reinforcement-guide").hidden=!s.bonds;
  if(s.defense){
    $("defense-open").querySelector("kbd").textContent=pad?"R3":"G";
    const stock=s.defense.materials;
    text("defense-brief",stock+(stock>1?" matériaux":" matériau")+" · "+s.defense.items.length+" en place");
  }
  const specialists=roles.slice(3);
  const reserves=s.squad.members.length===3?specialists.map(r=>r.name):
    members.filter(m=>!m.recruited&&specialists.some(r=>r.role===m.role)).map(m=>m.name);
  $("mobilize").hidden=!s.bonds||!reserves.length;
  if(!$("mobilize").hidden){
    const ready=canMobilize(world,s);
    $("mobilize").disabled=!ready;
    text("mobilize-hint",ready?reserves.join(" · "):"À pied au départ ou à la plateforme");
  }
  $("squad-members").classList.toggle("expanded",members.length>3);
  if(selected){
    const {profile,bond,active}=memberReadout(s,selected);
    text("member-profile",profile);
    text("member-bond",bond);
    $("member-bond").classList.toggle("active",active);
  }
}

export function showSquadSection(section="orders"){
  $("squad-main").hidden=section!=="orders";
  $("defense-panel").hidden=section!=="defense";
  $("recovery-panel").hidden=section!=="recovery";
  $("stretcher-panel").hidden=section!=="stretcher";
  $("driver-panel").hidden=section!=="driver";
  $("convoy-panel").hidden=section!=="convoy";
  $("medevac-panel").hidden=section!=="medevac";
  text("squad-heading",{defense:"Défenses",recovery:"Secours",orders:"Escouade",stretcher:"Brancard",driver:"Conduite",convoy:"Convoi",medevac:"Évacuation"}[section]);
  $("squad-body").scrollTop=0;
}

export function renderFortifications(world,s,message,onOrder,onRoute){
  const status=defenseStatus(world,s);
  if(!status)return;
  text("defense-summary",status.summary);
  text("defense-hint",status.hint);
  text("defense-feedback",message);
  const controls=$("defense-actions"),before=document.activeElement?.dataset?.defense;
  controls.replaceChildren(...status.actions.map(action=>{
    const button=document.createElement("button"),title=document.createElement("strong"),small=document.createElement("small");
    button.dataset.defense=action.id;
    button.disabled=!action.enabled;
    title.textContent=action.label;
    small.textContent=action.hint;
    button.append(title,small);
    button.onclick=()=>onOrder(action.id);
    return button;
  }));
  const items=defensePoints(s);
  $("defense-field").hidden=!items.length;
  $("defense-routes").replaceChildren(...items.map(p=>{
    const button=document.createElement("button");
    const item=s.defense.items.find(item=>item.id===p.installation);
    button.dataset.route=p.route;
    button.textContent=p.label+" · "+Math.ceil(defenseIntegrity(item)*100)+" %";
    button.onclick=()=>onRoute(p.route);
    return button;
  }));
  const current=[...controls.children].find(b=>!b.disabled&&b.dataset.defense===before);
  (current??controls.querySelector("button:enabled")??$("defense-back")).focus();
}
