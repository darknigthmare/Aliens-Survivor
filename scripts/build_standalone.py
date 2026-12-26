#!/usr/bin/env python3
"""Package prototype/index.html, its ES modules and runtime sprites into an offline HTML file."""
import argparse
import base64
from collections import Counter
from itertools import product
from hashlib import sha256
import json
import mimetypes
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PROTOTYPE = ROOT / "prototype"
ENTRY = re.compile(r'<script type="module" src="(\./[^"]+\.mjs)"></script>')
IMPORT = re.compile(r"""\bfrom\s+(["'])(\./[^"'\n]+\.mjs)\1""")
SPRITE = re.compile(
    r"""new URL\(\s*(?P<quote>["'`])\.\./(?P<path>assets/[^"'`]+\.(?:png|webp|wav))(?P=quote),\s*import\.meta\.url\s*\)"""
)
TEMPLATE = re.compile(r"\$\{(\w+)\}")


OFFLINE_PAGES = {
    "accueil.html": "Aliens-Survivor-Accueil.html",
    "index.html": "Aliens-Survivor.html",
    "expedition.html": "Aliens-Survivor-Expeditions.html",
    "galerie-marine.html": "Aliens-Survivor-Marine.html",
    "galerie-creatures.html": "Aliens-Survivor-Creatures.html",
}


def data_url(mime, payload):
    return f"data:{mime};base64," + base64.b64encode(payload).decode("ascii")


def sprite_paths(source, match):
    """Expand the sprite loader's finite pose list and fail on missing exports."""
    path = match["path"]
    variables = TEMPLATE.findall(path)
    if not variables:
        return [path]
    # The loader's for-of arrays enumerate every pose/direction used at runtime.
    values = []
    for variable in variables:
        loops = re.findall(r"for\s*\(\s*const\s+" + re.escape(variable)
                           + r"\s+of\s+(\[[^\]]+\])\s*\)", source[:match.start()])
        if not loops:
            raise ValueError(f"Missing explicit sprite list for {variable} in {path}")
        values.append(json.loads(loops[-1]))
    paths = []
    for permutation in product(*values):
        replacements = dict(zip(variables, permutation))
        paths.append(TEMPLATE.sub(lambda match: replacements[match[1]], path))
    return paths


def build(output, page="index.html", shared_assets=None):
    html = (PROTOTYPE / page).read_text(encoding="utf-8")
    def resource_url(path):
        source = (ROOT / path).resolve()
        if not source.is_relative_to((ROOT / "assets").resolve()):
            raise ValueError(f"Resource outside assets: {path}")
        payload = source.read_bytes()
        if shared_assets is None:
            return data_url(mimetypes.guess_type(path)[0] or "application/octet-stream", payload)
        shared_assets.mkdir(exist_ok=True, parents=True)
        name = sha256(payload).hexdigest() + source.suffix.lower()
        target = shared_assets / name
        if not target.exists():
            target.write_bytes(payload)
        return f"./{shared_assets.name}/{name}"
    # Keep query strings used by theatre selection when rewriting offline links.
    for source, dest in OFFLINE_PAGES.items():
        html = re.sub(r'(href="\./)' + re.escape(source) + r'(?=[?#"])',
                      lambda _: f'href="./{dest}', html)
    html = re.sub(r'<link rel="stylesheet" href="\./([^"/]+\.css)">',
                  lambda m: "<style>" + (PROTOTYPE / m[1]).read_text(encoding="utf-8") + "</style>", html)
    # Keep repeated title-card and film shots once, even in a single-file build.
    # Resolve duplicates before the entry module reads the stills' source URLs.
    picture = re.compile(r'src="\.\./(assets/[^"]+\.webp)"')
    counts = Counter(picture.findall(html))
    seen = {}
    def embed_picture(match):
        path = match[1]
        if shared_assets is not None:
            return f'src="{resource_url(path)}"'
        if path in seen:
            return f'data-offline-copy="{seen[path]}"'
        source = resource_url(path)
        if counts[path] == 1:
            return f'src="{source}"'
        index = len(seen)
        seen[path] = index
        return f'data-offline-original="{index}" src="{source}"'
    html = picture.sub(embed_picture, html)
    if seen:
        copies = """<script>
for (const img of document.querySelectorAll('img[data-offline-copy]')) {
  img.src = document.querySelector('[data-offline-original="' + img.dataset.offlineCopy + '"]').src;
}
</script>"""
        html = ENTRY.sub(lambda match: copies + match[0], html, count=1)
    entry, = ENTRY.findall(html)
    pending = [PROTOTYPE / entry]
    modules, assets = {}, {}

    while pending:
        module = pending.pop().resolve()
        name = "survivor/" + module.relative_to(PROTOTYPE).as_posix()
        if name in modules:
            continue
        source = module.read_text(encoding="utf-8")

        def module_import(match):
            dependency = (module.parent / match[2]).resolve()
            pending.append(dependency)
            return 'from "survivor/' + dependency.relative_to(PROTOTYPE).as_posix() + '"'

        def sprite_url(match):
            for path in sprite_paths(source, match):
                if path not in assets:
                    assets[path] = resource_url(path)
            return f'globalThis.survivorAssetURL({match["quote"]}{match["path"]}{match["quote"]})'

        packed = IMPORT.sub(module_import, SPRITE.sub(sprite_url, source))
        if "import.meta.url" in packed:
            raise ValueError(f"Unhandled relative URL in {name}")
        modules[name] = data_url("text/javascript", packed.encode("utf-8"))

    asset_map = json.dumps(assets, separators=(",", ":"), sort_keys=True)
    imports = json.dumps({"imports": modules}, separators=(",", ":"), sort_keys=True)
    entry_name = "survivor/" + (PROTOTYPE / entry).relative_to(PROTOTYPE).as_posix()
    bundled = (
        f'<script>const survivorAssets={asset_map};'
        'globalThis.survivorAssetURL=path=>{if(!Object.hasOwn(survivorAssets,path))'
        'throw new Error("Sprite absent : "+path);return survivorAssets[path]};</script>'
        f'<script type="importmap">{imports}</script>'
        f'<script type="module">import "{entry_name}";</script>'
    )
    output.write_text(ENTRY.sub(lambda _: bundled, html), encoding="utf-8")
    print(f"{output} — {len(modules)} modules, {len(assets)} ressources de module")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination HTML file")
    parser.add_argument("--entry", choices=OFFLINE_PAGES, default="index.html")
    args = parser.parse_args()
    build(args.output, args.entry)
