// v1.43 — Présentation BLOCKOUT des événements de vague et des ordres de la Compagnie.
// Formes géométriques et texte seulement : aucun dessin de personnage, de créature ou de décor.
// Le moteur (survie-evenements-v143.mjs, survie-ordres-v143.mjs) ne dépend pas de ce module.
import {VAGUES_V143, CAPS_V143, capAngle, vagueAnnoncee} from "./survie-evenements-v143.mjs";
import {ORDRES_V143, ordreDef, ordreChoisir, ordresAcceptes} from "./survie-ordres-v143.mjs";

// Repère monde (même repère que les alertes de conduit).
export function dessinerVaguesV143(ctx, s) {
  const e = vagueAnnoncee(s);
  if (!e) return;
  const p = s.p, reste = Math.max(0, Math.ceil((e.at - s.tick) / 60)), pouls = .5 + .5 * Math.sin(s.tick * .3), a = capAngle(e.cap);
  const muet = !!s.rules?.directives?.includes("silence");
  ctx.save();
  ctx.lineWidth = 3; ctx.font = "bold 13px monospace"; ctx.textAlign = "center";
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
    ctx.fillStyle = "#7ee787"; ctx.fillText("BRÈCHE " + CAPS_V143[e.cap].toUpperCase(), p.x + Math.cos(a) * (r + 22), p.y + Math.sin(a) * (r + 22));
    plaque(ctx, "ENCERCLEMENT " + reste + " s", p.x, p.y - LIBELLE_VAGUE.haut, "#ffcf7a");
  } else {
    const d = VAGUES_V143.ruee.distances[0], l = VAGUES_V143.ruee.largeur / 2, ux = Math.cos(a), uy = Math.sin(a), cx = p.x + ux * d, cy = p.y + uy * d;
    ctx.strokeStyle = "rgba(255,120,90," + (.4 + .5 * pouls) + ")"; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(cx - uy * l, cy + ux * l); ctx.lineTo(cx + uy * l, cy - ux * l); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = "rgba(255,120,90,.85)";
    for (const t of [-.5, 0, .5]) {
      const bx = p.x + ux * (d - 40) - uy * l * t, by = p.y + uy * (d - 40) + ux * l * t;
      ctx.beginPath(); ctx.moveTo(bx - ux * 22, by - uy * 22); ctx.lineTo(bx - uy * 9, by + ux * 9); ctx.lineTo(bx + uy * 9, by - ux * 9); ctx.closePath(); ctx.fill();
    }
    plaque(ctx, "RUÉE " + CAPS_V143[e.cap].toUpperCase() + " " + reste + " s", p.x, p.y - LIBELLE_VAGUE.haut, "#ffb09a");
  }
  ctx.restore();
}

// v1.44 (défaut D3) : le libellé d'une vague est écrit sur une plaque sombre, au-dessus du joueur, pour rester
// lisible sur la foule. BLOCKOUT ; position PROVISOIRE.
export const LIBELLE_VAGUE = Object.freeze({haut: 58, marge: 7, hauteur: 20});
function plaque(ctx, texte, x, y, couleur) {
  const w = ctx.measureText(texte).width + 2 * LIBELLE_VAGUE.marge, h = LIBELLE_VAGUE.hauteur;
  ctx.fillStyle = "rgba(8,12,14,.86)"; ctx.fillRect(x - w / 2, y - h + 5, w, h);
  ctx.fillStyle = couleur; ctx.fillText(texte, x, y);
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
