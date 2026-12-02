import {hadley} from "./world-hadley.mjs";
import {otherWorlds} from "./world-sites.mjs";
import {VEHICLE_TYPES} from "./world-vehicles.mjs";
import {beginWorld,decodeWorld,encodeWorld,activeVehicle,actor,getZone,interact,boardOrLeave,flight,stepWorld,nearbyAction,vehicleNear,nextGoal,routePortal} from "./world-engine.mjs";
import {loadWorldArt,drawScene,drawChart,mapProjection} from "./world-render.mjs";

const worlds=[hadley,...otherWorlds], $=id=>document.getElementById(id);
const screen=$("screen"),ctx=screen.getContext("2d"),keys=new Set(),touches=new Map(),art=loadWorldArt();
let world,s,camera,paused=false,choice="next",custom=null,points=[],lastTime=0,acc=0,lastHud=0,lastSave=0,toastUntil=0,pointer=null,mouseFire=false;
const key=id=>"aliens-survivor-expedition-1-"+id;
const option=(node,value,label)=>node.add(new Option(label,value));
function note(message){if(message){$("toast").textContent=message;toastUntil=performance.now()+2200;}}
function persist(report=false){
  try{localStorage.setItem(key(world.id),encodeWorld(s));if(report)note("Expédition sauvegardée.");}
  catch{note("Stockage indisponible dans ce navigateur.");}
}
function load(worldNext,reset=false){
  if(s&&!reset)persist();
  world=worldNext;let restored=null;
  if(!reset){try{restored=decodeWorld(localStorage.getItem(key(world.id)),world);}catch{}}
  s=restored||beginWorld(world);choice="next";custom=null;paused=false;pointer=null;acc=0;
  clearInputs();$("run").setAttribute("aria-pressed","false");$("world-select").value=world.id;$("world-name").textContent=world.name;$("description").textContent=world.description;
  const url=new URL(location.href);url.searchParams.set("monde",world.id);
  try{history.replaceState(null,"",url);}catch{}
  $("zone-select").replaceChildren();for(const z of world.zones)option($("zone-select"),z.id,z.name);
  destinations();hud();if(reset)persist();if(restored)note("Expédition reprise.");
}
function destinations(){
  points=[];
  for(const [i,v] of s.vehicles.entries())points.push({zone:v.zone,x:v.x,y:v.y,label:VEHICLE_TYPES[v.kind].label,vehicle:i});
  for(const [i,o] of world.objectives.entries())if(!s.checked.includes(i))points.push(o);
  for(const zone of world.zones)for(const lm of zone.landmarks||[])points.push({...lm,zone:zone.id});
  points.push(world.extraction);
  const select=$("waypoint"),previous=select.selectedOptions[0]?.textContent;
  select.replaceChildren();option(select,"next","Suivre les objectifs");
  points.forEach((p,i)=>option(select,String(i),p.label+" · "+getZone(world,p.zone).name));
  if(custom)option(select,"custom","Repère personnel");
  if(choice!=="next" && choice!=="custom"){
    const idx=[...select.options].find(o=>o.textContent===previous);choice=idx?.value||"next";
  }
  select.value=choice;
}
function target(){
  if(choice==="custom"&&custom)return custom;
  const p=choice==="next"?nextGoal(world,s):points[Number(choice)];
  if(!p)return world.extraction;
  return p.vehicle===undefined?p:{...p,...s.vehicles[p.vehicle]};
}
function direction(){
  const goal=target();return goal.zone===s.zone?goal:routePortal(world,s.zone,goal.zone);
}
const meters=n=>n>=1000?(n/1000).toLocaleString("fr-FR",{maximumFractionDigits:2})+" km":Math.round(n)+" m";
function hud(){
  const z=getZone(world,s.zone),v=activeVehicle(s),pos=actor(s),goal=target(),via=direction();
  $("sector").textContent=z.name;$("mode").textContent=v?VEHICLE_TYPES[v.kind].label+(v.kind==="dropship"?(v.airborne?" · En vol":" · Au sol"):""):"Marine · À pied";
  $("health").textContent="Santé "+s.hp+" %";$("objective").textContent=goal.label;
  $("bearing").textContent=via?(goal.zone===s.zone?"Destination":"Passage vers "+getZone(world,via.to).name)+" · "+meters(Math.hypot(via.x-pos.x,via.y-pos.y)):"";
  $("progress").textContent=s.checked.length+" / "+world.objectives.length+" objectifs · "+s.visited.length+" / "+world.zones.length+" secteurs visités";
  const action=nearbyAction(world,s),near=v?null:vehicleNear(s);
  $("prompt").textContent=s.result==="complete"?"Extraction réussie":s.result==="lost"?"Signal perdu":paused?"En pause":v?(v.kind==="dropship"?(v.airborne?"F · Atterrir":"F · Décoller"):"V · Descendre")+"   ·   Espace · Tir":action?"E · "+action.label:near?"V · Monter dans "+VEHICLE_TYPES[near.v.kind].label:"M · Carte du secteur";
  $("outcome").textContent=s.result==="complete"?"Expédition terminée.":s.result==="lost"?"Équipe hors de combat. Recommencez l’expédition.":"";
  $("pause").textContent=paused?"Reprendre":"Pause";
  $("telemetry").textContent=v?Math.round(Math.abs(v.speed)*3.6)+" km/h":Math.round(pos.x)+" E / "+Math.round(pos.y)+" S";
}
function action(name){
  if($("atlas").open||$("confirm").open||paused)return;
  const before=s.zone,count=s.checked.length;
  const msg=name==="board"?boardOrLeave(world,s):name==="fly"?flight(world,s):interact(world,s);
  if(msg)note(msg);
  if(s.zone!==before){pointer=null;clearInputs();}
  if(s.checked.length!==count||s.zone!==before)destinations();
  persist();hud();
}
function clearInputs(){keys.clear();touches.clear();mouseFire=false;pointer=null;}
function togglePause(){paused=!paused;clearInputs();persist();hud();}
let chartView,drag=null,ignoreClick=false;
function fitMap(){const z=getZone(world,$("zone-select").value);chartView={zoom:1,x:z.w/2,y:z.h/2};paintChart();}
function openMap(){$("zone-select").value=s.zone;fitMap();$("atlas").showModal();clearInputs();paintChart();}
function size(canvas){
  const w=Math.max(1,Math.round(canvas.clientWidth)),h=Math.max(1,Math.round(canvas.clientHeight)),r=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);}
  const context=canvas.getContext("2d");context.setTransform(r,0,0,r,0,0);return [context,w,h];
}
function chartOn(canvas,z){const [con,w,h]=size(canvas),g=target();const isFull=canvas===$("chart"), pos=actor(s);
  const view=isFull?chartView:(z.exterior?{x:pos.x,y:pos.y,zoom:Math.max(1,z.w/400)}:undefined);
  drawChart(con,w,h,world,s,z,z.id===g.zone?g:null,view,isFull);}
