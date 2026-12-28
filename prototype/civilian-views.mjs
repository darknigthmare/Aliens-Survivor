// Original articulated costume layers under a fixed oblique world camera.
// Every view is authored from geometry. Heading selection never rotates PNGs.
export const CIVILIAN_CAMERA=Object.freeze({elevation:65,sine:Math.sin(65*Math.PI/180),span:2.65,pivot:[.5,.5]});
export const CIVILIAN_CACHE_LIMITS=Object.freeze({images:24,tintSurfaces:16,tintSize:256});
const directions=["east","southeast","south","southwest","west","northwest","north","northeast"];
export const civilianDirection=angle=>((Math.round((Number.isFinite(angle)?angle:0)/(Math.PI/4))%8)+8)%8;
export const civilianGait=pose=>/^(walk|strafe_left|strafe_right|backward)_[0-7]$/.test(pose)?pose:"walk_0";
export function civilianLocomotion(twist,frame){
  const angle=Math.atan2(Math.sin(twist),Math.cos(twist)),amount=Math.abs(angle),phase=((frame%8)+8)%8;
  if(amount<=Math.PI/4)return null;
  const motion=amount>=Math.PI*.75?"backward":angle<0?"strafe_left":"strafe_right";
  const axis=motion==="backward"?Math.sign(angle)*Math.PI:Math.sign(angle)*Math.PI/2;
  return {pose:motion+"_"+phase,hipOffset:angle-axis};
}
let bank;
const retained=new Map(),tinted=new Map(),imageKeys=new WeakMap();
function sources(){
  if(bank)return bank;
  const torso={},legs={};
  for(const costume of ["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"]){
    torso[costume]={};
    for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"]){
      torso[costume][direction]=String(new URL(`../assets/characters/nostromo_civilians/v151/torsos/${costume}/${direction}.webp`,import.meta.url));
    }
  }
  for(const pose of ["walk_0","walk_1","walk_2","walk_3","walk_4","walk_5","walk_6","walk_7"]){
    legs[pose]={};
    for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"]){
      legs[pose][direction]=String(new URL(`../assets/characters/nostromo_civilians/v148/legs/${pose}/${direction}.webp`,import.meta.url));
    }
  }
  for(const motion of ["strafe_left","strafe_right","backward"]){
    for(const frame of ["0","1","2","3","4","5","6","7"]){
      const pose=motion+"_"+frame;legs[pose]={};
      for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"]){
        legs[pose][direction]=String(new URL(`../assets/characters/nostromo_civilians/v149/legs/${motion}_${frame}/${direction}.webp`,import.meta.url));
      }
    }
  }
  return bank={torso,legs};
}
const ready=im=>!!(im?.complete&&im.naturalWidth);
function discard(key){
  const image=retained.get(key);retained.delete(key);
  if(image)image.onload=null;
  image?.removeAttribute?.("src");
  for(const name of tinted.keys())if(name.startsWith(key+"|"))tinted.delete(name);
}
function demand(key){
  if(typeof Image==="undefined")return null;
  let im=retained.get(key);
  if(im){retained.delete(key);retained.set(key,im);return im}
  im=new Image();
  im.onload=()=>{
    if(retained.get(key)===im&&typeof globalThis.dispatchEvent==="function")
      globalThis.dispatchEvent(new Event("civilianviewsready"));
  };
  imageKeys.set(im,key);retained.set(key,im);im.src=key;
  while(retained.size>CIVILIAN_CACHE_LIMITS.images)discard(retained.keys().next().value);
  return im;
}
export function clearCivilianViews(){for(const key of retained.keys())discard(key);tinted.clear();}
export function civilianViewMetrics(){
  return {retainedImages:retained.size,tintSurfaces:tinted.size,
    retainedDecodedBytesEstimate:[...retained.values()].reduce((n,im)=>n+(im.naturalWidth||0)*(im.naturalHeight||0)*4,0)+[...tinted.values()].reduce((n,c)=>n+c.width*c.height*4,0),
    imageLimit:CIVILIAN_CACHE_LIMITS.images,tintLimit:CIVILIAN_CACHE_LIMITS.tintSurfaces};
}

