// Original landing-gear interpretation under the transport's fixed 55° camera.
// Airborne is the authoritative game state. Lift and folding are presentation
// only, stored outside vehicles, driven by game seconds rather than wall time.
const TAU=2*Math.PI,SIN=Math.sin(55*Math.PI/180),COS=Math.cos(55*Math.PI/180),HEIGHT=1/Math.tan(55*Math.PI/180);
// The deployed pad's 0.10 m half-thickness determines the exact ground contact.
export const DROPSHIP_GEAR=Object.freeze({duration:1.6,lift:1.2,phaseBins:33,meshLimit:48,axles:Object.freeze([-4.8,5.4]),mountY:2.15,mountZ:.1+.84*Math.cos(.54)+.8*Math.cos(.34)});
const states=new WeakMap(),meshes=new Map();
let lastDraw=null;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const mix=(a,b,t)=>a+(b-a)*t;
const project=(x,y,z,h)=>({x:x*Math.cos(h)+y*Math.sin(h),y:x*Math.sin(h)-y*Math.cos(h)-z*HEIGHT});
const canonical=air=>({deployment:air?0:1,lift:air?DROPSHIP_GEAR.lift:0});

export function dropshipGearState(v,operation={}){
  const air=!!v.airborne,time=Number.isFinite(operation?.time)?operation.time:null;
  let state=states.get(v);
  if(!state||time!==null&&state.time!==null&&time<state.time){
    state={air,time,start:time,...canonical(air),from:canonical(air),moving:false};states.set(v,state);
  }
  if(air!==state.air){
    state.from={deployment:state.deployment,lift:state.lift};state.air=air;state.start=time;state.moving=true;
  }
  if(operation?.reduced||time===null){Object.assign(state,canonical(air));state.moving=false}
  else if(state.moving){
    const t=clamp((time-state.start)/DROPSHIP_GEAR.duration),end=canonical(air);
    // Lift clear first before folding. On approach, extend before descending.
    const folding=air?smooth(.22,1,t):smooth(0,.64,t),lifting=air?smooth(0,.46,t):smooth(.5,1,t);
    state.deployment=mix(state.from.deployment,end.deployment,folding);
    state.lift=mix(state.from.lift,end.lift,lifting);
    if(t===1)state.moving=false;
  }
  state.time=time;
  const contact=clamp((state.deployment-.94)/.06)*clamp(1-state.lift/.08);
  return {deployment:state.deployment,lift:state.lift,contact,
    phase:state.moving?(air?'retracting':'extending'):(air?'stowed':'landed')};
}
export const dropshipPresentationHeight=v=>states.get(v)?.lift??canonical(!!v.airborne).lift;
export const dropshipGearMetrics=()=>({meshes:meshes.size,meshLimit:DROPSHIP_GEAR.meshLimit,phaseBins:DROPSHIP_GEAR.phaseBins,imageCache:0,lastDraw:lastDraw?{...lastDraw}:null});
export const clearDropshipGearMeshes=()=>meshes.clear();

