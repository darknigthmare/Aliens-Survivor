import {loadHiveModules,drawHiveModule,drawHiveFloorTile} from "./hive-modules.mjs";
import {NEST,queenObjective,queenBody} from "./queen-site.mjs";
import {refreshFieldSettings} from "./field-audio.mjs";
import {drawRelay} from "./hangar-art.mjs";

export function loadBroodSprites() {
  const bank={modules:loadHiveModules()};
  function put(id,url) { const image=new Image(); image.src=url; bank[id]=image; }
  for (const pose of ["guard","step","coil","lunge"]) {
    put(pose,new URL(`../assets/enemies/queen_1986/${pose}.png`,import.meta.url));
    for (const direction of ["southeast","south","southwest","west","northwest","north","northeast"])
      put(pose+"_"+direction,new URL(`../assets/enemies/queen_1986/${pose}_${direction}.png`,import.meta.url));
  }
  for (const material of ["resin","grating","deck","nest"])
    put(material,new URL(`../assets/environment/queen_hive/${material}.png`,import.meta.url));
  for (const prop of ["eggsClosed","eggsOpen","conduit","ovipositor"])
    put(prop,new URL(`../assets/props/queen_hive/${prop}.png`,import.meta.url));
  put("steam",new URL("../assets/vfx/queen_hive/steam.png",import.meta.url));
  return bank;
}
const ready=image=>image?.complete && image.naturalWidth;
// The source PNG pivot stays at the thorax (0.5, 0.5). Place its projected
// floor, rather than that elevated point, on the actor's ground coordinate.
// Derived from the unchanged orthographic camera in render_queen.py.
export const QUEEN_PRESENTATION=Object.freeze({
  width:163,
  floorPivot:.5+1.73*Math.cos(Math.atan2(5.5,8))/6.35
});
const stamp=(ctx,image,x,y,w,h=w)=>{
  if (ready(image)) ctx.drawImage(image,x-w/2,y-h/2,w,h);
};

// Sample each tiling master in world space so its mechanical scale remains constant.
export function drawBroodTile(ctx,grid,cols,x,y,bank) {
  const i=y*cols+x, px=x*32,py=y*32;
  if (!grid[i]) {
    if(x>=24 && x<43 && y>=10 && y<30 && drawHiveFloorTile(ctx,bank.modules,x,y)){
      ctx.fillStyle="#07121691";ctx.fillRect(px,py,32,32);return;
    }
    ctx.fillStyle="#0a1014"; ctx.fillRect(px,py,32,32);
    if (grid[i+cols]) {ctx.fillStyle="#27373b";ctx.fillRect(px,py+24,32,6);}
    return;
  }
  const organic=x>=24;
  const floor=organic || y<19 ? bank.grating : bank.deck;
  ctx.fillStyle=organic?"#111b20":"#253136";
  ctx.fillRect(px,py,32,32);
  ctx.save();
  function patch(image,span,alpha) {
    if (!ready(image)) return;
    const size=image.naturalWidth/span;
    ctx.globalAlpha=alpha;
    ctx.drawImage(image,(x%span)*size,(y%span)*size,size,size,px,py,32,32);
  }
  const modularFloor=organic && drawHiveFloorTile(ctx,bank.modules,x,y);
  if(modularFloor){
    // The resin floor is sampled in world space. An exposed metal aisle remains
    // available to read the route between the Queen and the emergency release.
    if(y===14 || y===25 || x===25)patch(bank.grating,4,.65);
  }else patch(floor,organic?4:6,organic ? .40 : .76);
  if (organic) {
    // Grating remains exposed on the two former service aisles. Resin thickens
    // toward the ovipositor and the back wall, keeping the route readable.
    const aisle=Math.min(Math.abs(y-14),Math.abs(y-25),Math.abs(x-25));
    const cover=Math.min(.72,.11+aisle*.12);
    const nest=Math.max(0,1-Math.hypot(x-30,y-16)/7);
    patch(bank.resin,4,modularFloor?cover*.18:cover);
    if (nest>0) patch(bank.nest,5,nest*(modularFloor?.3:.72));
  }
  ctx.restore();
  ctx.fillStyle=modularFloor?"#030b1375":"#030b133f";ctx.fillRect(px,py,32,32);
}

function fixtureLabel(ctx,point,text,color) {
  ctx.save();
  ctx.font="bold 12px monospace";ctx.textAlign="center";
  const width=ctx.measureText(text).width+12;
  ctx.fillStyle="#061015e8";ctx.fillRect(point.x-width/2,point.y-41,width,18);
  ctx.fillStyle=color;ctx.fillText(text,point.x,point.y-28);
  ctx.restore();
}

