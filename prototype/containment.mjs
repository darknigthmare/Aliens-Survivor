import {CONTAINMENT} from "./core.mjs";
import {environmentPropArtwork,drawEnvironmentProp} from "./environment-prop-art-v166.mjs";
import {drawUpright} from "./mission-projection.mjs";

export function loadContainmentSprites() {
  const images = {east:{}, west:{}};
  for (const pose of ["rest","scurry_a","scurry_b"]) {
    const east = new Image();
    east.src = new URL(`../assets/enemies/xeno_chestburster/aliens_1986/${pose}/east_000.png`, import.meta.url);
    images.east[pose] = east;
    const west = new Image();
    west.src = new URL(`../assets/enemies/xeno_chestburster/aliens_1986/${pose}/west_000.png`, import.meta.url);
    images.west[pose] = west;
  }
  for (const position of ["open","closed"]) {
    const image = new Image();
    image.src = new URL(`../assets/props/outpost_containment_vent/${position}/fixed_000.png`, import.meta.url);
    images[position] = image;
  }
  return images;
}

export function drawContainmentSite(ctx, run, sprites, paintOverlay) {
  const objective = run.containment;
  const {tray,vent} = CONTAINMENT;
  ctx.save();
  ctx.fillStyle = "#17262b";
  ctx.strokeStyle = objective.phase === "ready" ? "#efcd83" : "#778c8a";
  ctx.fillRect(tray.x-33,tray.y-13,66,26);
  ctx.strokeRect(tray.x-33,tray.y-13,66,26);
  const authored=environmentPropArtwork(ctx,"prop_containment_vent",objective.shutterClosed?"closed":"open");
  const shutter = objective.shutterClosed ? sprites.closed : sprites.open;
  // The frame is flush with the deck. A received oblique PNG contains its own
  // ground foreshortening, but it still belongs below every actor.
  if(authored) {
    drawEnvironmentProp(ctx,authored,vent.x,vent.y);
  } else if (shutter.complete && shutter.naturalWidth > 0) {
    ctx.drawImage(shutter,vent.x-27,vent.y-27,54,54);
  } else {
    ctx.fillStyle = objective.shutterClosed ? "#6f8177" : "#172127";
    ctx.fillRect(vent.x-18,vent.y-16,36,32);
    ctx.strokeStyle = "#9ca9a5";
    ctx.strokeRect(vent.x-18,vent.y-16,36,32);
  }
  const statusColor=objective.shutterClosed ? "#9be3b6" : "#f3c775";
  ctx.strokeStyle = statusColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(vent.x,vent.y,CONTAINMENT.interactionRadius,0,2*Math.PI);
  ctx.stroke();
  const labels=()=>{
    ctx.save();ctx.fillStyle=statusColor;ctx.font="bold 12px monospace";ctx.textAlign="center";
    const text=(label,x,y)=>authored?drawUpright(ctx,x,y,()=>ctx.fillText(label,x,y)):ctx.fillText(label,x,y);
    text(objective.shutterClosed ? "CLAPET FERMÉ" : "CLAPET OUVERT",vent.x,vent.y-48);
    if (objective.phase === "ready") {
      ctx.fillStyle = "#efd9a5";text("OUVRIR LE PLATEAU",tray.x,tray.y-30);
    } else if (objective.phase === "trapped") {
      text("RÉCUPÉRER",vent.x,vent.y+57);
    } else if (objective.phase === "secured") {
      ctx.fillStyle = "#abe7bc";text(run.state === "won" ? "SPÉCIMEN EXTRAIT" : "EXTRACTION",run.exit.x,run.exit.y-40);
    }
    ctx.restore();
  };
  if(authored&&paintOverlay)paintOverlay(labels);else labels();
  ctx.restore();
  return authored??undefined;
}

export function chestbursterPose(actor,objective) {
  if (objective.phase !== "fleeing") return "rest";
  return actor.stride < CONTAINMENT.strideLength / 2 ? "scurry_a" : "scurry_b";
}

export function drawChestburster(ctx,actor,objective,sprites) {
  const pose = chestbursterPose(actor,objective);
  const facing = actor.leg === 1 ? "west" : "east";
  const opposite = facing === "east" ? "west" : "east";
  const choices = [[facing,pose],[opposite,pose],[facing,"rest"],[opposite,"rest"]];
  const available = choices.find(([side,id]) => {
    const image=sprites[side][id];
    return image.complete && image.naturalWidth>0;
  });
  ctx.save();
  ctx.translate(actor.x,actor.y);
  if (available) {
    const [side,id] = available;
    if (facing !== side) ctx.scale(-1,1);
    const size = 72, pivotX = side === "east" ? 0.65 : 0.35;
    ctx.drawImage(sprites[side][id],-size*pivotX,-size*0.62,size,size);
  } else {
    ctx.fillStyle = "#d9b48b";
    ctx.beginPath();
    ctx.ellipse(-3,-2,9,4,0,0,2*Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

export function containmentMessage(run) {
  if (run.state === "won") return "Extraction réussie. Spécimen vivant remis au confinement.";
  const objective = run.containment;
  switch (objective.phase) {
    case "ready": return "Interagir près du plateau pour libérer le Chestburster. Récupérez-le vivant.";
    case "fleeing": return objective.shutterClosed
      ? "Clapet fermé. Attendez le spécimen près de la grille."
      : "Le Chestburster s’échappe. Devancez-le au clapet au nord-est et appuyez sur Interagir.";
    case "trapped": return "Spécimen arrêté au clapet. Interagir dans le cercle pour le récupérer.";
    case "secured": return "Spécimen récupéré. Rejoignez le cercle vert à l’ouest et appuyez sur Interagir.";
    case "escaped": return "Confinement échoué. Le Chestburster a gagné le conduit ouvert.";
    case "destroyed": return "Confinement échoué. Le spécimen a été abattu.";
  }
}
