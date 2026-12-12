// Ambiances ORI localisées. Un seul plan sonore de proximité, sans minuterie
// indépendante ni modification de l’état acoustique utilisé par les ennemis.
import {clearSight} from "./world-engine.mjs";
import {INCIDENT} from "./world-incident.mjs";
import {GRID} from "./world-grid.mjs";
import {RAIL} from "./world-driver.mjs";
import {fieldSynthBus,spatialDetail} from "./field-audio.mjs";
const samples=new WeakMap();
export function localSound(s,zone,sky){
  const vehicle=s.vehicles[s.seat],p=vehicle??s.player;
  let name,pan=0,strength=0;
  function source(item,sound,base){
    const x=item.x-p.x,y=item.y-p.y,d2=x*x+y*y;
    if(d2>34**2)return;
    const level=base/(1+d2/100);
    if(level<.035||level<=strength)return;
    const audible=clearSight(zone,p,item)?level:level*.32;
    if(audible<=strength)return;
    name=sound;pan=Math.max(-.84,Math.min(.84,x/12));strength=audible;
  }
  if(!vehicle?.airborne){
    if(zone.id===GRID.main.zone){
      if(s.grid?.phase==="fault"){
        for(const [i,cell] of s.grid.cells.entries()){
          const point=GRID.cells[i];
          if(!cell.isolated&&(cell.breach==="jammed"||cell.breach==="open"))
            source(point.debris,"ductHiss",.77);
          if(cell.heat>=40)source(point.core,"gridHum",.43+.003*cell.heat);
        }
      }else if(s.grid?.phase==="stable")source(GRID.main,"gridHum",.36);
      if(s.driver?.phase==="convoy"&&s.driver.velocity>0)
        source({x:RAIL.x+s.driver.flight,y:RAIL.y},"railMotor",.56+.033*s.driver.velocity);
    }
    if(s.incident?.phase==="crisis"&&INCIDENT.vent.zone===zone.id){
      if(!s.incident.sealed)source(INCIDENT.vent,"ductHiss",.77);
      if(!s.incident.extinguished)source(INCIDENT.fire,"rainGust",.65);
    }
    for(const g of s.defense?.items??[])if(g.kind==="generator"&&g.zone===zone.id)source(g,"groundMotor",.49);
    if(!zone.exterior)for(const p of zone.props){
      if(p.kind==="operationsVent"||p.kind==="vent")source(p,"ductHiss",.37);
      if(p.kind==="operationsBreaker"&&s.operations?.phase!=="idle")source(p,"groundMotor",.32);
    }
  }
  if(vehicle?.airborne)source(vehicle,"flightWhine",.41);
  else if(vehicle?.speed)source(vehicle,"groundMotor",.27+Math.min(.21,Math.abs(vehicle.speed)*.015));
  if(zone.exterior&&sky.rain>.48&&strength<.12){
    name="rainGust";strength=.22*sky.rain;pan=.52*Math.sin(s.time*1.35);
  }
  return {name,pan,strength};
}

export function updateSpatialAudio(s,zone,sky){
  if(!fieldSynthBus())return;
  const last=samples.get(s);
  if(last?.zone===s.zone&&s.time>=last.time&&s.time-last.time<.14)return;
  samples.set(s,{zone:s.zone,time:s.time});
  const {name,pan,strength}=localSound(s,zone,sky);
  spatialDetail(name,pan,strength);
}
