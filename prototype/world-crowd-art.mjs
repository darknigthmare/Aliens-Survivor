// Recadrages des images du dépôt à 512 px. On saute uniquement les marges
// entièrement transparentes, sans rogner l’anticrénelage. Les limites sont
// vérifiées par lecture alpha dans scripts/bench_render_v141.cjs.
import {filmCreatureForWorld} from "./film-creatures.mjs";
export const windows={
  prowl_a:[0,112,392,336],prowl_b:[0,120,376,328],
  crawl_a:[68,10,384,450],crawl_b:[92,20,326,466]
};
const ready=im=>im?.complete&&im.naturalWidth===512&&im.naturalHeight===512;

// Un encadrement du groupe suffit. Recomposer directement la matrice affine
// empêche les erreurs cumulatives lorsque les acteurs sont très nombreux.
// Les contacts conservent leur ordre, leur trajectoire, leur cap et leur pose.
export function drawCrowd(ctx,s,art,c,single){
  if(!s.horde.enemies.length)return;
  const images=art.creatures;
  const direct=ready(images?.prowl_a)&&ready(images.prowl_b)&&
    ready(images.crawl_a)&&ready(images.crawl_b)&&typeof ctx.getTransform==="function";
  const matrix=direct?ctx.getTransform():null;
  const actors=s.horde.enemies;
  ctx.save();
  for(let i=0;i<actors.length;i++){
    const e=actors[i],{x,y,kind,elite}=e;
    const reach=elite?5.5:3.3;
    if(e.zone!==s.zone||x+reach<c.x||y+reach<c.y||x-reach>c.x+c.w||y-reach>c.y+c.h)continue;
    const hugger=kind==="hugger";
    if(!matrix||e.motion||filmCreatureForWorld(s.worldId,kind)||(!hugger&&kind!=="warrior"&&kind!=="elite")){
      if(matrix)ctx.setTransform(matrix);
      ctx.save();
      if(elite){
        ctx.strokeStyle="#ff8a5c";ctx.lineWidth=Math.max(.08,2/c.scale);
        ctx.beginPath();ctx.arc(x,y,1.3,0,Math.PI*2);ctx.stroke();
        ctx.translate(x,y);ctx.scale(1.7,1.7);ctx.translate(-x,-y);
      }
      single(ctx,e,s,art,i);
      ctx.restore();
      continue;
    }
    const {a,b,c:k,d,e:tx,f:ty}=matrix;
    const angle=e.heading+(hugger?Math.PI/2:0),cs=Math.cos(angle),sn=Math.sin(angle);
    ctx.setTransform(a*cs+k*sn,b*cs+d*sn,k*cs-a*sn,d*cs-b*sn,a*x+k*y+tx,b*x+d*y+ty);
    if(elite){
      ctx.strokeStyle="#ff8a5c";ctx.lineWidth=Math.max(.08,2/c.scale);
      ctx.beginPath();ctx.arc(0,0,1.3,0,Math.PI*2);ctx.stroke();
    }
    const phase=e.moving&&(Math.floor(s.time*6+i)%2);
    const key=hugger?(phase?"crawl_b":"crawl_a"):(phase?"prowl_b":"prowl_a");
    const [u,v,w,h]=windows[key],size=(hugger?1.8:3.45)*(elite?1.7:1);
    ctx.drawImage(images[key],u,v,w,h,(u/512-.5)*size,
      (v/512-(kind==="warrior"?.78:.5))*size,w/512*size,h/512*size);
  }
  ctx.restore();
}
