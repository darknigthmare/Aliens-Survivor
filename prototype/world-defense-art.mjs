// Matériel ORI de chantier. Le verrou et sa face opposée partagent le même état.
import {defenseObstacles,defenseIntegrity,poweredDefense} from "./world-defense.mjs";

const INK="#091417",MINT="#83efcf",AMBER="#ffce77",RED="#ff8c69",TURN=2*Math.PI;
function disc(ctx,x,y,r,colour){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.fillStyle=colour;ctx.fill();
}
function line(ctx,colour,width,...xy){
  ctx.strokeStyle=colour;ctx.lineWidth=width;ctx.beginPath();
  ctx.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)ctx.lineTo(xy[i],xy[i+1]);
  ctx.stroke();
}

function barrier(ctx,light){
  // Trois panneaux articulés. L’ouverture est tournée vers le point de pose.
  for(const side of [-1,1]){
    ctx.save();ctx.translate(-.25,side*.95);ctx.rotate(side*.88);
    ctx.fillStyle=INK;ctx.fillRect(-.32,-.64,.64,1.28);
    ctx.fillStyle="#54615b";ctx.fillRect(-.23,-.55,.46,1.1);
    ctx.fillStyle="#839589";ctx.fillRect(.08,-.55,.15,1.1);
    ctx.fillStyle="#243332";ctx.fillRect(-.1,-.38,.22,.76);
    ctx.fillStyle=light;ctx.fillRect(-.06,-.31,.1,.62);
    for(const y of [-.54,.54])disc(ctx,0,y,.09,"#b8c5b9");
    ctx.restore();
  }
  ctx.fillStyle=INK;ctx.fillRect(-.37,-.75,1.03,1.5);
  ctx.fillStyle="#63716b";ctx.fillRect(-.27,-.67,.82,1.34);
  ctx.fillStyle="#a4b8ac";ctx.fillRect(.44,-.64,.1,1.28);
  ctx.fillStyle=INK;ctx.fillRect(.04,-.61,.3,1.22);
  for(let i=0;i<4;i++)line(ctx,"#d4a450",.14,.04,i*.29-.57,.33,i*.29-.42);
  ctx.fillStyle=light;ctx.fillRect(-.28,-.35,.15,.7);
}

function generator(ctx,light,pulse){
  ctx.fillStyle=INK;ctx.fillRect(-.6,-.63,1.2,1.26);
  ctx.fillStyle="#72664b";ctx.fillRect(-.53,-.57,1.06,1.14);
  for(const side of [-1,1]){
    ctx.fillStyle="#dfb564";ctx.fillRect(side*.48-.07,-.6,.14,1.2);
    ctx.fillStyle="#182828";ctx.fillRect(-.36,side*.5-.07,.72,.14);
    for(let i=0;i<4;i++){
      ctx.fillStyle="#586965";ctx.fillRect(-.3+i*.17,side*.5-.055,.07,.11);
    }
  }
  disc(ctx,0,0,.42,INK);
  disc(ctx,0,0,.33,light);
  disc(ctx,0,0,.26,"#253734");
  disc(ctx,0,0,.115+pulse*.045,light);
}

function lock(ctx,light){
  ctx.fillStyle=INK;ctx.fillRect(-1,-.32,2,.64);
  ctx.fillStyle="#7a4331";ctx.fillRect(-.94,-.21,1.88,.42);
  for(const sign of [-1,1]){
    line(ctx,RED,.1,sign*.84,-.16,sign*.63,.16);
    line(ctx,RED,.1,sign*.58,-.16,sign*.37,.16);
  }
  line(ctx,INK,.18,-.21,-.25,-.21,-.54,.21,-.54,.21,-.25);
  line(ctx,light,.09,-.21,-.25,-.21,-.54,.21,-.54,.21,-.25);
  ctx.fillStyle=INK;ctx.fillRect(-.35,-.3,.7,.64);
  ctx.fillStyle=light;ctx.fillRect(-.26,-.21,.52,.45);
  ctx.fillStyle=INK;ctx.fillRect(-.055,-.09,.11,.21);
}

export function drawDefense(ctx,world,s,zone,c,reduced=false){
  if(!s.defense?.items.length)return;
  for(const f of defenseObstacles(s,zone)){
    if(f.x<c.x-3||f.x>c.x+c.w+3||f.y<c.y-3||f.y>c.y+c.h+3)continue;
    const hp=defenseIntegrity(f),powered=f.kind==="generator"||poweredDefense(s,f);
    const light=hp<.35?RED:powered?MINT:AMBER;
    const pulse=reduced?.5:.5+.5*Math.sin(3*s.time+f.id);
    ctx.save();ctx.translate(f.x,f.y);
    disc(ctx,.12,.17,f.radius*.99,"#07121077");
    ctx.save();ctx.rotate(f.heading);
    if(f.kind==="generator")generator(ctx,light,pulse);
    else if(f.kind==="seal")lock(ctx,light);
    else barrier(ctx,light);
    ctx.restore();
    if(f.flash&&!reduced){
      ctx.globalAlpha*=Math.min(.9,f.flash*3);
      ctx.beginPath();ctx.arc(0,0,f.radius,0,TURN);ctx.lineWidth=.09;ctx.strokeStyle=RED;ctx.stroke();
    }
    ctx.restore();
    if(hp<1){
      const w=Math.max(1.3,18/c.scale),h=Math.max(.12,2.4/c.scale);
      ctx.save();ctx.translate(f.x,f.y-f.radius-.14);
      ctx.fillStyle=INK;ctx.fillRect(-w*.5-.05,-h-.05,w+.1,h+.1);
      ctx.fillStyle=hp<.35?RED:AMBER;ctx.fillRect(-w*.5,-h,w*hp,h);
      ctx.restore();
    }
  }
}

// At atlas scale a whole camp projects to a few pixels. Stagger symbols and
// tether each to its actual position without moving the navigation target.
export function defensePins(s,z,{ox,oy,scale}){
  const placed=[];
  for(const f of defenseObstacles(s,z)){
    const x=ox+f.x*scale,y=oy+f.y*scale;
    let px=x,py=y;
    if(scale<3){px+=10;py-=10;}
    while(placed.some(p=>Math.hypot(p.x-px,p.y-py)<14))px+=15;
    placed.push({x:px,y:py,point:f});
  }
  return placed;
}

export function drawDefenseMap(ctx,world,s,z,projection){
  if(!s.defense?.items.length)return;
  const {ox,oy,scale}=projection;
  for(const {x:px,y:py,point:f} of defensePins(s,z,projection)){
    const x=ox+f.x*scale,y=oy+f.y*scale;
    const hue=defenseIntegrity(f)<.35?RED:f.kind==="generator"||poweredDefense(s,f)?MINT:AMBER;
    ctx.save();
    if(x!==px||y!==py)line(ctx,hue,1,x,y,px,py);
    ctx.translate(px,py);
    disc(ctx,0,0,7,INK);
    if(f.kind==="generator"){
      line(ctx,hue,2,1,-5,-2,0,2,0,-1,5);
    }else if(f.kind==="seal"){
      ctx.scale(9,9);lock(ctx,hue);
    }else{
      line(ctx,hue,2,-4,4,-4,-1,0,-4,4,-1,4,4);
    }
    ctx.restore();
  }
}
