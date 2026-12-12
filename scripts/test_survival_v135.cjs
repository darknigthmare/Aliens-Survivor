// node scripts/test_survival_v135.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// Use --win alone for the independent desktop extraction checkpoint.
// Serve dist/ after build_web.py and (for --offline) build_standalone.py.
// Use disposable profiles only. JSON on stdout, screenshots in /tmp.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const standalone=process.argv.includes('--offline'),mode=standalone?'offline':'web';
const win=process.argv.includes('--win');
assert.ok(!win||!standalone,'--win uses the web build');
const selected=win?'1440':process.argv.slice(4).find(x=>x!=='--offline');
const screens=[[1440,900],[390,844],[844,390]].filter(([w])=>!selected||Number(selected)===w);
assert.ok(screens.length,'Unknown viewport');
const mission='mission_survival',html=standalone?'/offline/Aliens-Survivor.html':'/prototype/index.html';
const entry=origin+html+'?contrat='+mission+'&reprendre=1';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={version:'1.35',startedAt:new Date().toISOString(),mode,entry,
  command:'node scripts/test_survival_v135.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'Fresh v4 profiles and paused checkpoints using create, serializeRun and restoreRun. Ordinary spawns postponed. Browser inputs drive the live game.',
    'Start one point below level 2. Two fixed XP samples at 90 and 290 pixels. The Marine remains still.',
    'An elite chest and two complete recipes are placed at the start for the cancellation, reload, exit and return test.',
    'A closed hangar door, relay, wave, boss and extraction boundaries use positioned saves. One sample begins 160 pixels away before the lull. Earlier elite milestones and the final defeat of the boss are fixtures. The 30-minute campaign is not played.',
    'An active extraction resumes at 1 HP over an acid pool before a damage tick. No death, win, credit award or end screen is injected.',
    standalone?'The packaged HTML is loaded once per screen over localhost. Network is then disabled. Loading uses the pause menu, not file://.':'The web build and its local source files are compared by SHA-256.',
    'Headless Chromium, emulated touch and a keyboard. No physical device, performance benchmark, human balancing or artistic certification.'
  ],screens:[],hashes:{},errors:[]};
if(win)report.method=[report.method[0],
  'Desktop Hadley save at 25:29, extraction active for 29 s, player on pad. Relay, earlier milestones and boss defeat are fixtures. No win or payout is injected.',
  'The browser completes the remaining 60 ticks twice from the same paused checkpoint across a page reload. Check profile, report, replay rights and absence of duplicate credit.',
  'Automated threshold test only. No human campaign, balancing or artistic certification.'];
