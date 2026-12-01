import {TICK,TILE,COLS,ROWS,ROOMS,DURATION,create,step,choose,WEAPON_DEFS,offerLabel,passiveSlots,PASSIVE_IDS,PASSIVE_LABELS,passiveRank,DOOR_DEFS,doorCenter,MISSION_DEFS,cacheCount,canExtract,FLOODED_ZONES,COOLANT_BANKS,HEAT_ZONES,FREIGHT_STACKS,VENT_NODES,TUNNEL_NODES,SCAFFOLD_POSTS,RAIL_TRACKS,HULL_HATCH,isEnemyConcealed} from "./core.mjs";
import {SAVE_KEY,serializeRun,restoreRun} from "./save.mjs";
import {sampleGamepad} from "./gamepad.mjs";
import {drawEgg, loadEggSprites, drawFacehugger, loadFacehuggerSprites} from "./ovomorph.mjs";
import { drawRadar, loadTrackerViewer } from "./radar.mjs";
import { drawSentry, loadSentrySprites } from "./sentry.mjs";
import {loadContainmentSprites, drawContainmentSite, drawChestburster, containmentMessage} from "./containment.mjs";
import {drawWarrior,loadWarriorSprites,warriorDrillMessage} from "./warrior.mjs";
import {drawMarine, loadMarineSprites} from "./marine.mjs";

import {drawAcid, loadAcidSprites} from "./acid.mjs";

