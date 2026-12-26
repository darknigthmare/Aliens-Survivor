import * as creatureMotion from "./film-creatures.mjs";
import {loadFilmCreature} from "./film-creature-loader.mjs";
import {readExpeditionPad,steerDialog} from "./expedition-pad.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
import {TRAUMA_STAGES,TRAUMA_TICKS,traumaStage,paintWarriorInspection,advanceTraumaClock,REACTION_INSPECTION_TICKS,REACTION_POSE_NAMES} from "./warrior-inspection.mjs";
const {FILM_CREATURES,drawFilmCreature}=creatureMotion;
prepareOfflineNavigation();
const $=id=>document.getElementById(id),stage=$("specimen"),sheet=$("contact-sheet"),poseSelect=$("pose");
const names={alert:"Alerte",stalk_a:"Premier appui",passing:"Passage",stalk_b:"Appui opposé",fall:"Impact",tipping:"Bascule",buckling:"Affaissement",collapse:"Chute",landing:"Contact",settling:"Retombée",grounded:"Dépouille"};
const sources={runner:["https://store.necaonline.com/blogs/san-diego-comic-con/sdcc-2019-day-3-ultimate-alien-3-dog-alien-ultimate-alien-big-chap-and-1-4-scale-big-chap","NECA · Référence complémentaire"],big_chap:["https://www.academymuseum.org/collection/alien-headpiece","Academy Museum · Tête du costume"],protomorph:["https://www.mpcvfx.com/en/filmography/alien-covenant/","MPC · Référence de production"],stompy:["https://blog.playstation.com/archive/2014/10/07/creative-assembly-brought-iconic-monster-life-alien-isolation","Creative Assembly · Animation de la créature"]};
let frames={},poses=[],playing=false,index=0,last=0,paintAt=-Infinity,previous="",failed=false,warriorClock=0;
const id=()=>$("creature").value;
const reactionMode=()=>id()==="warrior"&&$("warrior-mode").value==="reaction";
const cycle=()=>creatureMotion.FILM_CREATURE_MOTION?.[id()]?.cycle??poses.filter(p=>p!=="stalk_b");
function setPlaying(value){playing=!!value&&poses.length>1;if(playing&&id()==="warrior")warriorClock=Number($("warrior-time").value);$("play").setAttribute("aria-pressed",String(playing));$("play").textContent=playing?"Mettre en pause":reactionMode()?"Lire l’impact":id()==="warrior"?"Lire la chute":"Lire les appuis";last=0;}
function changeCreature(){
 const warrior=id()==="warrior";$("warrior-controls").hidden=!warrior;$("west").closest("label").hidden=warrior;$("mirror-note").hidden=warrior;
 poseSelect.closest('label').hidden=false;
 $("drawn-view").textContent=warrior?"Huit azimuts indépendants":"Est, oblique";
 if(warrior){
  setPlaying(false);poses=[...TRAUMA_STAGES];frames={};poseSelect.replaceChildren(...poses.map(p=>new Option(names[p],p)));
  poseSelect.disabled=false;$("step").disabled=false;$("play").disabled=false;$("warrior-time").value=0;
  if(stage.clientHeight<290)$("zoom").value=Math.min(Number($("zoom").value),2.5);
  $("specimen-name").textContent="Guerrier · Aliens (1986)";$("source-link").href="https://www.20thcenturystudios.com/movies/aliens";$("source-link").textContent="Aliens · Œuvre de référence ↗";
  $("cycle-status").textContent="Séparation, chute et retombée au rythme du jeu. Les jets restent visuels ; la flaque de combat conserve ses règles.";
  $("production-status").textContent="Cinq parties · sept poses · huit directions. Anatomie et blessures reconstruites, revue artistique ouverte.";
  previous="";paintAt=-Infinity;index=0;return;
 }
 setPlaying(false);frames=loadFilmCreature(id())??{};poses=Object.keys(frames);failed=poses.some(p=>frames[p].complete&&!frames[p].naturalWidth);poseSelect.replaceChildren();
 for(const pose of poses)poseSelect.add(new Option(names[pose],pose));
 if(!poses.length)poseSelect.add(new Option("Image indisponible","missing"));
 poseSelect.disabled=!poses.length;$("step").disabled=poses.length<2;$("play").disabled=poses.length<2;
 $("specimen-name").textContent=FILM_CREATURES[id()].label;
 $("source-link").href=sources[id()][0];$("source-link").textContent=sources[id()][1];
 const active=cycle().filter(p=>poses.includes(p)),excluded=poses.filter(p=>!active.includes(p));
 $("cycle-status").textContent=poses.length?"Lecture : "+active.map(p=>names[p]).join(" → ")+(excluded.length?". Hors du cycle : "+excluded.map(p=>names[p]).join(", ")+".":"."):"Aucune pose produite pour cette œuvre. Aucun autre adulte ne lui est substitué dans cette galerie.";
 $("production-status").textContent=poses.length?poses.length+" poses sur 4 · brouillons intégrés, revue artistique ouverte.":"0 pose sur 4 · production manquante.";
 for(const image of Object.values(frames))image.addEventListener("error",()=>{failed=true;paintAt=-Infinity;},{once:true});
 sheet.setAttribute("aria-label","Poses disponibles : "+poses.map(p=>names[p]).join(", "));
 previous="";paintAt=-Infinity;index=0;
}
function step(direction=1){setPlaying(false);if(reactionMode()){const time=Number($("warrior-time").value),i=REACTION_INSPECTION_TICKS.findIndex(t=>t>=time);$("warrior-time").value=REACTION_INSPECTION_TICKS[((i<0?3:i)+direction+4)%4]}else{if(!poses.length)return;poseSelect.selectedIndex=(poseSelect.selectedIndex+direction+poses.length)%poses.length;if(id()==="warrior")$("warrior-time").value=TRAUMA_TICKS[poseSelect.selectedIndex]}paintAt=-Infinity;}
$("creature").onchange=changeCreature;poseSelect.onchange=()=>{setPlaying(false);if(id()==="warrior")$("warrior-time").value=TRAUMA_TICKS[poseSelect.selectedIndex];paintAt=-Infinity;};
$("play").onclick=()=>{index=Math.max(0,cycle().indexOf(poseSelect.value));if(!playing&&cycle().length)poseSelect.value=cycle()[index];setPlaying(!playing);};$("step").onclick=()=>step();
for(const key of ["zoom","west","show-pivot"])$(key).addEventListener("input",()=>{paintAt=-Infinity;});
for(const key of ["warrior-part","warrior-heading","warrior-reduced","warrior-time","warrior-mode","warrior-live-pose"])$(key).addEventListener("input",()=>{setPlaying(false);if(key==="warrior-time")poseSelect.value=traumaStage(Number($(key).value));if(key==="warrior-mode")$("warrior-time").value=0;paintAt=-Infinity;});
$("warrior-reduced").checked=matchMedia("(prefers-reduced-motion: reduce)").matches;
sheet.onclick=e=>{if(!poses.length)return;const b=sheet.getBoundingClientRect(),count=reactionMode()?4:poses.length,at=Math.min(count-1,Math.floor((e.clientX-b.left)/b.width*count));setPlaying(false);if(reactionMode())$("warrior-time").value=REACTION_INSPECTION_TICKS[at];else{poseSelect.value=poses[at];if(id()==="warrior")$("warrior-time").value=TRAUMA_TICKS[at]}paintAt=-Infinity;};
addEventListener("keydown",e=>{if(e.target.matches("select,input,button,a"))return;if(e.key===" "){e.preventDefault();setPlaying(!playing);}if(e.key==="ArrowRight"){e.preventDefault();step();}if(e.key==="ArrowLeft"){e.preventDefault();step(-1);}});
function context(canvas){const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight),dpr=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);return{ctx,w,h};}
function paint(){
 if(id()==="warrior"){
  const age=Number($("warrior-time").value),zoom=Number($("zoom").value);
  $("warrior-live-label").hidden=!reactionMode();poseSelect.closest('label').hidden=reactionMode();
  $("warrior-part-label").textContent=reactionMode()?"Région touchée":"Partie séparée";
  $("production-status").textContent=reactionMode()?"Cinq régions · neuf poses de marche et d’attaque · huit directions. Réactions reconstruites, revue artistique ouverte.":"Cinq parties · sept poses · huit directions. Anatomie et blessures reconstruites, revue artistique ouverte.";
  const drawn=paintWarriorInspection(stage,sheet,context,{part:$("warrior-part").value,heading:Number($("warrior-heading").value)*Math.PI/4,age,reduced:$("warrior-reduced").checked,zoom,showPivot:$("show-pivot").checked,mode:$("warrior-mode").value,livePose:$("warrior-live-pose").value});
  $("warrior-tick").textContent=Math.round(age)+" t";$("zoom-label").textContent="×"+zoom;$("pose-caption").textContent=reactionMode()?REACTION_POSE_NAMES[$("warrior-live-pose").value]:names[traumaStage(age)];
  $("inspection-status").textContent=drawn?(reactionMode()?"Ancrage 0.500 / 0.840 · réaction cosmétique, appuis conservés":"Ancrage 0.500 / 0.780 · corps et pièce séparés"):"Chargement des volumes…";return;
 }
 const {ctx,w,h}=context(stage),def=FILM_CREATURES[id()],zoom=Number($("zoom").value),width=96*zoom,pivot=def.pivot??[.5,.68];
 ctx.strokeStyle="#78938127";ctx.lineWidth=1;
 for(let x=0;x<w;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}for(let y=0;y<h;y+=32){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
 const body={x:w/2+($("west").checked ? .5-pivot[0] : pivot[0]-.5)*width,y:h*.76,heading:$("west").checked?Math.PI:0},pose=poseSelect.value;
 const drawn=drawFilmCreature(ctx,body,0,frames,id(),{width,pose});
 if($("show-pivot").checked){ctx.strokeStyle="#e2c28f";ctx.beginPath();ctx.moveTo(body.x-7,body.y);ctx.lineTo(body.x+7,body.y);ctx.moveTo(body.x,body.y-7);ctx.lineTo(body.x,body.y+7);ctx.stroke();}
 $("pose-caption").textContent=names[pose]??"Image manquante";$("zoom-label").textContent="×"+zoom;
 const anchor=creatureMotion.filmCreaturePivot?.(id(),pose)??pivot;
 const status=failed?"Une image n’a pas pu être chargée.":drawn?"Ancrage "+anchor.map(n=>n.toFixed(3)).join(" / ")+" · "+(playing?"Lecture des appuis":"Pose figée"):poses.length?"Chargement des images…":"Aucune image disponible. Références documentaires consultables à droite.";
 if(status!==previous){$("inspection-status").textContent=status;previous=status;}
 const small=context(sheet),column=small.w/Math.max(1,poses.length);small.ctx.font="11px monospace";small.ctx.textAlign="center";
 poses.forEach((p,i)=>{const cell=Math.min(column-10,small.h-28),a=creatureMotion.filmCreaturePivot?.(id(),p)??pivot,b={x:(i+.5)*column+($("west").checked ? .5-a[0] : a[0]-.5)*cell,y:small.h-24,heading:$("west").checked?Math.PI:0};drawFilmCreature(small.ctx,b,0,frames,id(),{width:cell,pose:p});small.ctx.fillStyle=p===pose?"#e2c28f":"#a5b6ab";small.ctx.fillText(names[p],(i+.5)*column,small.h-7);});
}
function frame(now){
 const pad=readExpeditionPad();if(pad?.edges.size)steerDialog(document.querySelector("aside"),pad.edges);
 if(document.hidden){last=0;requestAnimationFrame(frame);return;}
 if(playing&&id()==="warrior"){
  if(!last)last=now;const before=Math.floor(warriorClock);warriorClock=advanceTraumaClock(warriorClock,now-last);$("warrior-time").value=Math.floor(warriorClock);poseSelect.value=traumaStage(Math.floor(warriorClock));last=now;if(before!==Math.floor(warriorClock))paintAt=-Infinity;
 }else if(playing){if(!last)last=now;if(now-last>=180){const active=cycle().filter(p=>poses.includes(p));if(active.length){index=(index+1)%active.length;poseSelect.value=active[index];}last=now;paintAt=-Infinity;}}
 if(now-paintAt>=200){paint();paintAt=now;}
 requestAnimationFrame(frame);
}
changeCreature();requestAnimationFrame(frame);
