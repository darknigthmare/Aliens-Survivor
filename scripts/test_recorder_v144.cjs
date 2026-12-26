// node scripts/test_recorder_v144.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844] [--webkit]
// Saved checkpoints come from the simulation. The optional continuation, pause,
// settings, loading the recorder and reading the ending use the real controls.
const {chromium,webkit}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.argv[2]||"http://127.0.0.1:8765";
const offline=process.argv.includes("--offline"),wk=process.argv.includes("--webkit");
const selected=process.argv.slice(4).find(x=>!x.startsWith("--"));
const url=origin+(offline?"/offline/Aliens-Survivor-Expeditions.html":"/prototype/expedition.html")+"?monde=hadley&campagne=1";
async function test(browser,width,height,key,saves){
  const touch=width<1000,deviceScaleFactor=touch?2:1;
  const name=[wk?"webkit":"chromium",offline?"offline":"web",width].join("-");
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor});
  const page=await context.newPage(),errors=[];
  page.on("pageerror",err=>errors.push(String(err)));
  page.on("request",r=>{
    if(/^https?:/.test(r.url())&&(offline?r.url()!==url:!r.url().startsWith(origin+"/")))errors.push(r.url());
  });
  const click=sel=>touch?page.locator(sel).tap():page.locator(sel).click();
  async function load(state){
    if(state)await page.addInitScript(({key,raw,id})=>{
      if(sessionStorage.getItem(id))return;
      sessionStorage.setItem(id,"1");localStorage.setItem(key,raw);
    },{key,raw:saves[state],id:state});
    await context.setOffline(false);
    await page.goto(url);
    if(offline)await context.setOffline(true);
    await page.locator(".field:not([inert])").waitFor();
  }
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
  const pictures=[];
  async function capture(label){
    const path="/tmp/recorder-v144-"+name+"-"+label+".png";
    await page.waitForTimeout(300);
    await page.screenshot({path,scale:"css"});pictures.push(path);
  }
  try{
    await load("ten");
    await click("#career-review");await click("#career-recorder");
    await click("#career-cancel");
    assert.equal((await read()).career.stage,9);
    await click("#career-recorder");await click("#career-confirm");
    await page.locator('#frontier-status[data-phase="launch"]').waitFor();
    assert.equal((await read()).career.stage,10);
    await click("#pause");await click("#performance-panel summary");
    await click("#auto-canvas");assert.ok(await page.locator("#light-canvas").isDisabled());
    await click("#resume");await load();
    await click("#pause");await click("#performance-panel summary");
    assert.ok(await page.locator("#auto-canvas").isChecked());
    await page.locator("#auto-status").scrollIntoViewIfNeeded();
    await capture("reglage");
    await click("#auto-canvas");assert.ok(!await page.locator("#light-canvas").isDisabled());
    assert.ok(!await page.locator("#light-canvas").isChecked());
    await load("pickup");
    await page.locator('#frontier-status[data-phase="pickup"]').waitFor();
    if(touch)await click('[data-act="interact"]');else await page.keyboard.press("e");
    await page.locator('#frontier-status[data-phase="inbound"]').waitFor();
    assert.match(await page.locator("#frontier-count").textContent(),/ m$/);
    await capture("vol");
    await click("#pause");
    const paused=await read();assert.equal(paused.frontier.phase,"inbound");
    await load();
    await page.locator('#frontier-status[data-phase="inbound"]').waitFor();
    await load("end");await click("#career-review");
    assert.equal(await page.locator("#career-track li").count(),11);
    assert.ok(await page.locator("#career-recorder").isHidden());
    assert.ok(await page.locator("#career-advance").isHidden());
    assert.match(await page.locator("#career-story-title").textContent(),/registre complet/);
    await page.locator("#career-story").scrollIntoViewIfNeeded();await capture("bilan");
    assert.deepEqual(errors,[]);
    return {name,pictures,errors};
  }finally{await context.close();}
}
(async()=>{
  const {flyLog,tenthDebrief}=await import("./sim_recorder_v144.mjs");
  const {CAREER_KEY}=await import("../prototype/world-career.mjs");
  const {encodeWorld}=await import("../prototype/world-engine.mjs");
  const ten=tenthDebrief(30),saves={ten:encodeWorld(ten)};
  flyLog(ten,30,6,(s,raw)=>{
    if(s.frontier.phase==="pickup")saves.pickup=raw;
    if(s.result==="complete")saves.end=raw;
  });
  const browser=await(wk?webkit:chromium).launch({executablePath:wk?webkit.executablePath():process.argv[3]||"/usr/bin/chromium"});
  try{
    const rows=[];
    for(const [w,h] of [[1440,900],[390,844],[844,390]])if(!selected||Number(selected)===w){
      rows.push(await test(browser,w,h,CAREER_KEY,saves));console.error(rows.at(-1).name,"PASS");
    }
    assert.ok(rows.length);
    console.log(JSON.stringify({version:"1.44",browser:browser.version(),rows},null,2));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
