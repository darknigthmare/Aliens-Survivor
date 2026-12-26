// Costume adaptations for operators that previously reused the full Marine
// suit. Existing named paintings remain the authority for their own outfits.
export const MARINE_UNIFORMS=Object.freeze({
  sergeant_apone:{armoured:true,cloth:"#777259",skin:"#6d4933",helmet:"#5d6550",mark:"rank"},
  robert_frost:{armoured:true,cloth:"#716b50",skin:"#78553e",helmet:"#69694b",mark:"light"},
  cpl_dietrich:{armoured:true,cloth:"#74775b",skin:"#b58d6b",helmet:"#646c51",mark:"medic"},
  lieutenant_gorman:{cloth:"#69745b",skin:"#c29b79",hair:"#3e3024",cap:true},
  cpl_ferro:{cloth:"#4a5548",skin:"#bb8d6a",helmet:"#6f755d",flight:true},
  bishop:{cloth:"#a1aeb0",skin:"#c6a083",hair:"#8c7757"},
  annalee_call:{cloth:"#57483a",skin:"#bc9c85",hair:"#231d1b",jacket:true},
  walter:{cloth:"#9b9d8a",skin:"#c0aa8d",hair:"#b3a17b"},
  class_scout:{armoured:true,cloth:"#647062",helmet:"#515c50",skin:"#a78061",mark:"radio"},
  class_tech:{armoured:true,cloth:"#7b7156",helmet:"#635e48",skin:"#ab8868",mark:"tool"}
});

const line=(g,color,width,...p)=>{
  g.beginPath();g.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  g.strokeStyle=color;g.lineWidth=width;g.lineCap="round";g.lineJoin="round";g.stroke();
};
const oval=(g,color,x,y,rx,ry)=>{
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=color;g.fill();
};
const box=(g,color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
function tone(hex,amount){
  return "#"+[1,3,5].map(i=>Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)+amount)).toString(16).padStart(2,"0")).join("");
}
function fabric(g,hex,x,y,r){
  const ramp=g.createRadialGradient(x,y,3,x+12,y+15,r);
  ramp.addColorStop(0,tone(hex,25));ramp.addColorStop(.35,tone(hex,8));
  ramp.addColorStop(.72,tone(hex,-17));ramp.addColorStop(1,tone(hex,-43));return ramp;
}

function canvas(size){
  if(typeof OffscreenCanvas!=="undefined")return new OffscreenCanvas(size,size);
  if(typeof document==="undefined")return null;
  const c=document.createElement("canvas");c.width=c.height=size;return c;
}

const legPaints=new WeakMap();
function trouserLayer(image,uniform){
  if(uniform.armoured)return image;
  let variants=legPaints.get(image);
  if(!variants){variants=new Map();legPaints.set(image,variants)}
  if(variants.has(uniform.cloth))return variants.get(uniform.cloth);
  const c=canvas(256);if(!c)return image;
  const g=c.getContext("2d");
  g.filter="grayscale(1)";g.drawImage(image,0,0,256,256);g.filter="none";
  g.globalCompositeOperation="source-atop";g.globalAlpha=.66;
  box(g,uniform.cloth,0,0,256,256);g.globalAlpha=1;
  // Keep the painted folds, boots and foot positions of all eight gait cells.
  g.globalCompositeOperation="multiply";g.globalAlpha=.28;g.drawImage(image,0,0,256,256);
  variants.set(uniform.cloth,c);return c;
}

