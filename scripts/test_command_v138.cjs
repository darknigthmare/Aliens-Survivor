// node scripts/test_command_v138.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// Serve dist/ after both builds. stdout is JSON. Browser storage lives only in disposable contexts.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {join}=require('node:path');
const origin=process.argv[2]||'http://127.0.0.1:8765';
const standalone=process.argv.includes('--offline'),mode=standalone?'offline':'web';
const selected=process.argv.slice(4).find(x=>x!=='--offline');
const screens=[[1440,900],[390,844],[844,390]].filter(([w])=>!selected||Number(selected)===w);
assert.ok(screens.length,'Unknown viewport');
const html=standalone?'/offline/Aliens-Survivor-Expeditions.html':'/prototype/expedition.html';
const entry=origin+html+'?monde=hadley',careerEntry=entry+'&campagne=1';
const freeKey='aliens-survivor-expedition-1-hadley',careerKey='aliens-survivor-career-1-hadley';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report={version:'1.38',startedAt:new Date().toISOString(),mode,entry,careerEntry,
  command:'node scripts/test_command_v138.cjs '+origin+' '+process.argv.slice(3).join(' '),
  method:[
    'Hadley free exploration and the optional campaign in independent local save slots. Real keyboard, pointer or emulated touch commands with unmodified game code.',
    'Preparation saves use the production encoder in an inactive exploration slot. The support check sets Neri down next to Orin, their bond to 52, medic on cooldown and APC drive to 45. A second save places the player by traffic control and damage to an already built barricade is staged for repair.',
    'A clock checkpoint and an Operations breaker checkpoint shorten travel. Noise, the vent warning and pursuit come from live game input. Purchases, reinforcements, construction and campaign progress are never injected.',
    standalone?'Each opening of the packaged HTML downloads one document via HTTP, then the context goes offline. The campaign is reopened in the same profile to test restore. No direct file:// test.':'Desktop and mobile web include a menu launch and a campaign reload. Served modules are checked against local SHA-256 digests.',
    'Headless Chromium, keyboard and mouse or emulated touch. No hardware or human playtest, performance benchmark or artistic approval.'
  ],screens:[],hashes:{},errors:[]};
