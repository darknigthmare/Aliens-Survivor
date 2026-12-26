// Run against the web build and packaged HTML on a local server.
// A functional check of the panel and backing store, never a phone benchmark.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.argv[2]||"http://127.0.0.1:8765";

async function profile(browser,offline,width,height){
  const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  const page=await ctx.newPage(),errors=[];
  const path=offline?"/offline/Aliens-Survivor-Expeditions.html":"/prototype/expedition.html";
  const tag=(offline?"offline-":"web-")+width+"x"+height;
  page.on("pageerror",err=>errors.push(String(err)));
  async function load(){
    await ctx.setOffline(false);
    await page.goto(origin+path+"?monde=hadley");
    if(offline)await ctx.setOffline(true);
    await page.locator(".signal-acquire").waitFor({state:"detached"});
    await page.waitForFunction(()=>document.querySelector("#screen").width>300);
  }
  const tap=selector=>page.locator(selector).tap();
  const table=page.locator("#frame-comparison table"),rows=table.locator("tbody tr");
  async function comparison(count){
    assert.ok(await table.isVisible());
    assert.deepEqual(await table.locator("thead th").allTextContents(),["Activité","Standard","Allégé"]);
    assert.equal(await rows.count(),1);
    assert.equal(await rows.locator("th[scope=row]").innerText(),"À pied");
    const readings=await rows.locator("td").allInnerTexts();
    assert.equal(readings.length,2);
    assert.equal(await rows.locator("td strong").count(),count);
    for(const [i,value] of readings.entries()){
      if(i<count)assert.match(value,/^\d+ i\/s\s*\d+ ms\s*\d+ s$/);
      else assert.equal(value,"—");
    }
    await table.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    const fits=await table.evaluate(el=>{
      const box=el.getBoundingClientRect(),dialog=el.closest("dialog").getBoundingClientRect();
      return box.left>=Math.max(0,dialog.left)-1&&box.right<=Math.min(innerWidth,dialog.right)+1&&
        box.top>=Math.max(0,dialog.top)-1&&box.bottom<=Math.min(innerHeight,dialog.bottom)+1&&
        [el.parentElement,...el.querySelectorAll("th,td")].every(cell=>cell.scrollWidth<=cell.clientWidth+1);
    });
    assert.ok(fits,"Comparatif hors cadre "+tag);
    return readings;
  }
  async function report(){
    await page.waitForTimeout(2400);
    await tap("#pause");await tap("#performance-panel summary");
    const report=page.locator("#frame-report");
    const text=await report.innerText();
    assert.match(text,/images\/s/);assert.match(text,/95 %/);
    assert.ok(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await report.scrollIntoViewIfNeeded();
  }
  const dimensions=()=>page.evaluate(()=>["screen","radar"].map(id=>{
    const canvas=document.getElementById(id);
    return [canvas.width,canvas.height,canvas.clientWidth,canvas.clientHeight];
  }));
  try{
    await load();await report();
    const [normal,chart]=await dimensions();
    assert.equal(normal[0],normal[2]*2);assert.equal(normal[1],normal[3]*2);
    assert.equal(await page.locator("#light-canvas").isChecked(),false);
    const first=await comparison(1);
    await tap("#light-canvas");
    assert.match(await page.locator("#frame-report").innerText(),/quelques secondes/);
    assert.deepEqual(await comparison(1),first);
    await tap("#resume");await report();
    const [light,map]=await dimensions();
    assert.equal(light[0],light[2]);assert.equal(light[1],light[3]);
    assert.deepEqual(chart,map);
    const both=await comparison(2);
    assert.equal(both[0],first[0]);
    const capture="/tmp/density-v143-"+tag+".png";
    await page.screenshot({path:capture,scale:"css"});
    await tap("#frame-clear");assert.match(await page.locator("#frame-report").innerText(),/quelques secondes/);
    assert.equal(await rows.count(),0);
    assert.equal(await table.isVisible(),false);
    await load();
    await page.waitForFunction(()=>document.querySelector("#screen").width===document.querySelector("#screen").clientWidth);
    const [persisted]=await dimensions();
    assert.deepEqual(persisted,light);assert.deepEqual(errors,[]);
    return {offline,width,height,normal,light,chart,persisted,report:true,first,both,capture};
  }finally{await ctx.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.argv[3]||"/usr/bin/chromium",headless:true});
  try{
    const rows=[];
    for(const offline of [false,true])for(const [w,h] of [[390,844],[844,390]]){
      const row=await profile(browser,offline,w,h);rows.push(row);
      console.error(offline,w,h,"PASS");
    }
    console.log(JSON.stringify({version:"1.43",browser:browser.version(),
      method:"Chromium avec tactile émulé et densité 2. Contrôle du compteur, du comparatif à pied, de la remise à zéro, de la résolution du terrain et de la reprise du réglage. Mesures de cadence sur appareil physique non réalisées.",rows},null,2));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
