import {civilianAction} from "./civilian-actions.mjs";
import {civilianDirection,CIVILIAN_CAMERA} from "./civilian-views.mjs";
import {CIVILIAN_INTERACTION_ATLAS} from "./civilian-interaction-atlas-v151.mjs";
import {CIVILIAN_CONTACT_ATLAS} from "./civilian-contact-atlas-v152.mjs";

export const CIVILIAN_INTERACTION_CACHE=Object.freeze({images:12,bytes:16*1024*1024});
const directions=["east","southeast","south","southwest","west","northwest","north","northeast"],cache=new Map();let bank;
function sources(){
  if(bank)return bank;bank={};
  for(const costume of ["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"]){
    bank[costume]={};
    for(const action of ["door","pickup","protect"]){
      bank[costume][action]={};
      for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"])
        bank[costume][action][direction]=String(new URL(`../assets/characters/nostromo_civilians/v151/interactions/${costume}/${action}/${direction}.webp`,import.meta.url));
    }
  }
  return bank;
}
function drop(key){const item=cache.get(key);if(item){item.image.onload=null;item.image.removeAttribute?.("src")}cache.delete(key)}
let contacts;
function contactSources(){
  if(contacts)return contacts;contacts={};
  for(const costume of ["nostromo_dallas","nostromo_brett","nostromo_parker","nostromo_lambert"]){
    contacts[costume]={};
    for(const kind of ["door","pickup"]){
      contacts[costume][kind]={};
      for(const direction of ["east","southeast","south","southwest","west","northwest","north","northeast"])
        contacts[costume][kind][direction]=String(new URL(`../assets/characters/nostromo_civilians/v152/contacts/${costume}/${kind}/${direction}.webp`,import.meta.url));
    }
  }
  return contacts;
}
export function clearCivilianInteractions(){for(const key of cache.keys())drop(key)}
export function civilianInteractionMetrics(){return {images:cache.size,estimatedPixelBytes:[...cache.values()].reduce((n,item)=>n+item.bytes,0),imageLimit:CIVILIAN_INTERACTION_CACHE.images,byteLimit:CIVILIAN_INTERACTION_CACHE.bytes}}
export function warmCivilianInteraction(costume,kind,heading,contact=false){
  const direction=directions[civilianDirection(heading)],info=(contact?CIVILIAN_CONTACT_ATLAS:CIVILIAN_INTERACTION_ATLAS)[costume]?.[kind]?.[direction];
  if(!info||typeof Image==="undefined")return null;
  const key=contact?contactSources()[costume][kind][direction]:sources()[costume][kind][direction];let item=cache.get(key);
  if(item){cache.delete(key);cache.set(key,item);return {image:item.image,info}}
  const image=new Image();item={image,bytes:info.width*info.height*4};cache.set(key,item);
  image.onload=()=>{if(cache.get(key)===item&&typeof dispatchEvent==="function")dispatchEvent(new Event("civilianinteractionsready"))};image.src=key;
  while(cache.size>CIVILIAN_INTERACTION_CACHE.images||civilianInteractionMetrics().estimatedPixelBytes>CIVILIAN_INTERACTION_CACHE.bytes)drop(cache.keys().next().value);
  return {image,info};
}
export function drawCivilianInteraction(g,run,costume,side=56,reduced=false){
  const action=civilianAction(run);if(!action)return false;
  const art=warmCivilianInteraction(costume,action.kind,action.heading,action.contact);
  if(!art?.image.complete||!art.image.naturalWidth)return false;
  const frame=art.info.frames.find(f=>f.frame===(reduced&&!action.contact?3:action.frame));if(!frame)return false;
  const h=side/CIVILIAN_CAMERA.sine;
  g.save();g.drawImage(art.image,frame.sx,frame.sy,frame.sw,frame.sh,
    -side/2+frame.dx*side/384,-h/2+frame.dy*h/384,frame.sw*side/384,frame.sh*h/384);g.restore();return true;
}
