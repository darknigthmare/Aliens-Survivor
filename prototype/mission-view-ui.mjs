import {MISSION_VIEW_KEY, missionView, readMissionView, writeMissionView, validMissionView} from "./mission-projection.mjs";

export function missionViewStorage() { try { return localStorage; } catch { return null; } }
let sessionChoice;
export function selectedMissionView() { return sessionChoice ?? readMissionView(missionViewStorage()); }
export function missionViewLink(href) {
  const url = new URL(href, location.href);
  url.searchParams.set("vue", selectedMissionView());
  return url.href;
}
export function bindMissionViewControls({root = document, getRun = () => null, onChange = () => {}} = {}) {
  const controls = [...root.querySelectorAll("[data-mission-view]")];
  const reports = [...root.querySelectorAll("[data-view-status]")];
  const refresh = () => {
    const current = getRun()?.viewProjection;
    const value = validMissionView(current) ? current : selectedMissionView();
    sessionChoice = value;
    for (const control of controls) control.value = value;
    for (const report of reports) report.textContent = value === "three-quarter" ?
      "Trois quarts · 35° au-dessus du sol. Vues dédiées disponibles ; silhouettes tactiques de secours pour les vues manquantes. Les nouvelles poses n’ont pas encore de cycle de marche." :
      "Zénithale · vue du dessus. Le choix accompagne la sauvegarde de la mission.";
  };
  for (const control of controls) control.addEventListener("change", () => {
    sessionChoice = missionView(control.value);
    writeMissionView(missionViewStorage(), sessionChoice);
    const run = getRun();
    if (run) run.viewProjection = sessionChoice;
    refresh();onChange(sessionChoice);
  });
  globalThis.addEventListener?.("storage", event => {
    if (event.key === MISSION_VIEW_KEY && !getRun()) { sessionChoice = undefined;refresh(); }
  });
  refresh();return refresh;
}
