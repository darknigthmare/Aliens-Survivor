// Reproducible visual evidence through the real game renderer. Uses the same
// optional native Canvas dependency as render_individual_sprite_checks.mjs.
import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {fileURLToPath,pathToFileURL} from "node:url";
const require=createRequire(import.meta.url);
const packagePath=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+"/@napi-rs/canvas":"@napi-rs/canvas";
const {createCanvas,Image:NativeImage}=require(packagePath);
const root=fileURLToPath(new URL("../",import.meta.url)).replace(/\/$/,"");
const manifest=JSON.parse(readFileSync(root+"/data/individual-sprites-v146.json","utf8"));
if(!manifest.entries.length)throw Error("No delivered V146 PNGs to inspect.");
const pending=[];
globalThis.Image=class extends NativeImage{
  set src(value){
    const previousError=this.onerror;
    pending.push(new Promise((resolve,reject)=>{
      this.onload=()=>{this.decode().then(resolve,reject);};
      this.onerror=error=>{previousError?.(error);reject(error);};
    }));
    super.src=value instanceof URL?fileURLToPath(value):value;
  }
};
globalThis.OffscreenCanvas=class{constructor(w,h){return createCanvas(w,h);}};
const mod=name=>import(pathToFileURL(root+"/prototype/"+name));
const {ROSTER_BY_ID}=await mod("franchise-roster.mjs");
const {drawFranchiseEnemy}=await mod("franchise-art.mjs");
const {loadIndividualSprite,individualSpriteReady,drawIndividualHero,drawIndividualWeapon}=await mod("individual-sprites-v145.mjs");
const humanId="sergeant_apone",weaponId="weapon_m41a";
const resources=Object.fromEntries([...manifest.entries.map(e=>e.id),humanId,weaponId].map(id=>[id,loadIndividualSprite(id)]));
await Promise.all(pending);
for(const [id,resource]of Object.entries(resources))if(!individualSpriteReady(resource))throw Error("Decode failed: "+id);
const out=root+"/docs/art/v146";mkdirSync(out,{recursive:true});

