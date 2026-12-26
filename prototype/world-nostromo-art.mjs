// F79 adaptation. Habitation panels distinguish the upper deck from the
// exposed machinery below. The playable floor plan remains the existing one.
import {rect,disk,strut} from "./world-hardware-art.mjs";

export const habitatDeck=id=>id==="nostromo-a"||id==="nostromo-shuttle";
const ivory="#c8c8b7",seam="#3c4441";
const near=(x,y,w,h,c)=>x+w>c.x&&y+h>c.y&&x<c.x+c.w&&y<c.y+c.h;
function panel(g,fill,x,y,w,h,r=.1){
  g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.lineTo(x+w,y+r);
  g.lineTo(x+w,y+h-r);g.lineTo(x+w-r,y+h);g.lineTo(x+r,y+h);
  g.lineTo(x,y+h-r);g.lineTo(x,y+r);g.closePath();
  g.fillStyle=fill;g.fill();g.lineWidth=.024;g.strokeStyle="#74867785";g.stroke();
  strut(g,"#ffffed80",.018,x+.06,y+r,x+r,y+.04,x+w-r,y+.04);
}

function berthCanopy(g,p,reduced){
  // The head hinge stays on the rim. Project the height of the raised lid
  // toward screen north, independently of the berth's floor orientation.
  const project=(x,y)=>{const h=(x+1.25)*.29;return [x-Math.sin(p.heading)*h,y-Math.cos(p.heading)*h]};
  const move=(x,y)=>g.moveTo(...project(x,y)),line=(x,y)=>g.lineTo(...project(x,y));
  const curve=(a,b,c,d,e,f)=>g.bezierCurveTo(...project(a,b),...project(c,d),...project(e,f));
  const outline=()=>{
    g.beginPath();move(-1.25,-.28);curve(-1.18,-.51,-.82,-.64,-.42,-.64);
    line(.65,-.59);curve(.92,-.55,1.15,-.4,1.19,-.18);
    curve(1.23,.1,.98,.44,.69,.49);line(-.43,.57);
    curve(-.82,.57,-1.16,.41,-1.25,.25);g.closePath();
  };
  // A soft contact shadow and cool edge distinguish the raised acrylic
  // from the pale mattress instead of making it read as a solid door.
  const c=Math.cos(p.heading),s=Math.sin(p.heading);
  g.save();g.translate(.06*c+.085*s,-.06*s+.085*c);outline();g.fillStyle="#364a4911";g.fill();g.restore();
  outline();
  const clear=g.createLinearGradient(-1.1,-.65,1.15,.42);
  clear.addColorStop(0,"#a6d9db42");clear.addColorStop(.22,"#f6fff51e");
  clear.addColorStop(.58,"#e8ffff08");clear.addColorStop(1,"#91c7ce31");
  g.fillStyle=clear;g.fill();g.strokeStyle="#6c929285";g.lineWidth=.024;g.stroke();
  g.save();outline();g.clip();
  const specular=g.createLinearGradient(-.7,-.7,.7,.7);
  specular.addColorStop(0,"#e5ffff00");specular.addColorStop(.24,"#f5fff32e");
  specular.addColorStop(.3,"#fdfffbaa");specular.addColorStop(.34,"#c9efef19");
  specular.addColorStop(.6,"#ffffff00");specular.addColorStop(1,"#98c9d815");
  rect(g,specular,-2,-2,4,4);
  for(let i=0;i<(reduced?0:12);i++){
    const x=-1.05+(i*17%21)*.095,y=-.43+(i*13%17)*.048;
    const [u,v]=project(x,y),r=.012+(i%3)*.005;
    disk(g,"#c2e0d124",u+.009,v+.012,r*1.35);disk(g,"#faffee65",u,v,r);
  }
  g.restore();
  g.strokeStyle="#f5fff0c9";g.lineWidth=.026;
  g.beginPath();move(-1.22,-.28);curve(-1.14,-.49,-.8,-.6,-.42,-.6);line(.65,-.55);g.stroke();
  g.strokeStyle="#def9eb9c";g.lineWidth=.016;
  g.beginPath();move(-.33,.52);line(.69,.44);curve(.94,.39,1.16,.08,1.14,-.18);g.stroke();
  for(const a of [-1,1]){
    panel(g,"#899b86",-1.3,a*.32-.065,.19,.13,.035);
    disk(g,"#dce4c9",-1.21,a*.32,.043);disk(g,"#62776a",-1.21,a*.32,.018);
  }
}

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
  const berths=z.props.filter(p=>p.model==="nostromo-berth");
  if(berths.length&&near(2.9,20.9,9.2,9.2,c)){
    const x=berths.reduce((n,p)=>n+p.x,0)/berths.length,y=berths.reduce((n,p)=>n+p.y,0)/berths.length;
    g.save();g.translate(x,y);
    for(const [r,tint] of [[4.5,"#747e78"],[4.39,"#e9eadb"],[4.24,"#b7bdb0"],[4.19,"#d1d6c6"]]){
      g.beginPath();for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;const u=r*Math.cos(a),v=r*Math.sin(a);if(i)g.lineTo(u,v);else g.moveTo(u,v)}g.closePath();g.fillStyle=tint;g.fill();
    }
    for(const p of berths){const a=p.heading;strut(g,"#f1f0dd",.18,Math.cos(a)*1.13,Math.sin(a)*1.13,Math.cos(a)*3.95,Math.sin(a)*3.95)}
    disk(g,"#78897e",0,.07,1.28);disk(g,"#efefdc",0,0,1.19);disk(g,"#b1bdb0",0,-.045,.94);disk(g,"#e2e8d5",0,-.085,.84);
    for(let i=0;i<14;i++){const a=i*Math.PI/7;strut(g,"#7d8d80",.025,.98*Math.cos(a),.98*Math.sin(a),1.1*Math.cos(a),1.1*Math.sin(a))}
    disk(g,"#bcc8b5",0,-.12,.53);disk(g,"#eef0d7",0,-.15,.42);g.restore();
  }
  // Berth sockets stay in the floor layer, below the moving actors.
  for(const p of z.props){
    if(p.kind!=="cryopod"||!near(p.x-p.w/2,p.y-p.h/2,p.w,p.h,c))continue;
    if(p.model==="nostromo-berth"){
      g.save();g.translate(p.x,p.y);g.rotate(p.heading);
      panel(g,"#67776b",-1.42,-.72,2.84,1.44,.15);
      panel(g,"#e4e6d3",-1.38,-.68,2.76,1.36,.14);
      g.restore();continue;
    }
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

// Original overhead fittings drawn after observing Alien production stills
// 020 / 061 (berths) and 003 (mess). No film pixels enter the renderer.
export function drawHabitatFitting(g,p,reduced=false){
  if(!["nostromo-berth","nostromo-mess"].includes(p.model))return false;
  g.save();g.translate(p.x,p.y);
  if(p.model==="nostromo-berth"){
    g.rotate(p.heading);
    panel(g,"#5b685f70",-1.25,-.53,2.69,1.21,.17);
    g.beginPath();g.moveTo(-1.39,-.43);g.lineTo(-.77,-.65);g.lineTo(1.11,-.61);g.lineTo(1.39,-.37);g.lineTo(1.39,.37);g.lineTo(1.11,.61);g.lineTo(-.77,.65);g.lineTo(-1.39,.43);g.closePath();
    const shell=g.createLinearGradient(0,-.65,0,.65);shell.addColorStop(0,"#ffffed");shell.addColorStop(.38,"#e9efe1");shell.addColorStop(1,"#a8b7aa");g.fillStyle=shell;g.fill();
    panel(g,"#687b70",-.92,-.45,2.02,.9,.29);
    panel(g,"#e5e3cb",-.82,-.375,1.84,.75,.23);
    panel(g,"#f7f3d9",-.78,-.31,.43,.62,.15);
    const recess=g.createLinearGradient(0,-.4,0,.4);
    recess.addColorStop(0,"#52635765");recess.addColorStop(.16,"#6f7a5015");
    recess.addColorStop(.72,"#faf4ce16");recess.addColorStop(1,"#4a635758");
    panel(g,recess,-.81,-.37,1.82,.74,.22);
    for(let i=0;i<5;i++)strut(g,"#808c7338",.012,-.19+i*.21,-.3,-.17+i*.21,.3);
    for(const a of [-1,1]){
      strut(g,"#fafbed",.09,-1.03,.5*a,-.67,.57*a,1.05,.51*a,1.25,.34*a);
      strut(g,"#b1c5bb7a",.035,-1.1,.46*a,-.52,.68*a,.69,.66*a,1.14,.42*a);
      strut(g,"#f8ffffb3",.028,-1.06,.5*a,-.55,.72*a,.5,.72*a);
      panel(g,"#748c80",-.91,.46*a-.05,.14,.1,.025);
    }
    berthCanopy(g,p,reduced);
    panel(g,"#dce1cb",-1.34,-.24,.32,.48,.06);
    rect(g,"#344e43",-1.27,-.15,.16,.17);rect(g,"#c4b87b",-1.26,.08,.07,.07);
    rect(g,"#fafaea",1.25,-.21,.11,.42);rect(g,"#819186",1.29,-.15,.04,.3);
  }else{
    // White meal counters, separate trays, mugs and clear storage containers.
    for(const a of [-1,1])for(let i=0;i<4;i++){
      const x=-2.7+i*1.8;
      panel(g,"#657366",x-.4,a*1.65-.36,.8,.72,.15);
      panel(g,"#a8b39e",x-.35,a*1.65-.32,.7,.64,.13);
      rect(g,"#d6ddc7",x-.28,a*1.65+(a<0?-.3:.23),.56,.075);
    }
    panel(g,"#46564a70",-3.52,-1.16,7.1,2.45,.29);
    panel(g,"#a6b1a1",-3.52,-1.24,7.04,2.48,.24);
    const white=g.createLinearGradient(0,-1.2,0,1.2);white.addColorStop(0,"#f8f6dd");white.addColorStop(.52,"#e8ecdb");white.addColorStop(1,"#b8c5b3");
    panel(g,white,-3.47,-1.2,6.94,2.4,.22);
    strut(g,"#8d9f8e",.025,0,-1.17,0,1.17);
    for(const a of [-1,1])for(let i=0;i<4;i++){
      const x=-2.63+i*1.76,y=a*.66;
      panel(g,"#8d9f8b",x-.47,y-.3,.94,.6,.07);
      panel(g,"#fcf7db",x-.445,y-.275,.89,.55,.055);
      for(const j of [0,1,2]){rect(g,"#c4c9ac",x-.36+j*.23,y-.19,.205,.28);disk(g,j===0?"#a88748":j===1?"#7e8d51":"#b5a16c",x-.26+j*.23,y-.035,.075)}
      disk(g,"#899b86",x+.57,y,.145);disk(g,"#f2efd5",x+.55,y-.025,.137);disk(g,"#725b3c",x+.55,y-.025,.085);
      strut(g,"#bbc7ae",.03,x-.55,y-.24,x-.55,y+.15);
    }
    for(const [x,y] of [[-.64,.03],[1.1,-.04]]){
      panel(g,"#677a6840",x-.25,y-.19,.5,.38,.04);
      g.strokeStyle="#d6e8d0";g.lineWidth=.024;g.strokeRect(x-.23,y-.17,.46,.34);
      rect(g,"#b7a56a",x-.2,y-.12,.4,.24);rect(g,"#e8e8d0",x-.23,y-.19,.46,.04);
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
      for(const inset of [.13,.2,.27]){
        const x=u+inset,y=v+inset,w=ww-2*inset,h=hh-2*inset,r=Math.min(.18,w*.22,h*.22);
        if(w<=.09||h<=.09)continue;
        g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.lineTo(x+w,y+r);g.lineTo(x+w,y+h-r);g.lineTo(x+w-r,y+h);g.lineTo(x+r,y+h);g.lineTo(x,y+h-r);g.lineTo(x,y+r);g.closePath();
        g.strokeStyle="#7e8b7959";g.lineWidth=.027;g.stroke();
        strut(g,"#fbffe266",.014,x+r,y+.03,x+w-r,y+.03,x+w-.03,y+r);
      }
      for(const a of [.12,ww-.12])disk(g,"#737c6c",u+a,v+hh/2,.027);
    }
  }
  for(const v of [.015,depth-.08]){
    rect(g,"#737b70",0,v,len,.065);
    rect(g,"#edead1",0,v,len,.025);
  }
  g.restore();return true;
}
