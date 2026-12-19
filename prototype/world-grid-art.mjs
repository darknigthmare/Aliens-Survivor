// ORI — galerie technique modulaire de Hadley. Échelle en mètres.
import {GRID,gridWalls,gridLeakRadius,gridFireRadius,gridPoints} from "./world-grid.mjs";
const INK="#061216",EDGE="#7a939a",MINT="#7cf2c3",AMBER="#ffd17a",RED="#ff8661",BLUE="#80dafa";
const TURN=2*Math.PI;

function disc(ctx,x,y,r,tint){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.fillStyle=tint;ctx.fill();
}
function ring(ctx,x,y,r,tint,width=.12){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.strokeStyle=tint;ctx.lineWidth=width;ctx.stroke();
}
function stripe(ctx,x,y,n,tint){
  ctx.fillStyle=INK;ctx.fillRect(x,y,n*.45,.37);
  ctx.beginPath();
  for(let k=0;k<n;k++){
    const dx=x+k*.45;
    ctx.moveTo(dx+.08,y+.03);ctx.lineTo(dx+.32,y+.34);
  }
  ctx.strokeStyle=tint;ctx.lineWidth=.19;ctx.stroke();
}
function sign(ctx,x,y,scale,text,tint){
  if(scale<10)return;
  ctx.save();ctx.translate(x,y);ctx.scale(1/scale,1/scale);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  const w=Math.ceil(ctx.measureText(text).width/2)+6;
  ctx.fillStyle=INK;ctx.fillRect(-w,-8,w*2,16);
  ctx.fillStyle=tint;ctx.fillRect(-w,-8,2,16);ctx.fillText(text,1,.5);
  ctx.restore();
}

function deck(ctx,x,name,bars,scale){
  ctx.save();ctx.translate(x,404);
  ctx.fillStyle="#091820c9";ctx.fillRect(-8,0,16,22);
  for(let n=0;n<4;n++)for(let m=0;m<5;m++){
    const a=4*n-7.9,b=4*m+.12;
    ctx.fillStyle=(n+m)%2?"#4a636535":"#53676249";ctx.fillRect(a,b,3.8,3.8);
    ctx.fillStyle="#b7cbd366";ctx.fillRect(a+.16,b+.16,.15,.15);
    ctx.fillStyle="#0a1119a3";ctx.fillRect(a+.2,b+3.45,3.4,.15);
  }
  // Le code de cellule reste en place si une alerte est coupée ou masquée.
  ctx.fillStyle="#9fbdc4b0";ctx.font="bold 2.45px monospace";
  ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(name,-5.7,2.4);
  for(const side of [-1,1]){
    const a=side*5.7;
    ctx.fillStyle=INK;ctx.fillRect(a-1,4,2,3.9);
    for(let n=0;n<7;n++){
      ctx.fillStyle=n===0?"#98aaae":"#4e666c";ctx.fillRect(a-.84,4.24+n*.5,1.68,.22);
    }
    // Conduite en retrait sous la trappe de service.
    ctx.fillStyle="#081117";ctx.fillRect(a-.36,8,.72,8);
    ctx.fillStyle="#54686c";ctx.fillRect(a-.2,8,.4,8);
    ctx.fillStyle="#7f9599";ctx.fillRect(a-.15,8,.1,8);
    for(const y of [8.35,12,15.57]){
      ctx.fillStyle="#304149";ctx.fillRect(a-.4,y-.18,.8,.42);
      ctx.fillStyle="#8a999b";ctx.fillRect(a-.4,y-.18,.8,.12);
    }
  }
  if(scale>=10&&bars){
    const c=bars;
    ctx.fillStyle=INK;ctx.fillRect(-3.85,.61,7.7,1.98);
    const row=(y,value,tint,text)=>{
      ctx.fillStyle=tint;ctx.font="bold .79px monospace";ctx.fillText(text,-2.62,y);
      for(let n=0;n<10;n++){
        ctx.fillStyle=n*10<value?tint:"#344248";ctx.fillRect(-1.3+n*.48,y-.24,.37,.48);
      }
    };
    row(1.2,c.pressure,c.pressure<40?RED:BLUE,"AIR");
    row(2.07,c.circuit,c.circuit<40?RED:AMBER,"AUX");
  }
  ctx.restore();
}

