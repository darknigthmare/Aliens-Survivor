// node scripts/test_ammo_v144.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// One prepared target and one burst left. Real recruitment, shots, reload and supply.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.argv[2]||"http://127.0.0.1:8765";
const offline=process.argv.includes("--offline"),mode=offline?"offline":"web";
const selected=process.argv.slice(4).find(x=>x!=="--offline");
const screens=[[1440,900],[390,844],[844,390]].filter(([w])=>!selected||Number(selected)===w);
const entry=origin+(offline?"/offline/Aliens-Survivor-Expeditions.html":"/prototype/expedition.html")+"?monde=hadley";
const key="aliens-survivor-expedition-1-hadley";

async function check(browser,width,height){
  const {hadley}=await import("../prototype/world-hadley.mjs");
  const {encodeWorld,decodeWorld}=await import("../prototype/world-engine.mjs");
  const touch=width<900,errors=[];
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch});
  const page=await ctx.newPage();
  const by=id=>page.locator(id);
  const input=id=>touch?by(id).tap():by(id).click();
  const read=async()=>decodeWorld(await page.evaluate(k=>localStorage.getItem(k),key),hadley);
  const capture="/tmp/ammo-v144-"+mode+"-"+width+"x"+height+".png";
  page.setDefaultTimeout(20000);
  page.on("pageerror",err=>errors.push(err.message));
  page.on("request",req=>{
    if(offline&&/^https?:/.test(req.url())&&req.url()!==entry)errors.push(req.url());
  });
  async function load(){
    if(offline)await ctx.setOffline(false);
    await page.goto(entry);
    if(offline)await ctx.setOffline(true);
    await by(".field:not([inert])").waitFor();
  }
  async function pad(index){
    for(const button of [index,-1])await page.evaluate(button=>new Promise(resolve=>{
      window.held=button;
      requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
    }),button);
  }
  async function squad(){
    if(touch)await input("#squad");else await page.keyboard.press("r");
    await by("#squad-panel[open]").waitFor();
  }
  try{
    if(!touch)await page.addInitScript(()=>{
      window.held=-1;
      Object.defineProperty(navigator,"getGamepads",{value:()=>[{
        mapping:"standard",connected:true,index:0,axes:[0,0,0,0],
        buttons:Array.from({length:17},(_,index)=>({pressed:index===window.held}))
      }]});
    });
    await load();await squad();
    for(let i=0;i<3;i++)await input("#squad-near");
    await input("#mobilize");await input("[data-order=hold]");
    assert.equal(await by("#ammo-toggle").getAttribute("aria-pressed"),"false");
    assert.ok(await by("#ammo-supply").isHidden());
    if(touch)await input("#ammo-toggle");
    else{
      await input("#squad-close");await pad(4);
      await by("#squad-panel[open]").waitFor();
      for(let i=0;i<32&&!(await by("#ammo-toggle").evaluate(el=>el===document.activeElement));i++)await pad(13);
      assert.ok(await by("#ammo-toggle").evaluate(el=>el===document.activeElement));
      await pad(0);
    }
    assert.equal(await by(".ammo-readout").count(),6);
    assert.ok(await by("#ammo-supply").isDisabled());
    const s=await read();
    assert.equal(s.squad.ammo.active,true);
    const enemy=s.enemies.findIndex(e=>e.zone===s.zone&&e.hp>0);
    Object.assign(s.enemies[enemy],{x:s.player.x+5,y:s.player.y,hp:8});
    s.squad.ammo.clips.marine.left=1;
    const raw=encodeWorld(s);assert.ok(decodeWorld(raw,hadley));
    await page.addInitScript(({key,raw})=>{
      if(sessionStorage.getItem("target"))return;
      sessionStorage.setItem("target","1");localStorage.setItem(key,raw);
    },{key,raw});
    await load();
    // Wait for the first normal autosave after reloading the empty magazine.
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).squad.ammo.clips.marine.spares===2,key,
      {timeout:45000});
    const fired=await read();
    assert.equal(fired.enemies[enemy].hp,0);
    assert.deepEqual(fired.squad.ammo.clips.marine,{left:6,spares:2,reload:0});
    await squad();
    assert.match(await by("#ammo-depot").textContent(),/Départ · 1/);
    await by(touch?"#ammo-toggle":".squad-grid").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
    await page.waitForTimeout(300);
    assert.ok(await by("#squad-panel").evaluate(el=>
      [...el.querySelectorAll("#ammo-toggle,#ammo-supply,#ammo-hint,.ammo-readout,#squad-body")].every(e=>e.scrollWidth<=e.clientWidth+1)));
    await page.screenshot({path:capture});
    await input("#ammo-supply");
    assert.equal((await read()).squad.ammo.remaining,2);
    await input("#squad-close");
    await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).squad.ammo.remaining===0,key);
    assert.equal((await read()).squad.ammo.clips.marine.spares,3);
    await squad();await input("#ammo-toggle");await load();await squad();
    assert.equal(await by("#ammo-toggle").getAttribute("aria-pressed"),"false");
    assert.ok(await by("#ammo-supply").isHidden());
    assert.deepEqual(errors,[]);
    return {width,height,touch,gamepad:!touch,shot:true,reloaded:true,supplied:true,classic:true,capture};
  }finally{await ctx.close();}
}

(async()=>{
  assert.ok(screens.length,"Unknown viewport");
  const browser=await chromium.launch({executablePath:process.argv[3]||"/usr/bin/chromium"});
  try{
    const cases=[];
    for(const screen of screens)cases.push(await check(browser,...screen));
    console.log(JSON.stringify({version:"1.44",browser:browser.version(),mode,cases},null,2));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
