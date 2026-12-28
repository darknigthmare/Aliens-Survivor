// node scripts/test_warrior_clearance_art_v152.cjs <output> [baseline-commit]
// Independent component witness: identical open/wall fixtures before/after,
// actual drawWarrior decisions, all 1080 authored impact samples per setting.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const out=process.argv[2],base=process.argv[3];assert.ok(out);if(base)assert.match(base,/^[a-f0-9]{7,40}$/);
(async()=>{
 fs.mkdirSync(out,{recursive:true});const envelopes=JSON.parse(fs.readFileSync('data/warrior-clearance.v152.json','utf8')).entries;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium'}),errors=[],httpErrors=[];
 try{
  const page=await browser.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)httpErrors.push({status:r.status(),url:r.url()})});
  await page.route('**/*',route=>{
   const url=new URL(route.request().url()),file=url.pathname.slice(1);if(url.origin!=='http://localhost:8176')return route.abort();
   if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8>'});
   if(!/^(prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)|assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg))$/i.test(file))return route.abort();
   const contentType=({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)];
   return base&&file.startsWith('prototype/')?route.fulfill({contentType,body:execFileSync('git',['show',base+':'+file])}):route.fulfill({path:file,contentType});
  });
  await page.goto('http://localhost:8176/');
  const {pngs,...report}=await page.evaluate(async({envelopes,baseline})=>{
   const core=await import('/prototype/core.mjs'),{drawWarrior,loadWarriorSprites,warriorPose}=await import('/prototype/warrior.mjs');
   const trauma=await import('/prototype/warrior-trauma.mjs'),reaction=await import('/prototype/warrior-reactions.mjs');
   const clearance=baseline?null:await import('/prototype/warrior-clearance.mjs');
   const check=(test,label)=>{if(!test)throw new Error(label)},directions=['east','southeast','south','southwest','west','northwest','north','northeast'];
   const sprites=loadWarriorSprites();await Promise.all(Object.values(sprites).flatMap(bank=>Object.values(bank)).map(im=>im.decode()));
   const run=core.create(152,'weapon_motion_tracker'),enemy=core.addEnemy(run,'warrior',run.p.x+65,run.p.y);run.nextSpawn=1e9;run.paused=true;Object.assign(enemy,{hp:100,x:0,y:0});
   const parts=Object.keys(envelopes),poses=Object.keys(envelopes[parts[0]]),ages=[0,4,9],scale=72/3.98;
   function motion(pose,cap){
    const m={...enemy.motion,heading:cap*Math.PI/4,facing:directions[cap],stride:0,phase:'prowl',remaining:0};
    if(pose==='prowl_b')m.stride=core.WARRIOR.strideLength/4;if(pose==='prowl_c')m.stride=core.WARRIOR.strideLength/2;
    if(pose==='claw_lift'){m.phase='windup';m.remaining=core.WARRIOR.windupTicks}
    if(pose==='claw_ready'){m.phase='windup';m.remaining=core.WARRIOR.windupTicks-10}
    const elapsed={claw_strike:0,claw_sweep:core.WARRIOR.impactTicks,claw_retract:core.WARRIOR.impactTicks+8,claw_settle:core.WARRIOR.impactTicks+18};
    if(pose in elapsed){m.phase='recover';m.remaining=core.WARRIOR.recoverTicks-elapsed[pose]}return m;
   }
   function project(points,cap){const a=cap*Math.PI/4+Math.PI/30,c=Math.cos(a),s=Math.sin(a);return points.map(p=>[(p[0]*c+p[1]*s)*scale,(p[0]*s-p[1]*c)*scale])}
   function wallFor(part,pose,cap,stage){
    const entry=envelopes[part][pose],base=project(entry.base,cap),full=project(entry.frames[stage].hull,cap);let best=null;
    for(let axis=0;axis<2;axis++)for(const side of [-1,1]){
     const old=Math.max(...base.map(p=>side*p[axis])),peak=Math.max(...full.map(p=>side*p[axis])),gap=peak-old;
     if(gap>.02&&(!best||gap>best.gap)){const at=side*(old+gap/2);best={gap,axis,side,wall:axis===0?[side>0?at:at-.4,-100,.4,200]:[-100,side>0?at:at-.4,200,.4]}}
    }
    return best;
   }
   function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
   function hash(c){const rgba=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data;let h=2166136261,count=0;for(let i=0;i<rgba.length;i++){h=Math.imul(h^rgba[i],16777619);if(i%4===3&&rgba[i])count++}return {hash:h>>>0,opaque:count}}
   const tile=canvas(200,200),ctx=tile.getContext('2d',{willReadFrequently:true});let images=[];const original=ctx.drawImage.bind(ctx);ctx.drawImage=(...args)=>{images.push(args[0]);return original(...args)};
   const records=[],sampleCache=new Map();let changedChoices=0,neutralFallbacks=0;
   clearance?.clearWarriorClearanceMetrics();
   for(const part of parts)for(const pose of poses)for(let cap=0;cap<8;cap++){
    enemy.motion=motion(pose,cap);check(warriorPose(enemy.motion)===pose,'pose map '+pose);const art=reaction.warmWarriorReaction(part,pose,cap*Math.PI/4);await art.image.decode();
    for(const age of ages){
     const stage=reaction.warriorReactionStage(age),wall=wallFor(part,pose,cap,stage);
     for(const setting of ['open','wall']){
      run.tick=100;const impact=trauma.recordWarriorImpact(run,enemy,1,{x:20,y:0},'weapon_m41a');impact.part=part;run.tick=100+age;
      const before=core.snapshot(run),actorBefore=JSON.stringify(enemy),environment={walls:setting==='wall'&&wall?[wall.wall]:[]};
      ctx.clearRect(0,0,200,200);images=[];ctx.save();ctx.translate(100,135);drawWarrior(ctx,enemy,sprites,run.tick,false,environment);ctx.restore();
      check(images.length===1,'body drawn once '+part+' '+pose);check(before===core.snapshot(run)&&actorBefore===JSON.stringify(enemy),'render changed HP, clock or actor');
      const selected=clearance?clearance.warriorClearanceMetrics().last.selected:stage,pixels=hash(tile);
      check(pixels.opaque>100,'empty warrior');if(setting==='open')check(selected===stage,'open reaction changed');
      if(setting==='wall'&&wall&&!baseline){check(selected!==stage,'wall did not constrain authored expansion');changedChoices++;if(selected===null)neutralFallbacks++}
      if(clearance&&selected!==null&&setting==='wall'&&wall){const entry=envelopes[part][pose];check(!clearance.newPenetration(project(entry.base,cap),project(entry.frames[selected].hull,cap),wall.wall),'selected reaction adds penetration')}
      const row={part,pose,cap,age,setting,requested:stage,selected,wall:setting==='wall'?wall:null,...pixels,bodyDraws:images.length,hp:enemy.hp,tick:run.tick,unchanged:true};records.push(row);sampleCache.set([part,pose,cap,age,setting].join('|'),row);
     }
    }
   }
   const pngs={},boards=[];
   for(const [name,pose,setting]of [['walk','prowl_a','wall'],['attack','claw_strike','wall'],['open','prowl_a','open']])for(const zoom of [1,2.4]){
    const w=zoom===1?116:220,h=zoom===1?120:225,left=170,top=112,board=canvas(left+8*w+18,top+15*h+42),g=board.getContext('2d');
    g.fillStyle='#0c191c';g.fillRect(0,0,board.width,board.height);g.fillStyle='#b9dfcd';g.font='600 13px monospace';g.fillText('SURVIVOR / GUERRIER / '+(baseline?'AVANT v1.51':'APRÈS v1.52'),20,27);
    g.fillStyle='#e2eae5';g.font='600 24px system-ui';g.fillText((name==='walk'?'Marche près d’une cloison':name==='attack'?'Attaque près d’une cloison':'Espace ouvert · réaction conservée')+' · '+(zoom===1?'taille native':'zoom × '+zoom),20,62);
    g.font='12px monospace';g.fillStyle='#b4cfc3';g.textAlign='center';directions.forEach((d,i)=>g.fillText(d,left+(i+.5)*w,95));
    const tiles=[];
    for(let pi=0;pi<5;pi++)for(let ai=0;ai<3;ai++)for(let cap=0;cap<8;cap++){
     const part=parts[pi],age=ages[ai],row=pi*3+ai,x=left+cap*w,y=top+row*h,record=sampleCache.get([part,pose,cap,age,setting].join('|'));enemy.motion=motion(pose,cap);const art=reaction.warmWarriorReaction(part,pose,cap*Math.PI/4);await art.image.decode();
     run.tick=100;const hit=trauma.recordWarriorImpact(run,enemy,1,{x:20,y:0},'weapon_m41a');hit.part=part;run.tick=100+age;
     g.fillStyle='#213237';g.fillRect(x+1,y+1,w-2,h-2);if(cap===0){g.textAlign='left';g.fillStyle='#d5e5db';g.font='12px monospace';g.fillText(part+' / '+age+' t',12,y+h*.45)}
     g.save();g.beginPath();g.rect(x+1,y+1,w-2,h-2);g.clip();g.translate(x+w/2,y+h*.72);g.scale(zoom,zoom);
     const wall=record.wall?.wall;if(wall){g.fillStyle='#7198a044';g.fillRect(...wall);g.strokeStyle='#e3b57ba6';g.lineWidth=.8/zoom;g.strokeRect(...wall)}
     const before=core.snapshot(run);drawWarrior(g,enemy,sprites,run.tick,false,{walls:wall?[wall]:[]});check(core.snapshot(run)===before,'board draw mutated state');
     g.strokeStyle='#b7d6b7';g.lineWidth=.75/zoom;g.beginPath();g.moveTo(-2,0);g.lineTo(2,0);g.moveTo(0,-2);g.lineTo(0,2);g.stroke();g.restore();
     g.fillStyle='#b8cdbf';g.font='10px monospace';g.textAlign='center';g.fillText('phase '+record.requested+' → '+(record.selected===null?'corps':record.selected),x+w/2,y+h-8);tiles.push({part,cap,age,selected:record.selected});
    }
    g.textAlign='left';g.fillStyle='#b2cabf';g.font='11px monospace';g.fillText('États préparés ; vrai drawWarrior. Cloison fine = empreinte horizontale ; aucune nouvelle pose, déformation ou collision de jeu.',18,board.height-15);
    const file='clearance-'+name+'-'+(zoom===1?'native':'zoom')+'.png';pngs[file]=board.toDataURL();boards.push({file,zoom,width:board.width,height:board.height,tiles});
   }
   check(records.length===2160,'sample count');return {records,boards,changedChoices,neutralFallbacks,metrics:clearance?.warriorClearanceMetrics()??null,pngs};
  },{envelopes,baseline:!!base});
  for(const [name,png]of Object.entries(pngs))fs.writeFileSync(path.join(out,name),Buffer.from(png.split(',')[1],'base64'));
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);assert.equal(report.records.length,2160);
  fs.writeFileSync(path.join(out,'warrior-clearance-art.json'),JSON.stringify({browser:browser.version(),base:base||null,classification:'prepared_wall_fixtures_actual_drawWarrior',...report,errors,httpErrors},null,2)+'\n');
  console.log('PASS 2160 open/wall samples and six native/zoom boards;',report.changedChoices,'constrained choices');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1;});
