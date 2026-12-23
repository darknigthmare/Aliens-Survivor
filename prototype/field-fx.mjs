import {consumeField, isFieldAlert, observeField} from "./field-cues.mjs";
import {playFieldSound, refreshFieldSettings, setFieldAmbience} from "./field-audio.mjs";
import {playPatternSound, drawPatternCue, PATTERN_TICKS} from "./pattern-audio.mjs";
import {rememberVehicleCue} from "./world-vehicle-fx-v156.mjs";
import {individualHeroMuzzle} from "./individual-sprites-v145.mjs";
import {boucheHerosDebout} from "./heros-debout-v180.mjs";
import {contextProjection,groundScale} from "./mission-projection.mjs";

// Muzzle sockets are measured from the firing torso PNGs at nominal game size.
// In expedition mode one contract sprite pixel represents 0.052 metres.
const sockets = {f44aa:[22.8,-.4],pulse:[24.5,-1.9],smartgun:[33.8,3.8],pistol:[20.6,-2.5],fire:[26.8,-1.3],sentry:[16,0],cannon:[0,0]};
const visualTicks = {f44aa:8,pulse:10,smartgun:9,pistol:12,sentry:12,cannon:20,fire:19,metal:18,acid:29,blast:34,tracker:31,power:25,hordeChest:25,vent:23};
const hiveTicks = {queenAwaken:42,queenWindup:24,queenTailWindup:27,queenCharge:28,queenTail:13,queenStagger:31,queenBreach:38,queenFall:62};
const stationTicks={batonStrike:13,batonHit:11,empArm:18,empPulse:24,joeStun:17,joeWindup:31,joeImpact:10,seegsonRestore:32};
Object.assign(visualTicks, hiveTicks, stationTicks, Object.fromEntries(Object.entries(PATTERN_TICKS).map(([k, v]) => ["pat_" + k, v])));
const soundFor = {vent:"door",trackerContact:"tracker",probe:"radio"};
const scenes = new WeakMap();
const tau = 2 * Math.PI;

