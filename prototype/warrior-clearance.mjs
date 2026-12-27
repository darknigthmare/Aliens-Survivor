import {WARRIOR_RECOIL_ENVELOPES} from './warrior-clearance-atlas.mjs';

const EPS=1e-6,SCALE=72/3.98;
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
export const polygonArea=p=>Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a[0]*b[1]-b[0]*a[1]},0))/2;
function signedArea(p){return p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a[0]*b[1]-b[0]*a[1]},0)}
export function clipConvex(subject,clip){
  let result=subject;const sign=Math.sign(signedArea(clip))||1;
  for(let i=0;i<clip.length&&result.length;i++){
    const a=clip[i],b=clip[(i+1)%clip.length],next=[];let start=result.at(-1),d0=cross(a,b,start)*sign;
    for(const end of result){
      const d1=cross(a,b,end)*sign,inside0=d0>=-EPS,inside1=d1>=-EPS;
      if(inside0!==inside1){const t=d0/(d0-d1);next.push([start[0]+(end[0]-start[0])*t,start[1]+(end[1]-start[1])*t])}
      if(inside1)next.push(end);start=end;d0=d1;
    }
    result=next;
  }
  return result;
}
const box=r=>[[r[0],r[1]],[r[0]+r[2],r[1]],[r[0]+r[2],r[1]+r[3]],[r[0],r[1]+r[3]]];
// Existing overlap is tolerated; only additional horizontal volume is blocked.
export function newPenetration(base,candidate,wall){
  const overlap=clipConvex(candidate,box(wall));
  return polygonArea(overlap)-polygonArea(clipConvex(overlap,base))>EPS;
}
function nearby(environment,subject,radius){
  if(environment.grid){
    const {grid,cols,tile}=environment,rows=grid.length/cols,rects=[];
    for(let y=Math.floor((subject.y-radius)/tile);y<=Math.floor((subject.y+radius)/tile);y++)
      for(let x=Math.floor((subject.x-radius)/tile);x<=Math.floor((subject.x+radius)/tile);x++)
        if(x<0||y<0||x>=cols||y>=rows||!grid[y*cols+x])rects.push([x*tile,y*tile,tile,tile]);
    return rects;
  }
  const zone=environment.zone,unit=environment.unit??1;
  if(!zone)return environment.walls??[];
  const r=radius*unit,x=subject.x,y=subject.y;
  const walls=zone.walls.filter(([a,b,w,h])=>a<=x+r&&a+w>=x-r&&b<=y+r&&b+h>=y-r);
  if(x-r<0)walls.push([-r,y-r,r,2*r]);
  if(y-r<0)walls.push([x-r,-r,2*r,r]);
  if(x+r>zone.w)walls.push([zone.w,y-r,r,2*r]);
  if(y+r>zone.h)walls.push([x-r,zone.h,2*r,r]);
  return walls;
}
let last=null,checks=0,limited=0;
export function warriorClearanceMetrics(){return {checks,limited,last:last?{...last}:null,additionalSurfaces:0}}
export function clearWarriorClearanceMetrics(){last=null;checks=limited=0}
export function constrainedWarriorStage(enemy,part,pose,requested,environment){
  if(!environment)return requested;
  const authored=WARRIOR_RECOIL_ENVELOPES[part]?.[pose];if(!authored)return requested;
  const subject=enemy.visualSource??enemy,unit=environment.unit??1;
  const angle=Math.round((enemy.motion?.heading??0)/(Math.PI/4))*Math.PI/4+Math.PI/30,c=Math.cos(angle),s=Math.sin(angle);
  const transform=p=>[subject.x+(p[0]*c+p[1]*s)*SCALE*unit,subject.y+(p[0]*s-p[1]*c)*SCALE*unit];
  const base=authored.base.map(transform),choices=requested===1?[1,0,2]:requested===0?[0,2]:[2];
  const radius=Math.max(...authored.base.map(p=>Math.hypot(...p)),...authored.frames.flatMap(f=>f.hull.map(p=>Math.hypot(...p))))*SCALE+1;
  const walls=nearby(environment,subject,radius);let selected=null;
  for(const stage of choices){const candidate=authored.frames[stage].hull.map(transform);if(!walls.some(w=>newPenetration(base,candidate,w))){selected=stage;break}}
  checks++;if(selected!==requested)limited++;
  last={requested,selected,part,pose,wallCount:walls.length};return selected;
}
