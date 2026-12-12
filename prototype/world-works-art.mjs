// ORI — service cradles recessed into the hardstand. All loads use the
// physical centre of the loader attachment, including on the return trip.
import {WORKS,worksLoad,RIG_SECONDS,SECURE_SECONDS} from "./world-works.mjs";

const ink="#080f13",rim="#91a69d",amber="#ffcc68",mint="#98ffe0",iron="#39494c";
const labels=[["DÉCOMBRES","BENNE"],["GROUPE","COURANT"],["ÉTAI","CLOISON"]];
const near=(x,y,c,r)=>x>=c.x-r&&x<=c.x+c.w+r&&y>=c.y-r&&y<=c.y+c.h+r;
function rect(g,color,x,y,w,h){
  g.fillStyle=color;g.fillRect(x,y,w,h);
}
function strut(g,color,width,...xy){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.stroke();
}
function lamp(g,x,y,tone,strength){
  const light=g.createRadialGradient(x,y,0,x,y,1.8);
  light.addColorStop(0,tone+"61");light.addColorStop(.4,tone+"22");light.addColorStop(1,tone+"00");
  g.save();g.globalAlpha*=strength;
  rect(g,light,x-1.8,y-1.8,3.6,3.6);
  rect(g,tone,x-.14,y-.07,.28,.14);
  g.restore();
}
function load(g,index,power,t){
  rect(g,"#0205069a",-.54,-.48,1.32,1.26);
  rect(g,ink,-.67,-.64,1.34,1.28);
  rect(g,iron,-.59,-.57,1.18,1.03);
  if(index===0){
    // Broken plates overlap but stay inside the tether at each angle.
    for(const [x,y,a,w] of [[0,.22,.33,.94],[.18,-.34,-.51,.59],[-.2,-.12,-.66,.86],[.32,.08,.28,.44]]){
      g.save();g.translate(x,y);g.rotate(a);
      rect(g,ink,-w/2,-.16,w,.38);rect(g,"#975c3e",-w/2,-.15,w,.29);
      rect(g,"#e1ac79",-w/2,-.15,w,.06);rect(g,"#422d27",0,-.045,w*.28,.08);
      g.restore();
    }
  }else if(index===1){
    rect(g,"#9f4b29",-.47,-.52,.94,1.05);rect(g,"#ea9e5d",-.47,-.5,.94,.06);
    rect(g,ink,-.39,-.35,.78,.62);
    for(let i=0;i<5;i++)rect(g,"#708283",-.31,-.27+i*.107,.62,.055);
    rect(g,power?mint:amber,-.35,.34,.34,.09);
    if(power)lamp(g,-.15,.38,mint,.8+.2*Math.cos(t*4));
  }else{
    for(const side of [-1,1]){
      rect(g,"#bc8b42",-.52,side*.33-.12,1.04,.24);
      rect(g,amber,-.51,side*.33-.1,1.02,.06);
      strut(g,"#ccdad5",.12,-.5,side*.27,.5,-side*.27);
    }
  }
  for(const x of [-.57,.48]){
    rect(g,rim,x,-.62,.09,1.17);
    rect(g,"#f9de8d",x,-.59,.09,.13);
  }
}
function cradle(g,p,tone,done){
  g.save();g.translate(p.x,p.y);
  rect(g,"#030c10ad",-1.92,-1.69,3.84,3.7);
  rect(g,iron,-1.8,-1.66,3.6,3.32);
  rect(g,ink,-1.43,-1.33,2.86,2.66);
  for(let i=0;i<8;i++)rect(g,"#253032",-1.26+i*.33,-1.2,.23,2.4);
  for(const sign of [-1,1]){
    rect(g,rim,-1.78,sign*1.65,3.56,.055);
    rect(g,"#748584",sign*1.49,-1.35,.075,2.7);
    for(let i=0;i<7;i++){
      const x=-1.52+i*.48;
      strut(g,tone,.14,x,sign*1.38,x+.2,sign*1.59);
    }
  }
  if(done)strut(g,mint,.17,-.55,0,-.12,.4,.59,-.49);
  g.restore();
}
function track(g,job,index,w,t){
  const {x,y}=job.from,end=job.to.x;
  const made=w.index>index,selected=w.index===index;
  const tone=made?mint:selected?amber:"#859897";
  g.save();g.translate(x,y);
  rect(g,"#141a1d52",0,-1.54,end-x,3.08);
  for(const side of [-1,1]){
    rect(g,ink,0,1.58*side,end-x,.21);rect(g,"#687979",0,1.58*side,end-x,.07);
    for(let j=2.2;j<end-x-1.3;j+=1.2)rect(g,"#c0d0c28c",j,1.58*side,.2,.13);
  }
  if(selected){
    for(let i=3;i<end-x-1.8;i+=1.6){
      g.globalAlpha=.5+.38*Math.cos(4*t-i*.9);
      strut(g,tone,.13,i-.3,-.4,i+.1,0,i-.3,.4);
    }
    g.globalAlpha=1;
  }
  g.restore();
  cradle(g,job.from,tone,made);cradle(g,job.to,tone,false);
  g.save();g.translate(x,y);
  rect(g,ink,-.53,1.79,1.06,.55);rect(g,iron,-.47,1.81,.94,.41);
  rect(g,tone,-.37,1.86,.42,.18);rect(g,"#cf6c47",.19,1.86,.16,.18);
  if(!made&&(!selected||w.phase==="idle"||w.phase==="ready"))load(g,index,false,t);
  g.restore();
  if(made&&index===1){
    g.save();g.translate(end,y);load(g,index,true,t);g.restore();
    strut(g,ink,.26,end+.65,y,end+1.94,y,end+1.94,y+3.1,end-8,y+3.1,end-8,y+5.25);
    strut(g,mint,.06,end+.65,y,end+1.94,y,end+1.94,y+3.1,end-8,y+3.1,end-8,y+5.25);
  }
  if(index===2){
    rect(g,ink,end+1.36,y-2.6,.6,5.2);
    for(let i=0;i<5;i++)rect(g,"#55656a",end+1.43,y-2.5+i,.42,.88);
    if(made)for(const d of [-1,1]){
      strut(g,ink,.35,end+1.6,y+d*2,end-.35,y,end+1.6,y);
      strut(g,amber,.17,end+1.6,y+d*2,end-.35,y,end+1.6,y);
    }
  }
  if(selected||made)lamp(g,end,y-1.42,tone,made?1:.8+.2*Math.sin(t*5));
}
export function drawWorksFloor(g,s,c,reduced=false){
  if(!s.works||s.zone!=="lv426"||!near(1064,451,c,33))return;
  g.save();
  for(const [n,job] of WORKS.entries()){
    if(near(job.from.x+5,451,c,10))track(g,job,n,s.works,reduced?0:s.time);
  }
  g.restore();
}
export function drawWorks(g,s,c,reduced=false){
  const w=s.works,job=w&&WORKS[w.index];
  if(!job||s.zone!=="lv426")return;
  const rig=w.phase==="rig",cargo=worksLoad(s),to=!!cargo||rig,t=reduced?0:s.time;
  const target=to?job.to:job.from;
  if(cargo&&near(cargo.x,cargo.y,c,3)){
    const v=s.vehicles.find(a=>a.kind==="loader");
    g.save();g.translate(cargo.x,cargo.y);g.rotate(v.heading);load(g,w.index,false,t);g.restore();
  }
  if(!near(job.from.x+5,451,c,11))return;
  g.save();
  const fraction=rig?w.elapsed/RIG_SECONDS:w.elapsed/SECURE_SECONDS;
  if(rig){
    const from=job.from.x,end=job.to.x,p=Math.min(1,Math.max(0,(fraction-.12)/.76));
    const x=from+(end-from)*p*p*(3-2*p),h=Math.min(1,fraction*8,(1-fraction)*8);
    strut(g,ink,.15,from,453.15,x,453.15,x,451);
    strut(g,amber,.05,from,453.15,x,453.15,x,451);
    rect(g,"#0008",x-.66,450.55,1.45,1.33);
    g.save();g.translate(x,451-h*.38);load(g,w.index,false,t);g.restore();
  }
  g.translate(target.x,target.y);
  g.strokeStyle=amber;g.lineWidth=.09;g.beginPath();g.arc(0,0,2.35,0,Math.PI*2);g.stroke();
  if(fraction>0){
    g.strokeStyle=mint;g.lineWidth=.25;g.beginPath();
    g.arc(0,0,2.35,-Math.PI/2,Math.PI*2*fraction-Math.PI/2);g.stroke();
  }
  g.translate(0,-2.62);g.scale(1/c.scale,1/c.scale);
  g.font="bold 11px monospace";g.textAlign="center";
  const name="0"+(w.index+1)+" / "+labels[w.index][Number(to)],width=g.measureText(name).width+16;
  rect(g,"#061214ee",-width/2,-16,width,19);
  g.fillStyle=amber;g.fillText(name,0,-3);g.restore();
}
