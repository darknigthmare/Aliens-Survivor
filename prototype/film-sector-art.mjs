// ORI. Revisioned Survie rooms use the game's own material and prop exports.
import {FILM_SECTORS,planOfSector} from "./film-sectors.mjs";
import {drawFloorZones} from "./outpost-fixtures.mjs";
import {drawRails} from "./outpost-structure.mjs";
export {filmSectorArt,drawFilmTile} from "./film-materials.mjs";

const TILE = 32;

const definitions=new WeakMap();
export function filmSectorDef(missionId,sector) {
  const legacy=FILM_SECTORS[missionId];
  if(!legacy)return null;
  const plan=planOfSector(missionId,sector);
  if(!plan.site)return legacy;
  if(!definitions.has(plan))definitions.set(plan,Object.freeze({...legacy,site:plan.site,modules:plan.modules,props:plan.site.props}));
  return definitions.get(plan);
}

const tau=2*Math.PI;
const propWidths={console:37,pod:52,table:42,furnace:50,tank:36,head:55,statue:55,wheat:58,urn:25};
function place(ctx,sprite,w,h){
  ctx.drawImage(sprite,-w/2,-h/2,w,h);
}

export function drawFilmProp(ctx,kind,tx,ty,p,tick,props={}) {
  ctx.save();
  ctx.translate((tx+.5)*TILE,(ty+.5)*TILE);
  const surface=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const oval=(color,x,y,w,h=w)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill();
  };
  const facet=(color,...points)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    ctx.closePath();ctx.fill();
  };
  const rim=(color,r,w=1)=>{
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();
  };
  const sprite=props[kind],ready=sprite?.complete&&sprite.naturalWidth;
  const pulse=.5+.5*Math.sin(tick*.05+tx+ty);
  const width=propWidths[kind];
  if(ready&&width){
    // The cryopod export includes unrelated pixels below row 190.
    // Keep only its original chassis and turn the hatch north.
    if(kind==="pod"){
      ctx.rotate(-Math.PI/2);
      const h=width*190/sprite.naturalWidth;
      oval("#05070980",0,3,width*.52,h*.5);
      ctx.drawImage(sprite,0,0,sprite.naturalWidth,190,-width/2,-h/2,width,h);
      surface(p.accent,-21,-4,1.3,8);
    }else{
      const h=width*sprite.naturalHeight/sprite.naturalWidth;
      oval("#05070986",1,h*.3,width*.52,h*.26);
      place(ctx,sprite,width,h);
      if(kind==="console"){
        surface("#9bdd7270",-9,-8+pulse*5,9,1);
        surface(p.accent,13,-8,2,1.5);
      }else if(kind==="furnace"){
        ctx.globalAlpha=.12+.19*pulse;
        oval("#ff792d",0,-5,20);oval("#ffdc61",0,-5,6);
      }else if(kind==="wheat"){
        ctx.lineWidth=1.2;ctx.strokeStyle="#d6b664bc";ctx.beginPath();
        for(let i=0;i<11;i++){
          const x=i*4-18,y=9*Math.sin(i*4);
          ctx.moveTo(x,y+5);ctx.lineTo(x+Math.sin(tick*.04+i)*3,y-5);
        }
        ctx.stroke();
      }
    }
    ctx.restore();return;
  }

  switch(kind){
    case "reactor":
      oval("#080a09a6",1,5,35);
      oval("#111817",0,0,34);rim(p.edge,32,2);
      for(let i=0;i<16;i++){
        surface("#50554e",-4,-31,8,11);surface("#929686",-4,-31,1,11);
        surface("#1e2424",1,-31,2,11);surface("#a2a795",-1,-29,2,2);
        ctx.rotate(tau/16);
      }
      rim("#a48a55",19,2);rim("#292918",16,3);rim(p.accent,13,2);
      oval("#af602a",0,0,11);oval("#ffe592",0,0,7+pulse*2);
      for(const x of [-5,0,5])surface("#161610a6",x-1,-11,2,22);
      break;
    case "pipes":
      for(const x of [-9,0,9]){
        surface("#06080ad1",x-3,-40,8,80);
        surface("#61635a",x-3,-40,6,80);surface("#b3b7aa",x-2,-40,1.5,80);
        surface("#2c3330",x+1,-40,2,80);
        for(const y of [-32,-8,23]){
          surface("#121917",x-4,y,8,5);surface(p.edge,x-4,y,8,3);
          surface("#b4b8ac",x-2,y,2,3);
        }
      }
      surface(p.accent,-3,8,6,4);break;
    case "light":
      oval(p.accent+"10",0,0,39);oval(p.accent+"19",0,0,24);
      surface("#080d10",-12,-6,24,12);surface("#7a837c",-11,-5,22,10);
      surface("#121719",-10,-4,20,8);surface(p.accent,-9,-3,18,6);
      surface("#fffce1",-8,-1,16,2);
      for(const x of [-6,0,6])surface("#3e493e",x-1,-4,1.5,8);
      ctx.globalAlpha=.1+.16*pulse;oval(p.accent,0,0,13);break;
    case "steam":
      surface("#181c1c",-10,-4,20,12);
      for(let x=-7;x<10;x+=4)surface(p.edge,x,-3,2,10);
      for(let i=0;i<7;i++){
        const u=(tick/96+i/7)%1;
        ctx.globalAlpha=.24*(1-u);
        oval("#dce8df",Math.sin(tick*.04+i)*5,-u*39,5+u*10,8+u*7);
      }
      break;
    case "lead":
      oval("#17120f",0,2,43,20);oval("#4a3832",0,0,42,19);
      oval("#191615",0,-1,41,18);oval("#9c4c26",0,-1,39,16);
      oval("#fe8327",0,-1,37,15);oval("#fbb142",-3,-2,31,12);
      oval("#ffdb72",3,-2,19,7);
      for(let n=0;n<21;n++){
        const x=Math.sin(n*17)*24,y=Math.cos(n*16)*9;
        oval(n%3?"#fff1a7":"#bb4921",x,y,1+(n%4)*pulse,.7);
      }
      for(let n=0;n<14;n++){
        const x=Math.sin(tau*n/14)*40,y=Math.cos(tau*n/14)*17;
        oval("#514438",x,y,3.8,2);oval("#dca468",x,y-1,2.4,.9);
      }
      break;
    case "barrel":
      oval("#090e13ad",1,7,12,8);
      for(const y of [7,1,-5]){
        oval("#242827",0,y,11,5);oval("#816043",0,y-2,11,5);
        oval("#463424",0,y-2,10,4);
      }
      for(const x of [-8,-6,-2,5])surface("#d69e5969",x,-3,1,13);
      oval("#a98557",0,-6,11,6);oval("#3f2a22",0,-6,10,5);
      oval("#885934",0,-5,9,4);oval("#bc8956",-4,-6,2,1.2);
      oval("#bb9456",4,-6,3,2);oval("#362615",4,-6,1.6,1.2);break;
    case "cell":
      surface("#0e161bb8",-15,-16,30,32);
      for(let x=-12;x<=12;x+=6){
        surface("#3a403f",x-2,-15,4,30);surface("#a6aaa2",x-2,-15,1,30);
      }
      for(const y of [-16,11]){surface(p.edge,-16,y,32,5);surface("#8f9283",-16,y,32,1);}
      surface("#242621",8,-4,8,9);surface(p.accent,11,-1,2,3);break;
    case "water":
      if(ready){
        // Two square plates meet within the old 180 × 100 flooded kitchen.
        ctx.globalAlpha=.7;
        ctx.beginPath();ctx.rect(-90,-50,180,100);ctx.clip();
        for(const x of [-100,0])ctx.drawImage(sprite,x,-50,100,100);
      }else surface("#2f6f8a66",-90,-50,180,100);
      for(let n=0;n<12;n++){
        const x=Math.sin(n*14)*74,y=Math.cos(n*4)*43;
        surface("#bcdcef66",x,y+2*Math.sin(tick*.04+n),13,1);
      }
      break;
    case "hoop":
      surface("#13191c",-18,-16,36,6);surface("#899ca3",-18,-16,36,3);
      surface("#d2dcd4",-18,-16,36,1);surface("#6e3a23",-4,-14,8,6);
      for(const x of [-15,13])surface("#454f52",x,-15,2,4);
      oval("#10161a77",0,4,10,9);
      ctx.strokeStyle="#c6d6d3aa";ctx.lineWidth=.9;ctx.beginPath();
      for(let n=0;n<12;n++){
        const a=tau*n/12;
        ctx.moveTo(6*Math.cos(a-.52),3+6*Math.sin(a-.52));
        ctx.lineTo(10*Math.cos(a),10*Math.sin(a));
        ctx.lineTo(6*Math.cos(a+.52),3+6*Math.sin(a+.52));
      }
      ctx.stroke();rim("#301e18",10,3);rim("#cf7136",10,1.6);break;
    case "orrery":
      oval("#04121098",0,0,43);
      for(let i=1;i<=3;i++){
        rim(p.accent+"8a",i*13);
        const angle=i*2+tick*.036/i;
        oval(p.accent,i*13*Math.cos(angle),i*13*Math.sin(angle),4-i*.5);
      }
      for(let n=0;n<32;n++){
        surface(p.accent+"a8",-1,-42,2,n%4?2:5);ctx.rotate(tau/32);
      }
      oval("#b6fff4",0,0,5);break;
    // Keep neutral in-world stand-ins while sheets decode or are unavailable.
    // These forms also keep the C17 stone carvings distinct from the P12 exports.
    case "head":
      oval("#080a08a6",1,15,25,9);
      surface("#252825",-22,10,44,12);surface("#635f53",-22,10,44,5);
      for(let x=-20;x<=20;x+=4)surface("#817964",x,11,1,8);
      facet("#383c36",-17,-15,-10,-24,7,-24,16,-14,14,4,7,17,-6,17,-15,5);
      facet("#7e7c68",-16,-15,-10,-24,6,-24,9,-11,-4,-7,-13,1);
      facet("#a4a08b",-16,-15,-10,-24,6,-24,-8,-21);
      facet("#56574d",6,-24,13,-16,12,-10,0,-12);
      for(const side of [-1,1]){
        ctx.save();ctx.scale(side,1);
        facet(side<0?"#787765":"#535449",2,-3,13,-6,14,-1,6,9,7,3);
        facet("#1f231f",1,-9,12,-10,9,-5,3,-4);
        facet(side<0?"#aba890":"#858371",0,-11,11,-12,14,-8,3,-9,1,-6);
        facet("#676958",3,-6,7,-8,10,-7,7,-6);
        facet("#5f6254",0,4,4,1,7,5,8,11,4,14,0,14);
        ctx.restore();
      }
      facet("#a59e84",-1,-9,1,-9,2,2,-4,2);
      facet("#212620",1,-9,4,1,1,3,-4,2,1,1);
      surface("#2f3229",-6,6,12,2);surface("#8c8672",-4,8,8,1);
      facet("#363630",-6,-24,-3,-19,-6,-16,-4,-11,-7,-16,-5,-19);
      break;
    case "urn":
      oval("#141a19",0,11,12,6);oval("#615e52",0,11,7,4);
      oval("#2e312d",0,1,10,13);oval("#6a6b60",-2,0,8,12);
      oval("#a49f89",-5,-1,3,8);oval("#737266",-3,0,2,10);
      for(const y of [-11,5]){
        oval("#2a2a27",0,y,10,4);oval("#978d70",0,y-1.6,10,4);
        oval(y<0?"#121613":"#585a51",0,y-2,8,3);
      }
      surface("#b1a982",-1,-6,2,6);surface("#33352d",0,-6,1,4);break;
    default:
      if(width){
        const w=Math.min(width,33);
        surface("#14191c",-w/2,-10,w,20);surface(p.edge,-w/2,-10,w,2);
        surface(p.accent,-w/4,-3,w/2,4);
      }
  }
  ctx.restore();
}

