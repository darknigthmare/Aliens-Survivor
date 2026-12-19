// End-to-end inspection controls, missing/failed assets, cycle exclusions and mobile layout.
// node scripts/test_creature_gallery.cjs [origin] [chromium]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true}),origin=process.argv[2]||'http://127.0.0.1:8765',results=[];
 try {
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
   const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
   await page.goto(origin+'/prototype/galerie-creatures.html');
   const counts={runner:2,big_chap:0,protomorph:4,stompy:3};
   for(const [id,count] of Object.entries(counts)){
    await page.selectOption('#creature',id);
    if(count)await page.waitForFunction(()=>document.querySelector('#inspection-status').textContent.startsWith('Ancrage'));
    assert.equal(await page.locator('#pose option').count(),count||1);
    assert.equal(await page.locator('#play').isDisabled(),!count);
    if(!count){await page.waitForFunction(()=>document.querySelector('#inspection-status').textContent.includes('Aucune image'));continue;}
    for(const pose of await page.locator('#pose option').evaluateAll(options=>options.map(o=>o.value))){
     await page.selectOption('#pose',pose);await page.waitForTimeout(220);
     assert.equal(await page.locator('#play').getAttribute('aria-pressed'),'false');
     assert.match(await page.locator('#inspection-status').textContent(),/Pose figée/);
    }
    await page.locator('#west').check();await page.locator('#zoom').fill('1');await page.locator('#zoom').dispatchEvent('input');
    if(id==='protomorph'||id==='stompy')await page.selectOption('#pose','stalk_b');
    await page.locator('#play').click();
    const poses=await page.evaluate(async()=>{const out=[];for(let i=0;i<12;i++){out.push(document.querySelector('#pose').value);await new Promise(r=>setTimeout(r,90));}return out;});
    if(id==='protomorph'||id==='stompy')assert.ok(!poses.includes('stalk_b'),id+' played excluded pose');
    await page.locator('#play').click();const frozen=await page.inputValue('#pose');await page.waitForTimeout(300);assert.equal(await page.inputValue('#pose'),frozen);
   }
   await page.selectOption('#creature','runner');await page.waitForTimeout(250);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal overflow');
   await page.screenshot({path:`/tmp/creature-gallery-${width}x${height}.png`,fullPage:true});
   assert.ok(!errors.length,errors.join('\n'));results.push({width,height,errors});await context.close();
  }
  const context=await browser.newContext(),page=await context.newPage();
  await page.route('**/xeno_runner/alien3_1992/alert.png',r=>r.abort());await page.goto(origin+'/prototype/galerie-creatures.html');
  await page.waitForFunction(()=>document.querySelector('#inspection-status').textContent.includes('n’a pas pu'));
  await page.selectOption('#creature','big_chap');await page.selectOption('#creature','runner');
  await page.waitForFunction(()=>document.querySelector('#inspection-status').textContent.includes('n’a pas pu'));
  await context.close();console.log(JSON.stringify({version:'1.29',browser:browser.version(),results,failedImageRevisit:'PASS',scope:'automated controls, not artistic approval'},null,2));
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
