// v1.43 — Présentation BLOCKOUT des événements de vague et des ordres de la Compagnie.
// Formes géométriques et texte seulement : aucun dessin de personnage, de créature ou de décor.
// Le moteur (survie-evenements-v143.mjs, survie-ordres-v143.mjs) ne dépend pas de ce module.
import {VAGUES_V143, CAPS_V143, capAngle, vagueAnnoncee} from "./survie-evenements-v143.mjs";
import {ORDRES_V143, ordreDef, ordreChoisir, ordresAcceptes} from "./survie-ordres-v143.mjs";

// Repère monde (même repère que les alertes de conduit). Dessiné AVANT les ennemis : seul le marquage au sol
// (anneau, brèche, ligne d'arrivée) y figure. Libellés et flèches passent dans dessinerVaguesEcranV143.
export function dessinerVaguesV143(ctx, s) {
  const e = vagueAnnoncee(s);
  if (!e) return;
  const p = s.p, pouls = .5 + .5 * Math.sin(s.tick * .3), a = capAngle(e.cap);
  const muet = !!s.rules?.directives?.includes("silence");
  ctx.save();
  ctx.lineWidth = 3;
  if (muet) {
    // Silence radio : pas de détecteur, donc ni type ni direction.
    ctx.strokeStyle = "rgba(255,176,64," + (.25 + .35 * pouls) + ")"; ctx.setLineDash([4, 14]);
    ctx.beginPath(); ctx.arc(p.x, p.y, 70, 0, Math.PI * 2); ctx.stroke();
  } else if (e.type === "encerclement") {
    const r = VAGUES_V143.encerclement.rayons[0], demi = VAGUES_V143.encerclement.breche * Math.PI / 360;
    ctx.strokeStyle = "rgba(255,176,64," + (.35 + .45 * pouls) + ")"; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, a + demi, a - demi + Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(126,231,135,.9)"; ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, a - demi, a + demi); ctx.stroke();
  } else {
    const d = VAGUES_V143.ruee.distances[0], l = VAGUES_V143.ruee.largeur / 2, ux = Math.cos(a), uy = Math.sin(a), cx = p.x + ux * d, cy = p.y + uy * d;
    ctx.strokeStyle = "rgba(255,120,90," + (.4 + .5 * pouls) + ")"; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(cx - uy * l, cy + ux * l); ctx.lineTo(cx + uy * l, cy - ux * l); ctx.stroke();
  }
  ctx.restore();
}

