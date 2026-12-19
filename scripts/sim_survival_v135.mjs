// Diagnostic des sept Survies à partir d'une nouvelle partie, sans sauvegarde.
// node scripts/sim_survival_v135.mjs [--baseline=/chemin/v134] [--seeds=2000,9919] [--seconds=600] [--hadley=1800] [--only=mission_survival]
// Rapport archivé avec les sources v1.34 de e401780 comme --baseline.
import {resolve} from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";

const option = key => process.argv.slice(2).find(arg=>arg.startsWith("--"+key+"="))?.slice(key.length+3);
const seeds = (option("seeds")??"2000").split(",").map(Number);
const limit = Number(option("seconds")??600);
const hadley = Number(option("hadley")??option("seconds")??1800);
const only = option("only")?.split(",");
if (!seeds.every(Number.isSafeInteger)||![hadley,limit].every(t=>Number.isSafeInteger(t)&&t>=1)) throw Error("Durée ou graine incorrecte");
const dist = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const stay={x:0,y:0};
const headings = Array.from({length:16},(_,i)=>({x:Math.cos(i*Math.PI/8),y:Math.sin(i*Math.PI/8)}));

headings.push(stay);

// Un soin à PV pleins ne doit jamais évincer une amélioration permanente.
function priority(id,s) {
  if((id==="heal"||id==="reward:heal")&&s.p.hp>=s.p.maxHp) return 0;
  if(id.startsWith("evolve:")) return 120;
  if((id==="heal"||id==="reward:heal")&&s.p.hp<s.p.maxHp-22) return 110;
  if(id==="passive:passive_recovery") return 105;
  if(id==="passive:passive_mobility") return 97;
  if(id.startsWith("equip:")) return /m56|m240|m41a/.test(id)?100:93;
  if(id==="damage"||id==="reward:damage") return 92;
  if(id==="cadence"||id==="specialization"||id==="armor") return 90;
  if(id.startsWith("rank:")) return 85;
  if(id==="passive:passive_damage"||id==="passive:passive_endurance") return 80;
  if(id==="medical:refill"||id==="heal"||id==="reward:heal") return 70;
  return id.startsWith("passive:")?55:40;
}

