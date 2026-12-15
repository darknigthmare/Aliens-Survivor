// Read-only guidance for Survie. No contacts or sensor returns enter the route.
import {TICK,TILE,canExtract,clearLine,deferredChest,doorCenter,field,pathClear,sceneOf} from "./core.mjs";
import {extractionStatus,insideExtractionPad} from "./extraction-hold.mjs";
import {libelleSansItineraire,quartierDuPilote} from "./quartiers-art-v144.mjs";
import {derelictFiche} from "./quartiers-derelict-v144.mjs"; // décision 72 : noms des quartiers du Derelict
import {colonnesDe} from "./grille-v144.mjs"; // v1.44 : 64 colonnes, ou 128 avec le plan en quartiers
import {endlessClock} from "./endless.mjs";
import {SURVIVAL_APC_MISSION,breathPhase,isSurvival,survivalTimeline} from "./survival.mjs";
// v1.44 (bible 180 §6 point 5) : en Survie de quinze minutes, phase et jalons sont lus à l'horloge de
// direction (doublée) ; les comptes à rebours et l'heure du chef restent affichés en temps réel.
import {courteHorloge,courteDuree} from "./survie-courte-v143.mjs";

const cell=(p,COLS)=>Math.floor(p.y/TILE)*COLS+Math.floor(p.x/TILE);
const centre=(i,COLS)=>({x:(i%COLS+.5)*TILE,y:(Math.floor(i/COLS)+.5)*TILE});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clock=sec=>String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");

// The core replaces the grid on every door change, breach and restore. Build
// one reverse field per destination, never one search per frame or player tile.
const routes=new WeakMap();
function route(s,goal,at){
  let route=routes.get(s.grid);
  if(route?.goal!==goal){
    route={goal,real:field(s.grid,goal,s.p.r)};
    const closed=sceneOf(s).doors.filter(d=>!s.doors[d.id]);
    if(closed.length){
      const grid=s.grid.slice(),COLS=colonnesDe(grid);
      // Only approach the central panel. The end of a five-tile door can be
      // reached from the side without ever coming within 88 px of its switch.
      for(const d of closed){
        const insetX=Math.floor((d.w-1)/2),insetY=Math.floor((d.h-1)/2);
        for(let y=d.y+insetY;y<d.y+d.h-insetY;y++)
          grid.fill(1,y*COLS+d.x+insetX,y*COLS+d.x+d.w-insetX);
      }
      route.open=field(grid,goal,s.p.r);
    }
    routes.set(s.grid,route);
  }
  // Keep the player's seal when walking around it costs at most two tiles.
  // Otherwise lead to the bulkhead, without changing its state.
  const {real,open}=route;
  return open&&open[at]>=0&&(real[at]<0||real[at]>open[at]+2)?open:real;
}

function nextCell(nav,i,goal,COLS){
  const d=nav[i]-1;
  const x=goal%COLS>i%COLS?1:-1,y=goal>i?COLS:-COLS;
  // Prefer long straight segments over alternating horizontal/vertical steps.
  for(const n of [i+x,i+y,i-x,i-y])if(nav[n]===d)return n;
}

// Décision 72 : sur le Derelict, le guide nomme le quartier réel du plan où se trouve la cible (relais, pad).
// Sans plan du Derelict (Hadley, autres Survies) : null, libellés inchangés. Aucun chiffre de règle.
let quartiersDerelict=null;
export function repereDerelict(s,cible){
  if(s?.quartiers?.lieu!=="derelict"||!cible)return null;
  quartiersDerelict??=derelictFiche().quartiers;
  return quartierDuPilote(quartiersDerelict,cible)?.nom??null;
}
const nommer=(s,cible,objective)=>{const lieu=repereDerelict(s,cible);return lieu?objective+" · "+lieu:objective;};

