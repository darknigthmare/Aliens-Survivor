// node scripts/test_tow_v144.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// Only the walking start and the APC damage are prepared. No gameplay action
// or clock is replaced. Playwright operates the live controls from boarding on.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.argv[2]||"http://127.0.0.1:8765";
const offline=process.argv.includes("--offline"),requested=process.argv.slice(4).find(x=>x!=="--offline");
const entry=origin+(offline?"/offline/Aliens-Survivor-Expeditions.html":"/prototype/expedition.html")+"?monde=hadley";
const key="aliens-survivor-expedition-1-hadley";

async function run(browser,width,height){
  const {hadley}=await import("../prototype/world-hadley.mjs");
  const {beginWorld,encodeWorld,decodeWorld}=await import("../prototype/world-engine.mjs");
  const seed=beginWorld(hadley),loader=seed.vehicles.find(v=>v.kind==="loader");
  Object.assign(seed.player,{x:loader.x,y:loader.y+1.5});
  seed.vehicles.find(v=>v.kind==="apc").maintenance.drive=0;
  assert.ok(decodeWorld(encodeWorld(seed),hadley));
  const touch=width<900,errors=[],captures=[];
  const context=await browser.newContext({hasTouch:touch,viewport:{width,height},reducedMotion:touch?"reduce":"no-preference"});
  const page=await context.newPage();
  const select=selector=>page.locator(selector);
  const press=selector=>touch?select(selector).tap():select(selector).click();
  const interact=()=>touch?press('[data-act="interact"]'):page.keyboard.press("e");
  const board=()=>touch?press('[data-act="board"]'):page.keyboard.press("v");
  const wait=word=>page.waitForFunction(w=>document.querySelector("#prompt").textContent.includes(w),word,{timeout:35000});
  const snap=async label=>{
    const path="/tmp/tow-v144-"+(offline?"offline-":"web-")+width+"-"+label+".png";
    await page.screenshot({path});
    captures.push(path);
  };
  const saved=async()=>{
    const s=decodeWorld(await page.evaluate(k=>localStorage.getItem(k),key),hadley);
    assert.ok(s,"save rejected");return s;
  };
  page.on("pageerror",error=>errors.push(String(error)));
  page.on("request",r=>{if(offline&&/^https?:/.test(r.url())&&r.url()!==entry)errors.push(r.url());});
  await page.addInitScript(({key,save})=>{
    if(!sessionStorage.getItem("tested")){
      localStorage.setItem(key,save);sessionStorage.setItem("tested","1");
    }
  },{key,save:encodeWorld(seed)});
  async function enter(){
    if(offline)await context.setOffline(false);
    await page.goto(entry);
    if(offline)await context.setOffline(true);
    await select(".field:not([inert])").waitFor();
    await page.waitForFunction(()=>document.querySelector("#screen").width>300);
  }
  async function reverse(){
    let session;
    if(touch){
      session=await context.newCDPSession(page);
      const b=await select('[data-hold="down"]').boundingBox();
      await session.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
    }else await page.keyboard.down("ArrowDown");
    try{await wait("APC dégagé");}
    finally{
      if(touch){await session.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});await session.detach();}
      else await page.keyboard.up("ArrowDown");
    }
  }
  try{
    await enter();
    await board();
    assert.equal((await saved()).seat,seed.vehicles.indexOf(loader));
    if(touch){await press("#squad");await press("#recovery-open");}
    else await page.keyboard.press("l");
    const hitch='[data-recovery="trailer-hitch"]';
    await select(hitch).scrollIntoViewIfNeeded();
    assert.match(await select(hitch).textContent(),/Atteler l’APC/);
    const fits=await select(hitch).evaluate(el=>{
      const r=el.getBoundingClientRect();
      return r.left>=0&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1;
    });
    assert.ok(fits);
    await snap("commande");
    await press(hitch);
    await press("#squad-close");
    await wait("APC attelé");
    assert.equal((await saved()).trailer.phase,"haul");
    await enter();
    await wait("APC attelé");
    assert.equal(await select("#objective").innerText(),"Dégager l’APC");
    await snap("attelage");
    await reverse();
    await wait("Dépanner l’APC");
    await interact();
    await wait("Dépannage");
    const repairing=await saved();
    assert.equal(repairing.trailer.phase,"repair");
    assert.equal(repairing.vehicles[0].maintenance.drive,0);
    await snap("reparation");
    await wait("Dételer l’APC");
    await interact();
    const released=await saved();
    assert.equal(released.trailer,undefined);
    assert.equal(released.vehicles[0].maintenance.drive,45);
    await board();
    assert.equal((await saved()).seat,-1);
    assert.deepEqual(errors,[]);
    const metres=seed.vehicles[0].x-released.vehicles[0].x;
    assert.ok(metres>=6);
    return {width,height,touch,offline,metres,captures,errors};
  }finally{await context.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.argv[3]||"/usr/bin/chromium"});
  try{
    const rows=[];
    for(const [w,h] of [[1440,900],[390,844],[844,390]])if(!requested||w===Number(requested)){
      rows.push(await run(browser,w,h));
      console.error("PASS",w,h);
    }
    assert.ok(rows.length);
    console.log(JSON.stringify({version:"1.44",browser:browser.version(),entry,rows},null,2));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
