import {breathPhase,survivalTimeline} from "./survival.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";

// Keep the physical pickup radius and upgrade coefficients. During a lull
// samples start moving earlier, but only the crate magnet collects globally.
export const SAMPLE = Object.freeze({reach:48, speed:240, attraction:96, lull:192, recruitBonus:48});

export function sampleAttraction(s,seconds,reach) {
  const lull=breathPhase(seconds,survivalTimeline(s.missionId))==="accalmie";
  return (lull ? SAMPLE.lull : SAMPLE.attraction) + (s.difficulty==="recruit" ? SAMPLE.recruitBonus : 0)
    + reach-SAMPLE.reach;
}

export function collectSamples(s,reach,survival,hz,visible) {
  const drops=s.drops;
  if (!drops.length || s.state==="dead") return;
  const p=s.p,magnet=s.tick<s.magnetUntil;
  const radius=survival ? sampleAttraction(s,s.tick/hz,reach) : reach;
  const step=SAMPLE.speed/hz;
  // Preserve order (including fractional XP from an earlier alert). Compact
  // the existing array and avoid ray casts / square roots for remote samples.
  let keep=0;
  for (const drop of drops) {
    if (magnet) {p.xp+=drop.xp;continue;}
    const dx=p.x-drop.x,dy=p.y-drop.y,d2=dx*dx+dy*dy;
    if (d2<radius*radius && visible(s.grid,drop,p)) {
      if (d2<reach*reach) {p.xp+=drop.xp;continue;}
      const ratio=step/Math.sqrt(d2);
      drop.x+=dx*ratio;
      drop.y+=dy*ratio;
    }
    drops[keep++]=drop;
  }
  drops.length=keep;
}

// Small, static amber markers remain distinct from the green acid pools.
// One texture is shared across runs. Its dark rim stays legible on lit floors.
let marker;
function sampleMarker(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=20;
  const g=canvas.getContext("2d"),halo=g.createRadialGradient(10,10,1,10,10,10);
  halo.addColorStop(0,"#ffbf43ce");halo.addColorStop(1,"#ff9b1800");
  g.fillStyle=halo;g.fillRect(0,0,20,20);
  g.translate(10,10);g.rotate(Math.PI/4);
  g.fillStyle="#261607";g.fillRect(-4,-4,8,8);
  g.fillStyle="#ffb237";g.fillRect(-3,-3,6,6);
  g.fillStyle="#fff3b9";g.fillRect(-2,-2,3,3);
  return canvas;
}
export function drawSamples(ctx,drops,x,y,w,h){
  if(!drops.length)return;
  marker??=sampleMarker();
  // The caller supplies the screen viewport. Its visible ground extends lower
  // in the oblique camera; pickups there must not vanish before leaving view.
  const worldHeight=h/groundScale(contextProjection(ctx));
  for(const d of drops){
    if(d.x<x-10 || d.x>x+w+10 || d.y<y-10 || d.y>y+worldHeight+10)continue;
    ctx.drawImage(marker,d.x-10,d.y-10);
  }
}
