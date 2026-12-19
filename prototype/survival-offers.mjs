import {GENERAL_PASSIVE_IDS} from "./passives.mjs";

const rotate=(cards,n)=>{
  if(!cards.length) return [];
  const start=n%cards.length;
  return [...cards.slice(start),...cards.slice(0,start)];
};

// Only rank cards already admitted by the mission, directives, slots and banishes.
// The level drives the rotation, so previewing a refresh cannot advance the run RNG.
export function survivalOffers(run,cards,previous,defs,passiveRank) {
  const {p,weaponId,supportWeapons}=run;
  const turn=Math.max(0,p.level-2);
  const primary=defs[weaponId].passive;
  const linked=[],recipes=[];
  const equipped=[{weaponId,rank:p.rank,evolved:run.evolved},...supportWeapons];
  for(const item of equipped) {
    const id=defs[item.weaponId].passive;
    const card=id===primary ? (weaponId==="weapon_m41a"?"cadence":"specialization") : "passive:"+id;
    if(!cards.includes(card)) continue;
    if(!linked.includes(card)) linked.push(card);
    if(!item.evolved && item.rank===8 && passiveRank(run,id)<3 && !recipes.includes(card)) recipes.push(card);
  }
  const ranks=rotate(cards.filter(id=>id.startsWith("rank:")),turn);
  const equipment=cards.filter(id=>id.startsWith("equip:"));
  const offensive=equipment.filter(id=>defs[id.slice(6)].damage>0);
  const general=GENERAL_PASSIVE_IDS.map(id=>"passive:"+id).filter(id=>cards.includes(id));
  // These also benefit the base kit (deployments, magazines, acid and crate drops).
  const shared=["armor","passive:passive_circuits","passive:passive_magazine","passive:passive_filter","passive:passive_logistics"];
  const useful=new Set([...general,...linked,...shared]);
  const supplies=cards.filter(id=>id.startsWith("medical:")||id==="noise:reserve");
  const injured=p.hp<p.maxHp;
  const eligible=cards.filter(id=>!id.startsWith("passive:") || useful.has(id) || passiveRank(run,id.slice(8))>0);
  const available=eligible.filter(id=>id!=="heal" || injured || eligible.length===1);

  const selected=[];
  function offer(...preferences) {
    if(selected.length===3) return;
    const card=preferences.find(id=>available.includes(id) && !previous.includes(id) && !selected.includes(id));
    if(card) selected.push(card);
  }

  // A spent kit or a due capacity upgrade stays visible, even with multiple
  // evolution recipes. A shared affinity needs only one slot.
  for(const id of supplies) offer(id);
  offer(...recipes);
  // Two supplies already include a medical option. Keep the remaining slot
  // for build progress rather than offering three replenishments together.
  if(injured && selected.length<2) {
    if(p.maxHp-p.hp>=25 || p.hp<=p.maxHp/2) offer("heal");
    if(!selected.includes("heal")) offer("armor","passive:passive_endurance","passive:passive_recovery","heal");
  }
  offer("damage",...ranks);
  if(!supportWeapons.length) {
    if(turn<3) offer(...rotate(offensive,turn));
    else offer(...rotate(equipment,turn));
  }
  offer(...recipes);
  if(turn%3===0) offer(...rotate(linked,Math.floor(turn/3)));
  if(supportWeapons.length) {
    if(turn%2===0) offer(...ranks);
    else offer(...rotate(equipment,Math.floor(turn/2)));
  }
  offer(...rotate(general,turn));
  offer(...rotate(linked,turn));
  offer(...rotate(shared,turn));
  // Exhaust fresh, valid alternatives before repeating any card from a refresh.
  const fallback=rotate(available,turn);
  for(const id of fallback) offer(id);
  for(const id of fallback) if(selected.length<3 && !selected.includes(id)) selected.push(id);
  // Preserve the familiar primary-rank shortcut when that card is available.
  if(selected.includes("damage")) return ["damage",...selected.filter(id=>id!=="damage")];
  return selected;
}
