// Capture reproductible des poses dans une partie restaurée en pause.
// node scripts/check_warrior_render.cjs [origin] [chromium] [capture.png]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
const root=path.resolve(__dirname,'..')+'/';
const {create}=await import(pathToFileURL(root+'prototype/core.mjs'));
const {serializeRun,restoreRun,SAVE_KEY}=await import(pathToFileURL(root+'prototype/save.mjs'));
const run=create(12345,'weapon_m41a','mission_extract');run.tick=100;run.kills=3;run.nextId=4;run.nextSpawn=100000;
run.warriorRemains=[26,13,0].map((age,i)=>({id:i+1,x:run.p.x+70+i*100,y:run.p.y,heading:0,at:run.tick-age}));
restoreRun(serializeRun(run));
const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key:SAVE_KEY,raw:serializeRun(run)});
await page.goto((process.argv[2]||'http://127.0.0.1:8765')+'/prototype/index.html?contrat=mission_extract&reprendre=1');
assert.match(await page.locator('#save-status').textContent(),/Partie restaurée/);
await page.waitForFunction(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/remains/v146/')&&r.responseEnd>0).length>=3);
await page.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(x=>x.close());document.querySelector('#field-console').style.display='none';});
await page.waitForTimeout(600);
const capture=process.argv[4]||'/tmp/warrior-death-in-game-v127.png';
await page.screenshot({path:capture});
console.log(JSON.stringify({browser:browser.version(),errors,screenshot:capture,note:'Three cosmetic poses in a paused restored run, not a human fidelity certification'}));
if(errors.length)process.exitCode=1;
await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