async function measure(root) {
  const base=pathToFileURL(resolve(root,"prototype")+"/");
  const coreSha256=createHash("sha256").update(readFileSync(new URL("core.mjs",base))).digest("hex");
  const load=name=>import(new URL(name+".mjs",base));
  const {create,choose,step,xpNeeded,TICK,TILE,COLS,canExtract,center,field,fits,clearLine,pathClear}=await load("core");
  const {FILM_MISSIONS,FILM_SURVIVALS}=await load("franchise-roster");
  const {starterWeapon,survivalTimeline}=await load("survival");
  const {defaultCrew}=await load("smartgun-crew");
  const index=o=>Math.floor(o.y/TILE)*COLS+Math.floor(o.x/TILE);
  function run(mission,seed) {
    const weapon=starterWeapon(mission), s=create(seed,weapon,mission,defaultCrew(weapon)), p=s.p;
    const timeline=survivalTimeline(mission);
    const end=Math.min(timeline.duration,mission==="mission_survival"?hadley:limit)*TICK;
    const routes=new Map(), choices={}, history=[];
    let needed=xpNeeded(s), spent=0;
    let direction=stay, hits=0, firstHit=null, relay=null, losses=0, doses=0, decoys=0, sentries=0;
    // La grille de distances sert à rejoindre le relais et le pad par des cases praticables.
    function waypoint(goal) {
      if(pathClear(s.grid,p,goal,p.r)) return goal;
      if(!routes.has(goal)) routes.set(goal,field(s.grid,index(goal),p.r));
      const costs=routes.get(goal);
      let i=index(p), point=goal;
      for(let j=0;j<7&&costs[i]>0;j++) {
        const next=[i+1,i-1,i+COLS,i-COLS].find(k=>costs[k]===costs[i]-1);
        if(next===undefined) break;
        const cell=center(next%COLS,Math.floor(next/COLS));
        if(!pathClear(s.grid,p,cell,p.r)) break;
        point=cell;i=next;
      }
      return point;
    }
    function steer() {
      const near=s.enemies.filter(e=>!e.dead&&dist(p,e)<235&&clearLine(s.grid,e,p));
      const acid=s.acid.filter(a=>dist(a,p)<135);
      const shots=s.enemyShots.filter(b=>dist(p,b)<210);
      const evacuate=canExtract(s), hold=evacuate&&dist(p,s.exit)<37;
      const kit=s.fieldCase, danger=near.some(e=>dist(p,e)<115)||shots.length>0;
      const medical=!!kit&&(!kit.site?kit.reserve>0&&p.hp<=p.maxHp-12&&!danger:
        dist(p,kit.site)<40&&(danger||!kit.reserve||p.hp>=p.maxHp));
      const rest=!danger&&!hold&&kit?.site&&dist(p,kit.site)<43&&kit.reserve>0&&p.hp<p.maxHp;
      let target, weight=0;
      if(evacuate||!s.terminal.activated) {
        target=waypoint(evacuate?s.exit:s.terminal);weight=evacuate?9:3;
      } else {
        const consider=(obj,value)=>{
          const d=dist(p,obj), attraction=value/(1+d/200);
          if(d<520&&attraction>weight&&pathClear(s.grid,p,obj,p.r)) {
            target=obj;weight=attraction;
          }
        };
        for(const c of s.chests) consider(c,15);
        for(const c of s.crates) consider(c,c.kind==="heal"&&p.hp===p.maxHp?0:12);
        for(const o of s.drops) consider(o,4+Math.min(o.xp,8)*.2);
      }
      if(rest) {target=kit.site;weight=12;}
      let best=-Infinity, move;
      // Une fois dans la zone, rester à l’arrêt évite de réinitialiser le maintien.
      for(const dir of hold?[stay]:headings) {
        let score=dir.x*direction.x+dir.y*direction.y;
        for(const seconds of [.1,.24,.46]) {
          const x=p.x+dir.x*180*seconds,y=p.y+dir.y*180*seconds;
          if(!fits(s.grid,x,y,p.r)) {score-=seconds===.1?100:seconds===.24?4:1;break;}
          if(target) score+=weight*(dist(p,target)-dist({x,y},target))/70;
          for(const a of acid) if(dist(a,{x,y})<a.r+p.r+3) score-=22;
          for(const b of shots) if(Math.hypot(b.x+b.vx*seconds-x,b.y+b.vy*seconds-y)<27) score-=23;
          for(const e of near) {
            const d=Math.hypot(x-e.x,y-e.y);
            const reach=e.type==="egg"?43:e.type==="warrior"?65:45;
            if(d<reach) score-=12*(1-d/reach)+2;
            if(d<140) score-=3*(1-d/140);
            if(e.rWindup>0||e.windup>0||e.motion?.phase==="windup") {
              const q=e.rWindup>0?e.rAngle:Math.atan2(p.y-e.y,p.x-e.x);
              if(Math.abs(Math.cos(q)*(y-e.y)-Math.sin(q)*(x-e.x))<22)score-=4;
            }
          }
        }
        if(score>best) {move=dir;best=score;}
      }
      direction=move;
      return {...move,medical,deploy:s.tick>=s.deployReady&&near.length>0,
        ability:s.tick>=s.hero.ready&&(near.length>=2||danger),
        noisemaker:!!s.noisemaker?.charges&&!s.noisemaker.device&&near.length>=4&&danger,
        interact:(!s.terminal.activated&&dist(p,s.terminal)<47)||(hold&&s.extractionHold<0)||
          s.cacheTerminals.some(c=>!c.claimed&&dist(p,c)<45)||s.chests.some(c=>dist(p,c)<45)};
    }
    let input;
    while(s.tick<end&&s.state!=="won"&&s.state!=="dead") {
      if(s.state==="upgrade") {
        const id=[...s.offers].sort((a,b)=>priority(b,s)-priority(a,s))[0];
        if(!choose(s,id)) throw Error("Choix refusé "+id);
        needed=xpNeeded(s);
        choices[id]=(choices[id]??0)+1;
        continue;
      }
      const hp=p.hp, level=p.level, reserve=s.fieldCase.reserve, charges=s.noisemaker?.charges, ready=s.deployReady;
      if(s.tick%6===0) input=steer();
      step(s,input);
      if(p.level>level) spent+=needed;
      // Les actions ponctuelles ne sont envoyées qu’une fois, la direction est maintenue.
      input=direction;
      if(s.terminal.activated) relay??=Math.floor(s.tick/TICK);
      if(s.fieldCase.reserve<reserve) doses+=reserve-s.fieldCase.reserve;
      if(s.noisemaker?.charges<charges) decoys++;
      if(s.deployReady>ready) sentries++;
      if(p.hp<hp) {firstHit??=Math.floor(s.tick/TICK);hits++;losses+=hp-p.hp;}
      if(s.tick===60*TICK||s.tick%(300*TICK)===0) history.push([s.tick/TICK,p.level,Math.round(p.hp),s.kills,s.drops.length,s.stats.acid]);
    }
    return {seed,weapon,state:s.state,fatalHit:s.fatalHit,seconds:Math.floor(s.tick/TICK),level:p.level,xp:spent+p.xp,hp:p.hp,maxHp:p.maxHp,
      kills:s.kills,relay,bossDefeated:s.bossDefeated,holdTicks:s.extractionHold,firstHit,hits,losses,acid:s.stats.acid,
      healed:s.stats.healed,doses,decoys,sentries,abilities:s.hero.uses,crates:s.stats.crates,choices,history};
  }
  const films=[];
  for(const mission of ["mission_survival",...FILM_MISSIONS]) {
    if(only&&!only.includes(mission)) continue;
    const runs=seeds.map(seed=>run(mission,seed));
    const film=FILM_SURVIVALS[mission]?.film??"F86";
    console.error(film,runs.map(r=>[r.state,r.seconds,r.level,r.hp,r.acid,r.relay]));
    films.push({mission,film,runs});
  }
  if(!films.length) throw Error("Aucune mission sélectionnée");
  return {coreSha256,films};
}

const baseline=option("baseline");
const before=baseline?await measure(baseline):undefined;
const current=await measure(fileURLToPath(new URL("../",import.meta.url)));
console.log(JSON.stringify({version:"v1.35",node:process.version,seeds,limitSeconds:{hadley,variants:limit},
  method:"Commandes du moteur à 60 Hz. Décision toutes les six images. Difficulté et équipement par défaut (Colonial sur v1.34 et v1.35), relais à pied, collecte et choix selon les offres.",
  limits:"Sonde automatisée avec accès à la grille et aux positions. Une partie encore en cours à la limite ne compte pas comme extraction. Aucun essai humain.",
  units:{xp:"XP totale, caches incluses",relay:"seconde d’activation",losses:"baisses nettes de PV par tick",doses:"points de réserve médicale consommés",holdTicks:"maintien à 60 Hz, -1 si inactif"},
  historyColumns:["seconds","level","hp","kills","dropsRemaining","acidDamage"],before,current},null,2));
