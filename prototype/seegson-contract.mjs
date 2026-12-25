import {lureCapacity} from "./noisemaker.mjs";
import {signalField} from "./field-cues.mjs";

export const SEEGSON_MISSION="mission_seegson_lockdown";
export const BATON="weapon_stun_baton";
// BL-LORE-07 : la matraque électrique vient d'Alien: Isolation (G14). Elle reste propre au contrat de Sévastopol.
export const BATON_SOURCE="G14";
export const SEEGSON_UPGRADES=Object.freeze({
  "seegson:charge":"Charge de contact",
  "seegson:capacitor":"Condensateur de champ",
  "seegson:insulation":"Doublure isolante"
});
const tile=(x,y)=>Object.freeze({x:(x+.5)*32,y:(y+.5)*32});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const STATION=Object.freeze({
  start:tile(8,21),bench:tile(13,20),exit:tile(51,19),terminal:tile(41,17),gate:tile(46,19),
  lockers:[{...tile(22,12),id:"relay",name:"Relais de maintenance"},
    {...tile(30,29),id:"cell",name:"Cellule de réserve"}],
  sentries:[tile(24,15),tile(31,27),tile(40,21)]
});

export function stationGrid(cols,rows,powered) {
  const map=new Uint8Array(rows*cols);
  function rect(x,y,w,h,v=1) {
    for(let j=y;j<y+h;j++)map.fill(v,j*cols+x,j*cols+x+w);
  }
  rect(4,16,12,11); rect(15,20,20,3);
  rect(18,9,11,8); rect(20,15,3,7);
  rect(24,26,12,7); rect(26,21,3,7);
  rect(32,13,14,14); rect(35,17,2,2,0);rect(39,23,2,2,0);
  rect(44,18,5,3);rect(48,15,8,9);
  if(!powered)rect(46,18,1,3,0);
  return map;
}
export const stationInitial=()=>({
  parts:[],upgrade:null,device:"empty",gadget:null,unlocked:false,
  batonAt:-1,batonHeading:0,batonHit:false,deployAt:-1,interactAt:-1
});
export const empRadius=s=>s.station.upgrade==="seegson:capacitor"?172:112;
export const empDuration=s=>s.station.upgrade==="seegson:capacitor"?300:184;
export const batonDuration=s=>s.station.upgrade==="seegson:charge"?140:72;
export const batonDelay=100;
export const batonStrikeTick=13;
export const joeWindup=43;

