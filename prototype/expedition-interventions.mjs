import {stretcherActive,stretcherGoal,stretcherPoints,stretcherStatus,stretcherAction} from "./world-stretcher.mjs";
import {driverGoal,driverPoints,driverStatus,driverAction,STOPS} from "./world-driver.mjs";
import {GRID,gridBlocked,gridCrosses,gridGoal,gridPoints,gridStatus,gridWalls} from "./world-grid.mjs";
import {frontierPoints} from "./world-frontier.mjs";
import {interventionControl} from "./expedition-rescue.mjs";
import {WARD_ROUTE,wardActive,wardAvailable,wardMarker,wardGoal,wardTurn} from "./world-ward.mjs";

const $=id=>document.getElementById(id);
function text(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}

// Les repères du plan et les boutons de l’escouade partagent les mêmes routes.
// Un trajet déjà choisi reste épinglé jusqu’à la fin de son étape.
export function interventionPoints(s){
  const ward=wardAvailable(s)&&!stretcherActive(s)?[wardMarker(s)]:[];
  return [...stretcherPoints(s),...ward,...driverPoints(s),...gridPoints(s),...frontierPoints(s)];
}

export function interventionGoal(world,s,route){
  if(route===WARD_ROUTE)return wardGoal(world,s);
  if(route==="grid")return gridGoal(world,s);
  if(route==="stretcher-patient"||route==="stretcher-post")return stretcherGoal(world,s);
  if(route?.startsWith("driver-"))return driverPoints(s).find(p=>p.route===route);
  if(route?.startsWith("frontier-"))return frontierPoints(s).find(p=>p.route===route);
  if(route!=="next")return;
  if(stretcherActive(s))return stretcherGoal(world,s);
  if(["auto","blocked"].includes(s.driver?.mode)||["convoy","delivered"].includes(s.driver?.phase))return driverGoal(world,s);
}

export function atDriverDock(s){
  const cab=s.vehicles[s.seat];
  return cab?.kind==="apc"&&["convoy","delivered"].includes(s.driver?.phase)&&
    cab.zone===STOPS.east.zone&&Math.hypot(cab.x-STOPS.east.x,cab.y-STOPS.east.y)<=7;
}

// Le plan conserve le poste final. Au sol, guider autour des cloisons et des
// débris avec une marge de 60 cm. Les murs sont partagés par configuration.
const range=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clear=(s,a,b)=>!gridCrosses(s,s.zone,a,b,.6);
let pathCache;
function sectorDistances(s,walls,goal){
  const nodes=[goal,...GRID.cells.map(cell=>cell.valve)];
  for(const [x,y,w,h] of walls)for(const px of [x-1,x+w+1])for(const py of [y-1,y+h+1]){
    const p={x:px,y:py};
    if(!gridBlocked(s,s.zone,px,py,.6)&&!nodes.some(n=>range(n,p)<.15))nodes.push(p);
  }
  // Distances vers le poste à partir des passages visibles. Ce calcul ne
  // dépend pas du joueur, seulement des murs et du poste en service.
  const costs=nodes.map((_,i)=>i?Infinity:0),visited=new Set();
  for(;;){
    let best=Infinity,index=-1;
    for(let i=0;i<nodes.length;i++)if(!visited.has(i)&&costs[i]<best){
      index=i;best=costs[i];
    }
    if(index===-1)break;
    visited.add(index);
    for(let i=0;i<nodes.length;i++){
      const cost=best+range(nodes[index],nodes[i]);
      if(cost<costs[i]&&clear(s,nodes[index],nodes[i]))costs[i]=cost;
    }
  }
  return {walls,goal,nodes,costs};
}

