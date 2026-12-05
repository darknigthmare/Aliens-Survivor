// Panneau « Dossier du Marine » : crédits, réquisitions permanentes, déblocages (bible 22, prototype v1.23).
import {REQUISITIONS,UNLOCKS,rankCost,canBuy,buyRequisition,refundRequisition,refundAll,metaPower,runMeta,isUnlocked,totalSpent} from "./meta.mjs";

function el(tag, text, attrs = {}) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function renderMetaPanel(root, profile, onChange) {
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
  root.append(table);
  const all = el("button", "Tout rembourser", {type: "button"});
  all.disabled = totalSpent(profile) === 0;
  all.onclick = () => { refundAll(profile); onChange(); };
  root.append(all);

  root.append(el("h3", "Déblocages (Survie)"));
  const list = el("ul", undefined, {class: "meta-unlocks"});
  for (const u of UNLOCKS) {
    const done = isUnlocked(profile, u.id);
    list.append(el("li", `${done ? "✔" : "🔒"} ${u.label} — ${u.condition}`, {"data-unlocked": String(done)}));
  }
  root.append(list);
}