async function checkBuild(browser){
  const files=standalone?[html]:['index.html','combat-console.css','view.mjs','core.mjs','save.mjs','survival.mjs',
    'survival-offers.mjs','survival-samples.mjs','survival-report.mjs','survival-guide.mjs',
    'meta.mjs','progression.mjs','requisitions.mjs','chest-choice.mjs','render-bounds.mjs','franchise-art.mjs'].map(x=>'/prototype/'+x);
  const context=await browser.newContext();
  try{
    for(const file of files){
      const response=await context.request.get(origin+file);
      assert.equal(response.status(),200,file);
      const local=readFileSync(join(__dirname,'..',standalone?'dist':'',file));
      report.hashes[file]=digest(await response.body());
      assert.equal(report.hashes[file],digest(local),file+' differs from the served build');
      if(standalone)report.bytes=local.length;
      await response.dispose();
    }
  }finally{await context.close();}
}
const frames=(page,n=3)=>page.evaluate(n=>new Promise(resolve=>{
  function next(){if(--n===0)resolve();else requestAnimationFrame(next);}
  requestAnimationFrame(next);
}),n);
async function run(browser,width,height){
  const C=await import('../prototype/core.mjs');
  const {PROFILE_KEY,newProfile,validProfile}=await import('../prototype/meta.mjs');
  const {SAVE_KEY,serializeRun,restoreRun}=await import('../prototype/save.mjs');
  const {survivalEliteTimes}=await import('../prototype/survival.mjs');
  const touch=width<900;
  const row={viewport:[width,height],controls:touch?'touch':'keyboard and mouse',captures:[],guidance:[],requests:0};
  report.screens.push(row);
  function fresh(){
    const s=C.create(135,'weapon_m41a',mission);
    s.paused=true;s.nextSpawn=1e9;
    return s;
  }
  function encode(s){
    const raw=serializeRun(s);
    assert.ok(restoreRun(raw).paused,'paused fixture required');
    return raw;
  }
  const sample=fresh(),far={x:sample.p.x+290,y:sample.p.y,xp:1};
  if(win){
    sample.tick=1529*60;sample.extractionHold=29*60;
    sample.terminal.activated=sample.bossSpawned=sample.bossDefeated=true;
    sample.eliteMilestones=[...survivalEliteTimes(mission)];
    Object.assign(sample.p,sample.exit);
  }else{
    sample.p.xp=C.xpNeeded(sample)-1;
    sample.drops.push({x:sample.p.x+90,y:sample.p.y,xp:2},far);
  }
  const localStorage=[{name:PROFILE_KEY,value:JSON.stringify(newProfile())},{name:SAVE_KEY,value:encode(sample)}];
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference',
    storageState:{cookies:[],origins:[{origin,localStorage}]}});
  const page=await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',err=>report.errors.push(err.message));
  page.on('request',req=>{
    if(!/^https?:/.test(req.url()))return;
    row.requests++;
    if(standalone&&req.url()!==entry)report.errors.push('External resource '+req.url());
  });
  page.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))report.errors.push(res.status()+' '+res.url());});
  page.on('requestfailed',req=>{if(!req.url().endsWith('favicon.ico'))report.errors.push(req.url()+' '+req.failure()?.errorText);});
  const by=selector=>page.locator(selector);
  const input=selector=>touch?by(selector).tap():by(selector).click();
  const raw=()=>page.evaluate(k=>localStorage.getItem(k),SAVE_KEY);
  const profile=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),PROFILE_KEY);
  const interact=()=>touch?input('#interact'):page.keyboard.press('e');
  const cards='#choices [data-offer]';
  const savePanel='#field-console';
  async function check(selector,{scroll=false}={}){
    const locator=by(selector);
    if(scroll)await locator.scrollIntoViewIfNeeded();
    const box=await locator.evaluate(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return {x,y,width,height,overflow:el.scrollWidth-el.clientWidth};
    });
    const {x,y,width:w,height:h,overflow}=box;
    assert.ok(w>0&&h>0&&x>=-1&&y>=-1&&x+w<=width+1&&y+h<=height+1&&overflow<=1,
      selector+' not readable '+JSON.stringify(box));
    return box;
  }
  async function capture(label){
    await frames(page);
    const path='/tmp/survival-v135-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function pause(){
    if(touch)await input('#pause');else await page.keyboard.press('p');
    await by('#resume').waitFor();
  }
  async function save(){
    await input('#save');
    assert.match(await by('#save-status').textContent(),/enregistrée/);
    const s=restoreRun(await raw());
    assert.equal(s.paused,true);
    return s;
  }
  async function load(s){
    const prior=s?encode(s):await raw();
    if(s)await page.evaluate(([key,value])=>localStorage.setItem(key,value),[SAVE_KEY,prior]);
    await input('#load');
    await page.waitForFunction(()=>document.querySelector('#field-console').open&&document.querySelector('#save-status').textContent.includes('restaurée'));
    await frames(page);
    assert.equal(await raw(),prior);
  }
  async function guidance(stage,phase){
    await by('#survival-guide[data-stage="'+stage+'"][data-phase="'+phase+'"]').waitFor();
    const box=await check('#survival-guide');
    const info=await page.evaluate(()=>{
      const get=id=>document.getElementById(id).textContent.trim();
      const guide=document.getElementById('survival-guide'),r=guide.getBoundingClientRect();
      const overlaps=[...document.querySelectorAll('.mission-ident,#pause,.tracker-scope,.experience,#touch,#field-actions,#status:not(.quiet)')].filter(e=>{
        if(!e.getClientRects().length||getComputedStyle(e).opacity==='0')return false;
        const b=e.getBoundingClientRect();
        return Math.min(r.right,b.right)-Math.max(r.left,b.left)>1&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>1;
      }).map(e=>e.id||e.className);
      const direction=document.getElementById('survival-direction');
      return {clock:get('field-clock'),signal:get('survival-phase'),objective:get('survival-objective'),
        command:get('survival-command'),distance:get('survival-distance'),arrow:direction.hidden?'':direction.getAttribute('aria-label'),overlaps};
    });
    row.guidance.push({stage,phase,...info,box});
    assert.ok(info.objective&&info.signal);assert.deepEqual(info.overlaps,[]);
    return info;
  }
  async function offers(){
    await by(cards).first().waitFor();
    await check('.rank-panel');
    const ids=await by(cards).evaluateAll(nodes=>nodes.map(el=>el.dataset.offer));
    await page.waitForFunction(()=>[...document.querySelectorAll('#choices img')].every(e=>e.complete&&e.naturalWidth>0));
    for(const id of ids)await check('[data-offer="'+id+'"]',{scroll:true});
    return ids;
  }
  async function choose(ids,id){
    assert.ok(ids.includes(id));
    if(touch)await input('[data-offer="'+id+'"]');else await page.keyboard.press(String(ids.indexOf(id)+1));
    await by('.rank-panel').waitFor({state:'hidden'});
  }
  async function walk(direction,until){
    if(!touch){
      await page.keyboard.down('Arrow'+direction);
      try{await until();}finally{await page.keyboard.up('Arrow'+direction);}
    }else{
      const b=await check('[data-key="'+direction.toLowerCase()+'"]');
      const session=await context.newCDPSession(page);
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
      try{await until();}finally{
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await session.detach();
      }
    }
  }
  async function checkTouchPad(exit){
    // The fixture stands exactly at pad centre. Project its rendered 32 px
    // radius through the clamped camera and compare to real button bounds.
    const buttons=await by('#field-actions button:visible').evaluateAll(nodes=>nodes.map(el=>{
      const {x,y,right,bottom}=el.getBoundingClientRect();
      return {id:el.id,x,y,right,bottom};
    }));
    assert.equal(buttons.length,7);
    const group=await check('#field-actions');
    const reload=buttons.find(b=>b.id==='reload');
    if(width>height){
      assert.equal(reload.right,group.x+group.width);
      assert.equal(reload.bottom,group.y+group.height);
    }else{
      assert.equal(reload.x,group.x);assert.equal(reload.y,group.y);
    }
    const canvas=await by('#game').evaluate(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      return {x,y,width,height,w:el.width,h:el.height};
    });
    const project=(v,total,size)=>v-Math.max(0,Math.min(total-size,v-size/2));
    const x=canvas.x+project(exit.x,C.COLS*C.TILE,canvas.w)*canvas.width/canvas.w;
    const y=canvas.y+project(exit.y,C.ROWS*C.TILE,canvas.h)*canvas.height/canvas.h;
    const radius=32*Math.max(canvas.width/canvas.w,canvas.height/canvas.h);
    const clearance=Math.min(...buttons.map(b=>Math.hypot(Math.max(0,b.x-x,x-b.right),Math.max(0,b.y-y,y-b.bottom))))-radius;
    row.pad={buttons,center:[x,y],radius,clearance};
    assert.ok(clearance>0,'an action button covers the extraction pad');
  }
  async function samples(){
    // Freeze a live browser frame while the nearer sample is in flight. One
    // rendered frame runs at most six fixed simulation ticks in view.mjs.
    let partial;
    for(let i=0;i<4;i++){
      await by('#resume').evaluate(el=>el.addEventListener('click',()=>{
        requestAnimationFrame(()=>document.querySelector('#pause').click());
      },{once:true}));
      await input('#resume');await by('#resume').waitFor();
      partial=await save();
      if(partial.tick>0)break;
    }
    assert.ok(partial.tick>0&&partial.drops.length===2);
    const distance=partial.drops[0].x-partial.p.x;
    assert.ok(distance>0&&distance<90,'near sample must move before collection');
    assert.equal(partial.p.x,sample.p.x);
    assert.equal(partial.p.xp,sample.p.xp);
    assert.deepEqual(partial.drops[1],far);
    await load();
    await input('#resume');
    const ids=await offers();
    assert.equal(ids.length,3);assert.equal(new Set(ids).size,3);
    const weapon=ids.find(id=>id.startsWith('equip:'));
    const passive=ids.find(id=>['cadence','armor','specialization'].includes(id)||id.startsWith('passive:'));
    assert.ok(weapon&&passive,'an additional weapon and a passive must both be selectable');
    assert.match(await by('#rank-title').textContent(),/Niveau 2/);
    await capture('choices');
    await choose(ids,weapon);const guide=await guidance('relay','montée');
    assert.ok(guide.arrow&&guide.distance,'initial routing must include a labelled direction and distance');
    await check('#field-xp');
    assert.equal(await by('#field-xp').evaluate(e=>e.value),1);
    await capture('guide');
    await pause();
    const upgraded=await save();
    assert.equal(upgraded.p.level,2);assert.equal(upgraded.p.xp,1);
    assert.equal(upgraded.p.x,sample.p.x);assert.equal(upgraded.p.y,sample.p.y);
    assert.deepEqual(upgraded.drops,[far]);assert.equal(upgraded.supportWeapons[0].weaponId,weapon.slice(6));
    await load();assert.deepEqual(await save(),upgraded);
    // Replay the pre-collection checkpoint to choose the alternative offered by the same run.
    await load(partial);await input('#resume');
    assert.deepEqual(await offers(),ids);await choose(ids,passive);
    await pause();const alternative=await save();
    const id=passive==='armor'?'passive_armor':passive.startsWith('passive:')?passive.slice(8):C.WEAPON_DEFS[alternative.weaponId].passive;
    assert.equal(C.passiveRank(alternative,id),1);assert.equal(alternative.supportWeapons.length,0);
    row.samples={startDistance:90,partialTick:partial.tick,partialDistance:distance,remainingDistance:290,
      playerStationary:true,level:upgraded.p.level,xp:upgraded.p.xp,offers:ids,selectedOnSeparateLoads:[weapon,passive]};
  }
  async function chest(){
    const s=fresh();
    s.p.rank=8;s.p.level=22;
    assert.ok(C.equipWeapon(s,'weapon_m56'));s.supportWeapons[0].rank=8;
    for(const id of ['passive_cadence','passive_stabilizer']){
      for(let i=0;i<3;i++)assert.ok(C.raisePassive(s,id));
    }
    s.chests.push({x:s.p.x,y:s.p.y,kind:'elite'});
    await load(s);await input('#resume');
    const ids=await offers();assert.deepEqual(ids,['evolve:weapon_m41a','evolve:weapon_m56']);
    await capture('chest');
    if(touch)await input('#chest-cancel');else await page.keyboard.press('Escape');
    await by('.rank-panel').waitFor({state:'hidden'});await frames(page,12);
    await pause();const cancelled=await save();
    assert.equal(cancelled.chests.length,1);assert.equal(cancelled.pendingChest,null);
    assert.equal(cancelled.chests[0].deferred,true);
    assert.equal(cancelled.evolved,false);assert.equal(cancelled.supportWeapons[0].evolved,false);
    await load();await input('#resume');await frames(page,10);
    assert.equal(await by('.rank-panel').isVisible(),false);
    assert.equal(await by('#interact').textContent(),'Interagir');
    await capture('deferred');
    await interact();assert.deepEqual(await offers(),ids);
    await input('#chest-cancel');await by('.rank-panel').waitFor({state:'hidden'});
    await walk('Right',()=>frames(page,30));await pause();
    const outside=await save();
    const moved=outside.p.x-s.p.x;
    assert.ok(moved>48,'walk out of chest reach');
    assert.equal(outside.chests[0].deferred,undefined);
    await input('#resume');
    // In landscape the left pad is under the first card. Releasing a held
    // movement must never be treated as the tap that selects the evolution.
    await page.evaluate(()=>{
      window.movementCardClicks=[];
      document.querySelector('#choices').addEventListener('click',e=>{
        const card=e.target.closest('[data-offer]');
        if(card)window.movementCardClicks.push(card.dataset.offer);
      },true);
    });
    await walk('Left',()=>by('.rank-panel').waitFor());await frames(page);
    row.movementCardClicks=await page.evaluate(()=>window.movementCardClicks);
    assert.deepEqual(row.movementCardClicks,[],'releasing movement clicked a newly opened evolution');
    assert.equal(await by('.rank-panel').isVisible(),true);
    assert.deepEqual(await offers(),ids);
    await choose(ids,ids[0]);await pause();
    const final=await save();
    assert.ok(final.evolved);assert.equal(final.supportWeapons[0].evolved,false);
    assert.equal(final.chests.length,0);assert.equal(final.pendingChest,null);
    row.chest={offers:ids,stayedClosedAfterLoad:true,reopenedManually:true,walkedPixels:moved,returned:true,evolution:ids[0],chestsLeft:0};
  }
  async function timeline(){
    const door=C.create(12345,'weapon_m41a',mission);
    door.paused=true;door.nextSpawn=1e9;door.doors.hangar_bulkhead=false;
    Object.assign(door.p,{x:688,y:672});C.restoreGrid(door);
    await load(door);await input('#resume');
    const locked=await guidance('relay','montée');
    assert.equal(locked.command,touch?'Sas':'G · Sas');await capture('door');
    if(touch)await input('#door');else await page.keyboard.press('g');
    await by('#survival-direction').waitFor();
    assert.ok((await guidance('relay','montée')).arrow);
    await pause();assert.equal((await save()).doors.hangar_bulkhead,true);
    const s=fresh();
    Object.assign(s.p,{x:s.terminal.x,y:s.terminal.y});
    s.tick=128*60;
    await load(s);await input('#resume');
    const relay=await guidance('relay','montée');
    assert.equal(relay.command,touch?'Interagir':'E · Interagir');
    await capture('relay');await interact();
    await guidance('survive','pic');await capture('peak');
    await pause();const peak=await save();
    assert.equal(peak.terminal.activated,true);assert.ok(peak.tick>=130*60);
    peak.tick=159*60+30;
    peak.drops.push({x:peak.p.x+160,y:peak.p.y,xp:1});
    await load(peak);await input('#resume');await guidance('survive','accalmie');
    await capture('lull');
    await page.waitForFunction(()=>document.querySelector('#field-xp').value===1);
    await pause();const lull=await save();
    assert.equal(lull.drops.length,0);assert.equal(lull.p.x,peak.p.x);
    row.samples.lullPickupDistance=160;
    assert.ok(lull.tick>=160*60);
    lull.tick=1439*60+45;lull.eliteMilestones=[...survivalEliteTimes(mission)];
    await load(lull);await input('#resume');await guidance('boss','pic');
    await capture('boss');await pause();const boss=await save();
    assert.ok(boss.bossSpawned&&!boss.bossDefeated&&boss.enemies.some(e=>e.finalElite));
    boss.tick=1498*60;boss.bossDefeated=true;boss.enemies=[];boss.bullets=[];
    Object.assign(boss.p,boss.exit);
    await load(boss);await input('#resume');await guidance('wait','pic');
    await guidance('extract','pic');await capture('extract');
    await interact();await guidance('hold','pic');await capture('hold');
    if(touch)await checkTouchPad(boss.exit);
    await pause();const held=await save();
    assert.ok(held.extractionHold>0&&held.extractionHold<1800);
    await frames(page,5);assert.deepEqual(await save(),held);
    await load();await input('#resume');await guidance('hold','pic');
    await frames(page,5);await pause();const resumed=await save();
    assert.ok(resumed.extractionHold>held.extractionHold);
    row.hold={savedTicks:held.extractionHold,resumedTicks:resumed.extractionHold};
    return resumed;
  }
  async function endScreen(s){
    s.tick+=19-s.tick%20;s.p.hp=1;s.p.invuln=0;
    s.acid.push({x:s.p.x,y:s.p.y,r:16,until:s.tick+120});
    await load(s);
    const before=await raw();
    await input('#resume');await by('#survival-report').waitFor();
    assert.match(await by('#console-title').textContent(),/Signal perdu/);
    assert.equal(await by('#save-status').textContent(),'');
    const cause=await by('#report-cause').textContent(),tip=await by('#report-tip').textContent();
    assert.match(cause,/flaque d.acide/i);assert.ok(tip.trim().length>5);
    await check(savePanel);
    assert.equal(await by('#survival-report').getAttribute('data-result'),'dead');
    assert.equal(await by('#report-stats dd').last().textContent(),String(s.seed));
    await check('#report-cause',{scroll:true});await check('#report-tip',{scroll:true});
    await capture('report');
    await check('#retry-survival',{scroll:true});
    const paid=await profile();
    assert.ok(validProfile(paid));assert.equal(paid.runs,1);assert.deepEqual(paid.progression.wins,[]);
    await input('#retry-survival');
    await by(savePanel).waitFor({state:'hidden'});await guidance('relay','montée');
    assert.equal(await raw(),before,'Retry must preserve the existing checkpoint');
    await capture('retry');await pause();
    assert.deepEqual(await profile(),paid);
    const retried=await save();
    for(const key of ['seed','missionId','weaponId','crewId','difficulty'])assert.equal(retried[key],s[key],key);
    assert.deepEqual(retried.sector,s.sector);assert.deepEqual(retried.rules,s.rules);
    assert.equal(retried.p.level,1);assert.equal(retried.p.hp,retried.p.maxHp);
    assert.equal(retried.terminal.activated,false);assert.equal(retried.bossSpawned,false);
    assert.equal(retried.extractionHold,-1);assert.ok(retried.tick<s.tick);
    row.report={cause,tip,retrySeed:retried.seed,kitPreserved:true,checkpointPreservedUntilManualSave:true,
      profileRuns:paid.runs,wins:paid.progression.wins};
  }
  async function victory(){
    const checkpoint=await raw(),initial=await profile();
    assert.equal(initial.credits,0);assert.deepEqual(initial.progression.wins,[]);
    let paid,stats;
    for(const attempt of ['win','win-reload']){
      if(paid){await page.reload();await by('#resume').waitFor();}
      assert.equal(await raw(),checkpoint);
      await input('#resume');await guidance('hold','pic');
      await by('#survival-report[data-result="won"]').waitFor();
      assert.match(await by('#console-title').textContent(),/Extraction réussie/);
      assert.equal(await by('#report-cause').textContent(),'Plateforme tenue');
      assert.equal(await by('#save-status').textContent(),'');
      await check(savePanel);await check('#retry-survival',{scroll:true});
      assert.equal(await by('#retry-survival').isEnabled(),true);
      const state=await profile(),details=await by('#report-stats dd').allTextContents();
      assert.equal(details[0],'25:30');
      assert.ok(validProfile(state));assert.equal(state.runs,1);assert.ok(state.credits>0);
      assert.deepEqual(state.progression.wins,['F86']);
      if(paid){assert.deepEqual(state,paid);assert.deepEqual(details,stats);}
      paid=state;stats=details;
      await capture(attempt);
    }
    await input('#retry-survival');await guidance('relay','montée');
    assert.equal(await raw(),checkpoint);assert.deepEqual(await profile(),paid);
    await pause();const retry=await save();
    assert.equal(retry.seed,sample.seed);assert.equal(retry.missionId,mission);
    assert.equal(retry.extractionHold,-1);assert.equal(retry.bossDefeated,false);
    row.win={checkpointTicks:sample.extractionHold,missionTime:stats[0],credits:paid.credits,earned:paid.earned,
      profileRuns:paid.runs,progression:paid.progression,identicalAfterReload:true,retrySeed:retry.seed};
  }
  try{
    await page.goto(entry);
    if(standalone){
      await context.setOffline(true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }
    await by('#resume').waitFor();
    assert.equal((await profile()).version,4);
    if(win){await victory();row.status='PASS';return;}
    await samples();console.error(mode,width,'sample and alternatives PASS');
    await chest();console.error(mode,width,'chest PASS');
    await endScreen(await timeline());
    if(standalone)assert.equal(row.requests,1);
    row.status='PASS';console.error(mode,width,'guidance, death and retry PASS');
  }catch(error){
    row.status='FAIL';row.failure=error.stack;
    row.lastUi=await by('body').innerText().catch(()=>null);
    await capture('failure').catch(()=>{});
    console.error(mode,width,error.stack);
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
  report.browser=browser.version();
  try{
    await checkBuild(browser);
    for(const screen of screens)await run(browser,...screen);
    assert.deepEqual(report.errors,[]);
    assert.ok(report.screens.every(row=>row.status==='PASS'),'Viewport failure');
    report.captures=report.screens.reduce((n,row)=>n+row.captures.length,0);
    report.status='PASS';
  }catch(error){
    report.status='FAIL';report.failure=error.stack;console.error(error.stack);process.exitCode=1;
  }finally{
    await browser.close();report.finishedAt=new Date().toISOString();
    console.log(JSON.stringify(report,null,2));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
