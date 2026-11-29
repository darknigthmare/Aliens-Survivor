// Technical spike only. Original debug primitives, no film assets. Values are unbalanced test hypotheses.
export const TICK = 60, TILE = 32, COLS = 64, ROWS = 44, DURATION = 360;
export const IDS = Object.freeze({hero:"colonial_marine_original",weapon:"weapon_m41a",stage:"original_outpost",warrior:"xeno_warrior_1986",hugger:"xeno_facehugger",egg:"xeno_ovomorph",passive:"passive_cadence"});
// Weapon profiles are fictional balancing values, not real firearm specifications.
export const WEAPON_DEFS=Object.freeze({
  weapon_m41a:{label:"M41A",mag:30,interval:14,reload:90,range:380,damage:8,bonus:3,passive:"passive_cadence",passiveLabel:"Cadence",evolution:"Salve de suppression"},
  weapon_m56:{label:"M56",mag:60,interval:10,reload:135,range:410,damage:6,bonus:2,passive:"passive_stabilizer",passiveLabel:"Stabilisateur",evolution:"Tissage balistique"},
  weapon_m240:{label:"M240",mag:24,interval:18,reload:120,range:150,damage:10,bonus:3,passive:"passive_fuel",passiveLabel:"Réservoir",evolution:"Rideau incendiaire"},
  weapon_pistol:{label:"Pistolet de service",mag:12,interval:24,reload:60,range:310,damage:14,bonus:4,passive:"passive_precision",passiveLabel:"Précision",evolution:"Tir de couverture"}
});
export const ENEMY_CAP=180;
export const ROOMS = [[2,13,18,17],[24,5,16,12],[24,23,11,10],[40,22,10,9],[53,11,8,18],[24,36,17,5]];
export function layout(){
  const grid = new Uint8Array(COLS*ROWS);
  const carve = (x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)grid[j*COLS+i]=1;};
  ROOMS.forEach(r=>carve(...r));
  [[18,19,37,4],[29,16,4,21],[38,10,17,4],[35,25,6,4]].forEach(r=>carve(...r));
  return grid;
}
export const center=(x,y)=>({x:(x+.5)*TILE,y:(y+.5)*TILE});
export const DOOR_DEFS=Object.freeze([
  {id:"hangar_bulkhead",x:22,y:19,w:1,h:4},
  {id:"operations_bulkhead",x:29,y:17,w:4,h:1}
]);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cell=(x,y)=>Math.floor(y/TILE)*COLS+Math.floor(x/TILE);
export function floor(grid,x,y){
  return x>=0&&y>=0&&x<COLS*TILE&&y<ROWS*TILE&&grid[cell(x,y)]===1;
}
export function fits(grid,x,y,r=9){
  return floor(grid,x,y)&&floor(grid,x-r,y-r)&&floor(grid,x+r,y-r)&&floor(grid,x-r,y+r)&&floor(grid,x+r,y+r);
}
export function move(grid,e,dx,dy){
  if(fits(grid,e.x+dx,e.y,e.r))e.x+=dx;
  if(fits(grid,e.x,e.y+dy,e.r))e.y+=dy;
}
export function clearLine(grid,a,b){
  const n=Math.max(1,Math.ceil(dist(a,b)/8));
  for(let i=0;i<=n;i++)if(!floor(grid,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
  return true;
}
const adjacent=i=>[i%COLS>0?i-1:-1,i%COLS<COLS-1?i+1:-1,i>=COLS?i-COLS:-1,i<COLS*(ROWS-1)?i+COLS:-1];
export function field(grid,origin,radius=0){
  const d=new Int16Array(grid.length).fill(-1),q=[origin];
  const pass=i=>{if(!grid[i])return false;if(!radius)return true;const c=center(i%COLS,Math.floor(i/COLS));return fits(grid,c.x,c.y,radius);};
  if(!pass(origin))return d;
  d[origin]=0;
  for(let head=0;head<q.length;head++)for(const n of adjacent(q[head]))if(n>=0&&d[n]<0&&pass(n)){d[n]=d[q[head]]+1;q.push(n);}
  return d;
}
export function pathClear(grid,a,b,radius){
  const steps=Math.max(1,Math.ceil(dist(a,b)/8));
  for(let i=0;i<=steps;i++){const t=i/steps;if(!fits(grid,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,radius))return false;}
  return true;
}
function doorTiles(def){const cells=[];for(let y=def.y;y<def.y+def.h;y++)for(let x=def.x;x<def.x+def.w;x++)cells.push(y*COLS+x);return cells;}
export function doorCenter(def){return {x:(def.x+def.w/2)*TILE,y:(def.y+def.h/2)*TILE};}
export function restoreGrid(s){
  s.grid=layout();
  for(const def of DOOR_DEFS)if(!s.doors[def.id])for(const i of doorTiles(def))s.grid[i]=0;
  rebuildNav(s);
}
export function rebuildNav(s){
  const origin=cell(s.p.x,s.p.y);
  s.nav=field(s.grid,origin);
  // The elite is wider than a tile. Find its nearest traversable goal in the player's connected component.
  let goal=-1,best=Infinity;
  for(let i=0;i<s.grid.length;i++){if(s.nav[i]<0)continue;const c=center(i%COLS,Math.floor(i/COLS));if(!fits(s.grid,c.x,c.y,17))continue;const score=dist(c,center(origin%COLS,Math.floor(origin/COLS)));if(score<best){best=score;goal=i;}}
  s.navLarge=field(s.grid,goal,17);
  s.navOrigin=origin;
}
function overlapsDoor(e,def){
  const r=e.r??12;return e.x+r>def.x*TILE&&e.x-r<(def.x+def.w)*TILE&&e.y+r>def.y*TILE&&e.y-r<(def.y+def.h)*TILE;
}
export function toggleDoor(s,id){
  const def=DOOR_DEFS.find(d=>d.id===id);
  if(!def||s.state!=="run"||s.paused||dist(s.p,doorCenter(def))>88)return false;
  // A closed bulkhead always remains locally reopenable from either side.
  if(s.doors[id]&&[s.p,...s.enemies,...s.sentries].some(e=>!e.dead&&overlapsDoor(e,def)))return false;
  s.doors[id]=!s.doors[id];
  restoreGrid(s);
  event(s,s.doors[id]?"Sas ouvert.":"Sas fermé.");
  return true;
}
export function interactDoor(s){
  const nearby=DOOR_DEFS.map(d=>({id:d.id,d:dist(s.p,doorCenter(d))})).filter(v=>v.d<=88).sort((a,b)=>a.d-b.d);
  return nearby.length>0&&toggleDoor(s,nearby[0].id);
}
function random(s){let x=s.rng>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296;}
export function create(seed=12345,weaponId="weapon_m41a"){
  if(!Object.hasOwn(WEAPON_DEFS,weaponId))throw new Error("Unknown prototype weapon");
  const w=WEAPON_DEFS[weaponId];
  const grid=layout(),p={...center(7,21),r:10,hp:100,maxHp:100,ammo:w.mag,mag:w.mag,reload:0,cooldown:0,invuln:0,rank:1,cadence:0,armor:0,level:1,xp:0,angle:0,slow:0};
  const s={grid,p,seed:seed>>>0,rng:(seed>>>0)||1,tick:0,nextId:1,enemies:[],bullets:[],drops:[],acid:[],state:"run",paused:false,offers:[],kills:0,bossSpawned:false,bossDefeated:false,exit:center(57,20),nextSpawn:60,events:[],shot:0,sentries:[],deployReady:0,chests:[],evolved:false,terminal:{...center(31,10),activated:false},doors:Object.fromEntries(DOOR_DEFS.map(d=>[d.id,true])),weaponId,specialization:0,enemyShots:[],effects:[]};
  rebuildNav(s);return s;
}
const stats={warrior:{hp:34,r:10,speed:70,damage:8,xp:3},hugger:{hp:10,r:6,speed:118,damage:4,xp:2},egg:{hp:18,r:12,speed:0,damage:0,xp:2},spitter:{hp:28,r:10,speed:55,damage:5,xp:4},elite:{hp:220,r:17,speed:55,damage:16,xp:15}};
export function addEnemy(s,type,x,y){
  if(!stats[type]||!fits(s.grid,x,y,stats[type].r)||s.enemies.length>=ENEMY_CAP)return null;
  const e={...stats[type],id:s.nextId++,type,x,y,nextHit:0,hatch:0,...(type==="spitter"?{windup:0,spitReady:0,aimAngle:0}:{})};s.enemies.push(e);return e;
}
function event(s,text){s.events.push({tick:s.tick,text});if(s.events.length>8)s.events.shift();}
function spawn(s,type){
  const candidates=ROOMS.flatMap(([x,y,w,h])=>[center(x+2,y+2),center(x+w-3,y+h-3),center(x+w-3,y+2)]);
  const safe=candidates.filter(v=>dist(v,s.p)>330&&fits(s.grid,v.x,v.y,stats[type].r)&&(type==="elite"?s.navLarge:s.nav)[cell(v.x,v.y)]>=0);
  if(!safe.length)return false;
  const v=safe[Math.floor(random(s)*safe.length)];
  return !!addEnemy(s,type,v.x,v.y);
}
export const needed=p=>8+6*(p.level-1)+Math.max(0,p.level-3)*4;
export function choose(s,id){
  if(s.state!=="upgrade"||!s.offers.includes(id))return false;
  if(id==="damage")s.p.rank=Math.min(8,s.p.rank+1);
  if(id==="cadence")s.p.cadence=Math.min(5,s.p.cadence+1);
  if(id==="specialization")s.specialization=Math.min(5,s.specialization+1);
  if(id==="armor")s.p.armor=Math.min(5,s.p.armor+1);
  if(id==="heal")s.p.hp=Math.min(s.p.maxHp,s.p.hp+25);
  s.state="run";s.offers=[];return true;
}
export function deploy(s){
  if(s.state!=="run"||s.paused||s.tick<s.deployReady||s.sentries.length>=2||!fits(s.grid,s.p.x,s.p.y,12))return false;
  s.sentries.push({x:s.p.x,y:s.p.y,ammo:45,nextShot:s.tick,expires:s.tick+1800});s.deployReady=s.tick+2400;event(s,"Sentinelle déployée.");return true;
}
export function evolve(s){
  if(s.state!=="run"||s.paused||s.evolved||s.p.rank<8||(s.weaponId==="weapon_m41a"?s.p.cadence:s.specialization)<3)return false;
  const i=s.chests.findIndex(c=>dist(s.p,c)<48&&clearLine(s.grid,s.p,c));if(i<0)return false;
  s.chests.splice(i,1);s.evolved=true;event(s,"Évolution : "+WEAPON_DEFS[s.weaponId].evolution);return true;
}
function kill(s,e){
  if(e.dead)return;e.dead=true;s.kills++;s.drops.push({x:e.x,y:e.y,xp:e.xp});
  if(e.type!=="egg"&&e.type!=="hugger")s.acid.push({x:e.x,y:e.y,r:e.type==="elite"?35:23,until:s.tick+240});
  if(e.type==="elite"){s.bossDefeated=true;s.chests.push({x:e.x,y:e.y});event(s,"Élite neutralisé. Coffre d’évolution disponible.");}
}
function damage(s,amount){if(s.p.invuln>0)return;s.p.hp=Math.max(0,s.p.hp-amount);s.p.invuln=36;if(!s.p.hp){s.state="dead";event(s,"Signal perdu.");}}
export function step(s,input={}){
  if(s.state!=="run"||s.paused)return;
  const p=s.p,w=WEAPON_DEFS[s.weaponId];s.tick++;if(input.deploy)deploy(s);p.cooldown=Math.max(0,p.cooldown-1);p.invuln=Math.max(0,p.invuln-1);p.slow=Math.max(0,p.slow-1);
  if(p.reload>0&&--p.reload===0)p.ammo=p.mag;
  if(input.reload&&p.ammo<p.mag&&!p.reload)p.reload=w.reload;
  let dx=Number(input.x)||0,dy=Number(input.y)||0;let mag=Math.hypot(dx,dy);
  if(mag>0){const speed=(p.slow?105:180)/TICK;move(s.grid,p,dx/Math.max(1,mag)*speed,dy/Math.max(1,mag)*speed);}
  if(s.navOrigin!==cell(p.x,p.y)||s.tick%60===1)rebuildNav(s);
  if(input.door)interactDoor(s);
  const seconds=s.tick/TICK;
  if(s.tick>=s.nextSpawn){
    const roll=random(s);const type=seconds>90&&roll<.16?"spitter":seconds>60&&roll<.36?"hugger":seconds>20&&roll<.45?"egg":"warrior";
    spawn(s,type);s.nextSpawn=s.tick+Math.max(22,100-Math.floor(seconds/4));
  }
  if(seconds>=300&&!s.bossSpawned&&spawn(s,"elite")){s.bossSpawned=true;event(s,"ALERTE : unité élite détectée.");}
  let target=null,score=Infinity;
  for(const e of s.enemies){const d=dist(p,e);const priority=d-(e.type==="hugger"&&d<110?65:0);if(!e.dead&&d<(w.range+(s.weaponId==="weapon_m240"?s.specialization*6:s.weaponId==="weapon_pistol"?s.specialization*14:0))&&priority<score&&clearLine(s.grid,p,e)){target=e;score=priority;}}
  if(target&&!p.reload&&!p.cooldown&&p.ammo){
    p.angle=Math.atan2(target.y-p.y,target.x-p.x);p.ammo--;p.cooldown=Math.max(5,w.interval-(s.weaponId==="weapon_m41a"?p.cadence:0));s.shot++;
    const power=w.damage+(p.rank-1)*w.bonus;
    if(s.weaponId==="weapon_m240"){
      const reach=w.range+s.specialization*6+(s.evolved?50:0),half=s.evolved?.75:.45;
      s.effects.push({x:p.x,y:p.y,angle:p.angle,range:reach,half,until:s.tick+12});
      for(const e of s.enemies){const a=Math.atan2(e.y-p.y,e.x-p.x)-p.angle,delta=Math.atan2(Math.sin(a),Math.cos(a));if(!e.dead&&dist(p,e)<=reach&&Math.abs(delta)<=half&&clearLine(s.grid,p,e)){e.hp-=power;if(e.hp<=0)kill(s,e);}}
    }else{
      const offsets=s.weaponId==="weapon_m41a"&&s.evolved?[-.12,0,.12]:s.weaponId==="weapon_m56"&&s.evolved?[-.04,.04]:[0];
      const spread=s.weaponId==="weapon_m56"?(random(s)-.5)*.18/(1+s.specialization*.5):0;
      for(const offset of offsets){const a=p.angle+offset+spread;s.bullets.push({x:p.x,y:p.y,vx:Math.cos(a)*480,vy:Math.sin(a)*480,damage:power,life:Math.ceil((w.range+(s.weaponId==="weapon_pistol"?s.specialization*14:0))/8),...(s.weaponId==="weapon_pistol"&&s.evolved?{pierce:1,hitIds:[]}:{})});}
    }
  }
  if(!p.ammo&&!p.reload)p.reload=w.reload;
  s.sentries=s.sentries.filter(t=>t.ammo>0&&t.expires>s.tick);
  for(const t of s.sentries){if(s.tick<t.nextShot)continue;let target=null,range=300;for(const e of s.enemies){const d=dist(t,e);if(!e.dead&&d<range&&clearLine(s.grid,t,e)){target=e;range=d;}}if(target){const a=Math.atan2(target.y-t.y,target.x-t.x);s.bullets.push({x:t.x,y:t.y,vx:Math.cos(a)*480,vy:Math.sin(a)*480,damage:7,life:42});t.ammo--;t.nextShot=s.tick+18;}}
  for(const b of s.bullets){if(b.life<=0)continue;b.x+=b.vx/TICK;b.y+=b.vy/TICK;b.life--;
    if(!floor(s.grid,b.x,b.y)){b.life=0;continue;}
    for(const e of s.enemies)if(!e.dead&&dist(b,e)<e.r+3&&!(b.hitIds||[]).includes(e.id)){e.hp-=b.damage;if(e.hp<=0)kill(s,e);if(b.pierce>0){b.pierce--;b.hitIds.push(e.id);}else b.life=0;break;}
  }
  s.bullets=s.bullets.filter(b=>b.life>0);
  for(const e of [...s.enemies]){
    if(e.dead)continue;
    const d=dist(e,p);
    if(e.type==="egg"){if(d<100&&clearLine(s.grid,e,p)){e.hatch++;if(e.hatch>=75){const h=addEnemy(s,"hugger",e.x,e.y);if(h){e.dead=true;event(s,"Œuf ouvert.");}}}continue;}
    if(e.type==="spitter"){
      if(e.windup>0){e.windup--;if(e.windup===0&&clearLine(s.grid,e,p)){s.enemyShots.push({x:e.x,y:e.y,vx:Math.cos(e.aimAngle)*210,vy:Math.sin(e.aimAngle)*210,life:100,damage:9});e.spitReady=s.tick+150;}continue;}
      if(d<300&&d>65&&clearLine(s.grid,e,p)){if(s.tick>=e.spitReady){e.windup=36;e.aimAngle=Math.atan2(p.y-e.y,p.x-e.x);}continue;}
    }
    let dest=p;
    if(!pathClear(s.grid,e,p,e.r)){
      const i=cell(e.x,e.y),nav=e.r>16?s.navLarge:s.nav;
      const here=center(i%COLS,Math.floor(i/COLS));
      const valid=adjacent(i).filter(n=>n>=0&&nav[n]>=0&&(nav[i]<0||nav[n]<nav[i]));
      valid.sort((a,b)=>nav[a]-nav[b]);
      dest=e;
      // Prefer a forward traversable waypoint; only recenter if no forward step is safe.
      // Recentering unconditionally would oscillate before the actor crosses a tile boundary.
      for(const n of valid){const c=center(n%COLS,Math.floor(n/COLS));if(pathClear(s.grid,e,c,e.r)){dest=c;break;}}
      if(dest===e&&nav[i]>=0&&dist(e,here)>2&&pathClear(s.grid,e,here,e.r))dest=here;
    }
    const l=dist(e,dest);
    if(l>2){const amount=Math.min(l,e.speed/TICK);move(s.grid,e,(dest.x-e.x)/l*amount,(dest.y-e.y)/l*amount);}
    if(dist(e,p)<e.r+p.r+3&&s.tick>=e.nextHit&&clearLine(s.grid,e,p)){
      damage(s,Math.max(1,e.damage-p.armor));e.nextHit=s.tick+50;if(e.type==="hugger")p.slow=60;
    }
  }
  s.enemies=s.enemies.filter(e=>!e.dead);
  for(const b of s.enemyShots){b.x+=b.vx/TICK;b.y+=b.vy/TICK;b.life--;if(!floor(s.grid,b.x,b.y)){b.life=0;continue;}if(dist(p,b)<p.r+5){damage(s,b.damage);b.life=0;}if(b.life===0)s.acid.push({x:b.x,y:b.y,r:16,until:s.tick+120});}
  s.enemyShots=s.enemyShots.filter(b=>b.life>0);
  s.effects=s.effects.filter(e=>e.until>s.tick);
  s.acid=s.acid.filter(a=>a.until>s.tick);
  if(s.acid.some(a=>dist(a,p)<a.r+p.r)&&s.tick%20===0)damage(s,3);
  s.drops=s.drops.filter(o=>{const d=dist(o,p);if(d<48&&clearLine(s.grid,o,p)){p.xp+=o.xp;return false;}return true;});
  if(s.state==="dead")return;
  if(input.interact){if(!s.terminal.activated&&dist(p,s.terminal)<48&&clearLine(s.grid,p,s.terminal)){s.terminal.activated=true;event(s,"Relais activé.");}else evolve(s);}
  if(seconds>=DURATION&&s.bossDefeated&&s.terminal.activated&&dist(p,s.exit)<40&&input.interact){s.state="won";event(s,"Extraction réussie.");return;}
  if(p.xp>=needed(p)){p.xp-=needed(p);p.level++;
    s.offers=[...(p.rank<8?["damage"]:[]),...(s.weaponId==="weapon_m41a"?(p.cadence<5?["cadence"]:[]):(s.specialization<5?["specialization"]:[])),...(p.armor<5?["armor"]:[]),"heal"].slice(0,3);
    s.state="upgrade";}
}
export function snapshot(s){return JSON.stringify({tick:s.tick,rng:s.rng,p:s.p,enemies:s.enemies,bullets:s.bullets,drops:s.drops,acid:s.acid,state:s.state,kills:s.kills,bossSpawned:s.bossSpawned,bossDefeated:s.bossDefeated,sentries:s.sentries,deployReady:s.deployReady,chests:s.chests,evolved:s.evolved,terminal:s.terminal,doors:s.doors,weaponId:s.weaponId,specialization:s.specialization,enemyShots:s.enemyShots,effects:s.effects});}
