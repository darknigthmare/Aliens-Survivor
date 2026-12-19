// node scripts/test_arsenal_v134.cjs http://127.0.0.1:8768 /usr/bin/chromium [standalone.html]
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const origin=process.argv[2]||"http://127.0.0.1:8768";
const entry=origin+"/prototype/index.html";
const report={version:"1.34",scope:"Pause → Arsenal et passifs",results:[],
  limits:"Local synthetic save, public core/profile APIs, simulated standard gamepad. No balance or artwork certification."};

async function fixture(page) {
  return page.evaluate(async()=>{
    const core=await import("./core.mjs"),save=await import("./save.mjs"),meta=await import("./meta.mjs");
    const profile=meta.newProfile();
    if(!meta.saveProfile(localStorage,profile)) throw Error("Profile fixture failed");
    const run=core.create(134,"weapon_m41a","mission_extract");
    run.p.rank=8;
    for(let i=0;i<3;i++) core.raisePassive(run,"passive_cadence");
    run.chests.push({x:run.p.x,y:run.p.y,kind:"elite"});
    if(!core.openSurvivalChest(run,0)) throw Error("Evolution fixture failed");
    for(const id of ["m56","sentry","motion_tracker","ithaca37","acid_neutralizer"]) {
      if(!core.equipWeapon(run,"weapon_"+id)) throw Error(id);
    }
    run.supportWeapons.forEach((w,i)=>w.rank=[8,6,2,7,3][i]);
    for(const [id,n] of [["stabilizer",3],["circuits",2],["precision",5],["recovery",4],["armor",1]]) {
      for(let i=0;i<n;i++) if(!core.raisePassive(run,"passive_"+id)) throw Error(id);
    }
    run.paused=true;
    const raw=save.serializeRun(run);
    save.restoreRun(raw);
    localStorage.setItem(save.SAVE_KEY,raw);
    return [meta.PROFILE_KEY,save.SAVE_KEY];
  });
}

async function pad(page,button) {
  await page.evaluate(async button=>{
    const frame=()=>new Promise(requestAnimationFrame);
    window.testPad.buttons[button].pressed=true;
    await frame();await frame();
    window.testPad.buttons[button].pressed=false;
    await frame();await frame();
  },button);
}

async function check(browser,width,height) {
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<900,reducedMotion:"reduce"});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(7500);
  page.on("pageerror",error=>errors.push(error.message));
  page.on("response",r=>{if(r.status()>=400 && !r.url().endsWith("favicon.ico")) errors.push(r.url());});
  await page.addInitScript(()=>{
    window.testPad={index:0,connected:true,mapping:"standard",axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
    Object.defineProperty(navigator,"getGamepads",{value:()=>[window.testPad]});
  });
  const link=page.getByRole("button",{name:"Arsenal et passifs"}),dialog=page.locator("#field-console");
  const panel=page.locator("#arsenal"),back=page.locator("#console-back");
  const capture=name=>page.screenshot({path:"/tmp/arsenal-v134-"+width+"x"+height+"-"+name+".png"});
  const row={viewport:[width,height]};
  try {
    await page.goto(entry);
    const keys=await fixture(page);
    const stored=()=>page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),keys);
    await page.goto(entry+"?contrat=mission_extract&reprendre=1");
    await link.waitFor();
    const before=await stored();
    await page.waitForFunction(()=>document.querySelector("#pad-status").textContent.includes("connectée"));
    await pad(page,13);await pad(page,0);
    await panel.waitFor();
    assert.ok(await back.evaluate(el=>el===document.activeElement));
    for(const name of ["Armes","Passifs"]) assert.equal(await panel.getByRole("list",{name}).getByRole("listitem").count(),6);
    assert.match(await panel.locator('[data-evolution="active"]').innerText(),/Acquise · Salve de suppression/);
    assert.match(await panel.locator('[data-evolution="ready"]').innerText(),/Prête au coffre · Tissage balistique/);
    assert.match(await panel.locator('[data-evolution="pending"]').first().innerText(),/Circuits 2\/3/);
    assert.match(await panel.locator('[data-evolution="blocked"]').first().innerText(),/Bloquée.*\n.*Passifs complets/);
    await page.waitForFunction(()=>[...document.querySelectorAll("#arsenal img")].every(el=>el.naturalWidth));
    assert.equal(await panel.locator("img").count(),12);
    await capture("full");
    const overflow=await dialog.evaluate(el=>({
      horizontal:el.scrollWidth-el.clientWidth,vertical:el.scrollHeight-el.clientHeight,
      clippedRows:[...el.querySelectorAll("#arsenal li")].filter(li=>li.scrollWidth>li.clientWidth+1).length
    }));
    assert.ok(overflow.horizontal<=1 && overflow.clippedRows===0);
    if(overflow.vertical>1) {
      await pad(page,13);
      assert.ok(await dialog.evaluate(el=>el.scrollTop>0));
      await page.keyboard.press("End");
      await page.waitForFunction(()=>{const el=document.querySelector("#field-console");return el.scrollHeight-el.scrollTop-el.clientHeight<2;});
      const box=await back.boundingBox();
      assert.ok(box.y>=0&&box.y+box.height<=height);
      await capture("passives");
    }
    await page.keyboard.press("Escape");
    await link.waitFor();
    assert.ok(await link.evaluate(el=>el===document.activeElement));
    assert.deepEqual(await stored(),before);
    await page.locator("#save").click();
    const after=await stored();
    assert.deepEqual(JSON.parse(after[1]).run,JSON.parse(before[1]).run);
    await page.locator("#resume").click();
    await page.keyboard.press("p");
    if(width<900) await link.tap();else await link.click();
    await panel.waitFor();
    await pad(page,1);
    await link.waitFor();
    await page.goto(entry+"?contrat=mission_sentry_drill");
    await page.locator("#pause").click();
    await page.locator("#resume").waitFor();
    assert.ok(await page.locator('[data-screen="arsenal"]').isHidden());
    Object.assign(row,{fullSlots:[6,6],illustrations:12,evolutionStates:4,unchangedSave:true,overflow,exerciseExcluded:true});
    if(process.argv[4]) {
      // Serve only the packaged HTML. Any external asset or module is a failure.
      const standalone=origin+"/arsenal-standalone.html?contrat=mission_extract";
      await page.route("**/*",route=>{
        const url=route.request().url();
        if(url===standalone) return route.fulfill({path:process.argv[4],contentType:"text/html"});
        if(!url.endsWith("favicon.ico")) errors.push(url);
        return route.abort();
      });
      await page.goto(standalone);
      await page.locator("#pause").click();
      await link.click();
      await panel.waitFor();
      assert.equal(await panel.locator(".vacant").count(),11);
      assert.ok(await panel.locator("img").evaluate(el=>el.complete&&el.naturalWidth>0));
      await capture("offline");
      row.offlineVacant=11;
    }
    assert.deepEqual(errors,[]);
    report.results.push(row);
  } finally {await context.close();}
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.argv[3]||undefined,headless:true});
  report.browser=browser.version();
  try {for(const [w,h] of [[1440,900],[390,844],[844,390]]) await check(browser,w,h);}
  finally {await browser.close();}
  report.status="PASS";
  console.log(JSON.stringify(report,null,2));
})().catch(error=>{console.error(error);process.exitCode=1;});
