// ORI — couloir de service de la plateforme de Hadley. Les trois tourets
// mobiles sont propres à la partie. Le plan immuable reste partagé.
export const PASSAGE=Object.freeze({zone:"lv426",x:1006.5,y:464,width:4.8,length:5});
export const reelIds=Object.freeze(["1","2","3"]);
export const isBlocker=c=>reelIds.includes(c?.id);
export const cargoName=c=>(isBlocker(c)?"bobine ":"caisse ")+c.id;

export function newBlockers(){
  const {zone,x,y}=PASSAGE;
  return reelIds.map((id,i)=>({id,zone,x:x+(i-1)*1.65,y,state:"waiting"}));
}

// Marges arrondies. Une bobine qui mord encore sur le passage ne compte
// pas comme dégagée, même si le pilote l'a simplement prise dans les pinces.
export function blocksPassage(c){
  if(!isBlocker(c)||c.zone!==PASSAGE.zone||!["waiting","held"].includes(c.state))return false;
  const dx=Math.max(0,Math.abs(c.x-PASSAGE.x)-PASSAGE.width*.5);
  const dy=Math.max(0,Math.abs(c.y-PASSAGE.y)-PASSAGE.length*.5);
  return dx*dx+dy*dy<.7*.7;
}

export const passageBlocked=s=>s.freight?.blockers?.filter(blocksPassage).length??0;
