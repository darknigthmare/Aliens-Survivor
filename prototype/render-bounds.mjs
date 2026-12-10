// Body rendering only: retain a conservative halo for tails, detached sprites and attack
// warnings (the longest current line is 250 px). Projectiles, effects, radar and AI are separate.
export function enemyInView(enemy,x,y,width,height) {
  if(!Number.isFinite(enemy.x)||!Number.isFinite(enemy.y)||!Number.isFinite(enemy.r))return true;
  const margin=Math.max(320,enemy.r*8);
  return enemy.x+margin>=x&&enemy.x-margin<=x+width&&enemy.y+margin>=y&&enemy.y-margin<=y+height;
}
