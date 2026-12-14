// Ambiances ORI localisées. Un seul plan sonore de proximité, sans minuterie
// indépendante ni modification de l’état acoustique utilisé par les ennemis.
import {clearSight} from "./world-engine.mjs";
import {INCIDENT} from "./world-incident.mjs";
import {GRID} from "./world-grid.mjs";
import {RAIL} from "./world-driver.mjs";
import {fieldSynthBus,spatialDetail,setFieldWeather,setFieldVehicle} from "./field-audio.mjs";
const samples=new WeakMap();
// Valeurs de mix ORI, sans unité de vitesse canonique et sans effet sur l'IA.
// La même horloge/front que le rendu commande les couches de vent et de pluie.
export function weatherMix(s,zone,sky){
  if(!zone.exterior)return {wind:0,rain:0,wash:0,pan:0};
  const listener=s.vehicles[s.seat]??s.player;
  const rain=Math.max(0,Math.min(1,sky.rain));
  const wind=.09+.16*Math.max(0,Math.min(1,sky.velocity/112));
  let wash=0,pan=0;
  for(const ship of s.vehicles){
    if(ship.kind!=="dropship"||!ship.airborne||ship.zone!==s.zone)continue;
    const dx=ship.x-listener.x,dy=ship.y-listener.y,d2=dx*dx+dy*dy;
    if(d2>46**2)continue;
    const level=.36/(1+d2/121)*(clearSight(zone,listener,ship)?1:.32);
    if(level>wash){wash=level;pan=Math.max(-.84,Math.min(.84,dx/18));}
  }
  return {wind,rain:.035+.255*rain**1.3,wash,pan};
}
// Une seule boucle APC au premier plan : joueur ou convoi, vitesse réelle,
// atténuation par distance et par les parois déjà présentes dans le monde.
export function vehicleMix(s,zone){
  let mix={level:0,pan:0,rate:1,occluded:false};
  if(!zone.exterior||s.result!=="playing")return mix;
  const listener=s.vehicles[s.seat]??s.player;
  for(const v of s.vehicles){
    if(v.kind!=="apc"||v.zone!==s.zone||v.airborne||Math.abs(v.speed)<=.35)continue;
    const dx=v.x-listener.x,dy=v.y-listener.y,d2=dx*dx+dy*dy;
    if(d2>46**2)continue;
    const occluded=!clearSight(zone,listener,v),speed=Math.min(1,Math.abs(v.speed)/24);
    const level=(.10+.23*Math.sqrt(speed))/(1+d2/121)*(occluded?.32:1);
    if(level>mix.level)mix={level,pan:Math.max(-.84,Math.min(.84,dx/18)),
      rate:.72+.68*Math.sqrt(speed),occluded};
  }
  return mix;
}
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
  else if(vehicle?.speed&&vehicle.kind!=="apc")source(vehicle,"groundMotor",.27+Math.min(.21,Math.abs(vehicle.speed)*.015));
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
  setFieldWeather(weatherMix(s,zone,sky),s.time);
  setFieldVehicle(vehicleMix(s,zone),s.time);
  const {name,pan,strength}=localSound(s,zone,sky);
  spatialDetail(name,pan,strength);
}