function costume(g,u,source){
  if(u.armoured){
    // Individual worn identifiers, rather than a new generic armour shell.
    if(u.mark==="rank"){
      for(let j=0;j<3;j++)line(g,"#c6bd92",2.6,248,213+j*6,258,218+j*6,268,213+j*6);
      line(g,"#404b3a",4,283,185,305,190);line(g,"#b4b797",1.4,283,184,305,189);
    }
    if(u.mark==="light"){
      line(g,"#252c29",10,340,209,359,209);line(g,"#949b87",5,341,207,359,207);
      box(g,"#d3d8b7",357,205,4,5);
      line(g,"#302c24",3,290,266,301,270,312,266);
    }
    if(u.mark==="medic"){
      box(g,"#82785b",241,282,29,25);box(g,"#c7c1a2",248,286,13,16);
      box(g,"#805149",253,288,3,12);box(g,"#805149",249,292,11,3);
    }
    if(u.mark==="radio"){
      line(g,"#343d35",6,227,208,221,185);line(g,"#8d9c88",1.5,221,185,215,164);
    }
    if(u.mark==="tool"){
      line(g,"#353c31",9,226,268,231,294);line(g,"#9d9680",4,226,268,231,290);
    }
    return;
  }
  // Tailored upper body, sleeves and collar sit under the preserved hands.
  // The head is bare for shipboard synthetics and the officer wears his cap.
  const shade=fabric(g,u.cloth,247,217,96);
  line(g,"#252e29",37,265,215,299,201,343,219,371,235);
  line(g,fabric(g,u.cloth,289,199,92),31,265,215,299,201,343,219,371,235);
  line(g,"#252e29",38,260,280,300,297,344,279,370,264);
  line(g,fabric(g,u.cloth,287,275,79),31,260,280,300,297,344,279,370,264);
  g.beginPath();g.moveTo(225,219);g.bezierCurveTo(243,195,267,191,286,207);
  g.lineTo(302,225);g.bezierCurveTo(312,245,302,270,286,284);
  g.lineTo(252,300);g.bezierCurveTo(230,295,218,269,220,244);g.closePath();
  g.fillStyle=shade;g.fill();
  // Shoulder compression and the soft folds across the back break up the
  // planar silhouette. Lit edges follow the same upper-left light as the art.
  for(const [x,y,a] of [[239,215,1],[231,234,1],[232,271,-1],[249,286,-1],[271,211,1],[278,279,-1]]){
    line(g,"#1b2b2759",3.4,x,y,x+8,y+5*a,x+21,y+7*a);
    line(g,"#e5e8ce66",1.15,x+1,y-2,x+10,y+3*a,x+19,y+5*a);
  }
  line(g,"#172a2357",2.7,303,207,310,215,316,216);
  line(g,"#dce4c952",1.2,304,205,311,212,316,214);
  line(g,"#172a235b",2.6,304,289,314,285,320,278);
  // Fine fabric seams and folds stay attached to the torso through aiming.
  line(g,"#d8dcc553",1.5,242,205,237,239,239,279);
  line(g,"#1e2b2959",2,260,207,255,242,258,276);
  line(g,"#c9d2bd49",2,273,290,291,286,303,279);
  for(let i=0;i<8;i++)line(g,i%2?"#ece5cc20":"#13251d25",1,239+i*5,215+i%3*5,242+i*5,276-i%4*6);
  line(g,"#404e43",4,284,213,284,286);
  line(g,"#c4c6a68c",1.3,286,219,286,280);
  for(const y of [228,245,262])oval(g,"#bbbca1",285,y,1.3,1.3);
  box(g,"#4a5b4b",242,232,26,17);line(g,"#b7c1a078",1.3,244,234,265,234);
  box(g,"#303e34",246,288,30,9);box(g,"#a6ab95",259,290,9,5);
  if(u.jacket){
    line(g,"#ba9b7480",2,255,202,271,231,275,282);
    line(g,"#c4a78065",1.4,232,260,246,274,260,269);
    line(g,"#1b2420",6,301,205,284,219,297,235);
  }
  // Reuse the painting's fold and lighting information as a material shader.
  // It adds no new image export and never changes the source PNG.
  g.save();g.filter="grayscale(1)";g.globalCompositeOperation="soft-light";g.globalAlpha=.48;
  g.drawImage(source,0,0,512,512);g.restore();
  g.save();g.beginPath();g.ellipse(267,249,47,56,0,0,Math.PI*2);g.clip();
  for(let i=0;i<130;i++){
    const x=223+(i*29%92),y=198+(i*37%105);
    line(g,i%2?"#e1ddc626":"#18241e2b",.65,x,y,x+1+(i%3),y+1);
  }
  g.restore();
  // Neck and cranial volume share the Marine's overhead camera.
  const skin=g.createRadialGradient(324,230,4,311,245,36);
  skin.addColorStop(0,"#e0c3a1");skin.addColorStop(.42,u.skin);skin.addColorStop(1,"#645642");
  // The collar folds around the neck, leaving the shirt separate from the
  // scalp. A broad dark ring here would make the operator look armoured.
  oval(g,"#2a382e",301,247,18,31);
  g.beginPath();g.moveTo(284,216);g.lineTo(300,216);g.lineTo(310,229);g.lineTo(294,239);g.closePath();
  g.fillStyle=tone(u.cloth,12);g.fill();
  line(g,tone(u.cloth,30),1.2,285,215,298,217,305,224);
  g.beginPath();g.moveTo(286,277);g.lineTo(301,278);g.lineTo(310,263);g.lineTo(294,253);g.closePath();
  g.fillStyle=tone(u.cloth,-10);g.fill();
  line(g,tone(u.cloth,12),1.2,287,275,299,275,305,267);
  oval(g,skin,315,245,29,34);
  oval(g,"#dec9aa6b",330,244,9,23);oval(g,"#443b3044",308,253,17,25);
  oval(g,u.skin,310,211,8,7);oval(g,u.skin,311,278,8,7);
  if(u.flight){
    oval(g,"#353f32",316,245,34,40);oval(g,fabric(g,u.helmet,303,218,52),317,242,31,36);
    line(g,"#b2b99a73",2,303,218,318,212,334,220);
    for(const y of [211,277]){oval(g,"#28342e",310,y,12,10);oval(g,"#818776",310,y,7,6)}
    line(g,"#242e29",8,341,229,345,254);line(g,"#8c9f96",2,342,229,345,247);
    line(g,"#303f35",3,310,277,327,282,343,272);
  }else{
    const scalp=g.createRadialGradient(306,225,2,309,240,31);
    scalp.addColorStop(0,u.hair);scalp.addColorStop(.65,u.hair);scalp.addColorStop(1,"#292921");
    oval(g,scalp,309,239,28,30);
    for(let i=0;i<48;i++){
      const a=i*2.39996,r=5+23*Math.sqrt(i/48),x=309+r*Math.cos(a),y=239+r*Math.sin(a);
      line(g,i%2?"#d6c69d3d":"#100f1140",.9,x,y,x+3,y+1.6);
    }
    if(u.cap){
      oval(g,"#3b4839",314,240,31,33);oval(g,fabric(g,"#6e7759",304,218,47),315,238,28,29);
      oval(g,"#3b4939",343,241,16,23);line(g,"#b5bc9b7a",1.4,332,218,344,220,352,229);
    }
  }
}