function paintChart(){if($("atlas").open)chartOn($("chart"),getZone(world,$("zone-select").value));}
function zoomChart(factor){chartView.zoom=Math.max(1,Math.min(40,chartView.zoom*factor));if(chartView.zoom===1)fitMap();else paintChart();}
$("zoom-in").onclick=()=>zoomChart(2);$("zoom-out").onclick=()=>zoomChart(.5);$("fit-map").onclick=fitMap;
$("center-map").onclick=()=>{const z=getZone(world,s.zone),p=actor(s);$("zone-select").value=z.id;chartView={x:p.x,y:p.y,zoom:Math.max(1,z.w/300)};paintChart();};
$("chart").onwheel=e=>{e.preventDefault();zoomChart(e.deltaY<0?1.5:1/1.5);};
$("chart").onpointerdown=e=>{ignoreClick=false;drag={px:e.clientX,py:e.clientY,x:chartView.x,y:chartView.y};e.target.setPointerCapture(e.pointerId);};
$("chart").onpointermove=e=>{if(!drag)return;const z=getZone(world,$("zone-select").value),b=e.target.getBoundingClientRect(),p=mapProjection(z,b.width,b.height,chartView);
  const dx=e.clientX-drag.px,dy=e.clientY-drag.py;if(Math.hypot(dx,dy)<5&&!ignoreClick)return;
  ignoreClick=true;chartView.x=Math.max(0,Math.min(z.w,drag.x-dx/p.scale));chartView.y=Math.max(0,Math.min(z.h,drag.y-dy/p.scale));paintChart();};