// v1.44 (défaut D3) : libellés et flèches d'une vague annoncée, en pixels d'écran, dessinés APRÈS les ennemis
// (appel greffé sur dessinerTerrainEcran, passe d'écran). Jamais dans une zone du HUD ni sur le journal.
// BLOCKOUT ; positions PROVISOIRES.
export const LIBELLE_VAGUE = Object.freeze({haut: 58, marge: 7, hauteur: 20});
// Zones réservées, en pixels d'écran (mêmes valeurs que les libellés du plan, prototype/quartiers-art-v144.mjs) :
// HUD haut gauche, HUD haut droit, bande basse (journal et barre d'aptitudes).
// `ecart` (décision 72, provisoire) : marge laissée entre une plaque de vague et une plaque déjà dessinée (plaque de quartier).
export const ZONES_VAGUE = Object.freeze({gauche: Object.freeze([470, 160]), droite: Object.freeze([150, 145]), bas: 120, bord: 6, ecart: 10});
// Deux rectangles {x, y, w, h} se touchent-ils, marge comprise ?
export const rectsProches = (a, b, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
export function rectSousZones(x, y, w, h, W, H) {
  const [gw, gh] = ZONES_VAGUE.gauche, [dw, dh] = ZONES_VAGUE.droite;
  return (x < gw && y < gh) || (x + w > W - dw && y < dh) || y + h > H - ZONES_VAGUE.bas || x < 0 || y < 0 || x + w > W;
}
// Rectangle (coin haut gauche) d'une plaque de largeur w et hauteur h centrée sur (cx, cy), ramenée hors des zones.
// Décision 72 : `evite` liste des rectangles déjà dessinés à l'écran (la plaque de quartier) ; la plaque en est
// écartée de ZONES_VAGUE.ecart, en dessous (ou au-dessus si la place manque), puis ramenée hors du HUD.
export function placerPlaqueVague(cx, cy, w, h, W, H, evite = []) {
  const b = ZONES_VAGUE.bord, [gw, gh] = ZONES_VAGUE.gauche, [dw, dh] = ZONES_VAGUE.droite, bas = H - ZONES_VAGUE.bas;
  let x = Math.max(b, Math.min(W - b - w, cx - w / 2)), y = Math.max(b, Math.min(bas - b - h, cy - h / 2));
  const horsHud = () => {
    if (x < gw && y < gh) { if (gh + b + h <= bas) y = gh + b; else x = gw + b; }
    if (x + w > W - dw && y < dh) { if (dh + b + h <= bas) y = Math.max(y, dh + b); else x = W - dw - b - w; }
  };
  horsHud();
  for (const z of evite) {
    if (!z || !rectsProches({x, y, w, h}, z, ZONES_VAGUE.ecart)) continue;
    const dessous = z.y + z.h + ZONES_VAGUE.ecart, dessus = z.y - ZONES_VAGUE.ecart - h;
    y = dessous + h <= bas - b || dessus < b ? dessous : dessus;
    horsHud();
  }
  return {x: Math.round(x), y: Math.round(y), w, h};
}
// Décision 72 : centre d'une flèche de ruée (boîte de côté `cote`), ramené au bord de la zone libre au lieu d'être
// omis ; jamais sur le HUD, le journal ni une plaque déjà dessinée. L'orientation ne change pas.
export function placerFlecheVague(bx, by, cote, W, H, evite = []) {
  const r = placerPlaqueVague(bx, by, cote, cote, W, H, evite);
  return {x: r.x + cote / 2, y: r.y + cote / 2};
}
function plaque(ctx, texte, cx, cy, couleur, W, H, evite) {
  const w = Math.ceil(ctx.measureText?.(texte)?.width ?? texte.length * 8) + 2 * LIBELLE_VAGUE.marge, h = LIBELLE_VAGUE.hauteur;
  const r = placerPlaqueVague(cx, cy, w, h, W, H, evite);
  ctx.fillStyle = "rgba(8,12,14,.9)"; ctx.fillRect(r.x, r.y, w, h);
  ctx.strokeStyle = couleur; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.strokeRect(r.x + .5, r.y + .5, w - 1, h - 1);
  ctx.fillStyle = couleur; ctx.textBaseline = "middle"; ctx.fillText(texte, r.x + w / 2, r.y + h / 2 + 1);
  return r;
}
// `plaqueQuartier` : rectangle rendu par dessinerPlaqueQuartier (ou null) ; plaques et flèches s'en écartent.
export function dessinerVaguesEcranV143(ctx, s, ox, oy, W, H, plaqueQuartier = null, verticalScale = 1) {
  const e = vagueAnnoncee(s);
  if (!e || !s.p) return null;
  const px = s.p.x - ox, py = (s.p.y - oy)*verticalScale, reste = Math.max(0, Math.ceil((e.at - s.tick) / 60)), a = capAngle(e.cap);
  const muet = !!s.rules?.directives?.includes("silence"), dessins = [], evite = plaqueQuartier ? [plaqueQuartier] : [];
  ctx.save();
  ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
  if (muet) {
    // Silence radio : ni type ni direction, comme avant v1.44 (aucun libellé).
  } else if (e.type === "encerclement") {
    const r = VAGUES_V143.encerclement.rayons[0];
    dessins.push(plaque(ctx, "BRÈCHE " + CAPS_V143[e.cap].toUpperCase(), px + Math.cos(a) * (r + 22), py + Math.sin(a) * (r + 22)*verticalScale, "#7ee787", W, H, evite));
    dessins.push(plaque(ctx, "ENCERCLEMENT " + reste + " s", px, py - LIBELLE_VAGUE.haut, "#ffcf7a", W, H, evite));
  } else {
    const d = VAGUES_V143.ruee.distances[0], l = VAGUES_V143.ruee.largeur / 2, ux = Math.cos(a), uy = Math.sin(a);
    const screenAngle=Math.atan2(uy*verticalScale,ux),sx=verticalScale===1?ux:Math.cos(screenAngle),sy=verticalScale===1?uy:Math.sin(screenAngle);
    ctx.fillStyle = "rgba(255,120,90,.9)"; ctx.strokeStyle = "rgba(8,12,14,.9)"; ctx.lineWidth = 2;
    for (const t of [-.5, 0, .5]) {
      // Décision 72 : une flèche qui toucherait le HUD ou le journal est ramenée au bord de la zone libre (plus omise).
      const {x: bx, y: by} = placerFlecheVague(px + ux * (d - 40) - uy * l * t, py + (uy * (d - 40) + ux * l * t)*verticalScale, 48, W, H, evite);
      dessins.push({fleche: true, x: bx - 24, y: by - 24, w: 48, h: 48});
      ctx.beginPath(); ctx.moveTo(bx - sx * 22, by - sy * 22); ctx.lineTo(bx - sy * 9, by + sx * 9); ctx.lineTo(bx + sy * 9, by - sx * 9); ctx.closePath(); ctx.stroke(); ctx.fill();
    }
    dessins.push(plaque(ctx, "RUÉE " + CAPS_V143[e.cap].toUpperCase() + " " + reste + " s", px, py - LIBELLE_VAGUE.haut, "#ffb09a", W, H, evite));
  }
  ctx.restore();
  return dessins;
}
let dialogue = null, cle = "", partie = null;
function creer() {
  dialogue = document.createElement("dialog");
  dialogue.className = "rank-panel"; dialogue.id = "ordres-v143"; dialogue.setAttribute("aria-labelledby", "ordres-v143-titre");
  dialogue.innerHTML = '<div class="rank-heading"><div><small>Relais · Compagnie</small><h2 id="ordres-v143-titre"></h2><p id="ordres-v143-note"></p></div></div><div id="ordres-v143-choix" style="display:grid;gap:9px"></div>';
  dialogue.addEventListener("cancel", e => e.preventDefault());
  dialogue.addEventListener("keydown", e => {
    e.stopPropagation();
    const boutons = [...dialogue.querySelectorAll("button")], k = e.key.toLowerCase();
    const cible = toucheOrdre(k) ? boutons.filter(b => b.dataset.ordre !== "")[Number(k) - 1] : k === "x" ? boutons.find(b => b.dataset.ordre === "") : null;
    if (cible && !e.repeat) { e.preventDefault(); cible.click(); }
  });
  document.body.append(dialogue);
}
// v1.44 (défaut D9) : le refus se fait à la touche X ; il n'est ni numéroté ni choisi par un chiffre.
export const RANG_REFUS = "X";
export const toucheOrdre = k => /^[1-9]$/.test(k);
export const libelleBouton = (rang, texte) => rang + " · " + texte;
function bouton(texte, sousTexte, id, rang) {
  const b = document.createElement("button");
  b.type = "button"; b.dataset.ordre = id ?? ""; b.style.textAlign = "left";
  const fort = document.createElement("strong"); fort.textContent = libelleBouton(rang, texte);
  const detail = document.createElement("span"); detail.textContent = sousTexte; detail.style.display = "block";
  b.append(fort, detail);
  b.onclick = () => { if (partie) ordreChoisir(partie, id); };
  return b;
}
// Appelé à chaque image par la vue : ouvre, tient à jour ou ferme le panneau de l'ordre en attente.
// Ordres en vigueur, affichés en permanence dans le HUD (liste courte). Texte seul, sans effet de jeu.
export const ORDRES_HUD_MAX = 4;
export function lignesOrdresEnVigueur(s, max = ORDRES_HUD_MAX) {
  const defs = ordresAcceptes(s).map(ordreDef).filter(Boolean);
  const lignes = defs.slice(0, max).map(d => d.label + " · " + d.avantage + " · " + d.cout);
  if (defs.length > max) lignes.push("+ " + (defs.length - max) + " autre(s) : voir le journal");
  return lignes;
}
let bandeau = null, cleBandeau = "";
function bandeauOrdres(s) {
  const lignes = s.state === "dead" || s.state === "won" ? [] : lignesOrdresEnVigueur(s), signature = lignes.join("|");
  if (signature === cleBandeau) return;
  cleBandeau = signature;
  if (!bandeau) {
    if (!lignes.length) return;
    bandeau = document.createElement("aside");
    bandeau.id = "ordres-v143-vigueur"; bandeau.setAttribute("aria-label", "Ordres de la Compagnie en vigueur");
    bandeau.style.cssText = "position:fixed;right:12px;top:76px;z-index:5;max-width:300px;padding:6px 10px;background:rgba(11,16,19,.82);border:1px solid #6d5a2c;color:#e9dcb8;font:11px/1.45 monospace;pointer-events:none";
    document.body.append(bandeau);
  }
  bandeau.hidden = !lignes.length;
  // Sous le détecteur de mouvements (#motion-display, en haut à droite) : il ne le recouvre jamais.
  const radar = document.getElementById("motion-display")?.getBoundingClientRect?.();
  bandeau.style.top = (radar && radar.height > 0 ? Math.ceil(radar.bottom) + 8 : 76) + "px";
  const titre = document.createElement("strong"); titre.textContent = "ORDRES EN VIGUEUR (" + ordresAcceptes(s).length + ")";
  const liste = document.createElement("ul"); liste.style.cssText = "margin:4px 0 0;padding:0 0 0 14px";
  liste.append(...lignes.map(t => { const li = document.createElement("li"); li.textContent = t; return li; }));
  bandeau.replaceChildren(titre, liste);
}
export function panneauOrdresV143(s) {
  bandeauOrdres(s);
  const offre = s.v143?.ordres.offre, ouvert = !!offre && s.state === "run" && !s.paused;
  const signature = ouvert ? s.seed + ":" + s.v143.ordres.prochain + ":" + offre.ids.join() : "";
  partie = s;
  if (signature === cle) return;
  cle = signature;
  if (!ouvert) { if (dialogue?.open) dialogue.close(); return; }
  if (!dialogue) creer();
  const impose = offre.regime === "impose", sanction = offre.regime === "sanction";
  dialogue.querySelector("#ordres-v143-titre").textContent = impose ? "Ordre imposé" : "Ordre spécial · réponse attendue";
  const enVigueur = ordresAcceptes(s).map(id => ordreDef(id).label);
  dialogue.querySelector("#ordres-v143-note").textContent =
    (impose ? "Exécution sans délai. Aucune réponse n'est attendue."
      : sanction ? "Tout refus est consigné : −" + Math.round((1 - ORDRES_V143.sanctionCredits) * 100) + " % de crédits en fin de partie."
      : "Refus admis sans conséquence.")
    + (enVigueur.length ? " En vigueur : " + enVigueur.join(", ") + "." : "") + " Valeurs provisoires.";
  const choix = dialogue.querySelector("#ordres-v143-choix");
  choix.replaceChildren(...offre.ids.map((id, i) => {
    const d = ordreDef(id);
    return bouton(d.label + (impose ? " — accuser réception" : ""), "Avantage : " + d.avantage + " · Coût : " + d.cout + " — " + d.texte, id, i + 1);
  }));
  if (!impose) choix.append(bouton(sanction ? "Refuser — refus consigné" : "Refuser", sanction ? "Sanction : retenue sur les crédits." : "Aucun effet.", null, RANG_REFUS));
  if (!dialogue.open) dialogue.showModal();
  choix.firstElementChild?.focus({preventScroll: true});
}
