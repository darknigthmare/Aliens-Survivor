// Rendu Canvas procédural des secteurs de Survie par film (prototype v1.26, BL-COH-35).
// PROTOTYPE : palette, motif de sol et accessoires dessinés à la main en code ; aucune image, aucune
// reproduction de plan de décor. Les couches de jeu du bloc fixe (zones inondées, conduits, sas,
// relais, extraction) restent dessinées par les modules habituels pour garder la lisibilité.
import {texturesDuFilm, dessinerTexture} from "./textures-v170.mjs";
import {FILM_SECTORS,planOfSector} from "./film-sectors.mjs";

const TILE = 32;

const definitions=new WeakMap();
export function filmSectorDef(missionId,sector) {
  const legacy=FILM_SECTORS[missionId];
  if(!legacy)return null;
  const plan=planOfSector(missionId,sector);
  if(!plan.site)return legacy;
  if(!definitions.has(plan))definitions.set(plan,Object.freeze({...legacy,site:plan.site,modules:plan.modules,props:plan.site.props}));
  return definitions.get(plan);
}

const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

export function drawFilmTile(ctx, grid, cols, x, y, def) {
  const P = def.palette, px = x * TILE, py = y * TILE, floor = grid[y * cols + x], h = hash(x, y);
  const tx = texturesDuFilm(def); // v1.70 : texture générée si prête (Nostromo, Fiorina), sinon dessin procédural
  if (tx && dessinerTexture(ctx, floor ? tx.sol : tx.mur, px, py, floor ? tx.voile : .4)) return;
  if (!floor) {
    ctx.fillStyle = P.wall; ctx.fillRect(px, py, TILE, TILE);
    // Arête lisible quand la roche touche le sol.
    ctx.fillStyle = P.edge;
    if (grid[(y + 1) * cols + x] && y + 1 < grid.length / cols) ctx.fillRect(px, py + TILE - 3, TILE, 3);
    if (x + 1 < cols && grid[y * cols + x + 1]) ctx.fillRect(px + TILE - 2, py, 2, TILE);
    if (x > 0 && grid[y * cols + x - 1]) ctx.fillRect(px, py, 2, TILE);
    return;
  }
  ctx.fillStyle = h % 5 ? P.floor : P.floor2; ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = P.wall + "aa"; ctx.lineWidth = 1;
  switch (P.pattern) {
    case "grating":
      for (let k = 6; k < TILE; k += 7) { ctx.beginPath(); ctx.moveTo(px + k, py + 2); ctx.lineTo(px + k, py + TILE - 2); ctx.stroke(); }
      break;
    case "plates":
      ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
      ctx.fillStyle = P.edge + "66"; for (const [a, b] of [[4, 4], [TILE - 6, 4], [4, TILE - 6], [TILE - 6, TILE - 6]]) ctx.fillRect(px + a, py + b, 2, 2);
      break;
    case "tiles":
      ctx.strokeRect(px + .5, py + .5, TILE / 2, TILE / 2); ctx.strokeRect(px + TILE / 2 + .5, py + TILE / 2 + .5, TILE / 2 - 1, TILE / 2 - 1);
      break;
    case "organic":
      ctx.strokeStyle = P.edge + "55"; ctx.beginPath();
      ctx.arc(px + (h % 23) + 4, py + ((h >> 5) % 23) + 4, 6 + (h % 7), 0, Math.PI * 1.3); ctx.stroke();
      break;
    case "stone":
      ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
      if (h % 3 === 0) { ctx.beginPath(); ctx.moveTo(px + 4, py + (h % 20) + 6); ctx.lineTo(px + TILE - 4, py + ((h >> 4) % 20) + 6); ctx.stroke(); }
      break;
  }
}

