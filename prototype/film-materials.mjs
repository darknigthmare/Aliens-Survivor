// ORI. Share the game's own expedition exports without pulling a second
// game engine into Survie. Each film loads only the plates it can display.
const sheets = new Map();
const image = src => {
  let img = sheets.get(src.href ?? src);
  if (!img) {
    img = new Image();
    img.src = src;
    sheets.set(src.href ?? src, img);
  }
  return img;
};
const sets = new WeakMap();
export function filmSectorArt(def,hangar) {
  const {film}=def;
  if (!sets.has(hangar)) sets.set(hangar, new Map());
  const loaded=sets.get(hangar);
  if (loaded.has(film)) return loaded.get(film);

  // The slot is named for the game interaction. A clone vat on Auriga
  // is never the service tank used in the other station.
  const props={};
  const slots={
    F79:["console","pod","table"], F92:["furnace","table"], F97:["console"],
    P12:[], C17:["statue","wheat","table"], F24:["console","tank","pod"]
  };
  for (const kind of ["console","statue","wheat","pod","tank","table","furnace"]) {
    if (slots[film].includes(kind)) props[kind]=image(new URL(`../assets/worlds/expedition/props/${kind}.png`,import.meta.url));
  }
  let floor=hangar.modular.deck_plate,strip=hangar.modular.deck_grate,wall=hangar.modular.deck_plate;
  switch (film) {
    case "F92":
      wall=image(new URL("../assets/worlds/expedition/terrain/slag.png",import.meta.url));
      strip=wall;
      break;
    case "F97":
      floor=image(new URL("../assets/worlds/auriga/auriga_dock.png",import.meta.url));
      props.tank=image(new URL("../assets/worlds/auriga/auriga_vat.png",import.meta.url));
      props.water=image(new URL("../assets/worlds/auriga/auriga_flood.png",import.meta.url));
      break;
    case "P12":
      floor=image(new URL("../assets/worlds/lv223/lv223_chamber.png",import.meta.url));
      strip=floor;
      wall=image(new URL("../assets/worlds/lv223/lv223_stone.png",import.meta.url));
      props.urn=image(new URL("../assets/worlds/lv223/lv223_urn.png",import.meta.url));
      props.head=image(new URL("../assets/worlds/lv223/lv223_head.png",import.meta.url));
      break;
    case "C17":
      floor=wall=image(new URL("../assets/worlds/expedition/terrain/basalt.png",import.meta.url));
      strip=image(new URL("../assets/worlds/expedition/terrain/meadow.png",import.meta.url));
      break;
  }
  const art={floor,strip,wall,props,terrain:[...new Set([floor,strip,wall])]};
  loaded.set(film,art);
  return art;
}

const TILE=32;
// Map a 4×4 block to a full tileable export, in world space. Keep the
// native aspect of the source and the same UVs as the camera scrolls.
function texture(ctx,img,x,y) {
  if (!img?.complete || !img.naturalWidth) return false;
  const w=img.naturalWidth/4,h=img.naturalHeight/4;
  ctx.drawImage(img,(x%4)*w,(y%4)*h,w,h,x*TILE,y*TILE,TILE,TILE);
  return true;
}
function stripAt(film,x,y) {
  switch(film) {
    case "F79":return x%6<4;
    case "F92":return y%8>=6;
    case "F97":return y%10===0;
    case "F24":return y%6<2;
    case "C17":return x<17;
    default:return false;
  }
}
function wallTile(ctx,grid,cols,x,y,palette,img,seed) {
  const px=x*TILE,py=y*TILE,at=y*cols+x;
  const north=grid[at-cols],south=grid[at+cols],west=x>0&&grid[at-1],east=x<cols-1&&grid[at+1];
  // Dim recesses, rim only along the actual collision boundary.
  const edge=north||south||east||west;
  ctx.fillStyle=texture(ctx,img,x,y)?palette.wall+(edge?"96":"e0"):palette.wall;
  ctx.fillRect(px,py,TILE,TILE);
  if(!edge)return;
  ctx.fillStyle=palette.edge;
  if(west)ctx.fillRect(px,py,2,TILE);
  if(east)ctx.fillRect(px+30,py,2,TILE);
  if(north)ctx.fillRect(px,py,TILE,2);
  if(!south)return;
  ctx.fillRect(px,py+20,TILE,11);
  ctx.fillStyle="#101416b5";ctx.fillRect(px,py+22,TILE,9);
  ctx.fillStyle="#030603d9";ctx.fillRect(px,py+30,TILE,2);
  if(palette.pattern==="organic"||palette.pattern==="stone"){
    ctx.fillStyle=palette.edge+"83";
    for(let k=3;k<32;k+=8)ctx.fillRect(px+k,py+21,2,7);
    return;
  }
  ctx.fillStyle=palette.edge+"94";ctx.fillRect(px+2,py+21,3,9);
  ctx.fillStyle="#0408088f";
  for(let k=9;k<30;k+=4)ctx.fillRect(px+k,py+23,2,4);
  if(seed%4===0){
    ctx.fillStyle=palette.accent+"25";ctx.fillRect(px+5,py+20,26,10);
    ctx.fillStyle=palette.accent;ctx.fillRect(px+9,py+24,18,2);
    ctx.fillStyle="#ffffe9";ctx.fillRect(px+10,py+24,16,1);
  }
}
export function drawFilmTile(ctx,grid,cols,x,y,def,art) {
  const p=def.palette,px=x*TILE,py=y*TILE,at=y*cols+x;
  const seed=((x*73856093)^(y*19349663))>>>0;
  if (!grid[at]) {
    wallTile(ctx,grid,cols,x,y,p,art?.wall,seed);
    return;
  }
  const strip=stripAt(def.film,x,y);
  const loaded=texture(ctx,strip?art?.strip:art?.floor,x,y);
  const tint=seed%5?p.floor:p.floor2;
  ctx.fillStyle=loaded?tint+(def.film==="F92"&&!strip?"a6":"74"):tint;
  ctx.fillRect(px,py,TILE,TILE);
  if(p.pattern==="plates"||p.pattern==="stone"){
    ctx.fillStyle=p.wall+"8a";ctx.fillRect(px,py,TILE,1);ctx.fillRect(px,py,1,TILE);
    ctx.fillStyle=p.edge+"6c";ctx.fillRect(px+1,py+1,TILE-1,1);
    if(p.pattern==="plates"){
      ctx.fillStyle=p.wall+"da";ctx.fillRect(px+3,py+3,2,2);ctx.fillRect(px+28,py+28,2,2);
    }
  }else if(!loaded){
    ctx.fillStyle=p.edge+"4f";
    for(let k=5;k<32;k+=p.pattern==="grating"?6:16)ctx.fillRect(px+k,py+2,1,28);
  }
  // Contact shadows stay on the walkable side, even after opening a door.
  ctx.fillStyle="#03080750";
  if(!grid[at-cols])ctx.fillRect(px,py,TILE,5);
  if(x===0||!grid[at-1])ctx.fillRect(px,py,3,TILE);
}
