// BL-LORE-25 — dessin du générateur principal de la base. Création du jeu
// (ORI) : un socle, un carter, des ailettes et un voyant, en formes
// géométriques simples, sans référence à un décor ou à un engin d'une œuvre.
// Coordonnées en mètres, dans le repère de la carte. Aucun tirage.
import {GENERATOR,generatorState,generatorShare,generatorPercent} from "./world-generator.mjs";
import {drawIndividualSprite} from "./individual-sprites-v145.mjs";
import {contextProjection} from "./mission-projection.mjs";
import {generatorObliqueArtwork,drawGeneratorArtwork,drawGeneratorGlass,generatorLabelGroundY} from "./generator-art-v161.mjs";

const INK="#0b1517",BODY="#263a3c",EDGE="#93b8b0",AMBER="#e2af59",RED="#d9694f",MINT="#98e6c8",DEAD="#3a3d3c";
const near=(x,y,c,rx,ry)=>x>=c.x-rx&&x<=c.x+c.w+rx&&y>=c.y-ry&&y<=c.y+c.h+ry;

export function drawGenerator(g,s,c,reduced=false,paintActor,paintOverlay){
  const state=generatorState(s);
  if(!state||s.zone!==GENERATOR.zone)return;
  const share=generatorShare(s),alive=state.hp>0,r=GENERATOR.radius;
  const tone=!alive?DEAD:share>=1?MINT:share>GENERATOR.low?AMBER:RED;
  const verticalScale=c.verticalScale??1,labelY=-r*1.1-.35;
  const name=alive?"GÉNÉRATEUR · "+generatorPercent(s)+" %":"GÉNÉRATEUR · DÉTRUIT";
  const art=generatorObliqueArtwork(g,alive?"prop_base_generator":"prop_base_generator_destroyed",r*2.6);
  if(art){
    const liftedLabel=generatorLabelGroundY(art,c.scale,labelY);
    const marginX=Math.max(4,(name.length*11/2+8)/c.scale,Math.abs(art.bounds.left),Math.abs(art.bounds.right));
    const marginY=Math.max(4,Math.abs(art.bounds.top)/art.verticalScale,Math.abs(art.bounds.bottom)/art.verticalScale,
      -liftedLabel+16/(c.scale*art.verticalScale));
    if(!near(GENERATOR.x,GENERATOR.y,c,marginX,marginY))return;
    const body=()=>{
      g.save();g.translate(GENERATOR.x,GENERATOR.y);
      drawGeneratorArtwork(g,art);
      if(alive){
        const pulse=reduced?1:.75+.25*Math.sin(s.time*(share>GENERATOR.low?2:7));
        drawGeneratorGlass(g,art,tone,pulse);
      }
      g.restore();
    };
    const label=()=>{
      g.save();g.translate(GENERATOR.x,GENERATOR.y+liftedLabel);g.scale(1/c.scale,1/(c.scale*art.verticalScale));
      g.font="bold 11px monospace";g.textAlign="center";
      const width=g.measureText(name).width+16;
      g.fillStyle="#061214ee";g.fillRect(-width/2,-16,width,19);
      g.fillStyle=tone===DEAD?"#9aa09c":tone;g.fillText(name,0,-3);
      if(alive&&share<1){
        g.fillStyle=INK;g.fillRect(-width/2,4,width,3);
        g.fillStyle=tone;g.fillRect(-width/2,4,width*share,3);
      }
      g.restore();
    };
    if(paintActor)paintActor(GENERATOR.y,body);else body();
    if(paintOverlay)paintOverlay(label);else label();
    return;
  }
  // The label extends beyond the ground footprint at distant vehicle zooms.
  // One font-em per glyph is a conservative bound without measuring offscreen.
  const marginX=Math.max(4,(name.length*11/2+8)/c.scale);
  const marginY=Math.max(4,-labelY+16/(c.scale*verticalScale));
  if(!near(GENERATOR.x,GENERATOR.y,c,marginX,marginY))return;
  g.save();
  g.translate(GENERATOR.x,GENERATOR.y);
  const painted=contextProjection(g)!=="three-quarter"&&
    drawIndividualSprite(g,alive?"prop_base_generator":"prop_base_generator_destroyed",{x:0,y:0,width:r*2.6});
  if(!painted){
  // Socle carré et ombre portée.
  g.fillStyle="#0206089a";g.fillRect(-r*1.1+.12,-r*1.1+.14,r*2.2,r*2.2);
  g.fillStyle=INK;g.fillRect(-r*1.1,-r*1.1,r*2.2,r*2.2);
  // Carter octogonal.
  g.fillStyle=alive?BODY:DEAD;g.strokeStyle=alive?EDGE:"#6b6f6c";g.lineWidth=.07;g.lineJoin="round";
  g.beginPath();
  for(let i=0;i<8;i++){
    const a=Math.PI/8+i*Math.PI/4;
    g[i?"lineTo":"moveTo"](Math.cos(a)*r,Math.sin(a)*r);
  }
  g.closePath();g.fill();g.stroke();
  // Ailettes de refroidissement : trois traits de chaque côté.
  g.strokeStyle=alive?EDGE:"#6b6f6c";g.lineWidth=.06;g.beginPath();
  for(const side of [-1,1])for(const y of [-.36,0,.36]){
    g.moveTo(side*.52,y);g.lineTo(side*.96,y);
  }
  g.stroke();
  }
  // Noyau et voyant d'état. Le battement s'arrête en animation réduite.
  const pulse=alive&&!reduced?.75+.25*Math.sin(s.time*(share>GENERATOR.low?2:7)):1;
  if(alive||!painted){
  g.fillStyle=INK;g.beginPath();g.arc(0,0,.42,0,Math.PI*2);g.fill();
  g.globalAlpha=pulse;g.fillStyle=tone;g.beginPath();g.arc(0,0,.26,0,Math.PI*2);g.fill();
  g.globalAlpha=1;
  }
  if(!alive&&!painted){
    // Détruit : deux fractures sur le carter.
    g.strokeStyle=INK;g.lineWidth=.1;g.beginPath();
    g.moveTo(-.9,-.5);g.lineTo(-.2,-.1);g.lineTo(-.5,.7);
    g.moveTo(.8,-.7);g.lineTo(.3,.1);g.lineTo(.8,.6);g.stroke();
  }
  // Étiquette et jauge, à taille d'écran constante.
  g.translate(0,labelY);g.scale(1/c.scale,1/(c.scale*verticalScale));
  g.font="bold 11px monospace";g.textAlign="center";
  const width=g.measureText(name).width+16;
  g.fillStyle="#061214ee";g.fillRect(-width/2,-16,width,19);
  g.fillStyle=tone===DEAD?"#9aa09c":tone;g.fillText(name,0,-3);
  if(alive&&share<1){
    g.fillStyle=INK;g.fillRect(-width/2,4,width,3);
    g.fillStyle=tone;g.fillRect(-width/2,4,width*share,3);
  }
  g.restore();
}