$("chart").onpointerup=$("chart").onpointercancel=()=>{drag=null;};
$("chart").addEventListener("click",e=>{
  if(ignoreClick)return;
  const z=getZone(world,$("zone-select").value),b=e.target.getBoundingClientRect(),p=mapProjection(z,b.width,b.height,chartView);
  const x=(e.clientX-b.left-p.ox)/p.scale,y=(e.clientY-b.top-p.oy)/p.scale;
  if(x<0||y<0||x>z.w||y>z.h)return;
  const known=[...z.landmarks,...z.portals].filter(o=>Math.hypot(o.x-x,o.y-y)*p.scale<13).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  custom={zone:z.id,x:known?.x??x,y:known?.y??y,label:known?.label||"Repère personnel"};choice="custom";destinations();
  $("chart-label").textContent=custom.label+" · "+Math.round(custom.x)+" E / "+Math.round(custom.y)+" S";hud();paintChart();
});
$("zone-select").onchange=fitMap;$("waypoint").onchange=e=>{choice=e.target.value;hud();};
$("world-select").onchange=e=>load(worlds.find(w=>w.id===e.target.value));
$("map").onclick=openMap;$("close-map").onclick=()=>$("atlas").close();$("pause").onclick=togglePause;$("save").onclick=()=>persist(true);
$("restart").onclick=()=>{clearInputs();$("confirm").showModal();};$("cancel").onclick=()=>$("confirm").close();
$("reset").onclick=()=>{$("confirm").close();load(world,true);};
for(const d of document.querySelectorAll("dialog"))d.addEventListener("close",()=>{clearInputs();acc=0;screen.focus({preventScroll:true});});
$("run").onclick=()=>{const b=$("run");b.setAttribute("aria-pressed",String(b.getAttribute("aria-pressed")!=="true"));};
document.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>action(b.dataset.act));
for(const b of document.querySelectorAll("[data-hold]")){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.hold);};
 for(const event of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(event,e=>touches.delete(e.pointerId));
}
const binding={ArrowUp:"up",w:"up",z:"up",ArrowDown:"down",s:"down",ArrowLeft:"left",a:"left",q:"left",ArrowRight:"right",d:"right"," ":"fire",Shift:"sprint"};
const normalize=k=>k.length===1?k.toLowerCase():k;
addEventListener("keydown",e=>{
 const k=normalize(e.key);
 if($("atlas").open||$("confirm").open){if(k==="m"&&$("atlas").open){e.preventDefault();$("atlas").close();}return;}
 if(e.target.matches("select,input")||((e.target.matches("button,summary,a"))&&[" ","Enter"].includes(k)))return;
 if(binding[k]){e.preventDefault();keys.add(binding[k]);return;}
 if(e.repeat)return;
 if(k==="m"){e.preventDefault();openMap();}if(k==="Escape")togglePause();
 if(k==="e")action("interact");if(k==="v")action("board");if(k==="f")action("fly");
});
addEventListener("keyup",e=>keys.delete(binding[normalize(e.key)]));
screen.onpointermove=e=>{if(e.pointerType==="mouse"){const b=screen.getBoundingClientRect();pointer={x:e.clientX-b.left,y:e.clientY-b.top};}};
screen.onpointerdown=e=>{screen.focus();if(e.pointerType==="mouse"&&e.button===0){mouseFire=true;screen.setPointerCapture(e.pointerId);}};
screen.onpointerleave=()=>{if(!mouseFire)pointer=null;};screen.onpointerup=()=>{mouseFire=false;};screen.onpointercancel=()=>{mouseFire=false;};
addEventListener("blur",clearInputs);addEventListener("pagehide",()=>persist());
document.addEventListener("visibilitychange",()=>{clearInputs();if(document.hidden){persist();acc=0;}});
function command(){
 const all=new Set([...keys,...touches.values()]), val=k=>Number(all.has(k));
 const x=val("right")-val("left"),y=val("down")-val("up"),p=actor(s);
 return {x,y,turn:x,forward:-y,sprint:all.has("sprint")||$("run").getAttribute("aria-pressed")==="true",fire:mouseFire||all.has("fire"),
   aim:pointer&&camera?Math.atan2(pointer.y/camera.scale+camera.y-p.y,pointer.x/camera.scale+camera.x-p.x):undefined};
}
function frame(now){
 const dt=Math.min(.08,(now-(lastTime||now))/1000);lastTime=now;
 if(!paused&&!document.hidden&&!$("atlas").open&&!$("confirm").open&&s.result==="playing"){
   acc+=dt;const cmd=command();
   while(acc>=1/60){stepWorld(world,s,cmd,1/60);acc-=1/60;}
 }else acc=0;
 const [context,w,h]=size(screen);camera=drawScene(context,w,h,world,s,art,direction());
 if(now-lastHud>150){hud();chartOn($("radar"),getZone(world,s.zone));lastHud=now;}
 if(now-lastSave>6000){persist();lastSave=now;}
 if(toastUntil&&now>=toastUntil){$("toast").textContent="";toastUntil=0;}
 requestAnimationFrame(frame);
}
for(const w of worlds)option($("world-select"),w.id,w.name);
load(worlds.find(w=>w.id===new URL(location.href).searchParams.get("monde"))||hadley);
requestAnimationFrame(frame);
