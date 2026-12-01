"""Stage the artwork and source files for the v1.12 downloadable sprite pack."""
import argparse
import json
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]


def package(destination):
    paths = {Path("docs/art/SPRITES_V112.webp"), Path("docs/art/SPRITES_V112.md")}
    manifests = sorted((ROOT / "data").glob("*.v112.json"))
    for manifest in manifests:
        data = json.loads(manifest.read_bytes())
        paths.add(manifest.relative_to(ROOT))
        for field in ("referenceRegistry", "marineReference", "existingCostumeReferences",
                      "model", "nativeMaster", "generator"):
            if field in data:
                paths.add(Path(data[field]))
        for sprite in data["sprites"]:
            paths.update([Path(sprite["path"]), Path(sprite["master"])])
    for path in sorted(paths):
        target = destination / path
        target.parent.mkdir(parents=True, exist_ok=True)
        copyfile(ROOT / path, target)
    print(f"Staged {len(paths)} files from {len(manifests)} art manifests.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    package(parser.parse_args().destination)
