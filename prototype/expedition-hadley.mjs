import {medevacAction,medevacStatus} from "./world-medevac.mjs";
import {stretcherPoints} from "./world-stretcher.mjs";
import {convoyAction,convoyGoal,convoyPoints,convoyStatus} from "./world-convoy.mjs";
import {colonyGoal,colonyPoints,colonyStatus} from "./world-colony.mjs";
import {worksGoal,worksPoints,worksStatus} from "./world-works.mjs";
import {INCIDENT,incidentGoal,incidentStatus} from "./world-incident.mjs";
import {GRID,gridStatus} from "./world-grid.mjs";
import {heldCrate} from "./world-freight.mjs";
import {interventionControl} from "./expedition-rescue.mjs";
import {trailerHint} from "./world-trailer.mjs";

const $=id=>document.getElementById(id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const aboard=s=>s.vehicles[s.seat];
const units=value=>value.replace(/(\d) (m\/s|m|s|%)(?=\s|$|[.,])/g,"$1\u00a0$2");
function text(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}

export function fieldPoints(s){
  return [...worksPoints(s),...colonyPoints(s),...convoyPoints(s)];
}
// Après une reprise, le bras en charge ou le poste de secours restent prioritaires.
export function resumeFieldRoute(s){
  if(s.career||s.result!=="playing"||!s.works||s.stretcher?.phase!=="idle"||
    s.driver?.mode==="auto"||["convoy","delivered"].includes(s.driver?.phase)||
    ["auto","stopping","blocked","paused"].includes(s.convoy?.mode))return "";
  if(["carry","secure","rig"].includes(s.works.phase))return "works";
  if(s.works.phase==="ready"&&aboard(s)?.kind==="loader")return "works";
  if(s.colony?.phase==="alert"&&colonyPoints(s).length)return "colony";
  return "";
}
export function fieldGoal(world,s,route){
  if(route==="works")return worksGoal(world,s);
  if(route==="colony")return colonyGoal(world,s);
  if(route?.startsWith("convoy-"))return convoyPoints(s).find(p=>p.route===route);
  if(route==="next"&&s.stretcher?.phase==="idle"&&["auto","stopping","blocked","paused"].includes(s.convoy?.mode)){
    return convoyGoal(world,s);
  }
}
export function fieldMenu(world,s){
  const work=worksGoal(world,s),block=colonyGoal(world,s),route=convoyStatus(world,s);
  const rescue=s.medevac&&s.stretcher?.patient!=="ward"&&(stretcherPoints(s).length||medevacStatus(world,s));
  $("works-guide").hidden=!work;
  $("colony-guide").hidden=!block;
  $("medevac-open").hidden=!rescue;
  $("convoy-open").hidden=!route;
  if(work||block||rescue||route)$("aid-tools").hidden=false;
  if(work)text("works-brief","Guider · "+work.label);
  if(block)text("colony-brief","Guider · "+block.label);
  if(rescue)text("medevac-brief",s.medevac.carrier?"Transport en cours":"APC ou Cheyenne");
  if(route)text("convoy-brief",route.points.length?stepCount(route):"Tracer un itinéraire");
}

export function fieldAction(world,s,group,id,value){
  if(group==="medevac")return medevacAction(world,s,id);
  if(group==="convoy")return convoyAction(world,s,id,value);
  return "Commande inconnue.";
}

function renderMedevac(world,s,message,onOrder,onRoute){
  const status=medevacStatus(world,s),[goal]=stretcherPoints(s);
  text("medevac-summary",status?.title||"APC ou Cheyenne");
  text("medevac-feedback",message);
  text("medevac-hint",status?.hint||"Débutez le portage à pied, puis approchez-vous d’un véhicule arrêté au sol.");
  text("medevac-controls","Une fois le brancard prêt, chargez le blessé dans l’APC ou le Cheyenne. Restez à l’arrêt pendant trois secondes à moins de 3 m du poste de soins. En cas d’urgence, vous pouvez débarquer en chemin.");
  const actions=$("medevac-actions"),guide=$("medevac-guide");
  actions.replaceChildren(...(status?.actions??[]).map(a=>interventionControl(a,onOrder,"medevac")));
  guide.hidden=!goal;
  if(goal){
    guide.textContent="Guider · "+goal.label;
    guide.onclick=()=>onRoute(goal.route);
  }
  (actions.querySelector("button:enabled")??(goal?guide:$("medevac-back"))).focus();
}
const stepCount=status=>status.points.length+" étape"+(status.points.length===1?"":"s")+" sur 8";

function toggleGroup(parent,field,items,current,onOrder){
  parent.replaceChildren(...items.map(item=>{
    const button=document.createElement("button");
    button.dataset[field==="speed"?"convoySpeed":"convoyFormation"]=item.id;
    button.textContent=units(item.label);
    button.setAttribute("aria-pressed",String(current===item.id));
    button.onclick=()=>onOrder(field,item.id);
    return button;
  }));
}
function renderRoute(world,s,pad,message,onOrder,keep){
  const status=convoyStatus(world,s);
  if(!status)return;
  const previous=document.activeElement?.dataset;
  const select=$("convoy-member");
  const preferred=keep?select.value:status.memberId;
  select.replaceChildren(...status.members.map(m=>new Option(m.name,m.id)));
  if(!status.members.length)select.add(new Option("Aucun équipier",""));
  if(preferred&&status.members.some(m=>m.id===preferred))select.value=preferred;
  select.disabled=!status.members.length||status.mode==="auto";
  select.onchange=()=>{
    if(pad)$("route-actions").querySelector('[data-convoy="start"]:enabled')?.focus();
  };
  text("route-help",!status.members.length?"Montez dans l’APC avec un équipier.":
    pad?"Gauche et droite pour choisir le conducteur. A pour valider.":"Le frein et la direction reprennent la main.");
  text("route-summary",status.summary);
  text("route-hint",units(status.hint));
  text("route-feedback",message);
  text("route-count",stepCount(status));
  $("convoy-map").disabled=["auto","stopping"].includes(status.mode);
  toggleGroup($("route-formations"),"formation",status.formations,status.formation,onOrder);
  toggleGroup($("route-speeds"),"speed",status.speeds,status.speed,onOrder);
  const edits=[],controls=[];
  for(const a of status.actions){
    const button=interventionControl(a,id=>onOrder(id,id==="start"?select.value:""),"convoy");
    if(["clear","undo"].includes(a.id)){
      button.title=a.hint;
      button.textContent=a.label;
      edits.push(button);
    }else controls.push(button);
  }
  $("route-actions").replaceChildren(...controls);
  $("route-edit-actions").replaceChildren(...edits);
  const old=[...$("convoy-panel").querySelectorAll("button:enabled")].find(b=>
    ["convoySpeed","convoyFormation","convoy"].some(k=>previous?.[k]&&b.dataset[k]===previous[k]));
  const first=$("convoy-map").disabled?controls.find(b=>b.disabled===false):$("convoy-map");
  (old??first??$("convoy-back")).focus();
}
export function renderFieldPanel(world,s,group,pad,message,dispatch,onRoute,keep=false){
  const onOrder=(id,value)=>dispatch(group,id,value);
  if(group==="medevac")renderMedevac(world,s,message,onOrder,onRoute);
  else renderRoute(world,s,pad,message,onOrder,keep);
}

// Un seul bandeau d’activité. La radio et les préavis de danger restent séparés.
function display(id,phase,status){
  const panel=$(id+"-status");
  if(panel.dataset.phase!==phase)panel.dataset.phase=phase;
  panel.hidden=!status;
  if(status){
    text(id+"-title",status.title||status.summary);
    text(id+"-instruction",units(status.hint));
    panel.classList.toggle("danger",!!status.danger);
  }
  return panel;
}
export function focusAlert(s,pos,goal){
  if(!s.recovery)return "";
  if(s.medevac?.carrier)return "medevac";
  if(s.stretcher?.phase&&s.stretcher.phase!=="idle")return "stretcher";
  if(["auto","stopping","blocked"].includes(s.convoy?.mode))return "route";
  if(s.driver?.mode==="auto")return "driver";
  if(goal?.route?.startsWith("convoy-"))return "route";
  if(goal?.route?.startsWith("driver-"))return "driver";
  if(["incident","works","grid","colony"].includes(goal?.route))return goal.route;
  if(s.career)return ({3:"incident",6:"driver",7:"grid"})[s.career.stage]??"";
  if(aboard(s)?.kind==="apc"){
    if(s.convoy?.mode!=="idle"&&s.convoy?.points.length)return "route";
    if(["convoy","delivered"].includes(s.driver?.phase)||s.driver?.mode==="blocked")return "driver";
  }
  // Une tâche distante ne masque pas les informations du secteur actuel.
  if(s.zone!=="lv426")return colonyStatus(s)?"colony":"";
  const nearby=[
    ["works",worksStatus(s)&&worksPoints(s)[0],18],
    ["colony",colonyStatus(s)&&colonyPoints(s)[0],24],
    ["grid",gridStatus(s)&&GRID.cells[1].valve,28],
    ["incident",incidentStatus(s)&&(incidentGoal(s)??INCIDENT.shelter),30]
  ].filter(([,p,r])=>p?.zone===s.zone&&distance(pos,p)<r);
  return nearby.sort((a,b)=>distance(pos,a[1])-distance(pos,b[1]))[0]?.[0]??"";
}
export function fieldHud(world,s,pos,goal){
  const active=s.result==="playing"?focusAlert(s,pos,goal):"";
  const vehicle=active==="medevac"&&medevacStatus(world,s);
  const panel=display("medevac",s.stretcher?.phase||"",vehicle);
  panel.dataset.carrier=s.medevac?.carrier||"";
  const route=display("route",s.convoy?.mode||"",active==="route"&&convoyStatus(world,s));
  route.dataset.mode=s.convoy?.mode||"";
  route.dataset.index=String(s.convoy?.index??0);
  display("colony",s.colony?.phase||"",active==="colony"&&colonyStatus(s));
  const work=active==="works"&&worksStatus(s);
  if(work?.hint===goal?.label&&work)work.hint="Pinces en position";
  const works=display("works",s.works?.phase||"",work);
  works.dataset.index=String(s.works?.index??0);
  if(work){
    $("works-progress").value=work.percent;
    $("works-progress").hidden=!["rig","secure"].includes(s.works.phase);
  }
  return active;
}
export function fieldContext(s,device,action,active){
  const v=aboard(s);
  const command=(key,pad,label)=>device==="touch"?label:(device==="pad"?pad:key)+" · "+label;
  if(s.trailer){
    if(s.trailer.phase==="repair")return trailerHint(s);
    return action?command("E","A / ×",action.label):trailerHint(s);
  }
  if(s.medevac?.elapsed>0)return "Transfert médical · Restez à l’arrêt";
  if(action?.type==="medevac")return command("E ou V","A ou X",action.label);
  if(s.medevac?.carrier&&!v.airborne)return command("Maj","RB / R1","Freiner pour stationner");
  if(action?.type==="works")return command("E","A / ×",action.label);
  if(active==="works"&&v?.kind==="loader"&&!s.recovery?.tow&&!heldCrate(s)&&s.recovery?.patient!=="carried"){
    const target=worksPoints(s)[0];
    if(target&&distance(v,target)>6)return s.works.phase==="carry"?"Rejoignez le support":"Avancez avec les pinces libres";
    return Math.abs(v.speed)>.1?command("Maj","RB / R1","Freiner"):"Stationnez face à la charge";
  }
  if(active==="route"&&v?.kind==="apc"&&!s.recovery?.tow){
    if(s.convoy.mode==="auto")return command("Maj","RB / R1","Freiner pour reprendre le volant");
    if(s.convoy.mode==="stopping")return "Arrêt en cours";
    if(["paused","blocked"].includes(s.convoy.mode)&&Math.abs(v.speed)<=.1)
      return device==="touch"?"Escouade · Secours · Convoi":command("L","L3","Secours · Convoi");
  }
  return "";
}
