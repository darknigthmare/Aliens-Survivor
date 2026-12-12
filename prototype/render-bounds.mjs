import {isRoster} from "./franchise-roster.mjs";
import {filmCreatureForType} from "./film-creatures.mjs";

// Only skip body paint. Projectiles, effects, radar, AI and the cosmetic stride samples of
// authored film sprites keep their previous range. Unknown drawings keep the broad halo.
function paintMargin(enemy) {
  if (enemy.type==="warrior") {
    // The 72px sprite extends 60.5px above its anchor, the claw warning reaches 62px.
    return Math.max(72,enemy.r+4);
  }
  if (isRoster(enemy.type) && !filmCreatureForType(enemy.type)) {
    // Longest procedural tail: hypot(2.7r,.6r) + .07r < 3r in any orientation.
    // Also cover the pulsing ring, stroke caps and a complete 170px windup line.
    return Math.max(3*enemy.r+8,enemy.rWindup>0?176:0);
  }
  return Math.max(320,enemy.r*8);
}
export function enemyInView(enemy,x,y,width,height) {
  if(!Number.isFinite(enemy.x)||!Number.isFinite(enemy.y)||!Number.isFinite(enemy.r)||enemy.r<=0)return true;
  const margin=paintMargin(enemy);
  return enemy.x+margin>=x&&enemy.x-margin<=x+width&&enemy.y+margin>=y&&enemy.y-margin<=y+height;
}
