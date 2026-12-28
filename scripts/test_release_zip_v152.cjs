// Start the extracted Jouer.py --no-browser on 8134, then:
// node scripts/test_release_zip_v152.cjs <extracted-directory> <output-directory>
// This smoke uses only the packaged HTML/import maps and the real local launcher.
process.env.PLAYWRIGHT_BROWSERS_PATH ||= "/tmp/hadley-browsers";
const {chromium,webkit}=require("playwright"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const bundle=path.resolve(process.argv[2]||""),out=path.resolve(process.argv[3]||"");
assert.ok(process.argv[2]&&process.argv[3],"extracted directory and output directory required");
assert.ok(out.startsWith("/workspace/scratch/"),"write release QA artifacts under /workspace/scratch");
const origin=process.env.RELEASE_ORIGIN||"http://127.0.0.1:8134",sha=bytes=>createHash("sha256").update(bytes).digest("hex");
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
assert.ok(embedded(html.game,"civilian-interactions.mjs").includes("civilian-contact-atlas-v152.mjs"));
assert.ok(embedded(html.game,"civilian-interactions.mjs").includes("nostromo_civilians/v152/contacts/"));
assert.ok(embedded(html.game,"core.mjs").includes("finishObjectContact(s)"));
assert.ok(embedded(html.game,"save.mjs").includes("validCivilianContact"));
function assetMap(page){const match=page.match(/<script>const survivorAssets=([\s\S]*?);globalThis\.survivorAssetURL=/);assert.ok(match,"asset map missing");return JSON.parse(match[1])}
const sharedFiles=fs.readdirSync(path.join(bundle,"Ressources")),sharedBytes=sharedFiles.reduce((n,name)=>{assert.match(name,/^[a-f0-9]{64}\.(png|webp|wav)$/);const bytes=fs.readFileSync(path.join(bundle,"Ressources",name));assert.equal(sha(bytes),name.split(".")[0],name);return n+bytes.length},0);
const assetCounts={};for(const[key,body]of Object.entries(html)){const assets=assetMap(body),contacts=Object.keys(assets).filter(name=>name.includes("/v152/contacts/"));assetCounts[key]={moduleAssets:Object.keys(assets).length,contactAssets:contacts.length};if(["game","marine"].includes(key))assert.equal(contacts.length,64,key+" needs every packaged contact cap/costume");for(const value of Object.values(assets)){assert.match(value,/^\.\/Ressources\/[a-f0-9]{64}\.(png|webp|wav)$/);assert.ok(fs.existsSync(path.join(bundle,value)),value)}}

fs.mkdirSync(out,{recursive:true});
const report={bundle,origin,scope:"Actual extracted Jouer.py origin; embedded modules only. Prepared valid F79 and expedition saves exercise real UI inputs, drawing, settings, pause and saves. No physical-device, thermal, performance or playtest claim.",
  packagedFiles:Object.fromEntries(Object.entries(html).map(([key,body])=>[files[key],sha(body)])),
  embeddedLightCaller:true,embeddedV151CivilianSources:true,embeddedV152ContactSources:true,sharedResources:{files:sharedFiles.length,bytes:sharedBytes,allContentHashesMatch:true,assetCounts},browsers:[],status:"running"};
const webkitOnly=process.argv.includes("--webkit-only");
const chromiumOnly=process.argv.includes("--chromium-only");
assert.ok(!(webkitOnly&&chromiumOnly),"choose at most one browser filter");
if(webkitOnly&&fs.existsSync(path.join(out,"release-zip-v152.json"))){
  const previous=JSON.parse(fs.readFileSync(path.join(out,"release-zip-v152.json"),"utf8"));
  const sameArchive=JSON.stringify(previous.packagedFiles)===JSON.stringify(report.packagedFiles);
  if(sameArchive)report.browsers=previous.browsers.filter(b=>b.browser!=="webkit");
  else report.previousArchiveQA={packagedFiles:previous.packagedFiles,browsers:previous.browsers,status:previous.status};
  report.previousWebkitAttempts=[...(previous.previousWebkitAttempts||[]),...previous.browsers.filter(b=>b.browser==="webkit")];
}
let lastStep="prepared";
function checkpoint(){fs.writeFileSync(path.join(out,"release-zip-v152.json"),JSON.stringify({...report,lastStep},null,2)+"\n")}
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
    await page.evaluate(()=>localStorage.setItem("release-origin-v152","same-origin"));
    await page.locator("#main-contracts").click();await page.locator("#game").waitFor({state:"attached"});
    assert.ok(new URL(page.url()).pathname.endsWith(files.game));
    assert.equal(await page.evaluate(()=>localStorage.getItem("release-origin-v152")),"same-origin");
    rows.push({case:"launcher root and actual contracts link",pass:true});
    for(const [key,selector]of[["home","#title-enter"],["game","#game"],["world","#screen"],["marine","#large"],["creatures","#specimen"]]){
      lastStep=label+" page "+key;
      const response=await page.goto(origin+"/"+files[key]+(key==="world"?"?monde=hadley":""));
      assert.equal(response.status(),200);assert.equal(sha(await response.body()),sha(html[key]));
      await page.locator(selector).waitFor({state:"attached"});await settled(page);
      assert.equal(await page.evaluate(()=>localStorage.getItem("release-origin-v152")),"same-origin");
      rows.push({case:"page",file:files[key],sameOriginStorage:true,servedExactPackagedHtml:true});
    }
    lastStep=label+" launcher resource cache";
    assert.equal((await context.request.get(origin+"/Jouer.py")).status(),404);assert.equal((await context.request.get(origin+"/LIRE-MOI.txt")).status(),404);assert.equal((await context.request.head(origin+"/")).status(),200);
    const resource=sharedFiles.find(name=>name.endsWith(".webp")),response=await context.request.get(origin+"/Ressources/"+resource);assert.equal(response.status(),200);assert.equal(sha(await response.body()),resource.split(".")[0]);assert.match(response.headers()["cache-control"],/max-age=31536000.*immutable/);const etag=response.headers().etag;assert.equal(etag,'"'+resource.split(".")[0]+'"');const cached=await context.request.get(origin+"/Ressources/"+resource,{headers:{"If-None-Match":etag}});assert.equal(cached.status(),304);rows.push({case:"launcher resource cache",resource,contentHash:true,immutable:true,etag304:true,launcherFilesPrivate:true});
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

    // Prepare a valid quiet placement using shipped modules; G/E drives the
    // actual approach and delayed commit. The saved run starts with no contact.
    for(const kind of["door","panel","pickup"]){
      lastStep=label+" F79 deferred "+kind;
      await page.goto(origin+"/"+files.game+"?contrat=mission_survival_f79");
      const fixture=await page.evaluate(async kind=>{
        const {newProfile,PROFILE_KEY}=await import("survivor/meta.mjs"),{newProgression}=await import("survivor/progression.mjs");
        const core=await import("survivor/core.mjs"),{SAVE_KEY,serializeRun,restoreRun}=await import("survivor/save.mjs");
        const profile=newProfile();profile.progression=newProgression(true);localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));
        localStorage.setItem("as-reduced-fx","0");localStorage.setItem("as-nostromo-costume","nostromo_lambert");
        const run=core.create(1979,"weapon_nostromo_incinerator","mission_survival_f79","marine");
        run.nextSpawn=1e9;run.terminal.activated=kind!=="panel";run.p.cooldown=1e8;
        let id,before;
        if(kind==="pickup"){const cache=run.cacheTerminals[0];id=cache.id;before=cache.claimed;run.p.x=cache.x+35;run.p.y=cache.y}
        else if(kind==="panel"){id="relay";before=false;run.p.x=run.terminal.x+35;run.p.y=run.terminal.y}
        else{
          const door=core.sceneOf(run).doors.find(d=>{const c=core.doorCenter(d),spot=[[60,0],[-60,0],[0,60],[0,-60]].map(([x,y])=>({x:c.x+x,y:c.y+y})).find(p=>core.fits(run.grid,p.x,p.y,run.p.r));if(!spot)return false;run.p.x=spot.x;run.p.y=spot.y;return true});
          if(!door)throw Error("no valid prepared F79 door");id=door.id;before=run.doors[id];
        }
        const probe=restoreRun(serializeRun(run));
        if(kind==="door")core.toggleDoor(probe,id);else if(kind==="pickup")core.interactCache(probe);else core.step(probe,{interact:true});
        if(!probe.civilianContact)throw Error("packaged contact did not plan a bounded route");
        run.paused=true;localStorage.setItem(SAVE_KEY,serializeRun(run));
        return {key:SAVE_KEY,id,before,hp:run.p.hp,x:run.p.x,y:run.p.y,heading:probe.civilianContact.heading,stand:probe.civilianContact.stand};
      },kind);
      await page.goto(origin+"/"+files.game+"?contrat=mission_survival_f79&reprendre=1");
      await page.waitForFunction(()=>document.querySelector("#save-status").textContent.includes("restaurée"));
      await page.evaluate(async({kind,heading})=>{
        const {warmCivilianInteraction}=await import("survivor/civilian-interactions.mjs");
        const art=warmCivilianInteraction("nostromo_lambert",kind==="pickup"?"pickup":"door",heading,true);if(!art)throw Error("missing packaged v152 contact");await art.image.decode();
        window.gesturePaints={count:0,rectangles:[]};const original=CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage=function(...args){if(args[0]===art.image){window.gesturePaints.count++;if(window.gesturePaints.rectangles.length<8)window.gesturePaints.rectangles.push(args.slice(1,5))}return original.apply(this,args)};
      },{kind,heading:fixture.heading});
      await page.locator("#resume").click();await page.keyboard.press(kind==="door"?"g":"e");
      await page.waitForFunction(()=>window.gesturePaints.count>0);await page.keyboard.press("p");await page.locator("#save").click();await settled(page);
      const saved=await page.evaluate(async({fixture,kind})=>{
        const {restoreRun,serializeRun}=await import("survivor/save.mjs"),raw=localStorage.getItem(fixture.key),run=restoreRun(raw),{civilianAction}=await import("survivor/civilian-actions.mjs");
        return {raw,tick:run.tick,mission:run.missionId,hp:run.p.hp,paused:run.paused,contact:run.civilianContact,actionContact:civilianAction(run)?.contact===true,
          value:kind==="door"?run.doors[fixture.id]:kind==="panel"?run.terminal.activated:run.cacheTerminals.find(c=>c.id===fixture.id).claimed,
          x:run.p.x,y:run.p.y,xp:run.p.xp,fields:Object.keys(run).filter(k=>k.startsWith("civilian")),roundTrip:serializeRun(run)===raw,draws:window.gesturePaints};
      },{fixture,kind});
      assert.equal(saved.mission,"mission_survival_f79");assert.equal(saved.hp,fixture.hp);assert.ok(saved.paused&&saved.roundTrip&&saved.actionContact);
      assert.equal(saved.contact.phase,"contact");assert.equal(saved.contact.committed,false,"warm decoded atlas must expose the pre-commit contact");assert.ok(saved.contact.age<18);assert.equal(saved.value,fixture.before);assert.deepEqual(saved.fields,["civilianContact"]);assert.ok(Math.hypot(saved.x-fixture.x,saved.y-fixture.y)>1,"actual approach must move the player");
      const beforePixels=await canvasCapture(page,"#game",label+"-survival-"+kind+"-before-commit");
      await page.waitForTimeout(200);await page.locator("#save").click();assert.equal(await page.evaluate(key=>localStorage.getItem(key),fixture.key),saved.raw);
      await page.locator("#load").click();await page.waitForFunction(()=>document.querySelector("#save-status").textContent==="Partie restaurée.");await page.locator("#save").click();assert.equal(await page.evaluate(key=>localStorage.getItem(key),fixture.key),saved.raw);
      await page.locator("#resume").click();
      // The HUD reads real simulation time; slow software WebKit can process
      // far fewer ticks than wall time, so wait on the game clock itself.
      await page.waitForFunction(threshold=>{const [m,s]=document.querySelector("#field-clock").textContent.trim().split(":").map(Number);return m*60+s>=threshold},Math.floor(saved.tick/60)+2,{timeout:30000});
      await page.keyboard.press("p");await page.locator("#save").click();await settled(page);
      const readFinished=()=>page.evaluate(async({fixture,kind})=>{
        const {restoreRun,serializeRun}=await import("survivor/save.mjs"),raw=localStorage.getItem(fixture.key),run=restoreRun(raw),{civilianInteractionMetrics}=await import("survivor/civilian-interactions.mjs");
        const text=kind==="door"?(run.doors[fixture.id]?"Sas ouvert.":"Sas fermé."):kind==="panel"?"Relais activé.":"Archive sécurisée. Activité hostile en hausse.";
        return {raw,tick:run.tick,contact:run.civilianContact,value:kind==="door"?run.doors[fixture.id]:kind==="panel"?run.terminal.activated:run.cacheTerminals.find(c=>c.id===fixture.id).claimed,xp:run.p.xp,x:run.p.x,y:run.p.y,events:run.events.filter(e=>e.text===text).length,roundTrip:serializeRun(run)===raw,cache:civilianInteractionMetrics()};
      },{fixture,kind});
      const finished=await readFinished();
      assert.equal(finished.contact,null);assert.notEqual(finished.value,fixture.before);assert.equal(finished.xp,kind==="pickup"?6:0);assert.equal(finished.events,1);assert.ok(finished.roundTrip&&finished.tick>saved.tick);assert.ok(Math.hypot(finished.x-fixture.stand.x,finished.y-fixture.stand.y)<.05);assert.ok(finished.cache.images<=12&&finished.cache.estimatedPixelBytes<=16777216);
      const afterPixels=await canvasCapture(page,"#game",label+"-survival-"+kind+"-after-commit");
      const {raw,...facts}=saved,{raw:doneRaw,...done}=finished;rows.push({case:"real F79 deferred "+kind,input:kind==="door"?"G":"E",...facts,finished:done,completionWait:"actual HUD simulation clock +2s",saveSha256:sha(raw),finalSaveSha256:sha(doneRaw),beforeCanvasSha256:beforePixels,afterCanvasSha256:afterPixels,pausedSaveStable:true,uiRestoreStable:true,commitOnce:true});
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
    if(!chromiumOnly){try{
      const libs="/tmp/hadley-apt/libs/usr/lib/x86_64-linux-gnu";
      // Playwright's host dependency probe runs in Node before browser env applies.
      process.env.LD_LIBRARY_PATH=libs+(process.env.LD_LIBRARY_PATH?":"+process.env.LD_LIBRARY_PATH:"");
      // Its dlopen precheck only reads ldconfig, excluding these supplied local libs.
      assert.ok(fs.existsSync(path.join(libs,"libGLESv2.so.2")));
      process.env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS="1";
      browser=await webkit.launch({env:{...process.env}});
    }catch(error){report.browsers.push({browser:"webkit",status:"NOT ASSESSED",reason:String(error)});checkpoint()}
    if(browser){await smoke(browser,"webkit");await browser.close();browser=null}}
    report.status="PASS";lastStep="complete";checkpoint();console.log("PASS packaged v152 smoke: "+report.browsers.filter(b=>b.status==="PASS").map(b=>b.browser).join(", "));
  }catch(error){report.status="FAIL";report.failure=String(error);checkpoint();throw error}
  finally{if(browser)await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
