import {inDarkness,projector,lightRadius} from "./sensing.mjs";

let mask;
const geometry = new WeakMap();
function lightCache(s) {
  let state=geometry.get(s),changed=!state||state.grid.length!==s.grid.length;
  if(!changed)for(let n=0;n<s.grid.length;n++)if(state.grid[n]!==s.grid[n]){changed=true;break;}
  if(changed){state={grid:s.grid.slice(),sources:new WeakMap()};geometry.set(s,state);}
  return state.sources;
}
export function cachedLightPolygon(s,owner,source,visible) {
  return polygonFromCache(lightCache(s),owner,source,visible);
}
function polygonFromCache(cache,owner,source,visible) {
  const key=[source.x,source.y,source.r,source.heading??0,source.half??Math.PI].join(":");
  const old=cache.get(owner);if(old?.key===key)return old.points;
  const points=lightPolygon(source,visible);cache.set(owner,{key,points});return points;
}
// Trace against the simulation's opaque bulkheads, including lights behind a door.
export function lightPolygon(source,visible) {
  const points=[],half=source.half??Math.PI,count=32;
  if(half<Math.PI)points.push({x:source.x,y:source.y});
  for(let n=0;n<=count;n++){
    const a=(source.heading??0)-half+2*half*n/count,c=Math.cos(a),q=Math.sin(a);
    let low=0,high=source.r;
    for(let d=4;d<=source.r+4;d+=4){
      const step=Math.min(d,source.r);
      const previous={x:source.x+c*low,y:source.y+q*low};
      if(!visible(previous,{x:source.x+c*step,y:source.y+q*step})){high=step;break;}
      low=step;
    }
    for(let k=0;k<4&&high-low>.2;k++){
      const mid=(low+high)/2;
      if(visible({x:source.x+c*low,y:source.y+q*low},{x:source.x+c*mid,y:source.y+q*mid}))low=mid;else high=mid;
    }
    points.push({x:source.x+c*low,y:source.y+q*low});
  }
  return points;
}
export function drawDarkness(ctx,s,ox,oy,w,h,visible) {
  if(!inDarkness(s))return;
  mask??=document.createElement("canvas");
  if(mask.width!==w||mask.height!==h){mask.width=w;mask.height=h;}
  const m=mask.getContext("2d"),cx=s.p.x-ox,cy=s.p.y-oy;
  m.clearRect(0,0,w,h);m.globalCompositeOperation="source-over";
  const shade=m.createRadialGradient(cx,cy,90,cx,cy,300);
  shade.addColorStop(0,"rgba(0,0,0,0)");shade.addColorStop(1,"rgba(0,0,0,.86)");
  m.fillStyle=shade;m.fillRect(0,0,w,h);m.globalCompositeOperation="destination-out";
  const cache=lightCache(s);
  const sources=(s.zones??[]).map(z=>({...z,r:lightRadius(z,s.tick),owner:z}));
  const lamp=projector(s);if(lamp)sources.push(lamp);
  for(const light of sources){
    if(!(light.r>0)||light.x+light.r<ox||light.y+light.r<oy||light.x-light.r>ox+w||light.y-light.r>oy+h)continue;
    const points=light.owner?polygonFromCache(cache,light.owner,light,visible):lightPolygon(light,visible),x=light.x-ox,y=light.y-oy;
    m.save();m.beginPath();points.forEach((p,i)=>i?m.lineTo(p.x-ox,p.y-oy):m.moveTo(p.x-ox,p.y-oy));m.closePath();m.clip();
    const glow=m.createRadialGradient(x,y,0,x,y,light.r);
    glow.addColorStop(0,"rgba(0,0,0,1)");glow.addColorStop(.85,"rgba(0,0,0,1)");glow.addColorStop(1,"rgba(0,0,0,.5)");
    m.fillStyle=glow;m.fillRect(x-light.r,y-light.r,light.r*2,light.r*2);m.restore();
  }
  m.globalCompositeOperation="source-over";ctx.drawImage(mask,0,0);
}
