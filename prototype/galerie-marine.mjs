import {loadMarineSprites, marineLayers, marineTorsoCellSize} from "./marine.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
prepareOfflineNavigation();
const $=id=>document.getElementById(id);
const sprites=loadMarineSprites();
const ready=Promise.all([...Object.values(sprites.legs),...Object.values(sprites.torso)].map(im=>im.decode()));
let reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
try{
  const stored=localStorage.getItem("as-reduced-fx");
  if(stored!==null)reduced=stored==="1";
}catch{}
let playing=!reduced, phase=0, previous=0, elapsed=0;
function draw(){
  const moving=$("travel").value!=="idle", heading=Number($("angle").value)*Math.PI/180;
  const weaponId=$("gear").value;
  $("action").disabled=weaponId==="other";
  const active=!$("action").disabled && $("action").checked;
  const p={marineStride:phase*5,marineHeading:heading,marineTravelHeading:moving?Number($("travel").value)*Math.PI/180:heading,
    marineLastStep:moving?10:-1,marineLastShot:active?10:-1,cooldown:active?300:0};
  const pose=marineLayers({tick:10,p,weaponId});
  const show=document.querySelector('input[name=part]:checked').value;
  const torsoSide=marineTorsoCellSize(pose.torso);
  const actual=$("actual");
  if(actual.width!==torsoSide){
    actual.width=torsoSide;
    actual.height=torsoSide;
  }
  $("cell-size").textContent=torsoSide===56?"Taille en jeu · 56 × 56 px":"Taille en jeu · jambes 56 px, buste 72 px";
  for(const canvas of [$("large"),actual]){
    const ctx=canvas.getContext("2d"), side=canvas.width;
    ctx.clearRect(0,0,side,side);
    ctx.save();ctx.translate(side/2,side/2);
    ctx.scale(side/torsoSide,side/torsoSide);
    for(const [part,angle,cell] of [["legs",pose.legAngle,56],["torso",pose.torsoAngle,torsoSide]]){
      if(show!==part&&show!=="all")continue;
      const im=sprites[part][pose[part]];
      if(!im.complete||!im.naturalWidth)continue;
      ctx.save();ctx.rotate(angle);ctx.drawImage(im,-cell/2,-cell/2,cell,cell);ctx.restore();
    }
    ctx.restore();
  }
  $("degrees").textContent=$("angle").value+"°";
  $("phase").textContent=moving?"Appui "+(Number(pose.legs.slice(5))+1)+" / 8":"Pieds posés";
  $("play").textContent=playing?"Pause":"Animer"; $("play").setAttribute("aria-pressed",String(playing));
  $("next").disabled=!moving;
}
function animate(now){
  if(playing && $("travel").value!=="idle"){
    elapsed+=Math.min(now-previous,150);
    if(elapsed>=135){elapsed%=135;phase=(phase+1)%8;draw()}
  }
  previous=now;requestAnimationFrame(animate);
}
document.querySelector("aside").addEventListener("input",draw);
$("play").onclick=()=>{playing=!playing;elapsed=0;draw()};
$("next").onclick=()=>{playing=false;phase=(phase+1)%8;draw()};
draw();
ready.then(()=>{draw();requestAnimationFrame(animate)}).catch(()=>{$("phase").textContent="Une image n’a pas pu être chargée."});
