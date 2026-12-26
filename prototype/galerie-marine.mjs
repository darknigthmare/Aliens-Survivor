import {loadMarineSprites, marineLayers, marineTorsoCellSize, marineTorsoImage, marineLegImage, crewRecoil,drawMarinePart,drawMarineReload} from "./marine.mjs";
import {WEAPON_DEFS} from "./core.mjs";
import {marineReloadFrame} from "./marine-reload-rig.mjs";
import {prepareOfflineNavigation} from "./offline-navigation.mjs";
import {bindFullscreen} from "./display-mode.mjs";
import {sampleGamepad} from "./gamepad.mjs";
import {fillCrewSelect} from "./smartgun-crew.mjs";
import {NOSTROMO_COSTUMES,marineAppearanceId,nostromoCostumePreference,setNostromoCostume} from "./marine-appearance.mjs";
import {recordCivilianInteraction,civilianAction,CIVILIAN_ACTION_FRAMES} from "./civilian-actions.mjs";
import {drawCivilianInteraction} from "./civilian-interactions.mjs";
prepareOfflineNavigation();
const $=id=>document.getElementById(id);
const embedded = window.name === "survivor-armory" && window.parent !== window;
const back = $("armory-return");
const scope = document.querySelector(".scope");
const costume=$("costume");
for(const [id,value] of Object.entries(NOSTROMO_COSTUMES))costume.add(new Option(value.label,id));
costume.value=nostromoCostumePreference()||"";
costume.addEventListener("input",()=>setNostromoCostume(costume.value));
function leaveInspection() {
  if (embedded) window.parent.postMessage({survivorArmory:"close"}, "*");
  else back.click();
}
if (embedded) {
  back.textContent = "Retour à la pause";
  back.addEventListener("click", event => { event.preventDefault(); leaveInspection(); });
} else bindFullscreen($("armory-fullscreen"));
addEventListener("keydown", event => {
  if (event.key !== "Escape" || event.repeat) return;
  event.preventDefault();
  leaveInspection();
});
function syncGalleryCrew() {
  const crew=$("crew"), gear=$("gear").value, preferred=crew.value;
  const hasOperators=fillCrewSelect(crew,gear,preferred);
  if (gear==="other") {
    crew.add(new Option("Rain Carradine","rain_carradine"));
    if (preferred==="rain_carradine") crew.value=preferred;
  }
  $("crew-label").hidden = !hasOperators && gear!=="other";
  $("costume-label").hidden=!["weapon_nostromo_incinerator","weapon_cattle_prod"].includes(gear);
  $("civilian-gesture-label").hidden=$("costume-label").hidden;
}
syncGalleryCrew();
$("gear").addEventListener("input",syncGalleryCrew);
const sprites=loadMarineSprites();
const ready=Promise.all([...Object.values(sprites.legs),...Object.values(sprites.torso),...Object.values(sprites.crew)].map(im=>im.decode()));
let reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
try{
  const stored=localStorage.getItem("as-reduced-fx");
  if(stored!==null)reduced=stored==="1";
}catch{}
let playing=!reduced, phase=0, previous=0, elapsed=0,gestureClock=0;
const currentGesture=()=>["weapon_nostromo_incinerator","weapon_cattle_prod"].includes($("gear").value)?$("civilian-gesture").value:"";
$("civilian-gesture").addEventListener("input",()=>{
  playing=false;gestureClock=0;$("civilian-time").value=0;$("travel").value="idle";$("action").checked=false;$("reload-pose").checked=false;
  document.querySelector('input[name=part][value=all]').checked=true;
});
$("civilian-time").addEventListener("input",()=>{playing=false;gestureClock=Number($("civilian-time").value)});
$("gear").addEventListener("input",()=>{$("civilian-gesture").value="";$("civilian-time").value=0;gestureClock=0});
const articulatedReload=()=>["weapon_auriga_pistol","weapon_covenant_rifle"].includes($("gear").value)&&$("reload-pose").checked;
$("reload-pose").addEventListener("input",()=>{$("reload-progress").value=0});
$("gear").addEventListener("input",()=>{$("reload-progress").value=0});
function draw(){
  const moving=$("travel").value!=="idle", heading=Number($("angle").value)*Math.PI/180;
  const weaponId=$("gear").value;
  const reloadPose=["weapon_f44aa","weapon_auriga_pistol","weapon_covenant_rifle"].includes(weaponId);
  $("reload-pose-label").hidden=!reloadPose;
  const reloading=reloadPose && $("reload-pose").checked;
  const articulated=articulatedReload(),progress=Number($("reload-progress").value);
  $("reload-progress-label").hidden=!articulated;
  $("reload-percent").textContent=Math.round(progress)+" %";
  $("action").disabled=weaponId==="other" || reloading;
  const active=!$("action").disabled && $("action").checked;
  const p={x:0,y:0,marineStride:phase*5,marineHeading:heading,marineTravelHeading:moving?Number($("travel").value)*Math.PI/180:heading,
    marineLastStep:moving?10:-1,marineLastShot:active?10:-1,cooldown:active?300:0,
    reload:reloading?(articulated?Math.max(1,Math.round(WEAPON_DEFS[weaponId].reload*(1-progress/100))):30):0};
  const run={tick:10,p,weaponId,crewId:$("crew").value,costumeId:costume.value};
  const gesture=currentGesture(),gestureTick=Number($("civilian-time").value);
  $("civilian-time-label").hidden=!gesture;$("civilian-tick").textContent=gestureTick+" t";
  for(const control of document.querySelectorAll('input[name=part]'))control.disabled=!!gesture&&control.value!=="all";
  if(gesture){
    recordCivilianInteraction(run,gesture,{x:Math.cos(heading)*20,y:Math.sin(heading)*20});run.tick+=gestureTick;
    if(moving)p.marineLastStep=run.tick;if(active)p.marineLastShot=run.tick;
  }
  const appearance=marineAppearanceId(run);
  const pose=marineLayers(run);
  const show=document.querySelector('input[name=part]:checked').value;
  const torsoSide=marineTorsoCellSize(pose.torso);
  const actual=$("actual");
  if(actual.width!==torsoSide){
    actual.width=torsoSide;
    actual.height=torsoSide;
  }
  $("cell-size").textContent=torsoSide===56?"56 × 56 px":"Jambes 56 px / buste 72 px";
  $("specimen").textContent=($("crew").selectedOptions[0]?.textContent || "Marine colonial")+(NOSTROMO_COSTUMES[appearance]?" · Tenue "+NOSTROMO_COSTUMES[appearance].label:"");
  scope.style.setProperty("--orientation", $("angle").value + "deg");
  for(const canvas of [$("large"),actual]){
    const ctx=canvas.getContext("2d"), side=canvas.width;
    ctx.clearRect(0,0,side,side);
    ctx.save();ctx.translate(side/2,side/2);
    ctx.scale(side/torsoSide,side/torsoSide);
    const interaction=show==="all"&&drawCivilianInteraction(ctx,run,appearance,torsoSide,false);
    if(!interaction)for(const [part,angle,cell] of [["legs",pose.legAngle,56],["torso",pose.torsoAngle,torsoSide]]){
      if(show!==part&&show!=="all")continue;
      const im=part === "torso" ? marineTorsoImage(sprites,pose.torso,appearance) : marineLegImage(sprites,pose.legs,appearance);
      if(!im.complete||!im.naturalWidth)continue;
      drawMarinePart(ctx,im,angle,cell,part==="torso"?crewRecoil(run):0,part,pose[part],appearance);
    }
    if(show!=="legs"&&articulated)drawMarineReload(ctx,run,pose.torsoAngle,torsoSide,reduced,marineTorsoImage(sprites,pose.torso,appearance));
    ctx.restore();
  }
  $("degrees").textContent=$("angle").value+"°";
  const footwork=pose.legs.startsWith("strafe_left")?"Pas latéral gauche · ":pose.legs.startsWith("strafe_right")?"Pas latéral droit · ":pose.legs.startsWith("backward")?"Recul · ":"";
  const actionPose=civilianAction(run),actionNames={door:"Commande portative",pickup:"Prise de cartouche",protect:"Protection de la tête"};
  $("phase").textContent=actionPose?actionNames[actionPose.kind]+" · Geste "+(actionPose.frame+1)+" / 7":articulated?marineReloadFrame(run,reduced).stage:moving?footwork+"Appui "+(Number(pose.legs.split("_").at(-1))+1)+" / 8":gesture?"Visée · geste interrompu":"Pieds posés";
  $("play").textContent=playing?"Pause":"Animer"; $("play").setAttribute("aria-pressed",String(playing));
  $("next").textContent=articulated||gesture?"Geste suivant":"Appui suivant";
  $("next").disabled=!moving&&!articulated&&!gesture;
}
let previousPad;
let padAvailable = typeof navigator.getGamepads === "function";
function navigatePad() {
  if (!padAvailable) return;
  let pad;
  try { pad = [...navigator.getGamepads()].find(Boolean); }
  catch { padAvailable = false; return; }
  const sample = sampleGamepad(pad,previousPad);
  previousPad = sample;
  if (!document.hasFocus() || !sample.edges.size) return;
  const {edges} = sample;
  if (edges.has("door") || edges.has("pause")) { leaveInspection(); return; }
  const controls = [...document.querySelectorAll("a,button,input,select")].filter(el => !el.disabled && el.getClientRects().length);
  const current = document.activeElement;
  const index = controls.indexOf(current);
  const vertical = Number(edges.has("down")) - Number(edges.has("up"));
  const horizontal = Number(edges.has("right")) - Number(edges.has("left"));
  if (vertical) {
    const next = index < 0 ? 0 : (index + vertical + controls.length) % controls.length;
    controls[next]?.focus();
  } else if (horizontal && current instanceof HTMLSelectElement) {
    current.selectedIndex = Math.max(0,Math.min(current.options.length-1,current.selectedIndex+horizontal));
    current.dispatchEvent(new Event("input",{bubbles:true}));
  } else if (horizontal && current?.type==="range") {
    if(horizontal>0)current.stepUp();else current.stepDown();
    current.dispatchEvent(new Event("input",{bubbles:true}));
  } else if (edges.has("confirm")) {
    if(index<0)controls[0]?.focus();
    else if(current.tagName!=="SELECT")current.click();
  }
}
addEventListener("blur",()=>{previousPad=null;});
function animate(now){
  navigatePad();
  if(playing&&currentGesture()){
    gestureClock=(gestureClock+Math.max(0,Math.min(now-previous,100))*.06)%42;$("civilian-time").value=Math.floor(gestureClock);draw();
  }
  if(playing&&articulatedReload()){
    const duration=WEAPON_DEFS[$("gear").value].reload/60*1000;
    $("reload-progress").value=(Number($("reload-progress").value)+Math.min(now-previous,150)*100/duration)%100;
    draw();
  }
  if(playing && $("travel").value!=="idle"){
    elapsed+=Math.min(now-previous,150);
    if(elapsed>=135){elapsed%=135;phase=(phase+1)%8;draw()}
  }
  previous=now;requestAnimationFrame(animate);
}
document.querySelector("aside").addEventListener("input",draw);
addEventListener("civilianviewsready",draw);
addEventListener("civilianinteractionsready",draw);
$("play").onclick=()=>{playing=!playing;elapsed=0;draw()};
$("next").onclick=()=>{playing=false;if(currentGesture()){const current=Number($("civilian-time").value),next=(CIVILIAN_ACTION_FRAMES.findLastIndex(t=>t<=current)+1)%7;$("civilian-time").value=CIVILIAN_ACTION_FRAMES[next];gestureClock=CIVILIAN_ACTION_FRAMES[next]}else if(articulatedReload())$("reload-progress").value=(Number($("reload-progress").value)+12.5)%100;else phase=(phase+1)%8;draw()};
draw();
ready.then(()=>{draw();requestAnimationFrame(animate)}).catch(()=>{$("phase").textContent="Une image n’a pas pu être chargée."});
