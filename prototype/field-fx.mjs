import {consumeField, observeField} from "./field-cues.mjs";
import {playFieldSound, refreshFieldSettings, setFieldAmbience} from "./field-audio.mjs";

// Muzzle sockets are measured from the firing torso PNGs at nominal game size.
// In expedition mode one contract sprite pixel represents 0.052 metres.
const sockets = {pulse:[24.5,-1.9],smartgun:[33.8,3.8],pistol:[20.6,-2.5],fire:[26.8,-1.3],sentry:[16,0],cannon:[0,0]};
const visualTicks = {pulse:10,smartgun:9,pistol:12,sentry:12,cannon:20,fire:19,metal:18,acid:29,blast:34,tracker:31,power:25,vent:23};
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
  const [forward,side] = sockets[e.id];
  ctx.rotate(e.angle); ctx.translate(forward,side);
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
function drawCue(ctx,e,progress,reduced,unit) {
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(unit,unit);
  ctx.globalAlpha *= 1-progress;
  if (sockets[e.id]) muzzle(ctx,e,progress,reduced);
  else if (e.id === "tracker" || e.id === "power") {
    ring(ctx,5+(e.id === "tracker" ? 46 : 25)*progress,e.id === "tracker" ? "#8bd3c0" : "#d9ba74",1.2);
  } else particles(ctx,e,progress,reduced);
  ctx.restore();
}
export function drawFieldFx(ctx,run,listener,unit=1) {
  observeField(run);
  let scene = scenes.get(run);
  if (!scene || scene.zone !== run.zone) {
    scene = {zone:run.zone,cues:[]}; scenes.set(run,scene);
  }
  const reduced = refreshFieldSettings();
  for (const e of consumeField(run)) {
    if (e.zone !== run.zone) continue;
    const dx=(e.x-listener.x)/unit, dy=(e.y-listener.y)/unit;
    const distance=Math.hypot(dx,dy);
    playFieldSound(soundFor[e.id] || e.id,dx/270,1/(1+(distance/220)**2));
    if (visualTicks[e.id] && distance < 900) scene.cues.push(e);
  }
  scene.cues = scene.cues.filter(e=>run.tick-e.tick < visualTicks[e.id]).slice(-48);
  for (const e of scene.cues) drawCue(ctx,e,(run.tick-e.tick)/visualTicks[e.id],reduced,unit);
}

// Grounded, slanted rain confined to LV-426 exteriors. Screen-space streak lengths
// stay short and the camera moves under the rain field instead of carrying it.
export function drawHadleyRain(ctx, camera, time) {
  if (refreshFieldSettings()) return;
  const {x,y,w,h,scale} = camera, width=w*scale, height=h*scale;
  const wrap=(v,m)=>((v%m)+m)%m, n=Math.min(72,Math.ceil(width*height/7600));
  ctx.save(); ctx.translate(x,y);ctx.scale(1/scale,1/scale);
  ctx.lineWidth=.8;ctx.strokeStyle="rgba(178,201,202,.25)";ctx.beginPath();
  for (let i=0;i<n;i++) {
    const x1=wrap(speck(i+1)*width-time*64-x*scale*.28,width+12)-6;
    const y1=wrap(speck(i+91)*height+time*207-y*scale*.28,height+26)-13;
    const length=4+7*speck(i+26);
    ctx.moveTo(x1,y1);ctx.lineTo(x1-length*.32,y1+length);
  }
  ctx.stroke();ctx.restore();
}
export function fieldBed(active,exterior=false) {
  setFieldAmbience(active ? (exterior ? "wind" : "duct") : null);
}
