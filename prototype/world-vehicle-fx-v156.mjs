// Réactions visuelles ORI des deux événements déjà émis par flight().
// État éphémère du rendu uniquement : aucune propriété de sauvegarde/simulation.
const scenes=new WeakMap(),TAU=2*Math.PI;
export const VEHICLE_FX_SECONDS=Object.freeze({jetLift:1.55,jetSettle:1.35});

function currentScene(run,create=false){
  let scene=scenes.get(run);
  if(scene&&(scene.zone!==run.zone||run.time<scene.time||run.result!=="playing")){
    scenes.delete(run);scene=undefined;
  }
  if(!scene&&create){scene={zone:run.zone,time:run.time,cues:[]};scenes.set(run,scene);}
  if(scene){
    scene.time=run.time;
    scene.cues=scene.cues.filter(e=>run.time-e.at<VEHICLE_FX_SECONDS[e.id]);
  }
  return scene;
}

export function rememberVehicleCue(run,event){
  if(!Object.hasOwn(VEHICLE_FX_SECONDS,event.id)||event.zone!==run.zone||run.result!=="playing"||
    !Number.isFinite(run.time)||!Array.isArray(run.vehicles))return false;
  const index=run.vehicles.findIndex(v=>v.kind==="dropship"&&v.zone===run.zone&&
    Math.hypot(v.x-event.x,v.y-event.y)<3);
  if(index<0)return false;
  const scene=currentScene(run,true);
  if(scene.cues.some(e=>e.index===index&&e.tick===event.tick&&e.id===event.id))return false;
  scene.cues=scene.cues.filter(e=>e.index!==index);
  scene.cues.push({id:event.id,x:event.x,y:event.y,heading:run.vehicles[index].heading,
    tick:event.tick,at:run.time,index});
  // Le jeu n'a que quelques engins ; un état extérieur hostile reste borné.
  if(scene.cues.length>8)scene.cues.shift();
  return true;
}

export function vehicleTransitionFrame(run){
  return (currentScene(run)?.cues??[]).map(e=>({...e,progress:Math.max(0,(run.time-e.at)/VEHICLE_FX_SECONDS[e.id])}));
}

export function drawVehicleTransitions(ctx,run,camera,sky){
  const cues=vehicleTransitionFrame(run);
  if(sky?.reduced)return 0;
  let painted=0;
  for(const e of cues){
    if(e.x+18<camera.x||e.x-18>camera.x+camera.w||e.y+18<camera.y||e.y-18>camera.y+camera.h)continue;
    const t=e.progress,lift=e.id==="jetLift",spread=lift?t:Math.sqrt(t),fade=(1-t)**1.5;
    ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.heading);
    // Deux empreintes au sol, aux ancrages historiques du souffle V155.
    // Le contexte monde applique sa projection : aucun écrasement vertical doublé.
    ctx.strokeStyle="#bdd3cf";ctx.lineWidth=.11;
    for(const side of [-1,1]){
      ctx.lineWidth=.11;
      for(let ring=0;ring<2;ring++){
        ctx.globalAlpha=(.15+.09*(sky?.rain??0))*fade/(ring+1);
        ctx.beginPath();ctx.ellipse(-1.8-1.6*spread,side*3.35,
          2.2+spread*(5.2+ring*1.3),1.1+spread*(2.5+ring*.8),side*.16,.23,TAU-.41);ctx.stroke();
      }
      ctx.globalAlpha=.23*fade;ctx.lineWidth=.075;ctx.beginPath();
      for(let i=0;i<12;i++){
        const angle=i*2.399+side*.37,radius=1.6+spread*(4.2+(i%3)*.65);
        const dx=Math.cos(angle)*radius,dy=Math.sin(angle)*radius*.57;
        ctx.moveTo(-1.8+dx*.87,side*3.35+dy*.87);
        ctx.lineTo(-1.8+dx,side*3.35+dy);
      }
      ctx.stroke();
    }
    ctx.restore();painted++;
  }
  return painted;
}
