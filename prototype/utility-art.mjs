import {acidShieldActive} from "./utility-evolutions.mjs";

export function drawUtilityEffect(ctx,e,tick,reduced=false){
  if(e.kind!=="emp_chain")return false;
  const fade=Math.max(0,Math.min(1,(e.until-tick)/20));
  ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);
  ctx.strokeStyle="#a3d9ff";ctx.lineWidth=reduced?1:1.6;ctx.globalAlpha=fade;
  ctx.beginPath();ctx.moveTo(0,0);
  if(!reduced)for(let k=1;k<5;k++)ctx.lineTo(e.range*k/5,(k%2?1:-1)*3);
  ctx.lineTo(e.range,0);ctx.stroke();ctx.restore();return true;
}
export function drawAcidShield(ctx,run,reduced=false){
  if(!acidShieldActive(run))return false;
  ctx.save();ctx.strokeStyle="#a3e0ce";ctx.lineWidth=reduced?1:1.6;
  ctx.beginPath();ctx.arc(run.p.x,run.p.y,run.p.r+8,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle="#a3e0ce";ctx.font="10px monospace";ctx.textAlign="center";
  ctx.fillText("ANTI-ACIDE "+Math.ceil((run.acidShieldUntil-run.tick)/60)+" s",run.p.x,run.p.y+run.p.r+22);
  ctx.restore();return true;
}