// The lower part contains the stationary valve. The plume shares its outlet
// and varies in opacity during a release. Reduced effects use a still plume.
function drawValve(ctx,image,x,y,height,tick,releasing,reduced) {
  if (!ready(image)) return;
  const h=image.naturalHeight,w=image.naturalWidth, scale=height/h, split=Math.floor(h*.72);
  const left=x-15*w/271*scale,top=y-height;
  if (releasing) {
    ctx.save();ctx.globalAlpha=reduced ? .58 : .53+.19*Math.sin(tick/13);
    ctx.drawImage(image,0,0,w,split,left,top,w*scale,split*scale);
    ctx.restore();
  }
  ctx.drawImage(image,0,split,w,h-split,left,top+split*scale,w*scale,(h-split)*scale);
}

export function drawBroodSite(ctx,s,bank,hangar) {
  const q=s.queen;
  const modules=bank.modules;
  // Wall modules sit on the blocked perimeter. The entry and return passage
  // keep their original four open rows and their exact collision grid.
  for(let x=25;x<43;x+=3){
    drawHiveModule(ctx,modules,"wall_straight",x*32,10*32,128);
    drawHiveModule(ctx,modules,"wall_straight",x*32,30*32,128,Math.PI);
  }
  for(let y=11;y<30;y+=3){
    drawHiveModule(ctx,modules,"wall_straight",43*32,y*32,128,Math.PI/2);
    if(y!==14 && y!==23)drawHiveModule(ctx,modules,"wall_straight",24*32,y*32,128,-Math.PI/2);
  }
  for(const [x,y,angle] of [[24,10,0],[43,10,Math.PI/2],[43,30,Math.PI],[24,30,-Math.PI/2]])
    drawHiveModule(ctx,modules,"wall_corner",x*32,y*32,56,angle);
  for(const [x,y] of [[29,24],[37,18]])drawHiveModule(ctx,modules,"resin_column",x*32,(y+1)*32-8,64);
  for(const x of [27,34,40])drawHiveModule(ctx,modules,"cocoon",x*32,9.8*32,29);
  for(const [x,y,width] of [[26,12,100],[40,27,105],[33,22,82]])
    drawHiveModule(ctx,modules,"resin_patch",x*32,y*32,width);
  if(!ready(modules?.resin_column)){
    stamp(ctx,bank.conduit,28*32,24*32,64,68);
    stamp(ctx,bank.conduit,37*32,18*32,64,68);
  }
  // Spill from the lift and the surviving work lights sets off the amber controls.
  for (const [point,radius,color] of [[NEST.lift,92,"rgba(139,196,169,.16)"],[NEST.call,91,"rgba(239,173,70,.14)"],[NEST.breaker,75,"rgba(207,170,111,.12)"]]) {
    const light=ctx.createRadialGradient(point.x,point.y,1,point.x,point.y,radius);
    light.addColorStop(0,color);light.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle=light;ctx.fillRect(point.x-radius,point.y-radius,radius*2,radius*2);
  }
  // The sac was authored against the same elevated thorax as the Queen. Keep
  // that attachment after moving the presentation origin down to the floor.
  const thoraxHeight=QUEEN_PRESENTATION.width*(QUEEN_PRESENTATION.floorPivot-.5);
  ctx.save();ctx.translate(NEST.seat.x+62,NEST.seat.y+12-thoraxHeight);ctx.scale(-1,1);
  stamp(ctx,bank.ovipositor,0,0,138,64);ctx.restore();
  const reduced=refreshFieldSettings();
  drawValve(ctx,bank.steam,36*32+7,17*32+25,67,s.tick,
    q.phase==="defense" || (q.phase==="escape" && !q.freed),reduced);
  drawValve(ctx,bank.steam,NEST.grille.x-5,NEST.grille.y+17,86,s.tick,
    q.phase==="rupture" || (q.phase==="escape" && s.tick-q.phaseAt<180),reduced);
  if (q.phase==="escape") {
    for(const [x,y] of [[-9,0],[8,21],[-4,47]]) {
      ctx.save();ctx.translate(NEST.grille.x+x,NEST.grille.y+y);ctx.rotate(.5+x*.04);
      ctx.fillStyle="#788488";ctx.fillRect(-2,-9,4,17);ctx.restore();
    }
  } else {
    const x=NEST.grille.x-14,y=NEST.grille.y-16;
    ctx.fillStyle="#101d22";ctx.fillRect(x,y,28,64);
    for(let j=0;j<63;j+=8) {
      ctx.fillStyle="#7d8d8d";ctx.fillRect(x,y+j,28,3);
    }
  }
  drawRelay(ctx,s.terminal,hangar);
  drawRelay(ctx,{...NEST.breaker,activated:q.freed},hangar);
  fixtureLabel(ctx,NEST.call,"APPEL",s.terminal.activated?"#a1d5be":"#ecc482");
  fixtureLabel(ctx,NEST.breaker,"SÉCURITÉ",q.freed?"#a1d5be":"#ecc482");
  fixtureLabel(ctx,NEST.lift,"MONTE-CHARGE","#ccddcb");
  for (const site of NEST.eggs)
    if (!s.enemies.some(e=>e.type==="egg" && e.x===site.x && e.y===site.y))
      stamp(ctx,bank.eggsOpen,site.x,site.y,36);
}

