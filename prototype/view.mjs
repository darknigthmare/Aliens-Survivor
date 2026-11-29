import {TICK,TILE,COLS,ROWS,ROOMS,DURATION,create,step,choose,WEAPON_DEFS,offerLabel,passiveSlots,PASSIVE_IDS,PASSIVE_LABELS,passiveRank,DOOR_DEFS,doorCenter,MISSION_DEFS,cacheCount,canExtract} from "./core.mjs";
import {SAVE_KEY,serializeRun,restoreRun} from "./save.mjs";
const canvas=document.querySelector("#game"),ctx=canvas.getContext("2d"),hud=document.querySelector("#hud"),status=document.querySelector("#status"),choices=document.querySelector("#choices");
let s=create(),keys=new Set(),last=performance.now(),acc=0,previous="",reload=false,interact=false,deploy=false,door=false;
const keymap={w:"up",z:"up",arrowup:"up",a:"left",q:"left",arrowleft:"left",s:"down",arrowdown:"down",d:"right",arrowright:"right"};
addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(keymap[k]){keys.add(keymap[k]);e.preventDefault();}if(!e.repeat){if(k==="r")reload=true;if(k==="e")interact=true;if(k==="f")deploy=true;if(k==="g")door=true;if(k==="p")toggle();}});
addEventListener("keyup",e=>keys.delete(keymap[e.key.toLowerCase()]));
addEventListener("blur",()=>{keys.clear();s.paused=true;});
document.addEventListener("visibilitychange",()=>{if(document.hidden){keys.clear();s.paused=true;acc=0;}});
for(const b of document.querySelectorAll("[data-key]")){b.addEventListener("pointerdown",e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.key);});for(const ev of ["pointerup","pointercancel","lostpointercapture"])b.addEventListener(ev,()=>keys.delete(b.dataset.key));}
function toggle(){if(s.state==="run"){s.paused=!s.paused;document.querySelector("#pause").textContent=s.paused?"Reprendre (P)":"Pause (P)";}}
document.querySelector("#door").onclick=()=>door=true;
const saveStatus=document.querySelector("#save-status");
document.querySelector("#save").onclick=()=>{try{localStorage.setItem(SAVE_KEY,serializeRun(s));saveStatus.textContent="Partie enregistrée sur cet appareil.";}catch(err){saveStatus.textContent="Enregistrement impossible : "+err.message;}};
document.querySelector("#load").onclick=()=>{try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)throw new Error("Aucune partie enregistrée.");const restored=restoreRun(raw);s=restored;document.querySelector("#loadout").value=s.weaponId;document.querySelector("#mission").value=s.missionId;if(s.state==="run")s.paused=true;keys.clear();reload=interact=deploy=door=false;acc=0;previous="";saveStatus.textContent="Partie restaurée.";}catch(err){saveStatus.textContent="Reprise impossible : "+err.message;}};
document.querySelector("#deploy").onclick=()=>deploy=true;document.querySelector("#pause").onclick=toggle;document.querySelector("#reload").onclick=()=>reload=true;document.querySelector("#interact").onclick=()=>interact=true;document.querySelector("#restart").onclick=()=>{s=create(12345,document.querySelector("#loadout").value,document.querySelector("#mission").value);keys.clear();previous="";acc=0;reload=false;interact=false;deploy=false;door=false;document.querySelector("#pause").textContent="Pause (P)";};
const circle=(x,y,r,fill,stroke)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.stroke();}};
function render(){
  const p=s.p,W=canvas.width,H=canvas.height,ox=Math.max(0,Math.min(COLS*TILE-W,p.x-W/2)),oy=Math.max(0,Math.min(ROWS*TILE-H,p.y-H/2));
  ctx.fillStyle="#0b1013";ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(-ox,-oy);
  for(let y=Math.floor(oy/TILE);y<Math.min(ROWS,Math.ceil((oy+H)/TILE));y++)for(let x=Math.floor(ox/TILE);x<Math.min(COLS,Math.ceil((ox+W)/TILE));x++){const f=s.grid[y*COLS+x];ctx.fillStyle=f?"#344145":"#151e23";ctx.fillRect(x*TILE,y*TILE,TILE,TILE);ctx.strokeStyle=f?"#3e4d50":"#1a242a";ctx.strokeRect(x*TILE,y*TILE,TILE,TILE);}
  for(const def of DOOR_DEFS){const c=doorCenter(def);ctx.fillStyle=s.doors[def.id]?"#2f745c":"#9b6743";if(!s.doors[def.id])ctx.fillRect(def.x*TILE,def.y*TILE,def.w*TILE,def.h*TILE);circle(c.x,c.y,7,s.doors[def.id]?"#85d7ad":"#f5b46a","#dbe1d8");}
  ctx.font="13px monospace";ctx.fillStyle="#93aaa6";ROOMS.forEach(([x,y],i)=>ctx.fillText(["HANGAR","OPERATIONS","INFIRMERIE","ATELIER","EXTRACTION","LOCAL TECHNIQUE"][i],x*TILE+10,y*TILE+20));
  circle(s.exit.x,s.exit.y,32,canExtract(s)?"#296d52":"#474f4c","#9ac1ae");
  circle(s.terminal.x,s.terminal.y,15,s.terminal.activated?"#3b8063":"#b78436","#d9e8dc");for(const c of s.chests){ctx.fillStyle="#d5ac4d";ctx.fillRect(c.x-8,c.y-6,16,12);}
  for(const c of s.cacheTerminals)if(!c.claimed){ctx.fillStyle="#88a5d1";ctx.fillRect(c.x-9,c.y-9,18,18);ctx.strokeStyle="#d9e6ff";ctx.strokeRect(c.x-9,c.y-9,18,18);}
  for(const t of s.sentries){circle(t.x,t.y,11,"#536762","#c3dacb");ctx.fillStyle="#a3d6b8";ctx.fillRect(t.x-12,t.y-18,24*t.ammo/45,3);}for(const a of s.acid)circle(a.x,a.y,a.r,"#6b8c306b","#afc958");
  for(const d of s.drops)circle(d.x,d.y,4,"#8ddcb4");
  for(const m of s.mines)circle(m.x,m.y,8,s.tick>=m.armAt?"#aebc69":"#5a6354","#d9e0a2");
  for(const m of s.strikes)circle(m.x,m.y,m.blast,"#d9893222","#e6a765");
  for(const z of s.zones)circle(z.x,z.y,z.r,"#e78e2644","#e9bc74");
  for(const b of s.bullets)circle(b.x,b.y,b.kind==="grenade"?5:2.6,b.kind==="grenade"?"#b8c785":"#ffe09a");
  for(const b of s.enemyShots)circle(b.x,b.y,4,b.kind==="kinetic"?"#dfac7e":"#aacc57","#deed9e");
  for(const e of s.effects){ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,e.range,e.angle-e.half,e.angle+e.half);ctx.closePath();ctx.fillStyle=e.kind==="emp"?"#76b9ea55":e.kind==="neutralize"?"#93ddc655":"#f0a44a55";ctx.fill();ctx.strokeStyle=e.kind==="emp"?"#a3d9ff":e.kind==="neutralize"?"#a3e0ce":"#ffc77e";ctx.stroke();}
  for(const e of s.enemies){circle(e.x,e.y,e.r,e.type==="elite"?"#6b313c":e.type==="egg"?"#777d4a":e.type==="hugger"?"#d7a97b":e.type==="spitter"?"#758b41":e.type==="security_synth"?"#718c99":"#192323",e.type==="elite"?"#f2a092":"#a0adab");if((e.type==="spitter"||e.type==="security_synth")&&e.windup>0){ctx.strokeStyle="#c1d969";ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.aimAngle)*250,e.y+Math.sin(e.aimAngle)*250);ctx.stroke();}if(e.type==="elite"){ctx.fillStyle="#c57c78";ctx.fillRect(e.x-20,e.y-25,40*e.hp/(e.finalElite===false?185:220),3);}}
  circle(p.x,p.y,p.r,p.invuln&&s.tick%6<3?"#b5cec5":"#74adbc","#d9eff1");ctx.strokeStyle="#f3d5a0";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.cos(p.angle)*20,p.y+Math.sin(p.angle)*20);ctx.stroke();ctx.lineWidth=1;ctx.restore();
  // Radar debug visualization; does not certify the film prop or audio.
  const rx=W-76,ry=76;circle(rx,ry,61,"#091715e6","#537a69");circle(rx,ry,40,null,"#244d3e");circle(rx,ry,20,null,"#244d3e");circle(rx,ry,3,"#dcebd8");const ang=s.tick/45;ctx.strokeStyle="#66ac85";ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx+60*Math.cos(ang),ry+60*Math.sin(ang));ctx.stroke();
  for(const e of s.enemies){const scale=s.tick<s.radarUntil?Math.max(10,s.radarRange/59):10,dx=(e.x-p.x)/scale,dy=(e.y-p.y)/scale;if(Math.hypot(dx,dy)<59)circle(rx+dx,ry+dy,2,e.type==="elite"?"#ff997a":"#9ecf9b");}
  const secs=Math.floor(s.tick/TICK),t=String(Math.floor(secs/60)).padStart(2,"0")+":"+String(secs%60).padStart(2,"0");
  const h=[t,WEAPON_DEFS[s.weaponId].label,"PV "+p.hp+"/"+p.maxHp,"Chargeur "+(p.reload?"RECHARGE":p.ammo+"/"+p.mag),"Niv. "+p.level,"XP "+p.xp,"Éliminations "+s.kills,"Menaces "+s.enemies.length,"Coffres "+s.chests.length,"Relais "+(s.terminal.activated?"OK":"À ACTIVER"),"Mission "+MISSION_DEFS[s.missionId].label,"Archives "+cacheCount(s)+"/"+s.cacheTerminals.length,"Alarme "+Math.max(0,Math.ceil((s.alarmUntil-s.tick)/TICK))+"s","Sentinelle "+Math.max(0,Math.ceil((s.deployReady-s.tick)/TICK))+"s",s.evolved?"ÉVOLUTION":"Arme "+p.rank+"/8"];const html=h.map(v=>"<span>"+v+"</span>").join("");if(hud.innerHTML!==html)hud.innerHTML=html;
  const build=[WEAPON_DEFS[s.weaponId].label+" "+p.rank+"/8"+(s.evolved?" ★":""),...s.supportWeapons.map(w=>WEAPON_DEFS[w.weaponId].label+" "+w.rank+"/8"+(w.evolved?" ★":""))].join(" · ");
  const perks=PASSIVE_IDS.filter(id=>passiveRank(s,id)>0).map(id=>PASSIVE_LABELS[id]+" "+passiveRank(s,id)+"/5").join(" · ");
  const loadoutText="Armes "+(1+s.supportWeapons.length)+"/6 : "+build+" | Passifs "+passiveSlots(s)+"/6 : "+(perks||"—");
  const buildHud=document.querySelector("#build");if(buildHud.textContent!==loadoutText)buildHud.textContent=loadoutText;
  document.querySelector("#pause").textContent=s.paused?"Reprendre (P)":"Pause (P)";
  const msg=s.state==="dead"?"Échec — relancer":s.state==="won"?"Extraction réussie":s.state==="upgrade"?"Choisir une amélioration":s.paused?"En pause":canExtract(s)?"Extraction ouverte — rejoindre le cercle vert et appuyer E":s.missionId==="mission_salvage"&&s.bossDefeated&&s.terminal.activated&&secs>=DURATION&&cacheCount(s)<MISSION_DEFS[s.missionId].requiredCaches?"Archives manquantes : 2 caisses requises avant l'extraction.":s.events.at(-1)?.text||"Survivre à l'incident";
  if(status.textContent!==msg)status.textContent=msg;
  const sig=s.state+":"+s.offers.join(",")+":"+s.p.level;if(sig!==previous){previous=sig;choices.replaceChildren();if(s.state==="upgrade")for(const id of s.offers){const b=document.createElement("button");b.textContent=offerLabel(s,id);b.onclick=()=>choose(s,id);choices.append(b);}}
}
function frame(now){acc+=Math.min(.1,(now-last)/1000);last=now;let iterations=0;while(acc>=1/TICK&&iterations++<6){step(s,{x:Number(keys.has("right"))-Number(keys.has("left")),y:Number(keys.has("down"))-Number(keys.has("up")),reload,interact,deploy,door});reload=false;interact=false;deploy=false;door=false;acc-=1/TICK;}render();requestAnimationFrame(frame);}requestAnimationFrame(frame);
