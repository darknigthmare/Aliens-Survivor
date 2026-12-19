// ORI — piste de secours, dessinée en mètres. L’icône du plan reste en pixels.
import {INCIDENT,incidentGoal,incidentAvailable,fireRadius,survivors} from "./world-incident.mjs";
const INK="#061116",RIM="#8eb0b6",AMBER="#ffca72",MINT="#7befbd",BLUE="#76dcff",RED="#ff845a";
const TURN=2*Math.PI;

export function incidentPin(s,z,{ox,oy,scale}){
  const point=incidentGoal(s);
  if(!point||point.zone!==z.id)return null;
  const px=ox+point.x*scale,py=oy+point.y*scale;
  // Au zoom du secteur, laisser la place aux véhicules de départ.
  const offset=Math.max(0,1-scale/1.5);
  return {x:px+36*offset,y:py+32*offset,px,py,point};
}

export function drawIncidentMap(ctx,world,s,z,projection){
  const pin=incidentPin(s,z,projection);
  if(!pin)return;
  const {x,y,px,py}=pin;
  ctx.save();
  ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);
  ctx.strokeStyle="#f1be74aa";ctx.lineWidth=1;ctx.stroke();
  ctx.translate(x,y);
  ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(8,0);ctx.lineTo(0,8);ctx.lineTo(-8,0);ctx.closePath();
  ctx.fillStyle=INK;ctx.fill();ctx.strokeStyle=s.incident.phase==="escort"?MINT:AMBER;ctx.lineWidth=1.6;ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(-1,-4,2,5);ctx.fillRect(-1,2,2,2);
  ctx.restore();
}

function disc(ctx,x,y,r,color){
  ctx.beginPath();ctx.arc(x,y,r,0,TURN);ctx.fillStyle=color;ctx.fill();
}
function ring(ctx,x,y,r,tint,width,progress=1){
  if(progress<=0)return;
  ctx.beginPath();
  if(progress===1)ctx.arc(x,y,r,0,TURN);
  else ctx.arc(x,y,r,-Math.PI/2,progress*TURN-Math.PI/2);
  ctx.strokeStyle=tint;ctx.lineWidth=width;ctx.stroke();
}
function stripe(ctx,x,y,n,tint){
  ctx.fillStyle=INK;ctx.fillRect(x,y,n*.45,.34);
  ctx.beginPath();
  for(let k=0;k<n;k++){
    const dx=x+k*.45;
    ctx.moveTo(dx+.08,y+.03);ctx.lineTo(dx+.32,y+.31);
  }
  ctx.strokeStyle=tint;ctx.lineWidth=.18;ctx.stroke();
}
function sign(ctx,x,y,scale,label,tint){
  if(scale<10)return;
  ctx.save();ctx.translate(x,y);ctx.scale(1/scale,1/scale);
  ctx.font="bold 11px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
  const w=Math.ceil(ctx.measureText(label).width/2)+6;
  ctx.fillStyle=INK;ctx.fillRect(-w,-8,w*2,16);
  ctx.fillStyle=tint;ctx.fillRect(-w,-8,2,16);ctx.fillText(label,1,.5);
  ctx.restore();
}
function deck(ctx,i,time){
  ctx.fillStyle="#101e26ad";ctx.fillRect(1034,469,30,17);
  ctx.strokeStyle="#9aa7a352";ctx.lineWidth=.08;
  ctx.beginPath();
  for(let n=0;n<11;n++){
    ctx.moveTo(1034+3*n,469);ctx.lineTo(1034+3*n,486);
  }
  for(const y of [469,474,480,486]){
    ctx.moveTo(1034,y);ctx.lineTo(1064,y);
  }
  ctx.stroke();
  for(const x of [1034,1059]){
    stripe(ctx,x,469,11,AMBER);stripe(ctx,x===1034?1040:x,485.66,11,AMBER);
  }
  // Câble de la trappe au relais, puis à la cabine.
  ctx.beginPath();ctx.moveTo(1046,472);ctx.lineTo(1059,472);ctx.lineTo(1061,474);ctx.lineTo(1061,476);
  ctx.lineWidth=.43;ctx.strokeStyle=INK;ctx.stroke();
  ctx.lineWidth=.15;ctx.strokeStyle=i.powered?MINT:"#786755";ctx.stroke();
  if(i.powered){
    ctx.save();ctx.setLineDash([.5,2]);ctx.lineDashOffset=-time*4;ctx.strokeStyle="#defff5";ctx.stroke();ctx.restore();
  }
  if(i.phase==="escort"||i.phase==="clear"){
    ctx.strokeStyle=MINT;ctx.lineWidth=.18;ctx.beginPath();
    for(let n=0;n<6;n++){
      const x=1040+n*3.35;
      ctx.moveTo(x+.5,476.5);ctx.lineTo(x,477);ctx.lineTo(x+.5,477.5);
    }
    ctx.moveTo(1036.5,480);ctx.lineTo(1037,480.5);ctx.lineTo(1037.5,480);
    ctx.stroke();
  }
}

