// F79 adaptation. Habitation panels distinguish the upper deck from the
// exposed machinery below. The playable floor plan remains the existing one.
import {rect,panel,disk} from "./world-hardware-art.mjs";

export const habitatDeck=id=>id==="nostromo-a"||id==="nostromo-shuttle";
const ivory="#c8c8b7",seam="#3c4441";
const near=(x,y,w,h,c)=>x+w>c.x&&y+h>c.y&&x<c.x+c.w&&y<c.y+c.h;

export function drawHabitatDeck(g,z,c){
  if(!habitatDeck(z.id))return false;
  g.save();
  rect(g,z.id==="nostromo-a"?"#c6cabae3":"#afb8a8df",c.x,c.y,c.w,c.h);
  // Large pale floor panels with narrow recessed seams, no road markings.
  const pitch=2;
  for(let y=Math.max(0,Math.floor(c.y/pitch)*pitch);y<Math.min(z.h,c.y+c.h);y+=pitch){
    for(let x=Math.max(0,Math.floor(c.x/pitch)*pitch);x<Math.min(z.w,c.x+c.w);x+=pitch){
      const tone=(x/2+y/2)%3;
      rect(g,tone===0?"#e1e1c91a":tone===1?"#88918018":"#c4caba20",x+.015,y+.015,1.97,1.97);
      rect(g,"#f1f0da40",x+.02,y+.02,1.96,.025);
      rect(g,"#34413935",x+.02,y+1.96,1.96,.018);
      if((x+y)%8===0)for(const d of [.14,1.86])disk(g,"#68766b",x+d,y+.14,.024);
    }
  }
  // The seven existing berth positions define the room. Keep every recess
  // below the actors, without introducing furniture or collision geometry.
  for(const p of z.props){
    if(p.kind!=="cryopod"||!near(p.x-1,p.y-1.6,2,3.2,c))continue;
    panel(g,"#7d877b",p.x-.96,p.y-1.55,1.92,3.1,.22);
    panel(g,"#eeead4",p.x-.88,p.y-1.47,1.76,2.94,.18);
    rect(g,"#666b62",p.x-.76,p.y-1.36,1.52,2.72);
    for(const a of [-1,1]){
      rect(g,"#f1efd9",p.x+a*.82-.035,p.y-.96,.07,1.92);
      rect(g,"#736d4b",p.x+a*.82-.05,p.y+1.07,.1,.17);
    }
  }
  g.restore();return true;
}

export function drawHabitatWall(g,id,box){
  if(!habitatDeck(id))return false;
  const [x,y,w,h]=box,vertical=h>w,len=vertical?h:w,depth=vertical?w:h;
  g.save();g.translate(x,y);
  if(vertical){g.translate(w,0);g.rotate(Math.PI/2)}
  g.beginPath();g.rect(0,0,len,depth);g.clip();
  rect(g,"#70796d",0,0,len,depth);
  const cols=Math.max(1,Math.ceil(len/1.45)),rows=Math.max(1,Math.ceil(depth/1.8));
  const pw=len/cols,ph=depth/rows;
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const u=col*pw+.055,v=row*ph+.055,ww=Math.max(.02,pw-.11),hh=Math.max(.02,ph-.11);
    panel(g,seam,u-.018,v-.018,ww+.036,hh+.036,.1);
    panel(g,ivory,u,v,ww,hh,.105);
    const ramp=g.createLinearGradient(0,v,0,v+hh);
    ramp.addColorStop(0,"#f0eed9");ramp.addColorStop(.24,"#dad9c4");
    ramp.addColorStop(.78,"#b7bbaa");ramp.addColorStop(1,"#919b90");
    panel(g,ramp,u+.035,v+.035,Math.max(.01,ww-.07),Math.max(.01,hh-.07),.08);
    if(ww>.6&&hh>.5){
      // Recessed fasteners and quilted inset belong to the wall skin.
      g.strokeStyle="#7e867a66";g.lineWidth=.016;
      g.strokeRect(u+.16,v+.14,ww-.32,hh-.28);
      for(const a of [.12,ww-.12])disk(g,"#737c6c",u+a,v+hh/2,.027);
    }
  }
  for(const v of [.015,depth-.08]){
    rect(g,"#737b70",0,v,len,.065);
    rect(g,"#edead1",0,v,len,.025);
  }
  g.restore();return true;
}