// Two rigid links per leg. Their lengths do not change during the fold.
export function dropshipLegPose(deployment,x,side){
  const fold=1-clamp(deployment),upper=mix(.54,-1.32,fold),lower=mix(.34,2.35,fold);
  const direction=x<0?1:-1;
  const hip=[x,side*DROPSHIP_GEAR.mountY,DROPSHIP_GEAR.mountZ];
  const knee=[x+direction*.18,hip[1]+side*.84*Math.sin(upper),hip[2]-.84*Math.cos(upper)];
  const ankle=[knee[0]+direction*.16,knee[1]+side*.8*Math.sin(lower),knee[2]-.8*Math.cos(lower)];
  return {hip,knee,ankle,roll:side*fold*1.15,pitch:direction*fold*1.1};
}
const subtract=(a,b)=>a.map((v,i)=>v-b[i]);
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const scale=(a,k)=>a.map(v=>v*k);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>scale(a,1/Math.hypot(...a));
function geometry(h,deployment){
  const faces=[];
  function face(points,rgb){
    const n=unit(cross(subtract(points[1],points[0]),subtract(points[2],points[0])));
    const nx=n[0]*Math.cos(h)+n[1]*Math.sin(h),ny=-n[0]*Math.sin(h)+n[1]*Math.cos(h);
    if(-ny*COS+n[2]*SIN<=.0001)return;
    const light=Math.max(0,-.36*nx-.5*ny+.79*n[2]),k=.36+.74*light;
    faces.push({points:points.map(p=>project(...p,h)),fill:'rgb('+rgb.map(v=>Math.round(clamp(v*k,0,255))).join(',')+')',
      depth:points.reduce((sum,[x,y,z])=>sum+(-x*Math.sin(h)+y*Math.cos(h))*COS-z*SIN,0)/points.length});
  }
  function tube(a,b,r,rgb){
    const axis=unit(subtract(b,a)),u=unit(cross(axis,Math.abs(axis[2])>.94?[1,0,0]:[0,0,1])),w=cross(axis,u);
    const ring=center=>Array.from({length:8},(_,i)=>add(center,add(scale(u,r*Math.cos(i*TAU/8)),scale(w,r*Math.sin(i*TAU/8)))));
    const first=ring(a),last=ring(b);
    for(let i=0;i<8;i++){const j=(i+1)%8;face([first[i],first[j],last[j],last[i]],rgb)}
    face(first.slice().reverse(),rgb);face(last,rgb);
  }
  function axes(roll,pitch=0){
    return [[Math.cos(pitch),0,-Math.sin(pitch)],[Math.sin(pitch)*Math.sin(roll),Math.cos(roll),Math.cos(pitch)*Math.sin(roll)],[Math.sin(pitch)*Math.cos(roll),-Math.sin(roll),Math.cos(pitch)*Math.cos(roll)]];
  }
  function solid(center,long,wide,thick,roll,rgb,pitch=0){
    const [x,y,z]=axes(roll,pitch);
    const points=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([a,b,c])=>add(center,add(scale(x,a*long/2),add(scale(y,b*wide/2),scale(z,c*thick/2)))));
    for(const indices of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])face(indices.map(i=>points[i]),rgb);
  }
  for(const x of DROPSHIP_GEAR.axles)for(const side of [-1,1]){
    const {hip,knee,ankle,roll,pitch}=dropshipLegPose(deployment,x,side);
    solid(hip,.58,.38,.28,0,[100,108,88]);
    tube(hip,knee,.12,[106,115,98]);tube(knee,ankle,.095,[145,154,134]);
    // A diagonal brace and telescoping piston articulate with the rigid links.
    const brace=[x+(x<0?-.36:.36),side*2.08,1.42],piston=knee.map((v,i)=>mix(v,ankle[i],.3));
    tube(brace,knee,.062,[69,81,69]);tube(knee,piston,.13,[59,73,62]);
    tube([knee[0],knee[1]-.16,knee[2]],[knee[0],knee[1]+.16,knee[2]],.16,[86,99,81]);
    const [padX,,padZ]=axes(roll,pitch),onPad=(offset,height)=>add(ankle,add(scale(padX,offset),scale(padZ,height)));
    solid(ankle,1.16,.72,.2,roll,[48,59,48],pitch);
    solid(onPad(0,.108),.96,.52,.025,roll,[102,109,88],pitch);
    for(const offset of [-.3,0,.3])solid(onPad(offset,.125),.035,.52,.018,roll,[57,70,56],pitch);
    // Bay door folds inward under the belly, without painting over the hull.
    const fold=1-deployment;
    solid([x-.25,side*(2.12+.32*deployment),1.01+.15*fold],1.28,.58,.065,side*deployment*.82,[75,83,65]);
  }
  return faces.sort((a,b)=>b.depth-a.depth);
}
function mesh(heading,deployment){
  const cap=((Math.round(heading/(Math.PI/8))%16)+16)%16,phase=Math.round(clamp(deployment)*(DROPSHIP_GEAR.phaseBins-1)),key=cap+':'+phase;
  if(meshes.has(key)){const found=meshes.get(key);meshes.delete(key);meshes.set(key,found);return found}
  const value=geometry(cap*Math.PI/8,phase/(DROPSHIP_GEAR.phaseBins-1));meshes.set(key,value);
  while(meshes.size>DROPSHIP_GEAR.meshLimit)meshes.delete(meshes.keys().next().value);
  return value;
}
export function drawDropshipGear(g,v,state){
  const h=Math.round((Number.isFinite(v.heading)?v.heading:0)/(Math.PI/8))*Math.PI/8;
  lastDraw={...state,heading:h,airborne:!!v.airborne};
  const flight=clamp(state.lift/DROPSHIP_GEAR.lift);
  // The footprint and contact darkening remain on the ground, never on a
  // translated copy of the body PNG. Only the mechanism is lifted with it.
  g.save();g.translate(flight*2,flight*3.8);
  g.fillStyle=flight?'#07111639':'#07111648';g.beginPath();
  for(let i=0;i<32;i++){
    const a=i*TAU/32,p=project(11.8*Math.cos(a),4.55*Math.sin(a),0,h);
    i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y);
  }
  g.closePath();g.fill();g.restore();
  if(state.contact>0)for(const x of DROPSHIP_GEAR.axles)for(const side of [-1,1]){
    const {ankle}=dropshipLegPose(1,x,side),p=project(ankle[0],ankle[1],0,h);
    g.save();g.globalAlpha*=state.contact;g.fillStyle='#020806a6';g.beginPath();g.ellipse(p.x,p.y,.69,.34,0,0,TAU);g.fill();g.restore();
  }
  g.save();g.translate(0,-state.lift*HEIGHT);
  for(const face of mesh(h,state.deployment)){
    g.beginPath();face.points.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath();g.fillStyle=face.fill;g.fill();
  }
  g.restore();
}
