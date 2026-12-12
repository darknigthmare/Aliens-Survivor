import {fieldCaseCapacity} from "./field-case.mjs";
import {healingAmount,passiveEffectText} from "./passives.mjs";
import {utilityEvolutionText} from "./utility-evolutions.mjs";
import {f44Range,offerLabel, passiveRank, passiveSlots, utilityProfile, TICK, SLOT_CAP, WEAPON_DEFS} from "./core.mjs";

const illustrations = {medical:new URL("../assets/equipment/field_case/closed.png",import.meta.url),noisemaker:new URL("../assets/equipment/noisemaker/field.png",import.meta.url)};
for (const id of ["f44aa","m41a","m56","m240","pistol","grenades","flare","sentry","motion_tracker","mines","apc_support","em_pulse","acid_neutralizer","circuit","supply","cell","protection","medicine"]) {
  illustrations[id] = new URL(`../assets/requisitions/${id}.png`, import.meta.url);
}

const equipment = {
  weapon_f44aa:"Conserve le contact visible jusqu’à sa perte.",
  weapon_m41a:"Tir automatique sur les contacts à portée.",
  weapon_m56:"Rafales automatiques au Smartgun.",
  weapon_m240:"Jet de flammes en cône.",
  weapon_pistol:"Tir automatique au pistolet de service.",
  weapon_grenades:"Explosion de zone à l’arrivée du projectile.",
  weapon_flare:"Zone incendiaire à la position du contact.",
  weapon_sentry:"Pose automatique d’une sentinelle.",
  weapon_motion_tracker:"Balayage périodique des contacts.",
  weapon_mines:"Pose de mines de proximité.",
  weapon_apc_support:"Demande de tir de soutien sur une position.",
  weapon_em_pulse:"Impulsion qui interrompt les synthétiques de sécurité.",
  weapon_acid_neutralizer:"Dissipe les flaques d’acide à portée."
};

function passivePicture(id) {
  if (id==="passive_acquisition") return "f44aa";
  if (id==="passive_armor") return "protection";
  if (id==="passive_logistics" || id==="passive_magazine") return "supply";
  if (id==="passive_stabilizer" || id==="passive_processor") return "circuit";
  return "cell";
}

export function equipmentIllustration(id) {
  const picture=id.startsWith("weapon_") ? id.slice(7) : passivePicture(id);
  return illustrations[picture]??illustrations.supply;
}

