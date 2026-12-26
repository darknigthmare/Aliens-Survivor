import {WARRIOR_TRAUMA,WARRIOR_PARTS,validWarriorSever,warriorImpact,warriorPieceFlight} from "./warrior-trauma.mjs";
import {WARRIOR_TRAUMA_ATLAS} from "./warrior-trauma-atlas.mjs";

const directions=["east","southeast","south","southwest","west","northwest","north","northeast"];
const indexFor=angle=>((Math.round((Number.isFinite(angle)?angle:0)/(Math.PI/4))%8)+8)%8;
const cache=new Map();let bank;
function sources(){
  if(bank)return bank;
  const body={},pieces={};
  for(const part of ["leftArm","rightArm","leftLeg","rightLeg","tail"]){
    body[part]={};
    for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"])
      body[part][direction]=String(new URL(`../assets/enemies/xeno_warrior/aliens_1986/trauma/v149/body/${part}/${direction}.webp`,import.meta.url));
  }
  for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"])
    pieces[direction]=String(new URL(`../assets/enemies/xeno_warrior/aliens_1986/trauma/v149/pieces/${direction}.webp`,import.meta.url));
  return bank={body,pieces};
}
function drop(key){cache.get(key)?.image.removeAttribute?.("src");cache.delete(key)}
export function clearWarriorTraumaArt(){for(const key of cache.keys())drop(key)}
export function warriorTraumaArtMetrics(){return {images:cache.size,estimatedPixelBytes:[...cache.values()].reduce((n,x)=>n+x.bytes,0),imageLimit:WARRIOR_TRAUMA.imageLimit,byteLimit:WARRIOR_TRAUMA.imageBytes}}
function demand(key,info){
  if(typeof Image==="undefined")return null;
  let item=cache.get(key);
  if(item){cache.delete(key);cache.set(key,item);return item.image}
  const image=new Image();item={image,bytes:info.width*info.height*4};cache.set(key,item);image.src=key;
  while(cache.size>WARRIOR_TRAUMA.imageLimit||warriorTraumaArtMetrics().estimatedPixelBytes>WARRIOR_TRAUMA.imageBytes)drop(cache.keys().next().value);
  return image;
}
export function warmWarriorTrauma(part,heading){
  if(!WARRIOR_PARTS.includes(part))return null;
  const direction=directions[indexFor(heading)],urls=sources();
  const bodyInfo=WARRIOR_TRAUMA_ATLAS.body[part][direction],pieceInfo=WARRIOR_TRAUMA_ATLAS.pieces[direction];
  return {body:demand(urls.body[part][direction],bodyInfo),pieces:demand(urls.pieces[direction],pieceInfo),bodyInfo,pieceInfo};
}
const ready=im=>!!(im?.complete&&im.naturalWidth);
function rect(g,image,f){g.drawImage(image,f.sx,f.sy,f.sw,f.sh,-45+f.dx*90/320,-72*.78+f.dy*72/256,f.sw*90/320,f.sh*72/256)}
function jet(g,x,y,angle,age,reduced){
  if(age<0||age>=12||reduced)return;
  g.save();g.translate(x,y);g.globalAlpha*=1-age/12;g.lineWidth=.8;
  for(let i=0;i<4;i++){
    const a=angle+(i-1.5)*.24,length=3+age*(.7+i*.13);
    g.strokeStyle=i%2?"#a3b941":"#e1dd80";g.beginPath();g.moveTo(0,0);
    g.quadraticCurveTo(Math.cos(a)*length*.5,Math.sin(a)*length*.5-age*.15,Math.cos(a)*length,Math.sin(a)*length+age*age*.018);g.stroke();
  }
  g.restore();
}
export function drawWarriorSevered(g,body,age,stage,reduced=false){
  if(!validWarriorSever(body.sever))return false;
  const art=warmWarriorTrauma(body.sever.part,body.heading);if(!art||!ready(art.body)||!ready(art.pieces))return false;
  const frame=art.bodyInfo.frames.find(f=>f.pose===stage),pose=reduced?"grounded":stage;
  const piece=art.pieceInfo.frames.find(f=>f.part===body.sever.part&&f.pose===pose);
  if(!frame||!piece)return false;
  const flight=warriorPieceFlight(body,age,reduced),jointX=-45+piece.joint[0]*90/320,jointY=-72*.78+piece.joint[1]*72/256;
  const launch=art.pieceInfo.frames.find(f=>f.part===body.sever.part&&f.pose==="fall");
  const landed=art.pieceInfo.frames.find(f=>f.part===body.sever.part&&f.pose==="grounded");
  const blend=flight.progress*flight.progress*(3-2*flight.progress);
  const anchorX=-45+(launch.joint[0]+(landed.joint[0]-launch.joint[0])*blend)*90/320;
  const anchorY=-72*.78+(launch.joint[1]+(landed.joint[1]-launch.joint[1])*blend)*72/256;
  const yaw=indexFor(body.heading)*Math.PI/4+.10472;
  const behind=body.sever.part==="tail"?Math.sin(yaw)>=0:body.sever.part.startsWith("left")?Math.cos(yaw)<0:Math.cos(yaw)>0;
  const drawPiece=()=>{g.save();g.translate(flight.x+anchorX,flight.y-flight.height+anchorY);g.rotate(flight.spin);g.translate(-jointX,-jointY);rect(g,art.pieces,piece);g.restore()};
  g.save();g.translate(body.x,body.y);g.globalAlpha*=Math.min(1,(420-age)/60);
  // The fragment shadow stays on the floor while its detached volume rises.
  const floorX=-45+landed.joint[0]*90/320,floorY=-72*.78+landed.joint[1]*72/256;
  g.save();g.globalAlpha*=.25;g.fillStyle="#071315";g.beginPath();g.ellipse(flight.x+floorX,flight.y+floorY+3,body.sever.part==="tail"?7:4,1.5,0,0,Math.PI*2);g.fill();g.restore();
  if(behind)drawPiece();rect(g,art.body,frame);if(!behind)drawPiece();
  jet(g,-45+frame.joint[0]*90/320,-72*.78+frame.joint[1]*72/256,body.sever.angle,age,reduced);
  g.restore();return true;
}
export function drawWarriorImpact(g,enemy,tick,reduced=false){
  const hit=warriorImpact(enemy.visualSource??enemy,tick);if(!hit)return;
  if(!enemy.visualSource)warmWarriorTrauma(hit.part,enemy.motion.heading);
  // Project the authored attachment plane under the living sprite's 12° camera.
  const heading=indexFor(enemy.motion.heading)*Math.PI/4+.10472;
  const point=hit.part==="tail"?[-.18,0,1.17]:hit.part.endsWith("Arm")?[.04,hit.part.startsWith("left")?-.24:.24,1.76]:[-.12,hit.part.startsWith("left")?-.115:.115,1.12];
  const x=(point[0]*Math.cos(heading)+point[1]*Math.sin(heading))*72/3.98;
  const y=(point[0]*Math.sin(heading)-point[1]*Math.cos(heading))*Math.sin(Math.PI/15)*72/3.98-point[2]*Math.cos(Math.PI/15)*72/3.98;
  jet(g,x,y,hit.angle,tick-hit.at,reduced);
}