function prop(ctx, kind, tx, ty, P, tick) {
  const x = (tx + .5) * TILE, y = (ty + .5) * TILE;
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 2;
  const box = (w, h, fill, stroke = P.edge) => { ctx.fillStyle = fill; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = stroke; ctx.strokeRect(-w / 2, -h / 2, w, h); };
  const disc = (r, fill, stroke) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
  switch (kind) {
    case "console": box(28, 14, "#1b2226"); ctx.fillStyle = P.accent; ctx.fillRect(-10, -4, 6 + (tick >> 4) % 8, 3); break;
    case "pipes": for (let k = -1; k <= 1; k++) { ctx.fillStyle = k ? P.edge : P.accent + "aa"; ctx.fillRect(-4 + k * 8, -40, 5, 80); } break;
    case "light": { const a = .25 + .15 * Math.sin(tick * .05); ctx.fillStyle = P.accent + Math.round(a * 255).toString(16).padStart(2, "0"); disc(30); disc(5, P.accent); break; }
    case "table": box(40, 20, "#3a3a33"); break;
    case "reactor": disc(34, "#1c1a14", P.edge); disc(18, P.accent + "55", P.accent); break;
    case "steam": ctx.fillStyle = "#c9d0d455"; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(Math.sin(tick * .03 + k) * 6, -k * 9 - (tick % 30) * .3, 6 + k * 2, 0, Math.PI * 2); ctx.fill(); } break;
    case "pod": ctx.beginPath(); ctx.ellipse(0, 0, 10, 20, 0, 0, Math.PI * 2); ctx.fillStyle = "#2a3236"; ctx.fill(); ctx.strokeStyle = P.accent; ctx.stroke(); break;
    case "furnace": box(44, 30, "#2a1a10"); ctx.fillStyle = `rgba(255,${120 + (tick >> 2) % 60},40,.8)`; ctx.fillRect(-14, -6, 28, 10); break;
    case "lead": ctx.fillStyle = "#ff7a2a88"; ctx.beginPath(); ctx.ellipse(0, 0, 40, 18, 0, 0, Math.PI * 2); ctx.fill(); break;
    case "barrel": disc(9, "#4a3b22", P.edge); break;
    case "cell": ctx.strokeStyle = P.edge; for (let k = -12; k <= 12; k += 6) { ctx.beginPath(); ctx.moveTo(k, -14); ctx.lineTo(k, 14); ctx.stroke(); } break;
    case "tank": box(18, 30, "#163038", P.accent); ctx.fillStyle = P.accent + "55"; ctx.fillRect(-7, -12, 14, 24); break;
    case "water": ctx.fillStyle = "#2f6f8a66"; ctx.fillRect(-90, -50, 180, 100); break;
    case "hoop": disc(10, null, P.accent); break;
    case "urn": ctx.beginPath(); ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2); ctx.fillStyle = "#3a4440"; ctx.fill(); ctx.strokeStyle = P.accent; ctx.stroke(); break;
    case "head": ctx.beginPath(); ctx.ellipse(0, 0, 30, 22, 0, 0, Math.PI * 2); ctx.fillStyle = "#4b5652"; ctx.fill(); ctx.strokeStyle = P.edge; ctx.stroke(); break;
    case "orrery": for (let k = 1; k <= 3; k++) disc(k * 14, null, P.accent + "88"); ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(Math.cos(tick * .02) * 28, Math.sin(tick * .02) * 28, 4, 0, Math.PI * 2); ctx.fill(); break;
    case "statue": box(22, 22, "#5a5d52"); disc(7, "#6b6e62"); break;
    case "wheat": ctx.strokeStyle = "#b9a35a88"; for (let k = -16; k <= 16; k += 4) { ctx.beginPath(); ctx.moveTo(k, 14); ctx.lineTo(k + Math.sin(tick * .04 + k) * 4, -14); ctx.stroke(); } break;
  }
  ctx.restore();
}

export function drawFilmSector(ctx, def, sector, tick, labels = true) {
  ctx.save();
  for (const [kind, x, y] of def.props) prop(ctx, kind, x, y, def.palette, tick);
  for (const id of sector?.modules ?? []) for (const [kind, x, y] of def.modules[id]?.props ?? []) prop(ctx, kind, x, y, def.palette, tick);
  if (labels) {
    ctx.font = "13px monospace"; ctx.fillStyle = def.palette.label;
    for (const id of sector?.modules ?? []) { const m = def.modules[id]; if (m?.room) ctx.fillText(m.label, m.room[0] * TILE + 10, m.room[1] * TILE + 20); }
    ctx.fillStyle = def.palette.accent; ctx.font = "11px monospace";
    const [x,y]=def.site?.rooms[0]??[2,13];
    ctx.fillText(def.place.toUpperCase() + " — AGENCEMENT ORIGINAL · PROTOTYPE", x * TILE + 10, y * TILE + 36);
  }
  ctx.restore();
}

// Every footprint comes from the same revisioned scene as collisions and enemy behaviours.
// Texture reuse is functional prototype dressing, not a reconstruction of any film set.
export function drawFilmFixtures(ctx,site,sprites,structures) {
  ctx.save();
  for(const [zones,tint] of [[site.flood,"#315b7077"],[site.coolant,"#a8c4ce38"],[site.heat,"#9f583f77"]]) {
    ctx.fillStyle=tint;
    for(const z of zones)ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);
  }
  for(const z of site.freight) {
    const image=sprites.freight_stack;
    if(image.complete&&image.naturalWidth)ctx.drawImage(image,z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);
    else {ctx.fillStyle="#48545f";ctx.fillRect(z.x*TILE,z.y*TILE,z.w*TILE,z.h*TILE);}
  }
  const fixture=(image,p,w,h)=>{
    if(image.complete&&image.naturalWidth)ctx.drawImage(image,p.x-w/2,p.y-h/2,w,h);
    else {ctx.strokeStyle="#9bada4";ctx.strokeRect(p.x-w/2,p.y-h/2,w,h);}
  };
  for(const p of site.vents)fixture(sprites.vent_grille,p,24,14);
  for(const p of site.tunnels)fixture(structures.tunnel,p,29,28);
  for(const p of site.scaffolds)fixture(structures.scaffold,p,34,26);
  fixture(structures.hatch,site.hatch,39,31);
  for(const rail of site.rails) {
    ctx.strokeStyle="#7e8987";ctx.lineWidth=3;
    const dx=rail.to.x-rail.from.x,dy=rail.to.y-rail.from.y,l=Math.hypot(dx,dy),ox=dy/l*5,oy=-dx/l*5;
    for(const sign of [-1,1]){ctx.beginPath();ctx.moveTo(rail.from.x+ox*sign,rail.from.y+oy*sign);ctx.lineTo(rail.to.x+ox*sign,rail.to.y+oy*sign);ctx.stroke();}
  }
  ctx.restore();
}
