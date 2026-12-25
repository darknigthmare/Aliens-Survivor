// BL-LORE-15 — pictogramme du terminal de fin. Création du jeu (ORI) : formes
// géométriques simples, sans référence à un décor, un personnage ou une
// créature d'une œuvre. Dessin fixe : aucun tirage, aucune horloge.
const INK="#0b1517",BODY="#203335",EDGE="#93b8b0",AMBER="#e2af59",RED="#d9694f";

export function drawEndingTerminal(ctx,w,h,armed=false){
  const u=Math.min(w/120,h/72);
  ctx.save();
  ctx.clearRect(0,0,w,h);
  ctx.translate(w/2-60*u,h/2-36*u);
  ctx.scale(u,u);
  ctx.lineWidth=1.5;ctx.lineJoin="round";
  // Pupitre incliné sur son socle.
  ctx.fillStyle=BODY;ctx.strokeStyle=EDGE;
  ctx.beginPath();ctx.moveTo(14,60);ctx.lineTo(24,40);ctx.lineTo(96,40);ctx.lineTo(106,60);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.fillRect(50,60,20,6);ctx.strokeRect(50,60,20,6);
  // Écran et lignes de texte.
  ctx.fillStyle=INK;ctx.fillRect(30,8,60,28);ctx.strokeRect(30,8,60,28);
  ctx.fillStyle=armed?RED:AMBER;
  for(const [y,width] of [[14,44],[20,30],[26,38]])ctx.fillRect(36,y,width,2);
  // Commande sous capot : relevé une fois la séquence armée.
  ctx.strokeStyle=armed?RED:EDGE;
  ctx.beginPath();ctx.arc(60,50,5,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=armed?RED:BODY;
  ctx.beginPath();ctx.arc(60,50,2.5,0,Math.PI*2);ctx.fill();
  ctx.beginPath();
  if(armed){ctx.moveTo(52,44);ctx.lineTo(48,36);}
  else{ctx.moveTo(52,44);ctx.lineTo(68,44);}
  ctx.stroke();
  // Deux voyants latéraux.
  ctx.fillStyle=armed?RED:AMBER;
  ctx.fillRect(32,48,8,3);ctx.fillRect(80,48,8,3);
  ctx.restore();
}
