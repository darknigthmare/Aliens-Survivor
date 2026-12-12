// A single native-resolution bitmap of the *same* visible tile range as the direct renderer.
// Camera fractions are baked into the raster; its final blit lands on integer screen pixels.
// This avoids a second filtering pass and preserves tile overhangs and viewport culling.
const PAD = 16;
export const TERRAIN_MAX_PIXELS = 3_000_000;
const watched = new WeakMap();
function textureRecord(image) {
  let record = watched.get(image);
  if (!record) {
    record = {revision:0}; watched.set(image,record);
    // Also catches replacement pixels of the same dimensions, including data URLs offline.
    const changed = () => { record.revision++; };
    image.addEventListener?.("load",changed);
    image.addEventListener?.("error",changed);
  }
  return record;
}
const same = (a,b) => a?.length===b.length && a.every((value,i)=>value===b[i]);
const STYLE = ["lineWidth","lineCap","lineJoin","miterLimit","fillStyle","strokeStyle","imageSmoothingEnabled","imageSmoothingQuality",
  "font","textAlign","textBaseline","direction","fontKerning","fontStretch","fontVariantCaps","letterSpacing","wordSpacing","textRendering"];

export class TerrainCache {
  constructor({makeCanvas=()=>document.createElement("canvas"),maxPixels=TERRAIN_MAX_PIXELS}={}) {
    this.makeCanvas=makeCanvas; this.maxPixels=maxPixels;
    this.stats={builds:0,hits:0,direct:0,bytes:0,avoidedTiles:0};
    this.canvas=null;this.context=null;this.key=null;this.pending=null;this.stable=0;
    this.grid=null;this.gridCopy=null;this.gridRevision=0;
  }
  invalidate() {this.key=null;this.pending=null;this.stable=0;}
  // Called before any paint. No canvas is allocated while camera phase/range keeps changing.
  draw(ctx,{grid,cols,rows,tile,ox,oy,width,height,mode,assets=[],paint}) {
    const direct=()=>{this.stats.direct++;return false;};
    const transform=ctx.getTransform?.();
    if(ctx.globalAlpha!==1 || ctx.globalCompositeOperation!=="source-over" ||
      (ctx.filter && ctx.filter!=="none") || ctx.shadowBlur || ctx.shadowOffsetX || ctx.shadowOffsetY ||
      (ctx.shadowColor && !["rgba(0, 0, 0, 0)","#00000000","transparent"].includes(ctx.shadowColor)) ||
      (transform && (transform.a!==1 || transform.b!==0 || transform.c!==0 || transform.d!==1)) ||
      ctx.getLineDash?.().length || ctx.lineDashOffset ||
      ctx.lineWidth>2 || typeof ctx.fillStyle!=="string" || typeof ctx.strokeStyle!=="string") return direct();
    const x0=Math.max(0,Math.floor(ox/tile)),y0=Math.max(0,Math.floor(oy/tile));
    const x1=Math.min(cols,Math.ceil((ox+width)/tile)),y1=Math.min(rows,Math.ceil((oy+height)/tile));
    const cw=(x1-x0)*tile+PAD*2,ch=(y1-y0)*tile+PAD*2;
    if(!Number.isSafeInteger(cw) || !Number.isSafeInteger(ch) || cw<=0 || ch<=0 || cw*ch>this.maxPixels) return direct();
    let changed=this.grid!==grid || this.gridCopy?.length!==grid.length;
    if(!changed)for(let i=0;i<grid.length;i++)if(grid[i]!==this.gridCopy[i]){changed=true;break;}
    if(changed){this.grid=grid;this.gridCopy=Uint8Array.from(grid);this.gridRevision++;}
    const fx=ox-Math.floor(ox),fy=oy-Math.floor(oy);
    const key=[mode,this.gridRevision,cols,rows,tile,x0,y0,x1,y1,fx,fy,width,height,...STYLE.map(name=>ctx[name])];
    for(const image of assets) {
      if(!image){key.push(null);continue;}
      key.push(image,textureRecord(image).revision,image.complete,image.naturalWidth,image.naturalHeight);
    }
    if(!same(this.key,key)) {
      if(!same(this.pending,key)){this.pending=key;this.stable=1;return direct();}
      if(++this.stable<2)return direct();
      if(!this.canvas){this.canvas=this.makeCanvas();this.context=this.canvas?.getContext("2d");}
      if(!this.context)return direct();
      if(this.canvas.width!==cw)this.canvas.width=cw;
      if(this.canvas.height!==ch)this.canvas.height=ch;
      const target=this.context;
      target.setTransform(1,0,0,1,0,0);target.clearRect(0,0,cw,ch);target.save();
      for(const name of STYLE)target[name]=ctx[name];
      target.setTransform(1,0,0,1,PAD-fx-x0*tile,PAD-fy-y0*tile);
      paint(target,{x0,y0,x1,y1});target.restore();
      this.key=key;this.stats.builds++;this.stats.bytes=cw*ch*4;
    } else {this.stats.hits++;this.stats.avoidedTiles+=(x1-x0)*(y1-y0);}
    // ctx already carries the world's -ox/-oy transform. These fractional world coordinates
    // cancel its fractional translation, so the intermediate raster is copied 1:1 at integers.
    ctx.drawImage(this.canvas,x0*tile+fx-PAD,y0*tile+fy-PAD);
    return true;
  }
}
