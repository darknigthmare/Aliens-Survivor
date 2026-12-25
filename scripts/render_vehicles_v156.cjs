const fs=require('node:fs');
const dependencies=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES;
const {createCanvas,loadImage}=require(dependencies?dependencies+'/@napi-rs/canvas':'@napi-rs/canvas');
(async()=>{
 const repo=require('node:path').resolve(__dirname,'..'),out=repo+'/docs/art/v156';
 fs.mkdirSync(out,{recursive:true});
 const {drawVehicle,makeVehicle,VEHICLE_TYPES,APC_VIEW_V156,CHEYENNE_VIEW_V155,CHEYENNE_LANDED_VIEW_V156}=await import(repo+'/prototype/world-vehicles.mjs');
 const {setContextProjection,groundScale}=await import(repo+'/prototype/mission-projection.mjs');
 const art={apc:await loadImage(repo+'/assets/vehicles/expedition/m577.png'),apcThreeQuarter:await loadImage(repo+'/'+APC_VIEW_V156.path),
  dropship:await loadImage(repo+'/assets/vehicles/expedition/ud4l.png'),dropshipThreeQuarter:await loadImage(repo+'/'+CHEYENNE_VIEW_V155.path),
  dropshipLandedThreeQuarter:await loadImage(repo+'/'+CHEYENNE_LANDED_VIEW_V156.path)};
 const groups=[{name:'apc-renderer-proof',kind:'apc',scale:58,scenes:[
  {label:'APC historique · vue dorsale · cap est',view:'topdown',heading:0,airborne:false,light:true},
  {label:'APC V156 · trois quarts · cap est',view:'three-quarter',heading:0,airborne:false,light:false},
  {label:'APC V156 · même image sur sol clair',view:'three-quarter',heading:0,airborne:false,light:true},
  {label:'APC · cap 30° · repli dorsal conservé',view:'three-quarter',heading:Math.PI/6,airborne:false,light:false}
 ]},{name:'cheyenne-renderer-proof',kind:'dropship',scale:22,scenes:[
  {label:'Cheyenne historique · vue dorsale · posé',view:'topdown',heading:0,airborne:false,light:true},
  {label:'Cheyenne V156 · trois quarts · posé',view:'three-quarter',heading:0,airborne:false,light:false},
  {label:'Cheyenne V155 · trois quarts · en vol',view:'three-quarter',heading:0,airborne:true,light:false},
  {label:'Cheyenne V156 · posé sur sol clair',view:'three-quarter',heading:0,airborne:false,light:true}
 ]}];
 for(const group of groups){
  const canvas=createCanvas(1800,1200),ctx=canvas.getContext('2d'),k=VEHICLE_TYPES[group.kind];
  for(let i=0;i<group.scenes.length;i++){
   const scene=group.scenes[i],left=i%2*900,top=Math.floor(i/2)*600,foreground=scene.light?'#17232e':'#edf0e8';
   ctx.save();ctx.beginPath();ctx.rect(left,top,900,600);ctx.clip();ctx.fillStyle=scene.light?'#e4ded2':'#17232e';ctx.fillRect(left,top,900,600);
   ctx.fillStyle=foreground;ctx.font='22px sans-serif';ctx.fillText(scene.label,left+25,top+36);
   ctx.font='16px sans-serif';ctx.fillText(`Collision de gameplay conservée : ${k.length} × ${k.width} m`,left+25,top+63);
   ctx.save();ctx.translate(left+450,top+330);ctx.scale(group.scale,group.scale*groundScale(scene.view));setContextProjection(ctx,scene.view);
   ctx.strokeStyle=scene.light?'#697d8350':'#6b909a55';ctx.lineWidth=1/group.scale;
   const span=k.length*.65;for(let p=-Math.ceil(span);p<=Math.ceil(span);p++){ctx.beginPath();ctx.moveTo(p,-k.width);ctx.lineTo(p,k.width);ctx.stroke();}
   for(let p=-Math.ceil(k.width);p<=Math.ceil(k.width);p++){ctx.beginPath();ctx.moveTo(-span,p);ctx.lineTo(span,p);ctx.stroke();}
   ctx.save();ctx.rotate(scene.heading);ctx.strokeStyle='#d99526';ctx.lineWidth=2/group.scale;ctx.setLineDash([.25,.17]);ctx.strokeRect(-k.length/2,-k.width/2,k.length,k.width);ctx.setLineDash([]);ctx.restore();
   const v=makeVehicle({kind:group.kind,zone:'yard',x:0,y:0,heading:scene.heading});v.airborne=scene.airborne;
   drawVehicle(ctx,v,art);ctx.restore();
   ctx.strokeStyle='#e775b1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left+443,top+330);ctx.lineTo(left+457,top+330);ctx.moveTo(left+450,top+323);ctx.lineTo(left+450,top+337);ctx.stroke();
   ctx.fillStyle=foreground;ctx.font='15px sans-serif';ctx.fillText('Rectangle ambre : collision inchangée · croix rose : pivot du véhicule',left+25,top+547);
   ctx.fillText('PNG original non retouché · test du renderer natif · aucune nouvelle cote canonique',left+25,top+572);
   ctx.restore();
  }
  fs.writeFileSync(out+'/'+group.name+'.png',canvas.toBuffer('image/png'));
  fs.writeFileSync(out+'/'+group.name+'.json',JSON.stringify({version:156,renderer:'prototype/world-vehicles.mjs drawVehicle',backend:'@napi-rs/canvas native Canvas; not browser',scenes:group.scenes,scale:group.scale,gameplayEnvelopeMetres:[k.length,k.width],asset:group.kind==='apc'?APC_VIEW_V156:CHEYENNE_LANDED_VIEW_V156,flightAsset:group.kind==='dropship'?CHEYENNE_VIEW_V155:null,limitations:['Static harness of actual renderer, not interactive playtest.','Visual scale preserves existing gameplay length; no new official dimension.','Generated images remain review-pending; not calibrated 3D or animation.']},null,2)+'\n');
  process.stdout.write(group.name+'.png\n');
 }
})();
