// node scripts/test_ward_v144.cjs http://127.0.0.1:8765 /usr/bin/chromium [--offline] [1440|390|844]
// Chromium controls the orders, pick-up, both gates and handoff. Between
// checkpoints the real engine walks the route indicated by the HUD.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.argv[2]||"http://127.0.0.1:8765",offline=process.argv.includes("--offline");
const selected=process.argv.slice(4).find(x=>x!=="--offline");
const screens=[[1440,900],[390,844],[844,390]].filter(([w])=>!selected||Number(selected)===w);
const url=origin+(offline?"/offline/Aliens-Survivor-Expeditions.html":"/prototype/expedition.html")+"?monde=hadley";
const key="aliens-survivor-expedition-1-hadley";

async function run(browser,width,height){
  const {hadley:w}=await import("../prototype/world-hadley.mjs");
  const {beginWorld,interact,stepWorld,encodeWorld,decodeWorld}=await import("../prototype/world-engine.mjs");
  const {wardTurn,wardGoal,NOA}=await import("../prototype/world-ward.mjs");
  const touch=width<900,route=touch?"casino":"block-e",errors=[],captures=[];
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch});
  const page=await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror",error=>errors.push(String(error)));
  page.on("request",r=>{
    if(offline&&/^https?:/.test(r.url())&&r.url()!==url)errors.push(r.url());
  });
  const click=selector=>touch?page.locator(selector).tap():page.locator(selector).click();
  const act=()=>touch?click('[data-act="interact"]'):page.keyboard.press("e");
  let counter=0;
  async function enter(s){
    if(s){
      const encoded=encodeWorld(s);assert.ok(decodeWorld(encoded,w));
      await page.addInitScript(({key,encoded,flag})=>{
        if(!sessionStorage.getItem(flag)){
          localStorage.setItem(key,encoded);
          sessionStorage.setItem(flag,"1");
        }
      },{key,encoded,flag:"ward-prepare-"+counter++});
    }
    await ctx.setOffline(false);
    await page.goto(url);
    if(offline)await ctx.setOffline(true);
    await page.locator(".field:not([inert])").waitFor();
    await page.locator(".signal-acquire").waitFor({state:"detached"});
    await page.waitForFunction(()=>document.querySelector("#screen").width>300);
  }
  async function capture(name){
    const path="/tmp/ward-v144-"+(offline?"offline":"web")+"-"+width+"-"+name+".png";
    await page.screenshot({path});
    captures.push(path);
  }
  async function menu(){
    if(touch){await click("#squad");await click("#recovery-open");}
    else await page.keyboard.press("l");
    await click("#stretcher-open");
    await page.locator("#stretcher-panel").waitFor();
    assert.ok(await page.locator("#stretcher-panel").evaluate(p=>p.scrollWidth<=p.clientWidth+1));
  }
  async function pause(){
    await click("#pause");await click("#save");
    const state=decodeWorld(await page.evaluate(k=>localStorage.getItem(k),key),w);
    assert.ok(state);
    return state;
  }
  function walk(s){
    for(let i=0;i<60*90;i++){
      const target=wardTurn(s,wardGoal(w,s));
      const x=target.x-s.player.x,y=target.y-s.player.y;
      assert.ok(Math.hypot(s.stretcher.x-s.player.x,s.stretcher.y-s.player.y)<5,"Brancard bloqué");
      if(s.stretcher.phase==="carry"&&!target.detour&&Math.hypot(x,y)<.2)return;
      stepWorld(w,s,s.stretcher.phase==="carry"?{x,y}:{},1/60);
    }
    assert.fail("Unreachable gate");
  }
  try{
    let s=beginWorld(w);
    for(let i=0;i<3;i++)interact(w,s);
    s.zone=NOA.zone;s.visited.push(s.zone);
    Object.assign(s.player,{x:NOA.x,y:NOA.y+2.35});
    s.squad.members.forEach((m,i)=>Object.assign(m,{zone:s.zone,x:NOA.x+2,y:NOA.y+i}));
    await enter(s);
    await menu();await click('[data-stretcher="locate"]');
    await page.locator("#objective").filter({hasText:"Noa"}).waitFor({state:"attached"});
    await act();
    await page.locator('#stretcher-status[data-phase="carry"]').waitFor();
    await capture("portage");
    await menu();
    const via=path=>'[data-stretcher="via"][data-patient="'+path+'"]';
    await click(via("block-e"));
    if(touch)await click(via("casino"));
    assert.ok(await page.locator(via(route)).isDisabled());
    await capture("choix");
    await click("#stretcher-guide");
    s=await pause();
    assert.equal(s.ward.via,route);
    assert.equal(s.stretcher.carriers.length,2);
    await enter();
    await page.locator('#stretcher-status[data-phase="carry"]').waitFor();
    assert.equal((await pause()).ward.via,route);
    for(const to of [route,"lv426"]){
      walk(s);
      await enter(s);
      assert.equal(await page.locator('[data-act="interact"]').textContent(),"Franchir");
      assert.doesNotMatch(await page.locator("#prompt").innerText(),/interrompez/);
      await act();
      const label=w.zones.find(z=>z.id===to).name;
      await page.locator("#sector").filter({hasText:label}).waitFor({state:"attached"});
      await capture(to);
      s=await pause();
      assert.equal(s.zone,to);assert.equal(s.ward.zone,to);
      assert.equal(s.stretcher.carriers.length,2);
    }
    walk(s);await enter(s);
    await page.locator('#stretcher-status[data-phase="handoff"]').waitFor();
    await capture("relais");
    await page.locator('#stretcher-status[data-phase="idle"]').waitFor({state:"attached"});
    s=await pause();
    assert.ok(s.ward.care>20);assert.equal(s.stretcher.done,false);
    assert.deepEqual(errors,[]);
    return {width,height,touch,route,care:s.ward.care,captures,errors};
  }finally{await ctx.close();}
}

(async()=>{
  assert.ok(screens.length,"Unknown viewport");
  const browser=await chromium.launch({executablePath:process.argv[3]||"/usr/bin/chromium"});
  try{
    const rows=[];
    for(const [w,h] of screens)rows.push(await run(browser,w,h));
    console.log(JSON.stringify({version:"1.44",offline,browser:browser.version(),rows},null,2));
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
