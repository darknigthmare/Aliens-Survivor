// Rendu Canvas procédural des ennemis de la franchise (prototype v1.25).
// PROTOTYPE : silhouettes lisibles par forme (`look.shape`), couleurs de famille, aucune image, aucun
// sprite de référence. Rien ici n'est une validation de fidélité visuelle (bible 03, 04).
import {pasDeMarche} from "./marche-v171.mjs";
import {ROSTER_BY_ID,rosterUsesCamera} from "./franchise-roster.mjs";
import {CASTE_SHAPES} from "./castes-v142.mjs"; // v1.42 : silhouettes géométriques BLOCKOUT
import {drawFilmCreature,filmCreatureForType} from "./film-creatures.mjs";
import {dessinerAnatomie,dessinerAnatomieDebout} from "./silhouettes-v176.mjs"; // v1.76 : anatomie propre à l'espèce
import {fondreFilmCreature} from "./poses-v171.mjs";
import {loadFilmCreature} from "./film-creature-loader.mjs";
import {refreshFieldSettings} from "./field-audio.mjs";
import {drawIndividualSprite} from "./individual-sprites-v145.mjs";
import {drawReusedFranchiseSprite} from "./franchise-reused-sprites-v145.mjs";
import {contextProjection, drawUpright} from "./mission-projection.mjs";

const TAU = Math.PI * 2;

function ellipse(ctx, x, y, rx, ry, a, fill, stroke) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
}
// Share the style of adjacent limbs, but keep separate strokes: overlapped round caps and
// partially concealed bodies must still composite in exactly the original order.
function segment(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color; ctx.lineWidth = width; segment(ctx, x1, y1, x2, y2);
}

