// ORI gameplay adaptation of 07_ABILITIES §3, weapon_pistol. No film claim.
export const COUNTERFIRE = Object.freeze({capacity:16, lifetime:600});

// A geometric contact hit is evidence even when temporary invulnerability
// absorbs its damage. Repeated hits from one waiting attacker do not add rounds.
export function queueCounterfire(queue=[], enemyId, tick) {
  if (!Number.isSafeInteger(enemyId) || enemyId<=0 || !Number.isSafeInteger(tick) || tick<0) return queue;
  if (queue.some(hit=>hit.enemyId===enemyId) || queue.length>=COUNTERFIRE.capacity) return queue;
  return [...queue,{enemyId,at:tick}];
}

export function pruneCounterfire(queue, tick, live) {
  const keep=hit=>tick-hit.at<COUNTERFIRE.lifetime && live(hit.enemyId);
  return queue.every(keep)?queue:queue.filter(keep);
}

// Only invoked when the weapon can fire and no Facehugger owns its priority.
// An attacker that has escaped range/visibility is discarded, not shot through
// a wall. The selected entry remains pending until ammunition is really spent.
export function counterfireTarget(queue, enemies, eligible) {
  let skipped=0;
  for (const hit of queue) {
    const target=enemies.find(e=>e.id===hit.enemyId && !e.dead);
    if (target && eligible(target)) return {target,queue:skipped?queue.slice(skipped):queue};
    skipped++;
  }
  return {target:null,queue:skipped?[]:queue};
}

export function consumeCounterfire(queue, enemyId) {
  return queue.filter(hit=>hit.enemyId!==enemyId);
}

export function validCounterfire(queue,tick,nextId) {
  return Number.isSafeInteger(tick) && tick>=0 && Number.isSafeInteger(nextId) && nextId>0 &&
    Array.isArray(queue) && queue.length<=COUNTERFIRE.capacity &&
    new Set(queue.map(hit=>hit?.enemyId)).size===queue.length && queue.every(hit=>
      hit!==null && typeof hit==='object' && !Array.isArray(hit) &&
      Object.keys(hit).sort().join()==='at,enemyId' &&
      Number.isSafeInteger(hit.enemyId) && hit.enemyId>0 && hit.enemyId<nextId &&
      Number.isSafeInteger(hit.at) && hit.at>=0 && hit.at<=tick && tick-hit.at<COUNTERFIRE.lifetime) &&
    queue.every((hit,index)=>index===0 || queue[index-1].at<=hit.at);
}
