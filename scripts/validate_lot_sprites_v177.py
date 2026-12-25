#!/usr/bin/env python3
"""Contrôle le lot de sprites v1.77 sans aucun appel : manifeste, refus exclus, import complet sur images factices."""
import json, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image, ImageDraw
sys.path.insert(0, str(Path(__file__).parent))
import lot_sprites_v177 as lot

m = json.loads(lot.MANIFESTE.read_text(encoding="utf8")); cibles = m["cibles"]
assert len({c["id"] for c in cibles}) == len(cibles) and not {c["subjectId"] for c in cibles} & set(m["refusAnterieurs"])
for c in cibles:
    assert (lot.ROOT / c["source"]).is_file() and c["facing"] in ("east", "west"), c["id"]
    assert c["mirrorSafe"] or any(o["subjectId"] == c["subjectId"] and o["facing"] != c["facing"] for o in cibles), c["id"] + " : un seul flanc"
corps = lot.requete(cibles[0], [lot.ROOT / cibles[0]["source"]])
assert corps.get_method() == "POST" and corps.data.count(b'name="image[]"') == 1

with tempfile.TemporaryDirectory() as t:
    t = Path(t); brut = t / "brut"; brut.mkdir(); racine = t / "jeu"
    lignes = []
    for c in cibles:
        im = Image.new("RGB", tuple(map(int, c["size"].split("x"))), "#ff00ff"); w, h = im.size
        ImageDraw.Draw(im).rectangle((w * .3, h * .1, w * .7, h * .9), fill="#4a5a50"); im.save(brut / (c["id"] + ".png"))
        lignes.append(json.dumps({"id": c["id"], "statut": "ok", "sha256": "0" * 64, "model": "factice", "size": c["size"], "quality": "x", "prompt": "x", "referenceImages": []}))
    (brut / "journal.jsonl").write_text("\n".join(lignes) + "\n")
    for e, c in zip(lot.importer(m, brut, racine), cibles):
        w, h = e["dimensions"]; assert abs(e["widthFactor"] * h / w - c["hauteurR"]) < .01 and abs(e["anchor"][0] - .5) < .01, e["id"]
        with Image.open(racine / e["path"]) as im: assert im.mode == "RGBA" and im.getpixel((w // 2, h // 2))[3] == 255
    # Le registre factice, joint à celui du jeu, sert bien les deux flancs.
    js = f"""import {{INDIVIDUAL_SPRITES as N}} from {json.dumps((racine / 'prototype/individual-sprite-registry-v177.mjs').as_uri())};
import {{INDIVIDUAL_SPRITES as A}} from {json.dumps((lot.ROOT / 'prototype/individual-sprite-registry-current.mjs').as_uri())};
import {{createHeadingIndex}} from {json.dumps((lot.ROOT / 'prototype/individual-sprites-v145.mjs').as_uri())};
const f = createHeadingIndex({{...A, ...N}});
for (const e of Object.values(N)) for (const [h, cote] of [[0, "east"], [Math.PI, "west"]]) {{
  const attendu = e.subjectId + "__three_quarter_" + (e.mirrorSafe ? "east" : cote), vu = f(e.subjectId, "three-quarter", h);
  if (vu !== attendu) throw new Error(vu + " au lieu de " + attendu);
}}"""
    subprocess.run(["node", "--input-type=module", "-e", js], check=True)
print(f"Lot v1.77 : {len(cibles)} cibles prêtes, {len(m['refusAnterieurs'])} sujets refusés exclus, import factice vérifié. Aucun appel effectué.")
