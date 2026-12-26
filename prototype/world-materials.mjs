// ORI — four 627 px cells. Keep a 5 px gutter inside each cell so filtering
// never samples a neighbouring material. Pitches and anchor points are metres.
import {rect,disk,strut,panel} from "./world-hardware-art.mjs";
import {drawRoomDeck,drawRoomWall} from "./world-room-art.mjs";
import {drawHabitatDeck,drawHabitatWall} from "./world-nostromo-art.mjs";
const cells={water:[0,0],shale:[1,0],manifold:[0,1],walkway:[1,1]};
const patterns=new WeakMap();
export const loadSurfaces=()=>{
  const im=new Image();
  im.src=new URL("../assets/original/expedition/surfaces.webp",import.meta.url);
  return im;
};
export function materialCell(name){
  const [col,row]=cells[name];
  return [col*627+5,row*627+5,617,617];
}

function surface(size){
  if(typeof OffscreenCanvas!=="undefined")return new OffscreenCanvas(size,size);
  const c=document.createElement("canvas");c.width=c.height=size;return c;
}

// Wrap an overlapping band on the two natural surfaces to eliminate seams.
// Rigid decks and service channels instead meet at mechanical joints.
function sample(im,name){
  const [x,y,n]=materialCell(name);
  if(name==="walkway"||name==="manifold"){
    const out=surface(n);
    out.getContext("2d").drawImage(im,x,y,n,n,0,0,n,n);
    return out;
  }
  const pitch=512,overlap=n-pitch;
  const temp=surface(n),g=temp.getContext("2d");
  g.drawImage(im,x,y,n,n,0,0,n,n);
  g.globalCompositeOperation="destination-in";
  for(const [u,v] of [[overlap,0],[0,overlap]]){
    const mask=g.createLinearGradient(0,0,u,v);
    mask.addColorStop(0,"#0000");mask.addColorStop(1,"#000");
    rect(g,mask,0,0,n,n);
  }
  const out=surface(pitch),ctx=out.getContext("2d");
  for(const dx of [-pitch,0])for(const dy of [-pitch,0])ctx.drawImage(temp,dx,dy);
  return out;
}

export function paintSurface(ctx,im,name,box,metres,vertical=false){
  if(!im?.complete||im.naturalWidth!==1254||im.naturalHeight!==1254)return false;
  let cache=patterns.get(im);
  if(!cache){cache=new Map();patterns.set(im,cache);}
  let tile=cache.get(name);
  if(!tile){
    tile=sample(im,name);
    cache.set(name,tile);
  }
  const key=name+":"+metres+":"+vertical;
  let fill=cache.get(key);
  if(!fill){
    fill=ctx.createPattern(tile,"repeat");
    if(!fill)return false;
    const k=metres/tile.width;
    fill.setTransform(new DOMMatrix(vertical?[0,k,-k,0,0,0]:[k,0,0,k,0,0]));
    cache.set(key,fill);
  }
  rect(ctx,fill,...box);
  return true;
}

const coastlines=new WeakMap();
// Segment the *union* of the water rectangles. Lines along shared edges of
// two water tiles would draw foam in the middle of the lake.
export function shoreline(zone){
  if(coastlines.has(zone))return coastlines.get(zone);
  const walls=new Set(),edges=[];
  // The EEV coast has three half-metre rounding differences between the
  // painted tiles and their collision copies. Use the playable boundary.
  const bounds=zone.props.filter(p=>p.kind==="water").map(p=>{
    const l=p.x-p.w/2,t=p.y-p.h/2;
    const match=zone.walls.find(([x,y,w,h])=>w===p.w&&h===p.h&&Math.abs(x-l)<=.5&&Math.abs(y-t)<=.5);
    if(match)walls.add(match);
    return match??[l,t,p.w,p.h];
  });
  const wet=bounds.map(([x,y,w,h])=>[x,y,x+w,y+h]);
  for(const [l,t,r,b] of wet){
    for(const [axis,pos,lo,hi,sign] of [[0,l,t,b,-1],[0,r,t,b,1],[1,t,l,r,-1],[1,b,l,r,1]]){
      if(pos===0||pos===(axis?zone.h:zone.w))continue;
      const cut=[lo,hi];
      for(const row of wet)for(const d of [row[1-axis],row[3-axis]])if(d>lo&&d<hi)cut.push(d);
      cut.sort((a,b)=>a-b);
      for(let i=1;i<cut.length;i++){
        const a=cut[i-1],len=cut[i]-a;
        if(!len)continue;
        const mid=a+len/2,test=pos+sign*.01;
        if(!wet.some(row=>row[axis]<=test&&test<row[axis+2]&&row[1-axis]<=mid&&mid<row[3-axis]))
          edges.push({x:axis?a:pos,y:axis?pos:a,length:len,vertical:!axis,sign});
      }
    }
  }
  const coast={edges,walls,bounds};
  coastlines.set(zone,coast);
  return coast;
}

