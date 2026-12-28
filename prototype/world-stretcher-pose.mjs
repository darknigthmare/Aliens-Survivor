// ORI projected handling. The existing painted body folds in 2D; it is not
// an anatomical 3D crouch. One geometry drives the litter and both hands.
export const STRETCHER_GEOMETRY=Object.freeze({carrier:1.47,handleEnd:1.13,halfWidth:.34,liftProjection:.18,lowerDuration:.8});
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>(x=clamp(x))*x*(3-2*x);
const inverseEase=x=>.5-Math.sin(Math.asin(1-2*clamp(x))/3);
export const loweringStretcher=b=>["lower-manual","lower-cancel","lower-crew"].includes(b?.phase);
export const stretcherDuration=b=>loweringStretcher(b)?STRETCHER_GEOMETRY.lowerDuration:b.phase==="handoff"?3:b.carriers.length?2:4;

export function stretcherHandling(s,reduced=false){
  const b=s.stretcher,phase=b?.phase;
  const stage=(t,a,length)=>reduced?Number(t>=a+length):ease((t-a)/length);
  const progress=phase==="stabilize"?clamp(b.elapsed/stretcherDuration(b)):["idle","approach"].includes(phase)?0:1;
  const lowering=phase==="handoff"||loweringStretcher(b),release=lowering?clamp(b.elapsed/stretcherDuration(b)):0;
  let lift=stage(progress,.66,.34),grip=stage(progress,.05,.2),crouch=stage(progress,0,.18)*(1-lift);
  if(lowering){lift=1-stage(release,0,.34);grip=1-stage(release,.78,.22);crouch=(1-lift)*(1-stage(release,.78,.22))}
  const step=phase==="approach"?"Approcher les poignées":phase==="stabilize"?grip<1?"S’accroupir et prendre les poignées":lift<1?"Lever ensemble":"Prise assurée":
    lowering?lift>0?"Poser ensemble":grip>0?"Libérer les poignées":"Relever les porteurs":phase==="carry"?"Portage":"Au repos";
  return {progress,release,lift,grip,crouch,step,contact:grip===1};
}

export function stretcherCarrierPose(m,s,reduced=false){
  if(!s.stretcher?.carriers.includes(m.id)||s.stretcher.phase==="approach")return null;
  return stretcherHandling(s,reduced);
}

export function stretcherHandles(b,end,lift=1){
  const {handleEnd,halfWidth,liftProjection}=STRETCHER_GEOMETRY,u=Math.cos(b.heading),v=Math.sin(b.heading);
  return [-1,1].map(side=>[b.x+handleEnd*end*u+side*end*v*halfWidth,b.y+handleEnd*end*v-side*end*u*halfWidth-liftProjection*lift]);
}

// Reuse the logical phase clock to start a requested lowering at its current
// height. Old saves keep their phase and elapsed time, without invented steps.
export function loweringElapsed(s){
  const b=s.stretcher;
  if(b.phase==="handoff"||loweringStretcher(b))return b.elapsed/stretcherDuration(b)*STRETCHER_GEOMETRY.lowerDuration;
  return inverseEase(1-stretcherHandling(s).lift)*.34*STRETCHER_GEOMETRY.lowerDuration;
}

export function reliftingElapsed(s){
  const {lift,grip}=stretcherHandling(s);
  return (lift>0||grip>=1?.66+.34*inverseEase(lift):.05+.2*inverseEase(grip))*(s.stretcher.carriers.length?2:4);
}
