#!/usr/bin/env python3
"""v1.77 : lot de sprites de trois quarts, prêt à lancer. NE DÉPENSE RIEN sans « generer --payer ».

  python3 scripts/lot_sprites_v177.py                          devis et liste (aucun appel)
  python3 scripts/lot_sprites_v177.py generer DOSSIER --max 1 --payer
  python3 scripts/lot_sprites_v177.py importer DOSSIER         détourage, ancre, échelle, registre du jeu

Chaque image part du sprite vu de dessus déjà présent dans le jeu ; aucune photo ni image de film en entrée.
DOSSIER est hors du dépôt (images brutes et journal.jsonl). Une cible déjà appelée, réussie ou refusée, n'est
jamais rappelée. Les cibles déjà refusées par le filtre du service sont listées mais jamais envoyées.
Clé : injectée par le proxy de la session, ou variable OPENAI_API_KEY ; jamais écrite ni affichée.
"""
import base64, hashlib, json, os, sys, urllib.error, urllib.request, uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFESTE = ROOT / "data/lot-sprites.v177.json"
MODELE, QUALITE = "gpt-image-2", "medium"
# Sortie : relevée sur les lots v1.70 et v1.71 (1 372 à 1 756 jetons). Entrée image : estimation prudente.
JETONS_SORTIE, JETONS_ENTREE, PRIX_SORTIE, PRIX_ENTREE = 1756, 2000, 30e-6, 8e-6
COUT = JETONS_SORTIE * PRIX_SORTIE + JETONS_ENTREE * PRIX_ENTREE

def invite(cible):
    cote = "right" if cible["facing"] == "east" else "left"
    return (f"2D video game sprite. The reference image shows one game character seen from directly above. Redraw this same character, "
            f"with the same outfit, colours, materials and carried equipment, seen from a three-quarter camera about 35 degrees above the ground, "
            f"facing {cote}. {cible['pose']} Realistic painted style, soft neutral light from the upper left, crisp readable silhouette. "
            f"Full body, centred, every extremity inside the frame with a clear margin. One single character. Perfectly flat solid pure magenta background "
            f"(#FF00FF), no gradient, no ground, no shadow on the background, nothing magenta on the character. No text, no logos.")

def lire_journal(dossier):
    f = Path(dossier) / "journal.jsonl"
    return [json.loads(l) for l in f.read_text(encoding="utf8").splitlines()] if f.exists() else []

def requete(cible, images):
    borne = uuid.uuid4().hex; corps = b""
    for k, v in {"model": MODELE, "prompt": invite(cible), "size": cible["size"], "quality": QUALITE, "n": "1"}.items():
        corps += f'--{borne}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    for i, p in enumerate(images):
        corps += f'--{borne}\r\nContent-Disposition: form-data; name="image[]"; filename="reference{i}.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + Path(p).read_bytes() + b"\r\n"
    corps += f"--{borne}--\r\n".encode()
    return urllib.request.Request("https://api.openai.com/v1/images/edits", data=corps, headers={
        "Content-Type": f"multipart/form-data; boundary={borne}", "Authorization": "Bearer " + os.environ.get("OPENAI_API_KEY", "dummy")})

def generer(m, dossier, maxi):
    dossier = Path(dossier).resolve()
    if ROOT == dossier or ROOT in dossier.parents: sys.exit("DOSSIER doit être hors du dépôt")
    dossier.mkdir(parents=True, exist_ok=True)
    vus = {r["id"] for r in lire_journal(dossier)}
    for cible in [c for c in m["cibles"] if c["id"] not in vus][:maxi]:
        images = [ROOT / cible["source"]]
        est = dossier / (cible["subjectId"] + "__three_quarter_east.png")
        if cible["facing"] == "west" and est.exists(): images.append(est)  # même personnage sur les deux flancs
        ligne = {"id": cible["id"], "model": MODELE, "size": cible["size"], "quality": QUALITE, "prompt": invite(cible), "referenceImages": [p.name for p in images]}
        try:
            with urllib.request.urlopen(requete(cible, images), timeout=300) as rep: r = json.load(rep)
            png = base64.b64decode(r["data"][0]["b64_json"]); (dossier / (cible["id"] + ".png")).write_bytes(png)
            ligne |= {"statut": "ok", "sha256": hashlib.sha256(png).hexdigest(), "usage": r.get("usage")}
        except urllib.error.HTTPError as e:
            texte = e.read()[:800].decode("utf8", "replace")
            if "moderation_blocked" not in texte:  # clé, crédit, quota ou réseau : rien n'est consigné, la cible reste à faire
                sys.exit(f"Arrêt sur {cible['id']} : HTTP {e.code} {texte}")
            ligne |= {"statut": "refus", "erreur": texte}
        with (dossier / "journal.jsonl").open("a", encoding="utf8") as f: f.write(json.dumps(ligne, ensure_ascii=False) + "\n")
        print(ligne["statut"], cible["id"])

