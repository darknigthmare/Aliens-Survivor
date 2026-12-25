import {CHAPTERS,FREE_CHAPTERS,missionAccess,worldAccess,isLegacyAccess} from "./progression.mjs";
// Panneau « Dossier du Marine » : crédits, réquisitions permanentes, déblocages (bible 22, prototype v1.23).
import {dossierSheet} from "./dossier-sheets.mjs";
import {ficheV143ParDossier, repertoireV143} from "./dossier-fiches-v143.mjs";
const CANON_NAMES = {canon_film: "film", licensed_game: "jeu licencié", extended: "univers étendu", ori: "création originale"};
import {REQUISITIONS,UNLOCKS,rankCost,canBuy,buyRequisition,refundRequisition,refundAll,metaPower,runMeta,isUnlocked,totalSpent} from "./meta.mjs";
import {DIRECTIVES,MAX_DIRECTIVES,MAX_ALERT,ALERT,dailyDate,DAILY_MISSIONS} from "./rules.mjs";
import {WEAPON_DEFS,PASSIVE_LABELS} from "./core.mjs";

function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function renderMetaPanel(root, profile, onChange, actions = {}) {
  if (!root) return;
  root.replaceChildren();
  const power = metaPower(runMeta(profile, "mission_survival"));
  root.append(el("p", `Crédits de réquisition : ${profile.credits.toLocaleString("fr-FR")} · dépensés : ${totalSpent(profile).toLocaleString("fr-FR")} · parties : ${profile.runs} · meilleur score : ${profile.bestScore.toLocaleString("fr-FR")}`, {class: "meta-summary"}));
  root.append(el("p", `Puissance effective : +${Math.round((power - 1) * 100)} % (plafond +35 %). S'applique en Survie et en Extraction uniquement.`, {class: "meta-note"}));

  const table = el("table", undefined, {class: "meta-table"});
  const head = el("tr");
  for (const h of ["Réquisition", "Rang", "Effet", "Prochain rang", ""]) head.append(el("th", h, {scope: "col"}));
  table.append(head);
  for (const r of REQUISITIONS) {
    const rank = profile.ranks[r.id];
    const row = el("tr");
    row.append(el("th", r.label, {scope: "row"}), el("td", `${rank} / ${r.ranks}`), el("td", rank ? r.effect(rank) : "—"),
      el("td", rank < r.ranks ? `${r.effect(rank + 1)} · ${rankCost(r.id, rank + 1)} cr.` : "Maximum"));
    const actions = el("td");
    const buy = el("button", "Acheter", {type: "button"});
    buy.disabled = !canBuy(profile, r.id);
    buy.onclick = () => { if (buyRequisition(profile, r.id)) onChange(); };
    const refund = el("button", "Rembourser", {type: "button"});
    refund.disabled = rank === 0;
    refund.onclick = () => { if (refundRequisition(profile, r.id)) onChange(); };
    actions.append(buy, refund);
    row.append(actions);
    table.append(row);
  }
  const tableRegion=el("div",undefined,{class:"meta-table-scroll",role:"region","aria-label":"Tableau des réquisitions permanentes",tabindex:"0"});
  tableRegion.append(table);root.append(tableRegion);
  const all = el("button", "Tout rembourser", {type: "button"});
  all.disabled = totalSpent(profile) === 0;
  all.onclick = () => { refundAll(profile); onChange(); };
  root.append(all);

  // v1.24 : directives, niveau d'alerte, défi quotidien (22 §1, §5, §6).
  root.append(el("h3", "Avant la partie (Survie et Extraction)"));
  const dirs = el("fieldset", undefined, {class: "meta-directives"});
  dirs.append(el("legend", `Directives (${MAX_DIRECTIVES} au plus)`));
  for (const d of DIRECTIVES) {
    const unlocked = isUnlocked(profile, "directive:" + d.id);
    const label = el("label");
    const box = el("input", undefined, {type: "checkbox", value: d.id});
    box.checked = profile.choices.directives.includes(d.id);
    box.disabled = !unlocked || (!box.checked && profile.choices.directives.length >= MAX_DIRECTIVES);
    box.onchange = () => {
      const set = profile.choices.directives.filter(id => id !== d.id);
      if (box.checked) set.push(d.id);
      profile.choices.directives = set;
      onChange();
    };
    label.append(box, ` ${d.label} — ${d.effect}` + (unlocked ? "" : ` · 🔒 ${d.unlock}`));
    dirs.append(label);
  }
  root.append(dirs);
  const alertLabel = el("label", `Niveau d'alerte : `);
  const alert = el("select", undefined, {id: "meta-alert"});
  for (let a = 0; a <= MAX_ALERT; a++) alert.add(new Option(a ? `${a} · +${Math.round(a * ALERT.spawn * 100)} % apparitions, +${Math.round(a * ALERT.enemyHp * 100)} % PV ennemis, +${Math.round(a * ALERT.credits * 100)} % crédits, +${Math.round(a * ALERT.xp * 100)} % XP` : "0 · normal", String(a)));
  alert.value = String(profile.choices.alert);
  alert.onchange = () => { profile.choices.alert = Number(alert.value); onChange(); };
  alertLabel.append(alert);
  root.append(alertLabel);
  const today = dailyDate();
  const daily = el("p", undefined, {class: "meta-daily"});
  const dailyButton = el("button", `Défi quotidien du ${today}`, {type: "button", id: "daily-start"});
  dailyButton.onclick = () => actions.onDaily?.(today);
  // v1.44 (décision 70) : même seed du jour sur le plan du Derelict ; le défi de Hadley reste le premier, inchangé.
  const derelictButton = el("button", "Défi du jour sur le Derelict", {type: "button", id: "daily-start-derelict"});
  derelictButton.onclick = () => actions.onDaily?.(today, DAILY_MISSIONS[1]);
  daily.append(dailyButton, " ", derelictButton, ` Survie, Marine au M41A, seed du jour, sans réquisition ni directive. Meilleur score du jour : ${profile.daily.date === today ? profile.daily.best.toLocaleString("fr-FR") : "—"}`);
  root.append(daily);

  // Dossiers (22 §2) et recettes d'évolution découvertes.
  const groups = {enemy: "Ennemis", weapon: "Armes", evolution: "Évolutions", place: "Lieux"};
  const counts = Object.fromEntries(Object.keys(groups).map(k => [k, profile.dossiers.filter(id => id.startsWith(k + ":")).length]));
  root.append(el("h3", `Dossiers · ${profile.dossiers.length}`));
  root.append(el("p", Object.entries(groups).map(([k, label]) => `${label} ${counts[k]}`).join(" · "), {class: "meta-note"}));
  // v1.26 (BL-COH-34) : fiches rédigées des Dossiers découverts, avec classement canon.
  const sheets = profile.dossiers.map(id => ficheV143ParDossier(id) ?? dossierSheet(id)).filter(Boolean); // v1.43 : fiches du contenu v1.42 et v1.43
  root.append(repertoireV143(el));
  if (sheets.length) {
    const details = el("details", undefined, {class: "meta-sheets"});
    details.append(el("summary", `Fiches (${sheets.length}) · classement : film, jeu licencié, univers étendu, création originale`));
    const ul = el("ul", undefined, {class: "meta-unlocks"});
    for (const f of sheets) ul.append(el("li", `${f.title} — ${CANON_NAMES[f.canon]} (${f.sourceLabel})${f.layout ? " · agencement original" : ""}. ${f.text}`, {"data-canon": f.canon}));
    details.append(ul);
    root.append(details);
  }
  const recipes = profile.dossiers.filter(id => id.startsWith("evolution:")).map(id => id.slice(10)).filter(id => WEAPON_DEFS[id]);
  if (recipes.length) {
    const ul = el("ul", undefined, {class: "meta-unlocks"});
    for (const id of recipes) {
      const w = WEAPON_DEFS[id];
      ul.append(el("li", `${w.evolution} = ${w.label} rang 8 + ${PASSIVE_LABELS[w.passive] ?? w.passiveLabel ?? w.passive}`));
    }
    root.append(el("p", "Recettes d'évolution découvertes :"), ul);
  }

  root.append(el("h3","Progression des chapitres"));
  const career=el("ul",undefined,{class:"meta-unlocks"});
  for(const chapter of [...CHAPTERS,...FREE_CHAPTERS]){ // v1.44 : le Derelict, chapitre libre (décisions 69 et 70)
    const gate=missionAccess(profile,chapter.missionId),legacy=isLegacyAccess(profile,"chapter:"+chapter.id);
    const won=profile.progression.wins.includes(chapter.id),colonial=profile.progression.colonialWins.includes(chapter.id);
    const state=won?"Survie réussie"+(colonial?" · Colonial Marine ou plus":""):legacy?"Accès conservé · victoire non enregistrée":gate.allowed?"Accessible":"Verrouillé";
    career.append(el("li",chapter.label+" — "+state+(gate.reason?" · "+gate.reason:""),{"data-chapter":chapter.id,"data-accessible":String(gate.allowed),"data-legacy":String(legacy)}));
  }
  for(const [id,label,legacyId] of [["mission_queen_operation","Opérations","mode:operations"],["mission_salvage","Archives","mode:archives"]]){
    const gate=missionAccess(profile,id),legacy=isLegacyAccess(profile,legacyId);
    career.append(el("li",label+" — "+(legacy?"Accès conservé · condition non enregistrée":gate.allowed?"Accessible":gate.reason),{"data-mode":legacyId,"data-accessible":String(gate.allowed)}));
  }
  const horde=worldAccess(profile,"hadley-horde"),oldHorde=isLegacyAccess(profile,"world:hadley-horde");
  career.append(el("li","Expédition de survie Hadley — "+(oldHorde?"Accès conservé · victoire non enregistrée":horde.allowed?"Accessible":horde.reason),{"data-world":"hadley-horde","data-accessible":String(horde.allowed)}));
  root.append(career);
  if(profile.progression.grants.length)root.append(el("p","Vos accès antérieurs sont conservés. Ils ne constituent pas une preuve de victoire dans les chapitres.",{class:"meta-note"}));
  root.append(el("h3", "Déblocages (Survie)"));
  const list = el("ul", undefined, {class: "meta-unlocks"});
  for (const u of UNLOCKS) {
    const done = isUnlocked(profile, u.id);
    const legacy=isLegacyAccess(profile,u.id);
    list.append(el("li", `${legacy?"Accès conservé":done?"✔":"🔒"} ${u.label} — ${u.condition}`, {"data-unlocked":String(done),"data-legacy":String(legacy)}));
  }
  root.append(list);
}