function speck(seed) {
  const n = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function ring(ctx, radius, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.arc(0,0,radius,0,tau); ctx.stroke();
}
function glow(ctx,x,y,r,color,mid) {
  const fill = ctx.createRadialGradient(x,y,0,x,y,r);
  fill.addColorStop(0,color); fill.addColorStop(.38,mid); fill.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle = fill; ctx.fillRect(x-r,y-r,r*2,r*2);
}
function muzzle(ctx, e, progress, reduced) {
  if(e.authoredMuzzle){
    const {x,y,angle}=e.authoredMuzzle,sy=groundScale(contextProjection(ctx));
    ctx.translate(x,y/sy);ctx.scale(1,1/sy);ctx.rotate(angle);
  }else{
    const [forward,side] = e.socket || sockets[e.id];
    ctx.rotate(e.angle); ctx.translate(forward,side);
  }
  const heavy = e.id === "cannon" ? 2.4 : 1;
  ctx.scale(heavy,heavy);
  if (e.id === "fire") {
    const distance = 5 + 66 * progress;
    const clouds = reduced ? 2 : 7;
    for (let i=0;i<clouds;i++) {
      const u = (i+1)/clouds, spread = (speck(i+e.tick)-.5) * 19 * u;
      glow(ctx,distance*u,spread,5+u*10,"rgba(255,227,151,.91)","rgba(239,111,36,.47)");
    }
    return;
  }
  // The incandescent core lasts only the first third of the cue.
  if (progress < .36) {
    const extent = (reduced ? 8 : 16) * (1-progress);
    ctx.fillStyle = reduced ? "#eed6a0" : "#fff0ce";
    ctx.beginPath(); ctx.moveTo(0,-1.2); ctx.lineTo(extent*.4,-2.5);
    ctx.lineTo(extent,0); ctx.lineTo(extent*.35,1.5); ctx.lineTo(0,1);ctx.fill();
    if (!reduced) glow(ctx,4,0,12,"rgba(255,196,88,.39)","rgba(255,137,50,.16)");
  }
  if (!reduced) glow(ctx,4+13*progress,-4*progress,3+8*progress,"rgba(164,169,162,.34)","rgba(126,138,137,.18)");
}
function particles(ctx,e,t,reduced) {
  const corrosion = e.id === "acid", explosion = e.id === "blast", vent = e.id === "vent";
  const count = reduced ? 3 : explosion ? 15 : 9;
  const radius = explosion ? 49 : vent ? 20 : 16;
  if (!reduced && (explosion || corrosion || vent)) {
    const colors = explosion ? ["rgba(255,213,121,.88)","rgba(236,101,45,.38)"] :
      corrosion ? ["rgba(173,217,93,.46)","rgba(92,143,61,.17)"] : ["rgba(189,208,199,.43)","rgba(129,153,152,.20)"];
    glow(ctx,0,-6*t,(corrosion ? 5 : 8)+radius*t,...colors);
  }
  for (let i=0;i<count;i++) {
    const direction = (e.id === "metal" ? e.angle+Math.PI+(speck(i+e.tick)-.5)*2.7 : speck(i*11+e.tick)*tau);
    const speed = radius*(.25+speck(i+e.tick+37));
    const dx = Math.cos(direction)*speed, dy = Math.sin(direction)*speed;
    const x = dx*t, y = dy*t + t*t*(vent ? -11 : 7);
    if (corrosion || vent) {
      ctx.fillStyle = vent ? "#a3b7b1" : i%3 ? "#ccdf76" : "#8daf49";
      ctx.beginPath(); ctx.arc(x,y,.7+(1-t)*(1+speck(i)),0,tau); ctx.fill();
    } else {
      ctx.lineWidth = .65 + (1-t)*1.1; ctx.strokeStyle = i%3 ? "#fad08c" : "#fff4c3";
      ctx.beginPath();ctx.moveTo(x-dx*.11,y-dy*.11);ctx.lineTo(x,y);ctx.stroke();
    }
  }
}
function drawHiveCue(ctx, e, t, reduced) {
  ctx.rotate(e.angle);
  if (e.id === "queenTail") {
    // The tip traverses the same forward arc as the game attack. Only the
    // afterimage moves here; the simulation owns the full windup and hit test.
    const head = -1.12 + Math.min(t * 1.65, 1) * 2.24;
    const start = Math.max(-1.12, head - .64);
    ctx.lineCap = "round";
    const streaks = reduced ? 1 : 3;
    for (let i = 0; i < streaks; i++) {
      ctx.beginPath(); ctx.lineWidth = 1.7 - i * .4;
      ctx.strokeStyle = i ? "#859c98" : "#c3c8b9";
      ctx.arc(0, 0, 96 - i * 6, start, head); ctx.stroke();
    }
    return;
  }
  if (e.id === "queenTailWindup") {
    const count = reduced ? 2 : 4;
    for (let i=0; i<count; i++) {
      const side = (i - 1) * 2.8;
      const x = 23 - i * 4 - 6 * t;
      const y = -35 + side + 7 * t;
      ctx.beginPath(); ctx.strokeStyle = "#93a29e"; ctx.lineWidth = 1.2;
      ctx.moveTo(x,y); ctx.lineTo(x - 4 * (1-t),y - 1); ctx.stroke();
    }
    return;
  }
  if (e.id === "queenWindup") {
    // Disturbed droplets draw inwards alongside the jaw.
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.strokeStyle = "#a4aaa1"; ctx.lineWidth = 1.2;
      ctx.moveTo(38 - 12 * t, side * (20 - 4 * t));
      ctx.quadraticCurveTo(31 - 12 * t, side * (18 - 5 * t), 26 - 8 * t, side * (15 - 4 * t));
      ctx.stroke();
    }
    return;
  }
  const breach = e.id === "queenBreach";
  const rushing = e.id === "queenCharge";
  const collapsing = e.id === "queenFall";
  const count = reduced ? 3 : breach || collapsing ? 13 : 8;
  for (let i = 0; i < count; i++) {
    const direction = speck(e.tick + i * 17) * tau;
    const speed = 12 + speck(i + e.tick + 34) * (collapsing ? 58 : 39);
    const offset = collapsing ? 26 : rushing ? 12 : 9;
    const x = Math.cos(direction) * (offset + speed * t) - (rushing ? 24 + 13 * t : 0);
    const y = Math.sin(direction) * (offset + speed * t);
    if (breach || e.id === "queenStagger") {
      ctx.strokeStyle = i % 3 ? "#b4b3a0" : "#e0c6a1";
      ctx.lineWidth = 1.1 + (1 - t) * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y + 13 * t * t);
      ctx.lineTo(x - Math.cos(direction + t) * 5, y - Math.sin(direction + t) * 5 + 13 * t * t); ctx.stroke();
    } else {
      ctx.fillStyle = i % 3 ? "rgba(166,166,152,.44)" : "rgba(170,185,178,.56)";
      ctx.beginPath(); ctx.ellipse(x, y, 1.6 + 3 * t, 1 + 1.6 * t, direction, 0, tau); ctx.fill();
    }
  }
}
function drawStationCue(ctx,e,t,reduced) {
  // A stunned Joe carries its own contact spark. The discharge at the device
  // stays local, as its electrical field is blocked by the station walls.
  ctx.rotate(e.angle);
  if(e.id==="batonStrike" || e.id==="joeWindup" || e.id==="joeImpact") {
    const baton=e.id==="batonStrike";
    const radius=baton ? 30 : 22;
    const theta=baton ? -.75+t*1.45 : .7;
    ctx.strokeStyle=baton ? "#b7e1ed" : "#e2a070";
    ctx.lineWidth=baton ? 1.8 : 1.4;
    ctx.beginPath();ctx.arc(0,0,radius,baton ? theta-.47 : -.7,theta);ctx.stroke();
    return;
  }
  if(e.id==="empArm" || e.id==="empPulse" || e.id==="seegsonRestore") {
    const pulse=e.id==="empPulse";
    const color=e.id==="seegsonRestore" ? "#afe0aa" : "#addef0";
    ring(ctx,5+(pulse ? 39 : 12)*t,color,reduced ? 1.2 : 2.3);
    if(!reduced && pulse) ring(ctx,4+22*t,"#b0ccdc",1);
    return;
  }
  const count=reduced ? 2 : 5;
  for(let i=0;i<count;i++) {
    const ang=tau*speck(e.tick+i*7),radius=4+speck(e.tick+i*23)*11;
    ctx.save();ctx.rotate(ang);
    ctx.strokeStyle=i%2 ? "#b7ced8" : "#d8eef4";ctx.lineWidth=1.3;
    ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(radius*.52,-2.3);ctx.lineTo(radius*(1.22-t*.28),1.4);ctx.stroke();
    ctx.restore();
  }
}
function drawCue(ctx,e,progress,reduced,unit) {
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(unit,unit);
  ctx.globalAlpha *= 1-progress;
  if (e.id.startsWith("pat_")) { if(e.authoredMuzzle)ctx.translate(0,e.authoredMuzzle.hauteur/groundScale(contextProjection(ctx))); ctx.rotate(e.angle); drawPatternCue(ctx,e.id.slice(4),progress,reduced,e.tick); }
  else if (Object.hasOwn(stationTicks,e.id)) drawStationCue(ctx,e,progress,reduced);
  else if (Object.hasOwn(hiveTicks,e.id)) drawHiveCue(ctx,e,progress,reduced);
  else if (sockets[e.id]) muzzle(ctx,e,progress,reduced);
  else if (e.id === "hordeChest") {
    if (!reduced) ring(ctx,5+25*progress,"#ffca70",1.3);
  } else if (e.id === "tracker" || e.id === "power") {
    ring(ctx,5+(e.id === "tracker" ? 46 : 25)*progress,e.id === "tracker" ? "#8bd3c0" : "#d9ba74",1.2);
  } else particles(ctx,e,progress,reduced);
  ctx.restore();
}
export function drawFieldFx(ctx,run,listener,unit=1,radioSent=false) {
  observeField(run);
  let scene = scenes.get(run);
  if (!scene || scene.zone !== run.zone) {
    scene = {zone:run.zone,cues:[]}; scenes.set(run,scene);
  }
  const reduced = refreshFieldSettings();
  for (const e of consumeField(run)) {
    // Le préavis de conduit passe par la radio déduite de l'état du terrain.
    if (e.zone !== run.zone || e.id==="packWarning" || (radioSent&&(e.id==="radio"||e.id===radioSent))) continue;
    rememberVehicleCue(run,e);
    const dx=(e.x-listener.x)/unit, dy=(e.y-listener.y)/unit;
    const distance=Math.hypot(dx,dy);
    if (e.id.startsWith("pat_")) playPatternSound(e.id.slice(4),dx/270,1/(1+(distance/220)**2));
    else {
      // Expedition rooms prime the common bank, not the station rank-up sample.
      const sound = run.horde && e.id==="rankUp" ? "hordeRank" : soundFor[e.id] || e.id;
      playFieldSound(sound,dx/270,1/(1+(distance/220)**2));
    }
    if (e.id === "smartgun" && run.crewId === "jenette_vasquez") e.socket=[33,8];
    if (e.id === "smartgun" && run.crewId === "mark_drake") e.socket=[33,6];
    if (e.id === "fire" && run.crewId === "ellen_ripley" && run.weaponId === "weapon_m240") e.socket=[25.9,1.8];
    // v1.80 : tir de l'arme en main d'un héros debout ; l'attache est figée à l'instant du tir.
    if (unit===1 && e.tick===run.p?.marineLastShot && e.angle===run.p.marineHeading && (sockets[e.id]||e.id.startsWith("pat_"))) {
      const bouche=boucheHerosDebout(ctx,run);if(bouche)e.authoredMuzzle=bouche;
    }
    if (visualTicks[e.id] && distance < 900) scene.cues.push(e);
  }
  scene.cues = scene.cues.filter(e=>run.tick-e.tick < visualTicks[e.id]);
  if (scene.cues.length > 48) {
    const alerts = scene.cues.filter(e=>isFieldAlert(e.id)).slice(-48);
    const remaining = 48 - alerts.length;
    scene.cues = remaining ? scene.cues.filter(e=>!isFieldAlert(e.id)).slice(-remaining).concat(alerts) : alerts;
  }
  for (const e of scene.cues) {
    // Resolve an explicitly attributed primary shot only while the matching
    // body is ready. The cue keeps its emission point and facing; moving or
    // turning later never transports an old flash. Other pulse emitters keep
    // their historic socket, sound, projectile and saved simulation untouched.
    const authoredMuzzle=unit===1?individualHeroMuzzle(ctx,run,e):null;
    drawCue(ctx,authoredMuzzle?{...e,authoredMuzzle}:e,(run.tick-e.tick)/visualTicks[e.id],reduced,unit);
  }
}