export function sectorPassage(s,goal){
  if(goal?.route===WARD_ROUTE)return wardTurn(s,goal);
  if(goal?.route!=="grid"||s.seat!==-1||s.grid?.phase!=="fault"||s.zone!==goal.zone)return goal;
  const pos=s.player;
  if(clear(s,pos,goal))return goal;
  const walls=gridWalls(s);
  if(pathCache?.walls!==walls||range(pathCache.goal,goal)>0)pathCache=sectorDistances(s,walls,goal);
  const {costs,nodes}=pathCache;
  let best=Infinity,via;
  for(let i=1;i<nodes.length;i++){
    const d=range(pos,nodes[i]),cost=d+costs[i];
    if(d>.12&&cost<best&&clear(s,pos,nodes[i])){best=cost;via=nodes[i];}
  }
  return via?{x:via.x,y:via.y,zone:s.zone,detour:true}:goal;
}

export function interventionMenu(world,s){
  const aid=stretcherStatus(world,s),pilot=driverStatus(world,s);
  $("aid-tools").hidden=$("field-aid-controls").hidden=!aid&&!pilot;
  $("grid-controls").hidden=!gridPoints(s).length;
  $("stretcher-open").hidden=!aid;
  $("driver-open").hidden=!pilot;
  if(aid)text("stretcher-brief",stretcherActive(s)?aid.title:wardAvailable(s)?"Noa · Medlab":"Transport des blessés");
  if(pilot)text("driver-brief",s.driver.mode==="auto"?"Reprendre le volant":"APC et escorte");
}

function driverControls(s,status,buttons,pad,previous){
  const select=$("driver-member");
  const preferred=s.driver.mode==="auto"?status.memberId:previous??status.memberId;
  const members=status.members;
  select.replaceChildren(...members.map(m=>new Option(m.name,m.id)));
  if(!members.length)select.add(new Option("Aucun équipier",""));
  if(preferred&&members.some(m=>m.id===preferred))select.value=preferred;
  select.disabled=!members.length||s.driver.mode==="auto";
  const firstTrip=()=>buttons.querySelector('[data-driver="escort"]:enabled,[data-driver="east"]:enabled,[data-driver="transfer"]:enabled,[data-driver="home"]:enabled');
  select.onchange=()=>{
    if(pad)firstTrip()?.focus();
  };
  text("driver-help",!members.length?"Recrutez un équipier et embarquez ensemble.":
    s.driver.mode==="auto"?"Une direction ou le frein vous rend le volant.":
    pad?"Gauche et droite pour choisir. A ou Croix pour passer au trajet.":"Choisissez un équipier puis une destination.");
  text("driver-controls",!s.career||s.career.stage===6?
    "Au départ, immobilisez l’APC et formez le convoi. Rejoignez le poste Est. La navette attend si vous prenez du retard.":
    "Sur la piste, sélectionnez un équipier à bord puis un trajet. Une direction ou le frein vous rend le volant.");
}

function stretcherControls(world,s,pad,onRoute){
  const patient=stretcherGoal(world,s);
  const guide=$("stretcher-guide");
  guide.hidden=!patient;
  guide.textContent=patient?"Guider · "+patient.label:"";
  guide.onclick=patient?()=>onRoute(patient.route):null;
  if(wardActive(s)){
    text("stretcher-controls","Guidez les porteurs jusqu’au sas. Franchissez-le avec "+(pad?"A ou Croix":"E ou le bouton d’action")+
      ". En cas de blocage, faites demi-tour ou prenez le relais. Au poste, restez à l’arrêt 3 s.");
    return;
  }
  text("stretcher-controls","À pied, donnez l’ordre Suivre à deux équipiers ou portez seul. Attendez la prise en charge puis marchez vers le poste et immobilisez-vous. Après un choc, stabilisez le blessé "+
    (pad?"avec A ou Croix.":"avec la commande d’action.")+" Prendre le relais, Changer de porteurs et Interrompre attendent la pose de la civière avant de libérer les mains.");
}

