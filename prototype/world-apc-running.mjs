// Presentation-only running gear. Tire polygons are rotated in three dimensions
// before projection. Their phase follows signed ground travel, never wall time.
const TAU=2*Math.PI,SINE=Math.sin(55*Math.PI/180),COSINE=Math.cos(55*Math.PI/180),HEIGHT=1/Math.tan(55*Math.PI/180);
const states=new WeakMap(),wheels=new Map(),WHEEL_PIXELS=128,WHEEL_SPAN=2.6,WHEEL_LIMIT=64;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=v=>((v%TAU)+TAU)%TAU;
export const APC_AXLES=Object.freeze([-2.95,2.85]);
export const APC_WHEEL_RADIUS=.91;
const localHeading=v=>Math.round((Number.isFinite(v.heading)?v.heading:0)/(Math.PI/8))*Math.PI/8;
const project=(x,y,z,h)=>({x:x*Math.cos(h)+y*Math.sin(h),y:x*Math.sin(h)-y*Math.cos(h)-z*HEIGHT});

export function apcRunningState(v,operation={}){
  let state=states.get(v);
  const time=Number.isFinite(operation?.time)?operation.time:null;
  if(!state){
    state={x:v.x,y:v.y,heading:v.heading,speed:v.speed,time,phase:0,heave:0,velocity:0,road:[0,0,0,0]};
    states.set(v,state);
  }
  const dx=v.x-state.x,dy=v.y-state.y,distance=Math.hypot(dx,dy);
  const delta=Math.atan2(Math.sin(v.heading-state.heading),Math.cos(v.heading-state.heading));
  const middle=state.heading+delta/2;
  const travelled=dx*Math.cos(middle)+dy*Math.sin(middle);
  if(Number.isFinite(travelled)&&distance<8)state.phase=wrap(state.phase+travelled/APC_WHEEL_RADIUS);
  const elapsed=time!==null&&state.time!==null?time-state.time:0;
  const dt=elapsed>0&&elapsed<.16?Math.min(elapsed,.05):0;
  if(operation?.reduced){state.heave=state.velocity=0;state.road.fill(0)}
  else if(dt){
    const h=localHeading(v),speed=Math.min(1,Math.abs(v.speed)/12);
    let sum=0,index=0;
    for(const x of APC_AXLES)for(const side of [-1,1]){
      const p=project(x,side*1.68,0,h),wx=v.x+p.x,wy=v.y+p.y;
      const road=speed*(.018*Math.sin(wx*2.7+wy*1.3)+.008*Math.sin(wx*4.1-wy*3.7));
      state.road[index++]=road;sum+=road;
    }
    // Damped sprung mass above four road contacts. It settles after braking
    // while repeated renders of the same paused time leave it untouched.
    const target=sum/4;
    state.velocity+=((target-state.heave)*90-state.velocity*14)*dt;
    state.heave=clamp(state.heave+state.velocity*dt,-.055,.055);
  }
  state.x=v.x;state.y=v.y;state.heading=v.heading;state.speed=v.speed;state.time=time;
  return {phase:operation?.reduced?0:state.phase,heave:state.heave,road:state.road.slice()};
}
export const apcPresentationHeight=v=>states.get(v)?.heave??0;
export const apcWheelCacheInfo=()=>({entries:wheels.size,limit:WHEEL_LIMIT,pixels:WHEEL_PIXELS,estimatedBytes:wheels.size*WHEEL_PIXELS*WHEEL_PIXELS*4});
export const clearApcWheelCache=()=>wheels.clear();