async function checkBuild(browser){
  const files=standalone?[html]:['accueil.html','accueil.mjs','expedition.html','expedition-hud.css','world-view.mjs','world-engine.mjs','world-hadley.mjs',
    'expedition-pad.mjs','expedition-briefing.mjs','world-loader-art.mjs','world-team-art.mjs','world-freight-art.mjs',
    'world-horde.mjs','world-sites.mjs','field-audio.mjs','mobility-audio.mjs',
    'world-vehicles.mjs','world-render.mjs','world-squad.mjs','world-freight.mjs','world-civilians.mjs',
    'world-maintenance.mjs','world-career.mjs','world-freight-passage.mjs','expedition-assignment.mjs',
    'world-civilian-art.mjs','expedition-career.css','expedition-career.mjs',
    'world-specialists.mjs','world-defense.mjs','world-pack.mjs','expedition-support.mjs','world-atmosphere.mjs',
    'world-base.mjs','radio-audio.mjs','world-defense-art.mjs','world-contacts.mjs','field-fx.mjs',
    'expedition-base.css','expedition-base.mjs','world-atmosphere-art.mjs','world-tracker.mjs','radar.mjs'].map(x=>'/prototype/'+x);
  const context=await browser.newContext();
  try{
    for(const file of files){
      const response=await context.request.get(origin+file);
      assert.equal(response.status(),200,file);
      const local=readFileSync(join(__dirname,'..',standalone?'dist':'',file));
      report.hashes[file]=digest(await response.body());
      assert.equal(report.hashes[file],digest(local),file+' differs from served build');
      if(standalone)report.bytes=local.length;
      await response.dispose();
    }
  }finally{await context.close();}
}
const frames=(page,n=3)=>page.evaluate(n=>new Promise(resolve=>{
  function next(){if(--n===0)resolve();else requestAnimationFrame(next);}
  requestAnimationFrame(next);
}),n);
const member=(s,id='marine')=>s.squad.members.find(m=>m.id===id);
const vehicle=(s,kind='apc')=>s.vehicles.find(v=>v.kind===kind);
async function run(browser,width,height){
  const {hadley:world}=await import('../prototype/world-hadley.mjs');
  const {activeVehicle,beginWorld,decodeWorld,encodeWorld}=await import('../prototype/world-engine.mjs');
  const {bondStatus,personality}=await import('../prototype/world-specialists.mjs');
  const {poweredDefense}=await import('../prototype/world-defense.mjs');
  const touch=width<900;
  const row={viewport:[width,height],reducedMotion:touch,controls:touch?'touch':'keyboard and mouse',captures:[],requests:0,openings:0,layout:{},hud:{}};
  report.screens.push(row);
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const page=await context.newPage();
  let key=freeKey;
  page.setDefaultTimeout(10000);
  page.on('pageerror',err=>report.errors.push(err.message));
  page.on('request',req=>{
    if(!/^https?:/.test(req.url()))return;
    row.requests++;
    if(standalone&&(![entry,careerEntry].includes(req.url())||!req.isNavigationRequest()))report.errors.push('External resource '+req.url());
  });
  page.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))report.errors.push(res.status()+' '+res.url());});
  page.on('requestfailed',req=>{if(!req.url().endsWith('favicon.ico'))report.errors.push(req.url()+' '+req.failure()?.errorText);});
  const by=selector=>page.locator(selector);
  const text=selector=>by(selector).textContent();
  const input=selector=>touch?by(selector).tap():by(selector).click();
  const interact=()=>touch?input('[data-act="interact"]'):page.keyboard.press('e');
  const board=()=>touch?input('[data-act="board"]'):page.keyboard.press('v');
  const resume=()=>input('#resume');
  const raw=k=>page.evaluate(k=>localStorage.getItem(k),k);
  async function check(selector,scroll=false){
    const locator=by(selector);
    if(scroll)await locator.scrollIntoViewIfNeeded();
    const box=await locator.evaluate(el=>{
      const {x,y,width,height}=el.getBoundingClientRect();
      let overflow=el.scrollWidth-el.clientWidth;
      // The command map deliberately connects adjacent rooms with a 15 px
      // pseudo-element. Check the artwork and both actual labels inside each tile.
      if(el.matches('[data-room]'))overflow=Math.max(0,...Array.from(el.children,child=>{
        const box=child.getBoundingClientRect();
        return Math.max(x-box.left,box.right-x-width,child.scrollWidth-child.clientWidth);
      }));
      return {x,y,width,height,overflow};
    });
    const {x,y,width:w,height:h,overflow}=box;
    assert.ok(w>0&&h>0&&x>=-1&&y>=-1&&x+w<=width+1&&y+h<=height+1&&overflow<=1,
      selector+' not readable '+JSON.stringify(box));
    row.layout[selector]=box;
    return box;
  }
  async function choose(selector){await check(selector,true);await input(selector);}
  async function checkPrimary(selector){
    await check(selector,true);
    const ratio=await by(selector).evaluate(el=>{
      const style=getComputedStyle(el);
      function luminance(rgb){
        const [r,g,b]=rgb.match(/[\d.]+/g).map(value=>{
          const c=Number(value)/255;
          return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
        });
        return .2126*r+.7152*g+.0722*b;
      }
      const a=luminance(style.color),b=luminance(style.backgroundColor);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    row.contrast??={};row.contrast[selector]=ratio;
    assert.ok(ratio>=4.5,selector+' contrast '+ratio);
  }
  async function openSquad(){
    if(touch)await input('#squad');else await page.keyboard.press('r');
    await by('#squad-panel[open]').waitFor();await check('#squad-panel');
  }
  async function closeSquad(){
    await input('#squad-close');await by('#squad-panel').waitFor({state:'hidden'});
  }
  async function capture(label){
    await frames(page);
    const path='/tmp/command-v138-'+mode+'-'+width+'x'+height+'-'+label+'.png';
    await page.screenshot({path});
    row.captures.push(path);
  }
  async function saved(result='playing'){
    const s=decodeWorld(await raw(key),world);
    assert.ok(s,'browser wrote an invalid Hadley save '+key);
    assert.equal(s.commandVersion,138);assert.equal(s.result,result);
    return s;
  }
  async function pause(){
    await input('#pause');await input('#save');
    await check('#field-pause');
    assert.match(await text('#pause-feedback'),/sauvegardée/i);
    return saved();
  }
  async function ready(){
    await by('.field:not([inert])').waitFor();
    assert.equal(await by('#world-select').inputValue(),world.id);
    await by('#field-pause').waitFor({state:'hidden'});
    await frames(page);
  }
  async function enter(url){
    if(standalone)await context.setOffline(false);
    await page.goto(url);row.openings++;
    if(standalone){
      await context.setOffline(true);
      assert.equal(await page.evaluate(()=>navigator.onLine),false);
    }
    await ready();
  }
  async function restore(fixture){
    assert.equal(key,freeKey);
    await page.selectOption('#world-select','auriga');
    await frames(page);await input('#pause');
    if(fixture){
      const encoded=encodeWorld(fixture);
      assert.ok(decodeWorld(encoded,world),'fixture rejected by decoder');
      await page.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,encoded]);
    }
    await page.selectOption('#world-select',world.id);await ready();
  }
  async function hold(first,action){
    const codes={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',brake:'Shift',fire:'Space'};
    const session=touch?await context.newCDPSession(page):null,keys=[],points=[];
    const press=async name=>{
      keys.push(name);
      if(!touch)return page.keyboard.down(codes[name]);
      const b=await check('[data-hold="'+name+'"]');
      points.push({id:points.length+1,x:b.x+b.width/2,y:b.y+b.height/2});
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
    };
    try{await press(first);await action(press);}
    finally{
      if(touch){
        await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await session.detach();
      }else for(const name of keys)await page.keyboard.up(codes[name]);
    }
  }
  async function hud(label){
    const geometry=await page.evaluate(()=>{
      const controls=['#map','#pause','#squad','#vehicle-status','#vehicle-energy','.objective','.field-status',
        '.instruments','.dpad','.touch-actions','#prompt','#toast','#noise-status','#field-radio','#pack-warning','#uplink'];
      const boxes=controls.flatMap(id=>{
        const el=document.querySelector(id);
        if(!el||!el.getClientRects().length||getComputedStyle(el).opacity==='0')return [];
        // Empty inline messages may have a padding box on a small screen but no visible content.
        if(el.matches('#toast:empty,#prompt:empty'))return [];
        const {x,y,right,bottom}=el.getBoundingClientRect();
        return [{id,x,y,right,bottom}];
      });
      const overlaps=[];
      for(let i=0;i<boxes.length;i++)for(const b of boxes.slice(i+1)){
        const a=boxes[i];
        const left=document.querySelector(a.id),right=document.querySelector(b.id);
        if(left.contains(right)||right.contains(left))continue;
        if(Math.min(a.right,b.right)-Math.max(a.x,b.x)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>2)overlaps.push([a.id,b.id]);
      }
      return {overlaps,clipped:boxes.filter(b=>b.x< -1||b.y< -1||b.right>innerWidth+1||b.bottom>innerHeight+1).map(b=>b.id)};
    });
    row.hud[label]=geometry;
    assert.deepEqual(geometry.clipped,[],label+' clipped');
    assert.deepEqual(geometry.overlaps,[],label+' HUD overlap '+JSON.stringify(geometry.overlaps));
  }
  async function conditions(){
    await by('#field-radio').waitFor();
    await check('#noise-status');await check('#radio-caption');
    const greeting=await text('#field-radio');
    assert.match(greeting,/Liaison ouverte/i);await hud('welcome');await capture('welcome');
    await pause();
    const settings='details:has(#radio-voice) > summary';
    await choose(settings);
    assert.equal(await by('#radio-voice').isChecked(),false);
    assert.equal(await by('#reduced').isChecked(),touch);
    await choose('#radio-voice');assert.equal(await raw('as-radio-voice'),'1');
    await capture('settings');
    await choose('#radio-voice');assert.equal(await raw('as-radio-voice'),'0');
    await choose(settings);
    const later=beginWorld(world);
    later.time=80;later.tick=4800;
    await restore(later);await capture('weather');
    await pause();await choose(settings);await choose('#reduced');
    assert.equal(await by('#reduced').isChecked(),!touch);
    await resume();await frames(page,6);await capture('weather-toggle');
    await pause();await choose(settings);await choose('#reduced');await choose(settings);
    assert.equal(await by('#reduced').isChecked(),touch);
    await resume();
    row.atmosphere={greeting,weatherCheckpoint:80,effectsToggledAndRestored:true,voiceOptInAndOut:true};
  }
  async function pressure(){
    const scene=beginWorld(world);
    scene.zone=scene.pack.zone='operations';scene.visited.push(scene.zone);
    Object.assign(scene.player,{x:51,y:58});await restore(scene);
    await interact();
    assert.equal((await saved()).operations.phase,'powered');
    await by('#radio-caption').filter({hasText:/courant rétabli/i}).waitFor();
    await capture('breaker');
    let peak;
    await hold('fire',async()=>{
      await by('#pack-warning.imminent').waitFor();
      peak=await text('#noise-status');
    });
    assert.ok(parseInt(peak.match(/\d+/)?.[0],10)>=70,peak);
    const warning=await text('#pack-warning'),radio=await text('#field-radio');
    assert.match(warning,/conduit/i);assert.match(radio,/mouvement dans le conduit/i);
    await hud('ambush');await capture('warning');
    if(touch)await input('#map');else await page.keyboard.press('m');
    await by('#atlas[open]').waitFor();await capture('vent-map');
    await input('#close-map');
    const announced=await pause();
    assert.equal(announced.pack.warning?.kind,'ambush');assert.equal(announced.pack.enemies.length,0);
    assert.ok(announced.pack.warning.remaining>0&&announced.pack.warning.remaining<=2.5);
    await restore();
    await by('#pack-warning.imminent').waitFor();
    await by('#pack-warning').filter({hasText:/Meute en chasse/i}).waitFor();
    await hud('pursuit');await capture('pursuit');
    if(touch)await input('#tracker');else await page.keyboard.press('t');
    await by('#tracker-readout').filter({hasText:/^Écho/}).waitFor();
    const echo=await text('#tracker-readout');
    await check('#tracker-readout');await hud('tracker');await capture('tracker');
    const chase=await pause();
    assert.equal(chase.trackerOn,true);
    assert.equal(chase.pack.warning,null);assert.equal(chase.pack.enemies.length,1);
    const enemy=chase.pack.enemies[0];
    assert.equal(enemy.kind,'warrior');assert.ok(enemy.x<announced.pack.warning.x);
    assert.ok(chase.pack.noise<announced.pack.noise);
    row.pressure={peak,warning,radio,echo,remainingAtSave:announced.pack.warning.remaining,
      arrival:announced.pack.warning,enemy:{zone:enemy.zone,x:enemy.x,y:enemy.y},noiseAfter:chase.pack.noise,persisted:true};
  }
  async function specialists(){
    await openSquad();
    assert.equal(await by('[data-member]').count(),3);
    await check('#mobilize',true);await capture('call');
    for(let i=0;i<3;i++)await choose('#squad-near');
    await choose('[data-order="hold"]');
    const before=await saved();
    await choose('#mobilize');
    const team=await saved();
    assert.equal(team.tick,before.tick);
    assert.ok(team.squad.members.every(m=>m.recruited));
    assert.deepEqual(team.squad.members.map(m=>m.id),['marine','medic','scout','engineer','synthetic','pilot']);
    assert.equal(await by('[data-member]').count(),6);
    assert.equal(await by('#mobilize').isVisible(),false);
    assert.equal(team.bonds.scores.length,15);
    await check('#squad-summary',true);await capture('team');
    const profiles={};
    for(const id of ['engineer','pilot','synthetic']){
      await choose('[data-member="'+id+'"]');
      const p=personality(member(team,id));
      await check('#member-profile',true);
      profiles[id]=await text('#member-profile');
      assert.ok(profiles[id].includes(p.label)&&profiles[id].includes(p.effect));
      await check('#member-bond',true);
      await capture(id);
    }
    await closeSquad();await pause();
    const injured=structuredClone(team);
    member(injured).hp=0;member(injured,'medic').aid=18;
    vehicle(injured).maintenance.drive=45;
    injured.bonds.scores[6]=52;
    await restore(injured);
    const aided=await pause();
    const link=bondStatus(aided,member(aided,'synthetic'));
    assert.equal(member(aided).hp,25);
    assert.equal(vehicle(aided).maintenance.drive,55);
    assert.ok(link.score>=60&&link.active);
    assert.equal(link.partner.id,'marine');assert.equal(link.level,'Binôme');
    await resume();await openSquad();await choose('[data-member="synthetic"]');
    await check('#member-bond',true);
    assert.match(await text('#member-bond'),/Neri.*Binôme.*actif/i);
    await capture('bond');
    await choose('#collective-orders');await choose('[data-order="follow"]');await closeSquad();
    await board();const boarding=await saved();
    assert.equal(activeVehicle(boarding)?.kind,'apc');
    assert.ok(boarding.squad.members.every(m=>m.aboard));
    await hold('up',async press=>{
      await page.waitForFunction(()=>Number(document.querySelector('#vehicle-status').dataset.speed)>2);
      await press('brake');
      await page.waitForFunction(()=>{
        const panel=document.querySelector('#vehicle-status');
        return panel.dataset.braking==='true'&&Number(panel.dataset.speed)===0;
      });
    });
    await hud('pilot');await capture('transport');
    const stopped=await pause();
    const travel=vehicle(stopped).x-vehicle(boarding).x,spent=vehicle(boarding).maintenance.fuel-vehicle(stopped).maintenance.fuel;
    assert.ok(travel>0&&spent>0);
    const savedFraction=1-spent/(travel*100/6200);
    assert.ok(Math.abs(savedFraction-.2)<1e-5,'expected 20% pilot economy, got '+savedFraction);
    await restore();const restored=await pause();
    assert.equal(restored.squad.members.filter(m=>m.aboard).length,6);
    assert.deepEqual(restored.bonds.scores,stopped.bonds.scores);
    row.specialists={profiles,downedMarineHp:member(aided).hp,apcDrive:vehicle(aided).maintenance.drive,
      partner:link.partner.id,level:link.level,score:link.score,passengers:6,savedFraction,persisted:true};
  }
  async function fortify(){
    if(touch){await openSquad();await choose('#defense-open');}
    else await page.keyboard.press('g');
    await by('#defense-panel').waitFor();
    await check('#squad-panel');await check('#defense-summary',true);
  }
  async function fortifications(){
    const scene=beginWorld(world);
    Object.assign(scene.player,{x:1022,y:505.75,heading:0});
    await restore(scene);await fortify();
    const action=id=>choose('[data-defense="'+id+'"]');
    const materials=[scene.defense.materials];
    for(const id of ['barricade','generator','seal']){
      await action(id);
      const s=await saved();
      assert.equal(s.defense.items.at(-1).kind,id);
      materials.push(s.defense.materials);
    }
    const installed=await saved();
    assert.deepEqual(materials,[10,7,3,1]);
    assert.ok(poweredDefense(installed,installed.defense.items[0]));
    assert.ok(await by('[data-defense="barricade"]').isDisabled());
    assert.match(await text('#defense-hint'),/sous tension/i);
    await check('#defense-hint',true);await capture('fortified');
    await choose('[data-route="defense-1"]');
    await by('#squad-panel').waitFor({state:'hidden'});
    assert.match(await text('#objective'),/Barricade 1/i);
    await hud('fortified');await capture('seal');
    const damaged=await pause();damaged.defense.items[0].hp=50;
    await restore(damaged);await fortify();
    await check('[data-defense="repair"]',true);await capture('damage');
    await action('repair');
    const repaired=await saved();
    assert.equal(repaired.defense.items[0].hp,120);assert.equal(repaired.defense.materials,0);
    await action('recycle');
    const recycled=await saved();
    assert.equal(recycled.defense.items.length,2);
    assert.ok(recycled.defense.materials>0);
    await action('open');
    assert.ok(!(await saved()).defense.items.some(item=>item.kind==='seal'));
    await action('seal');await choose('#defense-back');await closeSquad();
    await pause();await restore();
    await interact();
    const opened=await saved();
    assert.equal(opened.zone,'lv426');assert.ok(!opened.defense.items.some(item=>item.kind==='seal'));
    await capture('reopened');await interact();
    const inside=await pause();assert.equal(inside.zone,'traffic');
    row.defenses={materials,powered:true,repair:repaired.defense.items[0].hp,recycled:recycled.defense.materials,
      openedFromPanel:true,sealedAcrossLoad:true,reopenedWithoutCrossing:true,entered:inside.zone};
  }
  async function campaign(){
    const prior=await raw(freeKey);
    assert.ok(prior);assert.equal(await raw(careerKey),null);
    if(standalone)await enter(careerEntry);
    else{
      await page.goto(origin+'/prototype/accueil.html?menu=1');
      await choose('#main-career');await page.waitForURL(careerEntry);
    }
    key=careerKey;
    await by('#career-panel[open]').waitFor();await check('#career-panel');
    await check('#career-base',true);await capture('briefing');
    const open=async selector=>{
      await choose(selector);await by('#base-panel[open]').waitFor();
      await check('#base-panel');await check('#base-close');
    };
    const back=async()=>{
      await input('#base-close');await by('#base-panel').waitFor({state:'hidden'});
    };
    const room=async id=>{
      const selector='[data-room="'+id+'"]';
      await choose(selector);
      assert.equal(await by(selector).getAttribute('aria-pressed'),'true');
    };
    const stock=async n=>assert.equal(await text('#base-stock'),'Stock '+n+' / 30');
    const buy=async id=>choose('[data-base="'+id+'"]');
    await open('#career-base');await stock(12);await capture('base');
    await room('clinic');
    assert.ok(await by('[data-base="heal"]').isDisabled());
    await buy('upgrade');await stock(8);await check('#base-room-title',true);
    assert.match(await text('#base-room-title'),/Niveau 2/i);await capture('clinic');
    await room('hangar');assert.ok(await by('[data-base="repair"]').isDisabled());
    await check('#base-details',true);await capture('hangar');
    await room('quarters');await buy('mobilize');await stock(8);
    assert.ok(await by('[data-base="mobilize"]').isDisabled());
    await check('#base-details',true);assert.match(await text('#base-details'),/Paz.*Orin.*Vale/);
    await capture('quarters');
    await room('ops');await buy('supply');await stock(6);
    for(const id of ['supply','medevac','logistics'])assert.ok(await by('[data-base="'+id+'"]').isDisabled());
    await check('#base-readout',true);await capture('supply');
    await back();
    assert.equal(await raw(key),null,'base preparation must not start a campaign');
    await checkPrimary('#career-launch');await input('#career-launch');
    await by('#career-panel').waitFor({state:'hidden'});await ready();
    const launched=await saved();
    assert.equal(launched.base.stock,6);assert.equal(launched.base.rooms.clinic,2);
    assert.equal(launched.base.prep,'supply');assert.equal(launched.base.used,true);
    assert.equal(launched.defense.materials,15);
    assert.deepEqual(launched.squad.members.filter(m=>m.recruited).map(m=>m.id),['engineer','synthetic','pilot']);
    await openSquad();await check('#base-open');await capture('base-access');
    const paz='[data-member="engineer"]';
    await choose(paz);
    assert.equal(await by(paz).getAttribute('aria-pressed'),'true');
    await open('#base-open');await room('quarters');await buy('rest');
    await stock(4);assert.ok(await by('[data-base="rest"]').isDisabled());
    const rested=await saved();
    assert.equal(rested.base.rested,true);assert.ok(rested.bonds.scores.every(n=>n>=10));
    await check('#base-details',true);await capture('rest');
    await back();await frames(page);
    assert.equal(await by(paz).getAttribute('aria-pressed'),'true');
    assert.match(await text('#member-heading'),/Paz/);
    for(const order of ['hold','group']){
      const selector='[data-member-order="'+order+'"]';
      await choose(selector);
      assert.equal(await by(selector).getAttribute('aria-pressed'),'true');
      const state=await saved();
      assert.equal(member(state,'engineer').task?.order,order==='group'?undefined:order);
      assert.equal(state.squad.order,launched.squad.order);
      if(order==='hold')await capture('paz-order');
    }
    await closeSquad();await pause();
    await enter(careerEntry);
    assert.equal(await by('#career-panel').isVisible(),false);
    const restored=await pause();assert.deepEqual(restored.base,rested.base);
    assert.equal(restored.defense.materials,15);await resume();
    await hold('right',()=>page.waitForFunction(()=>parseInt(document.querySelector('#telemetry').textContent,10)>=1014));
    const away=await pause();assert.equal(away.base.deployed,true);
    await open('#base-review');await stock(4);
    assert.match(await text('#base-feedback'),/distance/i);
    for(const id of ['ops','clinic','hangar','quarters']){
      await room(id);
      assert.ok(await by('[data-base]').count()>0);
      assert.equal(await by('[data-base]:enabled').count(),0);
    }
    await check('#base-options',true);await capture('remote');await back();
    assert.equal(await raw(freeKey),prior,'campaign changed free exploration');
    row.base={initial:12,stockAtLaunch:launched.base.stock,afterRest:rested.base.stock,materials:restored.defense.materials,
      purchases:['clinic upgrade','mobilize','supply','rest'],persistent:true,remoteReadOnly:true,
      selectionAfterPurchase:'Paz',individualOrders:['hold','group'],
      explorationIntact:true,roomLevels:restored.base.rooms,support:restored.base.prep};
  }
  try{
    await enter(entry);
    await conditions();console.error(mode,width,'radio and visual options PASS');
    await specialists();console.error(mode,width,'reinforcements, bonds and transport PASS');
    await fortifications();console.error(mode,width,'defenses and portal PASS');
    await pressure();console.error(mode,width,'noise, warning, restore and pursuit PASS');
    await campaign();console.error(mode,width,'base and stock PASS');
    if(standalone)assert.equal(row.requests,row.openings);
    row.status='PASS';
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