function rails(ctx,s){
  const walls=gridWalls(s);
  // Les éléments carrés au centre des cellules sont dessinés avec leurs débris.
  for(const [x,y,w,h] of walls){
    if(w===2&&h===2)continue;
    ctx.fillStyle="#050d13a3";ctx.fillRect(x+.25,y+.32,w,h);
    ctx.fillStyle=INK;ctx.fillRect(x-.1,y-.1,w+.2,h+.2);
    ctx.fillStyle=EDGE;ctx.fillRect(x,y,w,h);
    ctx.fillStyle="#bdc5c58a";ctx.fillRect(x,y,w,.13);
    ctx.fillStyle="#425659";ctx.fillRect(x,y+h-.2,w,.2);
    if(h===4){
      for(let i=0;i<6;i++)ctx.fillRect(x,y+i*.7,w,.35);
      ctx.fillStyle=MINT;ctx.fillRect(x+.22,y+.18,.16,h-.36);
    }
  }
}
function panel(ctx,point,tint){
  const {x,y}=point;
  ctx.fillStyle="#01070aa6";ctx.fillRect(x-.83,y-.65,2.02,2);
  ctx.fillStyle=INK;ctx.fillRect(x-1,y-.98,2,1.96);
  ctx.strokeStyle=EDGE;ctx.lineWidth=.12;ctx.strokeRect(x-.9,y-.86,1.8,1.72);
  ctx.fillStyle=tint;ctx.fillRect(x-.64,y-.62,1.28,.6);
  for(let n=0;n<4;n++){
    ctx.fillStyle=n===3?AMBER:"#617f89";ctx.fillRect(x-.6+.32*n,y+.23,.22,.33);
  }
}
function valve(ctx,p,tint,turned){
  ctx.save();ctx.translate(p.x,p.y);
  disc(ctx,0,0,.91,INK);ring(ctx,0,0,.65,tint,.18);
  ctx.rotate(turned?Math.PI/4:0);
  ctx.fillStyle=tint;ctx.fillRect(-.67,-.085,1.34,.17);ctx.fillRect(-.085,-.67,.17,1.34);
  ctx.restore();
}
function core(ctx,cell,time){
  disc(ctx,0,0,1.8,INK);ring(ctx,0,0,1.54,EDGE,.21);
  if(cell.breach==="jammed"){
    ctx.fillStyle="#141b1c";ctx.fillRect(-1,-1,2,2);
    for(let n=0;n<3;n++){
      ctx.save();ctx.rotate(.2-n*.85);
      ctx.fillStyle="#4a5452";ctx.fillRect(-.83,-.76,1.75,1);
      stripe(ctx,-.84,-.73,4,AMBER);ctx.restore();
    }
  }else if(cell.breach==="open"){
    ctx.save();ctx.beginPath();
    for(let n=0;n<16;n++){
      const a=n*TURN/16,r=n%2 ? .78:1.55;
      ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    ctx.closePath();ctx.strokeStyle=RED;ctx.lineWidth=.16;ctx.stroke();ctx.restore();
  }else if(cell.breach==="patched"){
    disc(ctx,0,0,1.28,"#485957");
    for(let n=0;n<6;n++)disc(ctx,Math.cos(n*TURN/6),Math.sin(n*TURN/6),.12,MINT);
    ctx.fillStyle=MINT;ctx.fillRect(-.55,-.11,1.1,.22);
  }else{
    ctx.save();ctx.rotate(cell.repaired?time*2:0);
    for(let k=0;k<8;k++){
      ctx.rotate(TURN/8);ctx.fillStyle="#526c73";ctx.fillRect(.31,-.1,.95,.25);
    }
    disc(ctx,0,0,.34,cell.repaired?MINT:EDGE);
    ctx.restore();
  }
}
function hazards(ctx,cell,time){
  const air=gridLeakRadius(cell),fire=gridFireRadius(cell);
  if(air){
    disc(ctx,0,0,air,BLUE+"1c");ctx.setLineDash([.48,.26]);
    ring(ctx,0,0,air,BLUE,.14);ctx.setLineDash([]);
    ctx.save();
    for(let k=0;k<12;k++){
      ctx.rotate(TURN/12);
      const x=air-.5-((time*1.95+k*1.35)%(air-2.5));
      ctx.beginPath();ctx.moveTo(x,-.29);ctx.lineTo(x-.34,0);ctx.lineTo(x,.29);
      ctx.strokeStyle="#b5ecff";ctx.lineWidth=.12;ctx.stroke();
      ctx.fillStyle=BLUE+"94";ctx.fillRect(x+.15,-.05,.48,.1);
    }
    ctx.restore();
  }
  if(!fire)return;
  disc(ctx,0,0,fire,RED+"28");ctx.setLineDash([.45,.2]);
  ring(ctx,0,0,fire,RED,.14);ctx.setLineDash([]);
  disc(ctx,0,0,fire*.65,"#f6501c60");
  // Les nappes de fumée suivent la chaleur. Les pointes restent en retrait
  // de la limite des dégâts, qui garde un contour en mouvement réduit.
  for(let n=0;n<10;n++){
    const t=(n*.37+time*.52)%1;
    disc(ctx,Math.sin(n*3.2)*fire*.55+t,-.58-t*2,.24+t*.56,"#c4b8aa38");
  }
  for(let n=0;n<28;n++){
    const x=Math.sin(2.4*n)*Math.sqrt(n/28)*fire*.72;
    const y=Math.cos(2.4*n)*Math.sqrt(n/28)*fire*.53+.38;
    const h=1.28+.5*Math.cos(time*7+n),drift=.23+.37*Math.sin(time*5+n);
    for(const size of [1,.54]){
      const w=.55*size,top=y-h*size;
      ctx.beginPath();ctx.moveTo(x-w,y);
      ctx.bezierCurveTo(x-w,y-w,x+.18,top+.3,x+drift*size,top);
      ctx.quadraticCurveTo(x+w*1.7,y-.25,x+w*.7,y+.18);
      ctx.quadraticCurveTo(x-w*.55,y+w,x-w,y);ctx.closePath();
      ctx.fillStyle=size===1?"#ff7327af":"#ffdc70cb";ctx.fill();
    }
    const spark=(time*.9+n*.336)%1;
    ctx.fillStyle="#ffe29f";ctx.fillRect(x+spark*.8,y-2.2*spark,.074,.16);
  }
}

function lines(ctx,g,time){
  for(const [n,p] of GRID.locks.entries()){
    const cut=g.locks[n];
    ctx.save();ctx.translate(p.x,416);
    // Le flux de la conduite cesse dès la fermeture du sas correspondant.
    ctx.beginPath();ctx.moveTo(-6.3,0);ctx.lineTo(6.3,0);
    ctx.strokeStyle=INK;ctx.lineWidth=.59;ctx.stroke();
    ctx.strokeStyle=cut?"#485f64":"#a49468";ctx.lineWidth=.22;ctx.stroke();
    if(!cut&&g.phase==="fault"){
      const a=g.cells[n],b=g.cells[n+1],heat=a.heat>=40||b.heat>=40;
      const flow=heat?Math.sign(b.heat-a.heat):Math.sign(a.pressure-b.pressure);
      ctx.setLineDash([.46,.8]);ctx.lineDashOffset=flow*time*3;
      ctx.strokeStyle=heat?RED:BLUE;ctx.stroke();
    }
    ctx.restore();
  }
  ctx.save();ctx.beginPath();ctx.moveTo(1048,423);ctx.lineTo(1096,423);
  ctx.strokeStyle="#0d1819";ctx.lineWidth=2.46;ctx.stroke();
  ctx.strokeStyle="#6a7e7c";ctx.setLineDash([.45,.31]);ctx.lineWidth=.12;ctx.stroke();ctx.restore();
}

export function drawGrid(ctx,s,c,reduced=false){
  if(!s.grid||s.zone!=="lv426"||s.career&&s.career.stage<7||
     c.x>1100||c.y>435||c.x+c.w<1044||c.y+c.h<400)return;
  const g=s.grid,alarm=g.phase==="fault",idle=g.phase==="idle";
  const time=reduced?0:s.time;
  ctx.save();
  for(const [n,room] of GRID.cells.entries()){
    deck(ctx,room.x,room.name,!idle&&g.cells[n],c.scale);
  }
  lines(ctx,g,time);rails(ctx,s);
  for(const [n,room] of GRID.cells.entries()){
    const cell=g.cells[n],fire=gridFireRadius(cell),air=gridLeakRadius(cell);
    ctx.save();ctx.translate(room.x,416);
    core(ctx,cell,time);
    if(alarm)hazards(ctx,cell,time+n*.43);
    ctx.restore();
    for(const dx of [-7.7,3.2])stripe(ctx,room.x+dx,425.8,10,AMBER);
    const color=cell.repaired?MINT:idle?EDGE:cell.circuit?AMBER:RED;
    panel(ctx,room.relay,color);
    if(alarm)sign(ctx,room.x,410.85,c.scale,cell.repaired?cell.circuit?"EN LIGNE":"DÉRIVÉ":"RELAIS "+room.name,color);
    valve(ctx,room.valve,fire?RED:air?BLUE:cell.isolated?MINT:EDGE,cell.isolated);
    if(fire||air)sign(ctx,room.x,424.9,c.scale,fire?"MOUSSE":"VANNE",fire?RED:BLUE);
  }
  for(const [n,p] of GRID.locks.entries()){
    panel(ctx,p,idle?EDGE:g.locks[n]?MINT:AMBER);
    if(alarm&&!g.locks[n])sign(ctx,p.x,424.9,c.scale,n?"SAS B–C":"SAS A–B",AMBER);
  }
  const next=gridPoints(s)[0];
  panel(ctx,GRID.main,idle?AMBER:alarm?RED:MINT);
  sign(ctx,GRID.main.x,433,c.scale,alarm?"RÉGIE":"RÉSEAU NORD",idle?AMBER:alarm?RED:MINT);
  if(next){
    const r=1.65+.12*Math.sin(time*3);
    ring(ctx,next.x,next.y,r,INK,.3);ring(ctx,next.x,next.y,r,AMBER,.15);
  }
  ctx.restore();
}