const inView=(x,y,w,h,c)=>x<=c.x+c.w&&x+w>=c.x&&y<=c.y+c.h&&y+h>=c.y;
export function drawWater(ctx,atlas,coast,c){
  for(const box of coast.bounds)if(inView(...box,c)){
    rect(ctx,"#254449",...box);
    paintSurface(ctx,atlas,"water",box,22);
  }
}
export function drawShore(ctx,edges,c,time){
  for(const {x,y,length,vertical,sign} of edges){
    if(!inView(x-3,y-3,vertical?6:length+6,vertical?length+6:6,c))continue;
    ctx.save();ctx.translate(x,y);
    if(vertical)ctx.transform(0,1,1,0,0,0);
    ctx.scale(1,sign);
    const surf=ctx.createLinearGradient(0,-3,0,.68);
    surf.addColorStop(0,"#629d9e00");surf.addColorStop(.68,"#63929271");
    surf.addColorStop(.8,"#a3c4bd60");surf.addColorStop(.84,"#0a161c98");surf.addColorStop(1,"#08111800");
    rect(ctx,surf,0,-3,length,3.68);
    const first=Math.max(0,Math.floor((vertical?c.y-y:c.x-x)-2));
    const last=Math.min(length,first+(vertical?c.h:c.w)+5);
    for(let i=first*2;i<last*2;i++){
      const n=i*.5,r=Math.sin((n+x+y)*17.31);
      const bank=.22*Math.sin(n*1.27)+.22*r,crest=Math.sin(n*.8+time*.75);
      const gap=.63+.28*crest+.22*Math.sin(n*2.7+time)+.14*r;
      if(crest>-.65)strut(ctx,"#cfe4dc94",.068+.038*r,n,-gap,Math.min(n+.41,length),-gap-.1*r);
      if(r>.16)disk(ctx,"#cae6df66",n+.1,-gap-.2*r,.07*r);
      if(r<-.62)continue;
      const size=.145+.18*Math.sin(n*3.47)**2;
      disk(ctx,"#0a161de0",n,bank+.09,size+.06);
      disk(ctx,r>.1?"#253238":"#3f4746",n,bank,size);
      strut(ctx,"#839092ac",size*.32,n-size*.8,bank,n-size*.54,bank-size*.78,n+.04,bank-size*.86);
    }
    ctx.restore();
  }
}

function orient(ctx,x,y,w,h){
  ctx.translate(x+w/2,y+h/2);
  if(h>w)ctx.rotate(Math.PI/2);
  const len=Math.max(w,h),deep=Math.min(w,h);
  ctx.translate(-len/2,-deep/2);
  return [len,deep];
}
function metal(ctx,h,colors){
  const ramp=ctx.createLinearGradient(0,0,0,h);
  colors.forEach((v,i)=>ramp.addColorStop(i/(colors.length-1),v));
  return ramp;
}
function glow(ctx,x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,color+"61");light.addColorStop(.26,color+"2b");light.addColorStop(1,color+"00");
  rect(ctx,light,x-r,y-r,2*r,2*r);
}
const cold="#b7e9ed",amber="#ffb751",ink="#091113";

