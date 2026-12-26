// ORI — service cradles recessed into the hardstand. All loads use the
// physical centre of the loader attachment, including on the return trip.
import {WORKS,worksLoad,RIG_SECONDS,SECURE_SECONDS} from "./world-works.mjs";
import {rect,disk,strut,panel,fan} from "./world-hardware-art.mjs";

const ink="#080f13",rim="#91a69d",amber="#ffcc68",mint="#98ffe0",iron="#39494c";
const labels=[["DÉCOMBRES","BENNE"],["GROUPE","COURANT"],["ÉTAI","CLOISON"]];
const near=(x,y,c,r)=>x>=c.x-r&&x<=c.x+c.w+r&&y>=c.y-r&&y<=c.y+c.h+r;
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
  panel(g,iron,-.63,-.61,1.26,1.22);
  rect(g,ink,-.53,-.51,1.06,1.02);
  if(index===0){
    // Broken plates overlap but stay inside the tether at each angle.
    for(const [x,y,a,w] of [[0,.22,.33,.94],[.18,-.34,-.51,.59],[-.2,-.12,-.66,.86],[.32,.08,.28,.44]]){
      g.save();g.translate(x,y);g.rotate(a);
      panel(g,a<0?"#975c3e":"#605849",-w/2,-.15,w,.29,.07);
      strut(g,"#dda773",.046,-w*.44,-.06,-w*.19,-.06,-w*.13,.09);
      rect(g,"#312522",0,-.045,w*.28,.08);
      g.restore();
    }
  }else if(index===1){
    panel(g,"#b25629",-.47,-.52,.94,1.05,.08);
    fan(g,-.08,-.09,.37,power?3.7*t:0);
    for(let i=0;i<5;i++)rect(g,ink,.29,-.32+i*.129,.11,.08);
    rect(g,power?mint:amber,-.35,.34,.34,.09);
    disk(g,"#341918",.29,.35,.095);disk(g,"#e08459",.29,.33,.06);
    if(power)lamp(g,-.15,.38,mint,.8+.2*Math.cos(t*4));
  }else{
    for(const side of [-1,1]){
      panel(g,"#bc8b42",-.52,side*.33-.12,1.04,.24,.065);
      strut(g,"#ccdad5",.12,-.5,side*.27,.5,-side*.27);
    }
    disk(g,ink,0,0,.16);disk(g,amber,0,0,.095);
  }
  for(const x of [-.57,.48]){
    rect(g,rim,x,-.62,.09,1.17);
    for(const y of [-.51,.44])rect(g,"#f9de8d",x-.025,y,.14,.12);
  }
}
function cradle(g,p,tone,done){
  g.save();g.translate(p.x,p.y);
  rect(g,"#030c10ad",-1.92,-1.69,3.84,3.7);
  panel(g,iron,-1.8,-1.66,3.6,3.32,.16);
  rect(g,ink,-1.43,-1.33,2.86,2.66);
  for(let i=0;i<8;i++){
    const x=-1.26+i*.33;
    rect(g,"#253032",x,-1.2,.23,2.4);
    rect(g,"#54605d",x,-1.16,.045,2.31);
    rect(g,"#151e23",x,-.96+(i*11%6)*.32,.23,.09);
  }
  for(const sign of [-1,1]){
    rect(g,rim,-1.78,sign*1.65,3.56,.055);
    rect(g,"#748584",sign*1.49,-1.35,.075,2.7);
    for(const end of [-1,1]){
      const x=sign*1.55,y=end*1.13;
      panel(g,"#536668",x-.185,y-.2,.37,.4,.06);
      disk(g,ink,x,y,.094);disk(g,rim,x,y,.054);
    }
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
  panel(g,iron,-.53,1.79,1.06,.55);
  rect(g,ink,-.41,1.84,.85,.28);
  rect(g,tone,-.37,1.86,.42,.18);rect(g,"#cf6c47",.19,1.86,.16,.18);
  for(let j=0;j<4;j++)rect(g,rim,-.38+j*.21,2.14,.12,.08);
  if(!made&&(!selected||w.phase==="idle"||w.phase==="ready"))load(g,index,false,t);
  g.restore();
  if(made&&index===1){
    g.save();g.translate(end,y);load(g,index,true,t);g.restore();
    const cable=[end+.65,y,end+1.94,y,end+1.94,y+3.1,end-8,y+3.1,end-8,y+5.25];
    strut(g,ink,.26,...cable);strut(g,mint,.06,...cable);
    for(let j=0;j<4;j++)rect(g,"#747b6d",end-j*2.35,y+2.9,.13,.4);
    panel(g,"#4c625d",end-8.38,y+4.93,.76,.64);
    rect(g,mint,end-8.19,y+5.12,.38,.16);
  }
  if(index===2){
    rect(g,ink,end+1.36,y-2.6,.6,5.2);
    for(let i=0;i<5;i++)panel(g,"#55656a",end+1.43,y-2.5+i,.42,.88,.08);
    if(made)for(const d of [-1,1]){
      strut(g,ink,.37,end+1.6,y+d*2,end-.35,y,end+1.6,y);
      strut(g,amber,.21,end+1.6,y+d*2,end-.35,y,end+1.6,y);
      strut(g,iron,.24,end+.14,y+d*.5,end+.85,y+d*1.22);
      strut(g,"#dbe1cf",.1,end+.14,y+d*.5,end+.85,y+d*1.22);
      for(const [x0,y0] of [[1.6,d*2],[-.35,0]]){
        disk(g,ink,end+x0,y+y0,.24);disk(g,rim,end+x0,y+y0,.14);
      }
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
    panel(g,iron,x-.52,452.82,1.04,.66);
    disk(g,ink,x,453.15,.28);disk(g,"#d69744",x,453.15,.22);
    const angle=reduced?0:p*Math.PI*6,u=.18*Math.cos(angle),v=.18*Math.sin(angle);
    strut(g,ink,.09,x-u,453.15-v,x+u,453.15+v);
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