function surface(width,height,title,subtitle){
  const canvas=createCanvas(width,height),ctx=canvas.getContext("2d");
  ctx.fillStyle="#101b1c";ctx.fillRect(0,0,width,height);
  ctx.fillStyle="#dfebdc";ctx.font="bold 26px sans-serif";ctx.fillText(title,30,40);
  ctx.fillStyle="#a8bdb8";ctx.font="15px sans-serif";ctx.fillText(subtitle,30,67);
  return{canvas,ctx};
}
function checker(ctx,x,y,w,h){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  for(let yy=y;yy<y+h;yy+=20)for(let xx=x;xx<x+w;xx+=20){ctx.fillStyle=(((xx-x)/20+(yy-y)/20)%2)?"#203536":"#193032";ctx.fillRect(xx,yy,20,20);}
  ctx.restore();
}
function collider(ctx,r,zoom){
  ctx.strokeStyle="#79f4aa";ctx.lineWidth=1.5/zoom;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle="#ffd18e";ctx.beginPath();ctx.moveTo(-4/zoom,0);ctx.lineTo(4/zoom,0);ctx.moveTo(0,-4/zoom);ctx.lineTo(0,4/zoom);ctx.stroke();
}
function creature(ctx,entry,x,y,zoom,heading=0){
  const def=ROSTER_BY_ID[entry.id];if(!def)throw Error("Missing gameplay identity: "+entry.id);
  const e=Object.freeze({type:entry.id,id:1,x:0,y:0,r:def.r,hp:def.hp,archetype:def.archetype,guard:!!def.guard,rTicks:0,rWindup:0});
  ctx.save();ctx.translate(x,y);ctx.scale(zoom,zoom);
  let draws=0;const nativeDraw=ctx.drawImage;
  ctx.drawImage=function(...args){draws++;return nativeDraw.apply(this,args);};
  const rendered=drawFranchiseEnemy(ctx,e,{x:Math.cos(heading)*100,y:Math.sin(heading)*100},0);
  ctx.drawImage=nativeDraw;
  collider(ctx,def.r,zoom);ctx.restore();
  if(!rendered||draws!==1)throw Error(`Expected one real creature PNG for ${entry.id}, got ${draws}`);
  return{radius:def.r,widthFactor:entry.widthFactor,drawWidthAtZoom1:def.r*entry.widthFactor,anchor:entry.anchor,heading,draws};
}
const width=1800,panelW=560,panelH=380,margin=30,rows=Math.ceil((manifest.entries.length+1)/3);
const comparison=surface(width,100+rows*(panelH+20)+50,"V146 · Créatures dans le véritable rendu de franchise","Cercle vert : collision standard du jeu. Croix ambre : ancrage. Grande vue ×3 ; vignette ×1. Poses statiques en revue.");
const results=[];
for(let i=0;i<manifest.entries.length;i++){
  const entry=manifest.entries[i],x=margin+(i%3)*(panelW+30),y=100+Math.floor(i/3)*(panelH+20);
  checker(comparison.ctx,x,y,panelW,panelH);
  comparison.ctx.fillStyle="#dfebdc";comparison.ctx.font="bold 20px sans-serif";comparison.ctx.fillText(entry.name,x+15,y+30);
  comparison.ctx.font="14px sans-serif";comparison.ctx.fillText(entry.sourceWork,x+15,y+52);
  const rendered=creature(comparison.ctx,entry,x+panelW*.5,y+170,3);
  creature(comparison.ctx,entry,x+panelW*.5,y+305,1);
  comparison.ctx.fillStyle="#c3d9cd";comparison.ctx.font="13px monospace";comparison.ctx.fillText(`r=${rendered.radius} · largeur=${rendered.drawWidthAtZoom1.toFixed(1)} px à ×1 · pivot ${entry.anchor.join(", ")}`,x+15,y+362);
  results.push({id:entry.id,name:entry.name,...rendered});
}
{
  const i=manifest.entries.length,x=margin+(i%3)*(panelW+30),y=100+Math.floor(i/3)*(panelH+20),ctx=comparison.ctx;
  checker(ctx,x,y,panelW,panelH);ctx.fillStyle="#dfebdc";ctx.font="bold 20px sans-serif";ctx.fillText("Comparatif existant · Apone + M41A",x+15,y+30);
  ctx.font="14px sans-serif";ctx.fillText("Même zoom ×3 et ×1, aucune normalisation de taille",x+15,y+52);
  for(const [zoom,offset]of [[3,170],[1,305]]){
    ctx.save();ctx.translate(x+panelW*.5,y+offset);ctx.scale(zoom,zoom);
    const run={crewId:humanId,weaponId,p:{x:0,y:0,marineHeading:0}};
    if(!drawIndividualHero(ctx,run)||!drawIndividualWeapon(ctx,run))throw Error("Human comparison did not render both layers.");
    ctx.restore();
  }
  ctx.fillStyle="#c3d9cd";ctx.font="13px monospace";ctx.fillText("Corps 56 px · M41A 32 px à ×1 · réglages V145",x+15,y+362);
}
comparison.ctx.font="14px sans-serif";comparison.ctx.fillStyle="#a8bdb8";comparison.ctx.fillText("Rendu natif des modules du jeu. Les cercles de collision ne prouvent pas une échelle filmique 1:1 ni une animation complète.",30,comparison.canvas.height-20);
writeFileSync(out+"/renderer-creatures-scale.png",comparison.canvas.toBuffer("image/png"));

const rotations=surface(1800,120+manifest.entries.length*250,"V146 · Rotations utilisées par le moteur","Une seule image peinte par sujet. Les rotations 0° / 90° / 180° / 270° ne sont pas quatre vues dessinées. Zoom ×2.");
for(let row=0;row<manifest.entries.length;row++){
  const entry=manifest.entries[row],y=100+row*250;
  rotations.ctx.fillStyle="#dfebdc";rotations.ctx.font="bold 17px sans-serif";rotations.ctx.fillText(entry.name,30,y+22);
  for(let col=0;col<4;col++){
    const x=235+col*440;checker(rotations.ctx,x-200,y+35,410,200);
    creature(rotations.ctx,entry,x,y+137,2,col*Math.PI/2);
    rotations.ctx.fillStyle="#dfebdc";rotations.ctx.font="14px sans-serif";rotations.ctx.fillText(col*90+"°",x-185,y+55);
  }
}
writeFileSync(out+"/renderer-creatures-rotations.png",rotations.canvas.toBuffer("image/png"));
const evidence={method:"Real drawFranchiseEnemy + drawIndividualHero/drawIndividualWeapon on native @napi-rs/canvas",scope:"Standard enemy radii and current sprite metadata; not gameplay completion, film-metric certification, or performance measurement",decodedIds:Object.keys(resources),creatures:results,comparison:{humanId,weaponId,bodyWidth:56,weaponWidth:32},images:["renderer-creatures-scale.png","renderer-creatures-rotations.png"],passed:true};
writeFileSync(out+"/renderer-checks.json",JSON.stringify(evidence,null,2)+"\n");console.log(JSON.stringify(evidence));
