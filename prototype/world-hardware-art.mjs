// Équipements ORI. Les repères sont en mètres, l'axe +x pointe vers l'avant.
export function rect(g,fill,x,y,w,h){
  g.fillStyle=fill;g.fillRect(x,y,w,h);
}
export function disk(g,fill,x,y,r){
  g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
export function strut(g,color,width,...xy){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.stroke();
}

// Plaque pliée à coins coupés. La lèvre haute accroche la lumière et le
// retour inférieur forme une ombre, y compris au recul de la caméra en vol.
export function panel(g,fill,x,y,w,h,r=.1){
  g.beginPath();g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.lineTo(x+w,y+r);
  g.lineTo(x+w,y+h-r);g.lineTo(x+w-r,y+h);g.lineTo(x+r,y+h);
  g.lineTo(x,y+h-r);g.lineTo(x,y+r);g.closePath();
  g.fillStyle=fill;g.fill();
  g.lineWidth=r*.54;g.strokeStyle="#091318";g.stroke();
  strut(g,"#fff4cd87",r*.46,x+r*.35,y+r,x+r,y+r*.35,x+w-r,y+r*.35);
  strut(g,"#081015ab",r*.64,x+r,y+h-r*.5,x+w-r,y+h-r*.5,x+w-r*.38,y+h-r);
}

// Même architecture pour les quatre soufflantes et le groupe électrogène.
// Seules les pales tournent. Le carter, la grille et ses attaches restent fixes.
export function fan(g,x,y,r,phase){
  g.save();g.translate(x,y);g.scale(r,r);
  disk(g,"#081015",0,0,1);disk(g,"#526569",0,0,.9);disk(g,"#112126",0,0,.73);
  g.beginPath();g.arc(0,0,.85,3.54,5.83);g.lineWidth=.11;g.strokeStyle="#d6dace";g.stroke();
  g.save();g.rotate(phase);g.beginPath();
  for(let i=0;i<6;i++){
    g.moveTo(.13,-.09);g.quadraticCurveTo(.47,-.25,.68,-.1);
    g.lineTo(.65,.19);g.lineTo(.14,.07);g.closePath();g.rotate(Math.PI/3);
  }
  g.fillStyle="#80918a";g.fill();g.restore();
  for(const s of [-1,1]){
    strut(g,"#101a1ee6",.09,-.54,s*.54,.54,-s*.54);
    disk(g,"#d8b26e",s*.83,0,.08);
  }
  disk(g,"#081015",0,0,.29);disk(g,"#ca803a",0,0,.2);disk(g,"#ffdb85",0,-.04,.11);
  g.restore();
}
