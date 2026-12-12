import {SLOT_CAP,WEAPON_DEFS,PASSIVE_IDS,PASSIVE_LABELS,passiveRank,eligibleEvolutions} from "./core.mjs";
import {RUN_MISSIONS} from "./survival.mjs";
import {isOperation} from "./operation-stats.mjs";
import {passiveEffectText} from "./passives.mjs";
import {equipmentIllustration} from "./requisitions.mjs";

export const hasArsenal = missionId => RUN_MISSIONS.has(missionId) || isOperation(missionId);

function requirements(run,weaponId,rank,passive,full) {
  const missing=[], banished=run.levelTools?.banished??[];
  let blocked=false;
  if(rank<8) {
    const chestOnly=banished.includes("equip:"+weaponId);
    missing.push(chestOnly ? "Rangs par coffre uniquement" : "Arme rang 8");
  }
  const current=passiveRank(run,passive);
  if(current<3) {
    const card=passive===WEAPON_DEFS[run.weaponId].passive
      ? (run.weaponId==="weapon_m41a" ? "cadence" : "specialization") : "passive:"+passive;
    missing.push(PASSIVE_LABELS[passive]+" "+current+"/3");
    if(banished.includes(card)) {missing.push("Passif écarté");blocked=true;}
    else if(!current && full) {missing.push("Passifs complets");blocked=true;}
  }
  return {status:blocked?"blocked":"pending",detail:missing.join(" · ")};
}

function passiveDetail(run,id,rank,weapons) {
  if(id==="passive_second_wind" && run.passiveState.secondWindUsed) return "Déjà utilisé dans cette partie";
  if(id==="passive_armor") return "Jusqu’à "+rank+" PV de dégâts en moins au contact";
  const effect=passiveEffectText(id,rank);
  if(effect) return effect.replaceAll(" ; "," · ");
  return weapons.map(w=>WEAPON_DEFS[w.weaponId]).filter(w=>w.passive===id).map(w=>w.label).join(" · ");
}

// Build only when the player opens the pane. Shared passives occupy a single slot.
export function arsenalReadout(run) {
  if(!hasArsenal(run.missionId)) return null;
  const ready=eligibleEvolutions(run);
  const weapons=[{weaponId:run.weaponId,rank:run.p.rank,evolved:run.evolved},...run.supportWeapons];
  const passives=PASSIVE_IDS.filter(id=>passiveRank(run,id)>0).map(id=>{
    const rank=passiveRank(run,id);
    return {id,label:PASSIVE_LABELS[id],rank,detail:passiveDetail(run,id,rank,weapons)};
  });
  return {
    weapons:weapons.map(({weaponId:id,rank,evolved})=>{
      const {label,evolution,passive}=WEAPON_DEFS[id];
      const progress=evolved ? {status:"active"} : ready.includes(id) ? {status:"ready"}
        : requirements(run,id,rank,passive,passives.length===SLOT_CAP);
      return {id,label,rank,evolution,...progress};
    }),
    passives
  };
}

function node(tag,text,style) {
  const el=document.createElement(tag);
  el.textContent=text;
  if(style) el.className=style;
  return el;
}

const states={active:"Acquise",ready:"Prête au coffre",pending:"À obtenir",blocked:"Bloquée"};
function slot(item,index,maximum) {
  const row=document.createElement("li");
  if(!item) {
    row.className="vacant";
    row.textContent="Emplacement "+(index+1)+" libre";
    return row;
  }
  const image=document.createElement("img");
  image.src=equipmentIllustration(item.id);
  image.alt="";
  const name=node("strong",item.label);
  if(index===0 && item.evolution) name.append(node("span","Principale","arsenal-primary"));
  const rank=node("span","Rang "+item.rank+"/"+maximum,"arsenal-rank");
  rank.style.setProperty("--rank",item.rank/maximum);
  row.append(image,name,rank);
  if(item.evolution) {
    row.dataset.evolution=item.status;
    row.append(node("span",states[item.status]+" · "+item.evolution,"arsenal-evolution"));
  }
  if(item.detail) row.append(node("small",item.detail));
  return row;
}

function group(label,items,maximum) {
  const section=document.createElement("section");
  const heading=node("h3",label);
  heading.append(node("span",items.length+"/"+SLOT_CAP));
  const list=document.createElement("ol");
  list.setAttribute("aria-label",label);
  for(let i=0;i<SLOT_CAP;i++) list.append(slot(items[i],i,maximum));
  section.append(heading,list);
  return section;
}

export function renderArsenal(panel,run) {
  const {weapons,passives}=arsenalReadout(run);
  panel.replaceChildren(
    node("p","Pour évoluer, montez l’arme au rang 8 et son passif au rang 3, puis ouvrez un coffre d’élite ou de boss."),
    group("Armes",weapons,8),group("Passifs",passives,5)
  );
}
