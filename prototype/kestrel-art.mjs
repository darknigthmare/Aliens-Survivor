// KESTREL silhouettes are local designs. The simulation owns hitboxes, warning arcs and navigation.
import {imageLOD} from "./lod-v172.mjs";
import {pasDeMarche, appliquerMarche} from "./marche-v171.mjs";
const sheets = new Map();
const motion = new WeakMap();
const activeNests = new WeakMap();

function guardsEgg(enemy,run) {
  let cache=activeNests.get(run);
  if (!cache || cache.tick!==run.tick) {
    cache={tick:run.tick, eggs:run.enemies.filter(e=>e.type==="egg" && !e.dead)};
    activeNests.set(run,cache);
  }
  return cache.eggs.some(e=>(e.x-enemy.x)**2+(e.y-enemy.y)**2<62**2);
}

export function loadKestrelRole(type) {
  if (sheets.has(type)) return sheets.get(type);
  const bank = {};
  for (const role of ["ori_duct_stalker","ori_resin_worker","ori_brine_runner","ori_ash_guard","ori_tunnel_burster","ori_scaffold_crawler","ori_slag_bulwark","ori_hatchling_cluster","ori_acid_ambusher","ori_coolant_stalker","ori_rail_climber","ori_drain_skimmer","ori_pressure_hunter","ori_conduit_lurker","ori_flood_warrior","ori_thermal_scout","ori_chamber_guardian","ori_vacuum_stowaway","ori_freight_runner","ori_hive_sentinel"]) {
    if (role!==type) continue;
    for (const facing of ["east","north_east","south_east"]) {
      for (const pose of ["locomotion","attack_telegraph"]) {
        const image=new Image();
        image.src=new URL(`../assets/original/kestrel9/${role}/${facing}/${pose}/body_000.png`,import.meta.url);
        bank[facing+"_"+pose]=image;
      }
    }
  }
  sheets.set(type,bank);
  return bank;
}

const attackStates={
  ori_pressure_hunter:["chargeWindup","chargeTicks","chargeAngle"],
  ori_duct_stalker:["ventWindup","ventTicks","ventAngle"],
  ori_resin_worker:["resinWindup"],
  ori_ash_guard:["ashWindup",null,"ashAngle"],
  ori_tunnel_burster:["tremorWindup","tremorTicks","tremorAngle"],
  ori_scaffold_crawler:["scaffoldWindup","scaffoldTicks","scaffoldAngle"],
  ori_slag_bulwark:["debrisWindup",null,"debrisAngle"],
  ori_acid_ambusher:["windup",null,"aimAngle"],
  ori_coolant_stalker:["ambushWindup","ambushTicks","ambushAngle"],
  ori_rail_climber:["railWindup","railTicks","railAngle"],
  ori_drain_skimmer:["shoreWindup","shoreTicks","shoreAngle"],
  ori_conduit_lurker:["foldWindup","foldTicks","foldAngle"],
  ori_flood_warrior:["floodWindup",null,"floodAngle"],
  ori_chamber_guardian:["tailWindup",null,"tailAngle"],
  ori_vacuum_stowaway:["hatchWindup","hatchTicks","hatchAngle"],
  ori_freight_runner:["freightWindup","freightTicks","freightAngle"]
};

export function kestrelFrame(enemy,run) {
  let track=motion.get(enemy);
  const bearing=Math.atan2(run.p.y-enemy.y,run.p.x-enemy.x);
  if(!track) {
    track={x:enemy.x,y:enemy.y,heading:bearing,stride:0};motion.set(enemy,track);
  }
  if(track.x!==enemy.x || track.y!==enemy.y) {
    const dx=enemy.x-track.x, dy=enemy.y-track.y;
    track.heading=Math.atan2(dy,dx);
    track.stride=(track.stride+Math.hypot(dx,dy))%32;
    track.x=enemy.x;track.y=enemy.y;
  }
  const [preparation,action,angle]=attackStates[enemy.type] || [];
  const special=(preparation && enemy[preparation]>0) || (action && enemy[action]>0);
  const recentContact=enemy.nextHit>run.tick+38;
  const marked=enemy.type==="ori_thermal_scout" && enemy.thermalMarkUntil>run.tick;
  const guarding=enemy.type==="ori_hive_sentinel" && guardsEgg(enemy,run);
  const preparing=special || marked || guarding || recentContact;
  let heading=track.heading;
  if(special && angle) heading=enemy[angle];
  else if(enemy.type==="ori_slag_bulwark") heading=enemy.facingAngle;
  else if(preparing) heading=bearing;
  const sector=(Math.round(heading/(Math.PI/4))+8)%8;
  const facing=sector===0 || sector===4?"east":sector<4?"south_east":"north_east";
  return {facing,flip:Math.cos(heading)<-.38, lift:preparing?0:Math.sin(track.stride*Math.PI/16)**2,
          pose:preparing?"attack_telegraph":"locomotion"};
}

export function drawKestrel(ctx,enemy,run) {
  const bank=loadKestrelRole(enemy.type), frame=kestrelFrame(enemy,run);
  const image=bank[frame.facing+"_"+frame.pose];
  ctx.save();ctx.translate(enemy.x,enemy.y);
  if (frame.flip) ctx.scale(-1,1);
  const marche=pasDeMarche(enemy,enemy.x,enemy.y,enemy.r*1.6); // v1.71 : pose unique, balancement et rebond de marche
  if (frame.pose==="locomotion") appliquerMarche(ctx,marche,true);
  // Ground origin follows the trunk/feet. Tail reach is deliberately outside the collision disc.
  if (image?.complete && image.naturalWidth) {
    const width=enemy.r*7.5, height=width*.75;
    ctx.beginPath();ctx.ellipse(0,0,enemy.r*1.4,enemy.r*.48,0,0,Math.PI*2);
    ctx.fillStyle="#040b0d70";ctx.fill();
    ctx.drawImage(imageLOD(ctx,image,width),-width*.5,-height*.65-frame.lift*height*.016,width,height);
  } else {
    ctx.fillStyle="#4c5b58";ctx.strokeStyle="#a1b3a9";
    ctx.beginPath();ctx.ellipse(0,0,enemy.r,enemy.r*.74,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  }
  ctx.restore();
}