function stunJoe(s,e,duration) {
  e.motion.phase="stunned";
  e.motion.until=Math.max(e.motion.until,s.tick+duration);
  e.motion.awake=true;
  signalField(s,"joeStun",e.x,e.y);
}
function releaseEmp(s,clearLine) {
  const st=s.station,device=st.gadget,radius=empRadius(s);
  st.device="spent";device.phaseAt=s.tick;
  signalField(s,"empPulse",device.x,device.y);
  for(const joe of s.enemies)
    if(distance(device,joe)<=radius && clearLine(s.grid,device,joe)) stunJoe(s,joe,empDuration(s));
  if(distance(device,STATION.terminal)<=radius && clearLine(s.grid,device,STATION.terminal)) st.unlocked=true;
}
export function stationDeploy(s) {
  if (s.state!=="run" || s.paused || s.station.device!=="held") return false;
  const st=s.station;
  st.device="placed";st.gadget={x:s.p.x,y:s.p.y,phaseAt:s.tick};st.deployAt=s.tick;
  signalField(s,"empPlace",s.p.x,s.p.y);
  return true;
}
export function stationStep(s,input,clearLine,restoreGrid) {
  const st=s.station,p=s.p,using=pos=>input.interact && distance(p,pos)<47 && clearLine(s.grid,p,pos);
  if(input.interact) {
    if (using(STATION.bench)) s.noisemaker.charges=lureCapacity;
    const part=STATION.lockers.find(l=>!st.parts.includes(l.id) && using(l));
    if(part) {
      st.interactAt=s.tick;st.parts.push(part.id);p.xp+=4;
      signalField(s,"radio",part.x,part.y);
    } else if(using(STATION.bench) && !st.unlocked && st.parts.length===2 && (st.device==="empty" || st.device==="spent")) {
      st.interactAt=s.tick;st.device="held";st.gadget=null;
      signalField(s,"empCraft",STATION.bench.x,STATION.bench.y);
    } else if(using(STATION.terminal) && st.unlocked && !s.terminal.activated) {
      st.interactAt=s.tick;s.terminal.activated=true;restoreGrid(s);
      signalField(s,"seegsonRestore",STATION.terminal.x,STATION.terminal.y);
    }
  }
  // The pent-up discharge always fires after arming, including when the
  // installer leaves the room. Only targets with a clear path receive it.
  if(st.device==="placed" && s.tick-st.gadget.phaseAt>=32) {
    st.device="armed";st.gadget.phaseAt=s.tick;
    signalField(s,"empArm",st.gadget.x,st.gadget.y);
  }
  if(st.device==="armed" && s.tick-st.gadget.phaseAt>=28) releaseEmp(s,clearLine);
  if(input.reload && (st.batonAt<0 || s.tick-st.batonAt>=batonDelay)) {
    const threats=s.enemies.filter(e=>distance(p,e)<80 && clearLine(s.grid,p,e));
    threats.sort((a,b)=>distance(a,p)-distance(b,p));
    st.batonHeading=threats.length? Math.atan2(threats[0].y-p.y,threats[0].x-p.x) : p.marineTravelHeading;
    st.batonAt=s.tick;st.batonHit=false;p.marineHeading=st.batonHeading;
    signalField(s,"batonStrike",p.x,p.y,st.batonHeading);
  }
  if(st.batonAt>=0 && s.tick-st.batonAt===batonStrikeTick) {
    let target=null,closest=Infinity;
    for(const e of s.enemies) {
      const d=distance(p,e),angle=Math.atan2(e.y-p.y,e.x-p.x)-st.batonHeading;
      if(d<closest && d<=45+e.r && Math.cos(angle)>=Math.cos(.85) && clearLine(s.grid,p,e)) {
        target=e;closest=d;
      }
    }
    if(target) {
      st.batonHit=true;
      signalField(s,"batonHit",target.x,target.y,st.batonHeading);
      stunJoe(s,target,batonDuration(s));
    }
  }
}
// The generic navigation grid handles deliberate pursuit. This state machine
// owns alert and melee so a Joe never applies generic continuous contact damage.
export function joeBlocksMovement(s,e,d,clearLine,damage) {
  const m=e.motion;
  if(m.phase==="stunned" || m.phase==="recover" || m.phase==="strike") {
    if(s.tick<m.until) return true;
    if(m.phase==="strike") {m.phase="recover";m.until=s.tick+47;return true;}
    m.phase="walk";m.until=0;
  }
  if(m.phase==="reach") {
    if(s.tick<m.until)return true;
    m.phase="strike";m.until=s.tick+12;
    signalField(s,"joeImpact",e.x,e.y,m.heading);
    const delta=Math.atan2(s.p.y-e.y,s.p.x-e.x)-m.heading;
    if(d<=48+s.p.r && Math.cos(delta)>=Math.cos(.88) && clearLine(s.grid,e,s.p)) {
      damage(s,s.station.upgrade==="seegson:insulation"?10:22);
      s.p.slow=Math.max(s.p.slow,s.station.upgrade==="seegson:insulation"?12:32);
    }
    return true;
  }
  if(!m.awake) {
    if(d>218 || !clearLine(s.grid,e,s.p)) return true;
    m.awake=true;m.phase="walk";
    signalField(s,"joeWake",e.x,e.y);
  }
  if(d<=45 && clearLine(s.grid,e,s.p)) {
    m.heading=Math.atan2(s.p.y-e.y,s.p.x-e.x);
    m.phase="reach";m.until=s.tick+joeWindup;
    signalField(s,"joeWindup",e.x,e.y,m.heading);
    return true;
  }
  return false;
}

export function stationGoal(s) {
  const st=s.station;
  if(s.state==="won") return {label:"Équipe de maintenance évacuée",point:STATION.exit};
  if(s.state==="dead") return {label:"Signal de la technicienne perdu",point:s.p};
  if(st.parts.length<2) {
    const target=STATION.lockers.find(l=>!st.parts.includes(l.id));
    return {label:target.name,point:target};
  }
  if(s.state==="upgrade")return {label:"Choisir une spécialisation",point:s.p};
  if(s.terminal.activated)return {label:"Embarquer dans le transit",point:STATION.exit};
  if(st.unlocked)return {label:"Réarmer le pupitre",point:STATION.terminal};
  if(st.device==="empty" || st.device==="spent")return {label:st.device==="spent"?"Recharger l’IEM":"Assembler l’IEM",point:STATION.bench};
  return {label:st.device==="held"?"Neutraliser le verrou du pupitre":"Décharge en cours",point:STATION.terminal};
}

export function stationInstruction(s) {
  if(s.state==="won")return "Transit en ligne. La technicienne a quitté le secteur.";
  if(s.state==="dead")return "Contact perdu dans les coursives.";
  if(s.paused || s.state==="upgrade")return "";
  if(s.enemies.some(e=>e.motion.phase==="reach" && distance(e,s.p)<84))
    return "Le Joe tend les bras. Reculez ou interrompez son geste avec la matraque.";
  const st=s.station;
  if(st.parts.length<2)return "Ouvrez les casiers de l’atelier nord et de la réserve sud avec Interagir. La matraque fonctionne au contact.";
  if(s.terminal.activated)return "La porte du quai est ouverte. Rejoignez la cabine à l’est et utilisez Interagir.";
  if(st.unlocked)return "Verrou hors tension. Utilisez Interagir au pupitre pour relancer le transit.";
  if(st.device==="held")return "Approchez du pupitre à l’est et posez l’IEM. Son champ doit atteindre le verrou.";
  if(st.device==="placed" || st.device==="armed")return "IEM posée. Éloignez-vous des Joes pendant l’armement.";
  return st.device==="spent"?"Le verrou reste actif. Rechargez le module à l’établi, puis rapprochez-le du pupitre.":
    "Les deux composants sont prêts. Assemblez le module à l’établi de maintenance à l’ouest.";
}
