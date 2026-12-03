"""Stage the artwork and source files for a downloadable prototype sprite pack."""
import argparse
import json
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]


def package(destination, version="v112"):
    paths = set(path.relative_to(ROOT) for path in (ROOT / "docs/art").glob(f"SPRITES_{version.upper()}.*"))
    manifests = sorted((ROOT / "data").glob(f"*.{version}.json"))
    if not manifests:
        raise ValueError(f"No sprite manifests for {version}")
    for manifest in manifests:
        data = json.loads(manifest.read_bytes())
        paths.add(manifest.relative_to(ROOT))
        for field in ("referenceRegistry", "marineReference", "existingCostumeReferences",
                      "model", "nativeMaster", "generator"):
            if field in data:
                paths.add(Path(data[field]))
        paths.update(Path(path) for path in data.get("files", []))
        for sprite in [*data["sprites"], *data.get("illustrations", [])]:
            paths.add(Path(sprite["path"]))
            if sprite.get("master"):
                paths.add(Path(sprite["master"]))
    for path in sorted(paths):
        target = destination / path
        target.parent.mkdir(parents=True, exist_ok=True)
        copyfile(ROOT / path, target)
    print(f"Staged {len(paths)} files from {len(manifests)} art manifests.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--version", choices=("v112","v113","v114","v116","v117","v118","v119","v120"), default="v112")
    args = parser.parse_args()
    package(args.destination, args.version)