def importer(m, dossier, racine=ROOT):
    import numpy as np
    from PIL import Image
    par_id = {c["id"]: c for c in m["cibles"]}; entrees = []
    for r in lire_journal(dossier):
        if r["statut"] != "ok": continue
        c = par_id[r["id"]]; brut = Path(dossier) / (c["id"] + ".png")
        a = np.asarray(Image.open(brut).convert("RGB")).astype(np.float32)
        mag = np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
        alpha = np.clip(1 - (mag - 40) / 110, 0, 1); bave = np.clip(mag, 0, None) * (1 - alpha) * .9
        a[..., 0] -= bave; a[..., 2] -= bave
        A = (alpha * 255).astype(np.uint8); A[A < 8] = 0
        im = Image.fromarray(np.dstack([np.clip(a, 0, 255).astype(np.uint8), A]), "RGBA"); boite = im.getchannel("A").getbbox()
        if not boite or (boite[2] - boite[0]) * (boite[3] - boite[1]) > .97 * im.width * im.height: sys.exit(f"{c['id']} : fond magenta absent ou image vide, à revoir à l'œil")
        im = im.crop(boite); k = 768 / max(im.size)
        if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        pieds = np.asarray(im.getchannel("A"))[int(im.height * .88):] > 64
        cols = np.nonzero(pieds.any(axis=0))[0]
        dossier_art = c["dossier"].replace("individual_v145", "individual_v177"); chemin = f"{dossier_art}/{c['id']}.png"
        (racine / dossier_art).mkdir(parents=True, exist_ok=True); im.save(racine / chemin, optimize=True)
        e = {"id": c["id"], "name": f"{c['name']} — trois quarts {'est' if c['facing'] == 'east' else 'ouest'}", "category": "enemy", "path": chemin,
             "anchor": [round(float(cols[0] + cols[-1]) / 2 / im.width, 4), .95], "facing": c["facing"], "projection": "three-quarter",
             "widthFactor": round(c["hauteurR"] * im.width / im.height, 3), "sourceWork": c["sourceWork"], "sourceUrls": [], "visualStatus": "GENERATED_REVIEW_PENDING",
             "limitations": ["Vue tirée du sprite de dessus du jeu : face, avant et parties cachées sont reconstruits.", "Pose fixe ; ancre et échelle calculées sur l'alpha, à contrôler en jeu."],
             "subjectId": c["subjectId"], "mirrorSafe": c["mirrorSafe"], "directionCoverage": ["east_authored", "west_mirrored"] if c["mirrorSafe"] else [c["facing"] + "_authored"],
             "dimensions": list(im.size)}
        if c["facing"] == "west": e |= {"projectionDefault": False, "runtimeUse": "authored_character_direction"}
        entrees.append((e, {"id": c["id"], "sha256": hashlib.sha256((racine / chemin).read_bytes()).hexdigest(), "rawSha256": r["sha256"], "model": r["model"], "size": r["size"],
                            "quality": r["quality"], "prompt": r["prompt"], "referenceImages": r["referenceImages"]}))
    lignes = [f'  {json.dumps(e["id"])}: Object.freeze({{...{json.dumps(e, ensure_ascii=False, separators=(",", ":"))},src:new URL("../{e["path"]}",import.meta.url)}}),' for e, _ in entrees]
    (racine / "prototype").mkdir(exist_ok=True); (racine / "data").mkdir(exist_ok=True)
    (racine / "prototype/individual-sprite-registry-v177.mjs").write_text(
        "// Écrit par scripts/lot_sprites_v177.py (importer). Vide tant que le lot n'a pas été généré.\nexport const INDIVIDUAL_SPRITES = Object.freeze({\n" + "".join(l + "\n" for l in lignes) + "});\n", encoding="utf8")
    if entrees: (racine / "data/generation-lot-sprites.v177.json").write_text(json.dumps({"version": 177, "status": "GENERATED_REVIEW_PENDING", "images": [g for _, g in entrees],
        "refus": [r["id"] for r in lire_journal(dossier) if r["statut"] == "refus"]}, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    return [e for e, _ in entrees]

if __name__ == "__main__":
    m = json.loads(MANIFESTE.read_text(encoding="utf8")); args = sys.argv[1:]
    if args[:1] == ["generer"] and len(args) >= 2:
        maxi = int(args[args.index("--max") + 1]) if "--max" in args else 1
        if "--payer" not in args: sys.exit(f"À blanc : {maxi} appel(s) au plus, environ {maxi * COUT:.2f} $. Ajouter --payer pour lancer.")
        generer(m, args[1], maxi)
    elif args[:1] == ["importer"] and len(args) == 2:
        print(len(importer(m, args[1])), "images importées ; relancer tests et validateurs, puis regarder chaque sprite en jeu")
    elif not args:
        n = len(m["cibles"])
        print(f"{n} images à générer, {len(m['refusAnterieurs'])} sujets déjà refusés (jamais envoyés).\nDevis : environ {COUT:.3f} $ par image, {n * COUT:.2f} $ le lot ; prévoir {n * COUT * 1.5:.0f} $ avec les reprises.")
        for c in m["cibles"]: print(" ", c["id"])
    else: sys.exit(__doc__)
