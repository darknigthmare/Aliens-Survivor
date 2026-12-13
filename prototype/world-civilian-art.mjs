// Tenues de travail et balisage de secours ORI. Les exports v145 ajoutent une
// pose debout ; la pose à terre et les repères conservent leur tracé existant.
import {actor,clearSight} from "./world-engine.mjs";
import {RESCUE,civilianPoints} from "./world-civilians.mjs";
import {drawIndividualSprite} from "./individual-sprites-v145.mjs";

const TURN=Math.PI*2;
const INK="#061719",CLUE="#ffd381",SAFE="#87e7b4",HELP="#ff9073",PERSON="#8deafa";
const workwear={
  mina:["#df8835","#995029"],ivo:["#55a3ba","#35627b"],
  elio:["#b58567","#724d35"],sora:["#be8568","#744831"]
};
const individualSprites=Object.freeze({
  mina:"world_civilian_mina",ivo:"world_civilian_ivo",
  elio:"world_civilian_elio",sora:"world_civilian_sora"
});
function disc(ctx,x,y,r,colour){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.fillStyle=colour;ctx.fill();
}
function segment(ctx,x,y,u,v,width,colour){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
  ctx.lineWidth=width;ctx.strokeStyle=colour;ctx.stroke();
}

// Icône partagée par le plan et le terrain. Formes différentes même sans couleur.
export function rescuePin(ctx,point){
  const shelter=point.route==="shelter",down=point.state==="down",clue=point.state==="missing";
  const c=shelter?SAFE:clue?CLUE:down?HELP:PERSON;
  disc(ctx,0,0,7,INK);
  ctx.fillStyle=c;ctx.lineWidth=1.6;ctx.strokeStyle=c;
  if(shelter){
    ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(0,-4.5);ctx.lineTo(5,0);ctx.stroke();
    ctx.fillRect(-3.7,0,2,4.5);ctx.fillRect(1.7,0,2,4.5);
  }else if(clue){
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="bold 12px monospace";ctx.fillText("?",0,.8);
  }else if(down){
    ctx.fillRect(-1,-5,2,6);ctx.fillRect(-1,2.4,2,2);
  }else{
    disc(ctx,0,-2.5,2,c);
    ctx.beginPath();ctx.arc(0,4,4,Math.PI,TURN);ctx.fill();
  }
}

function shelter(ctx,p,scale,summary){
  const r=RESCUE.reach;
  ctx.beginPath();ctx.arc(0,0,r,0,TURN);
  ctx.fillStyle="#132f2fa6";ctx.fill();
  ctx.strokeStyle=INK;ctx.lineWidth=4/scale;ctx.stroke();
  ctx.strokeStyle=SAFE;ctx.lineWidth=1.7/scale;ctx.stroke();
  if(summary.escorted){
    ctx.beginPath();ctx.arc(0,0,RESCUE.shelter,0,TURN);
    ctx.setLineDash([.34,.29]);ctx.lineWidth=1.2/scale;ctx.strokeStyle="#b7ffe3c9";ctx.stroke();ctx.setLineDash([]);
  }
  // Portique peint et seuil à trois feux. Le disque central reste dégagé.
  ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(-1.35,.16);ctx.lineTo(0,-1.05);ctx.lineTo(1.35,.16);
  ctx.lineWidth=.21;ctx.strokeStyle="#b3ffdbad";ctx.stroke();
  for(const sign of [-1,1]){
    segment(ctx,sign*.77,0,sign*.77,1.1,.2,"#b3ffdbad");
    for(let i=0;i<3;i++){
      const x=sign*r*Math.cos((i-1)*.34),y=r*Math.sin((i-1)*.34);
      disc(ctx,x,y,.24,INK);disc(ctx,x,y,.14,SAFE);
    }
  }
  ctx.translate(0,-r);ctx.scale(1/scale,1/scale);
  if(scale<10){rescuePin(ctx,p);return;}
  ctx.fillStyle=INK;ctx.fillRect(-41,-22,82,18);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  ctx.fillStyle=SAFE;ctx.fillText("ABRI · "+summary.evacuated+"/"+summary.total,0,-12);
}

