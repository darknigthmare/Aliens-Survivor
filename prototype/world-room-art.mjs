// ORI — fixed interior dressing in metres. Only the cutaway walls contain
// raised fixtures. Flat mats, recessed services and light stay below actors.
import {rect,disk,strut,panel,fan} from "./world-hardware-art.mjs";

const quarters=new Set(["block-a","block-b","block-d"]);
const dark="#101b20",brass="#d3a260",sterile="#bbe8e5";
function wash(g,x,y,w,h,tint){
  g.save();g.translate(x,y);g.scale(w,h);
  const a=g.createRadialGradient(0,0,.03,0,0,1);
  a.addColorStop(0,tint+"67");a.addColorStop(.42,tint+"29");a.addColorStop(1,tint+"00");
  rect(g,a,-1,-1,2,2);
  g.restore();
}
function print(g,x,y,code,tint,size){
  g.fillStyle=tint;g.textAlign="center";g.font="bold "+size+"px monospace";g.fillText(code,x,y);
}
function ring(g,x,y,r,tint,width){
  g.strokeStyle=tint;g.lineWidth=width;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke();
}

// Coordinates here are local to the already-oriented collision rectangle.
export function drawRoomWall(g,id,len,d){
  if(len<4)return;
  const medical=id==="operations",foundry=id==="fury-foundry";
  if(!medical&&!foundry&&!quarters.has(id))return;
  g.save();g.beginPath();g.rect(0,0,len,d);g.clip();
  if(foundry){
    // Recessed heat exchangers have a grilled top, two return lines and
    // amber inspection windows. The ends stop before the door jambs.
    const n=Math.floor(len/4),step=(len-.8)/n;
    for(const side of [.22,.78]){
      const y=side*d;
      rect(g,"#130e10",.4,y-.22,len-.8,.46);
      rect(g,"#7d482c",.4,y-.17,len-.8,.3);
      rect(g,"#dc955b",.4,y-.13,len-.8,.051);
    }
    for(let i=0;i<n;i++){
      const x=.4+(i+.5)*step;
      if(d>2.8){
        panel(g,"#413c37",x-1.08,d/2-1.08,2.16,2.16,.19);
        if(i%2){
          rect(g,dark,x-.83,d/2-.85,1.66,1.7);
          for(let j=-3;j<=3;j++){
            rect(g,"#806855",x-.84,d/2+j*.216-.086,1.68,.145);
            rect(g,"#bca98d",x-.84,d/2+j*.216-.086,1.68,.036);
          }
          print(g,x,d/2+1.01,"EX "+(i+1),"#fff0c1",.29);
        }else{
          fan(g,x,d/2,.88,i*.55);
          for(let j=-2;j<=2;j++)strut(g,"#182020b9",.065,x-.82,d/2+j*.29,x+.82,d/2+j*.29);
        }
      }
      for(const y of [.22*d,.78*d]){
        for(const a of [-1,1])rect(g,"#706f69",x+.92*a-.08,y-.23,.16,.46);
        rect(g,"#311e17",x-.65,y-.14,1.3,.28);
        for(let k=0;k<6;k++)rect(g,"#fd9a3e",x-.56+k*.19,y-.055,.095,.11);
      }
    }
  }else{
    const n=Math.max(1,Math.floor(len/5)),step=len/n;
    for(let i=0;i<n;i++){
      const x=(i+.5)*step;
      rect(g,dark,x-1.47,.03,2.94,d-.06);
      for(let j=-1;j<=1;j++){
        const a=x+j*.9;
        panel(g,medical?"#809b98":"#6a6255",a-.42,.055,.84,d-.11,.048);
        rect(g,dark,a-.27,.16,.36,.15);
        rect(g,medical?"#dce4d9":"#ccc0a3",a-.24,.17,.3,.085);
        if(medical){
          rect(g,"#477c82",a-.31,d-.22,.6,.1);
          rect(g,"#c4fdfa",a+.18,.15,.1,.1);
        }else for(let k=0;k<4;k++)rect(g,"#2f2c2a",a-.23+.12*k,d-.25,.054,.14);
      }
      for(const a of [-1,1]){
        rect(g,medical?sterile:"#ffdba0",x+a*1.52-.055,.1,.11,d-.2);
      }
    }
  }
  g.restore();
}

