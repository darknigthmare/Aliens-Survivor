// Start the extracted Jouer.py --no-browser on 8134, then:
// node scripts/test_release_zip_v151.cjs <extracted-directory> <output-directory>
// This smoke uses only the packaged HTML/import maps and the real local launcher.
process.env.PLAYWRIGHT_BROWSERS_PATH ||= "/tmp/hadley-browsers";
const {chromium,webkit}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const bundle=path.resolve(process.argv[2]||""),out=path.resolve(process.argv[3]||"");
assert.ok(process.argv[2]&&process.argv[3],"extracted directory and output directory required");
assert.ok(out.startsWith("/workspace/scratch/"),"write release QA artifacts under /workspace/scratch");
const origin="http://127.0.0.1:8134",sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const files={home:"Aliens-Survivor-Accueil.html",game:"Aliens-Survivor.html",world:"Aliens-Survivor-Expeditions.html",marine:"Aliens-Survivor-Marine.html",creatures:"Aliens-Survivor-Creatures.html"};
const html=Object.fromEntries(Object.entries(files).map(([key,file])=>[key,fs.readFileSync(path.join(bundle,file),"utf8")]));
function embedded(page,name){
  const map=JSON.parse(page.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
  const url=map.imports["survivor/"+name];assert.ok(url?.startsWith("data:text/javascript;base64,"),name+" missing from packaged import map");
  return Buffer.from(url.slice(url.indexOf(",")+1),"base64").toString();
}
const caller=embedded(html.world,"world-render.mjs"),fx=embedded(html.world,"field-fx.mjs");
assert.match(caller,/drawFieldFx\(ctx,s,actor\(s\),\.052,radioSent,lightCanvas\)/);
assert.match(fx,/radioSent=false,light=false/);
assert.match(fx,/light&&!isFieldAlert\(e.id\)/);
assert.ok(embedded(html.game,"civilian-interactions.mjs").includes("civilian-interaction-atlas-v151.mjs"));
assert.ok(embedded(html.game,"civilian-views.mjs").includes("nostromo_civilians/v151/torsos/"));
fs.mkdirSync(out,{recursive:true});
const report={bundle,origin,scope:"Actual extracted Jouer.py origin; embedded modules only. Prepared valid F79 and expedition saves exercise real UI inputs, drawing, settings, pause and saves. No physical-device, thermal, performance or playtest claim.",
  packagedFiles:Object.fromEntries(Object.entries(html).map(([key,body])=>[files[key],sha(body)])),
  embeddedLightCaller:true,embeddedV151CivilianSources:true,browsers:[],status:"running"};
const webkitOnly=process.argv.includes("--webkit-only");
if(webkitOnly){
  const previous=JSON.parse(fs.readFileSync(path.join(out,"release-zip-v151.json"),"utf8"));
  assert.deepEqual(previous.packagedFiles,report.packagedFiles);
  report.browsers=previous.browsers.filter(b=>b.browser!=="webkit");
  report.previousWebkitAttempts=[...(previous.previousWebkitAttempts||[]),...previous.browsers.filter(b=>b.browser==="webkit")];
}
let lastStep="prepared";
function checkpoint(){fs.writeFileSync(path.join(out,"release-zip-v151.json"),JSON.stringify({...report,lastStep},null,2)+"\n")}
async function settled(page){
  await page.waitForFunction(()=>window.releaseImages.every(im=>!im.getAttribute("src")||im.complete&&im.naturalWidth>0),null,{timeout:30000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
async function canvasCapture(page,selector,name){
  const png=await page.locator(selector).evaluate(c=>c.toDataURL());
  fs.writeFileSync(path.join(out,name+"-canvas.png"),Buffer.from(png.split(",")[1],"base64"));
  return sha(png);
}
async function smoke(browser,label){
  const context=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:2,reducedMotion:"reduce"});
  const errors=[],external=[],httpErrors=[],requestFailures=[],rows=[];
  const result={browser:label,version:browser.version(),rows,errors,external,httpErrors,requestFailures};
  report.browsers.push(result);checkpoint();
  await context.addInitScript(()=>{
    localStorage.setItem("as-volume","0");
    window.releaseImages=[];const NativeImage=Image;
    window.Image=class extends NativeImage{constructor(...a){super(...a);window.releaseImages.push(this)}};
  });
  await context.route("**/*",route=>{
    const url=route.request().url();
    if(/^https?:/.test(url)&&new URL(url).origin!==origin){external.push(url);return route.abort()}
    return route.continue();
  });
  const page=await context.newPage();page.setDefaultTimeout(15000);
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("response",r=>{if(r.status()>=400)httpErrors.push({status:r.status(),url:r.url()})});
  page.on("requestfailed",r=>{const message=r.failure()?.errorText||"";if(!/ABORTED|cancelled/i.test(message))requestFailures.push({url:r.url(),message})});
  try{
    lastStep=label+" launcher root";
    const home=await page.goto(origin+"/");assert.equal(home.status(),200);assert.equal(sha(await home.body()),sha(html.home));
    await page.locator("#studio-skip").click();await page.locator("#title-enter").click();await page.locator("#main-screen").waitFor({state:"visible"});
    await page.evaluate(()=>localStorage.setItem("release-origin-v151","same-origin"));
    await page.locator("#main-contracts").click();await page.locator("#game").waitFor({state:"attached"});
    assert.ok(new URL(page.url()).pathname.endsWith(files.game));
    assert.equal(await page.evaluate(()=>localStorage.getItem("release-origin-v151")),"same-origin");
    rows.push({case:"launcher root and actual contracts link",pass:true});
    for(const [key,selector]of[["home","#title-enter"],["game","#game"],["world","#screen"],["marine","#large"],["creatures","#specimen"]]){
      lastStep=label+" page "+key;
      const response=await page.goto(origin+"/"+files[key]+(key==="world"?"?monde=hadley":""));
      assert.equal(response.status(),200);assert.equal(sha(await response.body()),sha(html[key]));
      await page.locator(selector).waitFor({state:"attached"});await settled(page);
      assert.equal(await page.evaluate(()=>localStorage.getItem("release-origin-v151")),"same-origin");
      rows.push({case:"page",file:files[key],sameOriginStorage:true,servedExactPackagedHtml:true});
    }
    lastStep=label+" civilian gallery";
    await page.goto(origin+"/"+files.marine);await page.selectOption("#gear","weapon_nostromo_incinerator");await page.selectOption("#costume","nostromo_lambert");
    const gallery=[];
    for(const kind of["door","pickup","protect"]){
      await page.selectOption("#civilian-gesture",kind);
      for(const tick of[0,18,41]){
        await page.locator("#civilian-time").evaluate((el,tick)=>{el.value=tick;el.dispatchEvent(new Event("input",{bubbles:true}))},tick);
        await settled(page);assert.match(await page.locator("#phase").innerText(),/Geste/);
        gallery.push({kind,tick,pixels:await canvasCapture(page,"#large",label+"-gallery-"+kind+"-"+tick)});
      }
    }
    rows.push({case:"gallery three civilian gestures",stages:gallery});

    // Prepare through the shipped modules, then drive actual G/E controls.
    for(const kind of["door","pickup"]){
      lastStep=label+" F79 "+kind;
      await page.goto(origin+"/"+files.game+"?contrat=mission_survival_f79");
      const fixture=await page.evaluate(async kind=>{
        const {newProfile,PROFILE_KEY}=await import("survivor/meta.mjs"),{newProgression}=await import("survivor/progression.mjs");
        const core=await import("survivor/core.mjs"),{SAVE_KEY,serializeRun}=await import("survivor/save.mjs");
        const profile=newProfile();profile.progression=newProgression(true);localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
        localStorage.setItem("as-reduced-fx","0");localStorage.setItem("as-nostromo-costume","nostromo_lambert");
        const run=core.create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");
        run.nextSpawn=1e9;run.terminal.activated=true;run.paused=true;run.enemies=[];
        let target,id,before;
        if(kind==="pickup"){
          const cache=run.cacheTerminals[0];target=cache;id=cache.id;before=cache.claimed;
          run.p.x=cache.x+20;run.p.y=cache.y;
        }else{
          const door=core.sceneOf(run).doors.find(d=>{
            const c=core.doorCenter(d);
            const spot=[[60,0],[-60,0],[0,60],[0,-60]].map(([x,y])=>({x:c.x+x,y:c.y+y})).find(p=>core.fits(run.grid,p.x,p.y,run.p.r));
            if(!spot)return false;run.p.x=spot.x;run.p.y=spot.y;return true;
          });
          if(!door)throw new Error("no valid prepared F79 door");target=core.doorCenter(door);id=door.id;before=run.doors[id];
        }
        const heading=Math.atan2(target.y-run.p.y,target.x-run.p.x);
        localStorage.setItem(SAVE_KEY,serializeRun(run));return {key:SAVE_KEY,id,before,heading,hp:run.p.hp};
      },kind);
      await page.goto(origin+"/"+files.game+"?contrat=mission_survival_f79&reprendre=1");
      await page.waitForFunction(()=>document.querySelector("#save-status").textContent.includes("restaurée"));
      await page.evaluate(async({kind,heading})=>{
        const {warmCivilianInteraction}=await import("survivor/civilian-interactions.mjs");
        const art=warmCivilianInteraction("nostromo_lambert",kind,heading);if(!art)throw new Error("missing packaged civilian gesture");await art.image.decode();
        window.gesturePaints={count:0,rectangles:[]};const original=CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage=function(...args){if(args[0]===art.image){window.gesturePaints.count++;window.gesturePaints.rectangles.push(args.slice(1,5))}return original.apply(this,args)};
      },{kind,heading:fixture.heading});
      await page.locator("#resume").click();await page.keyboard.press(kind==="door"?"g":"e");
      await page.waitForFunction(()=>window.gesturePaints.count>0);await page.keyboard.press("p");await page.locator("#save").click();await settled(page);
      const saved=await page.evaluate(async({fixture,kind})=>{
        const {restoreRun,serializeRun}=await import("survivor/save.mjs"),raw=localStorage.getItem(fixture.key),run=restoreRun(raw);
        const {civilianAction}=await import("survivor/civilian-actions.mjs");
        return {raw,tick:run.tick,mission:run.missionId,hp:run.p.hp,paused:run.paused,
          value:kind==="door"?run.doors[fixture.id]:run.cacheTerminals.find(c=>c.id===fixture.id).claimed,
          fields:Object.keys(run).filter(k=>k.startsWith("civilian")),roundTrip:serializeRun(run)===raw,
          restoredCosmeticNeutral:civilianAction(run)===null,draws:window.gesturePaints};
      },{fixture,kind});
      assert.equal(saved.mission,"mission_survival_f79");assert.equal(saved.hp,fixture.hp);assert.ok(saved.paused&&saved.roundTrip&&saved.restoredCosmeticNeutral);
      assert.notEqual(saved.value,fixture.before);assert.deepEqual(saved.fields,[]);
      const pixels=await canvasCapture(page,"#game",label+"-survival-"+kind);
      await page.waitForTimeout(200);await page.locator("#save").click();assert.equal(await page.evaluate(key=>localStorage.getItem(key),fixture.key),saved.raw);
      await page.locator("#load").click();await page.waitForFunction(()=>document.querySelector("#save-status").textContent==="Partie restaurée.");
      await page.locator("#save").click();assert.equal(await page.evaluate(key=>localStorage.getItem(key),fixture.key),saved.raw);
      const {raw,...facts}=saved;rows.push({case:"real F79 "+kind,input:kind==="door"?"G":"E",...facts,saveSha256:sha(raw),canvasSha256:pixels,pausedSaveStable:true,uiRestoreStable:true});
    }

    lastStep=label+" F79 protection";
    await page.evaluate(async()=>{
      const {create,addEnemy}=await import("survivor/core.mjs"),{serializeRun,SAVE_KEY}=await import("survivor/save.mjs");
      const run=create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");run.nextSpawn=1e9;run.paused=true;
      const enemy=addEnemy(run,"fr_big_chap",run.p.x+50,run.p.y);enemy.rWindup=4;enemy.rAngle=Math.PI;enemy.rReady=170;localStorage.setItem(SAVE_KEY,serializeRun(run));
    });
    await page.goto(origin+"/"+files.game+"?contrat=mission_survival_f79&reprendre=1");await page.waitForFunction(()=>document.querySelector("#save-status").textContent.includes("restaurée"));await settled(page);
    const protection=await page.evaluate(async()=>{
      const {restoreRun,SAVE_KEY}=await import("survivor/save.mjs"),{civilianAction}=await import("survivor/civilian-actions.mjs");
      const run=restoreRun(localStorage.getItem(SAVE_KEY));return {hp:run.p.hp,kind:civilianAction(run)?.kind,paused:run.paused};
    });
    assert.deepEqual(protection,{hp:100,kind:"protect",paused:true});
    rows.push({case:"F79 real threat protection fixture",...protection,canvasSha256:await canvasCapture(page,"#game",label+"-survival-protect")});

    for(const mode of["standard","light","reduced"]){
      lastStep=label+" expedition "+mode;
      await page.goto(origin+"/"+files.world+"?monde=hadley");await page.locator("#screen").waitFor({state:"attached"});
      const setup=await page.evaluate(async()=>{
        const {beginWorld,encodeWorld,decodeWorld}=await import("survivor/world-engine.mjs"),{hadley}=await import("survivor/world-hadley.mjs");
        const s=beginWorld(hadley);s.time=79;s.tick=4740;s.player.y-=8;s.enemies.forEach(e=>e.hp=0);
        const target=s.enemies.find(e=>e.kind==="warrior");Object.assign(target,{zone:s.zone,x:s.player.x+12,y:s.player.y,hp:200});
        const key="aliens-survivor-expedition-1-hadley",raw=encodeWorld(s);if(!decodeWorld(raw,hadley))throw new Error("invalid prepared expedition");
        localStorage.setItem(key,raw);return {key,tick:s.tick,targetIndex:s.enemies.indexOf(target),hp:s.hp};
      });
      await page.reload();await page.locator("#pause").click();await settled(page);
      await page.locator("#performance-panel>summary").click();
      await page.locator("#auto-canvas").uncheck();await page.locator("#light-canvas").setChecked(mode==="light");
      await page.locator("details:has(#reduced)>summary").click();await page.locator("#reduced").setChecked(mode==="reduced");
      await page.locator("#resume").click();await page.locator("#screen").focus();
      const box=await page.locator("#screen").boundingBox();await page.mouse.move(box.x+box.width/2+100,box.y+box.height/2);
      await page.keyboard.down("Space");await page.waitForTimeout(320);await page.keyboard.up("Space");
      await page.locator("#pause").click();await page.locator("#save").click();await settled(page);
      const active=await page.evaluate(async setup=>{
        const {decodeWorld,encodeWorld}=await import("survivor/world-engine.mjs"),{hadley}=await import("survivor/world-hadley.mjs"),{refreshFieldSettings}=await import("survivor/field-audio.mjs");
        const raw=localStorage.getItem(setup.key),s=decodeWorld(raw,hadley),c=document.querySelector("#screen");
        return {raw,tick:s.tick,time:s.time,hp:s.hp,targetHp:s.enemies[setup.targetIndex].hp,kills:s.kills,
          reduced:refreshFieldSettings(true),light:document.querySelector("#light-canvas").checked,automatic:document.querySelector("#auto-canvas").checked,
          density:c.width/c.clientWidth,roundTrip:encodeWorld(s)===raw,freightSupplies:s.freight.supplies,maintenance:s.vehicles.map(v=>v.maintenance)};
      },setup);
      assert.ok(active.tick>setup.tick&&active.targetHp<200,"actual expedition did not advance and hit");
      assert.equal(active.hp,setup.hp);assert.ok(active.roundTrip);assert.equal(active.light,mode==="light");assert.equal(active.reduced,mode==="reduced");assert.equal(active.automatic,false);
      assert.ok(Math.abs(active.density-(mode==="light"?1:2))<.02);
      const pixels=await canvasCapture(page,"#screen",label+"-expedition-"+mode);
      await page.waitForTimeout(420);await page.locator("#save").click();assert.equal(await page.evaluate(key=>localStorage.getItem(key),setup.key),active.raw);
      assert.equal(await canvasCapture(page,"#screen",label+"-expedition-"+mode+"-paused"),pixels);
      await page.locator("#resume").click();await page.keyboard.down("ArrowUp");await page.waitForTimeout(160);await page.keyboard.up("ArrowUp");await page.locator("#pause").click();await page.locator("#save").click();
      const continued=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),setup.key);assert.ok(continued.tick>active.tick);
      const {raw,...facts}=active;rows.push({case:"active expedition "+mode,...facts,saveSha256:sha(raw),pausedSaveAndPixelsStable:true,resumedTick:continued.tick,canvasSha256:pixels});
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(httpErrors,[]);assert.deepEqual(requestFailures,[]);
    result.status="PASS";checkpoint();
  }finally{await context.close()}
}
(async()=>{
  let browser;
  try{
    if(!webkitOnly){browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/usr/bin/chromium"});await smoke(browser,"chromium");await browser.close();browser=null}
    try{
      const libs="/tmp/hadley-apt/libs/usr/lib/x86_64-linux-gnu";
      // Playwright's host dependency probe runs in Node before browser env applies.
      process.env.LD_LIBRARY_PATH=libs+(process.env.LD_LIBRARY_PATH?":"+process.env.LD_LIBRARY_PATH:"");
      // Its dlopen precheck only reads ldconfig, excluding these supplied local libs.
      assert.ok(fs.existsSync(path.join(libs,"libGLESv2.so.2")));
      process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS="1";
      browser=await webkit.launch({env:{...process.env}});
    }catch(error){report.browsers.push({browser:"webkit",status:"NOT ASSESSED",reason:String(error)});checkpoint()}
    if(browser){await smoke(browser,"webkit");await browser.close();browser=null}
    report.status="PASS";lastStep="complete";checkpoint();console.log("PASS packaged 8134 smoke: "+report.browsers.filter(b=>b.status==="PASS").map(b=>b.browser).join(", "));
  }catch(error){report.status="FAIL";report.failure=String(error);checkpoint();throw error}
  finally{if(browser)await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