function beacon(ctx,p,scale,pulse){
  const radius=.8+.24*pulse;
  ctx.beginPath();ctx.arc(0,0,radius,0,TURN);
  ctx.lineWidth=1.1/scale;ctx.strokeStyle=CLUE;ctx.stroke();
  ctx.fillStyle=INK;ctx.fillRect(-.46,-.24,.92,.72);
  ctx.fillStyle="#62706c";ctx.fillRect(-.4,-.23,.8,.51);
  ctx.fillStyle=CLUE;ctx.fillRect(-.28,-.11,.42,.24);
  segment(ctx,.31,-.1,.42,-.75,.09,INK);
  disc(ctx,.42,-.75,.12,CLUE);
  ctx.translate(0,-.8);ctx.scale(1/scale,1/scale);ctx.translate(0,-7);rescuePin(ctx,p);
}

function survivor(ctx,c,scale,reduced,pulse,passenger=false){
  const [coat,seam]=workwear[c.id],down=c.state==="down";
  const step=!reduced&&c.moving?Math.sin(c.stride*TURN/40):0;
  const wave=!reduced&&c.state==="located"?pulse:0;
  ctx.save();ctx.rotate(c.heading);ctx.lineCap="round";
  ctx.beginPath();ctx.ellipse(.08,.09,.57,.42,0,0,TURN);ctx.fillStyle="#06111599";ctx.fill();
  // A standing pose must not replace the authored down-state silhouette. The
  // same sprite may accompany boarding; no gait or extra directions are implied.
  const painted=!down&&drawIndividualSprite(ctx,individualSprites[c.id],{width:2.6});
  if(!painted){
  for(const side of [-1,1]){
    const toe=down?-.61:.08+side*step*.32;
    segment(ctx,-.12,side*.12,toe-.08,side*.17,.21,seam);
    segment(ctx,toe-.04,side*.17,toe+.11,side*.17,.17,INK);
    const hand=down?.35:side>0&&wave?.34+wave*.21:.19-side*step*.29;
    const y=side*(down?.4:.39+(side>0?wave*.18:0));
    segment(ctx,-.1,side*.23,hand,y,.21,INK);
    segment(ctx,-.1,side*.23,hand,y,.145,coat);
    disc(ctx,hand,y,.082,"#bf9872");
  }
  segment(ctx,-.04,-.23,-.04,.23,.55,INK);
  segment(ctx,-.04,-.22,-.04,.22,.46,coat);
  segment(ctx,-.19,-.32,-.19,.32,.068,"#e3e3ad");
  const head=down?.27:.1;
  disc(ctx,head,0,.24,INK);disc(ctx,head+.02,0,.195,"#d1a67b");
  disc(ctx,head-.054,-.02,.18,"#624239");
  segment(ctx,head-.16,-.075,head+.025,-.11,.045,"#bba181");
  }
  ctx.restore();
  if(passenger)return;
  ctx.translate(0,-.82);ctx.scale(1/scale,1/scale);ctx.translate(0,-6);
  rescuePin(ctx,c);
  if(!down&&c.hp<c.maxHp){
    ctx.fillStyle=INK;ctx.fillRect(-9,-11,18,4);
    ctx.fillStyle=c.hp<=c.maxHp/2?HELP:PERSON;ctx.fillRect(-8,-10,16*c.hp/c.maxHp,2);
  }
}

export function drawPassenger(ctx,c,heading,stride){
  survivor(ctx,{...c,heading,stride,moving:true},1,false,0,true);
}

export function drawCivilians(ctx,world,s,zone,camera,reduced,transition,paintActor){
  const {x,y,w,h,scale}=camera,viewer=actor(s),pulse=reduced?.5:.5+.5*Math.sin(s.time*3);
  const near=(p,r)=>p.zone===s.zone&&p.x>x-r&&p.x<x+w+r&&p.y>y-r&&p.y<y+h+r;
  for(const p of civilianPoints(world,s)){
    const isShelter=p.route==="shelter";
    if(!near(p,isShelter?6:2+15/scale)||!clearSight(zone,viewer,p))continue;
    const draw=()=>{ctx.save();ctx.translate(p.x,p.y);
    if(isShelter)shelter(ctx,p,scale,{escorted:s.civilians.some(c=>c.state==="escorted"),
      evacuated:s.civilians.filter(c=>c.state==="evacuated").length,total:s.civilians.length});
    else if(p.state==="missing")beacon(ctx,p,scale,pulse);
    else {
      const civilian=s.civilians.find(c=>"civilian-"+c.id===p.route);
      if(!transition?.riders.has(civilian))survivor(ctx,civilian,scale,reduced,pulse);
    }
    ctx.restore();};
    if(paintActor)paintActor(p.y,draw);else draw();
  }
}
