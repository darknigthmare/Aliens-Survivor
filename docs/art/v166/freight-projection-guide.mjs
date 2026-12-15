// Construct a numerical camera reference. This is a geometric diagram, not a finished game sprite.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const require=createRequire(import.meta.url),dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas}=require(dependencies?dependencies+'/@napi-rs/canvas':'@napi-rs/canvas');
const out=resolve(process.argv[2]??'/workspace/scratch/2169bfb9f440/v166/projection-guide');mkdirSync(out,{recursive:true});
const elevation=35*Math.PI/180,scale=12,s=Math.sin(elevation),c=Math.cos(elevation);
const canvas=createCanvas(1536,1152),ctx=canvas.getContext('2d');
const origin=[192,420],project=([x,y,z])=>[origin[0]+x*scale,origin[1]+(y*s-z*c)*scale];
function poly(points,fill){ctx.beginPath();points.map(project).forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#26363b';ctx.lineWidth=2;ctx.stroke();}
function box(x,y,z,w,d,h,top,front){
 poly([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],top);
 poly([[x,y+d,z+h],[x+w,y+d,z+h],[x+w,y+d,z],[x,y+d,z]],front);
}
// Original design layout: four cases on one pallet, and one small case on the rear-right case.
box(0,0,0,96,96,4,'#59615d','#424846');
box(3,3,4,43.5,43.5,24,'#667581','#3e4f5b');
box(49.5,3,4,43.5,43.5,24,'#7c7b65','#535540');
box(56,12,28,33,20,10,'#8a8872','#62634e');
box(3,49.5,4,43.5,43.5,24,'#7c7b65','#535540');
box(49.5,49.5,4,43.5,43.5,24,'#667581','#3e4f5b');
const strap=(x,a,b,z)=>poly([[x-1.6,a,z],[x+1.6,a,z],[x+1.6,b,z],[x-1.6,b,z]],'#bd9040');
strap(24.75,3,93,28.05);
strap(71.25,3,12,28.05);strap(71.25,12,32,38.05);strap(71.25,32,93,28.05);
poly([[69.65,32,38.05],[72.85,32,38.05],[72.85,32,28.05],[69.65,32,28.05]],'#a47832');
for(const x of [24.75,71.25])poly([[x-1.6,93,28.05],[x+1.6,93,28.05],[x+1.6,96,0],[x-1.6,96,0]],'#a47832');
const metadata={purpose:'Original constructed geometric projection reference for image generation; not a finished sprite, not a canonical measurement.',camera:{elevationDegrees:35,yawDegrees:0,projection:'orthographic',scale},formula:'screenX = originX + x * scale; screenY = originY + (y*sin(35deg)-z*cos(35deg))*scale',footprint:{width:96,depth:96,projectedDepth:96*s,frontWorldY:96,frontCenterPixel:project([48,96,0])},palletHeight:4,mainCaseHeight:24,smallCaseHeight:10,mainCaseFootprint:[43.5,43.5],smallCaseFootprint:[33,20],mainCases:4,smallCases:1,sourceImagesEdited:false,layout:'2 by 2 main cases, smaller case on northeast main case; two north-south straps',dimensions:[1536,1152],origin};
writeFileSync(resolve(out,'freight-projection-guide.png'),canvas.toBuffer('image/png'));
writeFileSync(resolve(out,'freight-projection-guide.json'),JSON.stringify(metadata,null,2)+'\n');
console.log(JSON.stringify({output:out,...metadata}));
