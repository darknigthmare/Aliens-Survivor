#!/usr/bin/env python3
"""v1.70 : lot d'images générées (textures, portes, props) — fichiers, empreintes, alpha, raccord des textures,
invites originales sans image de référence, branchement dans le code et ouvertures de porte mesurées."""
import hashlib, json, re
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
errors = []
FICHIERS = {170: ["textures-v170.mjs", "props-v170.mjs", "terrain-v144.mjs", "quartiers-art-v144.mjs", "view.mjs"],
            171: ["textures-v170.mjs", "monde-textures-v171.mjs", "quartiers-art-v144.mjs", "world-render.mjs"]}
bilan = {}
for V, attendu in ((170, 23), (171, 16)):
    rec = json.loads((ROOT / f"data/art-v{V}.json").read_text(encoding="utf8"))
    assert rec["version"] == V and rec["count"] == len(rec["entries"]) == attendu
    ids = [e["id"] for e in rec["entries"]]
    assert len(set(ids)) == len(ids)
    dossiers = {"texture": f"assets/environment/textures_v{V}", "porte": f"assets/props/individual_v{V}", "prop": f"assets/props/individual_v{V}"}
    for e in rec["entries"]:
        p = ROOT / e["path"]
        if e["path"] != f'{dossiers[e["kind"]]}/{e["id"]}.png': errors.append(f'{e["id"]} : CHEMIN')
        data = p.read_bytes()
        if hashlib.sha256(data).hexdigest() != e["sha256"] or len(data) != e["bytes"]: errors.append(f'{e["id"]} : EMPREINTE'); continue
        im = Image.open(p)
        if list(im.size) != e["dimensions"] or im.mode != e["mode"]: errors.append(f'{e["id"]} : DIMENSIONS OU MODE')
        g = e["generation"]
        if e["sourceWork"] != "ORI" or g["referenceImages"] != [] or hashlib.sha256(g["prompt"].encode()).hexdigest() != g["promptSha256"]: errors.append(f'{e["id"]} : PROVENANCE')
        if re.search(r"\b(Alien|Aliens|Nostromo|Ripley|Giger|xenomorph|Weyland|Sulaco|Fiorina)\b", g["prompt"]): errors.append(f'{e["id"]} : INVITE NOMMANT LA FRANCHISE')
        if e["kind"] == "texture":
            rgb, w, h = im.convert("RGB"), *im.size
            ecart = lambda u, v: sum(ImageStat.Stat(ImageChops.difference(u, v)).mean) / 3
            # raccord : l'écart entre bords opposés reste de l'ordre de l'écart entre deux colonnes voisines
            joint = max(ecart(rgb.crop((0, 0, 1, h)), rgb.crop((w - 1, 0, w, h))), ecart(rgb.crop((0, 0, w, 1)), rgb.crop((0, h - 1, w, h))))
            voisin = ecart(rgb.crop((1, 0, w, h)), rgb.crop((0, 0, w - 1, h)))
            if im.size != (512, 512) or joint > 3 * voisin + 4: errors.append(f'{e["id"]} : TEXTURE NON RACCORDABLE ({joint:.1f} / {voisin:.1f})')
        else:
            A = im.getchannel("A"); hist = A.histogram(); part = sum(hist[129:]) / sum(hist)
            if A.getextrema() != (0, 255) or not (0.08 < part < 0.995): errors.append(f'{e["id"]} : ALPHA')
            if max(im.size) > 512: errors.append(f'{e["id"]} : TROP GRAND')
    for d in set(dossiers.values()):
        sur_disque = {q.relative_to(ROOT).as_posix() for q in (ROOT / d).glob("*.png")}
        attendus = {e["path"] for e in rec["entries"] if e["path"].startswith(d + "/")}
        if sur_disque != attendus: errors.append(f"{d} : FICHIERS HORS REGISTRE {sorted(sur_disque ^ attendus)}")

    # Code : chaque image est utilisée ; ouvertures de porte égales aux mesures.
    code = "\n".join(l for f in FICHIERS[V]
                    for l in (ROOT / "prototype" / f).read_text(encoding="utf8").splitlines() if "for (const nom of" not in l)  # la liste de préchargement ne compte pas comme usage
    for e in rec["entries"]:
        nom = e["id"]
        if e["kind"] == "porte": nom = nom.rsplit("_", 1)[0].removeprefix("porte_")
        if f'"{nom}"' not in code: errors.append(f'{e["id"]} : NON UTILISÉE')
    props = (ROOT / "prototype/props-v170.mjs").read_text(encoding="utf8")
    for e in rec["entries"]:
        if e["id"].endswith("_cadre"):
            style = e["id"].removeprefix("porte_").removesuffix("_cadre")
            m = re.search(style + r': \{cadre: "porte_' + style + r'_cadre", battant: "porte_' + style + r'_battant", ouverture: ([0-9.]+)\}', props)
            if not m or float(m.group(1)) != e["ouverture"]: errors.append(f'{e["id"]} : OUVERTURE DIFFÉRENTE DE LA MESURE')
    if "tourelle" in json.dumps(rec): errors.append(f"v{V} TOURELLE : REFUSÉE PAR LE FILTRE DU SERVICE, NE DOIT PAS FIGURER")
    bilan[V] = {k: sum(e["kind"] == k for e in rec["entries"]) for k in dossiers}
if errors:
    print("\n".join(errors)); raise SystemExit(1)
n, m = bilan[170], bilan[171]
print(f"PASS art v1.70 : {n['texture']} textures raccordables, {n['porte'] // 2} portes (cadre et battant), {n['prop']} props ; v1.71 : {m['texture']} textures, {m['prop']} props ; invites originales sans image de référence ; statut GENERATED_REVIEW_PENDING")
