"""Browser regression check for the game's entrance, fullscreen host and field pause.

With Playwright installed, pass the served accueil URL or the extracted offline
Accueil file. Use --chromium to select an already installed Chromium executable.
"""
import argparse
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width, height):
    offline = urlparse(url).scheme == "file"
    context = browser.new_context(
        viewport={"width": width, "height": height}, offline=offline,
        reduced_motion="reduce", has_touch=width < 500
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    if offline:
        page.on("request", lambda request: errors.append(request.url)
                if urlparse(request.url).scheme in {"http", "https"} else None)
    try:
        page.goto(url)
        page.locator("#studio-skip").click()
        expect(page.locator("#title-screen")).to_be_visible()
        page.locator("#title-enter").press("Enter")
        page.locator("#main-missions").press("Enter")
        # A mission rail which expands the grid can push both buttons outside
        # the viewport while the root document still reports zero overflow.
        for name in ["#mission-back", "#settings-open"]:
            rect = page.locator(name).bounding_box()
            assert rect and 0 <= rect["x"] < rect["x"] + rect["width"] <= width + 1, (name, rect)
        page.locator("#mission-back").click()
        page.locator("#main-fullscreen").click()
        expect(page.locator("#main-fullscreen")).to_have_attribute("aria-pressed", "true")
        page.locator("#main-map").click()
        page.locator("#dest-hadley").click()
        field = page.frame_locator("iframe.play-session")
        expect(field.locator("#screen")).to_be_visible()
        assert page.evaluate("Boolean(document.fullscreenElement)"), "Fullscreen lost at deployment"
        assert not page.locator("dialog[open]").count(), "Menu dialog obscures the field"
        field.locator("#pause").click()
        expect(field.locator("#field-pause")).to_be_visible()
        field.locator("#resume").click()
        expect(field.locator("#field-pause")).to_be_hidden()
        assert not errors, errors
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("entry", help="URL or extracted Aliens-Survivor-Accueil.html")
    parser.add_argument("--chromium", help="Path to a Chromium executable")
    args = parser.parse_args()
    url = args.entry if urlparse(args.entry).scheme else Path(args.entry).resolve().as_uri()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width, height in ((1440, 900), (390, 844), (844, 390)):
                check(browser, url, width, height)
                print(f"OK {width} × {height}")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
