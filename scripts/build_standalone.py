#!/usr/bin/env python3
"""Package prototype/index.html, its ES modules and runtime sprites into an offline HTML file."""
import argparse
import base64
from itertools import product
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
PROTOTYPE = ROOT / "prototype"
ENTRY = re.compile(r'<script type="module" src="(\./[^"]+\.mjs)"></script>')
IMPORT = re.compile(r"""\bfrom\s+(["'])(\./[^"'\n]+\.mjs)\1""")
SPRITE = re.compile(
    r"""new URL\(\s*(?P<quote>["'`])\.\./(?P<path>assets/[^"'`]+\.png)(?P=quote),\s*import\.meta\.url\s*\)"""
)
TEMPLATE = re.compile(r"\$\{(\w+)\}")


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


def build(output, page="index.html"):
    html = (PROTOTYPE / page).read_text(encoding="utf-8")
    html = html.replace('href="./expedition.html"', 'href="./Aliens-Survivor-Expeditions.html"')
    html = html.replace('href="./index.html"', 'href="./Aliens-Survivor.html"')
    html = html.replace('href="./galerie-marine.html">Inspecter les jambes et le buste du Marine',
                        'href="https://aliens-survivor-nine.vercel.app/prototype/galerie-marine.html">'
                        'Ouvrir la galerie du Marine en ligne')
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
                    assets[path] = data_url("image/png", (ROOT / path).read_bytes())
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
    print(f"{output} — {len(modules)} modules, {len(assets)} PNG")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination HTML file")
    parser.add_argument("--entry", choices=("index.html","expedition.html"), default="index.html")
    args = parser.parse_args()
    build(args.output, args.entry)
