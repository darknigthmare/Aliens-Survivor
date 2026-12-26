// node scripts/test_franchise_wardrobe_v147.cjs <output> [origin] [chromium] [--offline]
// Current UI, local assets, prepared F79 save and persisted cosmetic preference.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const out=process.argv[2],origin=process.argv[3]||'http://localhost:8176',offline=process.argv.includes('--offline');
assert.ok(out);fs.mkdirSync(out,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[4]||'/usr/bin/chromium'}),errors=[],reports=[];
 try{
 const local=n=>import(path.resolve('prototype',n+'.mjs'));
 const {create}=await local('core'),{serializeRun,SAVE_KEY}=await local('save');
 const {newProfile,PROFILE_KEY}=await local('meta'),{newProgression}=await local('progression');
 const p=newProfile();p.progression=newProgression(true);
 const run=create(1979,'weapon_nostromo_incinerator','mission_survival_f79','marine');run.paused=true;run.nextSpawn=1e9;
 const raw=serializeRun(run);
 for(const [width,height] of [[1440,900],[390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',e=>errors.push(String(e)));
  if(origin==='http://localhost:8176')await page.route('**/*',r=>{
   const u=new URL(r.request().url()),file=u.pathname.slice(1);
   if(u.origin!==origin||!/^prototype\/[a-z\d_.\/-]+\.(mjs|html|css|json|svg)$|^assets\/[a-z\d_.\/-]+\.(png|webp|wav|svg)$/i.test(file))return r.abort();
   return r.fulfill({path:file,contentType:({'.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.wav':'audio/wav','.svg':'image/svg+xml'})[path.extname(file)]});
  });
  await page.addInitScript(({key,raw,pk,p})=>{localStorage.setItem(key,raw);localStorage.setItem(pk,JSON.stringify(p));localStorage.setItem('as-volume','0');localStorage.setItem('as-reduced-fx','1')},{key:SAVE_KEY,raw,pk:PROFILE_KEY,p});
  const armory=offline?'/offline/Aliens-Survivor-Marine.html':'/prototype/galerie-marine.html';
  await page.goto(origin+armory,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('#phase')?.textContent.length>0);
  await page.selectOption('#gear','weapon_nostromo_incinerator');
  assert.ok(await page.locator('#costume-label').isVisible());
  const images=new Set();
  for(const id of ['nostromo_dallas','nostromo_brett','nostromo_parker','nostromo_lambert']){
   await page.selectOption('#costume',id);await page.waitForTimeout(80);
   assert.equal(await page.evaluate(()=>localStorage.getItem('as-nostromo-costume')),id);
   images.add(await page.locator('#actual').evaluate(el=>el.toDataURL()));
   assert.match(await page.locator('#specimen').innerText(),/Marine colonial · Tenue/);
  }
  assert.equal(images.size,4);
  await page.screenshot({path:path.join(out,'civilian-gallery-'+width+'.png')});
  await page.selectOption('#gear','weapon_m41a');assert.ok(await page.locator('#costume-label').isHidden());
  for(const [gear,crew] of [['weapon_auriga_pistol','annalee_call'],['weapon_covenant_rifle','walter']]){
   await page.selectOption('#gear',gear);await page.selectOption('#crew',crew);
   assert.equal(await page.locator('#crew').inputValue(),crew);
   await page.locator('#reload-pose').check();assert.ok(await page.locator('#action').isDisabled());
   const reload=await page.locator('#actual').evaluate(el=>el.toDataURL());
   await page.locator('#reload-pose').uncheck();await page.locator('#action').check();
   assert.notEqual(await page.locator('#actual').evaluate(el=>el.toDataURL()),reload);
  }
  await page.screenshot({path:path.join(out,'covenant-gallery-'+width+'.png')});
  const game=offline?'/offline/Aliens-Survivor.html':'/prototype/index.html';
  await page.goto(origin+game+'?contrat=mission_survival_f79&reprendre=1',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('restaurée'));
  await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none'});
  await page.waitForTimeout(400);
  const identity=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).run.crewId,SAVE_KEY);
  assert.equal(identity,'marine');assert.equal(await page.evaluate(()=>localStorage.getItem('as-nostromo-costume')),'nostromo_lambert');
  await page.screenshot({path:path.join(out,'civilian-survival-'+width+'.png')});
  reports.push({width,height,cosmeticChoices:4,heroIdentity:identity,bettyAndCovenant:'PASS',offline});
  await context.close();
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'wardrobe-ui.json'),JSON.stringify({browser:browser.version(),reports,errors},null,2)+'\n');
 console.log('PASS',reports.length,'formats, 4 cosmetic choices, 2 profiles and restored F79 run');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1;});