export function drawConduit(ctx,atlas,kind,box){
  ctx.save();
  const [len,d]=orient(ctx,...box),rail=kind==="rail",shield=kind==="shield";
  rect(ctx,"#04080a91",.12,.21,len,d);
  rect(ctx,ink,0,0,len,d);
  if(rail){
    for(let x=.05;x<len-.2;x+=.64){
      rect(ctx,"#50463b",x,0,.18,d);rect(ctx,"#8d8171",x,0,.046,d);
    }
    for(const y of [.22,.78]){
      rect(ctx,"#3d4344",0,y*d-.12,len,.24);
      rect(ctx,"#a5a59c",0,y*d-.084,len,.068);
      rect(ctx,"#1d2626",0,y*d+.061,len,.052);
    }
  }else{
    paintSurface(ctx,atlas,"manifold",[0,0,len,d],4.6);
    if(shield){
      const step=len/4;
      for(let i=0;i<4;i++){
        panel(ctx,"#42525aee",i*step+.1,.12,step-.2,d*.6,.16);
        rect(ctx,"#718084",i*step+.22,.47,step-.47,.07);
        rect(ctx,"#233236",i*step+.22,.57,step-.47,.085);
        if(i===0||i===3)rect(ctx,"#be803a",i*step+.17,.78,.28,.46);
      }
    }else{
      const width=d*.48;
      ctx.save();ctx.translate(0,d*.12);
      rect(ctx,metal(ctx,width,["#1d292b","#6b7371","#a49e88","#69695b","#343e3e","#101a20"]),0,0,len,width);
      ctx.restore();
      rect(ctx,"#6e3c22",0,d*.69,len,d*.135);rect(ctx,"#c58250",0,d*.7,len,.04);
    }
  }
  const step=len/Math.max(1,Math.ceil(len/(rail?6:4.7)));
  for(let i=0;i<=Math.round(len/step);i++){
    const x=Math.min(len-.14,Math.max(.14,i*step));
    rect(ctx,ink,x-.14,0,.28,d);rect(ctx,"#6c7776",x-.11,0,.18,d);
    for(const y of [.12,d-.12])disk(ctx,"#b8bdb2",x,y,.046);
  }
  ctx.restore();
}

export function drawBulkhead(ctx,atlas,box,tone,zoneId){
  const [x,y,w,h]=box;
  rect(ctx,"#060b0fad",x+.12,y+.23,w+.08,h+.07);
  rect(ctx,"#060f197a",x+.21,y+.42,w+.14,h+.09);
  if(drawHabitatWall(ctx,zoneId,box))return;
  ctx.save();
  const [len,d]=orient(ctx,...box);
  const strip=d<1.6;
  rect(ctx,"#182325",0,0,len,d);
  paintSurface(ctx,atlas,"manifold",[0,0,len,d],strip?3.5:7);
  rect(ctx,strip?"#0a182344":"#041018a3",0,0,len,d);
  if(!strip){
    rect(ctx,"#00000051",.13,.14,len-.26,d-.28);
    ctx.strokeStyle="#626a64";ctx.lineWidth=.09;ctx.strokeRect(.14,.14,len-.28,d-.28);
  }
  for(const j of [0,d-.1]){
    rect(ctx,"#101a1f",0,j,len,.1);
    rect(ctx,j?"#64726d":"#a6b0a7",0,j+.01,len,.04);
  }
  drawRoomWall(ctx,zoneId,len,d);
  if(len>1.3){
    for(const k of [.05,len-.38]){
      panel(ctx,"#39474c",k,.015,.33,d-.03,.055);
      rect(ctx,tone,k+.06,.13,.09,Math.min(d-.26,.4));
    }
    if(strip){
      const count=Math.floor(len/3.5);
      for(let k=1;k<=count;k++){
        const at=k*len/(count+1);
        rect(ctx,"#253032",at-.07,0,.14,d);rect(ctx,"#758380",at-.06,0,.044,d);
      }
    }
  }
  ctx.restore();
}

