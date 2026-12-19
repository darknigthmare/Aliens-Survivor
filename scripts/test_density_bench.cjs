// Density-mode regression: no deployment pause, live simulation and user pause still respected.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.argv[2]||'http://127.0.0.1:8765')+'/prototype/index.html?densite=100&franchise=1');
  await page.waitForFunction(()=>window.densityBench?.workFrames?.at(-1)?.tick>10);
  const before=await page.evaluate(()=>window.densityBench.workFrames.at(-1).tick);
  await page.waitForTimeout(300);
  assert.ok(await page.evaluate(()=>window.densityBench.workFrames.at(-1).tick)>before);
  await page.locator('#pause').click();
  await page.waitForTimeout(100);
  const paused=await page.evaluate(()=>window.densityBench.workFrames.at(-1).tick);
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(()=>window.densityBench.workFrames.at(-1).tick),paused);
  await page.keyboard.press('Escape');
  await page.waitForFunction(t=>window.densityBench.workFrames.at(-1).tick>t,paused);
  assert.ok(!errors.length,errors.join('\n'));
  console.log(JSON.stringify({version:'1.29',tickStart:before,tickWhilePaused:paused,liveAndPause:'PASS',browser:browser.version(),errors},null,2));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
