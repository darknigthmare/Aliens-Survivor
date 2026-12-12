// Start the extracted Jouer.py --no-browser in a separate terminal.
// node scripts/test_offline_launcher.cjs /path/to/chromium
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.argv[2]||undefined,headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:800}});
 const rows=[],url='http://127.0.0.1:8134/';
 try{
 const errors=[],page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
 page.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url().slice(0,130))});
 await page.goto(url);
 await page.locator('#studio-skip').click({timeout:5000});await page.locator('#title-enter').click({timeout:5000});await page.locator('#main-screen').waitFor({state:'visible',timeout:5000});
 await page.evaluate(()=>localStorage.setItem('test-origin-linked','ok'));
 const go=await page.locator('#main-contracts').getAttribute('href');
 assert.match(go,/Aliens-Survivor\.html/);
 await page.locator('#main-contracts').click({timeout:5000});await page.locator('#game').waitFor({state:'attached'});
 assert.ok(await page.evaluate(()=>localStorage.getItem('test-origin-linked')==='ok'));
 for (const [label,selector] of [['-Accueil','#title-enter'],['','#game'],['-Expeditions','#screen'],['-Marine','#large'],['-Creatures','#specimen']]) {
   const file='Aliens-Survivor'+label+'.html';
   const res=await page.goto(url+file+(label==='-Expeditions'?'?monde=hadley':''));
   assert.equal(res.status(),200);
   await page.waitForTimeout(500);
   assert.ok(await page.evaluate(()=>localStorage.getItem('test-origin-linked')==='ok'));
   assert.equal(await page.locator(selector).count(),1);
   rows.push(file);
 }
 assert.equal((await context.request.get(url+'Jouer.py')).status(),404);
 assert.equal((await context.request.get(url+'LIRE-MOI.txt')).status(),404);
 assert.equal((await context.request.head(url)).status(),200);
 console.log(JSON.stringify({version:"1.39",browser:browser.version(),go,rows,errors}));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err.message.slice(0,650));process.exitCode=1});