// Corps orienté vers +x (le contexte est tourné vers la cible). `r` = rayon de collision.
const SHAPES = {
  xeno(ctx, r, L, t) {
    const sway = Math.sin(t * .2) * .35;
    ctx.lineCap = "round";
    line(ctx, -r * .6, 0, -r * 2.3, r * sway, L.body, r * .28);                       // queue
    line(ctx, -r * 2.3, r * sway, -r * 2.7, r * (sway + .25), L.accent, r * .14);
    ctx.strokeStyle = L.body; ctx.lineWidth = r * .22;
    for (let s = -1; s <= 1; s += 2) {                                                  // membres
      segment(ctx, r * .2, 0, r * .7, s * r * 1.05);
      segment(ctx, -r * .3, 0, -r * .1, s * r * 1.1);
    }
    ellipse(ctx, 0, 0, r * .95, r * .55, 0, L.body, L.accent);                         // thorax
    if (L.swollen) ellipse(ctx, -r * .2, 0, r * .7, r * .62, 0, L.accent + "88");
    ellipse(ctx, r * 1.05, 0, r * (L.dome ? .85 : .7), r * .38, 0, L.body, L.accent);    // tête
    if (L.dome) ellipse(ctx, r * 1.15, 0, r * .55, r * .26, 0, L.accent + "55");
    ctx.lineWidth = r * .12; // tubes dorsaux, même couleur que le contour de la tête
    for (let s = -1; s <= 1; s += 2) segment(ctx, -r * .5, s * r * .3, -r * 1, s * r * .75);
  },
  quadruped(ctx, r, L, t) {
    const step = Math.sin(t * .35) * .25;
    ctx.lineCap = "round";
    line(ctx, -r * .7, 0, -r * 1.9, r * step, L.body, r * .24);
    for (const x of [.5, -.4]) for (let s = -1; s <= 1; s += 2)
      segment(ctx, r * x, 0, r * (x + step * s * .4), s * r * .95);
    ellipse(ctx, 0, 0, r * 1.05, r * .6, 0, L.body, L.accent);
    if (L.plate) ellipse(ctx, r * .7, 0, r * .55, r * .72, 0, L.accent + "aa", L.accent);
    ellipse(ctx, r * 1.1, 0, r * .55, r * .32, 0, L.body, L.accent);
  },
  worm(ctx, r, L, t) {
    ctx.lineCap = "round";
    for (let k = 4; k >= 0; k--) {
      const x = r * (1 - k * .45), y = Math.sin(t * .3 + k) * r * .25;
      ellipse(ctx, x, y, r * .42, r * (.38 - k * .03), 0, k ? L.body : L.accent, L.accent);
    }
    ellipse(ctx, r * 1.15, Math.sin(t * .3) * r * .25, r * .2, r * .2, 0, "#2a1d1a");
  },
  pale(ctx, r, L, t) {
    ctx.lineCap = "round";
    const sway = Math.sin(t * .25) * .3;
    line(ctx, -r * .5, 0, -r * (L.small ? 1.4 : 2), r * sway, L.body, r * .22);
    ctx.lineWidth = r * .2;
    for (let s = -1; s <= 1; s += 2) {
      segment(ctx, r * .3, 0, r * .8, s * r * .95);
      segment(ctx, -r * .2, 0, -r * .1, s * r);
    }
    ellipse(ctx, 0, 0, r * .85, r * .5, 0, L.body, L.accent);
    ellipse(ctx, r * .95, 0, r * .48, r * .4, 0, L.body, L.accent);
    ellipse(ctx, r * 1.15, 0, r * .14, r * .22, 0, L.accent);
  },
  pod(ctx, r, L, t) {
    const pulse = 1 + Math.sin(t * .15) * .06;
    ellipse(ctx, 0, 0, r * pulse, r * .9 * pulse, 0, L.body, L.accent);
    for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + t * .01; ellipse(ctx, Math.cos(a) * r * .55, Math.sin(a) * r * .5, r * .16, r * .16, 0, L.accent + "cc"); }
  },
  giant(ctx, r, L, t) {
    ctx.lineCap = "round";
    ctx.strokeStyle = L.body; ctx.lineWidth = r * (L.crest ? .26 : .3);
    for (let s = -1; s <= 1; s += 2) {
      if (!L.crest) segment(ctx, 0, 0, r * .8, s * r * 1.15);
      else {
        segment(ctx, r * .2, 0, r * .9, s * r * 1.05);
        segment(ctx, -r * .4, 0, -r * .2, s * r * 1.1);
      }
    }
    ctx.lineWidth = r * .3;
    segment(ctx, -r * .6, 0, -r * 1.9, Math.sin(t * .18) * r * .3);
    ellipse(ctx, 0, 0, r * 1.05, r * .75, 0, L.body, L.accent);
    if (L.crest) { ellipse(ctx, r * 1.1, 0, r * .7, r * .9, 0, L.body, L.accent); ellipse(ctx, r * .95, 0, r * .35, r * .6, 0, L.accent + "55"); }
    else ellipse(ctx, r * 1.05, 0, r * .55, r * .5, 0, L.body, L.accent);
  },
  tentacle(ctx, r, L, t) {
    ctx.lineCap = "round";
    ctx.strokeStyle = L.accent; ctx.lineWidth = r * .18;
    for (let k = 0; k < 6; k++) {
      const a = k * TAU / 6 + Math.sin(t * .1 + k) * .25;
      segment(ctx, 0, 0, Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
    }
    ellipse(ctx, 0, 0, r * .8, r * .8, 0, L.body, L.accent);
  },
  humanoid(ctx, r, L, t) {
    ctx.lineCap = "round";
    const step = Math.sin(t * .3) * .3;
    ctx.strokeStyle = L.body; ctx.lineWidth = r * .28;
    for (let s = -1; s <= 1; s += 2) segment(ctx, -r * .1, s * r * .3, -r * (.1 - step * s), s * r * .55); // jambes vues de dessus
    ellipse(ctx, 0, 0, r * .55, r * .8, 0, L.body, L.accent);                               // épaules
    if (!L.half) line(ctx, r * .2, r * .45, r * 1.15, r * .35, "#202326", r * .22);            // arme / bras
    ellipse(ctx, r * .15, 0, r * .36, r * .36, 0, L.twisted ? L.accent : L.body, L.accent);  // tête
    if (L.synth) ellipse(ctx, r * .15, 0, r * .18, r * .18, 0, L.accent);                      // marque synthétique : regard clair
    if (L.half) ellipse(ctx, -r * .4, 0, r * .3, r * .7, 0, "#7a8a5a66");                     // torse arraché, fluide blanc
  }
};

function look(type) { return ROSTER_BY_ID[type]?.look ?? null; }