const acidSprites = loadAcidSprites();
const marineSprites = loadMarineSprites();
const warriorSprites = loadWarriorSprites();
const containmentSprites = loadContainmentSprites();
const sentrySprites = loadSentrySprites();
const trackerViewer = loadTrackerViewer();
const eggSprites = loadEggSprites();
const facehuggerSprites = loadFacehuggerSprites();
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d"),hud=document.querySelector("#hud"),status=document.querySelector("#status"),choices=document.querySelector("#choices");
let s=create(),keys=new Set(),last=performance.now(),acc=0,previous="",reload=false,interact=false,deploy=false,door=false;
const keymap={w:"up",z:"up",arrowup:"up",a:"left",q:"left",arrowleft:"left",s:"down",arrowdown:"down",d:"right",arrowright:"right"};
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(e.target instanceof HTMLSelectElement && k.startsWith("arrow"))return;if(keymap[k]){keys.add(keymap[k]);e.preventDefault();}if(!e.repeat){if(k==="r")reload=true;if(k==="e")interact=true;if(k==="f")deploy=true;if(k==="g")door=true;if(k==="p")toggle();}});
addEventListener("keyup",e=>keys.delete(keymap[e.key.toLowerCase()]));
let padSample = null;
let gamepadAllowed = true;
const padStatus = document.querySelector("#pad-status");
const menuControls = ["pause", "mission", "loadout", "restart", "save", "load"].map(id => document.getElementById(id));
function releaseInputs() {
  keys.clear();
  reload = interact = deploy = door = false;
  acc = 0;
}
function suspend() {
  releaseInputs();
  padSample = null;
  if (s.state === "run") s.paused = true;
}
addEventListener("blur", suspend);
document.addEventListener("visibilitychange", () => { if (document.hidden) suspend(); });
for(const b of document.querySelectorAll("[data-key]")){b.addEventListener("pointerdown",e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>keys.delete(b.dataset.key));}
function toggle(){if(s.state==="run"){releaseInputs();s.paused=!s.paused;document.querySelector("#pause").textContent=s.paused?"Reprendre (P)":"Pause (P)";}}
document.querySelector("#door").onclick=()=>door=true;
const saveStatus=document.querySelector("#save-status");
const missionSelect = document.querySelector("#mission"), loadoutSelect = document.querySelector("#loadout");
let preferredLoadout = loadoutSelect.value;
function syncLoadout() {
  const fixed = MISSION_DEFS[missionSelect.value].starter;
  if (fixed && !loadoutSelect.disabled) preferredLoadout = loadoutSelect.value;
  if (!fixed && loadoutSelect.disabled) loadoutSelect.value = preferredLoadout;
  if (fixed) loadoutSelect.value = fixed;
  loadoutSelect.disabled = Boolean(fixed);
}
missionSelect.addEventListener("change", syncLoadout);
document.querySelector("#save").onclick=()=>{try{localStorage.setItem(SAVE_KEY,serializeRun(s));saveStatus.textContent="Partie enregistrée sur cet appareil.";}catch(err){saveStatus.textContent="Enregistrement impossible : "+err.message;}};
document.querySelector("#load").onclick=()=>{try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)throw new Error("Aucune partie enregistrée.");const restored=restoreRun(raw);s=restored;missionSelect.value=s.missionId;syncLoadout();loadoutSelect.value=s.weaponId;if(s.state==="run")s.paused=true;keys.clear();reload=interact=deploy=door=false;acc=0;previous="";saveStatus.textContent="Partie restaurée.";}catch(err){saveStatus.textContent="Reprise impossible : "+err.message;}};
document.querySelector("#deploy").onclick=()=>deploy=true;document.querySelector("#pause").onclick=toggle;document.querySelector("#reload").onclick=()=>reload=true;document.querySelector("#interact").onclick=()=>interact=true;document.querySelector("#restart").onclick=()=>{s=create(12345,document.querySelector("#loadout").value,document.querySelector("#mission").value);keys.clear();previous="";acc=0;reload=false;interact=false;deploy=false;door=false;document.querySelector("#pause").textContent="Pause (P)";};
// Up/down selects a menu control. Left/right changes a select's value
// without opening a browser-owned popup that would require a keyboard.
function handlePadMenu(edges) {
  const upgrading = s.state === "upgrade";
  const controls = upgrading ? Array.from(choices.children)
    : menuControls.filter(el => !el.disabled && (el.id !== "pause" || s.state === "run"));
  if (!controls.length) return;
  const current = controls.indexOf(document.activeElement);
  let index = current < 0 ? 0 : current;
  const horizontal = Number(edges.has("right")) - Number(edges.has("left"));
  const vertical = Number(edges.has("down")) - Number(edges.has("up"));
  const offset = vertical || (upgrading ? horizontal : 0);
  if (offset) index = (index + offset + controls.length) % controls.length;
  const control = controls[index];
  if (offset || edges.has("confirm") || horizontal) control.focus();
  if (!upgrading && horizontal && control.tagName === "SELECT") {
    const count = control.options.length;
    control.selectedIndex = (control.selectedIndex + horizontal + count) % count;
    control.dispatchEvent(new Event("change"));
  }
  if (edges.has("confirm") && control.tagName === "BUTTON") control.click();
}

function pollGamepad() {
  if (!gamepadAllowed || document.hidden || !document.hasFocus() || !navigator.getGamepads) return;
  let pads;
  try { pads = Array.from(navigator.getGamepads()); }
  catch (error) {
    if (error.name === "SecurityError") gamepadAllowed = false;
    return;
  }
  const compatible = pads.filter(pad => pad?.connected && pad.mapping === "standard");
  const pad = compatible.find(pad => pad.index === padSample?.index) ?? compatible[0];
  if (!pad && padSample?.index == null) return;
  if (padSample?.index != null && pad?.index !== padSample.index) {
    if (s.state === "run") s.paused = true;
    releaseInputs();
  }
  padSample = sampleGamepad(pad, padSample);
  const message = pad ? "Manette connectée" : "Manette déconnectée";
  if (padStatus.textContent !== message) padStatus.textContent = message;
  const {edges} = padSample;
  if (edges.has("pause") && s.state === "run") {
    toggle();
    if (s.paused) menuControls[0].focus();
    return;
  }
  if (s.state !== "run" || s.paused) {
    handlePadMenu(edges);
    return;
  }
  interact ||= edges.has("confirm");
  door ||= edges.has("door");
  reload ||= edges.has("reload");
  deploy ||= edges.has("deploy");
}
const circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
const sentryMonitor = document.getElementById("sentry-monitor");
const sentryChannels = document.getElementById("sentry-channels");
let lastTelemetry = "";