export function deckTone(zone){
  if(zone.theme==="medical")return "#92dfce";
  if(zone.theme==="industrial"||zone.theme==="prison")return "#dc9351";
  return "#abc4c3";
}

// Centre aisle in the four habitation plans made by blockPlan. The walls
// stay on the original floor plan, including all cross-corridor openings.
export function drawAisle(ctx,atlas,z,c){
  if(!["block-a","block-b","block-c","block-d","block-e","operations","service"].includes(z.id))return;
  const x=z.w/2,w=z.id==="service"?7:4.32,left=x-w/2;
  if(!inView(left-4,0,w+8,z.h,c))return;
  const top=Math.max(0,c.y),height=Math.min(z.h-top,c.h+1),tint=deckTone(z);
  rect(ctx,"#09182165",left-.38,top,w+.76,height);
  paintSurface(ctx,atlas,"walkway",[left,top,w,height],w,true);
  rect(ctx,"#07161a49",left,top,w,height);
  for(const edge of [left,left+w]){
    rect(ctx,"#172020",edge-.095,top,.19,height);
    rect(ctx,"#b3b8aebb",edge-.08,top,.047,height);
  }
  for(let i=Math.ceil((c.y-4)/8);i*8<c.y+c.h+4;i++){
    const y=i*8+.4;
    for(const edge of [left,left+w]){
      glow(ctx,edge,y,3.4,tint);
      rect(ctx,ink,edge-.09,y-.55,.18,1.1);rect(ctx,tint,edge-.052,y-.48,.104,.96);
    }
  }
}

export function drawGate(ctx,z,p,shut){
  // Floor recess at the usable interaction point. No panel crosses the gap
  // when the hatch is open. The actual seal/evacuation UI is drawn on top.
  const tone=shut?"#ff8558":"#87efd6";
  ctx.save();ctx.translate(p.x,p.y);
  if(Math.min(p.x,z.w-p.x)<Math.min(p.y,z.h-p.y))ctx.rotate(Math.PI/2);
  rect(ctx,"#091316ce",-1.86,-.7,3.72,1.4);
  for(let k=0;k<14;k++)rect(ctx,"#4c5758",-1.72+k*.25,-.54,.18,1.08);
  for(const a of [-1,1]){
    panel(ctx,"#37444a",1.56*a-.22,-.83,.44,1.66,.08);
    glow(ctx,1.56*a,0,2.4,tone);
    rect(ctx,tone,1.56*a-.069,-.46,.138,.92);
    if(shut)panel(ctx,"#83452f",a===1?.02:-1.3,-.56,1.28,1.12);
  }
  ctx.restore();
}

// Paint a constant-width strip from the atlas. Supports the camera looking
// down the whole road from the shuttle, or walking across it on foot.
export function drawRoad(ctx,atlas,box){
  ctx.save();
  const [len,d]=orient(ctx,...box);
  ctx.save();ctx.globalAlpha=.27;
  paintSurface(ctx,atlas,"shale",[0,0,len,d],15);ctx.restore();
  for(const s of [-1,1]){
    const y=d*.5+s*d*.31;
    for(const offset of [-.65,.65])rect(ctx,"#0d161c44",0,y+offset-.23,len,.46);
    const edge=s<0?.32:d-.32;
    rect(ctx,"#202424a8",0,edge-.21,len,.42);
    rect(ctx,"#cea95b9a",0,edge-.07,len,.14);
    ctx.strokeStyle="#121a1ad9";ctx.lineWidth=.27;ctx.setLineDash([.1,.09]);
    ctx.beginPath();ctx.moveTo(0,edge+s*.23);ctx.lineTo(len,edge+s*.23);ctx.stroke();
  }
  ctx.strokeStyle="#e0d9ba84";ctx.lineWidth=.117;ctx.setLineDash([1.7,2.1]);
  ctx.beginPath();ctx.moveTo(0,d*.5);ctx.lineTo(len,d*.5);ctx.stroke();
  ctx.restore();
}

