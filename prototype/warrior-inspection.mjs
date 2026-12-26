import {drawWarriorSevered,warmWarriorTrauma} from "./warrior-trauma-art.mjs";

export const TRAUMA_STAGES=Object.freeze(["fall","tipping","buckling","collapse","landing","settling","grounded"]);
export const TRAUMA_TICKS=Object.freeze([0,4,8,12,17,22,26]);
export const advanceTraumaClock=(age,elapsed)=>(age+Math.max(0,Math.min(100,elapsed))*.06)%90;
export function traumaStage(age){return TRAUMA_STAGES[age<12?Math.min(2,Math.floor(Math.max(0,age)/4)):age<26?3+Math.min(2,Math.floor((age-12)*3/14)):6]}
export function paintWarriorInspection(stage,sheet,context,options){
  const {part,heading,age,reduced,zoom,showPivot}=options,main=context(stage);
  const body={id:149,x:0,y:0,heading,at:0,sever:{part,angle:heading+.5>Math.PI?heading+.5-Math.PI*2:heading+.5}};
  function draw(g,x,y,scale,t){g.save();g.translate(x,y);g.scale(scale,scale);const ready=drawWarriorSevered(g,body,t,reduced?"grounded":traumaStage(t),reduced);g.restore();return ready}
  const {ctx,w,h}=main;ctx.strokeStyle="#78938127";ctx.lineWidth=1;
  for(let x=0;x<w;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=0;y<h;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  const scale=96*zoom/90,originY=(h+25*scale)/2;
  const ready=draw(ctx,w*.46,originY,scale,age);
  if(showPivot){ctx.strokeStyle="#e2c28f";ctx.beginPath();ctx.moveTo(w*.46-7,originY);ctx.lineTo(w*.46+7,originY);ctx.moveTo(w*.46,originY-7);ctx.lineTo(w*.46,originY+7);ctx.stroke()}
  const small=context(sheet),column=small.w/7;small.ctx.font="10px monospace";small.ctx.textAlign="center";
  for(let i=0;i<7;i++){draw(small.ctx,(i+.5)*column,small.h-22,Math.min((column-4)/132,(small.h-30)/70),TRAUMA_TICKS[i]);small.ctx.fillStyle="#b6c8ba";small.ctx.fillText(TRAUMA_TICKS[i]+" t",(i+.5)*column,small.h-5)}
  const art=warmWarriorTrauma(part,heading);
  return ready&&!!art?.body.naturalWidth;
}
