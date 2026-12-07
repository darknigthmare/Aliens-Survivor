import {floor} from "./core.mjs";

const throwLength = 146;
const shoulderOffset = 5;

// Feather the lamp in its own small texture once. World-space clipping below
// makes the light stop at the same bulkheads that stop the Marine.
let lamp;
function lampTexture() {
  if (lamp) return lamp;
  lamp = document.createElement("canvas");
  lamp.width = throwLength;
  lamp.height = 128;
  const context = lamp.getContext("2d");
  const image = context.createImageData(lamp.width, lamp.height);
  for (let x = 0; x < lamp.width; x++) {
    const fraction = x / lamp.width;
    const beam = 3 + x * .43;
    for (let y = 0; y < lamp.height; y++) {
      const distance = (y - lamp.height / 2) / beam;
      const intensity = Math.max(0, 1 - distance * distance);
      const i = (y * lamp.width + x) * 4;
      image.data[i] = 199;
      image.data[i + 1] = 219;
      image.data[i + 2] = 218;
      image.data[i + 3] = Math.round(93 * intensity * intensity * (1 - fraction) ** 1.25);
    }
  }
  context.putImageData(image, 0, 0);
  return lamp;
}

export function drawShoulderLamp(ctx, run) {
  const {p, grid, crewId} = run;
  if (crewId === "rain_carradine" || crewId === "ellen_ripley") return;
  const heading = p.marineHeading;
  const x = p.x + Math.sin(heading) * shoulderOffset;
  const y = p.y - Math.cos(heading) * shoulderOffset;
  const image = lampTexture();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let ray = -8; ray <= 8; ray++) {
    const angle = heading + ray * .065;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let distance = 0;
    while (distance < throwLength + 9 && floor(grid, x + dx * distance, y + dy * distance)) distance += 5;
    ctx.lineTo(x + dx * distance, y + dy * distance);
  }
  ctx.closePath();
  ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.globalCompositeOperation = "screen";
  ctx.drawImage(image, 0, -image.height / 2);
  ctx.restore();
}