export function drawFilmSector(ctx, def, sector, tick, labels = true, reduced = false, art) {
  ctx.save();
  for (const [kind, x, y] of def.props) drawFilmProp(ctx,kind,x,y,def.palette,reduced?0:tick,art?.props);
  for (const id of sector?.modules ?? []) for (const [kind, x, y] of def.modules[id]?.props ?? []) drawFilmProp(ctx,kind,x,y,def.palette,reduced?0:tick,art?.props);
  if (labels) {
    ctx.font = "13px monospace"; ctx.fillStyle = def.palette.label;
    for (const id of sector?.modules ?? []) { const m = def.modules[id]; if (m?.room) ctx.fillText(m.label, m.room[0] * TILE + 10, m.room[1] * TILE + 20); }
    ctx.fillStyle = def.palette.accent; ctx.font = "11px monospace";
    const [x,y]=def.site?.rooms[0]??[2,13];
    ctx.fillText(def.place.toUpperCase() + " — AGENCEMENT ORIGINAL · PROTOTYPE", x * TILE + 10, y * TILE + 36);
  }
  ctx.restore();
}

// Every footprint comes from the same revisioned scene as collisions and enemy behaviours.
// Texture reuse is functional prototype dressing, not a reconstruction of any film set.
export function drawFilmFixtures(ctx,site,sprites,structures) {
  ctx.save();
  drawFloorZones(ctx,sprites,site);
  for(const z of site.freight) {
    const image=sprites.freight_stack;
    if(image.complete&&image.naturalWidth)ctx.drawImage(image,z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);
    else {ctx.fillStyle="#48545f";ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);}
  }
  const fixture=(image,p,w,h)=>{
    if(image.complete&&image.naturalWidth)ctx.drawImage(image,p.x-w/2,p.y-h/2,w,h);
    else {ctx.strokeStyle="#9bada4";ctx.strokeRect(p.x-w/2,p.y-h/2,w,h);}
  };
  for(const p of site.vents)fixture(sprites.vent_grille,p,24,14);
  for(const p of site.tunnels)fixture(structures.tunnel,p,29,28);
  for(const p of site.scaffolds)fixture(structures.scaffold,p,34,26);
  fixture(structures.hatch,site.hatch,39,31);
  drawRails(ctx,site.rails,structures.rail);
  ctx.restore();
}
