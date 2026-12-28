// node scripts/test_stretcher_handling_art_v152.cjs <output> [baseline-commit]
// Prepared handling clocks, actual drawStretcher + drawSquad, unchanged full
// simulation state. Native, zoom, eight caps and temporal contact witnesses.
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
  for(const [name,zoom,caps,reduced]of [['native',1,false,false],['zoom',2.4,false,false],['caps',1.65,true,false],['reduced',2.4,false,true],['transition',2.4,false,false]]){
   const {png,...data}=await page.evaluate(async({name,zoom,caps,reduced,baseline})=>{
    const {beginWorld,getZone,interact,encodeWorld}=await import('/prototype/world-engine.mjs'),{hadley}=await import('/prototype/world-hadley.mjs');
    const {mobilize}=await import('/prototype/world-specialists.mjs'),{toggleAmmo,magazine,reloadTime}=await import('/prototype/world-ammo.mjs');
    const {loadMarineSprites}=await import('/prototype/marine.mjs'),{drawSquad}=await import('/prototype/world-team-art.mjs');
    const {drawStretcher}=await import('/prototype/world-stretcher-art.mjs'),rig=await import('/prototype/world-team-transitions.mjs');
    const handling=baseline?null:await import('/prototype/world-stretcher-pose.mjs');
    const marine=loadMarineSprites();await Promise.all([...Object.values(marine.legs),...Object.values(marine.torso),...Object.values(marine.crew)].map(image=>image.decode()));
    const template=beginWorld(hadley);for(let n=0;n<3;n++)interact(hadley,template);mobilize(hadley,template);toggleAmmo(template);template.enemies.forEach(e=>e.hp=0);
    const stages=[['Prise','stabilize',.18],['Accroupis','stabilize',.4],['Lever','stabilize',.8],['Porter','carry',0],['Poser','handoff',.2],['Au sol','handoff',.55],['Libérer','handoff',.9],['Reprise','idle',0]];
    const temporal=[['Approche','approach',0],['Prise','stabilize',.2],['Poignées','stabilize',.5],['Levée','stabilize',.86],['Portage','carry',0],['Pose','handoff',.23],['Libération','handoff',.9],['Arme','idle',0]];
    const rows=caps?stages.slice(0,7):template.squad.members.map(m=>m.role),cols=8,w=zoom===1?184:310,h=zoom===1?170:270,left=180,top=125;
    const canvas=document.querySelector('canvas'),g=canvas.getContext('2d',{willReadFrequently:true});canvas.width=left+cols*w+20;canvas.height=top+rows.length*h+48;
    g.fillStyle='#0c191c';g.fillRect(0,0,canvas.width,canvas.height);g.fillStyle='#b9dfcd';g.font='600 14px monospace';g.fillText('SURVIVOR / BRANCARD À DEUX / '+(baseline?'AVANT v1.51':'APRÈS v1.52'),24,28);
    g.fillStyle='#e7eee8';g.font='600 25px system-ui';g.fillText(caps?'Prise, levée et pose dans les huit caps':name==='transition'?'Raccords temporels des deux mêmes bras':reduced?'Contacts et repli avec effets réduits':'Prise, levée et pose · '+(zoom===1?'taille de jeu':'agrandissement × '+zoom),24,65);
    g.fillStyle='#b7d3c8';g.font='13px monospace';g.textAlign='center';(caps?['E','SE','S','SO','O','NO','N','NE']:(name==='transition'?temporal:stages).map(x=>x[0])).forEach((label,i)=>g.fillText(label,left+(i+.5)*w,107));
    const tile=document.createElement('canvas');tile.width=w-2;tile.height=h-2;const ctx=tile.getContext('2d',{willReadFrequently:true}),records=[];
    const scale=zoom*56/2.912,zone=getZone(hadley,'lv426');
    for(let row=0;row<rows.length;row++){
     g.textAlign='left';g.fillStyle='#e4eee6';g.font='600 16px system-ui';g.fillText(caps?rows[row][0]:rows[row],20,top+row*h+48);g.font='12px monospace';g.fillText('× '+zoom,20,top+row*h+69);
     const state=structuredClone(template),index=caps?0:row,m=state.squad.members[index],other=state.squad.members[(index+1)%6],visible={...state,squad:{...state.squad,members:[m,other]}},b=state.stretcher;
     rig.clearTeamTransitions();
     for(let col=0;col<8;col++){
      const [label,phase,fraction]=caps?rows[row]:(name==='transition'?temporal:stages)[col],angle=caps?col*Math.PI/4:.34;
      const make=()=>{
       state.time=100+col*.6;state.tick=6000+col*36;Object.assign(b,{patient:phase==='idle'?'':'sacha',phase,carriers:phase==='idle'?[]:[m.id,other.id],x:1029,y:461,heading:phase==='idle'?0:angle,elapsed:phase==='carry'||phase==='idle'||phase==='approach'?0:fraction*(phase==='handoff'?3:2)});
       for(const [i,actor]of [m,other].entries()){
        const end=i?-1:1;Object.assign(actor,{x:b.x+end*1.47*Math.cos(angle),y:b.y+end*1.47*Math.sin(angle),heading:i?angle:angle-Math.PI,moving:false,shotAt:-100});
        const clip=magazine(state,actor);clip.left=0;clip.reload=reloadTime(actor)*.6;clip.spares=3;
       }
       visible.time=state.time;visible.tick=state.tick;
      };
      make();if(name!=='transition')rig.clearTeamTransitions();
      const camera={x:1024,y:456,w:10,h:10,scale};
      const render=()=>{ctx.clearRect(0,0,tile.width,tile.height);ctx.save();ctx.translate(tile.width/2,tile.height/2+12);ctx.scale(scale,scale);ctx.translate(-b.x,-b.y);drawStretcher(ctx,visible,camera,reduced);drawSquad(ctx,visible,zone,camera,marine,reduced);ctx.restore()};
      const before=encodeWorld(state);render();
      if(name==='transition'){
       // Render a real sequence at fixed simulation intervals, retaining the
       // previous pose rather than reconstructing each temporal sample cold.
       for(let n=1;n<=12;n++){state.time=100+col*.6+n/60;visible.time=state.time;render()}
      }
      const x=left+col*w,y=top+row*h;g.fillStyle='#213437';g.fillRect(x+1,y+1,w-2,h-2);g.drawImage(tile,x+1,y+1);
      const rgba=ctx.getImageData(0,0,tile.width,tile.height).data;let hash=2166136261;for(const value of rgba)hash=Math.imul(hash^value,16777619);
      // The temporal witness advances only the prepared time, outside draw.
      const afterTime=state.time;state.time=100+col*.6;const unchanged=encodeWorld(state)===before;state.time=afterTime;
      records.push({role:m.role,partner:other.role,label,phase,fraction,heading:angle,hash:hash>>>0,unchanged,pose:handling?.stretcherHandling(state,reduced)??null});
     }
    }
    g.fillStyle='#b9cec3';g.font='12px monospace';g.textAlign='left';g.fillText('États préparés ; vrais dessins du jeu. Vêtements et armes sources inchangés. Rig projeté 2D ; fidélité anatomique 3D non certifiée.',20,canvas.height-17);
    return {records,width:canvas.width,height:canvas.height,png:canvas.toDataURL()};
   },{name,zoom,caps,reduced,baseline:!!base});
   assert.equal(data.records.length,caps?56:48);assert.ok(data.records.every(r=>r.unchanged));assert.deepEqual(errors,[]);
   if(caps)for(let row=0;row<7;row++)assert.equal(new Set(data.records.slice(row*8,row*8+8).map(r=>r.hash)).size,8);
   fs.writeFileSync(path.join(out,'stretcher-'+name+'.png'),Buffer.from(png.split(',')[1],'base64'));reports.push({name,zoom,caps,reduced,...data});
  }
  fs.writeFileSync(path.join(out,'stretcher-art.json'),JSON.stringify({browser:browser.version(),base:base||null,classification:'prepared_clocks_actual_game_draw',reports,errors},null,2)+'\n');console.log('PASS',reports.reduce((sum,r)=>sum+r.records.length,0),'handling views');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
