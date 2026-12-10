import * as creatureMotion from "./film-creatures.mjs";
import {loadFilmCreature} from "./film-creature-loader.mjs";
import {readExpeditionPad,steerDialog} from "./expedition-pad.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
const {FILM_CREATURES,drawFilmCreature}=creatureMotion;
prepareOfflineNavigation();
const $=id=>document.getElementById(id),stage=$("specimen"),sheet=$("contact-sheet"),poseSelect=$("pose");
const names={alert:"Alerte",stalk_a:"Premier appui",passing:"Passage",stalk_b:"Appui opposé"};
const sources={runner:["https://store.necaonline.com/blogs/san-diego-comic-con/sdcc-2019-day-3-ultimate-alien-3-dog-alien-ultimate-alien-big-chap-and-1-4-scale-big-chap","NECA · Référence complémentaire"],big_chap:["https://www.academymuseum.org/collection/alien-headpiece","Academy Museum · Tête du costume"],protomorph:["https://www.mpcvfx.com/en/filmography/alien-covenant/","MPC · Référence de production"],stompy:["https://blog.playstation.com/archive/2014/10/07/creative-assembly-brought-iconic-monster-life-alien-isolation","Creative Assembly · Animation de la créature"]};
let frames={},poses=[],playing=false,index=0,last=0,paintAt=-Infinity,previous="",failed=false;
const id=()=>$("creature").value;
const cycle=()=>creatureMotion.FILM_CREATURE_MOTION?.[id()]?.cycle??poses.filter(p=>p!=="stalk_b");
function setPlaying(value){playing=!!value&&poses.length>1;$("play").setAttribute("aria-pressed",String(playing));$("play").textContent=playing?"Mettre en pause":"Lire les appuis";last=0;}
function changeCreature(){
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
function step(direction=1){setPlaying(false);if(!poses.length)return;poseSelect.selectedIndex=(poseSelect.selectedIndex+direction+poses.length)%poses.length;paintAt=-Infinity;}
$("creature").onchange=changeCreature;poseSelect.onchange=()=>{setPlaying(false);paintAt=-Infinity;};
$("play").onclick=()=>{index=Math.max(0,cycle().indexOf(poseSelect.value));if(!playing&&cycle().length)poseSelect.value=cycle()[index];setPlaying(!playing);};$("step").onclick=()=>step();
for(const key of ["zoom","west","show-pivot"])$(key).addEventListener("input",()=>{paintAt=-Infinity;});
sheet.onclick=e=>{if(!poses.length)return;const b=sheet.getBoundingClientRect(),at=Math.min(poses.length-1,Math.floor((e.clientX-b.left)/b.width*poses.length));setPlaying(false);poseSelect.value=poses[at];paintAt=-Infinity;};
addEventListener("keydown",e=>{if(e.target.matches("select,input,button,a"))return;if(e.key===" "){e.preventDefault();setPlaying(!playing);}if(e.key==="ArrowRight"){e.preventDefault();step();}if(e.key==="ArrowLeft"){e.preventDefault();step(-1);}});
function context(canvas){const w=Math.round(canvas.clientWidth),h=Math.round(canvas.clientHeight),dpr=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);return{ctx,w,h};}
function paint(){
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
 if(playing){if(!last)last=now;if(now-last>=180){const active=cycle().filter(p=>poses.includes(p));if(active.length){index=(index+1)%active.length;poseSelect.value=active[index];}last=now;paintAt=-Infinity;}}
 if(now-paintAt>=200){paint();paintAt=now;}
 requestAnimationFrame(frame);
}
changeCreature();requestAnimationFrame(frame);
