// node scripts/test_team_reload_art_v149.cjs <output> [baseline-commit]
// Paired six-role reload contact sheets using the real field renderer.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const profiles=(await import(path.resolve('prototype/world-team-reload.mjs'))).TEAM_RELOAD_PROFILES;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(String(error)));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);
   if(url.origin!=='http://localhost:8176')return route.abort();
   if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return route.abort();
   const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
   return base&&file.startsWith('prototype/')?route.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):route.fulfill({path:file,contentType});
  });
  await page.goto('http://localhost:8176/');const reports=[];
  for(const [name,zoom,caps,reduced] of [['detail',3.5,false,false],['native',1,false,false],['directions',2.2,true,false],['reduced',3.5,false,true]]){
   const {png,...data}=await page.evaluate(async({profiles,zoom,caps,reduced,baseline})=>{
    const {beginWorld,interact}=await import('/prototype/world-engine.mjs'),{hadley}=await import('/prototype/world-hadley.mjs');
    const {mobilize}=await import('/prototype/world-specialists.mjs'),{toggleAmmo,magazine,reloadTime}=await import('/prototype/world-ammo.mjs');
    const {commandSquad}=await import('/prototype/world-squad.mjs'),{loadMarineSprites}=await import('/prototype/marine.mjs');
    const {drawFieldMarine}=await import('/prototype/world-crew-art.mjs'),rig=baseline?null:await import('/prototype/world-team-reload.mjs');
    const marine=loadMarineSprites();await Promise.all([...Object.values(marine.legs),...Object.values(marine.torso),...Object.values(marine.crew)].map(image=>image.decode()));
    const template=beginWorld(hadley);for(let i=0;i<3;i++)interact(hadley,template);mobilize(hadley,template);toggleAmmo(template);commandSquad(hadley,template,'hold');template.time=100;template.tick=6000;
    const cols=caps?8:6,w=210,h=170,left=220,top=112,canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});canvas.width=left+cols*w+20;canvas.height=top+6*h+42;
    g.fillStyle='#0c191c';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#b9dfcd';g.font='600 14px monospace';g.fillText('SURVIVOR  /  ESCOUADE  /  V1.49',24,28);
    g.fillStyle='#e7eee8';g.font='600 28px system-ui';g.fillText(caps?'Six rôles, huit caps':zoom===1?'Les gestes à la taille du jeu':reduced?'Six gestes stables en effets réduits':'Prise, extraction, réserve et retour à la visée',24,64);
    g.textAlign='center';g.fillStyle='#b7d3c8';g.font='13px monospace';const stages=['Prise','Extraction','Rangement','Réserve','Insertion','Visée'],names=caps?['E','SE','S','SO','O','NO','N','NE']:stages;names.forEach((text,i)=>g.fillText(text,left+(i+.5)*w,98));
    const records=[];
    for(let row=0;row<6;row++){
     const role=template.squad.members[row].role,edges=[0,...profiles[role].times,1];
     g.textAlign='left';g.fillStyle='#e4eee6';g.font='600 17px system-ui';g.fillText(role,24,top+row*h+68);g.font='13px monospace';g.fillText(role==='marine'?'M41A':'Pistolet',24,top+row*h+91);g.fillText('× '+zoom,24,top+row*h+113);
     for(let col=0;col<cols;col++){
      const state=structuredClone(template),member=state.squad.members[row],progress=caps?(edges[4]+edges[5])/2:(edges[col]+edges[col+1])/2,heading=caps?col*Math.PI/4:0;
      member.heading=member.travelHeading=heading;member.moving=false;member.stride=0;member.shotAt=-100;
      const clip=magazine(state,member);clip.left=0;clip.spares=3;clip.reload=reloadTime(member)*(1-progress);
      const frame=rig?.teamReloadFrame(member,state,reduced),before=JSON.stringify(state),x=left+col*w,y=top+row*h;
      g.fillStyle='#213437';g.fillRect(x+1,y+1,w-2,h-2);g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();g.translate(x+90,y+86);g.scale(zoom*56/2.912,zoom*56/2.912);
      const weapon=frame?.weaponId??(role==='marine'?'weapon_m41a':role==='scout'?'weapon_motion_tracker':'weapon_pistol');
      drawFieldMarine(g,member,state,marine,weapon,0,reduced,0,frame);g.restore();
      const rgba=g.getImageData(x+1,y+1,w-2,h-2).data;let hash=2166136261;for(const value of rgba)hash=Math.imul(hash^value,16777619);
      records.push({role,progress,heading,reduced,stage:frame?.stage,reserveVisible:frame?.reserveVisible,hash:hash>>>0,unchanged:JSON.stringify(state)===before});
     }
    }
    g.fillStyle='#b9cec3';g.font='13px monospace';g.textAlign='left';g.fillText('Créations ORI. Armes et paquetages existants ; chronologie lue dans les vrais chargeurs. Conformité artistique 1:1 à vérifier.',24,canvas.height-15);
    return{records,cache:rig?.teamReloadCacheInfo(),png:canvas.toDataURL()};
   },{profiles,zoom,caps,reduced,baseline:!!base});
   assert.equal(data.records.length,caps?48:36);assert.ok(data.records.every(record=>record.unchanged));assert.deepEqual(errors,[]);
   if(caps)for(let row=0;row<6;row++)assert.equal(new Set(data.records.slice(row*8,row*8+8).map(record=>record.hash)).size,8);
   if(!base)assert.ok(data.cache.entries<=2);
   fs.writeFileSync(path.join(out,'team-reload-'+name+'.png'),Buffer.from(png.split(',')[1],'base64'));reports.push({name,zoom,caps,reduced,...data});
  }
  fs.writeFileSync(path.join(out,'team-reload-art.json'),JSON.stringify({browser:browser.version(),base:base||null,reports,errors},null,2)+'\n');
  console.log('PASS',reports.reduce((sum,report)=>sum+report.records.length,0),'six-role rendered states');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
