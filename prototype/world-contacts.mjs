import {dropEliteChest, evolved} from "./world-rewards.mjs";
import {signalField} from "./field-cues.mjs";
import {recordWarriorImpact} from "./warrior-trauma.mjs";

// Expedition contacts keep their authored/static array and their seeded horde
// array. Derived keys are namespaced; equal numeric IDs never merge two actors.
export const HORDE_CONTACT_XP=Object.freeze({warrior:3,hugger:2,elite:18});

export function* worldContacts(s){
  for(let i=0;i<s.enemies.length;i++)yield {enemy:s.enemies[i],key:"static:"+i,source:"static"};
  if(s.pack)for(const [i,enemy] of s.pack.enemies.entries())yield {enemy,key:"pack:"+i,source:"static"};
  for(const enemy of s.horde?.enemies??[])yield {enemy,key:"horde:"+enemy.id,source:"horde"};
}

// Both automatic rifle fire and expedition projectiles use this transition.
// Static bodies retain their array slot for old saves; dead horde actors are
// removed immediately, including while the Marine is seated in a vehicle.
export function damageWorldContact(s,contact,damage,impact=null){
  const {enemy,source}=contact;
  if(enemy.hp<=0||!Number.isFinite(damage)||damage<=0)return false;
  if(impact)recordWarriorImpact({tick:Math.floor(s.time*60)},enemy,damage,impact.from,impact.weapon);
  enemy.hp=Math.max(0,enemy.hp-damage);
  if(enemy.hp>0)return false;
  s.kills++;
  if(s.horde){
    const h=s.horde;
    h.kills++;h.xp+=HORDE_CONTACT_XP[enemy.kind]??0;
    if(source==="horde"&&enemy.kind==="elite"){
      dropEliteChest(h,enemy);
      signalField(s,"hordeChest",enemy.x,enemy.y);
    }
    if(s.seat===-1&&s.hp>0&&h.kills%10===0&&evolved(h,"renewal"))s.hp=Math.min(100,s.hp+5);
  }
  if(source==="horde"){
    const index=s.horde.enemies.indexOf(enemy);
    if(index>=0)s.horde.enemies.splice(index,1);
  }
  return true;
}