function quartersDeck(g,p){
  const bunk=p.kind==="bunk",style=(p.x+p.y)%5;
  const warm=style===1?"#b7d1dc":bunk?"#ffb666":"#ffdcac";
  const sides=bunk?3.5:4.15;
  wash(g,0,.5,9,7,"#100e10");
  // Flush ribbed tread carpet and the stitched binding around the bed.
  rect(g,"#17181892",-sides,-2.3,sides*2,5.75);
  rect(g,bunk?(style===1?"#48596391":"#65483591"):"#4d55559e",.09-sides,-2.21,sides*2-.18,5.57);
  for(let i=0;i<27;i++)rect(g,"#1718114d",.17-sides,-2.07+.2*i,sides*2-.34,.052);
  for(const a of [-1,1]){
    rect(g,"#ddc49671",a*(sides-.28)-.045,-2.1,.09,5.33);
    rect(g,"#ddc49671",.2-sides,a*2.52+.55,2*sides-.4,.06);
  }
  wash(g,-2.1,-.82,5.3,4.7,warm);
  wash(g,1,.05,p.w*.92,p.h*1.24,"#171310");
  if(bunk){
    const invert=style%2?-1:1;
    g.scale(invert,1);
    // Warm under-bed footlights and a pair of well-used house shoes.
    rect(g,"#fcde95",-1.38,.89,2.76,.054);
    for(const a of [-1,1]){
      g.save();g.translate(1.13+.18*a,1.63+.055*a);g.rotate(.26*a+.14);
      panel(g,"#2c2522",-.135,-.335,.27,.67,.085);
      rect(g,"#a07e57",-.119,-.2,.238,.28);rect(g,"#ddba83",-.119,-.13,.238,.052);
      g.restore();
    }
    // A recessed shoe drawer behind the foot end.
    panel(g,"#302b25",-3,-.88,1.09,1.76,.09);
    for(let j=0;j<3;j++){
      rect(g,"#716854",-2.93,-.78+.54*j,.95,.46);
      rect(g,brass,-2.61,-.65+.54*j,.3,.11);
    }
    if(style===1){
      for(const [x,y,a] of [[-.31,2.28,.6],[.39,2.43,-.33]]){
        g.save();g.translate(x,y);g.rotate(a);
        rect(g,"#efdfbc",-.27,-.28,.54,.56);
        rect(g,"#465355",-.23,-.24,.46,.39);
        disk(g,"#d4a980",-.09,-.11,.087);
        rect(g,"#80917a",-.21,-.05,.26,.18);
        g.restore();
      }
      return;
    }
  }else{
    if(style%2)g.scale(-1,1);
    disk(g,"#0a141777",2.45,.62,.48);ring(g,2.45,.62,.42,"#c6ac808c",.035);
    for(const a of [-1,1])strut(g,"#d4cbad6b",.05,2.1,a*.095+.62,2.8,a*.095+.62);
    if(!style)return;
  }
  // Papers and a tipped cup, all well away from the aisle and HUD.
  g.save();g.translate(-1.5,2.24);g.rotate(p.x*.9);
  rect(g,"#1715158f",-.3,-.25,.78,.62);rect(g,"#c2af8c",-.36,-.31,.72,.56);
  rect(g,"#60382aa8",-.28,-.24,.17,.39);
  for(let i=0;i<3;i++)rect(g,"#574d40",-.03,-.21+.11*i,.27,.053);
  g.restore();
  ring(g,-2.41,1.86,.23,"#332520a1",.044);
  disk(g,"#181816",-2.46,2.21,.19);disk(g,"#bdb499",-2.51,2.16,.16);disk(g,"#623d24",-2.51,2.16,.111);
}