function trouserPaint(image,uniform){
  const colour=uniform.trousers||uniform.cloth,key=imageKeys.get(image)+"|"+colour;
  let c=tinted.get(key);
  if(c){tinted.delete(key);tinted.set(key,c);return c}
  const size=CIVILIAN_CACHE_LIMITS.tintSize;
  if(typeof OffscreenCanvas!=="undefined")c=new OffscreenCanvas(size,size);
  else if(typeof document!=="undefined"){c=document.createElement("canvas");c.width=c.height=size}
  else return image;
  const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(image,0,0,size,size);
  // Tint cloth by its existing luminance. Dark boot pixels stay dark instead
  // of receiving an opaque wash of the trouser colour.
  if(!g.getImageData||!g.putImageData)return image;
  const data=g.getImageData(0,0,size,size),p=data.data,target=[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16));
  for(let i=0;i<p.length;i+=4){
    if(!p[i+3])continue;
    const luminance=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2],amount=Math.max(0,Math.min(1,(luminance-58)/45));
    for(let k=0;k<3;k++)p[i+k]=Math.round(p[i+k]*(1-amount)+Math.min(255,p[i+k]*target[k]/155)*amount);
  }
  g.putImageData(data,0,0);tinted.set(key,c);
  while(tinted.size>CIVILIAN_CACHE_LIMITS.tintSurfaces)tinted.delete(tinted.keys().next().value);
  return c;
}

export function civilianFrame(part,pose,costume,angle){
  const views=sources();if(!views.torso[costume])return null;
  const direction=directions[civilianDirection(angle)];
  const im=demand(part==="legs"?views.legs[civilianGait(pose)][direction]:views.torso[costume][direction]);
  if(part==="legs"&&/^(walk|strafe_left|strafe_right|backward)_[0-7]$/.test(pose)){
    const split=pose.lastIndexOf("_"),next=pose.slice(0,split+1)+((Number(pose.slice(split+1))+1)%8);demand(views.legs[next][direction]);
  }
  return ready(im)?im:null;
}

export function drawCivilianPart(g,angle,side,recoil,part,pose,costume,uniform,weapon){
  const frame=civilianFrame(part,pose,costume,angle);if(!frame)return false;
  const art=part==="legs"?trouserPaint(frame,uniform):frame;
  const h=side/CIVILIAN_CAMERA.sine;
  // The common source waist remains the pivot. Legs and torso can face
  // independent headings without copying a second body into the scene.
  g.save();g.drawImage(art,-side/2-recoil,-h/2,side,h);g.restore();
  if(part==="torso"){
    const heading=civilianDirection(angle)*Math.PI/4,height=.16/Math.tan(65*Math.PI/180)*side/CIVILIAN_CAMERA.span;
    // The carried fitting has the same 1.10 m hand plane as the rig. Its
    // elevated origin remains north of the waist through every heading.
    g.save();g.translate(-height*Math.sin(heading),-height*(1-Math.cos(heading)));
    g.rotate(heading);g.scale(side/512,side/512);
    g.translate(-256,-256);g.translate(256,256);g.scale(.65,.65);g.translate(-256,-256);
    if(pose.startsWith("nostromo_incinerator")){
      // The old painted rifle supplied this receiver. The independent torso
      // has no baked weapon, so its body and grip are now a separate fitting.
      const shade=g.createLinearGradient(0,231,0,269);shade.addColorStop(0,"#a0a997");shade.addColorStop(.4,"#66766a");shade.addColorStop(1,"#364c43");
      g.beginPath();g.moveTo(337,238);g.lineTo(390,234);g.lineTo(411,240);g.lineTo(411,258);g.lineTo(344,265);g.lineTo(337,256);g.closePath();g.fillStyle=shade;g.fill();
      g.fillStyle="#263c33";g.fillRect(382,252,11,30);g.fillStyle="#a6ac91";g.fillRect(386,255,2,23);
      g.strokeStyle="#d0d0b1";g.lineWidth=1.5;g.beginPath();g.moveTo(340,239);g.lineTo(389,236);g.lineTo(407,242);g.stroke();
    }
    weapon(g,pose,costume);g.restore();
  }
  return true;
}
