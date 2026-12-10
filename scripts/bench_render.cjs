// Render benchmark (BL-COH-22): opens the prototype with ?densite=N in headless Chromium and
// records frame intervals for 8 s after a 2 s warm-up. Requires a local server on port 8765:
//   python3 -m http.server 8765 --bind 127.0.0.1   (from the repository root)
//   node scripts/bench_render.cjs > data/density-render.v122.json
// Headless Chromium rasterises Canvas 2D on the CPU: results are a lower bound, not the
// reference machine of 24_TECH_QA_RELEASE.
const {chromium} = require("playwright");
const os = require("node:os");
const COUNTS = (process.env.COUNTS ?? "100,180,500,1500").split(",").map(Number);

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const count of COUNTS) {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}, deviceScaleFactor: 1});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:8765/prototype/index.html?densite=${count}`);
    await page.waitForFunction(() => window.densityBench?.frames.length > 0, null, {timeout: 20000});
    await page.waitForTimeout(2000);
    await page.evaluate(() => { window.densityBench.frames.length = 0; });
    await page.waitForTimeout(8000);
    const {frames, placed} = await page.evaluate(() => ({frames: [...window.densityBench.frames], placed: window.densityBench.count}));
    frames.sort((a, b) => a - b);
    const mean = frames.reduce((a, b) => a + b, 0) / frames.length;
    rows.push({requested: count, placed, frames: frames.length, fps: +(1000 / mean).toFixed(1),
      meanFrameMs: +mean.toFixed(2), p95FrameMs: +frames[Math.floor(frames.length * .95)].toFixed(2),
      holds60: frames[Math.floor(frames.length * .95)] <= 1000 / 55, holds30: frames[Math.floor(frames.length * .95)] <= 1000 / 28, errors});
    await page.close();
  }
  console.log(JSON.stringify({
    version: "v1.22", browser: `Chromium ${browser.version()} headless`, cpus: os.cpus().length, platform: os.platform(),
    viewport: "1280×900, DPR 1", scope: "Simulation + rendu Canvas 2D, Guerriers immortels dans un rayon de 900 px. Rastérisation logicielle : borne basse.",
    rows
  }, null, 2));
  await browser.close();
})();