export function drawBroodEgg(ctx,e,bank) {
  const frame=e.hatch>=43 ? bank.eggsOpen : bank.eggsClosed;
  if (!ready(frame)) return false;
  stamp(ctx,frame,e.x,e.y,38);
  return true;
}
export function drawBroodQueen(ctx,s,bank) {
  const q=s.queen,body=queenBody(s);
  if (!body) return;
  ctx.save();ctx.translate(body.x,body.y);
  ctx.beginPath();ctx.ellipse(0,0,24,9,0,0,2*Math.PI);
  ctx.fillStyle="#02090ca6";ctx.fill();
  ctx.rotate(q.heading);
  if (q.action==="tailWindup" || q.action==="chargeWindup") {
    const tail=q.action==="tailWindup";
    ctx.beginPath();
    if(tail) {ctx.moveTo(0,0);ctx.arc(0,0,NEST.tailRange,-NEST.tailHalf,NEST.tailHalf);ctx.closePath();}
    else ctx.rect(0,-NEST.queenRadius,NEST.chargeSpeed*NEST.chargeTicks/60,2*NEST.queenRadius);
    ctx.save();ctx.clip();ctx.fillStyle="#ffbf5129";ctx.fillRect(-120,-125,400,250);
    ctx.strokeStyle="#ffd27c85";ctx.lineWidth=1;
    for(let x=-100;x<330;x+=14) {ctx.beginPath();ctx.moveTo(x-50,-125);ctx.lineTo(x+50,125);ctx.stroke();}
    ctx.restore();
    ctx.beginPath();
    if(tail) {ctx.moveTo(0,0);ctx.arc(0,0,NEST.tailRange,-NEST.tailHalf,NEST.tailHalf);ctx.closePath();}
    else ctx.rect(0,-NEST.queenRadius,NEST.chargeSpeed*NEST.chargeTicks/60,2*NEST.queenRadius);
    ctx.strokeStyle="#fbd79c";ctx.lineWidth=2;ctx.stroke();
  }
  const pose=q.phase==="rupture" || q.action==="charge" ? "lunge" :
    q.action.endsWith("Windup") || q.action==="stagger" ? "coil" : s.bossSpawned && q.stride>=24 && q.action==="watch" ? "step" : "guard";
  const directions=["","southeast","south","southwest","west","northwest","north","northeast"];
  const direction=directions[(Math.round(q.heading/(Math.PI/4))+8)%8];
  const frame=bank[direction?pose+"_"+direction:pose];
  ctx.rotate(-q.heading);
  const image=ready(frame)?frame:bank[pose];
  if (ready(image)) {
    // A pending oblique view must never roll the east billboard onto its side.
    // Its temporary east/west mirror disappears when the real view decodes.
    if(image!==frame)ctx.scale(Math.cos(q.heading)<0?-1:1,1);
    const {width,floorPivot}=QUEEN_PRESENTATION;
    ctx.drawImage(image,-width/2,-width*floorPivot,width,width);
  }
  else {ctx.fillStyle="#27363c";ctx.strokeStyle="#adbdbe";ctx.beginPath();ctx.ellipse(0,0,44,30,0,0,Math.PI*2);ctx.fill();ctx.stroke();}
  ctx.restore();
}

export function drawBroodGuide(ctx,s,ox,oy,width,height) {
  if (s.state!=="run" || s.paused) return;
  const {point}=queenObjective(s);
  const dx=point.x-s.p.x,dy=point.y-s.p.y;
  const near=Math.hypot(dx,dy)<48;
  // The two passages are separated by walls. The compass first points to the
  // entrance of the correct passage instead of sending the Marine into a wall.
  let target=point;
  if (s.queen.phase==="approach" && s.p.x<24*32) target={x:24.5*32,y:23*32};
  if (s.queen.freed && s.p.x>=24*32) target={x:23.5*32,y:14*32};
  const x=target.x-ox,y=target.y-oy;
  if (near || (x>=25&&x<=width-25&&y>=25&&y<=height-25)) return;
  const vx=x-width/2,vy=y-height/2;
  const k=Math.min((width/2-24)/Math.max(1,Math.abs(vx)),(height/2-25)/Math.max(1,Math.abs(vy)));
  const bx=width/2+vx*k,by=height/2+vy*k;
  ctx.save();ctx.translate(bx,by);ctx.rotate(Math.atan2(vy,vx));ctx.beginPath();
  ctx.moveTo(9,0);ctx.lineTo(-7,-6);ctx.lineTo(-4,0);ctx.lineTo(-7,6);ctx.closePath();
  ctx.fillStyle="#ffe1a3";ctx.fill();ctx.restore();
}