function hazards(ctx,i,time){
  const {vent,fire,ventRadius}=INCIDENT;
  const crisis=i.phase==="crisis";
  // Bord des surfaces dangereuses aux rayons exacts de simulation.
  for(const [at,r,on,color] of [[vent,ventRadius,!i.sealed,BLUE],[fire,fireRadius(i),!i.extinguished,RED]]){
    if(!crisis||!on)continue;
    disc(ctx,at.x,at.y,r,color+"29");
    ctx.setLineDash([.45,.24]);ring(ctx,at.x,at.y,r,color,.13);ctx.setLineDash([]);
  }
  ctx.save();ctx.translate(vent.x,vent.y);
  disc(ctx,0,0,1.35,INK);ring(ctx,0,0,1.22,RIM,.15);
  for(let k=0;k<8;k++){
    ctx.rotate(TURN/8);
    ctx.fillStyle="#536368";ctx.fillRect(.3,-.08,.82,.16);
    if(!crisis||i.sealed)continue;
    const x=ventRadius-((time*1.6+k*.6)%3.1)-.2;
    ctx.beginPath();ctx.moveTo(x,-.25);ctx.lineTo(x-.26,0);ctx.lineTo(x,.25);
    ctx.strokeStyle=BLUE;ctx.lineWidth=.12;ctx.stroke();
    ctx.fillStyle="#95e5f87a";ctx.fillRect(x+.1,-.06,.4,.12);
  }
  disc(ctx,0,0,.32,crisis&&!i.sealed?BLUE:INK);
  ctx.restore();

  ctx.save();ctx.translate(fire.x,fire.y);
  ctx.fillStyle=INK;ctx.fillRect(-1.4,-.92,2.8,1.84);
  for(let k=-4;k<=4;k++){
    ctx.fillStyle="#536267";ctx.fillRect(.28*k-.07,-.77,.14,1.54);
  }
  if(crisis&&!i.extinguished){
    const r=fireRadius(i);
    // Deux couches souples partagent la même base. Le courant d’air fait
    // dériver les pointes, les cendres et les volutes vers l’est.
    disc(ctx,0,0,r*.78,"#fc551338");disc(ctx,0,0,r*.57,"#ff462460");
    for(let n=0;n<25;n++){
      const x=Math.sin(2.4*n)*Math.sqrt(n/25)*r*.65;
      const y=Math.cos(2.4*n)*Math.sqrt(n/25)*r*.46+.42;
      const h=1.27+.54*Math.cos(time*7+n),drift=.26+.36*Math.sin(time*5+n);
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
    for(let n=0;n<9;n++){
      const t=(n*.37+time*.62)%1;
      disc(ctx,Math.sin(n*2)*r*.45+t,-.58-t*2,.24+t*.55,"#a4a29741");
    }
  }else if(i.extinguished){
    for(let n=1;n<22;n++)disc(ctx,1.44*Math.cos(n*2.7),.67*Math.sin(n*2.7),.22+.16*Math.cos(n),"#dbeced7a");
  }
  ctx.restore();
}

function instruments(ctx,i,time,scale){
  const {alert,cover,power,valve,foam}=INCIDENT;
  const idle=i.phase==="idle";
  const led=idle?AMBER:i.powered?MINT:RED;
  for(const at of [alert,power]){
    ctx.fillStyle=INK;ctx.fillRect(at.x-.8,at.y-.88,1.6,1.76);
    ctx.strokeStyle=RIM;ctx.lineWidth=.12;ctx.strokeRect(at.x-.75,at.y-.82,1.5,1.64);
    ctx.fillStyle=led;ctx.fillRect(at.x-.46,at.y-.5,.92,.4);
    for(let n=0;n<3;n++)ctx.fillRect(at.x-.48+.36*n,at.y+.18,.22,.24);
  }
  if(idle){
    ring(ctx,alert.x,alert.y,1.45+.13*Math.sin(time*3),AMBER,.13);
    sign(ctx,alert.x,alert.y-2.25,scale,"SOS",AMBER);
  }
  if(!i.powered&&!idle)sign(ctx,power.x,power.y-1.6,scale,"RELAIS",led);
  for(const [at,done,color,label] of [[valve,i.sealed,BLUE,"VANNE"],[foam,i.extinguished,RED,"MOUSSE"]]){
    disc(ctx,at.x,at.y,.94,INK);
    ctx.save();ctx.translate(at.x,at.y);ctx.rotate(done?Math.PI/4:0);
    const tint=done?MINT:idle?RIM:color;
    ring(ctx,0,0,.65,tint,.19);
    ctx.fillStyle=tint;ctx.fillRect(-.67,-.085,1.34,.17);ctx.fillRect(-.085,-.67,.17,1.34);
    ctx.restore();
    if(!idle&&!done)sign(ctx,at.x,at.y+1.6,scale,label,color);
  }
  ctx.save();ctx.translate(cover.x,cover.y);
  const r=INCIDENT.coverRadius;
  ctx.fillStyle=INK;ctx.fillRect(-r,-r,r*2,r*2);
  if(i.broken){
    for(let n=0;n<5;n++){
      ctx.rotate(1.3);ctx.fillStyle=RIM;
      ctx.beginPath();ctx.moveTo(.7,-.34);ctx.lineTo(1.25,0);ctx.lineTo(.9,.2);ctx.fill();
    }
    disc(ctx,0,0,.4,i.powered?MINT:"#a77152");
  }else{
    ctx.fillStyle="#607074";ctx.fillRect(-.78,-.79,1.56,1.56);
    stripe(ctx,-.675,-.63,3,AMBER);stripe(ctx,-.675,.29,3,AMBER);
    if(!idle)sign(ctx,0,-1.6,scale,"CAPOT",AMBER);
  }
  ctx.restore();
}

function cabin(ctx,i,scale){
  const {x,y}=INCIDENT.lift;
  const moving=i.phase==="rising",open=i.phase==="escort"||i.phase==="clear";
  const pct=moving?1-i.remaining/INCIDENT.liftTime:Number(i.phase==="arrived"||open);
  ctx.save();ctx.translate(x,y);
  ctx.fillStyle=INK;ctx.fillRect(-2.2,-2.5,4.4,5);
  ctx.fillStyle="#213438";ctx.fillRect(-1.7,-2.16,3.4,4.32);
  for(const sign of [-1,1]){
    const dx=1.94*sign;
    ctx.fillStyle=RIM;ctx.fillRect(dx-.1,-2.15,.2,4.3);
    ctx.fillStyle="#48585f";ctx.fillRect(dx-.2,1.72-pct*3.9,.4,.54);
    stripe(ctx,-2.025,sign>0?2.16:-2.5,9,i.powered?MINT:AMBER);
  }
  if(!open){
    ctx.fillStyle="#536b72";ctx.fillRect(-1.62,-2.06,3.24,4.12);
    ctx.fillStyle="#172a32";
    for(let n=-4;n<=4;n++)ctx.fillRect(-1.62,n*.42-.06,3.24,.12);
    disc(ctx,0,0,1.21,INK);
    ring(ctx,0,0,1.07,RIM,.12);ring(ctx,0,0,1.07,MINT,.19,pct);
    if(i.phase!=="idle"){
      const count=survivors(i);
      for(let n=0;n<3;n++)disc(ctx,(n-1)*.52,0,.19,n<count?MINT:"#754646");
    }
  }
  sign(ctx,0,3.3,scale,moving?"↑ "+Math.ceil(i.remaining)+" s":"ASCENSEUR",i.powered?MINT:RIM);
  ctx.restore();
}

function evacuee(ctx,m,reduced){
  ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.heading);
  const swing=m.moving&&!reduced ? .16*Math.sin(m.stride*TURN/40):0;
  disc(ctx,0,0,.48,"#030e16a6");
  for(const side of [-1,1]){
    ctx.fillStyle=INK;ctx.fillRect(-.35+side*swing,side*.18-.1,.59,.22);
    ctx.fillStyle="#d97935";ctx.fillRect(-.27-side*swing,side*.34-.1,.53,.2);
  }
  ctx.fillStyle=AMBER;ctx.fillRect(-.37,-.31,.51,.62);
  ctx.fillStyle="#ecffee";ctx.fillRect(-.24,-.31,.11,.62);
  disc(ctx,.09,0,.25,INK);disc(ctx,.06,0,.19,"#edcc92");
  ctx.fillStyle=BLUE;ctx.fillRect(.23,-.11,.1,.22);
  ctx.restore();
  ring(ctx,m.x,m.y,.63,MINT,.08);
}

export function drawIncident(ctx,world,s,zone,c,reduced=false){
  if(zone.id!=="lv426"||!incidentAvailable(s))return;
  const {x,y,w,h,scale}=c;
  const i=s.incident;
  const visible=x<=1066&&y<=490&&x+w>=1031&&y+h>=466;
  if(!visible&&!i.people.length)return;
  ctx.save();
  const time=reduced?0:s.time;
  if(visible){
    deck(ctx,i,time);hazards(ctx,i,time);instruments(ctx,i,time,scale);cabin(ctx,i,scale);
    const at=INCIDENT.shelter;
    disc(ctx,at.x,at.y,2.8,"#71efb525");
    ctx.setLineDash([.55,.18]);ring(ctx,at.x,at.y,2.8,MINT,.14);ctx.setLineDash([]);
    ctx.fillStyle=MINT;ctx.fillRect(at.x-.9,at.y-.23,1.8,.46);ctx.fillRect(at.x-.23,at.y-.9,.46,1.8);
    sign(ctx,at.x,at.y+1.7,scale,i.saved?"ABRI · "+i.saved+"/3":"ABRI",MINT);
  }
  for(const m of i.people)evacuee(ctx,m,reduced);
  ctx.restore();
}