export function drawCarriedWeaponDetails(g,pose,crewId){
  if(pose.startsWith("m41a")){
    const dy=crewId==="dwayne_hicks"?-9:0;
    // Separate rifle barrel and underslung grenade-launcher pump.
    box(g,"#262b28",458,241+dy,34,5);box(g,"#747765",460,241+dy,28,1.3);
    box(g,"#30352e",440,252+dy,47,7);box(g,"#93947a",443,252+dy,41,1.5);
    for(let x=447;x<482;x+=6)box(g,"#161d19",x,254+dy,2,4);
    box(g,"#151d19",383,239+dy,38,5);line(g,"#8c8c68",1.3,381,237+dy,421,237+dy);
    box(g,"#9a4935",425,249+dy,4,3);
  }else if(pose.startsWith("m56")){
    const painted=crewId==="jenette_vasquez"||crewId==="mark_drake",dy=painted?58:0;
    for(let x=420;x<488;x+=11){
      box(g,"#202824",x,247+dy,5,4);box(g,"#858a7a",x+1,246+dy,3,1);
    }
    if(!painted){
      line(g,"#1a2420",7,258,276,302,286,348,268,371,260);
      line(g,"#7f8a7c",3.5,258,275,302,285,348,267,371,259);
      for(const [x,y] of [[258,275],[302,285],[348,267]]){oval(g,"#313d34",x,y,5,5);oval(g,"#a8b09b",x,y,2,2)}
    }
    box(g,"#747d6d",491,251+dy,12,3);
  }else if(pose.startsWith("m240")&&crewId!=="ellen_ripley"){
    // Keep Ripley's taped rifle/incinerator assembly from her own painting.
    box(g,"#474b3f",455,245,47,7);box(g,"#b4b090",458,245,40,1.6);
    line(g,"#26332a",4,433,262,475,262,502,257);
    line(g,"#b39c6f",1.8,433,261,474,261,502,256);
    line(g,"#27312a",4,401,277,398,303,379,313,360,301);
    line(g,"#87846a",1.2,401,277,398,303,379,313,360,301);
    for(const y of [277,295])box(g,"#a8a78d",391,y,11,2);
  }
}

const torsoPaints=new WeakMap();
function torsoLayer(image,uniform,pose,crewId){
  const weapon=/^m(41a|56|240)/.test(pose)&&!(crewId==="ellen_ripley"&&pose.startsWith("m240"));
  if(!uniform&&!weapon)return image;
  let variants=torsoPaints.get(image);
  if(!variants){variants=new Map();torsoPaints.set(image,variants)}
  const key=crewId+":"+pose;
  if(variants.has(key))return variants.get(key);
  const c=canvas(512);if(!c)return image;
  const g=c.getContext("2d");g.drawImage(image,0,0,512,512);
  if(uniform)costume(g,uniform,image);
  drawCarriedWeaponDetails(g,pose,crewId);
  variants.set(key,c);return c;
}

export function drawMarinePart(g,image,angle,side,recoil=0,part="torso",pose="unarmed",crewId="marine"){
  const uniform=MARINE_UNIFORMS[crewId];
  const art=part==="legs"?(uniform?trouserLayer(image,uniform):image):torsoLayer(image,uniform,pose,crewId);
  // Compose once, then apply the same invulnerability flash, pivot and recoil
  // to the whole layer. Material masks never affect the surrounding scene.
  g.save();g.rotate(angle);g.drawImage(art,-side/2-recoil,-side/2,side,side);g.restore();
}