export function renderIntervention(world,s,group,pad,message,onAction,onRoute){
  const pilot=group==="driver",status=pilot?driverStatus(world,s):stretcherStatus(world,s);
  if(!status)return;
  text(group+"-summary",pilot?status.summary:status.title);
  text(group+"-hint",status.hint);
  text(group+"-feedback",message);
  const actions=$(group+"-actions"),last=document.activeElement?.dataset;
  const select=$("driver-member");
  const dispatch=(id,patient)=>onAction(group,id,pilot?select.value:patient);
  actions.replaceChildren(...status.actions.map(a=>interventionControl(a,dispatch,group)));
  if(pilot)driverControls(s,status,actions,pad,message?select.value:null);
  else{
    if(wardAvailable(s)&&!stretcherActive(s))actions.append(interventionControl({
      id:"locate",memberId:"ward",label:"Guider · Noa",hint:"Medlab · casino ou bloc E",enabled:true
    },()=>onRoute(WARD_ROUTE),group));
    stretcherControls(world,s,pad,onRoute);
  }
  const enabled=[...actions.querySelectorAll("button:enabled")];
  const old=enabled.find(b=>b.dataset[group]===last?.[group]&&b.dataset.patient===last?.patient);
  const first=pilot&&!select.disabled?select:enabled[0];
  (old??first??$(group+"-back")).focus();
}

export function issueIntervention(world,s,group,id,memberId){
  if(group==="driver")return driverAction(world,s,id,memberId);
  if(group==="stretcher")return stretcherAction(world,s,id,memberId);
  return "Intervention indisponible.";
}

function panel(id,state,live){
  const el=$(id+"-status");
  el.hidden=!live;
  const phase=state?.phase||"";
  if(el.dataset.phase!==phase)el.dataset.phase=phase;
  return el;
}

export function interventionHud(world,s,goal,active){
  const live=s.result==="playing";
  const aid=live&&stretcherActive(s)&&stretcherStatus(world,s);
  const mode=s.driver?.mode||"";
  const showDriver=mode==="auto"||mode==="blocked"||["convoy","delivered"].includes(s.driver?.phase)||
    (s.career?.stage===6&&s.driver?.phase==="idle");
  const pilot=live&&active==="driver"&&showDriver&&driverStatus(world,s);
  const grid=live&&active==="grid"&&gridStatus(s);
  const litter=panel("stretcher",s.stretcher,aid);
  const done=String(!!s.stretcher?.done);
  if(litter.dataset.done!==done)litter.dataset.done=done;
  if(aid){
    const show=["carry","handoff","lower-manual","lower-crew","lower-cancel"].includes(s.stretcher.phase);
    text("stretcher-title",aid.title);
    text("stretcher-instruction",aid.hint);
    $("stretcher-meter").hidden=$("stretcher-count").hidden=!show;
    const stability=Math.ceil(s.stretcher.stability);
    litter.classList.toggle("danger",show&&stability<50);
    if(show){
      $("stretcher-meter").value=stability;
      text("stretcher-count",s.stretcher.carriers.length?"Deux porteurs":"Portage manuel");
    }
  }
  const car=panel("driver",s.driver,pilot);
  if(car.dataset.mode!==mode)car.dataset.mode=mode;
  if(pilot){
    text("driver-title",pilot.summary);
    text("driver-instruction",pilot.hint);
  }
  const network=panel("grid",s.grid,grid);
  if(grid){
    text("grid-title",grid.title);
    const measure=s.grid.phase==="fault";
    $("grid-cells").hidden=!measure;
    if(measure)for(const [i,cell] of s.grid.cells.entries()){
      text("circuit-"+i,GRID.cells[i].name+" "+cell.circuit+" %");
      const meter=$("circuit-meter-"+i);
      meter.value=cell.circuit;
      meter.classList.toggle("low",cell.circuit<40);
    }
    text("grid-hint",goal?.route==="grid"&&(measure||grid.hint===goal.label)?"":grid.hint);
    network.classList.toggle("danger",grid.danger);
  }
}
