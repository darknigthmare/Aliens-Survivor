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

(async () => {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined});
  const rows = [];
  for (const count of COUNTS) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}, deviceScaleFactor: 1});
    if (process.env.FRANCHISE_ART_BASELINE) await page.route("**/prototype/franchise-art.mjs", route => route.fulfill({contentType:"text/javascript",body:fs.readFileSync(process.env.FRANCHISE_ART_BASELINE,"utf8")}));
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(`${baseUrl}/prototype/index.html?densite=${count}${franchise ? "&franchise=1" : ""}`);
    await page.waitForFunction(() => window.densityBench?.frames.length > 0, null, {timeout: 20000});
    await page.waitForTimeout(2000);
    const tickStart = await page.evaluate(() => window.densityBench.workFrames?.at(-1)?.tick ?? 0);
    await page.evaluate(() => { window.densityBench.frames.length = 0; });
    await page.waitForTimeout(8000);
    const {frames, placed, tickEnd} = await page.evaluate(() => ({frames: [...window.densityBench.frames], placed: window.densityBench.count, tickEnd: window.densityBench.workFrames?.at(-1)?.tick ?? 0}));
    if (tickEnd <= tickStart) throw new Error("Invalid benchmark: simulation did not advance");
    if (!frames.length) throw new Error("No measured frames at density " + count);
    frames.sort((a, b) => a - b);
    const mean = frames.reduce((a, b) => a + b, 0) / frames.length;
    rows.push({requested: count, placed, tickStart, tickEnd, frames: frames.length, fps: +(1000 / mean).toFixed(1),
      meanFrameMs: +mean.toFixed(2), p95FrameMs: +frames[Math.floor(frames.length * .95)].toFixed(2),
      holds60: frames[Math.floor(frames.length * .95)] <= 1000 / 55, holds30: frames[Math.floor(frames.length * .95)] <= 1000 / 28, errors});
    await page.close();
  }
  console.log(JSON.stringify({
    version: "v1.29", artMode: process.env.FRANCHISE_ART_BASELINE ? "procedural baseline" : "painted draft sprites", browser: `Chromium ${browser.version()} headless`, franchise, cpus: os.cpus().length, cpuModel: os.cpus()[0]?.model, platform: os.platform(),
    viewport: "1280×900, DPR 1", scope: `Simulation + rendu Canvas 2D, ${franchise ? "registre franchise" : "Guerriers"} immortels dans un rayon de 900 px. Chromium sans écran, machine Cloud, pas de machine de référence.`,
    rows
  }, null, 2));
  await browser.close();
})();
