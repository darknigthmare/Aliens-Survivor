// Coordinates are in metres, not atlas pixels. Only orderMember may commit a task.
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n,max)=>Math.max(0,Math.min(n,max));

export function convoyView(zone,width,height,apc){
  const fit=Math.min((width-32)/zone.w,(height-32)/zone.h);
  const local=Math.min((width-32)/170,(height-32)/100);
  return {x:apc.x+35,y:apc.y-12,zoom:Math.max(1,Math.min(160,local/fit))};
}

export function assignmentPoint(zone,order,at){
  const origin=at?.zone===zone.id?at:{x:zone.w/2,y:zone.h/2};
  if(order==="guard"){
    const door=zone.portals.reduce((best,p)=>!best||dist(origin,p)<dist(origin,best)?p:best,null);
    return door&&{zone:zone.id,x:door.x,y:door.y,label:door.label};
  }
  return {zone:zone.id,x:clamp(origin.x,zone.w),y:clamp(origin.y,zone.h)};
}

export function shiftAssignment(zone,order,point,dx,dy,scale){
  if(!point||(!dx&&!dy))return point;
  if(order==="guard"){
    const index=zone.portals.findIndex(p=>p.x===point.x&&p.y===point.y);
    const next=(index+Math.sign(dx||dy)+zone.portals.length)%zone.portals.length;
    return assignmentPoint(zone,order,{...zone.portals[next],zone:zone.id});
  }
  // With the full sector in view, move far enough to see the change. Zoom
  // in for fine placement, down to one half-metre in an interior.
  const step=Math.max(.5,Math.round(12/scale)/2);
  return assignmentPoint(zone,order,{zone:zone.id,x:point.x+dx*step,y:point.y+dy*step});
}

export function assignmentLabel(point){
  if(!point)return "Aucune porte dans ce secteur.";
  const coord=n=>n.toLocaleString("fr-FR",{maximumFractionDigits:1});
  return (point.label?point.label+" · ":"")+coord(point.x)+" E / "+coord(point.y)+" S";
}

export function drawAssignment(ctx,point,p){
  if(!point)return;
  const x=p.ox+p.scale*point.x,y=p.oy+p.scale*point.y;
  ctx.save();
  ctx.translate(x,y);
  ctx.beginPath();
  ctx.arc(0,0,12,0,Math.PI*2);
  for(let i=0;i<4;i++){
    ctx.moveTo(7,0);ctx.lineTo(17,0);ctx.rotate(Math.PI/2);
  }
  ctx.strokeStyle="#051011";ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle="#ffda88";ctx.lineWidth=2;ctx.stroke();
  ctx.restore();
}
