// node scripts/test_expedition_v134.cjs http://127.0.0.1:8765 /usr/bin/chromium
// Serve dist from build_web.py. Add --offline after the Chromium path to test the
// packaged HTML from build_standalone.py. Uses disposable contexts, outputs JSON.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const standalone=process.argv.includes('--offline');
const bundled='/offline/Aliens-Survivor-Expeditions.html';
const field=origin+(standalone?bundled:'/prototype/expedition.html')+'?monde=hadley-horde';
const key='aliens-survivor-expedition-1-hadley-horde';
const selected=process.argv.slice(4).find(x=>x!=='--offline');
const viewports=[[1440,900],[390,844],[844,390]].filter(([width])=>!selected||width===Number(selected));
assert.ok(viewports.length,'Optional viewport width must be 1440, 390, or 844');
const report={version:'1.34',startedAt:new Date().toISOString(),viewports:[],sourceHashes:{},errors:[],
  command:'node scripts/test_expedition_v134.cjs '+origin+' '+process.argv.slice(3).join(' '),
  scope:standalone?'Standalone Expedition HTML via HTTP, then network disconnected. Reloads use the in-game world selector. No direct file:// test.':'Web build, including the campaign map link and full page reloads.',
  method:[
    'A fresh profile records a synthetic Recruit win in F86 via recordProgress. No legacy grants or bypass of menu gates.',
    'A level 4 fixture grants damage 2, multishot 1 and XP one point below level 5. One elite with 1 HP is placed within reach. Its lethal hit, XP, level choice, chest and evolution are handled by the running game.',
    'The saved expedition is moved to the landing pad just before 900 s. Further ordinary spawns and elites are deferred. The player starts evacuation, walks outside, then returns and restarts it.',
    'The web desktop case waits the full 30 s of the second evacuation. Small viewports and standalone cases resume the active hold at 29 s using a clock fixture. Every case settles and reloads the completed save.',
    'A second expedition resumes the checkpoint one tick before evacuation with 1 HP and a nearby hostile. No credits, receipt or terminal state are injected.',
    'Playwright Chromium with touch emulation on the small viewports and a synthetic standard Gamepad API sample for desktop dialog navigation. No physical device or controller, human campaign, balancing, benchmark or artistic approval.'
  ]};
