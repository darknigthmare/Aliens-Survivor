import {doorCenter, TILE} from "./core.mjs";
import {interactivePropArtwork,drawInteractivePropArtwork} from "./interactive-prop-art-v164.mjs";
import {equipmentPropArtwork,drawEquipmentProp} from "./interactive-prop-art-v165.mjs";
import {dessinerBattants} from "./portes-v170.mjs";
import {dessinerPorteV170} from "./props-v170.mjs";

export function loadHangarSprites() {
  const sprites = {};
  for (const pose of ["bulkhead_closed","bulkhead_open","relay_standby","relay_online","archive_sealed","archive_open","evolution_chest","deck_plate","deck_grate"]) {
    const image = new Image();
    image.src = new URL(`../assets/environment/colony_hangar/v113/${pose}.png`, import.meta.url);
    sprites[pose] = image;
  }
  sprites.modular={};
  for(const name of ["door_frame","door_leaf","deck_plate","deck_grate"]){
    const image=new Image();
    image.src=new URL(`../assets/environment/colony_hangar/v122/${name}.png`,import.meta.url);
    sprites.modular[name]=image;
  }
  return sprites;
}

function drawReady(ctx, image, x, y, width, height) {
  if (!image.complete || !image.naturalWidth) return false;
  ctx.drawImage(image, x, y, width, height);
  return true;
}

export function drawDeckTile(ctx, floor, x, y, sprites) {
  // Service grates meet along short strips at fixed world coordinates.
  const name=y % 7===0 && x % 9<4?"deck_grate":"deck_plate";
  const modular=sprites.modular?.[name];
  if(floor && modular?.complete && modular.naturalWidth){
    const w=modular.naturalWidth/4,h=modular.naturalHeight/4;
    ctx.drawImage(modular,(x%4)*w,(y%4)*h,w,h,x*TILE,y*TILE,TILE,TILE);return;
  }
  if (floor && drawReady(ctx, sprites[name], x*TILE, y*TILE, TILE, TILE)) return;
  ctx.fillStyle = floor ? "#344145" : "#151e23";
  ctx.fillRect(x*TILE, y*TILE, TILE, TILE);
  ctx.strokeStyle = floor ? "#3e4d50" : "#1a242a";
  ctx.strokeRect(x*TILE, y*TILE, TILE, TILE);
}

export function drawBulkhead(ctx, def, open, sprites, style) { // open : booléen, ou ouverture lissée dans [0,1] (portes-v170) ; style : porte générée v1.70
  const k = open === true ? 1 : open === false ? 0 : open;
  open = k >= 1;
  const center = doorCenter(def);
  const length = Math.max(def.w, def.h) * TILE;
  const depth = Math.min(def.w, def.h) * TILE;
  ctx.save();
  ctx.translate(center.x, center.y);
  if (def.h > def.w) ctx.rotate(Math.PI / 2);
  if (style && dessinerPorteV170(ctx, style, length, k, depth)) { ctx.restore(); return; }
  const frame=sprites.modular?.door_frame,leaf=sprites.modular?.door_leaf;
  if(frame?.complete && frame.naturalWidth && (open || leaf?.complete && leaf.naturalWidth)){
    // The alpha opening occupies 67.9% of the frame canvas. The detached
    // leaf fills that aperture, while both source images keep their aspect.
    const width=length/.679,height=width*frame.naturalHeight/frame.naturalWidth;
    if(!open){
      const leafWidth=length/.942,leafHeight=leafWidth*leaf.naturalHeight/leaf.naturalWidth;
      dessinerBattants(ctx,leaf,leafWidth,leafHeight,k,length);
    }
    ctx.drawImage(frame,-width/2,-height/2,width,height);
    ctx.restore();return;
  }
  const sprite = open ? sprites.bulkhead_open : sprites.bulkhead_closed;
  // The inner 390 of 512 pixels span the physical opening. Fixed jambs
  // sit on the neighbouring walls even when all four door cells are clear.
  const spriteWidth = length * 512 / 390;
  if (!drawReady(ctx, sprite, -spriteWidth/2, -depth/2, spriteWidth, depth)) {
    ctx.fillStyle = open ? "#85d7ad" : "#9b6743";
    if (open) {
      ctx.fillRect(-length/2-depth/2, -depth/2, depth/2, depth);
      ctx.fillRect(length/2, -depth/2, depth/2, depth);
    } else {
      ctx.fillRect(-length/2, -depth/2, length, depth);
    }
  }
  ctx.restore();
}

export function drawRelay(ctx, relay, sprites, paintActor) {
  const art=interactivePropArtwork(ctx,"prop_colony_relay",relay.activated?"online":"standby");
  if(art){
    const draw=()=>drawInteractivePropArtwork(ctx,art,relay.x,relay.y);
    if(paintActor)paintActor(relay.y,draw);else draw();
    return art;
  }
  const sprite = relay.activated ? sprites.relay_online : sprites.relay_standby;
  if (!drawReady(ctx, sprite, relay.x-22, relay.y-22, 44, 44)) {
    ctx.fillStyle = relay.activated ? "#3b8063" : "#b78436";
    ctx.fillRect(relay.x-12, relay.y-12, 24, 24);
  }
}

export function drawArchive(ctx, cache, sprites, paintActor) {
  const art=interactivePropArtwork(ctx,"prop_archive_case",cache.claimed?"open":"sealed");
  if(art){
    const draw=()=>drawInteractivePropArtwork(ctx,art,cache.x,cache.y);
    if(paintActor)paintActor(cache.y,draw);else draw();
    return art;
  }
  const sprite = cache.claimed ? sprites.archive_open : sprites.archive_sealed;
  // Both PNGs share a base anchor below the raised lid.
  if (!drawReady(ctx, sprite, cache.x-24, cache.y-31, 48, 48)) {
    ctx.fillStyle = cache.claimed ? "#414b53" : "#88a5d1";
    ctx.fillRect(cache.x-9, cache.y-9, 18, 18);
  }
}

export function drawEvolutionChest(ctx, chest, sprites, paintActor, state="closed") {
  const art=equipmentPropArtwork(ctx,"prop_evolution_chest",state);
  if(art){
    const draw=()=>drawEquipmentProp(ctx,art,chest.x,chest.y);
    if(paintActor)paintActor(chest.y,draw);else draw();
    return art;
  }
  // Pending choices had no world body before this supplement. An unavailable
  // open view must not manufacture a closed or persistent claimed chest.
  if(state!=="closed")return;
  if (!drawReady(ctx, sprites.evolution_chest, chest.x-22, chest.y-28, 44, 44)) {
    ctx.fillStyle = "#d5ac4d";
    ctx.fillRect(chest.x-8, chest.y-6, 16, 12);
  }
}
