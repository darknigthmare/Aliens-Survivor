// Keeping the document which owns fullscreen alive avoids a flash of browser
// chrome between mission selection and the next playable HTML page.
import {missionViewLink} from "./mission-view-ui.mjs";
const sessionName = "aliens-survivor-flight";
const embedded = window.parent !== window && window.name === sessionName;
let sessionFrame;
let outerFullscreen = false;
const controls = new Set();

function refreshControls() {
  const fullscreen = Boolean(document.fullscreenElement) || outerFullscreen;
  for (const button of controls) {
    button.hidden = !(document.fullscreenEnabled || outerFullscreen);
    button.textContent = fullscreen ? "Quitter le plein écran" : "Plein écran";
    button.setAttribute("aria-pressed", String(fullscreen));
  }
  sessionFrame?.contentWindow?.postMessage({survivorDisplay:"state", fullscreen}, "*");
}

if (embedded) window.parent.postMessage({survivorDisplay:"ready"}, "*");
window.addEventListener("message", event => {
  if (embedded && event.source === window.parent && event.data?.survivorDisplay === "state") {
    outerFullscreen = Boolean(event.data.fullscreen);
    refreshControls();
  } else if (sessionFrame && event.source === sessionFrame.contentWindow) {
    if (event.data?.survivorDisplay === "ready") refreshControls();
    if (event.data?.survivorDisplay === "exit" && document.fullscreenElement) {
      document.exitFullscreen().catch(refreshControls);
    }
  }
});
document.addEventListener("fullscreenchange", refreshControls);

export function bindFullscreen(button) {
  controls.add(button);
  refreshControls();
  button.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (outerFullscreen) window.parent.postMessage({survivorDisplay:"exit"}, "*");
      else {
        let target = document.documentElement;
        if (embedded) {
          // Web siblings can reacquire fullscreen on the persistent host during
          // this gesture. Local files may have opaque, separate origins.
          try { target = window.parent.document.documentElement; } catch {}
        }
        await target.requestFullscreen();
      }
    } catch {
      button.textContent = "Plein écran indisponible";
    }
  });
}

// Called by the front end only. In a running session, normal navigation keeps
// the fullscreen host in place, including between the four standalone files.
export function launchFromMenu(href) {
  href = missionViewLink(href);
  if (embedded || !document.fullscreenElement) {
    location.assign(href);
    return;
  }
  if (sessionFrame) return;
  for (const dialog of document.querySelectorAll("dialog[open]")) dialog.close();
  sessionFrame = document.createElement("iframe");
  sessionFrame.name = sessionName;
  sessionFrame.title = "Aliens: Survivor";
  sessionFrame.allow = "fullscreen; gamepad; autoplay";
  sessionFrame.setAttribute("allowfullscreen", "");
  sessionFrame.className = "play-session";
  sessionFrame.src = href;
  for (const screen of document.querySelectorAll(".front,.command")) screen.inert = true;
  document.body.append(sessionFrame);
  sessionFrame.focus();
}
