import {TUNNEL_NODES, SCAFFOLD_POSTS, RAIL_TRACKS, HULL_HATCH} from "./core.mjs";

export function loadOutpostStructure() {
  const sprites = {};
  for (const name of ["tunnel","scaffold","rail","hatch"]) {
    const image=new Image();
    image.src=new URL(`../assets/environment/outpost_structure/${name}.png`,import.meta.url);
    sprites[name]=image;
  }
  for (const name of ["side_a","side_b","back_a","back_b"]) {
    const image=new Image();
    image.src=new URL(`../assets/enemies/outpost_elite/${name}.png`,import.meta.url);
    sprites[name]=image;
  }
  return sprites;
}

function fixture(ctx, image, x,y,w,h) {
  if (image.complete && image.naturalWidth) ctx.drawImage(image,x-w/2,y-h/2,w,h);
}

export function drawRails(ctx, rails, image) {
  for (const rail of rails) {
    const dx=rail.to.x-rail.from.x,dy=rail.to.y-rail.from.y;
    const length=Math.hypot(dx,dy), count=Math.ceil(length/54), width=length/count;
    ctx.save();
    ctx.translate(rail.from.x,rail.from.y);
    ctx.rotate(Math.atan2(dy,dx));
    if(image?.complete && image.naturalWidth){
      for (let i=0;i<count;i++) fixture(ctx,image,(i+.5)*width,0,width+0.5,14);
    }else{
      ctx.fillStyle="#7e8987";
      for(const y of [-6.5,3.5])ctx.fillRect(0,y,length,3);
    }
    ctx.restore();
  }
}

export function drawServiceStructures(ctx, sprites) {
  drawRails(ctx,RAIL_TRACKS,sprites.rail);
  for (const node of TUNNEL_NODES) fixture(ctx,sprites.tunnel,node.x,node.y,29,28);
  for (const post of SCAFFOLD_POSTS) fixture(ctx,sprites.scaffold,post.x,post.y,34,26);
  fixture(ctx,sprites.hatch,HULL_HATCH.x,HULL_HATCH.y,39,31);
}

const eliteMotion=new WeakMap();

export function drawOutpostElite(ctx,enemy,player,sprites) {
  let motion=eliteMotion.get(enemy);
  if (!motion) {
    motion={x:enemy.x,y:enemy.y,heading:Math.atan2(player.y-enemy.y,player.x-enemy.x),stride:0};
    eliteMotion.set(enemy,motion);
  }
  const dx=enemy.x-motion.x,dy=enemy.y-motion.y,travel=Math.hypot(dx,dy);
  if (travel>0.01) {
    motion.heading=Math.atan2(dy,dx);
    motion.stride=(motion.stride+travel)%17;
    motion.x=enemy.x;motion.y=enemy.y;
  }
  const vertical=Math.abs(Math.sin(motion.heading))>.72;
  const image=sprites[(vertical?"back_":"side_")+(motion.stride<8.5?"a":"b")];
  ctx.save();ctx.translate(enemy.x,enemy.y);
  ctx.beginPath();ctx.ellipse(0,2,enemy.r,enemy.r*.64,0,0,2*Math.PI);
  ctx.fillStyle="rgba(44,17,20,.40)";ctx.fill();
  ctx.strokeStyle=enemy.finalElite===false?"#ac805a":"#da9483";ctx.lineWidth=1.3;ctx.stroke();
  if (image.complete && image.naturalWidth) {
    if (vertical) ctx.rotate(motion.heading+Math.PI/2);
    else {
      const sign=Math.cos(motion.heading)<0?-1:1;
      ctx.scale(sign,1);
      ctx.rotate(Math.atan2(Math.sin(motion.heading),Math.abs(Math.cos(motion.heading)))*.42);
    }
    const scale=(enemy.r*4.5)/(vertical?image.naturalHeight:image.naturalWidth);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    ctx.drawImage(image,-w*(vertical?.5:.64),-h*(vertical?.22:.43),w,h);
  }
  ctx.restore();
}
