"""Build the public, cacheable version of the browser prototype in dist/."""
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist"


def publish(source):
    destination = OUT / source.relative_to(ROOT)
    destination.parent.mkdir(parents=True, exist_ok=True)
    copyfile(source, destination)


def build():
    prototype = ROOT / "prototype"
    for path in prototype.iterdir():
        if path.suffix in {".mjs", ".html"} and not path.name.endswith(".test.mjs"):
            publish(path)
    for path in (ROOT / "assets").rglob("*.png"):
        publish(path)

    # Keep the modules next to the original entry page so relative sprite URLs
    # resolve the same way on the website and on a local development server.
    index = (prototype / "index.html").read_text(encoding="utf-8")
    index = index.replace('src="./view.mjs"', 'src="./prototype/view.mjs"')
    index = index.replace('href="./galerie-marine.html"', 'href="./prototype/galerie-marine.html"')
    index = index.replace('href="./expedition.html"', 'href="./prototype/expedition.html"')
    (OUT / "index.html").write_text(index, encoding="utf-8")


if __name__ == "__main__":
    build()