function renderSentryMonitor(run) {
  const show = run.missionId === "mission_sentry_drill" || run.sentries.length > 0 ||
    run.weaponId === "weapon_sentry" || run.supportWeapons.some(slot => slot.weaponId === "weapon_sentry");
  sentryMonitor.hidden = !show;
  if (!show) return;
  const panels = run.sentries.map(turret => {
    const firing = !run.paused && run.state === "run" && turret.lastShot >= 0 && run.tick-turret.lastShot < 9;
    const signal = turret.ammo === 0 ? "À SEC" : run.paused ? "PAUSE" : firing ? "TIR" : "EN VEILLE";
    return `<div class="sentry-channel" aria-label="Sentinelle ${turret.channel}">
      <span class="sentry-letter">${turret.channel}</span>
      <strong class="sentry-number">${turret.ammo}</strong>
      <span class="sentry-reading"><small>COUPS RESTANTS</small><span class="sentry-signal${firing ? " firing" : ""}">${signal}</span></span>
    </div>`;
  });
  const html = panels.join("") || '<span class="sentry-off">Aucune sentinelle déployée</span>';
  if (html !== lastTelemetry) {
    sentryChannels.innerHTML = html;
    lastTelemetry = html;
  }
}

const briefings = document.querySelectorAll("[data-briefing]");
let displayedMission = "";
function render(){
  if (displayedMission !== s.missionId) {
    displayedMission = s.missionId;
    for (const briefing of briefings) briefing.hidden = briefing.dataset.briefing !== displayedMission;
  }
  const eggDrill = s.missionId === "mission_egg_drill";
  const sentryDrill = s.missionId === "mission_sentry_drill";
  const containment = s.missionId === "mission_containment";
  const warriorDrill = s.missionId === "mission_warrior_drill";
  const patrol = s.missionId === "mission_hangar_patrol";
  const drill = sentryDrill || eggDrill || containment || warriorDrill || patrol;
  const p=s.p,W=canvas.width,H=canvas.height,ox=Math.max(0,Math.min(COLS*TILE-W,p.x-W/2)),oy=Math.max(0,Math.min(ROWS*TILE-H,p.y-H/2));
  ctx.fillStyle="#0b1013";ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(-ox,-oy);
  for(let y=Math.floor(oy/TILE);y<Math.min(ROWS,Math.ceil((oy+H)/TILE));y++)for(let x=Math.floor(ox/TILE);x<Math.min(COLS,Math.ceil((ox+W)/TILE));x++){const f=s.grid[y*COLS+x];ctx.fillStyle=f?"#344145":"#151e23";ctx.fillRect(x*TILE,y*TILE,TILE,TILE);ctx.strokeStyle=f?"#3e4d50":"#1a242a";ctx.strokeRect(x*TILE,y*TILE,TILE,TILE);}
  for(const z of FLOODED_ZONES){ctx.fillStyle="#315b7077";ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);}
  for(const z of COOLANT_BANKS){ctx.fillStyle="#a8c4ce38";ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);}
  for(const z of HEAT_ZONES){ctx.fillStyle="#9f583f77";ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);}
  for(const z of FREIGHT_STACKS){ctx.fillStyle="#48545f";ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);ctx.strokeStyle="#be9d73";ctx.strokeRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);}
  for(const v of VENT_NODES){ctx.fillStyle="#718177";ctx.fillRect(v.x-12,v.y-7,24,14);ctx.strokeStyle="#b9c9b9";ctx.strokeRect(v.x-12,v.y-7,24,14);}
  for(const v of TUNNEL_NODES)circle(v.x,v.y,12,"#3d3128","#a99066");
  for(const v of SCAFFOLD_POSTS){ctx.strokeStyle="#c7a86c";ctx.strokeRect(v.x-11,v.y-11,22,22);}
  for(const rail of RAIL_TRACKS){ctx.beginPath();ctx.moveTo(rail.from.x,rail.from.y);ctx.lineTo(rail.to.x,rail.to.y);ctx.strokeStyle="#8196a9";ctx.lineWidth=5;ctx.stroke();ctx.lineWidth=1;}
  circle(HULL_HATCH.x,HULL_HATCH.y,14,"#40515c","#a1c2dd");
  for(const def of DOOR_DEFS){const c=doorCenter(def);ctx.fillStyle=s.doors[def.id]?"#2f745c":"#9b6743";if(!s.doors[def.id])ctx.fillRect(def.x*TILE,def.y*TILE,def.w*TILE,def.h*TILE);circle(c.x,c.y,7,s.doors[def.id]?"#85d7ad":"#f5b46a","#dbe1d8");}
  ctx.font="13px monospace";ctx.fillStyle="#93aaa6";ROOMS.forEach(([x,y],i)=>ctx.fillText(["HANGAR","OPERATIONS","INFIRMERIE","ATELIER","EXTRACTION","LOCAL TECHNIQUE"][i],x*TILE+10,y*TILE+20));
  if (containment) drawContainmentSite(ctx,s,containmentSprites);
  circle(s.exit.x,s.exit.y,32,canExtract(s)?"#296d52":"#474f4c","#9ac1ae");
  if (!drill || patrol) circle(s.terminal.x,s.terminal.y,15,s.terminal.activated?"#3b8063":"#b78436","#d9e8dc");
  if (patrol) {
    ctx.fillStyle = "#e1d4a0";
    ctx.fillText("BALISE",s.terminal.x-23,s.terminal.y-23);
  }
  for(const c of s.chests){ctx.fillStyle="#d5ac4d";ctx.fillRect(c.x-8,c.y-6,16,12);}
  for(const c of s.cacheTerminals)if(!drill && !c.claimed){ctx.fillStyle="#88a5d1";ctx.fillRect(c.x-9,c.y-9,18,18);ctx.strokeStyle="#d9e6ff";ctx.strokeRect(c.x-9,c.y-9,18,18);}
  for (const sentry of s.sentries) drawSentry(ctx, sentry, sentrySprites, s.tick);
  for (const pool of s.acid) drawAcid(ctx,pool,s.tick,acidSprites);
  for(const d of s.drops)circle(d.x,d.y,4,"#8ddcb4");
  for(const m of s.mines)circle(m.x,m.y,8,s.tick>=m.armAt?"#aebc69":"#5a6354","#d9e0a2");
  for(const m of s.strikes)circle(m.x,m.y,m.blast,"#d9893222","#e6a765");
  for(const z of s.zones)circle(z.x,z.y,z.r,z.kind==="resin"?"#837a9e66":"#e78e2644",z.kind==="resin"?"#b3a5d4":"#e9bc74");
  for(const b of s.bullets)circle(b.x,b.y,b.kind==="grenade"?5:2.6,b.kind==="grenade"?"#b8c785":"#ffe09a");
  for(const b of s.enemyShots)circle(b.x,b.y,4,b.kind==="kinetic"?"#dfac7e":b.kind==="gland_acid"?"#d9ff5b":b.kind==="scrap"?"#c9a183":"#aacc57","#deed9e");
  for(const e of s.effects){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,e.range,e.angle-e.half,e.angle+e.half);ctx.closePath();ctx.fillStyle=e.kind==="emp"?"#76b9ea55":e.kind==="neutralize"?"#93ddc655":e.kind==="ash_dust"?"#c5a58788":e.kind==="water_sweep"?"#79b9de66":"#f0a44a55";ctx.fill();ctx.strokeStyle=e.kind==="emp"?"#a3d9ff":e.kind==="neutralize"?"#a3e0ce":"#ffc77e";ctx.stroke();}
  for(const e of s.enemies){const beforeAlpha=ctx.globalAlpha;if(isEnemyConcealed(s,e))ctx.globalAlpha=.42;
    if(e.type==="chestburster")drawChestburster(ctx,e,s.containment,containmentSprites);
    else if(e.type==="warrior")drawWarrior(ctx,e,warriorSprites);
    else if(e.type==="egg")drawEgg(ctx,e,eggSprites);
    else if(e.type==="hugger")drawFacehugger(ctx,e,facehuggerSprites);
    else circle(e.x,e.y,e.r,e.type==="elite"?"#6b313c":e.type==="spitter"?"#758b41":e.type==="security_synth"?"#718c99":e.type==="ori_pressure_hunter"?"#bf674e":e.type==="ori_hive_sentinel"?"#615d99":e.type==="ori_hatchling_cluster"?"#b8b486":e.type==="ori_resin_worker"?"#8e7bb0":e.type==="ori_acid_ambusher"?"#b5bb45":e.type==="ori_brine_runner"?"#2d8e9a":e.type==="ori_slag_bulwark"?"#91827b":e.type==="ori_coolant_stalker"?"#91bfc4":e.type==="ori_chamber_guardian"?"#897396":e.type==="ori_ash_guard"?"#b09a84":e.type==="ori_flood_warrior"?"#498fb6":e.type==="ori_drain_skimmer"?"#61aec5":e.type==="ori_thermal_scout"?"#d28b64":e.type==="ori_freight_runner"?"#a0b57d":e.type==="ori_duct_stalker"?"#769d83":e.type==="ori_conduit_lurker"?"#a4a096":e.type==="ori_tunnel_burster"?"#c5a77f":e.type==="ori_scaffold_crawler"?"#d5a77e":e.type==="ori_rail_climber"?"#8ea6cc":e.type==="ori_vacuum_stowaway"?"#a6b8c2":"#192323",e.type==="elite"?"#f2a092":"#a0adab");if((e.type==="spitter"||e.type==="security_synth")&&e.windup>0){ctx.strokeStyle="#c1d969";ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.aimAngle)*250,e.y+Math.sin(e.aimAngle)*250);ctx.stroke();}if(e.type==="ori_pressure_hunter"&&e.chargeWindup>0){ctx.strokeStyle="#ed9b5e";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.chargeAngle)*180,e.y+Math.sin(e.chargeAngle)*180);ctx.stroke();ctx.lineWidth=1;}if(e.type==="ori_pressure_hunter"&&e.chargeTicks>0)circle(e.x,e.y,e.r+4,null,"#ffc074");if(e.type==="ori_hive_sentinel")circle(e.x,e.y,e.r+3,null,"#9c97cc");if(e.type==="ori_resin_worker"&&e.resinWindup>0)circle(e.x,e.y,e.r+7,null,"#c9b5e4");if(e.type==="ori_acid_ambusher"&&e.windup>0){ctx.strokeStyle="#d6eb69";ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.aimAngle)*190,e.y+Math.sin(e.aimAngle)*190);ctx.stroke();}if(e.type==="ori_slag_bulwark"){
      ctx.strokeStyle=e.guardBrokenUntil>s.tick?"#f2d3b3":"#7b716b";
      ctx.beginPath();ctx.arc(e.x,e.y,e.r+3,e.facingAngle-1.15,e.facingAngle+1.15);ctx.stroke();
      if(e.debrisWindup>0)circle(e.x,e.y,e.r+6,null,"#d1a26d");
    }
    if(e.type==="ori_coolant_stalker"&&e.ambushWindup>0)circle(e.x,e.y,e.r+5,null,"#c0f1f0");
    if(e.type==="ori_chamber_guardian"&&e.tailWindup>0){
      ctx.strokeStyle="#c3a0d4";ctx.beginPath();ctx.arc(e.x,e.y,75,e.tailAngle-1.25,e.tailAngle+1.25);ctx.stroke();
    }
    if(e.type==="ori_ash_guard"&&e.ashWindup>0)circle(e.x,e.y,e.r+6,null,"#d4aa7f");
    if(e.type==="ori_flood_warrior"&&e.floodWindup>0)circle(e.x,e.y,e.r+7,null,"#91dbff");
    if(e.type==="ori_drain_skimmer"&&e.shoreWindup>0)circle(e.x,e.y,e.r+5,null,"#93daf3");
    if(e.type==="ori_freight_runner"&&e.freightWindup>0){
      ctx.strokeStyle="#e4dc9b";ctx.beginPath();ctx.moveTo(e.x,e.y);
      ctx.lineTo(e.x+Math.cos(e.freightAngle)*170,e.y+Math.sin(e.freightAngle)*170);ctx.stroke();
    }
    if(e.type==="ori_thermal_scout"&&e.thermalMarkUntil>s.tick)circle(e.x,e.y,e.r+4,null,"#f3b78a");
    for(const [kind,windup,color] of [
      ["ori_duct_stalker",e.ventWindup,"#8ac2a0"],["ori_conduit_lurker",e.foldWindup,"#c0bd9b"],
      ["ori_tunnel_burster",e.tremorWindup,"#e1c49b"],["ori_scaffold_crawler",e.scaffoldWindup,"#e2af7b"],
      ["ori_rail_climber",e.railWindup,"#b2cfff"],["ori_vacuum_stowaway",e.hatchWindup,"#b0d7e5"]
    ])if(e.type===kind&&windup>0)circle(e.x,e.y,e.r+7,null,color);
    if(e.type==="elite"){ctx.fillStyle="#c57c78";ctx.fillRect(e.x-20,e.y-25,40*e.hp/(e.finalElite===false?185:220),3);}
    ctx.globalAlpha=beforeAlpha;}
  drawMarine(ctx,s,marineSprites);
  ctx.restore();
  drawRadar(ctx, s, trackerViewer);
  renderSentryMonitor(s);
  const secs=Math.floor(s.tick/TICK),t=String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
  const h=[t,WEAPON_DEFS[s.weaponId].label,"PV "+p.hp+"/"+p.maxHp,"Chargeur "+(p.reload?"RECHARGE":p.ammo+"/"+p.mag),"Niv. "+p.level,"XP "+p.xp,"Éliminations "+s.kills,"Menaces "+s.enemies.length,"KESTREL "+s.enemies.filter(e=>e.type.startsWith("ori_")).length,"Coffres "+s.chests.length,...(containment ? ["Clapet "+(s.containment.shutterClosed?"fermé":"ouvert")] : []),...(sentryDrill ? ["Assaut "+s.drillWave+"/2"] : []),...(drill ? ["Issue "+(canExtract(s)?"ouverte":"verrouillée")] : ["Relais "+(s.terminal.activated?"OK":"À ACTIVER"),"Archives "+cacheCount(s)+"/"+s.cacheTerminals.length,"Alarme "+Math.max(0,Math.ceil((s.alarmUntil-s.tick)/TICK))+"s"]),"Mission "+MISSION_DEFS[s.missionId].label,s.tick>=s.deployReady?"Pose disponible":"Prochaine pose "+Math.ceil((s.deployReady-s.tick)/TICK)+" s",s.evolved?"ÉVOLUTION":"Arme "+p.rank+"/8"];const html=h.map(v=>"<span>"+v+"</span>").join("");if(hud.innerHTML!==html)hud.innerHTML=html;
  const build=[WEAPON_DEFS[s.weaponId].label+" "+p.rank+"/8"+(s.evolved?" ★":""),...s.supportWeapons.map(w=>WEAPON_DEFS[w.weaponId].label+" "+w.rank+"/8"+(w.evolved?" ★":""))].join(" · ");
  const perks=PASSIVE_IDS.filter(id=>passiveRank(s,id)>0).map(id=>PASSIVE_LABELS[id]+" "+passiveRank(s,id)+"/5").join(" · ");
  const loadoutText="Armes "+(1+s.supportWeapons.length)+"/6 : "+build+" | Passifs "+passiveSlots(s)+"/6 : "+(perks||"—");
  const buildHud=document.querySelector("#build");if(buildHud.textContent!==loadoutText)buildHud.textContent=loadoutText;
  document.querySelector("#pause").textContent=s.paused?"Reprendre (P)":"Pause (P)";
  const charging = eggDrill && s.enemies.some(e => e.type === "hugger" && e.motion.phase === "coil");
  let drillInstruction = "";
  if (patrol) drillInstruction = s.terminal.activated
    ? "Contacts dans le hangar · Guerriers restants " + s.enemies.length + "/2"
    : "Rejoignez la balise ambre à l’est du hangar et activez-la avec Interagir (E).";
  if (warriorDrill && s.state === "run" && !s.paused) drillInstruction = warriorDrillMessage(s);
  if (sentryDrill && !canExtract(s)) {
    if (!s.deployReady) drillInstruction = "Posez la sentinelle (F ou bouton Sentinelle) pour commencer.";
    else if (s.nextSpawn) {
      const side = s.drillWave === 0 ? "Est" : "Ouest";
      drillInstruction = side+" · arrivée des contacts dans "+Math.ceil((s.nextSpawn-s.tick)/TICK)+" s";
    } else if (s.enemies.length) drillInstruction = "Assaut "+s.drillWave+"/2 · attirez les contacts dans la ligne de tir.";
  }
  const msg=s.state==="dead"?"Échec — relancer":s.state==="won"?"Extraction réussie":s.state==="upgrade"?"Choisir une amélioration":s.paused?"En pause":charging?"Le Facehugger se ramasse. Écartez-vous de la flèche.":canExtract(s)?(drill?"Évacuez par le cercle vert à l’ouest du hangar (Interagir).":"Extraction ouverte — rejoindre le cercle vert et appuyer E"):s.missionId==="mission_salvage"&&s.bossDefeated&&s.terminal.activated&&secs>=DURATION&&cacheCount(s)<MISSION_DEFS[s.missionId].requiredCaches?"Archives manquantes : 2 caisses requises avant l'extraction.":drillInstruction||s.events.at(-1)?.text||"Survivre à l'incident";
  let instruction = msg;
  if (containment && !s.paused) instruction = containmentMessage(s);
  if (warriorDrill && drillInstruction) instruction = drillInstruction;
  if(status.textContent!==instruction)status.textContent=instruction;
  const sig=s.state+":"+s.offers.join(",")+":"+s.p.level;if(sig!==previous){previous=sig;choices.replaceChildren();if(s.state==="upgrade")for(const id of s.offers){const b=document.createElement("button");b.textContent=offerLabel(s,id);b.onclick=()=>choose(s,id);choices.append(b);}if(s.state==="upgrade"&&padSample?.index!=null)choices.firstElementChild?.focus();}
}
function frame(now){pollGamepad();acc+=Math.min(.1,(now-last)/1000);last=now;let iterations=0;while(acc>=1/TICK&&iterations++<6){step(s,{x:(Number(keys.has("right"))-Number(keys.has("left"))) || padSample?.x || 0,y:(Number(keys.has("down"))-Number(keys.has("up"))) || padSample?.y || 0,reload,interact,deploy,door});reload=false;interact=false;deploy=false;door=false;acc-=1/TICK;}render();requestAnimationFrame(frame);}requestAnimationFrame(frame);