function medDeck(g,p,z){
  const tank=p.kind==="tank",bed=p.kind==="bed";
  if(tank){
    // Three individual pressure pods sit over coupled, flush coolant lines.
    const bottom=!z.props.some(o=>o.kind==="tank"&&o.x===p.x&&o.y===p.y+4);
    const top=!z.props.some(o=>o.kind==="tank"&&o.x===p.x&&o.y===p.y-4);
    const a=top?-1.68:-2,b=bottom?1.68:2;
    rect(g,"#2d555a9d",-3.14,a,6.28,b-a);
    for(const side of [-1,1]){
      const x=side*2.35;
      rect(g,dark,x-.37,a,.74,b-a);
      for(const k of [-1,1]){
        rect(g,k<0?"#468e93":"#90a298",x+k*.15-.11,a,.22,b-a);
        rect(g,"#cef4f2a6",x+k*.15-.08,a,.05,b-a);
      }
      if(top||bottom){
        const cap=top?a:b-.23;
        panel(g,"#798989",x-.45,cap,.9,.23,.04);
        rect(g,dark,x-.24,cap+.07,.48,.08);
      }
      for(const y of [-1.03,1.03]){
        panel(g,"#455c60",x-.39,y-.13,.78,.26,.055);
        rect(g,sterile,x-.14,y-.047,.28,.094);
      }
      strut(g,dark,.31,0,0,x,0);strut(g,sterile,.13,0,0,x,0);
    }
    panel(g,"#8eaaa8",-1.36,-1.47,2.72,2.94,.29);
    rect(g,"#1e4046",-1.23,-1.14,2.46,2.28);
    for(const x of [-1.11,1.11])rect(g,"#b1fcf6",x-.071,-.86,.142,1.72);
    print(g,0,1.42,"0"+(1+z.props.filter(o=>o.kind==="tank"&&o.y<p.y).length),"#172c30",.35);
    wash(g,.01,0,5.6,4.7,"#76eeef");
    return;
  }
  if(p.kind==="bishopConduit"){
    strut(g,"#101a1f",.52,-.65,0,-6.47,0,-7.47,1,-9.6,1);
    strut(g,"#526363",.38,-.65,0,-6.47,0,-7.47,1,-9.6,1);
    strut(g,"#bcdfdb",.064,-.65,0,-6.47,0,-7.47,1,-9.6,1);
    for(let i=0;i<5;i++)rect(g,dark,-2.36-i*.87,-.25,.16,.5);
    rect(g,"#101e23aa",-1.55,-1.04,3.8,2.1);
    rect(g,"#a2d5d9",-1.39,.86,3.44,.07);
    wash(g,1.25,0,4.48,3.18,"#73ccc8");
    return;
  }
  const sterileBay=p.kind==="surgicalTable";
  if(!bed&&!sterileBay)return;
  if(bed){
    // One contiguous sterile bay when a surgical table shares this room.
    const table=z.props.find(o=>o.kind==="surgicalTable"&&Math.hypot(o.x-p.x,o.y-p.y)<6);
    g.save();
    if(table)g.translate((table.x-p.x)/2,(table.y-p.y)/2);
    const cols=table?8:6,rows=table?6:4,rx=cols*.74,ry=rows*.74;
    rect(g,"#77a4a04a",-rx,-ry,rx*2,ry*2);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)rect(g,"#bac8bd42",-rx+.035+i*1.48,-ry+.035+j*1.48,1.41,1.41);
    for(const a of [-1,1]){
      const x=rx*a;
      rect(g,dark,x-.106,-ry,.212,2*ry);
      for(let j=0;j<rows;j++)rect(g,sterile,x-.049,-ry+.12+j*1.48,.098,1.24);
      wash(g,x,0,2.5,ry*1.4,"#a0e9e9");
    }
    wash(g,0,0,rx*1.7,ry*1.5,"#b0e8e4");
    g.restore();
    for(const a of [-1,1])rect(g,"#4c6469",-1.96,a*1.16-.052,3.92,.104);
    rect(g,"#1d3639",-3.74,-.59,.98,1.18);
    rect(g,"#a1ebce",-3.66,-.48,.82,.62);
    strut(g,"#215a55",.065,-3.61,-.19,-3.39,-.19,-3.3,-.37,-3.22,.03,-3.14,-.2,-2.91,-.2);
  }else{
    // Instrument tray on the recessed sterile side rail.
    panel(g,"#759191",2.75,-.91,1.12,1.82,.095);
    for(let k=0;k<4;k++){
      const y=-.58+k*.39;
      rect(g,"#384b4d",2.87,y-.08,.79,.19);
      strut(g,k===3?"#ffdbab":"#e6f4ea",.067,2.9,y,3.45,y,3.6,y-.044);
      ring(g,3.48,y,.092,"#e6f4ea",.03);
    }
  }
}

