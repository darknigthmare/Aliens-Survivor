// Both layers face east. The turret bearing is relative to the hull.
export function drawM577Layers(ctx,art,layer="both",angle=0) {
  if (layer !== "turret") ctx.drawImage(art.hull,0,0);
  if (layer !== "hull") {
    ctx.save();ctx.translate(112,128);ctx.rotate(angle);
    ctx.drawImage(art.turret,-128,-128);ctx.restore();
  }
}

export function initM577Viewer() {
  const panel = document.getElementById("m577");
  const canvas = panel.querySelector("canvas");
  const context = canvas.getContext("2d");
  const bearing = panel.querySelector('input[type="range"]');
  const layer = panel.querySelector("select");
  const degrees = panel.querySelector("output");
  const hull = new Image();
  hull.src = new URL("../assets/vehicles/m577_apc/aliens_1986/hull/east_000.png", import.meta.url);
  const turret = new Image();
  turret.src = new URL("../assets/vehicles/m577_apc/aliens_1986/roof_turret/east_000.png", import.meta.url);
  const art={hull,turret};

  function draw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate((canvas.width - 512) / 2, (canvas.height - 256) / 2);
    drawM577Layers(context,art,layer.value,Number(bearing.value)*Math.PI/180);
    context.restore();
    degrees.value = bearing.value + "°";
    bearing.disabled = layer.value === "hull";
  }

  function openLinkedPanel() {
    if (location.hash === "#m577") panel.open = true;
  }
  openLinkedPanel();
  window.addEventListener("hashchange", openLinkedPanel);
  Promise.all([hull.decode(), turret.decode()]).then(() => {
    draw();
    panel.addEventListener("input", draw);
  }).catch(() => { panel.querySelector("[role=status]").textContent = "Impossible de charger les calques du M577."; });
  return art;
}