function guideTo(s,target,label){
  const objective=nommer(s,target,label);
  const COLS=colonnesDe(s.grid),p=s.p,at=cell(p,COLS),goal=cell(target,COLS),nav=route(s,goal,at);
  if(!(nav[at]>0))return {objective:libelleSansItineraire(s,target)}; // v1.44 : dit pourquoi (porte scellée, sas fermé)
  const next=nextCell(nav,at,goal,COLS);
  if(!s.grid[next]){
    const door=sceneOf(s).doors.find(d=>!s.doors[d.id]&&next%COLS>=d.x&&next%COLS<d.x+d.w&&
      Math.floor(next/COLS)>=d.y&&Math.floor(next/COLS)<d.y+d.h);
    if(door&&distance(p,doorCenter(door))<=88)return {objective:"Ouvrir le sas",command:"door"};
  }
  // At a bend, align the Marine with the corridor before indicating the turn.
  // An arrow through the tile centre alone can catch his radius on the corner.
  const here=centre(at,COLS),there=centre(next,COLS),horizontal=here.y===there.y;
  let waypoint=horizontal?{x:there.x,y:p.y}:{x:p.x,y:there.y};
  if(!pathClear(s.grid,p,waypoint,p.r))
    waypoint=horizontal?{x:p.x,y:here.y}:{x:here.x,y:p.y};
  return {objective,waypoint,distance:nav[at]};
}

function waveSignal(s,timeline,elapsed,phase){
  const time=timeline.endless?endlessClock(elapsed):elapsed;
  if(!timeline.endless&&time>=timeline.duration)return "Purge";
  if(s.bossSpawned&&!s.bossDefeated)return "Chef actif";
  const untilBoss=Math.ceil(courteDuree(s,timeline.bossAt-time));
  if(untilBoss>0&&untilBoss<=10)return "Pic · Chef dans "+untilBoss+" s";
  if(phase==="accalmie")return "Accalmie · XP proche à vue";
  const cycle=time%timeline.cycle;
  if(phase==="montée"){
    const left=Math.ceil(courteDuree(s,Math.min(timeline.peakAt-cycle,timeline.bossAt-60-time)));
    return left<=10?"Montée · Pic dans "+left+" s":"Montée";
  }
  const left=Math.ceil(courteDuree(s,timeline.lullAt-cycle));
  return time+Math.ceil(timeline.lullAt-cycle)<timeline.bossAt-60 && left<=10?"Pic · Accalmie dans "+left+" s":"Pic";
}

function orders(s,timeline,elapsed,hold){
  const apc=s.missionId===SURVIVAL_APC_MISSION;
  const departure=timeline.endless?"Retrait":apc?"APC":"Extraction";
  if(hold.active)return {stage:"hold",signal:apc?"Embarquement APC":departure+" en cours",objective:"Rester sur le pad",seconds:hold.secondsRemaining};
  if(!s.terminal.activated){
    const near=distance(s.p,s.terminal)<48&&clearLine(s.grid,s.p,s.terminal);
    return {stage:"relay",...near?{objective:"Activer le relais",command:"interact"}:guideTo(s,s.terminal,"Activer le relais")};
  }
  if(!s.bossDefeated){
    if(s.bossSpawned)return {stage:"boss",objective:"Neutraliser le chef"};
    return {stage:"survive",objective:elapsed<timeline.bossAt?"Survivre · Chef à "+clock(courteDuree(s,timeline.bossAt)):"Survivre · Chef imminent"};
  }
  const atExit=insideExtractionPad(s);
  if(!canExtract(s))return {stage:"wait",signal:departure+" dans "+Math.ceil(courteDuree(s,timeline.extractAt-elapsed))+" s",
    ...atExit?{objective:"Pad atteint"}:guideTo(s,s.exit,"Rejoindre le pad")};
  const label=timeline.endless?"Retrait facultatif":apc?"Rejoindre l’APC":"Rejoindre le pad";
  return {stage:"extract",...atExit?{objective:departure+" · "+hold.secondsRemaining+" s",command:"interact"}:guideTo(s,s.exit,label)};
}

export function survivalGuide(s){
  if(!isSurvival(s.missionId)||s.state==="dead"||s.state==="won")return null;
  const timeline=survivalTimeline(s.missionId),elapsed=courteHorloge(s,s.tick/TICK),phase=breathPhase(elapsed,timeline);
  const order=orders(s,timeline,elapsed,extractionStatus(s));
  // The core reopens an overlapping deferred choice before testing the relay
  // or pad. Do not promise that the same press will activate both.
  if(order.command==="interact"&&deferredChest(s))order.objective="Rouvrir le coffre";
  return {phase,signal:waveSignal(s,timeline,elapsed,phase),...order};
}

export function guideCommand(command,input){
  if(!command)return "";
  const door=command==="door",action=door?"Sas":"Interagir";
  if(input==="touch")return action;
  return (input==="gamepad"?(door?"B / ○":"A / ×"):(door?"G":"E"))+" · "+action;
}