export function requisition(run,id) {
  const [action,key] = id.split(":");
  if(action==="evolve"){
    const weapon=WEAPON_DEFS[key],affinity=passiveRank(run,weapon.passive),protocol=utilityEvolutionText(key);
    return {picture:key.slice(7),detail:`${weapon.label} 8/8 + ${weapon.passiveLabel} ${affinity}/5 · ${weapon.evolution}.${protocol?" "+protocol:""} L’arme conserve son emplacement.`};
  }
  if(action==="reward"){
    const details={heal:"Récupérer jusqu’à "+healingAmount(run,25)+" PV, sans dépasser le maximum.",credits:"+25 crédits au règlement de cette partie.",score:"+250 au score local de cette partie.",damage:"+1 % de dégâts pour cette partie · "+run.chestRewards.damage+" → "+(run.chestRewards.damage+1)+" / 10.",ammo:"Recharge les chargeurs équipés jusqu’à leur capacité actuelle."};
    return {picture:key==="heal"?"medicine":key==="ammo"?"supply":"cell",detail:details[key]??"Récompense de terrain"};
  }
  if (action==="medical") {
    const kit=run.fieldCase;
    const capacity=fieldCaseCapacity(kit.rank);
    const next=fieldCaseCapacity(kit.rank+1);
    const detail=key==="refill" ? `Réserve 0 → ${capacity} PV · Soins à portée de la mallette posée.`
      : `Rang ${kit.rank} → ${kit.rank+1} / 3 · Capacité ${capacity} → ${next} PV · +${next-capacity} PV en réserve.`;
    return {picture:"medical",detail};
  }
  if (id==="noise:reserve") return {picture:"noisemaker",detail:"Stock 0 → 2 · Leurre sonore de 5 s. Lancer avec V."};
  if (id === "heal") {
    const recovered = Math.min(healingAmount(run,25),run.p.maxHp-run.p.hp);
    return {picture:"medicine", detail:recovered ? `Récupérer ${recovered} PV · ${run.p.hp} → ${run.p.hp+recovered}` : "Santé déjà au maximum"};
  }
  if (action === "equip" || action === "rank" || id === "damage") {
    const weapon = key || run.weaponId;
    const rank = id === "damage" ? run.p.rank : run.supportWeapons.find(item=>item.weaponId===weapon)?.rank;
    const stage = action === "equip" ? `Arme secondaire · ${run.supportWeapons.length+2}/${SLOT_CAP} emplacements`
      : `Rang ${rank} → ${rank+1} / 8`;
    let detail=equipment[weapon]??`${WEAPON_DEFS[weapon].label} · équipement de terrain.`;
    if (action!=="equip") {
      const def=WEAPON_DEFS[weapon];
      const affinity=passiveRank(run,def.passive);
      const evolved=id==="damage" ? run.evolved : run.supportWeapons.find(item=>item.weaponId===weapon).evolved;
      const old=utilityProfile(weapon,rank,affinity,evolved);
      if (old) {
        const next=utilityProfile(weapon,rank+1,affinity,evolved);
        const seconds=ticks=>(ticks/TICK).toLocaleString("fr",{maximumFractionDigits:1});
        detail=`Rayon ${old.radius} → ${next.radius} px`;
        if (old.duration) detail+=` · ${seconds(old.duration)} → ${seconds(next.duration)} s`;
      } else {
        const damage=def.damage+(rank-1)*def.bonus;
        const unit=weapon==="weapon_flare" ? "Dégâts par 0,5 s" : "Impact";
        detail+=` ${unit} ${damage} → ${damage+def.bonus}.`;
      }
    }
    if (rank===7 && action!=="equip") {
      const def=WEAPON_DEFS[weapon], affinity=passiveRank(run,def.passive);
      detail+=affinity>=3 ? " Évolution au prochain coffre d’élite." :
        " Évolution au coffre avec "+def.passiveLabel+" 3/5 (actuel "+affinity+").";
    }
    return {picture:weapon.slice(7),detail:stage+" · "+detail};
  }
  const passive = id === "armor" ? "passive_armor" : key || WEAPON_DEFS[run.weaponId].passive;
  const current = passiveRank(run,passive);
  const slot = current ? "" : ` · Emplacement ${passiveSlots(run)+1}/${SLOT_CAP}`;
  const picture = passivePicture(passive);
  if (passive==="passive_acquisition") {
    return {picture,detail:`Optique · Rang ${current} → ${current+1} / 5 · Portée ${f44Range(current)} → ${f44Range(current+1)} px.`};
  }
  const effect=passiveEffectText(passive,current+1),previous=passiveEffectText(passive,current);
  if(effect)return {picture,detail:`Passif · Rang ${current} → ${current+1} / 5${slot} · ${previous} → ${effect}`};
  return {picture,detail:`Passif · Rang ${current} → ${current+1} / 5${slot}`};
}

export function drawRequisitionButton(button,run,id,index) {
  const {picture,detail} = requisition(run,id);
  button.className="requisition-choice";
  const image=document.createElement("img");
  image.src=illustrations[picture]??illustrations.supply;
  image.alt="";
  const title=document.createElement("strong");
  title.textContent=(index+1)+" · "+offerLabel(run,id);
  button.setAttribute("aria-keyshortcuts",String(index+1));
  const note=document.createElement("small");
  note.textContent=detail;
  button.append(image,title,note);
}