// Ennemi de la franchise. `target` sert à l'orientation, `tick` à l'animation.
const NO_OVERRIDES = Object.freeze({});
export function drawFranchiseEnemy(ctx, e, target, tick, options = NO_OVERRIDES) {
  const L = options.look ?? look(e.type);
  if (!L) return false;
  const r = options.radius ?? e.r;
  const a = e.rTicks > 0 ? e.rAngle : Math.atan2(target.y - e.y, target.x - e.x);
  ctx.save();
  ellipse(ctx, e.x, e.y + r * .35, r * 1.3, r * .5, 0, "#040b0d66");
  const creatureId = options.creatureId ?? filmCreatureForType(e.type);
  const frames = options.frames ?? (creatureId && loadFilmCreature(creatureId));
  const spriteId = options.spriteId ?? e.type;
  const projection = options.projection ?? contextProjection(ctx);
  const individual = () => drawIndividualSprite(ctx,spriteId,{x:e.x,y:e.y,radius:r,heading:a,projection,marche:pasDeMarche(e,e.x,e.y,r*1.6)}); // v1.71 : marche procédurale
  const film = () => frames && drawUpright(ctx,e.x,e.y,() => {
    const o = {width:r*7,heading:a,reduced:refreshFieldSettings()};
    const ok = drawFilmCreature(ctx,e,tick,frames,creatureId,o);
    if (ok) fondreFilmCreature(ctx,e,tick,frames,creatureId,o); // v1.71 : pose intermédiaire calculée
    return ok;
  });
  // Keep the historical topdown cycles ahead of their static registry previews.
  // Explicit film frames still take priority. Oblique views never reuse a dorsal cycle.
  const reused = () => projection === "topdown" && drawReusedFranchiseSprite(ctx,spriteId,e,tick,a,r);
  const painted = options.frames ? film() || reused() : reused() || individual() || film();
  const t = tick + (e.id ?? 0) * 7;
  // v1.76 : en trois quarts, corps dressé, pieds sur l'ombre, tourné du côté de la cible.
  const debout = !painted && projection === "three-quarter" && drawUpright(ctx, e.x, e.y, () => {
    ctx.save(); ctx.translate(e.x, e.y + r * .5);
    const ok = dessinerAnatomieDebout(ctx, spriteId, r, t, Math.cos(a) < 0 ? -1 : 1);
    ctx.restore(); return ok;
  });
  if (!painted && !debout) {
    ctx.translate(e.x, e.y); ctx.rotate(a); ctx.lineWidth = 1.5;
    if (!dessinerAnatomie(ctx, spriteId, r, t)) (SHAPES[L.shape] ?? CASTE_SHAPES[L.shape] ?? SHAPES.xeno)(ctx, r, L, t);
  }
  ctx.restore();
  // Télégraphie : bond, charge ou tir (rWindup) ; ligne et anneau lisibles avant l'impact.
  // V157 : le cadrage du technicien caméra n'annonce pas un tir et ne produit aucun flash.
  if (e.rWindup > 0 && !rosterUsesCamera(e.type)) {
    ctx.save(); ctx.strokeStyle = e.archetype === "ranged" ? "#e8c35a" : "#ff9a6a"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.rAngle) * 170, e.y + Math.sin(e.rAngle) * 170); ctx.stroke();
    ctx.restore();
  }
  if (e.archetype === "exploder" || e.archetype === "pod") ellipse(ctx, e.x, e.y, r + 3 + Math.sin(tick * .3) * 2, r + 3 + Math.sin(tick * .3) * 2, 0, null, "#d9e06a");
  if (e.guard) { ctx.save(); ctx.strokeStyle = "#c9d3da"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, r + 4, a - .55, a + .55); ctx.stroke(); ctx.restore(); }
  // Named final leaders use their own roster HP. The meter is drawn after the
  // body's transform has been restored, upright in either mission projection.
  const maximum = e.finalElite === true ? ROSTER_BY_ID[e.type]?.hp : null;
  if (maximum > 0) {
    ctx.save(); ctx.lineWidth = 2;
    ellipse(ctx,e.x,e.y,r*1.6,r*1.6,0,null,"#c57c78");
    drawUpright(ctx,e.x,e.y,() => {
      ctx.fillStyle = "#24191c"; ctx.fillRect(e.x-24,e.y-r*2.2,48,4);
      ctx.fillStyle = "#c57c78"; ctx.fillRect(e.x-24,e.y-r*2.2,48*Math.min(1,Math.max(0,e.hp/maximum)),4);
    });
    ctx.restore();
  }
  return true;
}

// Élite d'une Survie de film : silhouette du boss (`skin`) agrandie à son rayon, liseré rouge.
export function drawFranchiseElite(ctx, e, target, tick) {
  const L = look(e.skin);
  if (!L) return false;
  drawFranchiseEnemy(ctx, e, target, tick, {look: L, radius: e.r * 1.15, creatureId:filmCreatureForType(e.skin),spriteId:e.skin});
  ellipse(ctx, e.x, e.y, e.r * 1.6, e.r * 1.6, 0, null, e.enraged ? "#ff5a4a" : "#c57c78");
  return true;
}
