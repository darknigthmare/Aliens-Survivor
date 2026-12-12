// Régression BL-COH-32 : cartes clavier/manette/tactile, routes et reprise.
// Serve the public dist locally, then:
// node scripts/test_horde_interface.cjs http://127.0.0.1:8765 /usr/bin/chromium
const {chromium} = require("playwright");
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const path = require("node:path");

(async () => {
  const root = path.resolve(__dirname, "..");
  const {beginWorld, encodeWorld, decodeWorld} = await import(pathToFileURL(path.join(root, "prototype/world-engine.mjs")));
  const {hadleyHorde} = await import(pathToFileURL(path.join(root, "prototype/world-horde.mjs")));
  const {newProfile,validProfile,PROFILE_KEY} = await import("../prototype/meta.mjs");
  const {recordProgress,worldAccess} = await import("../prototype/progression.mjs");
  const profile = newProfile();
  recordProgress(profile, {missionId:"mission_survival",difficulty:"recruit",state:"won",tick:1800*60});
  assert.ok(validProfile(profile) && worldAccess(profile,hadleyHorde.id).allowed);
  assert.deepEqual(profile.progression.grants, []);
  const s = beginWorld(hadleyHorde);
  Object.assign(s.horde, {level: 2, levelUps: 1, offers: ["damage", "cadence", "range"]});
  assert.ok(decodeWorld(encodeWorld(s),hadleyHorde));
  const key = "aliens-survivor-expedition-1-hadley-horde";
  const browser = await chromium.launch({executablePath: process.argv[3] || undefined, headless: true});
  const results = [];
  try {
    for (const [width, height, input] of [[1440,900,"keyboard"],[390,844,"touch"],[844,390,"gamepad"]]) {
      const context = await browser.newContext({viewport:{width,height}, hasTouch: input === "touch", reducedMotion:"reduce"});
      const page = await context.newPage(), errors = [];
      page.on("pageerror", e => errors.push(e.message));
      page.on("response", r => {if(r.status() >= 400 && !r.url().endsWith("favicon.ico"))errors.push(r.status()+" "+r.url());});
      await page.addInitScript(({key, saved, pad, profileKey, profile}) => {
        if(localStorage.getItem(key)===null)localStorage.setItem(key, saved);
        if(localStorage.getItem(profileKey)===null)localStorage.setItem(profileKey, JSON.stringify(profile));
        if (pad) {
          window.testPad = {index:0,connected:true,mapping:"standard",axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))};
          Object.defineProperty(navigator,"getGamepads",{value:()=>[window.testPad]});
          // Headless pages do not always report OS focus. This check targets
          // the game's standard Gamepad API mapping rather than hardware.
          document.hasFocus=()=>true;
        }
      }, {key, saved:encodeWorld(s), pad: input === "gamepad", profileKey:PROFILE_KEY, profile});
      await page.goto((process.argv[2] || "http://127.0.0.1:8765") + "/prototype/expedition.html?monde=hadley-horde");
      const panel = page.locator("#horde-offers");
      await panel.waitFor({state:"visible"});
      await page.waitForFunction(()=>document.querySelector("#objective").textContent.includes("Tenir"));
      assert.equal(await page.locator('[data-hold="fire"]').isVisible(), false);
      const box = await panel.boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x+box.width <= width+1 && box.y+box.height <= height+1, JSON.stringify(box));
      assert.equal(await panel.locator("[data-choice]").count(),3);
      assert.equal(await panel.locator("#horde-cancel").isVisible(),false);
      assert.equal(await panel.locator("#horde-pause").isVisible(),true);
      for (const button of await panel.locator("button:visible").all()) {
        const b = await button.boundingBox();
        assert.ok(b.x >= box.x && b.x+b.width <= box.x+box.width+1);
      }
      await page.screenshot({path:`/tmp/horde-offers-${width}x${height}.png`});
      let chosen;
      if (input === "keyboard") {
        await page.keyboard.press("ArrowRight");
        await page.waitForFunction(()=>document.activeElement===document.querySelectorAll("#horde-offers button")[1]);
        await page.keyboard.press("Enter"); chosen="cadence";
      } else if (input === "touch") {
        await panel.locator("button").first().tap(); chosen="damage";
      } else {
        const press = async index => {
          await page.evaluate(i=>{window.testPad.buttons[i]={pressed:true,value:1};},index);
          await page.waitForTimeout(100);
          await page.evaluate(i=>{window.testPad.buttons[i]={pressed:false,value:0};},index);
          await page.waitForTimeout(100);
        };
        await press(15); await press(15);
        await page.waitForFunction(()=>document.activeElement===document.querySelectorAll("#horde-offers button")[2]);
        await press(0); chosen="range";
      }
      await panel.waitFor({state:"hidden"});
      assert.equal(await page.evaluate(({key,chosen})=>JSON.parse(localStorage.getItem(key)).horde.ranks[chosen],{key,chosen}),1);
      await page.locator("#pause").click();
      assert.doesNotMatch(await page.locator("#progress").textContent(), /objectifs/);
      assert.match(await page.locator("#field-commands").textContent(),/automatique/);
      assert.match(await page.locator("#horde-orders").textContent(),/Interagir.*30 s/);
      await page.locator("#pause-map").click();
      assert.equal(await page.locator('#waypoint option[value="next"]').textContent(),"Repli vers la plateforme");
      assert.ok(!errors.length,errors.join("\n"));
      await page.screenshot({path:`/tmp/horde-${width}x${height}.png`});
      results.push({width,height,input,chosen,errors});
      await context.close();
    }
    console.log(JSON.stringify({version:"1.34",browser:browser.version(),scope:"Profil v4 avec victoire F86 simulée, offre de niveau 2 injectée. UI automatisée, manette simulée, pas de playtest humain.",results},null,2));
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