const seeds=Float64Array.from({length:456},(_,i)=>speck(i));
// Grounded, slanted rain confined to LV-426 exteriors. Screen-space streak lengths
// stay short and the camera moves under the rain field instead of carrying it.
export function drawHadleyRain(ctx, camera, time, sky) {
  if (sky?.reduced || refreshFieldSettings()) return;
  const {x,y,w,h,scale,verticalScale=1} = camera, width=w*scale, height=h*scale*verticalScale;
  const rain=sky?.rain??.5,drift=sky?.drift??time*64,angle=(sky?.velocity??64)/207;
  const wrap=(v,m)=>((v%m)+m)%m, n=Math.min(156,Math.ceil(width*height/3400));
  // Les gouttes tombent dans l'air : longueur, angle et budget sont en pixels
  // écran. Seules les rides d'impact ci-dessous appartiennent au sol oblique.
  ctx.save(); ctx.translate(x,y);ctx.scale(1/scale,1/(scale*verticalScale));
  for(let layer=0;layer<2;layer++){
    ctx.lineWidth=layer?1:.75;
    ctx.strokeStyle="rgba(190,218,220,"+(.16+rain*(layer?.28:.15))+")";ctx.beginPath();
    for (let i=layer;i<n*(.22+.78*rain);i+=2) {
      const depth=.63+layer*.48+.26*seeds[i+300];
      const x1=wrap(seeds[i+1]*width-(drift+x*scale*.28)*depth,width+24)-12;
      const y1=wrap(seeds[i+91]*height+(time*207-y*scale*verticalScale*.28)*depth,height+48)-24;
      const length=(4+7*seeds[i+26]+4*rain)*depth;
      ctx.moveTo(x1,y1);ctx.lineTo(x1-length*angle,y1+length);
    }
    ctx.stroke();
  }
  // Les impacts restent ancrés au sol pendant la brève expansion de l’onde.
  if(rain>.47&&scale>=7){
    ctx.lineWidth=.82;ctx.strokeStyle="rgba(194,220,224,"+((rain-.47)*.76)+")";ctx.beginPath();
    for(let i=0;i<Math.ceil(n/6);i++){
      const phase=time*1.72+seeds[i+12],age=phase%1;
      if(age>.42)continue;
      const id=Math.floor(phase)*47+i;
      const px=wrap(speck(id)*width-x*scale,width+12)-6;
      const py=wrap(speck(id+37)*height-y*scale*verticalScale,height+12)-6;
      const r=1+age*8;
      ctx.moveTo(px+r,py);ctx.ellipse(px,py,r,r*.44*verticalScale,0,0,tau*.87);
    }
    ctx.stroke();
  }
  ctx.restore();
}
export function fieldBed(active,exterior=false,interior="duct",exteriorBed="wind") {
  setFieldAmbience(active ? (exterior ? exteriorBed : interior) : null);
}
