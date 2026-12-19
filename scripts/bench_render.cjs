// Render benchmark (BL-COH-22): opens the prototype with ?densite=N in headless Chromium and
// records frame intervals for 8 s after a 2 s warm-up. Requires a local server on port 8765:
//   python3 -m http.server 8765 --bind 127.0.0.1   (from the repository root)
//   node scripts/bench_render.cjs > data/density-render.v122.json
// Cloud headless results describe this environment, not target hardware or a bound on
// another machine's performance. v1.29 rejects frozen simulation samples.
const {chromium} = require("playwright");
const os = require("node:os");
const fs = require("node:fs");
const franchise = process.argv.includes("--franchise");
const baseUrl = process.env.BASE_URL ?? "http://127.0.0.1:8765";
const COUNTS = (process.env.COUNTS ?? "100,180,500,1500").split(",").map(Number);
const metricMap = rows => Object.fromEntries(rows.map(row => [row.name,row.value]));
const meanOf = rows => rows.reduce((a,b)=>a+b,0)/Math.max(1,rows.length);
let cpuQuota=null;try{cpuQuota=fs.readFileSync('/sys/fs/cgroup/cpu.max','utf8').trim();}catch{}

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  const rows = [];
  try {
  for (const count of COUNTS) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}, deviceScaleFactor: 1});
    const cdp=await page.context().newCDPSession(page);await cdp.send('Performance.enable');
    if (process.env.FRANCHISE_ART_BASELINE) await page.route("**/prototype/franchise-art.mjs", route => route.fulfill({contentType:"text/javascript",body:fs.readFileSync(process.env.FRANCHISE_ART_BASELINE,"utf8")}));
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on('requestfailed',r=>errors.push('requestfailed '+r.url()));
    page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))errors.push(r.status()+' '+r.url());});
    await page.goto(`${baseUrl}/prototype/index.html?densite=${count}${franchise ? "&franchise=1" : ""}`);
    await page.waitForFunction(() => window.densityBench?.frames.length > 0, null, {timeout: 20000});
    await page.waitForTimeout(2000);
    const tickStart = await page.evaluate(() => window.densityBench.workFrames?.at(-1)?.tick ?? 0);
    await page.evaluate(() => { window.densityBench.frames.length = window.densityBench.workFrames.length = 0; });
    const start=metricMap((await cdp.send('Performance.getMetrics')).metrics);
    await page.waitForTimeout(8000);
    const end=metricMap((await cdp.send('Performance.getMetrics')).metrics);
    const {frames,work,placed,tickEnd,canvas} = await page.evaluate(() => ({frames: [...window.densityBench.frames],work:[...window.densityBench.workFrames],placed:window.densityBench.count,tickEnd:window.densityBench.workFrames?.at(-1)?.tick??0,canvas:{width:document.querySelector('#game').width,height:document.querySelector('#game').height}}));
    if (tickEnd <= tickStart) throw new Error("Invalid benchmark: simulation did not advance");
    if (!frames.length) throw new Error("No measured frames at density " + count);
    if(errors.length)throw new Error(errors.join('\n'));
    frames.sort((a, b) => a - b);
    const mean = frames.reduce((a, b) => a + b, 0) / frames.length;
    rows.push({requested: count, placed, tickStart, tickEnd, frames: frames.length, fps: +(1000 / mean).toFixed(1),
      meanFrameMs: +mean.toFixed(2), p95FrameMs: +frames[Math.floor(frames.length * .95)].toFixed(2),
      canvas,actualEnemies:{start:work[0].enemies,end:work.at(-1).enemies},
      meanSimulationSubmitMs:meanOf(work.map(row=>row.simulationMs)),meanRenderSubmitMs:meanOf(work.map(row=>row.renderMs)),
      cdp:{taskMs:(end.TaskDuration-start.TaskDuration)*1000,scriptMs:(end.ScriptDuration-start.ScriptDuration)*1000,heapStartBytes:start.JSHeapUsedSize,heapEndBytes:end.JSHeapUsedSize},
      holds60: frames[Math.floor(frames.length * .95)] <= 1000 / 55, holds30: frames[Math.floor(frames.length * .95)] <= 1000 / 28, errors});
    await page.close();
  }
  console.log(JSON.stringify({
    version: "v1.30", artMode: process.env.FRANCHISE_ART_BASELINE ? "procedural baseline" : "painted draft sprites", browser: `Chromium ${browser.version()} headless`, franchise, cpus: os.cpus().length,availableParallelism:os.availableParallelism(),cpuQuota,cpuModel: os.cpus()[0]?.model, platform: os.platform(),
    viewport: "1280×900, DPR 1", scope: `Simulation + rendu Canvas 2D, ${franchise ? "registre franchise" : "Guerriers"} immortels dans un rayon de 900 px. Chromium sans écran, machine Cloud, pas de machine de référence.`,
    limits:['One stationary Cloud sample per density, not an A/B comparison or target-device guarantee.','Submit timers measure JavaScript commands, not complete raster/GPU work. CDP heap is JavaScript heap, not total RAM.','Synthetic immortal stress fixture, not a balance playtest.'],rows
  }, null, 2));
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
