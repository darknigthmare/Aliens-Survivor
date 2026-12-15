import {FILM_MISSIONS} from "./franchise-roster.mjs";
const compatibleMissions = new Set(["mission_seegson_lockdown","mission_extract","mission_salvage","mission_survival","mission_survival_derelict","mission_survival_apc", "mission_survival_endless",...FILM_MISSIONS]);
export const carriesNoisemaker = missionId => compatibleMissions.has(missionId);
export const lureCapacity = 2;
export const lureFlight = 20;
export const lurePulse = 44;
export const lureDuration = 300;
export const reinforcedDuration = 420;
export const noisemakerKit = () => ({charges:lureCapacity,device:null});

export function investigatesLure(enemy, playerVisibleNearby) {
  if (playerVisibleNearby) return false;
  const phase=enemy.motion?.phase;
  if (enemy.type==="working_joe") return phase==="idle" || phase==="walk";
  return (enemy.type==="drone" || enemy.type==="warrior") && phase==="prowl";
}

export function drawNoisemaker(ctx,device,tick,image,reduced) {
  const age=tick-device.at, t=Math.min(1,age/lureFlight);
  const x=device.fromX+(device.x-device.fromX)*t;
  const y=device.fromY+(device.y-device.fromY)*t;
  const lift=reduced ? 0 : 30*Math.sin(Math.PI*t);
  ctx.save();
  ctx.beginPath();ctx.ellipse(x,y+2,11,3,0,0,Math.PI*2);
  ctx.fillStyle="#070908aa";ctx.fill();
  if (image.complete && image.naturalWidth) ctx.drawImage(image,x-15,y-15-lift,30,20);
  if (t===1) {
    const u=((age-lureFlight)%lurePulse)/lurePulse;
    ctx.strokeStyle=reduced ? "#f5ce89" : `rgba(246,198,120,${(1-u)*.8})`;
    ctx.lineWidth=1.5;
    const radius=reduced ? 18 : 13+u*45;
    ctx.beginPath();ctx.ellipse(x,y,radius,radius*.54,0,0,Math.PI*2);ctx.stroke();
  }
  ctx.restore();
}
