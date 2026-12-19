// LV-426 freight access, an original playable reconstruction of the brood chamber.
import {HUNT,isHunt} from "./hunt.mjs";
export const QUEEN_MISSION = "mission_queen_lv426";
// v1.23 (BL-COH-02, R5): the same chamber as a 15-minute Operation. Calling the lift starts a long
// descent under a continuous Aliens (1986) horde with level-ups; the Queen sequence then plays as before.
export const QUEEN_OPERATION = "mission_queen_operation";
export const isQueenSite = missionId => missionId === QUEEN_MISSION || missionId === QUEEN_OPERATION || isHunt(missionId);
const tile = (x,y) => Object.freeze({x:(x+.5)*32, y:(y+.5)*32});
export const NEST = Object.freeze({
  start:tile(6,23), lift:tile(6,13), call:tile(34,15), breaker:tile(37,25),
  seat:tile(30,16), breach:tile(25,14), grille:tile(23,13),
  eggs:[tile(21,22),tile(27,21),tile(34,19),tile(38,22)],
  queenRadius:34, queenHp:520, tailRange:117, tailHalf:1.12,
  chargeSpeed:296, chargeTicks:49, defenseTicks:300, ruptureTicks:100,
  escapeTicks:60*38
});

const t2 = (x,y) => ({x:(x+.5)*32, y:(y+.5)*32});
export const OPERATION = Object.freeze({
  descentTicks:60*720,            // 12:00 of lift descent after the call
  enemyCap:140,                   // smaller chamber than the outpost (bible 155 §5: 260 is the Survie ceiling)
  eliteTimes:[240,480,660],       // seconds after the start of the Operation
  eliteHp:[180,240,300],
  // Spawn mouths: chamber corners, the approach corridor and the freight platform (original layout).
  mouths:Object.freeze([t2(25,11),t2(41,11),t2(41,28),t2(25,28),t2(41,20),t2(14,23),t2(4,11),t2(20,13)]),
  minDistance:300
});
export const queenDefenseTicks = run => isHunt(run.missionId)?HUNT.descentTicks:run.missionId === QUEEN_OPERATION ? OPERATION.descentTicks : NEST.defenseTicks;
export const queenEscapeTicks = run => isHunt(run.missionId)?HUNT.escapeTicks:NEST.escapeTicks;
// v1.24: one contact, +1 every 4 minutes, at most 3 per pack; interval from 1.5 s down to 0.75 s
// (v1.23 went to 4 contacts every 0.6 s: the bot took 605–1 996 HP, above the Survie range).
export const operationPack = seconds => Math.min(3, 1 + Math.floor(seconds / 240));
export const operationInterval = seconds => Math.max(45, 90 - Math.floor(seconds / 16));

export function broodGrid(cols, rows, breached) {
  const map = new Uint8Array(cols*rows);
  function rect(x,y,w,h,value=1) {
    for (let row=y;row<y+h;row++) map.fill(value,row*cols+x,row*cols+x+w);
  }
  rect(3,20,11,7);     // Landing and narrow approach.
  rect(13,22,15,2);
  rect(24,10,19,20);   // The Queen can circle both columns.
  rect(28,23,2,2,0);
  rect(36,17,2,2,0);
  rect(3,10,8,8);      // Freight platform and its separate, narrow return lane.
  rect(10,13,14,2);
  if (!breached) rect(23,13,1,2,0);
  return map;
}

export function broodState() {
  return {phase:"approach", freed:false, phaseAt:0, deadline:0,
    action:"watch", actionAt:0, heading:Math.PI, stride:0};
}

export function queenBody(run) {
  if (run.bossDefeated) return null;
  const q=run.queen;
  if (q.phase==="escape") return run.enemies.find(e=>e.type==="queen" && !e.dead);
  if (q.phase!=="rupture") return NEST.seat;
  const t=Math.min(1,Math.max(0,1-(q.phaseAt-run.tick)/NEST.ruptureTicks));
  return {x:NEST.seat.x+(NEST.breach.x-NEST.seat.x)*t, y:NEST.seat.y+(NEST.breach.y-NEST.seat.y)*t};
}

export function queenObjective(run) {
  const q=run.queen;
  if (q.phase==="approach") return {point:NEST.call, label:"Appel du monte-charge"};
  if (q.phase==="defense" || q.phase==="rupture") return {point:NEST.seat, label:"Éloignez-vous de la Reine"};
  if(isHunt(run.missionId)&&!run.bossDefeated)return {point:queenBody(run)??NEST.breach,label:"Neutraliser la Reine"};
  if (!q.freed) return {point:NEST.breaker, label:"Déverrouillage de secours"};
  return {point:NEST.lift, label:"Monte-charge"};
}

export function queenInstruction(run) {
  const q=run.queen;
  if(isHunt(run.missionId)&&run.state==="dead"&&run.tick>=HUNT.durationTicks)return "Fenêtre de chasse terminée. Contrat échoué.";
  if (run.state==="dead") return run.tick>=q.deadline && q.deadline>0 ? "Le monte-charge est reparti. Contrat échoué." : "Signal du Marine perdu.";
  if (run.state==="won") return run.bossDefeated ? "Marine évacué. Reine neutralisée." : "Marine évacué. La Reine est restée dans la chambre.";
  if (run.paused || run.state==="upgrade") return "";
  if (q.phase==="approach") return "Traversez la coursive vers l’est. Appelez le monte-charge au pupitre ambre près de la ponte avec Interagir.";
  if (q.phase==="rupture") return "La Reine se détache. Dégagez la grille au nord-ouest.";
  if (q.action==="tailWindup") return "Balayage de queue imminent. Sortez du secteur hachuré.";
  if (q.action==="chargeWindup") return "Charge imminente. Déplacez-vous de côté pour quitter le couloir hachuré.";
  if (q.action==="stagger") return "Reine sonnée contre la paroi. Brève ouverture de tir.";
  if (q.phase==="defense" && (run.missionId===QUEEN_OPERATION||isHunt(run.missionId))) {
    const left=Math.max(0,Math.ceil((q.phaseAt-run.tick)/60));
    return "Descente du monte-charge : "+Math.floor(left/60)+":"+String(left%60).padStart(2,"0")+". Tenez la chambre contre la ruche, loin de la ponte.";
  }
  if (q.phase==="defense") return "Appel reçu. Écartez-vous de la ponte pendant la remontée du monte-charge.";
  if(isHunt(run.missionId)&&!run.bossDefeated)return "Neutralisez la Reine avant l’embarquement. La fenêtre d’évacuation reste limitée.";
  if (!q.freed) return "Réarmez la sécurité au pupitre sud-est avec Interagir.";
  return "Suivez la coursive étroite au nord-ouest. Embarquez sur le monte-charge avec Interagir.";
}