export function padDetail(ctx,atlas,p,c){
  const r=Math.min(p.w,p.h)*.34,large=r>24;
  ctx.save();ctx.translate(p.x,p.y);
  const stripes=large?[.38,.8]:[.86];
  for(const k of stripes)for(const side of [-1,1]){
    const y=side*k*r;
    const length=2*Math.sqrt(r*r-y*y);
    const depth=large?1.35:.52;
    rect(ctx,"#161d20bf",-length/2,y-depth*.55,length,depth*1.1);
    paintSurface(ctx,atlas,"walkway",[-length/2,y-depth/2,length,depth],depth*2);
    rect(ctx,"#15212450",-length/2,y-depth/2,length,depth);
  }
  ctx.strokeStyle="#dab4648c";ctx.lineWidth=large?.29:.12;ctx.setLineDash([1.5,.9]);
  ctx.beginPath();ctx.arc(0,0,r*.962,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  const count=large?36:12;
  for(let i=0;i<count;i++){
    const a=2*Math.PI*i/count,x=Math.cos(a)*r,y=Math.sin(a)*r;
    if(!inView(p.x+x-2,p.y+y-2,4,4,c))continue;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    rect(ctx,ink,-.35,-.61,.7,1.22);rect(ctx,"#6e746d",-.26,-.5,.47,1);
    const tone=i%3?amber:cold;
    glow(ctx,0,0,2,tone);rect(ctx,tone,-.09,-.36,.18,.72);
    ctx.restore();
  }
  if(large){
    // Recessed tie-downs and scuffed paint in the two aircraft bays.
    for(const side of [-1,1]){
      const x=side*r*.5;
      for(let j=-2;j<=2;j++){
        const y=j*6;
        for(const i of [-1,1]){
          const ax=x+i*7.7;
          if(!inView(p.x+ax-.6,p.y+y-.6,1.2,1.2,c))continue;
          disk(ctx,"#90968986",ax,y,.43);disk(ctx,ink,ax,y,.34);
          strut(ctx,"#9f9e8d",.09,ax-.26,y,ax+.26,y);
          strut(ctx,"#d1ac6b9c",.13,ax+i*.7,y-.45,ax+i*1.16,y,ax+i*.7,y+.45);
        }
      }
      ctx.save();ctx.globalAlpha=.28;ctx.strokeStyle="#060d15";
      for(let i=0;i<6;i++){
        ctx.lineWidth=.13+(i%3)*.07;ctx.beginPath();
        ctx.arc(x,3,7+i*.42,.23+(i%2)*.49,2.4+i*.16);ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

// Keep the sheet scale isotropic. The transparent gap and the disconnected
// caption below the pod do not belong on the floor of a playable room.
const fittings=new Set(["pod","cryopod","bunk","bed","medbay","table","console"]);
export function drawFitting(ctx,p,src){
  const {kind,x,y,w,h}=p;
  if(!fittings.has(kind))return false;
  const pod=kind==="cryopod"||kind==="pod";
  const sw=src.naturalWidth,sh=pod?Math.min(src.naturalHeight,190):src.naturalHeight;
  const turn=(pod||kind==="bed"||kind==="bunk"||kind==="medbay")&&((sw>sh)!==(w>h));
  const across=turn?h:w,deep=turn?w:h;
  // Long mess tables and control stations use whole place settings.
  const row=kind==="console"||kind==="table";
  const count=row?Math.max(1,Math.round(across*sh/(sw*deep))):1;
  const step=across/count,k=Math.min(step/sw,deep/sh),width=sw*k,height=sh*k;
  ctx.save();ctx.translate(x,y);
  if(turn)ctx.rotate(-Math.PI/2);
  if(pod||kind==="bunk"){
    panel(ctx,"#1d292f",-across/2,-deep/2,across,deep,.14);
    if(pod)glow(ctx,0,0,across,"#84c1cb");
  }
  for(let i=0;i<count;i++){
    const left=step*(i+.5)-across/2-width/2,top=-height/2;
    if(!pod){
      ctx.save();ctx.translate(left+width*.54,.12);ctx.scale(width*.91,height*.89);
      const shade=ctx.createRadialGradient(0,0,.25,0,0,.83);
      shade.addColorStop(0,"#030e16bb");shade.addColorStop(1,"#030e1600");
      rect(ctx,shade,-1,-1,2,2);
      ctx.restore();
    }
    ctx.drawImage(src,0,0,sw,sh,left,top,width,height);
    if(kind==="console")glow(ctx,left+.51*width,top+.3*height,.43*width,"#97cb7c");
    if(kind==="cryopod"){
      rect(ctx,"#b8ffff",left+.28*width,top+.09*height,.44*width,.047);
      rect(ctx,"#b8ffff",left+.28*width,top+.87*height,.44*width,.047);
    }
  }
  ctx.restore();
  return true;
}

const blocks={"block-a":"A","block-b":"B","block-c":"C","block-d":"D","block-e":"E",operations:"E"};
export function drawDeck(ctx,atlas,z,c){
  if(drawHabitatDeck(ctx,z,c))return;
  const tint=deckTone(z);
  rect(ctx,z.theme==="medical"?"#08292f5c":"#07172760",c.x,c.y,c.w,c.h);
  drawRoomDeck(ctx,z,c,(x,y,w,h)=>paintSurface(ctx,atlas,"walkway",[x,y,w,h],3.5));
  if(blocks[z.id]){
    // The first pairs of landmarks are defined by the room entrances.
    const rows=z.landmarks.filter(m=>m.x===z.w*.25);
    for(const [index,m] of rows.entries()){
      const y=m.y+.01*(z.h-2)/rows.length;
      if(y<c.y-10||y>c.y+c.h+10)continue;
      for(const sign of [-1,1]){
        const x=z.w/2+sign*5;
        if(!inView(x-6,y-6,12,12,c))continue;
        const edge=x-sign*2;
        rect(ctx,"#111c1f",edge-.44,y-1.48,.88,2.96);
        for(let i=0;i<8;i++)strut(ctx,"#d1a459b3",.16,edge-.4,y-1.43+i*.35,edge+.4,y-1.17+i*.35);
        glow(ctx,edge,y,4.7,tint);
        ctx.save();ctx.translate(x,y);ctx.rotate(sign*Math.PI/2);
        ctx.fillStyle="#d6dccb8c";ctx.textAlign="center";ctx.font="bold 1.06px monospace";
        ctx.fillText(blocks[z.id]+String(index*2+(sign<0?1:2)).padStart(2,"0"),0,.33);
        for(const a of [-1,1])rect(ctx,"#c4cbb675",a*1.25,-.46,.06,.92);
        ctx.restore();
      }
    }
  }
  for(const p of z.props){
    const {x,y,kind}=p;
    if(!inView(x-10,y-10,20,20,c))continue;
    if(kind==="furnace"||kind==="surgicalTable"){
      const hot=kind==="furnace",r=hot?4.8:2.63;
      ctx.save();ctx.translate(x,y);
      glow(ctx,0,0,r*2,hot?"#ff8b38":"#9de2e5");
      disk(ctx,"#0e1e258f",0,0,r);
      ctx.strokeStyle=hot?"#e99b45b3":"#b9d8d56b";
      ctx.lineWidth=.09;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();
      ctx.lineWidth=.22;ctx.setLineDash([.56,.3]);
      ctx.beginPath();ctx.arc(0,0,r-.31,0,Math.PI*2);ctx.stroke();
      glow(ctx,0,0,r,hot?"#ff9932":"#cdfbff");
      ctx.restore();
    }
    if(kind==="bed"||kind==="cryopod")glow(ctx,x,y,4.6,"#9fcbce");
    if(kind==="bunk")glow(ctx,x,y,4.9,"#d5a467");
  }
  drawAisle(ctx,atlas,z,c);
}
