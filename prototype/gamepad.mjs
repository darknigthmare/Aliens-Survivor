const DEAD_ZONE = 0.20;
const MENU_THRESHOLD = 0.6;
const buttons = {
  confirm: 0, door: 1, reload: 2, deploy: 3, noisemaker: 4, medical: 5, ability: 6, pause: 9,
  up: 12, down: 13, left: 14, right: 15
};

// Gamepad objects may be replaced on every poll. Keep a snapshot of button
// edges rather than retaining the mutable object supplied by the browser.
export function sampleGamepad(pad, previous) {
  const pressed = new Set();
  let x = 0, y = 0;
  if (pad) {
    for (const [action, index] of Object.entries(buttons)) {
      if (pad.buttons[index]?.pressed) pressed.add(action);
    }
    const dx = pad.axes[0] || 0, dy = pad.axes[1] || 0;
    const distance = Math.hypot(dx, dy);
    if (distance > DEAD_ZONE) {
      const speed = (Math.min(1, distance) - DEAD_ZONE) / (1 - DEAD_ZONE);
      x = dx / distance * speed;
      y = dy / distance * speed;
    }
    const horizontal = Number(pressed.has("right")) - Number(pressed.has("left"));
    const vertical = Number(pressed.has("down")) - Number(pressed.has("up"));
    if (horizontal || vertical) {
      x = horizontal;
      y = vertical;
    }
    if (x > MENU_THRESHOLD) pressed.add("right");
    if (x < -MENU_THRESHOLD) pressed.add("left");
    if (y > MENU_THRESHOLD) pressed.add("down");
    if (y < -MENU_THRESHOLD) pressed.add("up");
  }
  const index = pad?.index ?? null;
  const edges = new Set();
  // Ignore buttons held while a controller is detected or the page regains focus.
  if (index !== null && previous?.index === index) {
    for (const action of pressed) if (!previous.pressed.has(action)) edges.add(action);
  }
  return {index, x, y, edges, pressed};
}
