"""Build the public, cacheable version of the browser game in dist/."""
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
        if path.suffix in {".mjs", ".html", ".css"} and not path.name.endswith(".test.mjs"):
            publish(path)
    for path in (ROOT / "assets").rglob("*"):
        if path.suffix in {".png", ".webp", ".wav"}:
            publish(path)

    # Both the root and the development entry resolve links against prototype/.
    index = (prototype / "accueil.html").read_text(encoding="utf-8")
    (OUT / "index.html").write_text(
        index.replace("<head>", '<head><base href="./prototype/">', 1), encoding="utf-8"
    )


if __name__ == "__main__":
    build()
