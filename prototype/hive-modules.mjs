// Independent scenery pieces share a common origin in both the combat chamber
// and metre-based expeditions. Dimensions below describe the exported canvas.
export const HIVE_MODULES = Object.freeze({
  wall_straight: {width:768,height:512,pivot:[.5,.85]},
  wall_corner: {width:768,height:512,pivot:[.5,.88]},
  resin_column: {width:512,height:534,pivot:[.5,.88]},
  cocoon: {width:512,height:768,pivot:[.5,.91]},
  resin_patch: {width:512,height:512,pivot:[.5,.63]}
});

export function loadHiveModules() {
  const bank={};
  for(const name of ["resin_floor","wall_straight","wall_corner","resin_column","cocoon","resin_patch"]){
    const image=new Image();
    image.src=new URL(`../assets/environment/hive_modular/v122/${name}.png`,import.meta.url);
    bank[name]=image;
  }
  return bank;
}

export function drawHiveModule(ctx,bank,kind,x,y,width,angle=0){
  const frame=bank?.[kind],meta=HIVE_MODULES[kind];
  if(!meta || !frame?.complete || !frame.naturalWidth)return false;
  const height=width*meta.height/meta.width;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.drawImage(frame,-width*meta.pivot[0],-height*meta.pivot[1],width,height);
  ctx.restore();
  return true;
}

export function drawHiveFloorTile(ctx,bank,x,y,tileSize=32,span=4){
  const frame=bank?.resin_floor;
  if(!frame?.complete || !frame.naturalWidth)return false;
  const sampleWidth=frame.naturalWidth/span,sampleHeight=frame.naturalHeight/span;
  ctx.drawImage(frame,(x%span)*sampleWidth,(y%span)*sampleHeight,sampleWidth,sampleHeight,
    x*tileSize,y*tileSize,tileSize,tileSize);
  return true;
}