function furnaceDeck(g,p,z,grate){
  if(p.kind==="tank"||p.kind==="console"){
    const tank=p.kind==="tank",w=p.w+1.86,h=p.h+1.76;
    if(!tank){
      const vessel=z.props.find(o=>o.kind==="tank");
      if(vessel){
        const dx=vessel.x-p.x,dy=vessel.y-p.y;
        for(const [tint,width] of [[dark,.69],["#5b5146",.54],["#d7ad72",.065]])
          strut(g,tint,width,0,0,0,4.3,dx,6.3,dx,dy);
        for(let i=7;i<dy-h/2;i++)rect(g,dark,dx-.35,i,.7,.13);
      }
    }
    rect(g,"#171813a8",-w/2,-h/2,w,h);
    grate(-w/2+.1,-h/2+.1,w-.2,h-.2);
    for(const a of [-1,1]){
      const x=(w/2-.15)*a;
      rect(g,"#b68c47",x-.076,-h/2,.152,h);
      for(let j=0;j<5;j++)rect(g,"#372e26",x-.08,-h/2+j*h/5,.16,h*.1);
      const y=tank?.06:-.91;
      panel(g,"#4b4032",x*.84-.23,y-.25,.46,.5,.068);
      disk(g,"#ed9841",x*.84,y,.13);
    }
    wash(g,0,0,w*1.18,h*1.38,"#ed843d");
    return;
  }
  if(p.kind==="rail"){
    for(const side of [-1,1]){
      const top=side*1.38;
      grate(-p.w/2,top-.48,p.w,.96);
      rect(g,"#c7934bb0",-p.w/2,top+side*.4,p.w,.09);
    }
    return;
  }
  if(p.kind!=="furnace")return;
  // Slotted overflow channels and the piston ring are inset in the deck.
  for(const a of [-1,1]){
    const x=a*7.7;
    rect(g,dark,x-2,-1.12,4,2.24);
    rect(g,"#eb7628",x-1.82,-.69,3.64,1.38);
    rect(g,"#ffeab1",x-1.82,-.16,3.64,.32);
    for(let i=0;i<11;i++)rect(g,"#33302b",x-1.82+i*.342,-.8,.22,1.6);
    for(const y of [-1,1])rect(g,"#ba8d55",x-1.93,y-.051,3.86,.102);
    wash(g,x,0,5.24,4.85,"#ff6c14");
  }
  g.save();g.beginPath();g.arc(0,0,5.95,0,2*Math.PI);g.clip();
  grate(-6,-6,12,12);
  for(let i=0;i<16;i++){
    strut(g,"#121415",.38,0,0,5.9,0);
    strut(g,"#876141",.18,0,0,5.9,0);
    panel(g,"#685344",5.04,-.36,.71,.72,.084);
    disk(g,dark,5.41,0,.2);disk(g,"#c99d6d",5.41,-.04,.126);
    g.rotate(Math.PI/8);
  }
  g.restore();
  ring(g,0,0,5.96,"#211918",.21);
  ring(g,0,0,5.9,"#d6a467",.059);
  wash(g,0,0,11,8.6,"#ff6b22");
}

export function drawRoomDeck(g,z,c,grate){
  const housing=quarters.has(z.id),medical=z.id==="operations";
  if(!housing&&!medical&&z.id!=="fury-foundry")return;
  g.save();
  if(!housing&&!medical)rect(g,"#27110751",c.x,c.y,c.w,c.h);
  else for(const [x,y,w,h] of z.walls){
    if(x+w+4<c.x||y+h+4<c.y||x-4>c.x+c.w||y-4>c.y+c.h)continue;
    const len=Math.max(w,h),d=Math.min(w,h);
    if(len<5||d>1)continue;
    // Low-level lights along the same wall runs as the recessed lockers.
    // Each run ends at the doorway so there is no stripe across the path.
    g.save();g.translate(x+w/2,y+h/2);
    if(h>w)g.rotate(Math.PI/2);
    const count=Math.floor(len/5);
    for(const a of [-1,1]){
      rect(g,"#0f131551",.27-len/2,a*(d/2+.24)-.24,len-.54,.48);
      rect(g,medical?"#8bcccb8c":"#b9a37175",.37-len/2,a*(d/2+.45)-.035,len-.74,.07);
    }
    for(let i=0;i<count;i++){
      const along=len*((i+.5)/count-.5);
      wash(g,along,0,2.38,4,medical?"#93d8e6":"#edc389");
      for(const a of [-1,1]){
        rect(g,dark,along-.56,a*(d/2+.18)-.12,1.12,.24);
        rect(g,medical?sterile:"#ffe4bc",along-.48,a*(d/2+.18)-.051,.96,.102);
      }
    }
    g.restore();
  }
  for(const p of z.props){
    // Include the 14 m hydraulic run between the piston desk and its tank.
    const range=Math.max(16,p.w/2);
    if(p.x+range<c.x||p.y+range<c.y||p.x-range>c.x+c.w||p.y-range>c.y+c.h)continue;
    g.save();g.translate(p.x,p.y);
    if(housing){
      if(p.kind==="bunk"||p.kind==="table")quartersDeck(g,p);
    }else if(medical)medDeck(g,p,z);
    else furnaceDeck(g,p,z,grate);
    g.restore();
  }
  g.restore();
}
