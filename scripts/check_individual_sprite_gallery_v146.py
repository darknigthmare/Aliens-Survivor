"""Exercise the built V146 gallery in an existing Chromium; no browser download."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread
from playwright.sync_api import Error as BrowserError, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    args = parser.parse_args()
    manifest = json.loads((ROOT / "data/individual-sprites-v146.json").read_text())
    entries = manifest["entries"]
    assert entries, "No delivered V146 images to inspect"
    ids = {e["id"] for e in entries}
    out = ROOT / "docs/art/v146"
    out.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT / "dist"))
    Thread(target=server.serve_forever, daemon=True).start()
    results = []
    try:
        with sync_playwright() as playwright:
            try:
                browser = playwright.chromium.launch(executable_path=args.chromium, args=["--no-sandbox"])
            except BrowserError as error:
                detail = str(error)
                evidence = {
                    "method": "Chromium via Playwright against the actual dist build",
                    "passed": False,
                    "status": "BLOCKED_ENVIRONMENT",
                    "stage": "browser_launch",
                    "reason": "Chromium launcher exists but /usr/lib/chromium/chromium is missing" if "/usr/lib/chromium/chromium: not found" in detail else detail.splitlines()[0],
                    "scope": "No gallery UI, screenshot or browser gameplay claim can be made from this attempt",
                    "results": []
                }
                (out / "gallery-browser-checks.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
                print(json.dumps(evidence, ensure_ascii=False))
                raise SystemExit(2) from error
            browser_version = browser.version
            try:
                for width, height in ((1440, 900), (390, 844)):
                    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1)
                    page = context.new_page()
                    errors, failed_assets, loaded = [], [], set()
                    page.on("pageerror", lambda e: errors.append(str(e)))
                    def response_seen(response):
                        if "/assets/" in response.url:
                            if response.status >= 400:
                                failed_assets.append({"url": response.url, "status": response.status})
                            elif "/individual_v146/" in response.url:
                                loaded.add(response.url.rsplit("/", 1)[-1])
                    page.on("response", response_seen)
                    page.on("requestfailed", lambda request: failed_assets.append({"url": request.url, "failure": request.failure}))
                    page.goto(f"http://127.0.0.1:{server.server_port}/prototype/galerie-individuels.html?lot=146&sprite={entries[0]['id']}")
                    assert page.locator("#batch").input_value() == "146"
                    assert set(page.locator("#sprite option").evaluate_all("els=>els.map(e=>e.value)")) == ids
                    inspected = []
                    for entry in entries:
                        page.locator("#sprite").select_option(entry["id"])
                        dimensions = f"{entry['dimensions'][0]} × {entry['dimensions'][1]} px"
                        page.wait_for_function("([id,size])=>document.querySelector('#inspection-status').textContent.startsWith(id+' · image chargée')&&document.querySelector('#file-size').textContent===size", arg=[entry["id"], dimensions])
                        href = page.locator("#source-link").get_attribute("href")
                        assert href.endswith("/" + entry["path"]), href
                        assert page.locator("#projection").get_attribute("data-projection") == entry["projection"]
                        inspected.append({"id": entry["id"], "dimensions": entry["dimensions"], "path": entry["path"]})
                    page.locator("#heading").evaluate("el=>{el.value='180';el.dispatchEvent(new Event('input',{bubbles:true}));}")
                    assert page.locator("#heading-label").inner_text() == "180°"
                    page.locator("#category").select_option("weapon")
                    assert page.locator("#sprite option").count() == 0
                    assert page.locator("#specimen-name").inner_text() == "Aucun sprite dans cette famille"
                    page.locator("#category").select_option("enemy")
                    assert set(page.locator("#sprite option").evaluate_all("els=>els.map(e=>e.value)")) == ids
                    page.locator("#batch").select_option("145")
                    assert not (set(page.locator("#sprite option").evaluate_all("els=>els.map(e=>e.value)")) & ids)
                    page.locator("#batch").select_option("146")
                    page.locator("#sprite").select_option(entries[0]["id"])
                    page.locator("#heading").evaluate("el=>{el.value='0';el.dispatchEvent(new Event('input',{bubbles:true}));}")
                    page.wait_for_function("document.querySelector('#inspection-status').textContent.includes('image chargée')")
                    page.screenshot(path=str(out / f"gallery-{width}x{height}.png"), full_page=True)
                    assert loaded == {e["id"] + ".png" for e in entries}, loaded
                    assert not errors and not failed_assets, (errors, failed_assets)
                    results.append({"viewport": [width, height], "filter": "lot=146", "inspected": inspected, "pngResponses": sorted(loaded), "pageErrors": errors, "failedAssets": failed_assets, "rotationControl": "PASS", "combinedCategoryAndBatchFilter": "PASS"})
                    context.close()
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()
    evidence = {"method": "Chromium via Playwright against the actual dist build", "browser": browser_version, "scope": "Gallery navigation, real PNG loading, dimensions, batch/category filters and rotation control; no full gameplay or performance certification", "results": results, "passed": True}
    (out / "gallery-browser-checks.json").write_text(json.dumps(evidence, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(evidence, ensure_ascii=False))


if __name__ == "__main__":
    main()
