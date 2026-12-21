#!/usr/bin/env python3
"""v1.70 : importe le lot d'images générées (création originale) dans assets/ et écrit data/art-v170.json.

Entrée : un dossier de travail hors du dépôt (images brutes + journal.jsonl des appels), passé en argument.
Textures : opaques, ramenées à 512 × 512. Sprites : fond magenta uni retiré (alpha), recadrés, plus grand
côté 512. Portes : la part d'ouverture entre les montants est mesurée sur l'alpha du cadre.
Usage : python3 scripts/build_art_v170.py /chemin/du/lot [version]   (170 par défaut ; 171 pour le lot v1.71)
"""
import hashlib, json, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
LOT = Path(sys.argv[1])
V = int(sys.argv[2]) if len(sys.argv) > 2 else 170
journal = {}
for line in (LOT / "journal.jsonl").read_text(encoding="utf8").splitlines():
    row = json.loads(line); journal[row["id"].removesuffix("_raw")] = row  # le dernier appel d'un id l'emporte

def cle_magenta(im):
    a = np.asarray(im.convert("RGB")).astype(np.float32)
    mag = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    alpha = np.clip(1 - (mag - 40) / 110, 0, 1)
    spill = np.clip(mag, 0, None) * (1 - alpha)
    a[..., 0] -= spill * .9; a[..., 2] -= spill * .9
    A = (alpha * 255).astype(np.uint8); A[A < 8] = 0
    out = Image.fromarray(np.dstack([np.clip(a, 0, 255).astype(np.uint8), A]), "RGBA")
    bb = out.getchannel("A").getbbox(); p = 6
    return out.crop((max(bb[0] - p, 0), max(bb[1] - p, 0), min(bb[2] + p, out.width), min(bb[3] + p, out.height)))

def ouverture(im):
    """Part de la largeur occupée par le passage : plus longue suite de colonnes presque vides au centre."""
    A = np.asarray(im.getchannel("A")) > 64
    plein = A.mean(axis=0) > .55   # colonnes des montants : majoritairement opaques
    mid = len(plein) // 2
    g = mid; d = mid
    while g > 0 and not plein[g - 1]: g -= 1
    while d < len(plein) - 1 and not plein[d + 1]: d += 1
    return round((d - g + 1) / len(plein), 3)

entries = []
for id_, row in sorted(journal.items()):
    texture = id_.startswith("tex_")
    src = LOT / (id_ + ".png" if texture else id_ + "_raw.png")
    if not src.exists(): src = LOT / (id_ + ".png")
    im = Image.open(src)
    if texture:
        out = im.convert("RGB").resize((512, 512), Image.LANCZOS); dossier = f"assets/environment/textures_v{V}"
    else:
        out = cle_magenta(im); s = 512 / max(out.size)
        if s < 1: out = out.resize((round(out.width * s), round(out.height * s)), Image.LANCZOS)
        dossier = f"assets/props/individual_v{V}"
    path = f"{dossier}/{id_}.png"; (ROOT / dossier).mkdir(parents=True, exist_ok=True)
    out.save(ROOT / path, optimize=True)
    data = (ROOT / path).read_bytes()
    e = {"id": id_, "path": path, "sha256": hashlib.sha256(data).hexdigest(), "bytes": len(data),
         "dimensions": list(out.size), "mode": out.mode,
         "kind": "texture" if texture else "porte" if id_.startswith("porte_") else "prop",
         "sourceWork": "ORI", "visualStatus": "GENERATED_REVIEW_PENDING",
         "generation": {"api": "OpenAI images/generations", "model": row["model"], "size": row["size"], "quality": row["quality"],
                        "background": "opaque, fond magenta retiré localement" if not texture else "opaque",
                        "prompt": row["prompt"], "promptSha256": hashlib.sha256(row["prompt"].encode()).hexdigest(),
                        "rawSha256": row["sha256"], "referenceImages": []}}
    if id_.endswith("_cadre"): e["ouverture"] = ouverture(out)
    entries.append(e)

record = {"version": V, "date": "2026-12-21",
          "scope": ("Textures de sol et de mur, portes (cadre et battant) et props originaux" if V == 170 else
                    "Textures de sol et de mur (Sévastopol, Hadley, Auriga, ruche), faisceau de tuyaux et props de Sévastopol et de ruche, originaux") + ", générés par l'API d'images OpenAI à partir d'invites écrites pour le jeu.",
          "referencePolicy": "Aucune image de film ni photo de référence en entrée ; invites originales décrivant une fonction (porte, caisse, sol). Aucune reproduction 1:1 de décor, de créature ou de personnage des films.",
          "status": "PROVISOIRE", "count": len(entries), "entries": entries}
(ROOT / f"data/art-v{V}.json").write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
print(len(entries), "images ;", {e["id"]: e["ouverture"] for e in entries if "ouverture" in e})
