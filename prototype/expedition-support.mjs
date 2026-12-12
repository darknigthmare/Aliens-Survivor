import {canMobilize,roles} from "./world-specialists.mjs";
import {defenseStatus,defenseIntegrity} from "./world-defense.mjs";
import {radioCaption} from "./world-atmosphere.mjs";
import {defensePoints,memberReadout,warningReadout} from "./expedition-briefing.mjs";

const $=id=>document.getElementById(id);
function text(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}

export function fieldAlerts(s,pos){
  const live=s.result==="playing"&&!!s.pack;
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

export function squadTools(world,s,members,selected,pad){
  $("field-tools").hidden=!s.defense&&!s.bonds;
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

export function showFortifications(open){
  $("squad-main").hidden=open;
  $("defense-panel").hidden=!open;
  text("squad-heading",open?"Défenses":"Escouade");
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
