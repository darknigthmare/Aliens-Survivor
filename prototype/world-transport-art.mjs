// F86 adaptation of details observed on the two filming miniatures listed in
// data/expedition-vehicles.v114.json. Placements follow the existing dorsal PNGs.
import {rect,panel,disk,strut} from "./world-hardware-art.mjs";

export const TRANSPORT_DETAILS=Object.freeze({
  apcEyes:Object.freeze([-1.25,2.77]),
  apcEyeSide:1.22,
  exhaustX:-2.72,
  exhaustSide:2.15
});

export function drawTransportFittings(g,kind){
  g.save();
  if(kind==="apc"){
    // Recessed lifting eyes, not bright role icons, sit on the roof skin.
    for(const x of TRANSPORT_DETAILS.apcEyes)for(const side of [-1,1]){
      const y=side*TRANSPORT_DETAILS.apcEyeSide;
      panel(g,"#282a25",x-.13,y-.07,.26,.14,.035);
      strut(g,"#242721",.052,x-.092,y,x-.065,y-.115,x+.065,y-.115,x+.092,y);
      strut(g,"#b2aa8b",.026,x-.08,y-.01,x-.052,y-.102,x+.061,y-.102,x+.08,y-.01);
      for(const d of [-.109,.109])disk(g,"#b0a78b",x+d,y+.03,.016);
    }
  }else if(kind==="dropship"){
    // Paired dark exhausts remain visible between the cargo shell and tail.
    // Their recessed mouths follow the bronze rims seen in the rear views.
    for(const side of [-1,1]){
      g.save();g.translate(TRANSPORT_DETAILS.exhaustX,side*TRANSPORT_DETAILS.exhaustSide);
      panel(g,"#2a2a27",-.36,-.45,.74,.9,.13);
      panel(g,"#756c57",-.34,-.43,.68,.86,.12);
      panel(g,"#10191a",-.30,-.375,.56,.75,.11);
      g.fillStyle="#3f4540";g.beginPath();g.ellipse(-.07,0,.15,.29,0,0,Math.PI*2);g.fill();
      g.strokeStyle="#a09471";g.lineWidth=.032;g.beginPath();g.ellipse(-.07,0,.12,.255,0,0,Math.PI*2);g.stroke();
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        strut(g,"#6f7565",.028,-.07+Math.cos(a)*.035,Math.sin(a)*.07,-.07+Math.cos(a+.2)*.1,Math.sin(a+.2)*.23);
      }
      disk(g,"#17201f",-.07,0,.07);
      rect(g,"#aaa083",.25,-.25,.026,.5);
      g.restore();
    }
  }
  g.restore();
}