function color(rgb,normal,h){
  const nx=normal[0]*Math.cos(h)+normal[1]*Math.sin(h),ny=-normal[0]*Math.sin(h)+normal[1]*Math.cos(h);
  const light=Math.max(0,-.36*nx-.5*ny+.79*normal[2]),k=.4+.69*light;
  return 'rgb('+rgb.map(v=>Math.round(clamp(v*k,0,255))).join(',')+')';
}
function tireGeometry(h,phase,side){
  const faces=[],radial=20;
  function face(points,normal,rgb){
    const ny=-normal[0]*Math.sin(h)+normal[1]*Math.cos(h);
    if(-ny*COSINE+normal[2]*SINE<=.001)return;
    const projected=points.map(p=>project(...p,h));
    const depth=points.reduce((n,[x,y,z])=>n+(-x*Math.sin(h)+y*Math.cos(h))*COSINE-z*SINE,0)/points.length;
    faces.push({points:projected,depth,fill:color(rgb,normal,h)});
  }
  const rings=[[-.27,.78],[-.23,.91],[.23,.91],[.27,.78]];
  for(let j=0;j<rings.length-1;j++)for(let i=0;i<radial;i++){
    const a=TAU*i/radial,b=TAU*(i+1)/radial,m=(a+b)/2,[y1,r1]=rings[j],[y2,r2]=rings[j+1];
    const normal=[Math.sin(m),j===0?-.55:j===2?.55:0,Math.cos(m)],length=Math.hypot(...normal);
    face([[r1*Math.sin(a),y1,r1*Math.cos(a)],[r1*Math.sin(b),y1,r1*Math.cos(b)],[r2*Math.sin(b),y2,r2*Math.cos(b)],[r2*Math.sin(a),y2,r2*Math.cos(a)]],normal.map(v=>v/length),[58,64,56]);
  }
  function cap(y,r,rgb,s){
    face(Array.from({length:radial},(_,i)=>{const a=TAU*i/radial;return[r*Math.sin(a),y,r*Math.cos(a)]}),[0,s,0],rgb);
  }
  function rim(r1,y1,r2,y2,rgb){
    for(let i=0;i<radial;i++){
      const a=i*TAU/radial,b=(i+1)*TAU/radial,m=(a+b)/2,dy=Math.abs(y2-y1);
      const n=[dy*Math.sin(m),side*(r1-r2),dy*Math.cos(m)],length=Math.hypot(...n);
      face([[r1*Math.sin(a),y1,r1*Math.cos(a)],[r1*Math.sin(b),y1,r1*Math.cos(b)],[r2*Math.sin(b),y2,r2*Math.cos(b)],[r2*Math.sin(a),y2,r2*Math.cos(a)]],n.map(v=>v/length),rgb);
    }
  }
  cap(-.271,.78,[34,40,34],-1);cap(.271,.78,[34,40,34],1);
  rim(.70,side*.273,.65,side*.32,[137,139,105]);
  cap(side*.322,.65,[112,117,86],side);
  rim(.48,side*.324,.44,side*.35,[77,87,63]);cap(side*.352,.44,[83,92,67],side);
  rim(.22,side*.354,.20,side*.375,[122,127,93]);cap(side*.377,.20,[106,115,82],side);
  for(let i=0;i<24;i++){
    const a=i*TAU/24+phase,lo=a-.058,hi=a+.058;
    const point=(angle,y,r)=>[r*Math.sin(angle),y,r*Math.cos(angle)];
    face([point(lo,-.265,.953),point(hi,-.265,.953),point(hi,.265,.953),point(lo,.265,.953)],[Math.sin(a),0,Math.cos(a)],[80,85,72]);
    for(const [angle,s] of [[lo,-1],[hi,1]])face([point(angle,-.265,.91),point(angle,.265,.91),point(angle,.265,.953),point(angle,-.265,.953)],[s*Math.cos(angle),0,-s*Math.sin(angle)],[41,48,41]);
  }
  for(let i=0;i<10;i++){
    const a=i*TAU/10+phase,x=.57*Math.sin(a),z=.57*Math.cos(a),r=.035;
    const vertices=Array.from({length:6},(_,j)=>{const b=j*TAU/6;return[x+r*Math.sin(b),side*.356,z+r*Math.cos(b)]});
    face(vertices,[0,side,0],[193,184,139]);
    for(let j=0;j<6;j++){
      const first=vertices[j],next=vertices[(j+1)%6],m=(j+.5)*TAU/6;
      face([[first[0],side*.323,first[2]],[next[0],side*.323,next[2]],next,first],[Math.sin(m),0,Math.cos(m)],[100,107,78]);
    }
  }
  return faces.sort((a,b)=>b.depth-a.depth);
}
function paintTire(g,h,phase,side){
  for(const face of tireGeometry(h,phase,side)){
    g.beginPath();face.points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
    g.closePath();g.fillStyle=face.fill;g.fill();
  }
}
function canvas(){
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(WHEEL_PIXELS,WHEEL_PIXELS);
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=c.height=WHEEL_PIXELS;return c;
}
function tireImage(h,phase,side){
  const heading=((Math.round(h/(Math.PI/8))%16)+16)%16,step=Math.floor(wrap(phase)*32/TAU),key=heading+':'+step+':'+side;
  if(wheels.has(key)){const found=wheels.get(key);wheels.delete(key);wheels.set(key,found);return found}
  const c=canvas();if(!c)return null;
  const g=c.getContext('2d');g.translate(WHEEL_PIXELS/2,WHEEL_PIXELS/2);g.scale(WHEEL_PIXELS/WHEEL_SPAN,WHEEL_PIXELS/WHEEL_SPAN);
  paintTire(g,h,step*TAU/32,side);
  wheels.set(key,c);if(wheels.size>WHEEL_LIMIT)wheels.delete(wheels.keys().next().value);
  return c;
}
export function drawApcRunning(g,v,state){
  const h=localHeading(v),contacts=[];let index=0;
  // The lower frame belongs behind the near tires. Keeping it outside the
  // hull PNG prevents that otherwise-hidden frame from masking their hubs.
  const frame=[[-4.37,-1.325],[4.13,-1.325],[4.13,1.325],[-4.37,1.325]];
  for(let i=0;i<4;i++){
    const a=frame[i],b=frame[(i+1)%4],points=[project(...a,.305+state.heave,h),project(...b,.305+state.heave,h),project(...b,.835+state.heave,h),project(...a,.835+state.heave,h)];
    g.beginPath();points.forEach((p,j)=>j?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=i%2?'#1f2c23':'#17241b';g.fill();
  }
  for(const x of APC_AXLES)for(const side of [-1,1]){
    const road=state.road[index++],center=project(x,side*1.68,.9+road,h),ground=project(x,side*1.68,0,h);
    contacts.push({x,side,road,center,ground,depth:(-x*Math.sin(h)+side*1.68*Math.cos(h))*COSINE});
  }
  contacts.sort((a,b)=>b.depth-a.depth);
  for(const {x,side,road,center,ground} of contacts){
    // Contacts stay on the ground while the chassis moves on its springs.
    g.fillStyle='#0308066e';g.beginPath();g.ellipse(ground.x,ground.y+.035,.74,.19,0,0,TAU);g.fill();
    const low=project(x,side*1.37,.88+road,h),high=project(x,side*1.35,1.51+state.heave,h);
    g.strokeStyle='#142017';g.lineWidth=.11;g.beginPath();g.moveTo(low.x,low.y);g.lineTo(high.x,high.y);g.stroke();
    g.strokeStyle='#c2c2a0';g.lineWidth=.045;g.stroke();
    g.strokeStyle='#515e48';g.lineWidth=.035;g.beginPath();
    for(let i=0;i<=12;i++){
      const t=i/12,u=low.x+(high.x-low.x)*t+Math.sin(i*Math.PI/2)*.07,w=low.y+(high.y-low.y)*t;
      i?g.lineTo(u,w):g.moveTo(u,w);
    }
    g.stroke();
    const im=tireImage(h,state.phase,side);
    if(im)g.drawImage(im,center.x-WHEEL_SPAN/2,center.y-WHEEL_SPAN/2,WHEEL_SPAN,WHEEL_SPAN);
    else {g.save();g.translate(center.x,center.y);paintTire(g,h,state.phase,side);g.restore()}
  }
}