const digest=b=>createHash('sha256').update(b).digest('hex');
async function checkBuild(browser){
  const context=await browser.newContext();
  try{
    if(standalone){
      const local=readFileSync(join(__dirname,'..','dist',bundled)),response=await context.request.get(origin+bundled);
      assert.equal(response.status(),200);
      assert.equal(digest(await response.body()),digest(local),'Served standalone differs from packaged bytes');
      report.bundle={path:bundled,sha256:digest(local),bytes:local.length,contexts:0,externalRequests:[]};
      return;
    }
    for(const file of ['accueil.html','accueil.mjs','expedition.html','expedition-hud.css','world-view.mjs','world-engine.mjs','world-horde.mjs',
      'world-director.mjs','world-contacts.mjs','world-rewards.mjs','world-render.mjs','world-signals.mjs',
      'world-settlement.mjs','horde-navigation.mjs','field-audio.mjs','field-cues.mjs','field-fx.mjs','meta.mjs','progression.mjs']){
      const path='prototype/'+file, served=await context.request.get(origin+'/'+path);
      assert.equal(served.status(),200,path);
      const sha=digest(await served.body());
      assert.equal(sha,digest(readFileSync(join(__dirname,'..',path))),path+' differs from served build');
      report.sourceHashes[path]=sha;
    }
  }finally{await context.close();}
}
async function inspect(page,selector){
  const box=await page.locator(selector).evaluate(el=>{
    const {x,y,width,height}=el.getBoundingClientRect();
    return {x,y,width,height,viewport:[innerWidth,innerHeight],overflow:el.scrollWidth-el.clientWidth};
  });
  const {x,y,width,height,viewport,overflow}=box;
  assert.ok(width>0&&height>0&&x>=-1&&y>=-1&&x+width<=viewport[0]+1&&y+height<=viewport[1]+1&&overflow<=1,
    selector+' outside viewport or horizontally clipped '+JSON.stringify(box));
  return box;
}
const frames=(page,n=3)=>page.evaluate(count=>new Promise(resolve=>{
  function next(){if(--count<=0)resolve();else requestAnimationFrame(next);}
  requestAnimationFrame(next);
}),n);
async function run(browser, width, height){
  const {newProfile,validProfile,PROFILE_KEY}=await import('../prototype/meta.mjs');
  const {recordProgress,worldAccess}=await import('../prototype/progression.mjs');
  const {beginWorld,encodeWorld,decodeWorld}=await import('../prototype/world-engine.mjs');
  const {hadleyHorde:world,hordeNeeded}=await import('../prototype/world-horde.mjs');
  const touch=width<900,lateFixture=touch||standalone;
  const row={viewport:[width,height],controls:touch?'touch':'keyboard and mouse',captures:[]};
  report.viewports.push(row);
  const profile=newProfile();
  recordProgress(profile,{missionId:'mission_survival',difficulty:'recruit',state:'won',tick:1800*60});
  assert.ok(validProfile(profile)&&worldAccess(profile,world.id).allowed);
  assert.equal(profile.version,4);
  assert.deepEqual(profile.progression.wins,['F86']);
  assert.deepEqual(profile.progression.grants,[]);
  const fixture=beginWorld(world), h=fixture.horde;
  const setClock=(s,t)=>{s.tick=Math.round(60*t);s.time=s.horde.elapsed=t;};
  setClock(fixture,180);
  Object.assign(h,{level:4,levelUps:3,xp:hordeNeeded(4)-1,nextSpawn:1e6,nextElite:1e6});
  Object.assign(h.ranks,{damage:2,multishot:1});
  h.enemies.push({kind:'elite',elite:true,hp:1,id:h.nextId++,zone:fixture.zone,
    x:fixture.player.x+2.35,y:fixture.player.y,heading:Math.PI,moving:false});
  let context,page;
  async function load(s,account,menu=false){
    if(context)await context.close();
    const raw=encodeWorld(s);assert.ok(decodeWorld(raw,world),'invalid fixture');
    const localStorage=[{name:key,value:raw},{name:PROFILE_KEY,value:JSON.stringify(account)}];
    context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference',
      storageState:{cookies:[],origins:[{origin,localStorage}]}});
    page=await context.newPage();page.setDefaultTimeout(7500);
    page.on('pageerror',e=>report.errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))report.errors.push(r.status()+' '+r.url());});
    if(standalone){
      page.on('request',req=>{
        if(/^https?:/.test(req.url())&&req.url()!==field)report.bundle.externalRequests.push(req.url());
      });
      await page.goto(field);await context.setOffline(true);report.bundle.contexts++;
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }else if(menu){
      await page.goto(origin+'/prototype/accueil.html?menu=1');
      await press('#main-map');
      const selector='a[href*="monde=hadley-horde"]';
      assert.equal(await page.locator(selector).getAttribute('aria-disabled'),'false');
      await press(selector);await page.waitForURL(field);
    }else await page.goto(field);
    await page.locator('.field:not([inert])').waitFor({state:'visible'});
    assert.equal(await page.locator('#world-select').inputValue(),world.id);
  }
  async function press(selector){
    const target=page.locator(selector);
    if(touch)await target.tap();else await target.click();
  }
  async function reload(){
    if(!standalone){await page.reload();return;}
    // Both worlds share the same standalone document. Leaving the world saves
    // it and returning re-enters the real decoder without another HTTP load.
    await page.selectOption('#world-select','hadley');
    await press('#pause');await page.selectOption('#world-select',world.id);
    assert.equal(await page.locator('#world-select').inputValue(),world.id);
  }
  const action=()=>touch?press('[data-act="interact"]'):page.keyboard.press('e');
  const account=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),PROFILE_KEY);
  async function saved(){
    const raw=await page.evaluate(k=>localStorage.getItem(k),key);
    const s=decodeWorld(raw,world);assert.ok(s,'UI wrote an unreadable save');return s;
  }
  async function snap(name){
    await frames(page);
    const path='/tmp/hadley-v134-'+(standalone?'offline-':'')+width+'x'+height+'-'+name+'.png';
    await page.screenshot({path});row.captures.push(path);
  }
  async function pauseSave(pause='#pause'){
    await press(pause);await press('#save');await inspect(page,'#field-pause');
    const before=await saved();await frames(page,6);await press('#save');
    const after=await saved();assert.equal(after.tick,before.tick);assert.deepEqual(after.horde,before.horde);
    return before;
  }
  const cards='#horde-offers [data-choice]';
  const openOffers=async()=>{
    await page.locator(cards).first().waitFor({state:'visible'});
    await inspect(page,'#horde-offers');
    await inspect(page,'#horde-pause');
    if(await page.locator('#horde-cancel').isVisible())await inspect(page,'#horde-cancel');
    for(let i=0;i<await page.locator(cards).count();i++)await inspect(page,cards+'[data-choice="'+i+'"]');
    return page.locator(cards).allTextContents();
  };
  async function checkPadNavigation(){
    await page.evaluate(()=>{
      const buttons=Array.from({length:16},()=>({pressed:false}));
      const pad={index:0,connected:true,mapping:'standard',buttons,axes:[0,0,0,0]};
      Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
    });
    await frames(page);
    for(const [index,focus] of [[15,'1'],[14,'0']]){
      await page.evaluate(i=>navigator.getGamepads()[0].buttons[i].pressed=true,index);
      await frames(page);
      assert.equal(await page.evaluate(()=>document.activeElement.dataset.choice),focus);
      await page.evaluate(i=>navigator.getGamepads()[0].buttons[i].pressed=false,index);
      await frames(page);
    }
    await page.evaluate(()=>{delete navigator.getGamepads;});
    row.syntheticPadNavigation='PASS';
  }
  async function move(direction,condition){
    if(!touch){
      await page.keyboard.down(direction);
      try{await page.waitForFunction(condition);}finally{await page.keyboard.up(direction);}
    }else{
      const selector='[data-hold="'+(direction==='ArrowRight'?'right':'left')+'"]';
      const box=await inspect(page,selector);
      const session=await context.newCDPSession(page);
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
      try{await page.waitForFunction(condition);}finally{
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
      }
    }
  }
  try{
    await load(fixture,profile,true);
    const levels=await openOffers();
    assert.equal(levels.length,3);await snap('level');
    if(!touch)await checkPadNavigation();
    if(touch)await press(cards+'[data-choice="0"]');else await page.keyboard.press('1');
    await page.waitForFunction(()=>/coffre/i.test(document.querySelector('#prompt').textContent));
    assert.match(await page.locator('#horde-level').textContent(),/Niv. 5 · 1 élim/);
    assert.equal(await page.locator('#horde-xp').evaluate(e=>e.value),17);
    assert.equal(await page.locator('[data-hold="fire"]').isVisible(),false);
    if(touch)await inspect(page,'[data-act="interact"]');
    await inspect(page,'#horde-status');await snap('drop');
    await press('#map');await inspect(page,'#atlas');
    const destinations=await page.locator('#waypoint option').allTextContents();
    assert.equal(destinations.filter(d=>/Coffre d’élite/.test(d)).length,1);
    await page.locator('#waypoint').selectOption({label:destinations.find(d=>/Coffre d’élite/.test(d))});
    assert.match(await page.locator('#objective').textContent(),/Coffre d’élite/);
    await snap('map');await press('#close-map');
    await action();
    const offers=await openOffers();
    assert.equal(offers.length,1);assert.match(offers[0],/Éventail/);
    await snap('chest');
    if(touch)await press('#horde-cancel');else await page.keyboard.press('Escape');
    await page.locator('#horde-offers').waitFor({state:'hidden'});
    const cancelled=await saved();
    assert.equal(cancelled.horde.rewards.pending,null);
    assert.deepEqual(cancelled.horde.rewards.evolutions,[]);
    assert.equal(cancelled.horde.rewards.chests.length,1);
    assert.equal(cancelled.horde.kills,1);assert.equal(cancelled.horde.level,5);assert.equal(cancelled.horde.xp,17);
    await action();assert.deepEqual(await openOffers(),offers);
    const pending=await pauseSave('#horde-pause');
    assert.deepEqual(pending.horde.rewards.pending,{id:1,offers:['fan']});
    await reload();assert.deepEqual(await openOffers(),offers);
    assert.equal((await saved()).tick,pending.tick);
    if(touch)await press(cards);else await page.keyboard.press('Enter');
    await page.locator('#horde-offers').waitFor({state:'hidden'});
    const evolved=await pauseSave();
    assert.deepEqual(evolved.horde.rewards,{chests:[],evolutions:['fan'],pending:null});
    assert.match(await page.locator('#horde-protocols').textContent(),/Éventail · Activée/);
    assert.doesNotMatch(await page.locator('#waypoint').textContent(),/Coffre d’élite/);
    await press('#horde-protocols summary');await inspect(page,'#field-pause');
    await page.locator('#horde-recipes').scrollIntoViewIfNeeded();await snap('recipes');
    row.chest={eliteKills:evolved.horde.kills,level:evolved.horde.level,xp:evolved.horde.xp,levelChoices:levels.length,
      mappedUntilClaimed:true,cancelledWithoutConsumption:true,pendingSavedAndRestored:true,evolutions:evolved.horde.rewards.evolutions};
    console.error(width+'x'+height+' passed chest, reload and level checks');
    setClock(evolved,899.5);
    Object.assign(evolved.player,{x:world.extraction.x+4,y:world.extraction.y});
    await load(evolved,await account());
    await page.waitForFunction(()=>/extract|évacu|appel|défendre/i.test(document.querySelector('#prompt').textContent));
    const ready=await pauseSave();
    assert.equal(ready.result,'playing');assert.ok(ready.horde.elapsed>=900);assert.equal(ready.horde.hold,0);
    assert.equal(await page.locator('#horde-hold').isVisible(),false);
    assert.match(await page.locator('#objective').textContent(),/Appeler le dropship/);
    await press('#resume');await action();
    const active=()=>page.waitForFunction(()=>document.querySelector('#horde-hold').value>.4);
    await active();await inspect(page,'#horde-hold');await snap('hold');
    assert.equal(await page.locator('#horde-status').getAttribute('data-phase'),'hold');
    assert.equal(await page.locator('#horde-hold').evaluate(e=>e.max),30);
    assert.match(await page.locator('#objective').textContent(),/Défendre la plateforme/);
    const held=await pauseSave();
    assert.ok(held.horde.hold>0&&held.horde.hold<30);
    await reload();
    await page.waitForFunction(t=>document.querySelector('#horde-hold').value>t,held.horde.hold);
    await move('ArrowRight',()=>!document.querySelector('#horde-hold').getClientRects().length);
    assert.match(await page.locator('#toast').textContent(),/Appel interrompu/);
    const outside=await pauseSave();
    assert.equal(outside.horde.hold,0);assert.ok(outside.player.x-world.extraction.x>=5);
    await press('#resume');
    await move('ArrowLeft',()=>/extract|évacu|appel|défendre/i.test(document.querySelector('#prompt').textContent));
    await action();await active();
    if(lateFixture){
      const late=await pauseSave();assert.ok(late.horde.hold>0&&late.horde.hold<5);
      setClock(late,late.horde.elapsed+29-late.horde.hold);late.horde.hold=29;
      await load(late,await account());
    }else{
      await page.waitForFunction(()=>/ruée/i.test(document.querySelector('#horde-warning').textContent),null,{timeout:35000});
      await inspect(page,'#horde-warning');await snap('warning');
      await page.waitForFunction(()=>/finale/i.test(document.querySelector('#horde-phase').textContent),null,{timeout:20000});
      assert.equal(await page.locator('#horde-status').getAttribute('data-phase'),'finale');
      await snap('finale');
    }
    await page.waitForFunction(()=>document.querySelector('#field-pause').open&&/réussie/i.test(document.querySelector('#pause-title').textContent),null,{timeout:25000});
    assert.ok(await page.locator('#resume').isDisabled());
    assert.ok(await page.locator('#resume').isHidden());
    assert.ok(await page.locator('#horde-report').isVisible());
    await inspect(page,'#field-pause');await snap('complete');
    const completed=await saved(),settled=await account();
    assert.equal(completed.result,'complete');assert.equal(completed.horde.hold,30);
    assert.equal(completed.horde.receipt,1);
    assert.equal(await page.locator('#report-level').textContent(),String(completed.horde.level));
    assert.equal(await page.locator('#report-kills').textContent(),String(completed.horde.kills));
    assert.match(await page.locator('#report-time').textContent(),/^15:[3-5][0-9]$/);
    assert.equal(await page.locator('#field-pause').getAttribute('data-result'),'complete');
    assert.ok(validProfile(settled));assert.equal(settled.credits,360);assert.equal(settled.earned,360);
    assert.equal(settled.expeditionSerial,1);assert.deepEqual(settled.progression,profile.progression);
    await page.waitForFunction(amount=>document.querySelector('#outcome').textContent.includes(amount+' crédits'),settled.credits);
    assert.match(await page.locator('#outcome').textContent(),/Éventail/);
    await reload();await page.locator('#field-pause').waitFor({state:'visible'});
    assert.match(await page.locator('#pause-title').textContent(),/réussie/i);
    assert.deepEqual(await account(),settled,'reloading a win must not duplicate profile rewards');
    row.extraction={waitedForInteraction:true,savedActiveSeconds:held.horde.hold,resumed:true,interrupted:true,
      interruptionToast:true,warningAndFinaleObserved:!lateFixture,secondHoldSeconds:completed.horde.hold,
      clockFixtureSeconds:lateFixture?29:null,credits:settled.credits,
      expeditionSerial:settled.expeditionSerial,reloadIdempotent:true,progressionUnchanged:true};
    const last=structuredClone(held);
    setClock(last,935);last.hp=1;last.hurt=0;last.horde.hold=30-1/60;
    last.horde.enemies.push({kind:'warrior',elite:false,hp:30,id:last.horde.nextId++,zone:last.zone,
      x:last.player.x+.65,y:last.player.y,heading:Math.PI,moving:false});
    await load(last,settled);
    await page.waitForFunction(()=>document.querySelector('#field-pause').open&&/Signal perdu/.test(document.querySelector('#pause-title').textContent));
    const lost=await saved(),paid=await account();
    assert.equal(await page.locator('#field-pause').getAttribute('data-result'),'lost');
    assert.ok(await page.locator('#horde-report').isVisible());
    assert.equal(lost.result,'lost');assert.equal(lost.hp,0);assert.equal(lost.horde.hold,0);
    assert.equal(lost.horde.receipt,2);assert.equal(paid.expeditionSerial,2);
    assert.equal(paid.credits-settled.credits,180);assert.equal(paid.earned-settled.earned,180);
    assert.deepEqual(paid.progression,profile.progression);
    await snap('lost');await reload();await page.locator('#field-pause').waitFor({state:'visible'});
    assert.deepEqual(await account(),paid);
    row.defeat={oneTickBeforeEvacuation:true,health:lost.hp,hold:lost.horde.hold,credits:paid.credits-settled.credits,
      expeditionSerial:paid.expeditionSerial,reloadIdempotent:true,progressionUnchanged:true};
    row.status='PASS';console.error(width+'x'+height+' passed extraction and both settlements');
  }catch(e){
    row.status='FAIL';row.failure=e.stack;
    if(page&&!page.isClosed()){
      row.lastUi=await page.locator('body').innerText().catch(()=>null);
      await snap('failure').catch(()=>{});
    }
    console.error(width+'x'+height,e.stack);
  }finally{await context?.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
  report.browser=browser.version();
  try{
    await checkBuild(browser);
    for(const size of viewports)await run(browser,...size);
    if(standalone)assert.deepEqual(report.bundle.externalRequests,[]);
    assert.deepEqual(report.errors,[]);
    assert.ok(report.viewports.every(row=>row.status==='PASS'),'Viewport failure, see details in viewports');
    report.captures=report.viewports.reduce((sum,row)=>sum+row.captures.length,0);
    report.status='PASS';
  }catch(error){report.status='FAIL';report.failure=error.stack;process.exitCode=1;}
  finally{await browser.close();report.finishedAt=new Date().toISOString();console.log(JSON.stringify(report,null,2));}
})().catch(error=>{console.error(error);process.exitCode=1;});
