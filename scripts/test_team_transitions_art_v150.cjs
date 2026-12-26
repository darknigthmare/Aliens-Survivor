// node scripts/test_team_transitions_art_v150.cjs <output> [baseline-commit]
// Paired actual drawSquad timelines. Prepared inputs, real ammo clocks, one
// selected member in the display list; gameplay and full squad saves stay intact.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',error=>errors.push(String(error)));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);if(url.origin!=='http://localhost:8176')return route.abort();
   if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><canvas></canvas>'});
   if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return route.abort();
   const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
   return base&&file.startsWith('prototype/')?route.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):route.fulfill({path:file,contentType});
  });
  await page.goto('http://localhost:8176/');const reports=[];
  for(const [name,zoom,caps,reduced]of[['detail',3.5,'',false],['native',1,'',false],['reduced',3.5,'',true],['carry-caps',2.2,'carry',false],['return-caps',2.2,'return',false]]){
   const {png,...data}=await page.evaluate(async({zoom,caps,reduced,baseline})=>{
    const {beginWorld,getZone,interact}=await import('/prototype/world-engine.mjs'),{hadley}=await import('/prototype/world-hadley.mjs');
    const {mobilize}=await import('/prototype/world-specialists.mjs'),{toggleAmmo,magazine,reloadTime,capacity}=await import('/prototype/world-ammo.mjs');
    const {loadMarineSprites}=await import('/prototype/marine.mjs'),{drawSquad}=await import('/prototype/world-team-art.mjs');
    const rig=baseline?null:await import('/prototype/world-team-transitions.mjs'),cache=baseline?null:await import('/prototype/world-team-reload.mjs');
    const marine=loadMarineSprites();await Promise.all([...Object.values(marine.legs),...Object.values(marine.torso),...Object.values(marine.crew)].map(image=>image.decode()));
    const template=beginWorld(hadley);for(let i=0;i<3;i++)interact(hadley,template);mobilize(hadley,template);toggleAmmo(template);template.enemies.forEach(e=>e.hp=0);
    const cols=caps?8:10,w=210,h=178,left=200,top=112,canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});canvas.width=left+cols*w+20;canvas.height=top+6*h+42;
    g.fillStyle='#0c191c';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#b9dfcd';g.font='600 14px monospace';g.fillText('SURVIVOR  /  RACCORDS ESCOUADE  /  V1.50',24,28);
    g.fillStyle='#e7eee8';g.font='600 28px system-ui';g.fillText(caps?caps==='carry'?'Les deux vraies poignées, huit caps':'Retour aux armes, huit caps':zoom===1?'Les raccords à la taille du jeu':reduced?'Raccords sans mouvements secondaires':'Course, couverture, recharge, portage et reprise du tir',24,64);
    const labels=caps?['E','SE','S','SO','O','NO','N','NE']:['Course','Couvert','Appui','Salve','Chargeur','Portage','Prise','Poignées','Retour','Tir'];
    g.textAlign='center';g.fillStyle='#b7d3c8';g.font='13px monospace';labels.forEach((text,i)=>g.fillText(text,left+(i+.5)*w,98));
    const records=[];
    function at(state,m,t,heading,done){
     state.time=100+t;state.tick=6000+Math.round(t*60);m.heading=heading;m.travelHeading=heading;m.moving=t<.4;m.stride=(Math.min(t,.4)*44)%40;m.hurt=0;
     state.squad.order=t<.4?'follow':'cover';const clip=magazine(state,m),elapsed=Math.max(0,t-.8)-Math.max(0,Math.min(t,2)-1.4);
     clip.reload=t>=.8?Math.max(0,reloadTime(m)-elapsed):0;clip.left=clip.reload?0:t>=done?capacity(m)-1:capacity(m);clip.spares=t>=done?2:3;
     m.shotAt=t>=done?100+done:t>=.8?100.8:-100;m.aimX=m.x+5*Math.cos(heading);m.aimY=m.y+5*Math.sin(heading);
     const carrier=t>=1.4&&t<2,b=state.stretcher;Object.assign(b,{phase:carrier?'carry':'idle',patient:carrier?'sacha':'',carriers:carrier?[m.id,'other']:[],x:m.x+Math.cos(heading)*1.47,y:m.y+Math.sin(heading)*1.47,heading});
    }
    const tile=document.createElement('canvas');tile.width=w-2;tile.height=h-2;const c=tile.getContext('2d',{willReadFrequently:true});
    for(let row=0;row<6;row++){
     const role=template.squad.members[row].role,done=.8+reloadTime(template.squad.members[row])+.6;
     g.textAlign='left';g.fillStyle='#e4eee6';g.font='600 17px system-ui';g.fillText(role,24,top+row*h+72);g.font='13px monospace';g.fillText('× '+zoom,24,top+row*h+97);
     const targets=caps?Array.from({length:8},(_,i)=>({tick:caps==='carry'?119:130,cap:i,col:i})):Array.from([0,24,34,48,70,84,94,119,130,Math.round((done+.05)*60)],(tick,col)=>({tick,cap:0,col}));
     for(const cap of[...new Set(targets.map(x=>x.cap))]){
      const state=structuredClone(template),m=state.squad.members[row];m.x=1000;m.y=449;
      const visible={...state,squad:{...state.squad,members:[m]}},zone=getZone(hadley,state.zone),camera={x:995,y:444,w:10,h:10,scale:zoom*56/2.912};
      for(let tick=0;tick<=Math.max(...targets.filter(x=>x.cap===cap).map(x=>x.tick));tick++){
       const t=tick/60;at(state,m,t,cap*Math.PI/4,done);visible.time=state.time;visible.tick=state.tick;visible.squad.order=state.squad.order;
       c.clearRect(0,0,tile.width,tile.height);c.save();c.translate(88,112);c.scale(zoom*56/2.912,zoom*56/2.912);c.translate(-m.x,-m.y);
       const before=JSON.stringify(state);drawSquad(c,visible,zone,camera,marine,reduced);c.restore();
       const selected=targets.find(x=>x.cap===cap&&x.tick===tick);if(!selected)continue;
       const x=left+selected.col*w,y=top+row*h;g.fillStyle='#213437';g.fillRect(x+1,y+1,w-2,h-2);g.drawImage(tile,x+1,y+1);
       const rgba=c.getImageData(0,0,tile.width,tile.height).data;let hash=2166136261;for(const value of rgba)hash=Math.imul(hash^value,16777619);
       records.push({role,t,heading:cap*Math.PI/4,reduced,hash:hash>>>0,unchanged:JSON.stringify(state)===before,mode:rig?.teamTransitionState(m,visible),clip:{...magazine(state,m)}});
      }
     }
    }
    g.fillStyle='#b9cec3';g.font='13px monospace';g.textAlign='left';g.fillText('États préparés ; vrai drawSquad. Temps de simulation et stocks inchangés. Géométrie ORI, conformité artistique non certifiée.',24,canvas.height-15);
    return{records,cache:cache?.teamReloadCacheInfo(),png:canvas.toDataURL()};
   },{zoom,caps,reduced,baseline:!!base});
   assert.equal(data.records.length,caps?48:60);assert.ok(data.records.every(record=>record.unchanged));assert.deepEqual(errors,[]);
   if(caps)for(let row=0;row<6;row++)assert.equal(new Set(data.records.slice(row*8,row*8+8).map(record=>record.hash)).size,8);
   fs.writeFileSync(path.join(out,'team-transitions-'+name+'.png'),Buffer.from(png.split(',')[1],'base64'));reports.push({name,zoom,caps,reduced,...data});
  }
  fs.writeFileSync(path.join(out,'team-transitions-art.json'),JSON.stringify({browser:browser.version(),base:base||null,reports,errors},null,2)+'\n');console.log('PASS',reports.reduce((sum,r)=>sum+r.records.length,0),'rendered transition states');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
